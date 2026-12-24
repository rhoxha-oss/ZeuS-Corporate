const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const { pool, tx, addUnits, kinds, hashPassword, checkPassword } = require('./db');
const { price, cleanPlate, cleanPhone } = require('./public/rules');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'X-Robots-Tag': 'noindex',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" });
  if (process.env.NODE_ENV === 'production') res.set('Strict-Transport-Security', 'max-age=31536000');
  if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store');
  next();
});
// The hosting company calls this to check that the app and its database are alive.
app.get('/healthz', async (req, res) => { await pool.query('select 1'); res.json({ ok: true }); });
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '50kb' }));

class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const HOURS = 12;
const log = (db, staffId, action, detail = {}) =>
  db.query('insert into audit_log(staff_id,action,detail) values($1,$2,$3)', [staffId, action, detail]);
const text = (v, max = 80) => String(v ?? '').trim().slice(0, max);
const id = v => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 2147483647) throw new Fail(404, 'Not found.'); return n; };

// ---------- login ----------
const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/' };
let dummy;
app.post('/api/login', async (req, res) => {
  const phone = cleanPhone(req.body?.phone), pw = String(req.body?.password || '');
  const s = (await pool.query('select * from staff where phone=$1', [phone])).rows[0];
  const bad = () => new Fail(401, 'Phone number or password is wrong.');
  dummy ||= await hashPassword('no such person');
  const ok = await checkPassword(pw, s ? s.password_hash : dummy);
  if (!s || !s.active) throw bad();
  if (s.locked_until > new Date()) throw new Fail(429, 'Too many tries. Wait 15 minutes, or ask your manager for a new password.');
  if (!ok) {
    await pool.query(`update staff set failed_logins = case when failed_logins>=4 then 0 else failed_logins+1 end,
      locked_until = case when failed_logins>=4 then now()+interval '15 minutes' end where id=$1`, [s.id]);
    throw bad();
  }
  await pool.query('update staff set failed_logins=0, locked_until=null where id=$1', [s.id]);
  await pool.query('delete from sessions where expires_at < now()');
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query('insert into sessions values($1,$2,$3)', [sha(token), s.id, new Date(Date.now() + HOURS * 36e5)]);
  await log(pool, s.id, 'login');
  res.cookie('sid', token, { ...cookie, maxAge: HOURS * 36e5 }).json({ ok: true });
});

const sid = req => /(?:^|;\s*)sid=([0-9a-f]{64})/.exec(req.headers.cookie || '')?.[1];
app.use('/api', async (req, res, next) => {
  const token = sid(req);
  const me = token && (await pool.query(`select s.id,s.name,s.phone,s.password_hash,s.must_change,s.location_id,s.unit_id,
      r.key role_key,r.name role,r.rank,r.perms from sessions x join staff s on s.id=x.staff_id join roles r on r.key=s.role_key
      where x.token_hash=$1 and x.expires_at>now() and s.active`, [sha(token)])).rows[0];
  if (!me) throw new Fail(401, 'Please log in.');
  req.me = me;
  // People who belong to no single location (CEO, heads) work in one location at a time, chosen in the app.
  me.everywhere = me.location_id === null;
  if (me.everywhere) me.location_id = (await pool.query('select id from locations order by (id=$1) desc,id limit 1', [Number(req.headers['x-location']) | 0])).rows[0].id;
  if (me.must_change && !['/me', '/password', '/logout'].includes(req.path)) throw new Fail(403, 'Choose your own password first.');
  next();
});
const need = perm => (req, res, next) => next(req.me.perms.includes(perm) ? undefined : new Fail(403, 'Your role does not allow this.'));

app.post('/api/logout', async (req, res) => {
  await pool.query('delete from sessions where token_hash=$1', [sha(sid(req))]);
  res.clearCookie('sid', cookie).json({ ok: true });
});
app.get('/api/me', async (req, res) => {
  const { id, name, role, rank, perms, must_change } = req.me;
  const [all, units] = await Promise.all([pool.query('select id,name from locations order by id'),
    pool.query('select kind from units where location_id=$1 and live and ($2::int is null or id=$2)', [req.me.location_id, req.me.unit_id])]);
  res.json({ id, name, role, rank, perms, must_change, location: all.rows.find(l => l.id === req.me.location_id), kinds: units.rows.map(u => u.kind),
    ...(req.me.everywhere && !must_change ? { locations: all.rows } : {}) });
});

// ---------- locations ----------
const placeOf = body => {
  const name = text(body?.name, 60), list = body?.kinds;
  if (name.length < 2) throw new Fail(400, 'Enter the name of the location.');
  if (!Array.isArray(list) || !list.every(k => kinds.includes(k)) || new Set(list).size !== list.length) throw new Fail(400, 'Choose at least one business.');
  return { name, list };
};
const sameName = e => { if (e.code === '23505') throw new Fail(409, 'A location with this name already exists.'); throw e; };
app.post('/api/locations', need('locations.manage'), async (req, res) => {
  const { name, list } = placeOf(req.body);
  if (!list.length) throw new Fail(400, 'Choose at least one business.');
  const loc = await tx(async db => {
    const l = (await db.query(`insert into locations(name,timezone,currency) select $1,timezone,currency from locations where id=$2 returning id`, [name, req.me.location_id])).rows[0].id;
    await addUnits(db, l, list);
    await log(db, req.me.id, 'location.add', { location: l, kinds: list });
    return l;
  }).catch(sameName);
  res.status(201).json({ id: loc });
});
// Renames a location and adds businesses to it. A business is never removed: its records must stay.
app.put('/api/locations/:id', need('locations.manage'), async (req, res) => {
  const { name, list } = placeOf(req.body);
  await tx(async db => {
    if (!(await db.query('update locations set name=$2 where id=$1', [id(req.params.id), name])).rowCount) throw new Fail(404, 'Not found.');
    await addUnits(db, id(req.params.id), list);
    await log(db, req.me.id, 'location.edit', { location: id(req.params.id), kinds: list });
  }).catch(sameName);
  res.json({ ok: true });
});
app.post('/api/password', async (req, res) => {
  const next = String(req.body?.next || '');
  if (!await checkPassword(String(req.body?.current || ''), req.me.password_hash)) throw new Fail(400, 'Your current password is wrong.');
  if (next.length < 8) throw new Fail(400, 'Use at least 8 characters.');
  if (next === req.body.current) throw new Fail(400, 'Choose a different password from the current one.');
  await pool.query('update staff set password_hash=$1, must_change=false where id=$2', [await hashPassword(next), req.me.id]);
  await pool.query('delete from sessions where staff_id=$1 and token_hash<>$2', [req.me.id, sha(sid(req))]);
  await log(pool, req.me.id, 'password.change');
  res.json({ ok: true });
});

// ---------- businesses ----------
const inScope = `($1::int is null or u.location_id=$1) and ($2::int is null or u.id=$2)`;
app.get('/api/units', async (req, res) => {
  const { rows } = await pool.query(`select u.id,u.name,u.kind,u.live,l.name as location,
    (select count(*)::int from staff s where s.unit_id=u.id and s.active) as staff
    from units u join locations l on l.id=u.location_id where ${inScope} order by u.id`, [req.me.location_id, req.me.unit_id]);
  res.json(rows);
});

// ---------- parking ----------
// One unit of each kind in a location.
async function unitOf(req, kind, db = pool, lock = '') {
  const u = (await db.query(`select u.id,u.name,u.capacity,u.location_id,u.vat_percent,l.timezone,l.currency from units u join locations l on l.id=u.location_id
    where u.kind=$3 and u.live and ${inScope} order by u.id limit 1 ${lock}`, [req.me.location_id, req.me.unit_id, kind])).rows[0];
  if (!u) throw new Fail(403, 'You do not work in this business.');
  return u;
}
const carPark = (req, db, lock) => unitOf(req, 'parking', db, lock);
const ratesOf = async (db, unit) => (await db.query('select min_days,day_cents from parking_rates where unit_id=$1 order by min_days', [unit])).rows;
const STAY = `id,plate,customer_name,customer_phone,planned_from,planned_to,status,space,arrived_at,left_at`;

app.get('/api/parking', need('parking.view'), async (req, res) => {
  const p = await carPark(req);
  const { rows: stays } = await pool.query(`select ${STAY},
      (planned_from at time zone $2)::date = (now() at time zone $2)::date as from_today,
      (planned_to at time zone $2)::date <= (now() at time zone $2)::date as to_today
    from parking_stays where unit_id=$1 and status in ('booked','parked') order by planned_from, id`, [p.id, p.timezone]);
  const out = {
    name: p.name, currency: p.currency, capacity: p.capacity, rates: await ratesOf(pool, p.id),
    parked: stays.filter(s => s.status === 'parked').map(s => ({ space: s.space, overdue: s.planned_to < new Date() })),
    arriving: stays.filter(s => s.status === 'booked' && (s.from_today || s.planned_from < new Date())),
    leaving: stays.filter(s => s.status === 'parked' && s.to_today).sort((a, b) => a.planned_to - b.planned_to),
  };
  if (req.me.perms.includes('money.view')) out.income_today = (await pool.query(`select coalesce(sum(amount_cents),0)::int n from payments
    where unit_id=$1 and (taken_at at time zone $2)::date=(now() at time zone $2)::date`, [p.id, p.timezone])).rows[0].n;
  res.json(out);
});

app.get('/api/stays', need('parking.view'), async (req, res) => {
  const p = await carPark(req);
  const status = ['booked', 'parked', 'left', 'cancelled'].includes(req.query.status) ? req.query.status : 'parked';
  const q = text(req.query.q, 40), plate = cleanPlate(q);
  // What was paid is only for people who handle parking money.
  const paid = status === 'left' && ['parking.pay', 'parking.refund'].some(x => req.me.perms.includes(x)) ? `,
    (select json_agg(json_build_object('cents',y.amount_cents,'method',y.method,'note',y.note,'at',y.taken_at,'by',w.name) order by y.id) from payments y join staff w on w.id=y.taken_by where y.stay_id=parking_stays.id) as payments` : '';
  const { rows } = await pool.query(`select ${STAY}${paid} from parking_stays where unit_id=$1 and status=$2
    and ($3='' or ($4<>'' and strpos(plate,$4)>0) or strpos(lower(customer_name),lower($3))>0)
    order by case when status='booked' then planned_from when status='parked' then planned_to end,
      coalesce(left_at,created_at) desc limit 200`, [p.id, status, q, plate]);
  res.json(rows);
});

async function freeSpace(c, p) {
  const r = await c.query(`select n from generate_series(1,$2::int) n where not exists
    (select 1 from parking_stays where unit_id=$1 and status='parked' and space=n) order by n limit 1`, [p.id, p.capacity]);
  if (!r.rowCount) throw new Fail(409, 'The car park is full.');
  return r.rows[0].n;
}
// Cautious: counts every booking that touches the dates, and late cars as still here.
async function checkRoom(c, p, from, to, except = 0) {
  const n = (await c.query(`select count(*)::int n from parking_stays where unit_id=$1 and id<>$4 and status in ('booked','parked')
    and planned_from < $3 and case when status='parked' then greatest(planned_to, now()) else planned_to end > $2`, [p.id, from, to, except])).rows[0].n;
  if (n >= p.capacity) throw new Fail(409, 'No spaces left for those dates.');
}
const notParked = async (c, p, plate) => {
  if ((await c.query(`select 1 from parking_stays where unit_id=$1 and plate=$2 and status='parked'`, [p.id, plate])).rowCount)
    throw new Fail(409, `${plate} is already parked here.`);
};

app.post('/api/stays', need('parking.gate'), async (req, res) => {
  const b = req.body || {}, now = !!b.arrive_now, plate = cleanPlate(b.plate);
  const from = now ? new Date() : new Date(b.from), to = new Date(b.to);
  if (plate.length < 3) throw new Fail(400, 'Enter the plate number.');
  if (isNaN(from) || isNaN(to)) throw new Fail(400, 'Enter the dates.');
  if (to <= from) throw new Fail(400, 'Leaving must be after arriving.');
  if (to < new Date()) throw new Fail(400, 'The leaving time is in the past.');
  if (to - from > 366 * 864e5) throw new Fail(400, 'A stay can be one year at most.');
  const row = await tx(async c => {
    const p = await carPark(req, c, 'for update of u');
    await checkRoom(c, p, from, to);
    let space = null;
    if (now) { await notParked(c, p, plate); space = await freeSpace(c, p); }
    const r = (await c.query(`insert into parking_stays(unit_id,plate,customer_name,customer_phone,planned_from,planned_to,status,space,arrived_at,created_by)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning ${STAY}`,
      [p.id, plate, text(b.name), text(b.phone, 30), from, to, now ? 'parked' : 'booked', space, now ? from : null, req.me.id])).rows[0];
    await log(c, req.me.id, now ? 'stay.arrive' : 'stay.book', { stay: r.id, plate });
    return r;
  });
  res.status(201).json(row);
});

async function lockStay(c, req, want) {
  const p = await carPark(req, c, 'for update of u');
  const s = (await c.query('select * from parking_stays where id=$1 and unit_id=$2 for update', [id(req.params.id), p.id])).rows[0];
  if (!s) throw new Fail(404, 'Not found.');
  if (s.status !== want) throw new Fail(409, `This car is already marked as ${s.status}.`);
  return [p, s];
}
app.post('/api/stays/:id/arrive', need('parking.gate'), async (req, res) => {
  res.json(await tx(async c => {
    const [p, s] = await lockStay(c, req, 'booked');
    if (s.planned_to < new Date()) throw new Fail(409, 'This booking has ended. Cancel it and add the car again.');
    await notParked(c, p, s.plate);
    const space = await freeSpace(c, p);
    await log(c, req.me.id, 'stay.arrive', { stay: s.id, plate: s.plate });
    return (await c.query(`update parking_stays set status='parked',space=$2,arrived_at=now() where id=$1 returning ${STAY}`, [s.id, space])).rows[0];
  }));
});
app.post('/api/stays/:id/cancel', need('parking.gate'), async (req, res) => {
  await tx(async c => {
    const [, s] = await lockStay(c, req, 'booked');
    await c.query(`update parking_stays set status='cancelled' where id=$1`, [s.id]);
    await log(c, req.me.id, 'stay.cancel', { stay: s.id, plate: s.plate });
  });
  res.json({ ok: true });
});
// The price is always worked out here. If it moved since the cashier saw it, they are shown the new one.
app.post('/api/stays/:id/leave', need('parking.pay'), async (req, res) => {
  const { method, expected } = req.body || {};
  if (!['cash', 'card'].includes(method)) throw new Fail(400, 'Choose cash or card.');
  res.json(await tx(async c => {
    const [p, s] = await lockStay(c, req, 'parked');
    const now = new Date(), due = price(await ratesOf(c, p.id), s.arrived_at, now);
    if (due.cents !== expected) throw new Fail(409, 'The price has changed. Check the new amount.');
    await c.query(`update parking_stays set status='left',left_at=$2 where id=$1`, [s.id, now]);
    await c.query('insert into payments(unit_id,stay_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [p.id, s.id, due.cents, method, req.me.id]);
    await log(c, req.me.id, 'stay.leave', { stay: s.id, plate: s.plate, cents: due.cents, method });
    return due;
  }));
});

// Managers only. "refunded" is what the phone showed as already given back, so a double tap cannot refund twice.
app.post('/api/stays/:id/refund', need('parking.refund'), async (req, res) => {
  const { cents, refunded } = req.body || {}, note = text(req.body?.note, 200);
  if (!Number.isInteger(cents) || cents < 1) throw new Fail(400, 'Check the amount.');
  if (!note) throw new Fail(400, 'Write the reason.');
  await tx(async c => {
    const [p, s] = await lockStay(c, req, 'left');
    const { rows } = await c.query('select amount_cents,method from payments where stay_id=$1 order by id', [s.id]);
    const paid = rows.find(x => x.amount_cents >= 0), back = rows.reduce((n, x) => n - Math.min(0, x.amount_cents), 0);
    if (back !== refunded) throw new Fail(409, 'A refund was just given. Close this and look again.');
    if (!paid || cents > paid.amount_cents - back) throw new Fail(409, 'That is more than the customer paid.');
    await c.query('insert into payments(unit_id,stay_id,amount_cents,method,taken_by,note) values($1,$2,$3,$4,$5,$6)', [p.id, s.id, -cents, paid.method, req.me.id, note]);
    await log(c, req.me.id, 'stay.refund', { stay: s.id, plate: s.plate, cents, method: paid.method, note });
  });
  res.json({ ok: true });
});

app.put('/api/parking', need('parking.setup'), async (req, res) => {
  const capacity = Number(req.body?.capacity), rates = req.body?.rates;
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000) throw new Fail(400, 'Spaces must be between 1 and 5000.');
  const okRates = Array.isArray(rates) && rates.length && rates.length <= 10 && rates.every(r => r && Number.isInteger(r.min_days) && r.min_days >= 1 && r.min_days <= 366
    && Number.isInteger(r.day_cents) && r.day_cents >= 0 && r.day_cents <= 1e6)
    && rates.some(r => r.min_days === 1) && new Set(rates.map(r => r.min_days)).size === rates.length;
  if (!okRates) throw new Fail(400, 'Check the prices. One must start from day 1, and each start day can appear once.');
  await tx(async c => {
    const p = await carPark(req, c, 'for update of u');
    const top = (await c.query(`select max(space) n from parking_stays where unit_id=$1 and status='parked'`, [p.id])).rows[0].n;
    if (top > capacity) throw new Fail(409, `A car is parked in space ${top}, so you need at least ${top} spaces.`);
    await c.query('update units set capacity=$2 where id=$1', [p.id, capacity]);
    await c.query('delete from parking_rates where unit_id=$1', [p.id]);
    for (const r of rates) await c.query('insert into parking_rates values($1,$2,$3)', [p.id, r.min_days, r.day_cents]);
    await log(c, req.me.id, 'parking.setup', { capacity, rates });
  });
  res.json({ ok: true });
});

const helpers = { need, unitOf, Fail, log, text, id };
require('./showroom')(app, helpers);
require('./wash')(app, helpers);
require('./offices')(app, helpers);
require('./energy')(app, helpers);
require('./shop')(app, helpers);
require('./maintenance')(app, helpers);
require('./transport')(app, helpers);

// ---------- money, for every business the person can see ----------
app.get('/api/money', need('money.view'), async (req, res) => {
  const L = (await pool.query(`select l.timezone,l.currency from units u join locations l on l.id=u.location_id where ${inScope} order by u.id limit 1`, [req.me.location_id, req.me.unit_id])).rows[0];
  const by = ['cash', 'card', 'bank'].map(m => `coalesce(sum(x.amount_cents) filter (where x.method='${m}'),0)::float8 as ${m}`).join(',');
  const args = [req.me.location_id, req.me.unit_id, L.timezone], today = '(now() at time zone $3)::date', day = '(x.taken_at at time zone $3)::date';
  const [week, units, people] = await Promise.all([
    pool.query(`select to_char(d,'YYYY-MM-DD') as day, ${by} from generate_series(${today}-6,${today},interval '1 day') d
      left join (payments x join units u on u.id=x.unit_id and ${inScope}) on ${day}=d::date group by d order by d`, args),
    pool.query(`select u.name, ${by} from units u left join payments x on x.unit_id=u.id and ${day}>${today}-7
      where u.live and u.kind not in ('maintenance','transport') and ${inScope} group by u.id order by u.id`, args), // these two earn nothing
    pool.query(`select s.name, ${by} from payments x join staff s on s.id=x.taken_by join units u on u.id=x.unit_id
      where (${inScope} or s.unit_id=$2) and ${day}=${today} group by s.id order by s.name`, args),
  ]);
  res.json({ currency: L.currency, week: week.rows, units: units.rows, people: people.rows });
});

// ---------- staff ----------
// A manager sees and changes only people below them, inside their own location and business.
app.get('/api/roles', need('staff.manage'), async (req, res) => {
  const kind = req.me.unit_id && (await pool.query('select kind from units where id=$1', [req.me.unit_id])).rows[0].kind;
  res.json((await pool.query('select key,name,rank,unit_kind,reports_to from roles where rank>$1 and ($2::text is null or unit_kind=$2) order by rank,name', [req.me.rank, kind || null])).rows);
});
// $4: people who belong to no single location (heads) are listed for those who work everywhere.
const below = `r.rank>$3 and (s.location_id=$1 or ($4 and s.location_id is null)) and ($2::int is null or s.unit_id=$2)`;
app.get('/api/staff', need('staff.manage'), async (req, res) => {
  res.json((await pool.query(`select s.id,s.name,s.phone,s.active,r.name as role,r.rank,u.name as unit from staff s join roles r on r.key=s.role_key
    left join units u on u.id=s.unit_id where ${below} order by s.active desc,r.rank,s.name`, [req.me.location_id, req.me.unit_id, req.me.rank, req.me.everywhere])).rows);
});
app.post('/api/staff', need('staff.manage'), async (req, res) => {
  const b = req.body || {}, name = text(b.name), phone = cleanPhone(b.phone);
  if (!name) throw new Fail(400, 'Enter a name.');
  if (!phone) throw new Fail(400, 'Enter the phone number with its country code, like +355 69 123 4567.');
  if (String(b.password || '').length < 8) throw new Fail(400, 'The first password needs at least 8 characters.');
  const role = (await pool.query('select * from roles where key=$1', [text(b.role)])).rows[0];
  if (!role || role.rank <= req.me.rank) throw new Fail(403, 'You cannot give someone this role.');
  let unit = null, loc = role.key === 'location_manager' ? req.me.location_id : null;
  if (role.unit_kind) {
    unit = (await pool.query(`select u.id,u.location_id from units u where u.kind=$3 and ${inScope} order by u.id limit 1`, [req.me.location_id, req.me.unit_id, role.unit_kind])).rows[0];
    if (!unit) throw new Fail(403, 'That role belongs to another business.');
    loc = unit.location_id;
  } else if (req.me.unit_id) throw new Fail(403, 'You cannot give someone this role.');
  try {
    const r = await pool.query('insert into staff(name,phone,password_hash,role_key,location_id,unit_id) values($1,$2,$3,$4,$5,$6) returning id',
      [name, phone, await hashPassword(String(b.password)), role.key, loc, unit?.id ?? null]);
    await log(pool, req.me.id, 'staff.add', { staff: r.rows[0].id, role: role.key });
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') throw new Fail(409, 'Someone already uses this phone number.');
    throw e;
  }
});
app.patch('/api/staff/:id', need('staff.manage'), async (req, res) => {
  const s = (await pool.query(`select s.id from staff s join roles r on r.key=s.role_key where ${below} and s.id=$5`,
    [req.me.location_id, req.me.unit_id, req.me.rank, req.me.everywhere, id(req.params.id)])).rows[0];
  if (!s) throw new Fail(404, 'Not found.');
  const { active, password } = req.body || {};
  if (password !== undefined) {
    if (String(password).length < 8) throw new Fail(400, 'Use at least 8 characters.');
    await pool.query('update staff set password_hash=$2,must_change=true,failed_logins=0,locked_until=null where id=$1', [s.id, await hashPassword(String(password))]);
    await log(pool, req.me.id, 'staff.password', { staff: s.id });
  }
  if (typeof active === 'boolean') {
    await pool.query('update staff set active=$2 where id=$1', [s.id, active]);
    await log(pool, req.me.id, active ? 'staff.on' : 'staff.off', { staff: s.id });
  }
  await pool.query('delete from sessions where staff_id=$1', [s.id]);
  res.json({ ok: true });
});

app.use('/api', () => { throw new Fail(404, 'Not found.'); });
app.use((e, req, res, next) => {
  const status = e.status || 500;
  if (status >= 500) console.error(e);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong. Try again.' : e instanceof Fail ? e.message : 'Bad request.' });
});
module.exports = app;
