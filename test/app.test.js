// Runs against a throwaway database: TEST_DATABASE_URL is wiped each time.
const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
const { price } = require('../public/rules');
let srv, base;
const iso = d => new Date(Date.now() + d * 864e5).toISOString();
function client() {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie }, body: body && JSON.stringify(body) });
    const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { status: r.status, body: await r.json() };
  };
}
const PW = 'first-pass-1', PW2 = 'second-pass-2';
const ceo = client(), mgr = client(), cashier = client(), gate = client(), hr = client();
async function join(by, api, name, phone, role) {
  assert.equal((await by('POST', '/api/staff', { name, phone, role, password: PW })).status, 201);
  await api('POST', '/api/login', { phone, password: PW });
  assert.equal((await api('GET', '/api/parking')).status, 403, 'must change password first');
  assert.equal((await api('POST', '/api/password', { current: PW, next: PW2 })).status, 200);
}
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup(); await setup();
  await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key) values('Owner','+10000000001',$1,false,'ceo')`, [await hashPassword(PW)]);
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
});
after(async () => { srv.close(); await pool.end(); });

test('price: started days, and longer never costs less', () => {
  const r = [{ min_days: 1, day_cents: 1000 }, { min_days: 4, day_cents: 800 }, { min_days: 8, day_cents: 600 }];
  const p = d => price(r, 0, d * 864e5).cents;
  assert.equal(p(0.1), 1000); assert.equal(p(1), 1000); assert.equal(p(1.01), 2000); assert.equal(p(4), 3200); assert.equal(p(10), 6000);
  for (let d = 1; d < 40; d++) assert.ok(p(d + 1) >= p(d));
});
test('login: closed without it, wrong password refused', async () => {
  assert.equal((await ceo('GET', '/api/units')).status, 401);
  assert.equal((await ceo('POST', '/api/login', { phone: '+10000000001', password: 'nope' })).status, 401);
  assert.equal((await ceo('POST', '/api/login', { phone: '+1 000 000 0001', password: PW })).status, 200);
  assert.equal((await ceo('GET', '/api/units')).body.length, 8);
});
test('staff: each level adds only people below it, in its own business', async () => {
  await join(ceo, mgr, 'Manager', '+10000000002', 'parking_manager');
  await join(mgr, cashier, 'Cashier', '+10000000003', 'parking_cashier');
  await join(mgr, gate, 'Gate', '+10000000004', 'gate_attendant');
  await join(ceo, hr, 'HR', '+10000000005', 'hr_head');
  const add = (api, role) => api('POST', '/api/staff', { name: 'X', phone: '+10000000099', role, password: PW });
  for (const role of ['ceo', 'parking_manager', 'location_manager', 'washer', 'hr_head']) assert.equal((await add(mgr, role)).status, 403, role);
  assert.equal((await add(hr, 'finance_head')).status, 403);
  assert.equal((await add(cashier, 'gate_attendant')).status, 403);
  assert.equal((await mgr('GET', '/api/units')).body.length, 1);
  assert.deepEqual((await mgr('GET', '/api/staff')).body.map(s => s.name).sort(), ['Cashier', 'Gate']);
  const mgrId = (await ceo('GET', '/api/staff')).body.find(s => s.name === 'Manager').id;
  assert.equal((await mgr('PATCH', '/api/staff/' + mgrId, { password: PW })).status, 404);
  assert.equal((await hr('GET', '/api/parking')).status, 403);
});
test('parking: arrive, pay, leave', async () => {
  const a = await gate('POST', '/api/stays', { plate: 'aa 123-bb', to: iso(2), arrive_now: true });
  assert.equal(a.status, 201); assert.equal(a.body.plate, 'AA123BB'); assert.equal(a.body.space, 1);
  assert.equal((await gate('POST', '/api/stays', { plate: 'AA123BB', to: iso(2), arrive_now: true })).status, 409);
  const leave = `/api/stays/${a.body.id}/leave`;
  assert.equal((await gate('POST', leave, { method: 'cash', expected: 1000 })).status, 403);
  assert.equal((await cashier('POST', leave, { method: 'cash', expected: 1 })).status, 409);
  const two = await Promise.all([1, 2].map(() => cashier('POST', leave, { method: 'cash', expected: 1000 })));
  assert.deepEqual(two.map(r => r.status).sort(), [200, 409], 'a car is charged once');
  assert.equal((await mgr('GET', '/api/parking')).body.income_today, 1000);
  assert.equal((await gate('GET', '/api/parking')).body.income_today, undefined);
  assert.equal((await gate('GET', '/api/money')).status, 403);
  const m = (await mgr('GET', '/api/money')).body;
  assert.equal(m.week.length, 7); assert.equal(m.week[6].cash, 1000); assert.deepEqual(m.people, [{ name: 'Cashier', cash: 1000, card: 0, bank: 0 }]);
});
test('parking refund: managers only, never more than was paid, never twice by accident', async () => {
  const shift = client(); await join(mgr, shift, 'Shift', '+10000000077', 'parking_supervisor');
  const find = async who => (await who('GET', '/api/stays?status=left&q=AA123BB')).body[0];
  const s = await find(mgr), url = `/api/stays/${s.id}/refund`, r = (who, cents, refunded, note = 'Charged by mistake') => who('POST', url, { cents, refunded, note }).then(x => x.status);
  assert.equal(s.payments.length, 1); assert.equal(s.payments[0].cents, 1000);
  assert.equal((await find(gate)).payments, undefined, 'gate staff do not see amounts');
  for (const who of [shift, cashier, gate]) assert.equal(await r(who, 100, 0), 403);
  assert.equal(await r(mgr, 100, 0, ' '), 400); assert.equal(await r(mgr, -100, 0), 400); assert.equal(await r(mgr, 1001, 0), 409);
  assert.deepEqual((await Promise.all([1, 2].map(() => r(mgr, 400, 0)))).sort(), [200, 409], 'double tap');
  assert.equal(await r(mgr, 601, 400), 409); assert.equal(await r(ceo, 600, 400), 200); assert.equal(await r(mgr, 1, 1000), 409);
  assert.deepEqual((await find(cashier)).payments.map(x => x.cents), [1000, -400, -600]);
  assert.equal((await mgr('GET', '/api/parking')).body.income_today, 0);
  await setup(); // updating the live app keeps refunds
  await assert.rejects(pool.query(`insert into payments(unit_id,stay_id,amount_cents,method,taken_by) select unit_id,stay_id,1000,'cash',taken_by from payments where stay_id=$1 limit 1`, [s.id]), /stay_charged_once/);
});
test('parking: never overbooked, even at the same moment', async () => {
  assert.equal((await gate('PUT', '/api/parking', { capacity: 2, rates: [{ min_days: 1, day_cents: 1 }] })).status, 403);
  assert.equal((await mgr('PUT', '/api/parking', { capacity: 2, rates: [{ min_days: 2, day_cents: 1 }] })).status, 400);
  assert.equal((await mgr('PUT', '/api/parking', { capacity: 2, rates: [{ min_days: 1, day_cents: 500 }] })).status, 200);
  const r = await Promise.all([1, 2, 3, 4].map(n => gate('POST', '/api/stays', { plate: 'CAR' + n, to: iso(1), arrive_now: true })));
  assert.deepEqual(r.map(x => x.status).sort(), [201, 201, 409, 409]);
  assert.equal((await gate('POST', '/api/stays', { plate: 'LATER', from: iso(3), to: iso(5) })).status, 201);
  assert.equal((await mgr('PUT', '/api/parking', { capacity: 1, rates: [{ min_days: 1, day_cents: 500 }] })).status, 409);
});
test('bookings: search, cancel, bad input', async () => {
  const f = (await gate('GET', '/api/stays?status=booked&q=late')).body; assert.equal(f.length, 1);
  assert.equal((await gate('GET', '/api/stays?status=booked&q=%25')).body.length, 0);
  assert.equal((await gate('POST', `/api/stays/${f[0].id}/cancel`)).status, 200);
  assert.equal((await gate('POST', `/api/stays/${f[0].id}/arrive`)).status, 409);
  assert.equal((await gate('POST', '/api/stays', { plate: 'ABC1', from: iso(3), to: iso(1) })).status, 400);
  assert.equal((await gate('POST', '/api/stays/abc/arrive')).status, 404);
});
test('switching a person off ends their access at once', async () => {
  const g = (await mgr('GET', '/api/staff')).body.find(s => s.name === 'Gate').id;
  await mgr('PATCH', '/api/staff/' + g, { active: false });
  assert.equal((await gate('GET', '/api/parking')).status, 401);
  assert.equal((await gate('POST', '/api/login', { phone: '+10000000004', password: PW2 })).status, 401);
});
test('five wrong passwords lock the account', async () => {
  const x = client(), l = p => x('POST', '/api/login', { phone: '+10000000003', password: p });
  for (let i = 0; i < 5; i++) assert.equal((await l('wrong')).status, 401);
  assert.equal((await l(PW2)).status, 429);
});
