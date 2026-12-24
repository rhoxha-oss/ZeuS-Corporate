const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) throw new Error('Set TEST_DATABASE_URL to a database with "test" in its name.');
process.env.DATABASE_URL = url;
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool, setup, hashPassword } = require('../db');
let srv, base, job;
const PW = 'test-pass-1', who = {};
const people = { ceo: 'ceo', boss: 'maintenance_manager', mech: 'mechanic', el: 'electrician', washer: 'washer', till: 'parking_cashier', money: 'finance_head' };
const call = async (n, method, path, body) => {
  const r = await fetch(base + '/api' + path, { method, headers: { 'content-type': 'application/json', cookie: who[n] || '' }, body: body && JSON.stringify(body) });
  if (r.headers.get('set-cookie')) who[n] = r.headers.get('set-cookie').split(';')[0];
  return { status: r.status, body: await r.json() };
};
const st = async (...a) => (await call(...a)).status;
const R = { title: 'Pressure washer leaks', place: 'Bay 1', kind: 'mechanic', urgent: true };
before(async () => {
  await pool.query('drop schema public cascade; create schema public');
  await setup(); await setup();
  const h = await hashPassword(PW); let i = 0;
  srv = require('../app').listen(0); base = 'http://localhost:' + srv.address().port;
  for (const [n, role] of Object.entries(people)) {
    const phone = '+1555000500' + i++;
    await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key,location_id,unit_id)
      select $1::text,$2,$3,false,r.key,u.location_id,u.id from roles r left join units u on u.kind=r.unit_kind where r.key=$4`, [n, phone, h, role]);
    assert.equal(await st(n, 'POST', '/login', { phone, password: PW }), 200);
  }
});
after(async () => { srv.close(); await pool.end(); });

test('anyone can report a problem, but only once', async () => {
  const m = (await call('washer', 'GET', '/jobs/mine')).body; R.where = m.my_place;
  assert.ok(m.places.length >= 6 && !m.places.some(p => p.name === 'Maintenance'));
  assert.equal(m.places.find(p => p.id === m.my_place).name, 'Car wash');
  assert.equal(await st('washer', 'POST', '/jobs', { ...R, title: ' ' }), 400);
  assert.equal(await st('washer', 'POST', '/jobs', { ...R, kind: 'magic' }), 400);
  assert.equal(await st('washer', 'POST', '/jobs', { ...R, where: 99999 }), 400);
  assert.deepEqual((await Promise.all([1, 2].map(() => st('washer', 'POST', '/jobs', R)))).sort(), [201, 409], 'double tap');
  assert.equal(await st('till', 'POST', '/jobs', { title: 'Barrier is stuck', where: null, kind: 'other' }), 201);
  const mine = (await call('washer', 'GET', '/jobs/mine')).body.jobs;
  assert.equal(mine.length, 1); assert.equal(mine[0].place_unit, 'Car wash'); assert.ok(!('cost_cents' in mine[0]));
  assert.equal(await st('washer', 'GET', '/maintenance'), 403);
});
test('the team starts and finishes jobs', async () => {
  const d = (await call('mech', 'GET', '/maintenance')).body;
  assert.equal(d.jobs.length, 2); assert.equal(d.jobs[0].title, R.title, 'urgent first'); assert.equal(d.workers, undefined);
  job = d.jobs[0].id; const go = (n, what, body) => st(n, 'POST', `/jobs/${job}/${what}`, body);
  assert.equal(await go('washer', 'start'), 403);
  assert.deepEqual((await Promise.all([1, 2].map(() => go('mech', 'start')))).sort(), [200, 409], 'double tap');
  assert.equal(await go('el', 'finish', { note: 'Done', cost_cents: 0 }), 409, 'it is the mechanic\'s job');
  assert.equal(await go('mech', 'finish', { note: '', cost_cents: 0 }), 400);
  assert.equal(await go('mech', 'finish', { note: 'New hose', cost_cents: -5 }), 400);
  assert.equal(await go('mech', 'finish', { note: 'New hose', cost_cents: 2350 }), 200);
  const after = (await call('money', 'GET', '/maintenance')).body; assert.equal(after.month_cost, 2350); assert.equal(after.done[0].worker, 'mech');
  const mine = (await call('washer', 'GET', '/jobs/mine')).body.jobs[0]; assert.equal(mine.status, 'done'); assert.equal(mine.done_note, 'New hose');
});
test('the manager gives, cancels and reopens jobs', async () => {
  const d = (await call('boss', 'GET', '/maintenance')).body, barrier = d.jobs[0].id, el = d.workers.find(w => w.name === 'el').id;
  const go = (n, what, body, j = barrier) => st(n, 'POST', `/jobs/${j}/${what}`, body);
  assert.deepEqual(d.workers.map(w => w.name).sort(), ['boss', 'el', 'mech']);
  assert.equal(await go('mech', 'assign', { worker: el }), 403);
  const outsider = (await pool.query(`select id from staff where name='washer'`)).rows[0].id;
  assert.equal(await go('boss', 'assign', { worker: outsider }), 400);
  assert.equal(await go('boss', 'assign', { worker: el }), 200);
  assert.equal(await go('mech', 'start'), 409, 'given to the electrician');
  assert.equal(await go('el', 'start'), 200);
  assert.equal(await go('boss', 'cancel', { note: '' }), 400);
  assert.equal(await go('el', 'cancel', { note: 'x' }), 403);
  assert.equal(await go('boss', 'cancel', { note: 'Reported twice' }), 200);
  assert.equal(await go('el', 'finish', { note: 'x', cost_cents: 0 }), 409);
  assert.equal(await go('boss', 'cost', { cost_cents: 3000 }, job), 200);
  assert.equal(await go('boss', 'reopen', undefined, job), 200);
  await setup(); // updating the live app keeps the jobs
  const now = (await call('ceo', 'GET', '/maintenance')).body;
  assert.equal(now.jobs.length, 1); assert.equal(now.jobs[0].cost_cents, 3000); assert.equal(now.month_cost, 0); assert.equal(now.done[0].status, 'cancelled');
});
