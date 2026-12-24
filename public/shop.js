// Tobacco shop screens. app.js passes in the shared helpers.
window.Shop = ({ api, can, money, when, esc, frame, openSheet, onSubmit, run, done, show, sheet, root, setCur, toast }) => {
  const $ = s => document.querySelector(s);
  const KIND = { sale: 'Sold', return: 'Sale cancelled', delivery: 'Delivery', count: 'Counted' };
  let d, cat = '', q = '', basket = new Map(), key = '';
  const cents = v => Math.round(Number(v) * 100), low = p => p.stock <= p.low_at;
  const newKey = () => key = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const lines = () => [...basket].map(([id, qty]) => ({ p: d.products.find(x => x.id === id), qty })).filter(x => x.p);
  const total = () => lines().reduce((a, x) => a + x.qty * x.p.price_cents, 0);
  const find = () => { const s = q.trim().toLowerCase(); return d.products.filter(p => (!cat || p.category === cat) && (!s || p.name.toLowerCase().includes(s) || p.barcode && p.barcode === q.trim())); };
  const buttons = go => `<p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">${go}</button><button type="button" class="close">Close</button></div>`;
  const diff = c => { const n = c.counted_cents - c.expected_cents; return n ? `<span class="late">${money(Math.abs(n))} ${n < 0 ? 'missing' : 'too much'}</span>` : 'Correct'; };

  async function view() {
    d = await api('GET', '/shop'); setCur(d.currency);
    for (const id of [...basket.keys()]) if (!d.products.some(p => p.id === id)) basket.delete(id);
    return () => {
      const ok = d.sales.filter(s => !s.cancelled), lows = d.products.filter(low), cats = [...new Set(d.products.map(p => p.category))];
      const shelf = [...d.products].slice(0, 36), top = Math.max(1, ...shelf.map(p => p.stock));
      frame(`<h1>${money(ok.reduce((a, s) => a + s.total_cents, 0))} sold today</h1>${shelf.length ? `<div class="shelf" role="img" aria-label="Stock of each product, ${lows.length} low">${shelf.map(p => `<i class="${low(p) ? 'bad' : ''}" style="height:${10 + p.stock / top * 90}%"></i>`).join('')}</div>` : ''}
        <div class="key"><span>${ok.length} ${ok.length === 1 ? 'sale' : 'sales'}</span><span>${lows.length} low in stock, in red</span>${d.month_profit === undefined ? '' : `<span>${money(d.month_profit)} profit this month</span>`}</div>`,
        `${d.products.length ? `<section><input id="sq" type="search" aria-label="Search or scan a barcode" placeholder="Search or scan a barcode" value="${esc(q)}">
          ${cats.length > 1 ? `<div class="seg">${['', ...cats].map((c, i) => `<button data-cat="${i}" aria-pressed="${c === cat}">${esc(c || 'All')}</button>`).join('')}</div>` : '<div style="height:14px"></div>'}<div class="goods" id="goods"></div></section>` : `<p class="empty">${can('shop.manage') ? 'Add your first product to start selling.' : 'Your manager has not added any products yet.'}</p>`}
        ${can('shop.manage') ? `<div class="acts pair" style="margin-bottom:32px"><button id="deliv" ${d.products.length ? '' : 'disabled'}>Add a delivery</button><button id="newp">Add a product</button></div>` : ''}
        ${lows.length ? `<section><h2>Order soon (${lows.length})</h2>${lows.map(p => `<div class="row"><span><b>${esc(p.name)}</b><small>${esc(p.category)}</small></span><em class="late">${Number(p.stock)} left</em></div>`).join('')}</section>` : ''}
        <section><h2>Sales today</h2>${d.sales.map(s => `<${can('shop.manage') && !s.cancelled ? `button class="row" data-sale="${Number(s.id)}"` : 'div class="row"'}><span><b>${esc(s.items)}</b><small>${esc(when(s.sold_at))}, ${esc(s.seller)}</small></span><em>${s.cancelled ? 'Cancelled' : money(s.total_cents)}<small>${s.cancelled ? '' : s.method === 'cash' ? 'Cash' : 'Card'}</small></em></${can('shop.manage') && !s.cancelled ? 'button' : 'div'}>`).join('') || '<p class="empty">No sales yet today.</p>'}</section>
        <section><h2>Cash counts</h2>${can('shop.sell') ? '<button id="close" style="width:100%">End my shift and count the cash</button>' : ''}${d.closes.map(c => `<div class="row"><span><b>${esc(c.name)}</b><small>${esc(when(c.at))}${c.note ? `, ${esc(c.note)}` : ''}</small></span><em>${money(c.counted_cents)}<small>${diff(c)}</small></em></div>`).join('') || '<p class="empty">No cash counts yet.</p>'}</section>
        ${can('shop.sell') ? '<div id="basket"></div>' : ''}`);
      const goods = () => {
        if (!$('#goods')) return;
        $('#goods').innerHTML = find().map(p => { const n = basket.get(p.id); return `<div class="good ${p.stock ? '' : 'out'}"><button data-add="${Number(p.id)}" ${can('shop.sell') && p.stock ? '' : 'disabled'}><b>${esc(p.name)}</b><span>${money(p.price_cents)}</span><small class="${low(p) ? 'late' : ''}">${p.stock ? `${Number(p.stock)} in stock` : 'Sold out'}</small>${n ? `<i>${n}</i>` : ''}</button>${can('shop.manage') ? `<button class="mini" data-prod="${Number(p.id)}">Change</button>` : ''}</div>`; }).join('') || '<p class="empty">No products match.</p>';
        root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => add(Number(b.dataset.add)));
        root.querySelectorAll('[data-prod]').forEach(b => b.onclick = () => product(d.products.find(p => p.id === Number(b.dataset.prod))));
        if ($('#basket')) { const n = lines().reduce((a, x) => a + x.qty, 0); $('#basket').innerHTML = n ? `<div class="wrap"><button class="dark" id="pay">${n} ${n === 1 ? 'item' : 'items'}, ${money(total())}: pay</button></div>` : ''; if ($('#pay')) $('#pay').onclick = pay; }
      };
      const add = id => { const p = d.products.find(x => x.id === id), n = basket.get(id) || 0; if (n >= p.stock) return toast(`Only ${p.stock} in stock`); if (!basket.size) newKey(); basket.set(id, n + 1); goods(); };
      goods();
      if ($('#sq')) {
        $('#sq').oninput = e => { q = e.target.value; goods(); };
        // Barcode scanners type the number and then press Enter.
        $('#sq').onkeydown = e => { if (e.key !== 'Enter') return; const p = d.products.find(x => x.barcode && x.barcode === q.trim()); if (p && can('shop.sell')) { q = e.target.value = ''; add(p.id); goods(); } else if (!find().length) toast('No product with this barcode'); };
      }
      root.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = ['', ...cats][b.dataset.cat]; root.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); goods(); });
      root.querySelectorAll('[data-sale]').forEach(b => b.onclick = () => sale(d.sales.find(s => s.id === Number(b.dataset.sale))));
      if ($('#newp')) { $('#newp').onclick = () => product(); $('#deliv').onclick = delivery; }
      if ($('#close')) $('#close').onclick = close;
    };
  }
  function pay() {
    const l = lines(); if (!l.length) { sheet.close(); return show('shop'); }
    openSheet(`<h2 id="sheet-title" tabindex="-1" autofocus style="outline:0">Basket</h2>${l.map(x => `<div class="row"><span><b>${esc(x.p.name)}</b><small>${money(x.p.price_cents)} each</small></span><span class="qty"><button data-q="${Number(x.p.id)}" data-n="-1" aria-label="One less">−</button><b>${x.qty}</b><button data-q="${Number(x.p.id)}" data-n="1" aria-label="One more" ${x.qty >= x.p.stock ? 'disabled' : ''}>+</button></span></div>`).join('')}
      <p style="margin-top:16px">Total</p><p class="big">${money(total())}</p>${l.some(x => x.p.adult) ? '<p class="late"><b>Adults only. Check the customer’s ID if you are not sure of their age.</b></p>' : ''}
      <p class="err" role="alert"></p><div class="acts pair"><button class="go" data-m="cash">Paid cash</button><button class="go" data-m="card">Paid card</button></div><div class="acts"><button class="no" id="empty">Empty the basket</button><button class="close">Close</button></div>`);
    sheet.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const id = Number(b.dataset.q), n = basket.get(id) + Number(b.dataset.n); newKey(); if (n) basket.set(id, n); else basket.delete(id); if (basket.size) pay(); else done('Basket is empty'); });
    $('#empty').onclick = () => { basket.clear(); done('Basket is empty'); };
    sheet.querySelectorAll('[data-m]').forEach(b => b.onclick = () => run(sheet, async () => {
      try { const s = await api('POST', '/shop/sales', { key, method: b.dataset.m, total_cents: total(), items: l.map(x => ({ id: x.p.id, qty: x.qty })) }); basket.clear(); q = ''; await done(`${money(s.total_cents)} paid by ${b.dataset.m}`); }
      catch (e) { if (/price has changed|Only|removed/.test(e.message)) { d = await api('GET', '/shop'); for (const [id] of basket) if (!d.products.some(p => p.id === id)) basket.delete(id); pay(); sheet.querySelector('.err').textContent = e.message; return; } throw e; }
    }));
  }
  function sale(s) {
    openSheet(`<h2 id="sheet-title">Sale, ${esc(when(s.sold_at))}</h2><p>${esc(s.items)}</p><p class="big">${money(s.total_cents)}</p><p class="err" role="alert"></p><div class="acts"><button class="no" id="undo">Cancel and give the money back</button><button class="close">Close</button></div>`);
    $('#undo').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to cancel it'; return; } run(sheet, async () => { await api('POST', `/shop/sales/${s.id}/cancel`); await done('Sale cancelled. The products are back in stock.'); }); };
  }
  async function product(p) {
    let moves = []; if (p) try { moves = await api('GET', `/shop/products/${p.id}/moves`); } catch { /* history is extra */ }
    const num = (id, n, v, more) => `<label>${n}<input id="${id}" name="${id}" type="number" value="${v ?? ''}" ${more} required></label>`, eur = 'inputmode="decimal" min="0" step="0.01"', whole = 'inputmode="numeric" min="0" step="1"';
    openSheet(`<form id="prod"><h2 id="sheet-title">${p ? esc(p.name) : 'Add a product'}</h2><label>Name<input id="pname" name="name" autocomplete="off" value="${esc(p?.name)}" required></label>
      <div class="two"><label>Group<input id="pcat" name="category" list="cats" autocomplete="off" value="${esc(p?.category || cat)}" placeholder="Cigarettes, lighters, drinks"></label><label>Barcode (optional)<input id="pbar" name="barcode" autocomplete="off" value="${esc(p?.barcode)}"></label>${num('price', 'Selling price', p && p.price_cents / 100, eur)}${p ? '' : num('cost', 'Buying price, each', '', eur) + num('stock', 'How many you have now', '', whole)}${num('lowat', 'Warn me when only this many are left', p ? p.low_at : 10, whole)}</div>
      <datalist id="cats">${[...new Set(d.products.map(x => x.category))].map(c => `<option value="${esc(c)}">`).join('')}</datalist><label class="tick"><input id="padult" name="adult" type="checkbox" ${!p || p.adult ? 'checked' : ''}>Adults only</label>${buttons(p ? 'Save product' : 'Add product')}</form>
      ${p ? `<h3>Stock: ${Number(p.stock)}</h3>${p.cost_cents === undefined ? '' : `<p class="dim">Buying price ${money(p.cost_cents)}, profit ${money(p.price_cents - p.cost_cents)} each</p>`}<form id="cnt" style="margin-top:10px"><div class="two">${num('counted', 'I counted', '', whole)}<label>Why it changed (optional)<input id="cwhy" name="note" autocomplete="off"></label></div><p class="err" role="alert"></p><button>Correct the stock</button></form>
        ${moves.map(m => `<div class="row"><span><b>${KIND[m.kind]}${m.note ? `, ${esc(m.note)}` : ''}</b><small>${esc(when(m.at))}, ${esc(m.name)}</small></span><em>${m.qty > 0 ? '+' : '−'}${Math.abs(m.qty)}</em></div>`).join('')}<div class="acts" id="gone"><p class="err" role="alert"></p><button class="no" id="stop">Stop selling this product</button></div>` : ''}`);
    const body = f => ({ name: f.name, category: f.category, barcode: f.barcode, price_cents: cents(f.price), low_at: Number(f.lowat), adult: !!f.adult });
    onSubmit($('#prod'), async f => { await api(p ? 'PUT' : 'POST', p ? '/shop/products/' + p.id : '/shop/products', p ? body(f) : { ...body(f), stock: Number(f.stock), cost_cents: cents(f.cost) }); await done(`${f.name} saved`); });
    if (p) {
      onSubmit($('#cnt'), async f => { await api('POST', `/shop/products/${p.id}/count`, { stock: Number(f.counted), was: p.stock, note: f.note }); await done(`${p.name}: ${Number(f.counted)} in stock`); });
      $('#stop').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to remove it from the shop'; return; } run($('#gone'), async () => { await api('PUT', '/shop/products/' + p.id, { name: p.name, category: p.category, barcode: p.barcode, price_cents: p.price_cents, low_at: p.low_at, adult: p.adult, active: false }); await done(`${p.name} is no longer sold`); }); };
    }
  }
  function delivery() {
    const line = () => `<div class="dline"><label>Product<select>${d.products.map(p => `<option value="${Number(p.id)}">${esc(p.name)}</option>`).join('')}</select></label><div class="tier"><label>How many<input type="number" inputmode="numeric" min="1" step="1" required></label><label>Price each<input type="number" inputmode="decimal" min="0" step="0.01" required></label><button type="button" aria-label="Remove this line">×</button></div></div>`;
    openSheet(`<form id="dform"><h2 id="sheet-title">Add a delivery</h2><label>Supplier<input id="dsup" name="supplier" list="sups" autocomplete="off" required></label><datalist id="sups">${(d.suppliers || []).map(s => `<option value="${esc(s)}">`).join('')}</datalist><div id="dl">${line()}</div><button type="button" id="dplus">Add another product</button><p>Total <b id="dsum">${money(0)}</b></p>${buttons('Save delivery')}</form>`);
    const rows = () => [...sheet.querySelectorAll('.dline')].map(r => { const [n, c] = r.querySelectorAll('input'); return { id: Number(r.querySelector('select').value), qty: Number(n.value), cost_cents: cents(c.value) }; });
    const fill = r => { const p = d.products.find(x => x.id === Number(r.querySelector('select').value)); if (p?.cost_cents) r.querySelectorAll('input')[1].value = p.cost_cents / 100; };
    fill(sheet.querySelector('.dline'));
    $('#dform').oninput = e => { if (e.target.matches('.dline select')) fill(e.target.closest('.dline')); $('#dsum').textContent = money(rows().reduce((a, x) => a + x.qty * x.cost_cents, 0)); };
    $('#dplus').onclick = () => { const used = rows().map(x => x.id), next = d.products.find(p => !used.includes(p.id)); if (!next) return; $('#dl').insertAdjacentHTML('beforeend', line()); const r = $('#dl').lastElementChild; r.querySelector('select').value = next.id; fill(r); };
    $('#dl').onclick = e => { if (e.target.closest('button')) { e.target.closest('.dline').remove(); $('#dform').dispatchEvent(new Event('input')); } };
    onSubmit($('#dform'), async f => { await api('POST', '/shop/deliveries', { supplier: f.supplier, items: rows() }); await done(`Delivery from ${f.supplier} saved`); });
  }
  function close() {
    openSheet(`<form id="cform"><h2 id="sheet-title">Count your cash</h2><p>Count the cash from your sales. Leave out the change money that stays in the till.</p><label>Cash I counted<input id="ccash" name="cash" type="number" inputmode="decimal" min="0" step="0.01" required></label><label>Note (optional)<input id="cnote" name="note" autocomplete="off"></label>${buttons('End my shift')}</form>`);
    onSubmit($('#cform'), async f => { const r = await api('POST', '/shop/close', { counted_cents: cents(f.cash), note: f.note }); await show('shop');
      openSheet(`<h2 id="sheet-title">Shift ended</h2><dl><dt>You counted</dt><dd>${money(r.counted_cents)}</dd><dt>The app expected</dt><dd>${money(r.expected_cents)}</dd><dt>Difference</dt><dd>${diff(r)}</dd></dl><div class="acts"><button class="close">Close</button></div>`); });
  }
  return view;
};
