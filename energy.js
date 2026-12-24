// Solar and EV charging: chargers, charging sessions, faults and daily solar production.
const { pool, tx } = require('./db');
const { cleanPlate, chargeCents } = require('./public/rules');

module.exports = (app, { need, unitOf, Fail, log, text, id }) => {
  const energy = (req, db, lock) => unitOf(req, 'energy', db, lock);
  const either = (...perms) => (req, res, next) => next(perms.some(p => req.me.perms.includes(p)) ? undefined : new Fail(403, 'Your role does not allow this.'));
  const int = (v, min, max, msg) => { if (!Number.isInteger(v) || v < min || v > max) throw new Fail(400, msg); return v; };
  const PAID = '(select coalesce(sum(amount_cents),0)::int from payments where charge_id=x.id)';

  app.get('/api/energy', need('energy.view'), async (req, res) => {
    const u = await energy(req), tz = [u.id, u.timezone], today = '(now() at time zone $2)::date', day = '(x.ended_at at time zone $2)::date';
    const [chargers, unpaid, week, prices] = await Promise.all([
      pool.query(`select c.id,c.number,c.kind,c.kw,x.id session,x.plate,x.started_at,x.price_mills,f.note fault,f.reported_at from chargers c
        left join charges x on x.charger_id=c.id and x.status='charging' left join charger_faults f on f.charger_id=c.id and f.fixed_at is null
        where c.unit_id=$1 and c.active order by c.number`, [u.id]),
      pool.query(`select x.id,x.plate,x.wh,x.amount_cents,x.ended_at,c.number from charges x join chargers c on c.id=x.charger_id
        where c.unit_id=$1 and x.status='done' and ${PAID} < x.amount_cents order by x.ended_at`, [u.id]),
      pool.query(`select d::date::text as day, e.solar_kwh, e.grid_kwh, coalesce(s.wh,0)::float8 sold_wh, coalesce(s.n,0)::int sessions
        from generate_series(${today}-6,${today},interval '1 day') d left join energy_days e on e.unit_id=$1 and e.day=d::date
        left join (select ${day} as day, sum(x.wh) wh, count(*) n from charges x join chargers c on c.id=x.charger_id where c.unit_id=$1 and x.status='done' and x.ended_at > now()-interval '9 days' group by 1) s on s.day=d::date order by d`, tz),
      pool.query('select ac_mills,dc_mills from energy_prices where unit_id=$1', [u.id]),
    ]);
    res.json({ currency: u.currency, chargers: chargers.rows, unpaid: unpaid.rows, week: week.rows, prices: prices.rows[0] });
  });

  // Locking the charger means it can never have two cars at once.
  async function lockCharger(db, req) {
    const u = await energy(req, db);
    const c = (await db.query('select * from chargers where id=$1 and unit_id=$2 and active for update', [id(req.params.id), u.id])).rows[0];
    if (!c) throw new Fail(404, 'Not found.');
    c.broken = !!(await db.query('select 1 from charger_faults where charger_id=$1 and fixed_at is null', [c.id])).rowCount;
    c.busy = !!(await db.query(`select 1 from charges where charger_id=$1 and status='charging'`, [c.id])).rowCount;
    return [u, c];
  }
  app.get('/api/chargers/:id/history', need('energy.view'), async (req, res) => {
    const u = await energy(req), a = [id(req.params.id), u.id];
    const [sessions, faults] = await Promise.all([
      pool.query(`select x.id,x.plate,x.wh,x.amount_cents,x.ended_at,x.status,${PAID} paid_cents from charges x join chargers c on c.id=x.charger_id
        where c.id=$1 and c.unit_id=$2 and x.status<>'charging' order by x.ended_at desc limit 10`, a),
      pool.query(`select f.note,f.reported_at,f.fixed_at,f.fix_note,s.name fixed_by from charger_faults f join chargers c on c.id=f.charger_id left join staff s on s.id=f.fixed_by
        where c.id=$1 and c.unit_id=$2 order by f.id desc limit 10`, a),
    ]);
    res.json({ sessions: sessions.rows, faults: faults.rows });
  });
  app.post('/api/chargers/:id/start', need('energy.serve'), async (req, res) => {
    const plate = cleanPlate(req.body?.plate);
    if (plate.length < 3) throw new Fail(400, 'Enter the plate number.');
    await tx(async db => {
      const [u, c] = await lockCharger(db, req);
      if (c.busy) throw new Fail(409, 'A car is already charging here.');
      if (c.broken) throw new Fail(409, 'This charger is not working.');
      const p = (await db.query('select ac_mills,dc_mills from energy_prices where unit_id=$1', [u.id])).rows[0];
      // The price is fixed when charging starts, so a later price change does not surprise the driver.
      const s = (await db.query('insert into charges(charger_id,plate,price_mills,started_by) values($1,$2,$3,$4) returning id', [c.id, plate, c.kind === 'DC' ? p.dc_mills : p.ac_mills, req.me.id])).rows[0];
      await log(db, req.me.id, 'charge.start', { charge: s.id, charger: c.number, plate });
    });
    res.status(201).json({ ok: true });
  });
  async function lockCharge(db, req) {
    const u = await energy(req, db);
    const x = (await db.query('select x.*,c.number from charges x join chargers c on c.id=x.charger_id where x.id=$1 and c.unit_id=$2 for update of x', [id(req.params.id), u.id])).rows[0];
    if (!x) throw new Fail(404, 'Not found.');
    return [u, x];
  }
  const pay = (db, req, u, x, cents, method) => db.query('insert into payments(unit_id,charge_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [u.id, x, cents, method, req.me.id]);
  const isMethod = m => { if (!['cash', 'card'].includes(m)) throw new Fail(400, 'Choose cash or card.'); return m; };
  app.post('/api/charges/:id/stop', need('energy.serve'), async (req, res) => {
    const wh = int(req.body?.wh, 0, 300000, 'Enter the energy in kWh, up to 300.'), method = req.body.method ? isMethod(req.body.method) : null;
    res.json(await tx(async db => {
      const [u, x] = await lockCharge(db, req);
      if (x.status !== 'charging') throw new Fail(409, 'This charge has already ended.');
      const cents = chargeCents(wh, x.price_mills);
      await db.query(`update charges set status='done',ended_at=now(),wh=$2,amount_cents=$3 where id=$1`, [x.id, wh, cents]);
      if (method && cents) await pay(db, req, u, x.id, cents, method);
      await log(db, req.me.id, 'charge.stop', { charge: x.id, wh, cents, method });
      return { amount_cents: cents };
    }));
  });
  const paidOn = async (db, x) => (await db.query('select method,sum(amount_cents)::int n from payments where charge_id=$1 group by method having sum(amount_cents)>0', [x.id])).rows[0];
  app.post('/api/charges/:id/pay', need('energy.serve'), async (req, res) => {
    const method = isMethod(req.body?.method);
    await tx(async db => {
      const [u, x] = await lockCharge(db, req);
      if (x.status !== 'done' || !x.amount_cents) throw new Fail(409, 'There is nothing to pay.');
      if (await paidOn(db, x)) throw new Fail(409, 'This charge is already paid.');
      await pay(db, req, u, x.id, x.amount_cents, method);
      await log(db, req.me.id, 'charge.pay', { charge: x.id, cents: x.amount_cents, method });
    });
    res.json({ ok: true });
  });
  // For mistakes, such as a wrong kWh number. Any payment is given back.
  app.post('/api/charges/:id/cancel', need('energy.manage'), async (req, res) => {
    await tx(async db => {
      const [u, x] = await lockCharge(db, req);
      if (x.status === 'cancelled') throw new Fail(409, 'This charge is already cancelled.');
      const paid = await paidOn(db, x);
      if (paid) await pay(db, req, u, x.id, -paid.n, paid.method);
      await db.query(`update charges set status='cancelled',ended_at=coalesce(ended_at,now()) where id=$1`, [x.id]);
      await log(db, req.me.id, 'charge.cancel', { charge: x.id, refund: paid?.n || 0 });
    });
    res.json({ ok: true });
  });

  app.post('/api/chargers/:id/fault', either('energy.serve', 'energy.fix', 'energy.manage'), async (req, res) => {
    const note = text(req.body?.note, 200);
    if (!note) throw new Fail(400, 'Write what is wrong.');
    await tx(async db => {
      const [, c] = await lockCharger(db, req);
      if (c.broken) throw new Fail(409, 'A problem is already reported here.');
      await db.query('insert into charger_faults(charger_id,note,reported_by) values($1,$2,$3)', [c.id, note, req.me.id]);
      await log(db, req.me.id, 'charger.fault', { charger: c.number, note });
    });
    res.status(201).json({ ok: true });
  });
  app.post('/api/chargers/:id/fixed', need('energy.fix'), async (req, res) => {
    const note = text(req.body?.note, 200);
    await tx(async db => {
      const [, c] = await lockCharger(db, req);
      if (!c.broken) throw new Fail(409, 'This charger is already working.');
      await db.query('update charger_faults set fixed_at=now(),fixed_by=$2,fix_note=$3 where charger_id=$1 and fixed_at is null', [c.id, req.me.id, note]);
      await log(db, req.me.id, 'charger.fixed', { charger: c.number, note });
    });
    res.json({ ok: true });
  });

  const spec = b => { if (!['AC', 'DC'].includes(b?.kind)) throw new Fail(400, 'Choose normal or fast.'); return [b.kind, int(b.kw, 1, 1000, 'Check the power in kW.')]; };
  app.post('/api/chargers', need('energy.manage'), async (req, res) => {
    const [kind, kw] = spec(req.body);
    const number = await tx(async db => {
      const u = await energy(req, db, 'for update of u');
      const n = (await db.query('insert into chargers(unit_id,number,kind,kw) select $1,coalesce(max(number),0)+1,$2,$3 from chargers where unit_id=$1 returning number', [u.id, kind, kw])).rows[0].number;
      await log(db, req.me.id, 'charger.add', { charger: n, kind, kw });
      return n;
    });
    res.status(201).json({ number });
  });
  app.put('/api/chargers/:id', need('energy.manage'), async (req, res) => {
    const [kind, kw] = spec(req.body), active = req.body.active !== false;
    await tx(async db => {
      const [, c] = await lockCharger(db, req);
      if (c.busy) throw new Fail(409, 'A car is charging here. Try again when it has finished.');
      await db.query('update chargers set kind=$2,kw=$3,active=$4 where id=$1', [c.id, kind, kw, active]);
      await log(db, req.me.id, 'charger.edit', { charger: c.number, kind, kw, active });
    });
    res.json({ ok: true });
  });
  app.put('/api/energy/prices', need('energy.manage'), async (req, res) => {
    const ac = int(req.body?.ac_mills, 1, 10000, 'Check the prices.'), dc = int(req.body.dc_mills, 1, 10000, 'Check the prices.');
    const u = await energy(req);
    await pool.query('update energy_prices set ac_mills=$2,dc_mills=$3 where unit_id=$1', [u.id, ac, dc]);
    await log(pool, req.me.id, 'energy.prices', { ac, dc });
    res.json({ ok: true });
  });
  app.put('/api/energy/day', either('energy.fix', 'energy.manage'), async (req, res) => {
    const { day } = req.body || {}, solar = int(req.body?.solar_kwh, 0, 1e6, 'Check the solar energy.'), grid = int(req.body.grid_kwh, 0, 1e6, 'Check the energy bought.');
    const u = await energy(req);
    const d = new Date(day + 'T00:00:00Z');
    if (!/^20\d\d-\d\d-\d\d$/.test(day) || isNaN(d) || d.toISOString().slice(0, 10) !== day) throw new Fail(400, 'Check the date.');
    if (!(await pool.query('select 1 where $1::date <= (now() at time zone $2)::date', [day, u.timezone])).rowCount) throw new Fail(400, 'This day has not come yet.');
    await pool.query(`insert into energy_days values($1,$2,$3,$4) on conflict (unit_id,day) do update set solar_kwh=excluded.solar_kwh,grid_kwh=excluded.grid_kwh`, [u.id, day, solar, grid]);
    await log(pool, req.me.id, 'energy.day', { day, solar, grid });
    res.json({ ok: true });
  });
};
