// Maintenance: anyone on staff reports a problem, the maintenance team fixes it.
const { pool, tx } = require('./db');
const KINDS = ['mechanic', 'electric', 'cleaning', 'other'];

module.exports = (app, { need, unitOf, Fail, log, text, id }) => {
  const team = (req, db) => unitOf(req, 'maintenance', db);
  // The maintenance team at the reporter's location, whatever business they work in.
  const teamFor = async (me, db = pool) => {
    const u = (await db.query(`select u.id,u.location_id from units u where u.kind='maintenance' and u.live
      and ($1::int is null or u.location_id=$1) order by u.id limit 1`, [me.location_id])).rows[0];
    if (!u) throw new Fail(404, 'Not found.');
    return u;
  };
  const JOB = `j.id,j.title,j.place,j.kind,j.urgent,j.status,j.created_at,j.started_at,j.done_at,j.done_note,j.assigned_to,
    w.name as place_unit,r.name as reporter,a.name as worker`;
  const FROM = `from jobs j left join units w on w.id=j.where_unit join staff r on r.id=j.reported_by left join staff a on a.id=j.assigned_to`;
  const boss = req => req.me.perms.includes('maintenance.manage');
  const twice = e => { throw e.code === '23505' ? new Fail(409, 'You have already reported this. The team can see it.') : e; };
  const cost = v => { if (!Number.isInteger(v) || v < 0 || v > 1e8) throw new Fail(400, 'Check the cost.'); return v; };

  // ---------- for everyone ----------
  app.get('/api/jobs/mine', async (req, res) => {
    const u = await teamFor(req.me);
    const [jobs, places] = await Promise.all([
      pool.query(`select ${JOB} ${FROM} where j.unit_id=$1 and j.reported_by=$2 order by j.id desc limit 20`, [u.id, req.me.id]),
      pool.query(`select id,name from units where location_id=$1 and kind<>'maintenance' order by id`, [u.location_id])]);
    res.json({ jobs: jobs.rows, places: places.rows, my_place: req.me.unit_id });
  });
  app.post('/api/jobs', async (req, res) => {
    const b = req.body || {}, title = text(b.title, 200);
    if (title.length < 3) throw new Fail(400, 'Write what the problem is.');
    if (!KINDS.includes(b.kind)) throw new Fail(400, 'Choose who should fix it.');
    await tx(async db => {
      const u = await teamFor(req.me, db), where = b.where == null || b.where === '' ? null : Number(b.where);
      if (where !== null && !(Number.isInteger(where) && (await db.query('select 1 from units where id=$1 and location_id=$2', [where, u.location_id])).rowCount))
        throw new Fail(400, 'Choose where the problem is.');
      const j = (await db.query(`insert into jobs(unit_id,where_unit,place,title,kind,urgent,reported_by) values($1,$2,$3,$4,$5,$6,$7) returning id`,
        [u.id, where, text(b.place, 60), title, b.kind, !!b.urgent, req.me.id])).rows[0];
      await log(db, req.me.id, 'job.report', { job: j.id, title });
    }).catch(twice);
    res.status(201).json({ ok: true });
  });

  // ---------- for the maintenance team ----------
  app.get('/api/maintenance', need('maintenance.view'), async (req, res) => {
    const u = await team(req), list = (where, order) => pool.query(`select ${JOB},j.cost_cents ${FROM} where j.unit_id=$1 and ${where} order by ${order}`, [u.id]);
    const [jobs, done, month] = await Promise.all([
      list(`j.status in ('open','doing')`, 'j.urgent desc, j.id'), list(`j.status in ('done','cancelled')`, 'j.done_at desc limit 40'),
      pool.query(`select coalesce(sum(cost_cents),0)::int n from jobs where unit_id=$1 and status='done'
        and date_trunc('month',done_at at time zone $2)=date_trunc('month',now() at time zone $2)`, [u.id, u.timezone])]);
    const out = { currency: u.currency, me: req.me.id, jobs: jobs.rows, done: done.rows, month_cost: month.rows[0].n };
    if (boss(req)) out.workers = (await pool.query(`select s.id,s.name,r.name as role from staff s join roles r on r.key=s.role_key
      where s.unit_id=$1 and s.active order by r.rank,s.name`, [u.id])).rows;
    res.json(out);
  });
  // One change at a time for each job. If two people tap at once, the second is told to look again.
  const change = (perm, want, fn) => [need(perm), async (req, res) => {
    await tx(async db => {
      const u = await team(req, db);
      const j = (await db.query('select * from jobs where id=$1 and unit_id=$2 for update', [id(req.params.id), u.id])).rows[0];
      if (!j) throw new Fail(404, 'Not found.');
      if (!want.includes(j.status)) throw new Fail(409, 'This job was just changed. Close this and look again.');
      await fn(db, req, j, u);
    }).catch(twice);
    res.json({ ok: true });
  }];
  const notOthers = (req, j) => { if (j.assigned_to && j.assigned_to !== req.me.id && !boss(req)) throw new Fail(409, 'This job was given to someone else.'); };

  app.post('/api/jobs/:id/start', ...change('maintenance.work', ['open'], async (db, req, j) => {
    notOthers(req, j);
    await db.query(`update jobs set status='doing',started_at=now(),assigned_to=$2 where id=$1`, [j.id, req.me.id]);
    await log(db, req.me.id, 'job.start', { job: j.id });
  }));
  app.post('/api/jobs/:id/finish', ...change('maintenance.work', ['open', 'doing'], async (db, req, j) => {
    notOthers(req, j);
    const note = text(req.body?.note, 200), cents = cost(req.body?.cost_cents);
    if (!note) throw new Fail(400, 'Write what you did.');
    await db.query(`update jobs set status='done',done_at=now(),started_at=coalesce(started_at,now()),assigned_to=coalesce(assigned_to,$2),done_note=$3,cost_cents=$4 where id=$1`, [j.id, req.me.id, note, cents]);
    await log(db, req.me.id, 'job.finish', { job: j.id, cents });
  }));
  app.post('/api/jobs/:id/assign', ...change('maintenance.manage', ['open', 'doing'], async (db, req, j, u) => {
    const w = req.body?.worker ?? null;
    if (w !== null && !(Number.isInteger(w) && (await db.query('select 1 from staff where id=$1 and unit_id=$2 and active', [w, u.id])).rowCount))
      throw new Fail(400, 'This person is not in the maintenance team.');
    await db.query('update jobs set assigned_to=$2 where id=$1', [j.id, w]);
    await log(db, req.me.id, 'job.assign', { job: j.id, worker: w });
  }));
  app.post('/api/jobs/:id/cancel', ...change('maintenance.manage', ['open', 'doing'], async (db, req, j) => {
    const note = text(req.body?.note, 200);
    if (!note) throw new Fail(400, 'Write the reason.');
    await db.query(`update jobs set status='cancelled',done_at=now(),done_note=$2 where id=$1`, [j.id, note]);
    await log(db, req.me.id, 'job.cancel', { job: j.id, note });
  }));
  app.post('/api/jobs/:id/cost', ...change('maintenance.manage', ['done'], async (db, req, j) => {
    const cents = cost(req.body?.cost_cents);
    await db.query('update jobs set cost_cents=$2 where id=$1', [j.id, cents]);
    await log(db, req.me.id, 'job.cost', { job: j.id, cents: [j.cost_cents, cents] });
  }));
  app.post('/api/jobs/:id/reopen', ...change('maintenance.manage', ['done'], async (db, req, j) => {
    await db.query(`update jobs set status='open',done_at=null,started_at=null where id=$1`, [j.id]);
    await log(db, req.me.id, 'job.reopen', { job: j.id });
  }));
};
