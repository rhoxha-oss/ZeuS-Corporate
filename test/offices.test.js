const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
const { issueAll } = require('../invoicing');
let srv, base;
const PW = 'test-pass-1', who = {};
const people = { ceo: 'ceo', prop: 'property_manager', bill: 'billing_officer', sup: 'wash_supervisor', till: 'wash_cashier', washer: 'washer', gate: 'gate_attendant' };
const call = async (n, method, path, body) => {
  const r = await fetch(base + '/api' + path, { method, headers: { 'content-type': 'application/json', cookie: who[n] || '' }, body: body && JSON.stringify(body) });
  if (r.headers.get('set-cookie')) who[n] = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, body: await r.json() };
};
let month, prev;
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup(); await setup();
  const h = await hashPassword(PW); let i = 0;
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
  for (const [n, role] of Object.entries(people)) {
    const phone = '+1555000200' + i++;
    await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key,location_id,unit_id)
      select $1::text,$2,$3,false,r.key,u.location_id,u.id from roles r left join units u on u.kind=r.unit_kind where r.key=$4`, [n, phone, h, role]);
    assert.equal((await call(n, 'POST', '/login', { phone, password: PW })).status, 200);
  }
  ({ month, prev } = (await pool.query(`select to_char(d,'YYYY-MM') as month, to_char(d - interval '1 month','YYYY-MM') prev from (select date_trunc('month', now() at time zone 'Europe/Tirane') d) x`)).rows[0]);
});
after(async () => { srv.close(); await pool.end(); });
const room = async () => (await call('prop', 'GET', '/offices')).body;
const lease = (o, n = 'prop') => call(n, 'POST', '/leases', { name: 'Fast Cars', office: 1, rent_cents: 50000, first_month: month, ...o });

test('contracts: only managers, one company per office, rent invoice due on the 5th', async () => {
  assert.equal((await lease({}, 'bill')).status, 403);
  assert.equal((await lease({}, 'sup')).status, 403);
  assert.equal((await lease({ office: 13 })).status, 400);
  assert.equal((await lease({ first_month: '2020-01' })).status, 400);
  assert.equal((await lease()).status, 201);
  assert.equal((await lease({ name: 'Other' })).status, 409);
  assert.equal((await lease({ office: 2 })).status, 409, 'same company name');
  const r = await room();
  assert.equal(r.leases.length, 1); assert.equal(r.open.length, 1);
  assert.equal(r.open[0].total_cents, 50000); assert.equal(r.open[0].due_on, month + '-05');
});
test('invoices are made once, for every month owed, with numbers in order', async () => {
  assert.equal((await lease({ name: 'Old Debt', office: 2, first_month: prev })).status, 201);
  assert.deepEqual(await Promise.all([issueAll(pool), issueAll(pool)]), [0, 0]);
  const r = await room(); assert.equal(r.open.length, 3);
  const nums = r.open.map(i => Number(i.number.split('-')[1])).sort(); assert.deepEqual(nums, [1, 2, 3]);
  assert.equal(r.open.find(i => i.due_on === prev + '-05').late, true);
});
test('wash: walk-in pays, rental company goes on the invoice', async () => {
  const w = (await call('till', 'GET', '/wash')).body, fast = w.companies.find(c => c.name === 'Fast Cars').id, type = w.types[1].id;
  assert.equal(w.types.length, 3); assert.equal(w.companies.length, 2);
  assert.equal((await call('washer', 'POST', '/washes', { plate: 'AAA1', type })).status, 403);
  assert.equal((await call('gate', 'GET', '/wash')).status, 403);
  const a = (await call('till', 'POST', '/washes', { plate: 'AAA1', type })).body.id;
  assert.equal((await call('till', 'POST', '/washes', { plate: 'aaa-1', type })).status, 409);
  const pays = await Promise.all([1, 2].map(() => call('till', 'POST', `/washes/${a}/pay`, { method: 'cash' })));
  assert.deepEqual(pays.map(p => p.status).sort(), [200, 409]);
  for (const [plate, back] of [['FLEET1', true], ['FLEET2', false]]) {
    const id = (await call('till', 'POST', '/washes', { plate, type, company: fast, method: 'cash' })).body.id;
    assert.equal((await call('till', 'POST', `/washes/${id}/pay`, { method: 'cash' })).status, 409);
    assert.equal((await call('washer', 'POST', `/washes/${id}/finish`)).status, 409);
    assert.equal((await call('washer', 'POST', `/washes/${id}/start`)).status, 200);
    assert.equal((await call('washer', 'POST', `/washes/${id}/finish`)).status, 200);
    if (back) await pool.query(`update washes set done_at = date_trunc('month', now()) - interval '5 days' where id=$1`, [id]);
  }
  assert.deepEqual((await call('sup', 'GET', '/wash')).body.people, [{ name: 'washer', n: 1 }]);
  assert.equal(await issueAll(pool), 1, 'only last month is invoiced by itself');
  const inv = (await room()).open.find(i => i.kind === 'wash'); assert.equal(inv.total_cents, 800);
  const d = (await call('bill', 'GET', '/invoices/' + inv.id)).body; assert.equal(d.lines.length, 1); assert.match(d.lines[0].text, /FLEET1/);
});
test('paying an invoice: part payments, no double tap, money goes to the right business', async () => {
  const inv = (await room()).open.find(i => i.kind === 'wash');
  const pay = (n, paid) => call('bill', 'POST', `/invoices/${inv.id}/pay`, { amount_cents: n, paid_cents: paid, method: 'cash' });
  assert.equal((await pay(801, 0)).status, 400);
  assert.deepEqual((await Promise.all([pay(300, 0), pay(300, 0)])).map(x => x.status).sort(), [200, 409]);
  assert.equal((await call('prop', 'POST', `/invoices/${inv.id}/cancel`)).status, 409);
  assert.equal((await pay(500, 300)).status, 200);
  assert.equal((await call('bill', 'GET', '/invoices?status=paid')).body.length, 1);
  const m = (await call('ceo', 'GET', '/money')).body.units;
  assert.equal(m.find(u => u.name === 'Car wash').cash, 1800); assert.equal(m.find(u => u.name === 'Rental offices').cash, 0);
  assert.deepEqual((await call('prop', 'GET', '/money')).body.people, [{ name: 'bill', cash: 800, card: 0, bank: 0 }]);
});
test('cancel an invoice: rent stays cancelled, washes wait for a person; VAT is added', async () => {
  const r = await room(), rent = r.open.find(i => i.bill_to === 'Fast Cars'), fast = rent.tenant_id;
  assert.equal((await call('bill', 'POST', `/invoices/${rent.id}/cancel`)).status, 403);
  assert.equal((await call('prop', 'POST', `/invoices/${rent.id}/cancel`)).status, 200);
  assert.equal(await issueAll(pool), 0);
  assert.equal((await call('prop', 'PUT', '/offices/settings', { vat: 20, wash_vat: 20, count: 12, invoice_from: 'My Company' })).status, 200);
  assert.equal((await call('prop', 'PUT', '/offices/settings', { vat: 20, wash_vat: 20, count: 1 })).status, 409);
  assert.equal((await call('bill', 'POST', `/tenants/${fast}/invoice-washes`)).status, 201);
  assert.equal((await call('bill', 'POST', `/tenants/${fast}/invoice-washes`)).status, 409);
  const w = (await room()).open.find(i => i.kind === 'wash'); assert.equal(w.total_cents, 960);
  await call('prop', 'POST', `/invoices/${w.id}/cancel`);
  await pool.query(`update washes set done_at = done_at - interval '40 days' where hold`);
  assert.equal(await issueAll(pool), 0);
  assert.equal((await room()).tenants.find(t => t.id === fast).washes, 1);
});
test('ending a contract frees the office and stops car wash credit', async () => {
  const l = (await room()).leases.find(x => x.office === 1);
  assert.equal((await call('prop', 'PUT', '/leases/' + l.id, { rent_cents: 60000, ends_on: month + '-01' })).status, 200);
  await pool.query(`update leases set first_month='2020-01-01', ends_on=current_date-2 where id=$1`, [l.id]);
  assert.ok(!(await room()).leases.some(x => x.office === 1));
  const w = (await call('till', 'GET', '/wash')).body; assert.deepEqual(w.companies.map(c => c.name), ['Old Debt']);
  assert.equal((await call('till', 'POST', '/washes', { plate: 'FLEET9', type: w.types[0].id, company: l.tenant_id })).status, 400);
});
test('cancel a paid wash gives the money back; changing prices keeps old washes', async () => {
  const w = (await call('sup', 'GET', '/wash')).body, x = w.washes.find(a => a.plate === 'AAA1');
  assert.equal((await call('till', 'POST', `/washes/${x.id}/cancel`)).status, 403);
  assert.equal((await call('sup', 'POST', `/washes/${x.id}/cancel`)).status, 200);
  assert.equal((await call('sup', 'POST', `/washes/${x.id}/cancel`)).status, 409);
  assert.equal((await call('ceo', 'GET', '/money')).body.units.find(u => u.name === 'Car wash').cash, 800);
  assert.equal((await call('sup', 'PUT', '/wash/types', { types: [{ name: 'Quick', price_cents: 700, fleet_cents: 0 }] })).status, 400);
  assert.equal((await call('sup', 'PUT', '/wash/types', { types: [{ name: 'Quick', price_cents: 700, fleet_cents: 500 }] })).status, 200);
  assert.deepEqual((await call('till', 'GET', '/wash')).body.types.map(t => t.name), ['Quick']);
  await setup();
});
