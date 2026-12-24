// Makes invoices: rent on the 1st of each month, and each company's car washes once the month is over.
const { tx } = require('./db');
const DUE_DAY = 5;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = d => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const dueIn = month => `${month.slice(0, 8)}0${DUE_DAY}`;

// Locks the offices unit, so invoices are never made twice and numbers have no gaps.
async function lockOffices(db, unitId) {
  return (await db.query(`select u.id,u.location_id,u.vat_percent,l.invoice_from,l.timezone,(now() at time zone l.timezone)::date::text as today,
      date_trunc('month', now() at time zone l.timezone)::date::text as month,
      w.id wash_id, w.vat_percent wash_vat
    from units u join locations l on l.id=u.location_id left join units w on w.location_id=u.location_id and w.kind='wash'
    where u.id=$1 for update of u`, [unitId])).rows[0];
}
async function create(db, o, { unit, vat, tenant, tenantName, kind, lease = null, period, due, lines }) {
  const net = lines.reduce((a, l) => a + l.cents, 0), year = Number(o.today.slice(0, 4));
  const n = (await db.query(`insert into invoice_counters values($1,$2,1) on conflict (location_id,year) do update set n=invoice_counters.n+1 returning n`, [o.location_id, year])).rows[0].n;
  const id = (await db.query(`insert into invoices(number,unit_id,tenant_id,kind,lease_id,period,issued_on,due_on,bill_from,bill_to,net_cents,vat_percent,total_cents)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
    [`${year}-${String(n).padStart(4, '0')}`, unit, tenant, kind, lease, period, o.today, due, o.invoice_from, tenantName, net, vat, net + Math.round(net * vat / 100)])).rows[0].id;
  for (const l of lines) await db.query('insert into invoice_lines(invoice_id,text,amount_cents) values($1,$2,$3)', [id, l.text, l.cents]);
  return id;
}
async function issueRent(db, o) {
  const { rows } = await db.query(`select l.id,l.office,l.rent_cents,l.tenant_id,t.name,m::date::text as month from leases l join tenants t on t.id=l.tenant_id
    cross join lateral generate_series(l.first_month, least($2::date, coalesce(l.ends_on,$2::date)), interval '1 month') m
    where t.unit_id=$1 and not exists (select 1 from invoices i where i.lease_id=l.id and i.period=m::date) order by m,l.office`, [o.id, o.month]);
  for (const r of rows) await create(db, o, { unit: o.id, vat: o.vat_percent, tenant: r.tenant_id, tenantName: r.name, kind: 'rent', lease: r.id, period: r.month, due: dueIn(r.month),
    lines: [{ text: `Rent, office ${r.office}, ${monthName(r.month)}`, cents: r.rent_cents }] });
  return rows.length;
}
// tenant = null: all companies, finished months only. A tenant id: everything washed so far, asked for by a person.
async function issueWashes(db, o, tenant = null) {
  const { rows } = await db.query(`select w.id,w.plate,w.type_name,w.price_cents,w.tenant_id,t.name,(w.done_at at time zone $4)::date::text as day
    from washes w join tenants t on t.id=w.tenant_id where t.unit_id=$1 and w.status='done' and w.invoice_id is null
      and case when $2::int is null then not w.hold and (w.done_at at time zone $4)::date < $3::date else w.tenant_id=$2 end
    order by w.done_at,w.id for update of w`, [o.id, tenant, o.month, o.timezone]);
  const by = new Map(); for (const r of rows) by.set(r.tenant_id, [...(by.get(r.tenant_id) || []), r]);
  const next = new Date(o.month + 'T00:00:00Z'); next.setUTCMonth(next.getUTCMonth() + 1);
  const due = tenant && o.today > dueIn(o.month) ? dueIn(next.toISOString().slice(0, 10)) : dueIn(o.month);
  for (const [t, l] of by) {
    const inv = await create(db, o, { unit: o.wash_id, vat: o.wash_vat, tenant: t, tenantName: l[0].name, kind: 'wash', period: l.at(-1).day.slice(0, 8) + '01', due,
      lines: l.map(w => ({ text: `${w.day.slice(8)}/${w.day.slice(5, 7)}/${w.day.slice(0, 4)}, ${w.plate}, ${w.type_name}`, cents: w.price_cents })) });
    await db.query('update washes set invoice_id=$1, hold=false where id=any($2)', [inv, l.map(w => w.id)]);
  }
  return by.size;
}
async function issueAll(pool) {
  let n = 0;
  for (const { id } of (await pool.query(`select id from units where kind='offices' and live`)).rows)
    n += await tx(async db => { const o = await lockOffices(db, id); return await issueRent(db, o) + await issueWashes(db, o); });
  return n;
}
module.exports = { DUE_DAY, lockOffices, issueRent, issueWashes, issueAll };
