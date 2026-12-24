// Car wash: queue, prices, payments, and washes that go on a rental company's invoice.
const { pool, tx } = require('./db');
const { cleanPlate } = require('./public/rules');

module.exports = (app, { need, unitOf, Fail, log, text, id }) => {
  const wash = (req, db, lock) => unitOf(req, 'wash', db, lock);
  // A company can use the car wash account while it has a contract.
  const RENTING = `exists (select 1 from leases l where l.tenant_id=t.id and (l.ends_on is null or l.ends_on >= current_date))`;
  const paidSql = '(select coalesce(sum(amount_cents),0)::int from payments where wash_id=w.id)';

  app.get('/api/wash', need('wash.view'), async (req, res) => {
    const u = await wash(req), day = `(w.done_at at time zone $2)::date=(now() at time zone $2)::date`;
    const [washes, types, companies, people] = await Promise.all([
      pool.query(`select w.id,w.plate,w.type_name,w.price_cents,w.status,w.created_at,w.done_at,t.name company,s.name washer,${paidSql} paid_cents
        from washes w left join tenants t on t.id=w.tenant_id left join staff s on s.id=w.washer_id
        where w.unit_id=$1 and (w.status in ('waiting','washing') or w.status='done' and (${day} or w.tenant_id is null and ${paidSql} < w.price_cents))
        order by w.created_at,w.id`, [u.id, u.timezone]),
      pool.query('select id,name,price_cents,fleet_cents from wash_types where unit_id=$1 and active order by id', [u.id]),
      pool.query(`select t.id,t.name from tenants t join units o on o.id=t.unit_id where o.location_id=$1 and ${RENTING} order by t.name`, [u.location_id]),
      pool.query(`select s.name,count(*)::int n from washes w join staff s on s.id=w.washer_id where w.unit_id=$1 and w.status='done' and ${day} group by s.id order by n desc,s.name`, [u.id, u.timezone]),
    ]);
    res.json({ currency: u.currency, washes: washes.rows, types: types.rows, companies: companies.rows, people: people.rows });
  });

  app.post('/api/washes', need('wash.pay'), async (req, res) => {
    const b = req.body || {}, plate = cleanPlate(b.plate);
    if (plate.length < 3) throw new Fail(400, 'Enter the plate number.');
    if (b.method && !['cash', 'card'].includes(b.method)) throw new Fail(400, 'Choose cash or card.');
    const out = await tx(async db => {
      const u = await wash(req, db, 'for update of u');
      const t = (await db.query('select * from wash_types where id=$1 and unit_id=$2 and active', [id(b.type), u.id])).rows[0];
      if (!t) throw new Fail(400, 'Choose the wash type again. The prices were just changed.');
      if ((await db.query(`select 1 from washes where unit_id=$1 and plate=$2 and status in ('waiting','washing')`, [u.id, plate])).rowCount) throw new Fail(409, `${plate} is already in the queue.`);
      let company = null;
      if (b.company) {
        company = (await db.query(`select t.id from tenants t join units o on o.id=t.unit_id where t.id=$1 and o.location_id=$2 and ${RENTING}`, [id(b.company), u.location_id])).rows[0]?.id;
        if (!company) throw new Fail(400, 'This company has no contract now.');
      }
      const price = company ? t.fleet_cents : t.price_cents;
      const w = (await db.query('insert into washes(unit_id,plate,type_name,price_cents,tenant_id,created_by) values($1,$2,$3,$4,$5,$6) returning id,plate', [u.id, plate, t.name, price, company, req.me.id])).rows[0];
      if (!company && b.method) await db.query('insert into payments(unit_id,wash_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [u.id, w.id, price, b.method, req.me.id]);
      await log(db, req.me.id, 'wash.add', { wash: w.id, plate, price, company, method: b.method });
      return w;
    });
    res.status(201).json(out);
  });

  async function lockWash(db, req) {
    const u = await wash(req, db);
    const w = (await db.query('select * from washes where id=$1 and unit_id=$2 for update', [id(req.params.id), u.id])).rows[0];
    if (!w) throw new Fail(404, 'Not found.');
    if (w.status === 'cancelled') throw new Fail(409, 'This wash was cancelled.');
    const paid = (await db.query('select method,sum(amount_cents)::int n from payments where wash_id=$1 group by method having sum(amount_cents)>0', [w.id])).rows[0];
    return { u, w, paid };
  }
  const move = (from, to, sql) => async (req, res) => {
    await tx(async db => {
      const { w } = await lockWash(db, req);
      if (w.status !== from) throw new Fail(409, `This car is already marked as ${w.status}.`);
      await db.query(`update washes set status='${to}',${sql} where id=$1`, [w.id, req.me.id]);
      await log(db, req.me.id, 'wash.' + to, { wash: w.id });
    });
    res.json({ ok: true });
  };
  app.post('/api/washes/:id/start', need('wash.work'), move('waiting', 'washing', 'washer_id=$2'));
  app.post('/api/washes/:id/finish', need('wash.work'), move('washing', 'done', 'done_at=now(),washer_id=coalesce(washer_id,$2)'));
  app.post('/api/washes/:id/pay', need('wash.pay'), async (req, res) => {
    if (!['cash', 'card'].includes(req.body?.method)) throw new Fail(400, 'Choose cash or card.');
    await tx(async db => {
      const { u, w, paid } = await lockWash(db, req);
      if (w.tenant_id) throw new Fail(409, 'This wash goes on the company invoice.');
      if (paid) throw new Fail(409, 'This wash is already paid.');
      await db.query('insert into payments(unit_id,wash_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [u.id, w.id, w.price_cents, req.body.method, req.me.id]);
      await log(db, req.me.id, 'wash.pay', { wash: w.id, cents: w.price_cents, method: req.body.method });
    });
    res.json({ ok: true });
  });
  app.post('/api/washes/:id/cancel', need('wash.manage'), async (req, res) => {
    await tx(async db => {
      const { u, w, paid } = await lockWash(db, req);
      if (w.invoice_id) throw new Fail(409, 'This wash is already on an invoice.');
      if (paid) await db.query('insert into payments(unit_id,wash_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [u.id, w.id, -paid.n, paid.method, req.me.id]);
      await db.query(`update washes set status='cancelled' where id=$1`, [w.id]);
      await log(db, req.me.id, 'wash.cancel', { wash: w.id, plate: w.plate, refund: paid?.n || 0 });
    });
    res.json({ ok: true });
  });
  app.put('/api/wash/types', need('wash.manage'), async (req, res) => {
    const l = req.body?.types, ok = n => Number.isInteger(n) && n > 0 && n <= 1e6;
    if (!Array.isArray(l) || !l.length || l.length > 20 || !l.every(t => t && text(t.name) && ok(t.price_cents) && ok(t.fleet_cents))) throw new Fail(400, 'Give every wash type a name and both prices.');
    await tx(async db => {
      const u = await wash(req, db, 'for update of u');
      await db.query('update wash_types set active=false where unit_id=$1', [u.id]);
      for (const t of l) await db.query('insert into wash_types(unit_id,name,price_cents,fleet_cents) values($1,$2,$3,$4)', [u.id, text(t.name), t.price_cents, t.fleet_cents]);
      await log(db, req.me.id, 'wash.types', { types: l });
    });
    res.json({ ok: true });
  });
};
