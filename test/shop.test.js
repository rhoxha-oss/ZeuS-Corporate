const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
let srv, base;
const PW = 'test-pass-1', who = {};
const people = { ceo: 'ceo', boss: 'shop_manager', sell: 'shop_seller', two: 'shop_seller', shift: 'shop_shift', wash: 'wash_supervisor', money: 'finance_head' };
const call = async (n, method, path, body) => {
  const r = await fetch(base + '/api' + path, { method, headers: { 'content-type': 'application/json', cookie: who[n] || '' }, body: body && JSON.stringify(body) });
  if (r.headers.get('set-cookie')) who[n] = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, body: await r.json() };
};
const st = async (...a) => (await call(...a)).status;
const get = async (n = 'boss') => (await call(n, 'GET', '/shop')).body;
const P = { name: 'Red pack', category: 'Cigarettes', barcode: '111', price_cents: 400, cost_cents: 300, stock: 10, low_at: 3, adult: true };
let k = 0, a, b;
const sell = (n, items, total, method = 'cash', key = 'basket-key-' + k++) => call(n, 'POST', '/shop/sales', { items, total_cents: total, method, key });
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup(); await setup();
  const h = await hashPassword(PW); let i = 0;
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
  for (const [n, role] of Object.entries(people)) {
    const phone = '+1555000400' + i++;
    await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key,location_id,unit_id)
      select $1::text,$2,$3,false,r.key,u.location_id,u.id from roles r left join units u on u.kind=r.unit_kind where r.key=$4`, [n, phone, h, role]);
    assert.equal(await st(n, 'POST', '/login', { phone, password: PW }), 200);
  }
});
after(async () => { srv.close(); await pool.end(); });

test('products: manager adds them, sellers never see buying prices', async () => {
  assert.equal(await st('sell', 'POST', '/shop/products', P), 403);
  assert.equal(await st('wash', 'GET', '/shop'), 403);
  assert.equal(await st('boss', 'POST', '/shop/products', P), 201);
  assert.equal(await st('boss', 'POST', '/shop/products', { ...P, name: 'Copy' }), 409, 'same barcode');
  assert.equal(await st('boss', 'POST', '/shop/products', { ...P, name: 'Lighter', barcode: '', price_cents: 100, cost_cents: 40 }), 201);
  const s = await get('sell'); assert.ok(!('cost_cents' in s.products[0])); assert.equal(s.month_profit, undefined);
  a = s.products.find(p => p.name === 'Red pack').id; b = s.products.find(p => p.name === 'Lighter').id;
  assert.equal((await get('money')).products.find(p => p.id === a).cost_cents, 300);
});
test('sell: right total, stock goes down, sent twice is saved once', async () => {
  assert.equal((await sell('money', [{ id: a, qty: 1 }], 400)).status, 403);
  assert.equal((await sell('sell', [{ id: a, qty: 1 }], 1)).status, 409);
  assert.equal((await sell('sell', [{ id: a, qty: 1 }, { id: a, qty: 1 }], 800)).status, 400);
  assert.equal((await sell('sell', [{ id: a, qty: -1 }], -400)).status, 400);
  const items = [{ id: a, qty: 2 }, { id: b, qty: 1 }];
  const r = await Promise.all([1, 2].map(() => sell('sell', items, 900, 'cash', 'same-basket')));
  assert.equal(r[0].body.id, r[1].body.id);
  const s = await get(); assert.equal(s.products.find(p => p.id === a).stock, 8); assert.equal(s.sales.length, 1); assert.equal(s.month_profit, 260);
});
test('never sells more than there is, even at the same moment', async () => {
  const r = await Promise.all(['sell', 'two'].map(n => sell(n, [{ id: a, qty: 5 }], 2000, 'card')));
  assert.deepEqual(r.map(x => x.status).sort(), [201, 409]);
  assert.equal((await get()).products.find(p => p.id === a).stock, 3);
});
test('delivery: stock and average buying price', async () => {
  assert.equal(await st('sell', 'POST', '/shop/deliveries', { supplier: 'S', items: [{ id: a, qty: 1, cost_cents: 1 }] }), 403);
  assert.equal(await st('boss', 'POST', '/shop/deliveries', { supplier: 'Big Supply', items: [{ id: a, qty: 9, cost_cents: 340 }] }), 201);
  const s = await get(), p = s.products.find(x => x.id === a); assert.equal(p.stock, 12); assert.equal(p.cost_cents, 330); assert.deepEqual(s.suppliers, ['Big Supply']);
});
test('stock count and cancelled sale', async () => {
  assert.equal(await st('boss', 'POST', `/shop/products/${a}/count`, { stock: 11, was: 99 }), 409);
  assert.equal(await st('boss', 'POST', `/shop/products/${a}/count`, { stock: 11, was: 12, note: 'Damaged' }), 200);
  const s = (await get()).sales.find(x => x.method === 'card');
  assert.equal(await st('sell', 'POST', `/shop/sales/${s.id}/cancel`), 403);
  assert.deepEqual((await Promise.all([1, 2].map(() => st('boss', 'POST', `/shop/sales/${s.id}/cancel`)))).sort(), [200, 409]);
  assert.equal((await get()).products.find(p => p.id === a).stock, 16);
  const m = (await pool.query('select sum(qty)::int n from stock_moves where product_id=$1', [a])).rows[0].n; assert.equal(m, 16, 'history adds up to the stock');
  assert.equal((await call('ceo', 'GET', '/money')).body.units.find(u => u.name === 'Tobacco shop').card, 0);
  await setup();
});
test('cash count: only my own cash, since my last count', async () => {
  await sell('two', [{ id: b, qty: 2 }], 200);
  const c = (n, x) => call(n, 'POST', '/shop/close', { counted_cents: x });
  assert.deepEqual((await c('sell', 850)).body, { expected_cents: 900, counted_cents: 850 });
  assert.equal((await c('sell', 0)).status, 409);
  await sell('sell', [{ id: b, qty: 1 }], 100);
  assert.equal((await c('sell', 100)).body.expected_cents, 100);
  assert.equal((await get('two')).closes.length, 0); assert.equal((await get('boss')).closes.length, 2);
  const shift = await get('shift'); assert.equal(shift.closes.length, 2, 'the shift supervisor sees every count'); assert.ok(!('cost_cents' in shift.products[0]) && !shift.suppliers);
  assert.equal(await st('shift', 'POST', '/shop/products', P), 403);
});
