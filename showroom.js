// Car showroom: stock, costs, test drives, sales, paperwork and handover.
const { pool, tx } = require('./db');
const { PAPERS, FUELS, BODIES, COLORS, cleanPlate, cleanPhone } = require('./public/rules');

module.exports = (app, { need, unitOf, Fail, log, text, id }) => {
  const room = (req, db) => unitOf(req, 'showroom', db);
  const METHODS = ['cash', 'card', 'bank'];
  const cents = (v, name, min = 1) => {
    if (!Number.isInteger(v) || v < min || v > 2e8) throw new Fail(400, `Check the ${name}.`);
    return v;
  };
  const method = m => { if (!METHODS.includes(m)) throw new Fail(400, 'Choose cash, card or bank.'); return m; };
  const FIELDS = `c.id,c.make,c.model,c.year,c.km,c.fuel,c.body,c.color,c.plate,c.vin,c.price_cents,c.status,c.sold_at,to_char(c.bought_on,'YYYY-MM-DD') bought_on`;

  app.get('/api/showroom', need('showroom.view'), async (req, res) => {
    const u = await room(req), costs = req.me.perms.includes('showroom.cost');
    const cars = (await pool.query(`select ${FIELDS}, (now() at time zone $2)::date - c.bought_on as days_here,
        ${costs ? 'c.min_price_cents, coalesce((select sum(amount_cents) from car_costs where car_id=c.id),0)::float8 cost_cents,' : ''}
        case when s.id is not null then json_build_object('id',s.id,'customer',k.name,'phone',k.phone,'price_cents',s.price_cents,'papers',s.papers,'seller',w.name,
          'paid_cents',(select coalesce(sum(amount_cents),0) from payments where sale_id=s.id)) end sale
      from cars c left join car_sales s on s.car_id=c.id and s.status<>'cancelled' left join customers k on k.id=s.customer_id left join staff w on w.id=s.sold_by
      where c.unit_id=$1 and (c.status<>'sold' or c.id in (select id from cars where unit_id=$1 and status='sold' order by sold_at desc limit 100))
      order by c.sold_at desc nulls first, c.bought_on, c.id`, [u.id, u.timezone])).rows;
    const drives = (await pool.query(`select d.id,d.car_id,d.at,k.name,k.phone from test_drives d join cars c on c.id=d.car_id join customers k on k.id=d.customer_id
      where c.unit_id=$1 and d.status='planned' order by d.at limit 100`, [u.id])).rows;
    const out = { currency: u.currency, cars, drives };
    if (costs) out.month = (await pool.query(`select count(*)::int sold, coalesce(sum(s.price_cents - coalesce((select sum(amount_cents) from car_costs where car_id=c.id),0)),0)::float8 profit_cents
      from cars c join car_sales s on s.car_id=c.id and s.status='done'
      where c.unit_id=$1 and date_trunc('month', c.sold_at at time zone $2) = date_trunc('month', now() at time zone $2)`, [u.id, u.timezone])).rows[0];
    res.json(out);
  });

  function carFields(b, req) {
    const c = {
      make: text(b.make, 40), model: text(b.model, 60), year: Number(b.year), km: Number(b.km), fuel: b.fuel, body: b.body, color: b.color,
      plate: cleanPlate(b.plate), vin: text(b.vin, 17).toUpperCase().replace(/\s/g, ''), bought_on: text(b.bought_on, 10),
      price_cents: cents(b.price_cents, 'price'), min_price_cents: cents(b.min_price_cents, 'lowest price'), status: b.status,
    };
    if (!c.make || !c.model) throw new Fail(400, 'Enter the make and model.');
    if (!Number.isInteger(c.year) || c.year < 1900 || c.year > new Date().getFullYear() + 1) throw new Fail(400, 'Check the year.');
    if (!Number.isInteger(c.km) || c.km < 0 || c.km > 3e6) throw new Fail(400, 'Check the kilometres.');
    if (!FUELS.includes(c.fuel) || !BODIES.includes(c.body) || !Object.hasOwn(COLORS, c.color)) throw new Fail(400, 'Choose the fuel, type and colour.');
    const d = new Date(c.bought_on + 'T00:00:00Z');
    if (!/^\d{4}-\d\d-\d\d$/.test(c.bought_on) || isNaN(d) || d.toISOString().slice(0, 10) !== c.bought_on) throw new Fail(400, 'Check the buying date.');
    if (c.min_price_cents > c.price_cents) throw new Fail(400, 'The lowest price cannot be above the asking price.');
    if (!['coming', 'for_sale'].includes(c.status)) throw new Fail(400, 'Choose if the car is on the way or for sale.');
    return c;
  }
  const sameVin = e => { throw e.code === '23505' ? new Fail(409, 'A car with this VIN is already in stock.') : e; };

  app.post('/api/cars', need('showroom.manage'), async (req, res) => {
    const c = carFields(req.body || {}), buy = cents(req.body.cost_cents, 'buying price');
    const row = await tx(async db => {
      const u = await room(req, db), k = Object.keys(c);
      const r = (await db.query(`insert into cars(unit_id,${k}) values($1,${k.map((_, i) => '$' + (i + 2))}) returning id`, [u.id, ...Object.values(c)])).rows[0];
      await db.query(`insert into car_costs(car_id,kind,amount_cents,added_by) values($1,'purchase',$2,$3)`, [r.id, buy, req.me.id]);
      await log(db, req.me.id, 'car.add', { car: r.id, cost: buy, price: c.price_cents });
      return r;
    }).catch(sameVin);
    res.status(201).json(row);
  });

  // Locks the car, so two people can never sell or change it at the same moment.
  async function lockCar(db, req, carId) {
    const u = await room(req, db);
    const c = (await db.query('select * from cars where id=$1 and unit_id=$2 for update', [carId, u.id])).rows[0];
    if (!c) throw new Fail(404, 'Not found.');
    return [u, c];
  }
  app.put('/api/cars/:id', need('showroom.manage'), async (req, res) => {
    const c = carFields(req.body || {});
    await tx(async db => {
      const [, old] = await lockCar(db, req, id(req.params.id));
      if (!['coming', 'for_sale'].includes(old.status)) throw new Fail(409, `This car is already ${old.status}.`);
      await db.query(`update cars set ${Object.keys(c).map((k, i) => `${k}=$${i + 2}`)} where id=$1`, [old.id, ...Object.values(c)]);
      await log(db, req.me.id, 'car.edit', { car: old.id, price: [old.price_cents, c.price_cents], min: [old.min_price_cents, c.min_price_cents] });
    }).catch(sameVin);
    res.json({ ok: true });
  });

  app.get('/api/cars/:id/costs', need('showroom.cost'), async (req, res) => {
    const u = await room(req);
    res.json((await pool.query(`select x.id,x.kind,x.amount_cents,x.note from car_costs x join cars c on c.id=x.car_id
      where c.id=$1 and c.unit_id=$2 order by x.id`, [id(req.params.id), u.id])).rows);
  });
  app.post('/api/cars/:id/costs', need('showroom.manage'), async (req, res) => {
    const b = req.body || {}, amount = cents(b.amount_cents, 'amount');
    if (!['purchase', 'transport', 'customs', 'repair', 'other'].includes(b.kind)) throw new Fail(400, 'Choose what the cost is for.');
    await tx(async db => {
      const [, c] = await lockCar(db, req, id(req.params.id));
      await db.query('insert into car_costs(car_id,kind,amount_cents,note,added_by) values($1,$2,$3,$4,$5)', [c.id, b.kind, amount, text(b.note), req.me.id]);
      await log(db, req.me.id, 'cost.add', { car: c.id, kind: b.kind, cents: amount });
    });
    res.status(201).json({ ok: true });
  });
  app.delete('/api/cars/:id/costs/:cost', need('showroom.manage'), async (req, res) => {
    await tx(async db => {
      const [, c] = await lockCar(db, req, id(req.params.id));
      const r = (await db.query('delete from car_costs where id=$1 and car_id=$2 returning kind,amount_cents', [id(req.params.cost), c.id])).rows[0];
      if (!r) throw new Fail(404, 'Not found.');
      await log(db, req.me.id, 'cost.remove', { car: c.id, kind: r.kind, cents: r.amount_cents });
    });
    res.json({ ok: true });
  });

  async function customer(db, u, b) {
    const name = text(b.name), phone = cleanPhone(b.phone);
    if (!name) throw new Fail(400, "Enter the customer's name.");
    if (!phone) throw new Fail(400, 'Enter the phone number with its country code, like +355 69 123 4567.');
    return (await db.query(`insert into customers(location_id,name,phone) values($1,$2,$3)
      on conflict (location_id,phone) do update set name=excluded.name returning id`, [u.location_id, name, phone])).rows[0].id;
  }
  app.post('/api/cars/:id/drives', need('showroom.sell'), async (req, res) => {
    const b = req.body || {}, at = new Date(b.at);
    if (isNaN(at) || at < Date.now() - 36e5 || at > Date.now() + 366 * 864e5) throw new Fail(400, 'Choose a time from now on.');
    await tx(async db => {
      const [u, c] = await lockCar(db, req, id(req.params.id));
      if (c.status !== 'for_sale') throw new Fail(409, 'This car is not for sale now.');
      if ((await db.query(`select 1 from test_drives where car_id=$1 and status='planned' and at > $2::timestamptz - interval '1 hour' and at < $2::timestamptz + interval '1 hour'`, [c.id, at])).rowCount)
        throw new Fail(409, 'This car already has a test drive within an hour of that time.');
      await db.query('insert into test_drives(car_id,customer_id,at,created_by) values($1,$2,$3,$4)', [c.id, await customer(db, u, b), at, req.me.id]);
      await log(db, req.me.id, 'drive.book', { car: c.id });
    });
    res.status(201).json({ ok: true });
  });
  app.post('/api/drives/:id/:result', need('showroom.sell'), async (req, res) => {
    if (!['done', 'missed'].includes(req.params.result)) throw new Fail(404, 'Not found.');
    const u = await room(req);
    const r = await pool.query(`update test_drives d set status=$2 from cars c where d.id=$1 and c.id=d.car_id and c.unit_id=$3 and d.status='planned'`, [id(req.params.id), req.params.result, u.id]);
    if (!r.rowCount) throw new Fail(409, 'This test drive is already closed.');
    await log(pool, req.me.id, 'drive.' + req.params.result, { drive: id(req.params.id) });
    res.json({ ok: true });
  });

  const pay = (db, req, u, sale, amount, how) =>
    db.query('insert into payments(unit_id,sale_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [u.id, sale, amount, how, req.me.id]);
  app.post('/api/cars/:id/sell', need('showroom.sell'), async (req, res) => {
    const b = req.body || {}, price = cents(b.price_cents, 'price'), deposit = cents(b.deposit_cents, 'deposit', 0), how = deposit ? method(b.method) : null;
    if (deposit > price) throw new Fail(400, 'The deposit is more than the price.');
    const out = await tx(async db => {
      const [u, c] = await lockCar(db, req, id(req.params.id));
      if (c.status !== 'for_sale') throw new Fail(409, c.status === 'coming' ? 'This car is not for sale yet.' : `This car is already ${c.status}.`);
      if (price < c.min_price_cents && !req.me.perms.includes('showroom.manage')) throw new Fail(403, 'This price is too low for you to agree. Ask your manager.');
      const s = (await db.query('insert into car_sales(car_id,customer_id,price_cents,sold_by) values($1,$2,$3,$4) returning id', [c.id, await customer(db, u, b), price, req.me.id])).rows[0];
      if (deposit) await pay(db, req, u, s.id, deposit, how);
      await db.query(`update cars set status='reserved' where id=$1`, [c.id]);
      await log(db, req.me.id, 'sale.open', { car: c.id, sale: s.id, price, deposit });
      return s;
    });
    res.status(201).json(out);
  });

  async function openSale(db, req) {
    const found = (await db.query('select car_id from car_sales where id=$1', [id(req.params.id)])).rows[0];
    if (!found) throw new Fail(404, 'Not found.');
    const [u, car] = await lockCar(db, req, found.car_id);
    const s = (await db.query('select * from car_sales where id=$1 for update', [id(req.params.id)])).rows[0];
    if (s.status !== 'open') throw new Fail(409, 'This sale is already closed.');
    const paid = (await db.query('select coalesce(sum(amount_cents),0)::float8 n from payments where sale_id=$1', [s.id])).rows[0].n;
    return { u, car, s, paid };
  }
  // The client says how much it thinks is already paid, so a double tap is never recorded twice.
  app.post('/api/sales/:id/pay', need('showroom.sell'), async (req, res) => {
    const amount = cents(req.body?.amount_cents, 'amount'), how = method(req.body.method);
    await tx(async db => {
      const { u, s, paid } = await openSale(db, req);
      if (paid !== req.body.paid_cents) throw new Fail(409, 'A payment was just added. Close this and check the new balance.');
      if (amount > s.price_cents - paid) throw new Fail(400, 'That is more than the customer still owes.');
      await pay(db, req, u, s.id, amount, how);
      await log(db, req.me.id, 'sale.pay', { sale: s.id, cents: amount, method: how });
    });
    res.json({ ok: true });
  });
  app.post('/api/sales/:id/paper', need('showroom.papers'), async (req, res) => {
    const { paper, done } = req.body || {};
    if (!PAPERS.some(p => p[0] === paper) || typeof done !== 'boolean') throw new Fail(400, 'Unknown document.');
    await tx(async db => {
      const { s } = await openSale(db, req);
      await db.query(`update car_sales set papers = case when $3 then array_append(array_remove(papers,$2),$2) else array_remove(papers,$2) end where id=$1`, [s.id, paper, done]);
      await log(db, req.me.id, 'sale.paper', { sale: s.id, paper, done });
    });
    res.json({ ok: true });
  });
  app.post('/api/sales/:id/handover', need('showroom.papers'), async (req, res) => {
    await tx(async db => {
      const { car, s, paid } = await openSale(db, req);
      if (paid !== s.price_cents) throw new Fail(409, 'The car is not fully paid yet.');
      if (!PAPERS.every(p => s.papers.includes(p[0]))) throw new Fail(409, 'Some documents are not ready yet.');
      await db.query(`update car_sales set status='done',closed_at=now() where id=$1`, [s.id]);
      await db.query(`update cars set status='sold',sold_at=now() where id=$1`, [car.id]);
      await db.query(`update test_drives set status='missed' where car_id=$1 and status='planned'`, [car.id]);
      await log(db, req.me.id, 'sale.handover', { car: car.id, sale: s.id });
    });
    res.json({ ok: true });
  });
  app.post('/api/sales/:id/cancel', need('showroom.manage'), async (req, res) => {
    const refund = req.body?.refund;
    if (refund !== 'keep') method(refund);
    await tx(async db => {
      const { u, car, s, paid } = await openSale(db, req);
      if (paid !== req.body.paid_cents) throw new Fail(409, 'A payment was just added. Close this and check the new balance.');
      if (paid && refund !== 'keep') await pay(db, req, u, s.id, -paid, refund);
      await db.query(`update car_sales set status='cancelled',closed_at=now() where id=$1`, [s.id]);
      await db.query(`update cars set status='for_sale' where id=$1`, [car.id]);
      await log(db, req.me.id, 'sale.cancel', { car: car.id, sale: s.id, paid, refund });
    });
    res.json({ ok: true });
  });
};
