// Tobacco shop: till, products, stock, deliveries and end-of-shift cash counts.
const { pool, tx } = require('./db');

module.exports = (app, { need, unitOf, Fail, log, text, id }) => {
  // Every change locks the shop, so stock and cash always add up.
  const shop = (req, db, lock) => unitOf(req, 'shop', db, lock);
  const locked = (req, fn) => tx(async db => fn(db, await shop(req, db, 'for update of u')));
  const int = (v, min, max, msg) => { if (!Number.isInteger(v) || v < min || v > max) throw new Fail(400, msg); return v; };
  const itemsOf = b => {
    const l = b?.items;
    if (!Array.isArray(l) || !l.length || l.length > 200) throw new Fail(400, 'Add at least one product.');
    l.forEach(x => { id(x?.id); int(x.qty, 1, 10000, 'Check the quantities.'); });
    if (new Set(l.map(x => x.id)).size !== l.length) throw new Fail(400, 'A product is on the list twice.');
    return l;
  };
  const products = async (db, u, l) => {
    const m = new Map((await db.query('select * from products where unit_id=$1 and active and id=any($2)', [u.id, l.map(x => x.id)])).rows.map(p => [p.id, p]));
    if (m.size !== l.length) throw new Fail(409, 'A product was removed. Load the page again.');
    return m;
  };
  const move = async (db, req, p, qty, kind, note = '') => {
    await db.query('update products set stock=stock+$2 where id=$1', [p, qty]);
    await db.query('insert into stock_moves(product_id,qty,kind,note,staff_id) values($1,$2,$3,$4,$5)', [p, qty, kind, note, req.me.id]);
  };

  app.get('/api/shop', need('shop.view'), async (req, res) => {
    const u = await shop(req), costs = req.me.perms.includes('shop.cost'), boss = req.me.perms.includes('shop.manage') || costs, all = req.me.perms.includes('shop.counts'), a = [u.id, u.timezone];
    const today = `(s.sold_at at time zone $2)::date=(now() at time zone $2)::date`;
    const [list, sales, closes] = await Promise.all([
      pool.query(`select id,name,category,barcode,price_cents,stock,low_at,adult${costs ? ',cost_cents' : ''} from products where unit_id=$1 and active order by category,lower(name)`, [u.id]),
      pool.query(`select s.id,s.sold_at,s.total_cents,s.method,s.cancelled,w.name seller,(select string_agg(i.qty||' x '||i.name, ', ' order by i.id) from shop_sale_items i where i.sale_id=s.id) items
        from shop_sales s join staff w on w.id=s.sold_by where s.unit_id=$1 and ${today} order by s.id desc`, a),
      pool.query(`select c.at,c.expected_cents,c.counted_cents,c.note,w.name from cash_counts c join staff w on w.id=c.staff_id where c.unit_id=$1 ${all ? '' : 'and c.staff_id=$2'} order by c.id desc limit 10`, all ? [u.id] : [u.id, req.me.id]),
    ]);
    const out = { currency: u.currency, products: list.rows, sales: sales.rows, closes: closes.rows };
    if (costs) out.month_profit = (await pool.query(`select coalesce(sum(i.qty*(i.price_cents-i.cost_cents)),0)::float8 n from shop_sale_items i join shop_sales s on s.id=i.sale_id
      where s.unit_id=$1 and not s.cancelled and date_trunc('month',s.sold_at at time zone $2)=date_trunc('month',now() at time zone $2)`, a)).rows[0].n;
    if (boss) out.suppliers = (await pool.query('select distinct supplier from deliveries where unit_id=$1 order by 1', [u.id])).rows.map(r => r.supplier);
    res.json(out);
  });

  // "key" is made once per basket, so a sale sent twice on a bad connection is saved once.
  app.post('/api/shop/sales', need('shop.sell'), async (req, res) => {
    const b = req.body || {}, l = itemsOf(b), key = text(b.key, 60);
    if (!['cash', 'card'].includes(b.method)) throw new Fail(400, 'Choose cash or card.');
    if (key.length < 8) throw new Fail(400, 'Load the page again.');
    res.status(201).json(await locked(req, async (db, u) => {
      const was = (await db.query('select id,total_cents from shop_sales where unit_id=$1 and key=$2 and sold_by=$3', [u.id, key, req.me.id])).rows[0];
      if (was) return was;
      const m = await products(db, u, l), total = l.reduce((n, x) => n + x.qty * m.get(x.id).price_cents, 0);
      if (total !== b.total_cents) throw new Fail(409, 'A price has changed. Check the new total.');
      if (total > 1e8) throw new Fail(400, 'Check the quantities.');
      for (const x of l) if (m.get(x.id).stock < x.qty) throw new Fail(409, `Only ${m.get(x.id).stock} of ${m.get(x.id).name} in stock. If you have more, ask your manager to correct it.`);
      const s = (await db.query('insert into shop_sales(unit_id,key,total_cents,method,sold_by) values($1,$2,$3,$4,$5) returning id,total_cents', [u.id, key, total, b.method, req.me.id])).rows[0];
      for (const x of l) {
        const p = m.get(x.id);
        await db.query('insert into shop_sale_items(sale_id,product_id,name,qty,price_cents,cost_cents) values($1,$2,$3,$4,$5,$6)', [s.id, p.id, p.name, x.qty, p.price_cents, p.cost_cents]);
        await move(db, req, p.id, -x.qty, 'sale');
      }
      await db.query('insert into payments(unit_id,shop_sale_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [u.id, s.id, total, b.method, req.me.id]);
      return s;
    }));
  });
  app.post('/api/shop/sales/:id/cancel', need('shop.manage'), async (req, res) => {
    await locked(req, async (db, u) => {
      const s = (await db.query('select * from shop_sales where id=$1 and unit_id=$2', [id(req.params.id), u.id])).rows[0];
      if (!s) throw new Fail(404, 'Not found.');
      if (s.cancelled) throw new Fail(409, 'This sale is already cancelled.');
      await db.query('update shop_sales set cancelled=true where id=$1', [s.id]);
      for (const i of (await db.query('select product_id,qty from shop_sale_items where sale_id=$1', [s.id])).rows) await move(db, req, i.product_id, i.qty, 'return');
      await db.query('insert into payments(unit_id,shop_sale_id,amount_cents,method,taken_by) values($1,$2,$3,$4,$5)', [u.id, s.id, -s.total_cents, s.method, req.me.id]);
      await log(db, req.me.id, 'shop.cancel', { sale: s.id, cents: s.total_cents });
    });
    res.json({ ok: true });
  });

  const fields = b => {
    const p = { name: text(b?.name), category: text(b?.category, 40) || 'Other', barcode: text(b?.barcode, 40), price_cents: int(b?.price_cents, 1, 1e7, 'Check the price.'), low_at: int(b.low_at, 0, 10000, 'Check the low stock number.'), adult: !!b.adult };
    if (!p.name) throw new Fail(400, 'Enter the name.');
    return p;
  };
  const same = e => { throw e.code === '23505' ? new Fail(409, 'Another product has this name or barcode.') : e; };
  app.post('/api/shop/products', need('shop.manage'), async (req, res) => {
    const p = fields(req.body), stock = int(req.body.stock, 0, 100000, 'Check the stock.'), cost = int(req.body.cost_cents, 0, 1e7, 'Check the buying price.');
    await locked(req, async (db, u) => {
      const r = (await db.query(`insert into products(unit_id,cost_cents,${Object.keys(p)}) values($1,$2,$3,$4,$5,$6,$7,$8) returning id`, [u.id, cost, ...Object.values(p)])).rows[0];
      if (stock) await move(db, req, r.id, stock, 'count', 'Starting stock');
      await log(db, req.me.id, 'product.add', { product: r.id, ...p, stock, cost });
    }).catch(same);
    res.status(201).json({ ok: true });
  });
  const lockProduct = async (db, u, req) => {
    const p = (await db.query('select * from products where id=$1 and unit_id=$2 and active', [id(req.params.id), u.id])).rows[0];
    if (!p) throw new Fail(404, 'Not found.');
    return p;
  };
  app.put('/api/shop/products/:id', need('shop.manage'), async (req, res) => {
    const p = fields(req.body);
    await locked(req, async (db, u) => {
      const old = await lockProduct(db, u, req);
      await db.query('update products set name=$2,category=$3,barcode=$4,price_cents=$5,low_at=$6,adult=$7,active=$8 where id=$1', [old.id, ...Object.values(p), req.body.active !== false]);
      await log(db, req.me.id, 'product.edit', { product: old.id, price: [old.price_cents, p.price_cents], active: req.body.active !== false });
    }).catch(same);
    res.json({ ok: true });
  });
  app.post('/api/shop/products/:id/count', need('shop.manage'), async (req, res) => {
    const n = int(req.body?.stock, 0, 100000, 'Check the stock.'), was = req.body.was;
    await locked(req, async (db, u) => {
      const p = await lockProduct(db, u, req);
      if (p.stock !== was) throw new Fail(409, `Some were just sold or added: the app now says ${p.stock}. Count again.`);
      if (n !== p.stock) await move(db, req, p.id, n - p.stock, 'count', text(req.body.note, 200));
      await log(db, req.me.id, 'product.count', { product: p.id, stock: [p.stock, n] });
    });
    res.json({ ok: true });
  });
  app.get('/api/shop/products/:id/moves', need('shop.manage'), async (req, res) => {
    const u = await shop(req);
    res.json((await pool.query(`select m.qty,m.kind,m.note,m.at,s.name from stock_moves m join products p on p.id=m.product_id join staff s on s.id=m.staff_id
      where p.id=$1 and p.unit_id=$2 order by m.id desc limit 15`, [id(req.params.id), u.id])).rows);
  });
  app.post('/api/shop/deliveries', need('shop.manage'), async (req, res) => {
    const l = itemsOf(req.body), supplier = text(req.body.supplier);
    if (!supplier) throw new Fail(400, "Enter the supplier's name.");
    l.forEach(x => int(x.cost_cents, 0, 1e7, 'Check the buying prices.'));
    await locked(req, async (db, u) => {
      const m = await products(db, u, l), total = l.reduce((n, x) => n + x.qty * x.cost_cents, 0);
      if (total > 2e9) throw new Fail(400, 'Check the quantities.');
      await db.query('insert into deliveries(unit_id,supplier,total_cents,staff_id) values($1,$2,$3,$4)', [u.id, supplier, total, req.me.id]);
      for (const x of l) {
        const p = m.get(x.id); // average buying price of old and new stock
        await db.query('update products set cost_cents=$2 where id=$1', [p.id, Math.round((p.stock * p.cost_cents + x.qty * x.cost_cents) / (p.stock + x.qty))]);
        await move(db, req, p.id, x.qty, 'delivery', supplier);
      }
      await log(db, req.me.id, 'shop.delivery', { supplier, total, items: l.length });
    });
    res.status(201).json({ ok: true });
  });

  // The seller counts first and only then sees what the app expected.
  app.post('/api/shop/close', need('shop.sell'), async (req, res) => {
    const counted = int(req.body?.counted_cents, 0, 1e8, 'Enter the cash you counted.');
    res.json(await locked(req, async (db, u) => {
      const last = (await db.query('select coalesce(max(last_payment),0) n from cash_counts where unit_id=$1 and staff_id=$2', [u.id, req.me.id])).rows[0].n;
      const r = (await db.query(`select coalesce(sum(amount_cents) filter (where method='cash'),0)::int expected, max(id) top from payments where unit_id=$1 and taken_by=$2 and id>$3`, [u.id, req.me.id, last])).rows[0];
      if (!r.top) throw new Fail(409, 'You have no sales since your last cash count.');
      await db.query('insert into cash_counts(unit_id,staff_id,expected_cents,counted_cents,note,last_payment) values($1,$2,$3,$4,$5,$6)', [u.id, req.me.id, r.expected, counted, text(req.body.note, 200), r.top]);
      await log(db, req.me.id, 'shop.close', { expected: r.expected, counted });
      return { expected_cents: r.expected, counted_cents: counted };
    }));
  });
};
