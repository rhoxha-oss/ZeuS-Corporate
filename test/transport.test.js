const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
let srv, base, today, tomorrow, ride, R;
const PW = 'test-pass-1', who = {}, ids = {};
const people = { ceo: 'ceo', boss: 'transport_manager', drv: 'staff_driver', drv2: 'staff_driver', a: 'washer', b: 'parking_cashier', c: 'shop_seller' };
const call = async (n, method, path, body) => {
  const r = await fetch(base + '/api' + path, { method, headers: { 'content-type': 'application/json', cookie: who[n] || '' }, body: body && JSON.stringify(body) });
  if (r.headers.get('set-cookie')) who[n] = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, body: await r.json() };
};
const st = async (...a) => (await call(...a)).status;
const mine = async n => (await call(n, 'GET', '/transport/mine')).body;
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup(); await setup();
  const h = await hashPassword(PW); let i = 0;
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
  for (const [n, role] of Object.entries(people)) {
    const phone = '+1555000600' + i++;
    ids[n] = (await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key,location_id,unit_id)
      select $1::text,$2,$3,false,r.key,u.location_id,u.id from roles r left join units u on u.kind=r.unit_kind where r.key=$4 returning id`, [n, phone, h, role])).rows[0].id;
    assert.equal(await st(n, 'POST', '/login', { phone, password: PW }), 200);
  }
});
after(async () => { srv.close(); await pool.end(); });

test('each person sets their own pickup place', async () => {
  const put = (b, n = 'a') => st(n, 'PUT', '/transport/mine', b);
  assert.deepEqual(await mine('a'), { needs_ride: false, pickup: '', pin: false, rides: [] });
  assert.equal(await put({ needs_ride: true, pickup: ' ' }), 400);
  assert.equal(await put({ needs_ride: true, pickup: 'Market square', pin: { lat: 999, lng: 19.7 } }), 400);
  assert.equal(await put({ needs_ride: true, pickup: 'Market square', pin: { lat: 41.4, lng: 19.7 } }), 200);
  assert.equal(await put({ needs_ride: true, pickup: 'Market square', pin: 'keep' }), 200); assert.equal((await mine('a')).pin, true);
  assert.equal(await put({ needs_ride: true, pickup: 'Bus station', pin: 'keep' }), 200); assert.equal((await mine('a')).pin, false, 'a new place removes the old map position');
  assert.equal(await st('a', 'GET', '/transport'), 403);
  assert.equal(await st('a', 'PUT', `/transport/people/${ids.b}`, { needs_ride: true, pickup: 'School street' }), 403);
  assert.equal(await st('boss', 'PUT', `/transport/people/${ids.b}`, { needs_ride: true, pickup: 'School street' }), 200);
});
test('the coordinator plans a ride; nobody is on two rides', async () => {
  const d = (await call('boss', 'GET', '/transport')).body; today = d.today;
  tomorrow = new Date(new Date(today + 'T12:00:00Z').getTime() + 864e5).toISOString().slice(0, 10);
  assert.deepEqual(d.drivers.map(x => x.name), ['boss', 'drv', 'drv2']);
  assert.deepEqual(d.people.filter(p => p.needs_ride).map(p => [p.name, p.pickup, p.unit]), [['a', 'Bus station', 'Car wash'], ['b', 'School street', 'Parking']]);
  R = { day: today, time: '23:30', direction: 'to_work', vehicle: 'Van 1', seats: 3, driver: ids.drv, passengers: [{ id: ids.b }, { id: ids.a, time: '06:10' }, { id: ids.c, time: '05:50' }] };
  const post = b => st('boss', 'POST', '/rides', b);
  assert.equal(await st('drv', 'POST', '/rides', R), 403);
  for (const bad of [{ day: '2026-02-31' }, { time: '25:00' }, { direction: 'up' }, { vehicle: ' ' }, { seats: 2 }, { driver: ids.a }, { passengers: [{ id: ids.a }, { id: ids.a }] }, { passengers: [{ id: 999999 }] }])
    assert.equal(await post({ ...R, ...bad }), 400, JSON.stringify(bad));
  assert.deepEqual((await Promise.all([1, 2].map(() => post(R)))).sort(), [201, 409], 'two planners at once');
  assert.equal(await post({ ...R, direction: 'to_home', time: '23:45', driver: null }), 201, 'the way home is another ride');
  const mineD = (await call('drv', 'GET', '/transport')).body;
  assert.equal(mineD.rides.length, 1); assert.equal(mineD.people, undefined); ride = mineD.rides[0].id;
  assert.deepEqual(mineD.rides[0].people.map(p => [p.name, p.time]), [['c', '05:50'], ['a', '06:10'], ['b', '']], 'earliest pickup first');
  assert.ok(mineD.rides[0].people[0].phone.startsWith('+1555'));
  assert.equal((await call('drv2', 'GET', '/transport')).body.rides.length, 0, 'other drivers do not see these passengers');
  const m = await mine('a'); assert.equal(m.rides.length, 2); assert.equal(m.rides[0].driver, 'drv'); assert.equal(m.rides[0].pickup_time, '06:10'); assert.equal(m.rides[0].at, '23:30');
});
test('the driver starts, marks every passenger and finishes', async () => {
  const go = (n, what, body) => st(n, 'POST', `/rides/${ride}/${what}`, body);
  assert.equal(await go('drv2', 'start'), 403); assert.equal(await go('a', 'start'), 403);
  assert.equal(await go('drv', 'seat', { staff: ids.a, status: 'in' }), 409, 'start first');
  assert.deepEqual((await Promise.all([1, 2].map(() => go('drv', 'start')))).sort(), [200, 409]);
  assert.equal(await go('drv', 'finish'), 409, 'passengers not marked');
  assert.equal(await go('drv', 'seat', { staff: ids.a, status: 'in' }), 200); assert.equal(await go('drv', 'seat', { staff: ids.c, status: 'absent' }), 200);
  assert.equal(await go('drv', 'seat', { staff: ids.boss, status: 'in' }), 404); assert.equal(await go('drv', 'seat', { staff: ids.b, status: 'flying' }), 400);
  assert.equal(await go('drv', 'seat', { staff: ids.b, status: 'in' }), 200);
  assert.equal(await go('drv', 'finish'), 200);
  assert.equal((await mine('a')).rides.length, 1, 'only the ride home is left');
});
test('copy, change and cancel', async () => {
  const copy = () => call('boss', 'POST', `/rides/${ride}/copy`, { day: tomorrow });
  const first = await copy(); assert.equal(first.status, 201); assert.equal((await copy()).status, 409);
  const next = (await call('boss', 'GET', '/transport?day=' + tomorrow)).body;
  assert.equal(next.day, tomorrow); assert.equal(next.rides.length, 1); assert.equal(next.rides[0].status, 'planned'); assert.deepEqual(next.rides[0].people.map(p => p.status), ['booked', 'booked', 'booked']);
  assert.equal(next.rides[0].at, '23:30'); assert.equal(new Date(next.rides[0].starts_at).toLocaleTimeString('en-GB', { timeZone: 'Europe/Tirane', hour: '2-digit', minute: '2-digit' }), '23:30');
  const id = first.body.id, edit = b => st('boss', 'PUT', `/rides/${id}`, { ...R, day: tomorrow, ...b });
  assert.equal(await edit({ seats: 2, passengers: [{ id: ids.a, time: '06:00' }] }), 200);
  assert.equal((await call('boss', 'GET', '/transport?day=' + tomorrow)).body.rides[0].people.length, 1);
  assert.equal(await st('boss', 'PUT', `/rides/${ride}`, R), 409, 'a finished ride cannot change');
  assert.equal(await st('drv', 'POST', `/rides/${id}/cancel`), 403); assert.equal(await st('boss', 'POST', `/rides/${id}/cancel`), 200);
  assert.equal((await copy()).status, 201, 'a cancelled ride does not block a new one');
  await setup(); // updating the live app keeps rides and pickup places
  assert.equal((await mine('a')).pickup, 'Bus station');
  assert.ok(!(await call('ceo', 'GET', '/money')).body.units.some(u => /transport|Maintenance/.test(u.name)));
});
