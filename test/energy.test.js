const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
let srv, base;
const PW = 'test-pass-1', who = {};
const people = { ceo: 'ceo', boss: 'energy_manager', help: 'charger_support', tech: 'charger_technician', wash: 'wash_supervisor', money: 'finance_head' };
const call = async (n, method, path, body) => {
  const r = await fetch(base + '/api' + path, { method, headers: { 'content-type': 'application/json', cookie: who[n] || '' }, body: body && JSON.stringify(body) });
  if (r.headers.get('set-cookie')) who[n] = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, body: await r.json() };
};
const st = async (...a) => (await call(...a)).status;
const get = async () => (await call('boss', 'GET', '/energy')).body;
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup(); await setup();
  const h = await hashPassword(PW); let i = 0;
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
  for (const [n, role] of Object.entries(people)) {
    const phone = '+1555000300' + i++;
    await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key,location_id,unit_id)
      select $1::text,$2,$3,false,r.key,u.location_id,u.id from roles r left join units u on u.kind=r.unit_kind where r.key=$4`, [n, phone, h, role]);
    assert.equal(await st(n, 'POST', '/login', { phone, password: PW }), 200);
  }
});
after(async () => { srv.close(); await pool.end(); });

test('25 chargers, and only energy staff can use them', async () => {
  const e = await get(); assert.equal(e.chargers.length, 25); assert.equal(e.week.length, 7);
  assert.equal(await st('wash', 'GET', '/energy'), 403); assert.equal(await st('money', 'GET', '/energy'), 200);
  const c = e.chargers[0].id;
  assert.equal(await st('tech', 'POST', `/chargers/${c}/start`, { plate: 'EV001' }), 403);
  assert.equal(await st('money', 'POST', `/chargers/${c}/fault`, { note: 'x' }), 403);
  assert.equal(await st('help', 'PUT', '/energy/prices', { ac_mills: 1, dc_mills: 1 }), 403);
});
test('charge: one car per charger, price fixed at the start, paid once', async () => {
  const c = (await get()).chargers[0].id;
  assert.deepEqual((await Promise.all(['EV001', 'EV002'].map(plate => st('help', 'POST', `/chargers/${c}/start`, { plate })))).sort(), [201, 409]);
  assert.equal(await st('boss', 'PUT', '/energy/prices', { ac_mills: 999, dc_mills: 999 }), 200);
  const s = (await get()).chargers[0].session;
  assert.equal(await st('help', 'POST', `/charges/${s}/stop`, { wh: 300001 }), 400);
  const two = await Promise.all([1, 2].map(() => call('help', 'POST', `/charges/${s}/stop`, { wh: 22500, method: 'card' })));
  assert.deepEqual(two.map(r => r.status).sort(), [200, 409]);
  assert.equal(two.find(r => r.status === 200).body.amount_cents, 788, '22.5 kWh at 0.35');
  assert.equal(await st('help', 'POST', `/charges/${s}/pay`, { method: 'cash' }), 409);
  const w = (await get()).week[6]; assert.equal(w.sold_wh, 22500); assert.equal(w.sessions, 1);
  assert.equal((await call('ceo', 'GET', '/money')).body.units.find(u => u.name === 'Solar and EV charging').card, 788);
});
test('pay later, then a mistake is cancelled and refunded', async () => {
  const c = (await get()).chargers[1].id;
  await call('help', 'POST', `/chargers/${c}/start`, { plate: 'EV003' });
  const s = (await get()).chargers[1].session;
  await call('help', 'POST', `/charges/${s}/stop`, { wh: 10000 });
  assert.equal((await get()).unpaid.length, 1);
  assert.deepEqual((await Promise.all([1, 2].map(() => st('help', 'POST', `/charges/${s}/pay`, { method: 'cash' })))).sort(), [200, 409]);
  assert.equal((await get()).unpaid.length, 0);
  assert.equal(await st('help', 'POST', `/charges/${s}/cancel`), 403);
  assert.equal(await st('boss', 'POST', `/charges/${s}/cancel`), 200); assert.equal(await st('boss', 'POST', `/charges/${s}/cancel`), 409);
  assert.equal((await call('boss', 'GET', '/money')).body.units[0].cash, 0);
  assert.equal((await get()).week[6].sessions, 1);
  await setup();
});
test('faults: a broken charger cannot start until it is fixed', async () => {
  const c = (await get()).chargers[2].id;
  assert.equal(await st('help', 'POST', `/chargers/${c}/fault`, { note: '' }), 400);
  assert.equal(await st('help', 'POST', `/chargers/${c}/fault`, { note: 'No power' }), 201); assert.equal(await st('tech', 'POST', `/chargers/${c}/fault`, { note: 'Again' }), 409);
  assert.equal(await st('help', 'POST', `/chargers/${c}/start`, { plate: 'EV004' }), 409);
  assert.equal(await st('help', 'POST', `/chargers/${c}/fixed`), 403); assert.equal(await st('tech', 'POST', `/chargers/${c}/fixed`, { note: 'New fuse' }), 200);
  assert.equal(await st('help', 'POST', `/chargers/${c}/start`, { plate: 'EV004' }), 201);
  assert.equal((await call('tech', 'GET', `/chargers/${c}/history`)).body.faults[0].fixed_by, 'tech');
  assert.equal(await st('boss', 'PUT', `/chargers/${c}`, { kind: 'DC', kw: 60, active: false }), 409);
});
test('chargers and solar numbers', async () => {
  assert.equal((await call('boss', 'POST', '/chargers', { kind: 'DC', kw: 120 })).body.number, 26);
  const c = (await get()).chargers.find(x => x.number === 26).id;
  assert.equal(await st('boss', 'PUT', `/chargers/${c}`, { kind: 'DC', kw: 120, active: false }), 200);
  assert.equal((await get()).chargers.length, 25);
  const day = (await get()).week[5].day;
  for (const n of [400, 420]) assert.equal(await st('tech', 'PUT', '/energy/day', { day, solar_kwh: n, grid_kwh: 30 }), 200);
  assert.equal((await get()).week[5].solar_kwh, 420);
  assert.equal(await st('tech', 'PUT', '/energy/day', { day: '2099-01-01', solar_kwh: 1, grid_kwh: 1 }), 400);
  assert.equal(await st('help', 'PUT', '/energy/day', { day, solar_kwh: 1, grid_kwh: 1 }), 403);
});
