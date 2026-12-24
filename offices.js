// Rental offices: companies, contracts, invoices and their payments.
const { pool, tx } = require('./db');
const { DUE_DAY, lockOffices, issueRent, issueWashes } = require('./invoicing');

module.exports = (app, { need, unitOf, Fail, log, text, id }) => {
  const offices = (req, db) => unitOf(req, 'offices', db);
  const PAID = '(select coalesce(sum(amount_cents),0)::float8 from payments where invoice_id=i.id)';
  const INV = `i.id,i.number,i.kind,i.bill_to,i.tenant_id,i.period::text,i.issued_on::text,i.due_on::text,i.total_cents,i.cancelled,${PAID} paid_cents,
    (not i.cancelled and i.due_on < (now() at time zone $2)::date and ${PAID} < i.total_cents) late`;
  const isDay = s => { const d = new Date(s + 'T00:00:00Z'); return /^20\d\d-\d\d-\d\d$/.test(s) && !isNaN(d) && d.toISOString().slice(0, 10) === s; };
  const rent = v => { if (!Number.isInteger(v) || v < 1 || v > 1e8) throw new Fail(400, 'Check the rent.'); return v; };

  app.get('/api/offices', need('offices.view'), async (req, res) => {
    const u = await offices(req), today = '(now() at time zone $2)::date', args = [u.id, u.timezone];
    const [leases, tenants, open, extra] = await Promise.all([
      pool.query(`select l.id,l.office,l.tenant_id,t.name tenant,l.rent_cents,l.first_month::text,l.ends_on::text,l.ends_on - ${today} as days_left
        from leases l join tenants t on t.id=l.tenant_id where t.unit_id=$1 and (l.ends_on is null or l.ends_on >= ${today}) order by l.office,l.first_month`, args),
      pool.query(`select t.id,t.name,t.contact,t.phone,x.washes,x.wash_cents from tenants t
        left join lateral (select count(*)::int washes, coalesce(sum(price_cents),0)::float8 wash_cents from washes where tenant_id=t.id and status='done' and invoice_id is null) x on true
        where t.unit_id=$1 order by lower(t.name)`, [u.id]),
      pool.query(`select ${INV} from invoices i join tenants t on t.id=i.tenant_id where t.unit_id=$1 and not i.cancelled and ${PAID} < i.total_cents order by i.due_on,i.id`, args),
      pool.query(`select l.invoice_from,w.vat_percent wash_vat from locations l left join units w on w.location_id=l.id and w.kind='wash' where l.id=$1`, [u.location_id]),
    ]);
    res.json({ currency: u.currency, count: u.capacity, due_day: DUE_DAY, vat: u.vat_percent, ...extra.rows[0], leases: leases.rows, tenants: tenants.rows, open: open.rows });
  });
  app.get('/api/invoices', need('offices.view'), async (req, res) => {
    const u = await offices(req), cancelled = req.query.status === 'cancelled';
    res.json((await pool.query(`select ${INV} from invoices i join tenants t on t.id=i.tenant_id where t.unit_id=$1 and i.cancelled=$3 and ($3 or ${PAID} >= i.total_cents)
      order by i.id desc limit 200`, [u.id, u.timezone, cancelled])).rows);
  });
  app.get('/api/invoices/:id', need('offices.view'), async (req, res) => {
    const u = await offices(req);
    const i = (await pool.query(`select ${INV},i.bill_from,i.net_cents,i.vat_percent from invoices i join tenants t on t.id=i.tenant_id where t.unit_id=$1 and i.id=$3`, [u.id, u.timezone, id(req.params.id)])).rows[0];
    if (!i) throw new Fail(404, 'Not found.');
    i.lines = (await pool.query('select text,amount_cents from invoice_lines where invoice_id=$1 order by id', [i.id])).rows;
    i.payments = (await pool.query('select amount_cents,method,taken_at from payments where invoice_id=$1 order by id', [i.id])).rows;
    res.json(i);
  });

  const details = b => { const t = { name: text(b.name), contact: text(b.contact), phone: text(b.phone, 30) }; if (!t.name) throw new Fail(400, "Enter the company's name."); return t; };
  const sameName = e => { throw e.code === '23505' ? new Fail(409, 'There is already a company with this name.') : e; };
  app.put('/api/tenants/:id', need('offices.manage'), async (req, res) => {
    const u = await offices(req), t = details(req.body || {});
    const r = await pool.query('update tenants set name=$3,contact=$4,phone=$5 where id=$1 and unit_id=$2', [id(req.params.id), u.id, t.name, t.contact, t.phone]).catch(sameName);
    if (!r.rowCount) throw new Fail(404, 'Not found.');
    await log(pool, req.me.id, 'tenant.edit', { tenant: id(req.params.id), ...t });
    res.json({ ok: true });
  });
  app.post('/api/tenants/:id/invoice-washes', need('offices.pay'), async (req, res) => {
    const u = await offices(req);
    await tx(async db => {
      const n = await issueWashes(db, await lockOffices(db, u.id), id(req.params.id));
      if (!n) throw new Fail(409, 'There are no washes to invoice.');
      await log(db, req.me.id, 'invoice.washes', { tenant: id(req.params.id) });
    });
    res.status(201).json({ ok: true });
  });

  app.post('/api/leases', need('offices.manage'), async (req, res) => {
    const b = req.body || {}, office = Number(b.office), cents = rent(b.rent_cents), first = String(b.first_month || '') + '-01', ends = b.ends_on || null;
    if (!isDay(first)) throw new Fail(400, 'Choose the first month.');
    if (ends && (!isDay(ends) || ends < first)) throw new Fail(400, 'Check the end date.');
    const u = await offices(req);
    if (!Number.isInteger(office) || office < 1 || office > u.capacity) throw new Fail(400, 'Choose the office.');
    await tx(async db => {
      const o = await lockOffices(db, u.id);
      if ((Number(o.month.slice(0, 4)) - Number(first.slice(0, 4))) * 12 + Number(o.month.slice(5, 7)) - Number(first.slice(5, 7)) > 12) throw new Fail(400, 'The first month can be one year ago at most.');
      if ((await db.query(`select 1 from leases l join tenants t on t.id=l.tenant_id where t.unit_id=$1 and l.office=$2
        and (l.ends_on is null or l.ends_on >= $3::date) and ($4::date is null or l.first_month <= $4::date)`, [u.id, office, first, ends])).rowCount) throw new Fail(409, `Office ${office} is already rented for those dates.`);
      let tenant;
      if (b.tenant) {
        tenant = (await db.query('select id from tenants where id=$1 and unit_id=$2', [id(b.tenant), u.id])).rows[0]?.id;
        if (!tenant) throw new Fail(404, 'Not found.');
      } else {
        const t = details(b);
        tenant = (await db.query('insert into tenants(unit_id,name,contact,phone) values($1,$2,$3,$4) returning id', [u.id, t.name, t.contact, t.phone])).rows[0].id;
      }
      const l = (await db.query('insert into leases(tenant_id,office,rent_cents,first_month,ends_on) values($1,$2,$3,$4,$5) returning id', [tenant, office, cents, first, ends])).rows[0].id;
      await log(db, req.me.id, 'lease.add', { lease: l, tenant, office, rent: cents });
      await issueRent(db, o);
    }).catch(sameName);
    res.status(201).json({ ok: true });
  });
  // A new rent counts from the next invoice. Invoices already made stay as they are.
  app.put('/api/leases/:id', need('offices.manage'), async (req, res) => {
    const cents = rent(req.body?.rent_cents), ends = req.body.ends_on || null;
    const u = await offices(req);
    await tx(async db => {
      await lockOffices(db, u.id);
      const l = (await db.query('select l.*,l.first_month::text first from leases l join tenants t on t.id=l.tenant_id where l.id=$1 and t.unit_id=$2', [id(req.params.id), u.id])).rows[0];
      if (!l) throw new Fail(404, 'Not found.');
      if (ends && (!isDay(ends) || ends < l.first)) throw new Fail(400, 'Check the end date.');
      if ((await db.query(`select 1 from leases x join tenants t on t.id=x.tenant_id where t.unit_id=$1 and x.office=$2 and x.id<>$3 and x.first_month > $4::date
        and ($5::date is null or x.first_month <= $5::date)`, [u.id, l.office, l.id, l.first, ends])).rowCount) throw new Fail(409, 'Another company has this office after that.');
      await db.query('update leases set rent_cents=$2,ends_on=$3 where id=$1', [l.id, cents, ends]);
      await log(db, req.me.id, 'lease.edit', { lease: l.id, rent: [l.rent_cents, cents], ends });
    });
    res.json({ ok: true });
  });

  async function lockInvoice(db, req) {
    const u = await offices(req, db);
    const i = (await db.query('select i.* from invoices i join tenants t on t.id=i.tenant_id where i.id=$1 and t.unit_id=$2 for update of i', [id(req.params.id), u.id])).rows[0];
    if (!i) throw new Fail(404, 'Not found.');
    if (i.cancelled) throw new Fail(409, 'This invoice was cancelled.');
    return [i, (await db.query('select coalesce(sum(amount_cents),0)::float8 n from payments where invoice_id=$1', [i.id])).rows[0].n];
  }
  app.post('/api/invoices/:id/pay', need('offices.pay'), async (req, res) => {
    const { amount_cents: n, method, paid_cents } = req.body || {};
    if (!Number.isInteger(n) || n < 1) throw new Fail(400, 'Check the amount.');
    if (!['cash', 'card', 'bank'].includes(method)) throw new Fail(400, 'Choose cash, card or bank.');
    await tx(async db => {
      const [i, paid] = await lockInvoice(db, req);
      if (paid !== paid_cents) throw new Fail(409, 'A payment was just added. Close this and check the new balance.');
      if (n > i.total_cents - paid) throw new Fail(400, 'That is more than they still owe.');
      await db.query('insert into payments(unit_id,invoice_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [i.unit_id, i.id, n, method, req.me.id]);
      await log(db, req.me.id, 'invoice.pay', { invoice: i.number, cents: n, method });
    });
    res.json({ ok: true });
  });
  app.post('/api/invoices/:id/cancel', need('offices.manage'), async (req, res) => {
    await tx(async db => {
      const [i, paid] = await lockInvoice(db, req);
      if (paid) throw new Fail(409, 'This invoice has payments, so it cannot be cancelled.');
      await db.query('update invoices set cancelled=true where id=$1', [i.id]);
      await db.query('update washes set invoice_id=null,hold=true where invoice_id=$1', [i.id]);
      await log(db, req.me.id, 'invoice.cancel', { invoice: i.number });
    });
    res.json({ ok: true });
  });
  app.put('/api/offices/settings', need('offices.manage'), async (req, res) => {
    const b = req.body || {}, vat = [b.vat, b.wash_vat], count = Number(b.count);
    if (!vat.every(v => Number.isInteger(v) && v >= 0 && v <= 50)) throw new Fail(400, 'VAT must be a whole number from 0 to 50.');
    if (!Number.isInteger(count) || count < 1 || count > 500) throw new Fail(400, 'Check the number of offices.');
    const u = await offices(req);
    await tx(async db => {
      const o = await lockOffices(db, u.id);
      const top = (await db.query(`select max(l.office) n from leases l join tenants t on t.id=l.tenant_id where t.unit_id=$1 and (l.ends_on is null or l.ends_on >= $2::date)`, [u.id, o.today])).rows[0].n;
      if (top > count) throw new Fail(409, `Office ${top} is rented, so you need at least ${top} offices.`);
      await db.query('update units set vat_percent=$2,capacity=$3 where id=$1', [u.id, vat[0], count]);
      await db.query('update units set vat_percent=$2 where id=$1', [o.wash_id, vat[1]]);
      await db.query('update locations set invoice_from=$2 where id=$1', [u.location_id, text(b.invoice_from, 400)]);
      await log(db, req.me.id, 'offices.settings', { vat, count });
    });
    res.json({ ok: true });
  });
};
