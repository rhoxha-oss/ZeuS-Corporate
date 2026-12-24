const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
let srv, base;
const PW = 'test-pass-1', who = {};
const people = { ceo: 'ceo', boss: 'sales_manager', seller: 'salesperson', papers: 'paperwork_officer', money: 'finance_head', park: 'parking_manager' };
const call = async (n, method, path, body) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie: who[n] || '' }, body: body && JSON.stringify(body) });
  if (r.headers.get('set-cookie')) who[n] = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, body: await r.json() };
};
const CAR = { make: 'Volkswagen', model: 'Golf', year: 2019, km: 90000, fuel: 'Diesel', body: 'Hatchback', color: 'Blue', plate: '', vin: 'VIN1', bought_on: '2026-01-10', price_cents: 1500000, min_price_cents: 1400000, cost_cents: 1000000, status: 'for_sale' };
const K = { name: 'Buyer', phone: '+15550009999' };
const one = async (n, id) => (await call(n, 'GET', '/api/showroom')).body.cars.find(c => c.id === id);
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup(); await setup();
  const h = await hashPassword(PW); let i = 0;
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
  for (const [n, role] of Object.entries(people)) {
    const phone = '+1555000100' + i++;
    await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key,location_id,unit_id)
      select $1::text,$2,$3,false,r.key,u.location_id,u.id from roles r left join units u on u.kind=r.unit_kind where r.key=$4`, [n, phone, h, role]);
    assert.equal((await call(n, 'POST', '/api/login', { phone, password: PW })).status, 200);
  }
});
after(async () => { srv.close(); await pool.end(); });
let car, sale;

test('only managers add cars; salespeople never see costs', async () => {
  assert.equal((await call('seller', 'POST', '/api/cars', CAR)).status, 403);
  assert.equal((await call('money', 'POST', '/api/cars', CAR)).status, 403);
  const r = await call('boss', 'POST', '/api/cars', CAR); assert.equal(r.status, 201); car = r.body.id;
  assert.equal((await call('boss', 'POST', '/api/cars', CAR)).status, 409, 'same VIN');
  assert.equal((await call('boss', 'POST', '/api/cars', { ...CAR, vin: '', bought_on: '2026-02-31' })).status, 400);
  assert.equal((await call('boss', 'POST', `/api/cars/${car}/costs`, { kind: 'repair', amount_cents: 50000 })).status, 201);
  assert.equal((await one('money', car)).cost_cents, 1050000);
  const s = await one('seller', car);
  assert.ok(!('cost_cents' in s) && !('min_price_cents' in s));
  assert.equal((await call('seller', 'GET', '/api/showroom')).body.month, undefined);
  assert.equal((await call('seller', 'GET', `/api/cars/${car}/costs`)).status, 403);
  assert.equal((await call('park', 'GET', '/api/showroom')).status, 403);
  assert.equal((await call('boss', 'GET', '/api/parking')).status, 403);
});
test('test drives do not overlap', async () => {
  const at = h => new Date(Date.now() + h * 36e5).toISOString();
  const d = h => call('seller', 'POST', `/api/cars/${car}/drives`, { ...K, at: at(h) });
  assert.equal((await d(24)).status, 201); assert.equal((await d(24.5)).status, 409); assert.equal((await d(26)).status, 201);
  const l = (await call('seller', 'GET', '/api/showroom')).body.drives; assert.equal(l.length, 2);
  assert.equal((await call('seller', 'POST', `/api/drives/${l[0].id}/done`)).status, 200);
  assert.equal((await call('seller', 'POST', `/api/drives/${l[0].id}/done`)).status, 409);
});
test('sell: lowest price, and one buyer only', async () => {
  const sell = (n, price, dep = 0) => call(n, 'POST', `/api/cars/${car}/sell`, { ...K, price_cents: price, deposit_cents: dep, method: 'cash' });
  assert.equal((await sell('seller', 1390000)).status, 403);
  assert.equal((await sell('seller', 1400000, 1400001)).status, 400);
  const r = await Promise.all([sell('seller', 1450000, 100000), sell('boss', 1450000, 100000)]);
  assert.deepEqual(r.map(x => x.status).sort(), [201, 409]); sale = r.find(x => x.status === 201).body.id;
  assert.equal((await call('boss', 'PUT', `/api/cars/${car}`, CAR)).status, 409);
});
test('pay, papers, hand over, profit', async () => {
  const pay = (amount, paid) => call('seller', 'POST', `/api/sales/${sale}/pay`, { amount_cents: amount, paid_cents: paid, method: 'bank' });
  const over = () => call('papers', 'POST', `/api/sales/${sale}/handover`);
  assert.equal((await pay(1350001, 100000)).status, 400);
  assert.equal((await over()).status, 409);
  const two = await Promise.all([pay(500000, 100000), pay(500000, 100000)]);
  assert.deepEqual(two.map(x => x.status).sort(), [200, 409], 'double tap counts once');
  assert.equal((await pay(850000, 600000)).status, 200);
  assert.equal((await over()).status, 409);
  for (const paper of ['contract', 'id', 'invoice', 'ownership', 'insurance']) assert.equal((await call('papers', 'POST', `/api/sales/${sale}/paper`, { paper, done: true })).status, 200);
  assert.equal((await call('seller', 'POST', `/api/sales/${sale}/handover`)).status, 403);
  assert.equal((await over()).status, 200); assert.equal((await over()).status, 409);
  assert.deepEqual((await call('boss', 'GET', '/api/showroom')).body.month, { sold: 1, profit_cents: 400000 });
  assert.equal((await call('boss', 'POST', `/api/sales/${sale}/cancel`, { refund: 'cash', paid_cents: 1450000 })).status, 409);
});
test('cancel returns the deposit and puts the car back', async () => {
  const c = (await call('boss', 'POST', '/api/cars', CAR)).body.id;
  const s = (await call('seller', 'POST', `/api/cars/${c}/sell`, { ...K, price_cents: 1500000, deposit_cents: 20000, method: 'card' })).body.id;
  assert.equal((await call('seller', 'POST', `/api/sales/${s}/cancel`, { refund: 'card', paid_cents: 20000 })).status, 403);
  assert.equal((await call('boss', 'POST', `/api/sales/${s}/cancel`, { refund: 'card', paid_cents: 20000 })).status, 200);
  assert.equal((await one('seller', c)).status, 'for_sale');
});
test('money adds up across businesses, and each manager sees only their own', async () => {
  const m = (await call('ceo', 'GET', '/api/money')).body;
  assert.deepEqual(m.units, [{ name: 'Parking', cash: 0, card: 0, bank: 0 }, { name: 'Car showroom', cash: 100000, card: 0, bank: 1350000 }]);
  assert.equal(m.week[6].bank, 1350000);
  assert.deepEqual((await call('park', 'GET', '/api/money')).body.units.map(u => u.name), ['Parking']);
  assert.equal((await call('park', 'GET', '/api/money')).body.people.length, 0);
});
