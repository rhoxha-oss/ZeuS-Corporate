const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
let srv, base, city;
const PW = 'test-pass-1', who = {};
const call = async (n, method, path, body, loc) => {
  const r = await fetch(base + '/api' + path, { method, headers: { 'content-type': 'application/json', cookie: who[n] || '', ...(loc ? { 'x-location': String(loc) } : {}) }, body: body && JSON.stringify(body) });
  if (r.headers.get('set-cookie')) who[n] = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, body: await r.json() };
};
const st = async (...a) => (await call(...a)).status;
const login = async (n, phone, first = PW) => {
  assert.equal(await st(n, 'POST', '/login', { phone, password: first }), 200);
  if (first !== PW) assert.equal(await st(n, 'POST', '/password', { current: first, next: PW }), 200);
};
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup();
  const h = await hashPassword(PW);
  await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key) values('Owner','+15550007001',$1,false,'ceo')`, [h]);
  await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key,location_id) select 'Airport boss','+15550007002',$1,false,'location_manager',id from locations`, [h]);
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
  await login('ceo', '+15550007001'); await login('boss', '+15550007002');
});
after(async () => { srv.close(); await pool.end(); });

test('only the CEO adds a location', async () => {
  const me = (await call('ceo', 'GET', '/me')).body;
  assert.deepEqual(me.locations.map(l => l.name), ['Airport Park & Go']); assert.equal(me.kinds.length, 8);
  const boss = (await call('boss', 'GET', '/me')).body; assert.equal(boss.locations, undefined); assert.equal(boss.location.name, 'Airport Park & Go');
  const good = { name: 'City Park', kinds: ['parking', 'wash', 'maintenance'] };
  assert.equal(await st('boss', 'POST', '/locations', good), 403);
  for (const bad of [{ name: ' ' }, { kinds: [] }, { kinds: ['bank'] }, { kinds: ['wash', 'wash'] }, { kinds: 'wash' }]) assert.equal(await st('ceo', 'POST', '/locations', { ...good, ...bad }), 400, JSON.stringify(bad));
  const made = await call('ceo', 'POST', '/locations', good); assert.equal(made.status, 201); city = made.body.id;
  assert.equal(await st('ceo', 'POST', '/locations', good), 409);
  assert.equal((await pool.query('select count(*)::int n from locations')).rows[0].n, 2, 'a refused location leaves nothing behind');
});
test('the CEO works in one location at a time', async () => {
  const there = (await call('ceo', 'GET', '/me', null, city)).body;
  assert.equal(there.location.name, 'City Park'); assert.deepEqual(there.kinds.sort(), ['maintenance', 'parking', 'wash']); assert.equal(there.locations.length, 2);
  for (const junk of ['abc', 999999, '']) assert.equal((await call('ceo', 'GET', '/me', null, junk)).body.location.name, 'Airport Park & Go');
  assert.equal((await call('ceo', 'GET', '/units', null, city)).body.length, 3); assert.equal((await call('ceo', 'GET', '/units')).body.length, 8);
  const p = (await call('ceo', 'GET', '/parking', null, city)).body; assert.equal(p.name, 'Parking'); assert.equal(p.capacity, 50); assert.ok(p.rates.length);
  assert.ok((await call('ceo', 'GET', '/wash', null, city)).body.types.length, 'starts with standard wash prices');
  assert.equal(await st('ceo', 'GET', '/showroom', null, city), 403); assert.equal(await st('ceo', 'GET', '/showroom'), 200);
  assert.deepEqual((await call('ceo', 'GET', '/money', null, city)).body.units.map(u => u.name).sort(), ['Car wash', 'Parking']);
  assert.equal((await call('boss', 'GET', '/me', null, city)).body.location.name, 'Airport Park & Go', 'other staff cannot change location');
  assert.equal((await call('boss', 'GET', '/units', null, city)).body.length, 8);
});
test('staff belong to the location they were added in', async () => {
  const add = (name, phone, role, loc) => st('ceo', 'POST', '/staff', { name, phone, role, password: 'first-pass-1' }, loc);
  assert.equal(await add('City cashier', '+15550007003', 'parking_cashier', city), 201);
  assert.equal(await add('City boss', '+15550007004', 'location_manager', city), 201);
  assert.equal(await add('Money head', '+15550007005', 'finance_head', city), 201);
  assert.equal(await add('City seller', '+15550007006', 'shop_seller', city), 403, 'no shop there yet');
  const names = async loc => (await call('ceo', 'GET', '/staff', null, loc)).body.map(s => s.name).sort();
  assert.deepEqual(await names(city), ['City boss', 'City cashier', 'Money head']); assert.deepEqual(await names(), ['Airport boss', 'Money head']);
  await login('cash', '+15550007003', 'first-pass-1'); await login('cboss', '+15550007004', 'first-pass-1'); await login('fin', '+15550007005', 'first-pass-1');
  const cash = (await call('cash', 'GET', '/me')).body; assert.equal(cash.location.name, 'City Park'); assert.deepEqual(cash.kinds, ['parking']);
  assert.equal((await call('cash', 'GET', '/parking')).body.capacity, 50);
  assert.deepEqual((await call('cboss', 'GET', '/staff')).body.map(s => s.name), ['City cashier']);
  assert.equal(await st('boss', 'PATCH', `/staff/${(await call('ceo', 'GET', '/staff', null, city)).body.find(s => s.name === 'City cashier').id}`, { active: false }), 404, 'the airport manager cannot touch city staff');
  assert.equal((await call('fin', 'GET', '/me', null, city)).body.locations.length, 2, 'heads can switch too');
  assert.equal(await st('fin', 'POST', '/locations', { name: 'Third', kinds: ['wash'] }), 403);
});
test('rename and add businesses', async () => {
  const put = (id, b) => st('ceo', 'PUT', `/locations/${id}`, b);
  assert.equal(await put(city, { name: 'Airport Park & Go', kinds: [] }), 409);
  assert.equal(await put(999999, { name: 'Nowhere', kinds: [] }), 404);
  assert.equal(await put(city, { name: 'City Park North', kinds: ['shop', 'parking'] }), 200);
  const there = (await call('ceo', 'GET', '/me', null, city)).body;
  assert.equal(there.location.name, 'City Park North'); assert.deepEqual(there.kinds.sort(), ['maintenance', 'parking', 'shop', 'wash']);
  assert.equal(await st('ceo', 'GET', '/shop', null, city), 200);
  await setup(); // updating the live app keeps added locations as they are
  assert.equal((await call('ceo', 'GET', '/units', null, city)).body.length, 4); assert.equal((await call('ceo', 'GET', '/units')).body.length, 8);
});
