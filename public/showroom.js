// Car showroom screens. app.js passes in the shared helpers.
window.Showroom = ({ api, can, money, when, local, esc, frame, openSheet, onSubmit, run, done, show, sheet, root, setCur }) => {
  const $ = s => document.querySelector(s);
  const { PAPERS, FUELS, BODIES, COLORS } = Rules;
  const KINDS = { purchase: 'Buying price', transport: 'Transport', customs: 'Customs', repair: 'Repair', other: 'Other' };
  const HOW = '<option value="cash">Cash</option><option value="card">Card</option><option value="bank">Bank transfer</option>';
  let data, tab = 'for_sale', q = '';

  const SHAPE = {
    Hatchback: ['M4 33V24Q5 20 12 19L24 8Q26 6 30 6H52Q56 6 60 9L72 19 86 22Q92 24 92 29V33Z', 'M27 18 33 11H44V18Z M48 18V11H54L64 18Z'],
    Sedan: ['M3 33V25Q4 21 10 20L22 19 34 9Q37 7 41 7H54Q58 7 61 9L74 19 90 22Q95 24 95 29V33Z', 'M32 18 40 12H47V18Z M51 18V12H56L66 18Z'],
    SUV: ['M4 32V14Q5 6 12 5H54Q58 5 61 8L71 17 88 20Q93 22 93 27V32Z', 'M11 16V10H29V16Z M33 16V10H53L61 16Z'],
    Van: ['M4 32V7Q4 3 9 3H62Q67 3 70 7L79 18 90 21Q94 23 94 27V32Z', 'M58 16V8H64L72 16Z'],
  };
  const pic = c => { const [b, w] = SHAPE[c.body] || SHAPE.Sedan;
    return `<svg class="car" viewBox="0 0 98 42" aria-hidden="true"><path d="${b}" fill="${COLORS[c.color] || '#888'}" stroke="#17191b" stroke-width="1.5"/><path d="${w}" fill="#c9dcea" stroke="#17191b"/><g fill="#17191b"><circle cx="23" cy="33" r="7.5"/><circle cx="74" cy="33" r="7.5"/></g><g fill="#d5d8da"><circle cx="23" cy="33" r="3.5"/><circle cx="74" cy="33" r="3.5"/></g></svg>`; };
  const title = c => `${c.make} ${c.model}`;
  const facts = c => `${Number(c.year)}, ${Number(c.km).toLocaleString(I18n.locale())} km, ${c.fuel}`;
  const left = c => c.sale.price_cents - c.sale.paid_cents;
  const cents = v => Math.round(Number(v) * 100);
  const euro = c => c === undefined || c === null ? '' : c / 100;
  const opts = (l, v) => l.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  const moneyIn = (id, label, value = '', more = '') => `<label>${label}<input id="${id}" name="${id}" type="number" inputmode="decimal" min="0" step="0.01" value="${value}" ${more}></label>`;
  const buttons = go => `<p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">${go}</button><button type="button" class="close">Close</button></div>`;
  const person = `<div class="two"><label>Customer name<input id="kname" name="name" autocomplete="off" required></label><label>Phone, with country code<input id="kphone" name="phone" type="tel" autocomplete="off" placeholder="+355 69 123 4567" required></label></div>`;

  function row(c) {
    const right = c.status === 'reserved' ? `${left(c) ? `Owes ${money(left(c))}` : 'Fully paid'}<small>${c.sale.papers.length} of ${PAPERS.length} papers</small>`
      : c.status === 'sold' ? `${money(c.sale.price_cents)}${c.cost_cents === undefined ? '' : `<small>${money(c.sale.price_cents - c.cost_cents)} profit</small>`}`
      : `${money(c.price_cents)}<small>${c.status === 'coming' ? 'On the way' : `${Number(c.days_here)} ${c.days_here === 1 ? 'day' : 'days'} here`}</small>`;
    return `<button class="row" data-car="${Number(c.id)}">${pic(c)}<span><b>${esc(title(c))}</b><small>${esc(c.sale ? c.sale.customer : facts(c))}</small></span><em>${right}</em></button>`;
  }
  async function view() {
    data = await api('GET', '/showroom'); setCur(data.currency);
    return () => {
      const sale = data.cars.filter(c => c.status === 'for_sale'), stock = data.cars.filter(c => c.status !== 'sold');
      frame(`<h1>${sale.length} ${sale.length === 1 ? 'car' : 'cars'} for sale</h1><div class="floor" aria-hidden="true">${sale.slice(0, 12).map(pic).join('')}</div>
        <div class="key"><span>${data.cars.filter(c => c.status === 'reserved').length} reserved</span>${data.month ? `<span>${data.month.sold} sold this month</span><span>${money(data.month.profit_cents)} profit this month</span><span>${money(stock.reduce((a, c) => a + c.cost_cents, 0))} spent on stock</span>` : ''}</div>`,
        `${can('showroom.manage') ? '<button class="go" id="newcar" style="width:100%;margin-bottom:28px">Add a car</button>' : ''}
        ${data.drives.length ? `<section style="margin-bottom:32px"><h2>Test drives (${data.drives.length})</h2>${data.drives.map(d => { const c = data.cars.find(x => x.id === d.car_id); return `<button class="row" data-drive="${Number(d.id)}">${c ? pic(c) : ''}<span><b>${esc(d.name)}</b><small>${esc(c ? title(c) : '')}</small></span><em class="${new Date(d.at) < new Date() ? 'late' : ''}">${esc(when(d.at))}</em></button>`; }).join('')}</section>` : ''}
        <input id="cq" type="search" aria-label="Search make, plate or customer" placeholder="Search make, plate or customer" value="${esc(q)}">
        <div class="seg">${[['for_sale', 'For sale'], ['reserved', 'Reserved'], ['sold', 'Sold'], ['coming', 'On the way']].map(([k, n]) => `<button data-ct="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div><div id="carlist"></div>`);
      const list = () => {
        const s = q.trim().toLowerCase();
        const l = data.cars.filter(c => c.status === tab && (!s || [title(c), c.year, c.plate, c.vin, c.sale?.customer].join(' ').toLowerCase().includes(s)));
        $('#carlist').innerHTML = l.map(row).join('') || `<p class="empty">${s ? 'No cars match your search.' : { for_sale: 'No cars for sale.', reserved: 'No reserved cars.', sold: 'No cars sold yet.', coming: 'No cars on the way.' }[tab]}</p>`;
        root.querySelectorAll('[data-car]').forEach(b => b.onclick = () => openCar(Number(b.dataset.car)));
      };
      list();
      $('#cq').oninput = e => { q = e.target.value; list(); };
      root.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { tab = b.dataset.ct; root.querySelectorAll('[data-ct]').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
      root.querySelectorAll('[data-drive]').forEach(b => b.onclick = () => openDrive(data.drives.find(d => d.id === Number(b.dataset.drive))));
      if ($('#newcar')) $('#newcar').onclick = () => carForm();
    };
  }
  // Reloads the figures behind the sheet, then shows the same car again.
  const again = async (carId, msg) => { await show('showroom'); await openCar(carId); sheet.querySelector('.note').textContent = msg; };

  async function openCar(carId) {
    const c = data.cars.find(x => x.id === carId); if (!c) return sheet.close();
    const s = c.sale, open = c.status === 'reserved';
    const costs = can('showroom.cost') ? await api('GET', `/cars/${c.id}/costs`) : null;
    const ready = open && !left(c) && PAPERS.every(p => s.papers.includes(p[0]));
    openSheet(`<div class="carhead">${pic(c)}<div><h2 id="sheet-title">${esc(title(c))}</h2><p class="dim">${esc(facts(c))}</p></div></div>
      <p class="note" role="status"></p>
      <p class="big">${money(s ? s.price_cents : c.price_cents)}</p>
      <dl>${[['Plate', c.plate], ['VIN', c.vin], ['Colour', c.color], ...(s ? [['Customer', s.customer], ['Phone', s.phone], ['Sold by', s.seller], ['Paid', money(s.paid_cents)], ['Still owes', open && money(left(c))]] : [['Lowest price', c.min_price_cents && money(c.min_price_cents)]])].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <p class="err" role="alert"></p>
      ${open ? `<h3>Papers</h3>${PAPERS.map(([k, n]) => `<label class="tick"><input type="checkbox" data-paper="${k}" ${s.papers.includes(k) ? 'checked' : ''} ${can('showroom.papers') ? '' : 'disabled'}>${n}</label>`).join('')}` : ''}
      ${costs ? `<h3>Costs</h3><dl>${costs.map(x => `<dt>${KINDS[x.kind]}${x.note ? `, ${esc(x.note)}` : ''}</dt><dd>${money(x.amount_cents)}${can('showroom.manage') && c.status !== 'sold' ? ` <button type="button" class="x" data-cost="${Number(x.id)}" aria-label="Remove this cost">×</button>` : ''}</dd>`).join('')}
        <dt><b>Total spent</b></dt><dd>${money(c.cost_cents)}</dd><dt><b>${c.status === 'sold' ? 'Profit' : s ? 'Profit when handed over' : 'Profit at this price'}</b></dt><dd class="${(s ? s.price_cents : c.price_cents) < c.cost_cents ? 'late' : ''}">${money((s ? s.price_cents : c.price_cents) - c.cost_cents)}</dd></dl>` : ''}
      <div class="acts">
        ${c.status === 'for_sale' && can('showroom.sell') ? '<button class="go" data-a="sell">Sell this car</button><button data-a="drive">Book a test drive</button>' : ''}
        ${open && left(c) && can('showroom.sell') ? '<button class="go" data-a="pay">Take a payment</button>' : ''}
        ${open && can('showroom.papers') ? `<button class="go" data-a="over" ${ready ? '' : 'disabled'}>Hand over the car</button>${ready ? '' : '<p class="dim">Hand over opens when the car is fully paid and all papers are ticked.</p>'}` : ''}
        ${can('showroom.manage') ? `<button data-a="cost">Add a cost</button>${['coming', 'for_sale'].includes(c.status) ? '<button data-a="edit">Change price or details</button>' : ''}${open ? '<button class="no" data-a="cancel">Cancel this sale</button>' : ''}` : ''}
        <button class="close">Close</button></div>`);
    const act = { sell, drive, pay, cost, cancel, edit: () => carForm(c), over: () => run(sheet, async () => { await api('POST', `/sales/${s.id}/handover`); await done(`${title(c)} is handed over`); }) };
    sheet.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act[b.dataset.a](c));
    sheet.querySelectorAll('[data-paper]').forEach(b => b.onchange = async () => {
      const want = b.checked; b.disabled = true;
      try { await api('POST', `/sales/${s.id}/paper`, { paper: b.dataset.paper, done: want }); const y = sheet.scrollTop; await again(c.id, ''); sheet.scrollTop = y; }
      catch (e) { b.checked = !want; b.disabled = false; sheet.querySelector('.err').textContent = e.message; }
    });
    sheet.querySelectorAll('[data-cost]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Remove?'; return; }
      run(sheet, async () => { await api('DELETE', `/cars/${c.id}/costs/${b.dataset.cost}`); await again(c.id, 'Cost removed'); }); });
  }
  function sell(c) {
    openSheet(`<form id="sell"><h2 id="sheet-title">Sell ${esc(title(c))}</h2>${person}
      <div class="two">${moneyIn('price', 'Agreed price', euro(c.price_cents), 'required')}${moneyIn('deposit', 'Deposit now', 0)}</div>
      <label>Deposit paid by<select id="how" name="method">${HOW}</select></label>${buttons('Reserve for customer')}</form>`);
    onSubmit($('#sell'), async d => { await api('POST', `/cars/${c.id}/sell`, { name: d.name, phone: d.phone, price_cents: cents(d.price), deposit_cents: cents(d.deposit), method: d.method }); tab = 'reserved'; await done(`${title(c)} is reserved for ${d.name}`); });
  }
  function drive(c) {
    const at = new Date(); at.setHours(at.getHours() + 1, 0, 0, 0);
    openSheet(`<form id="drive"><h2 id="sheet-title">Test drive, ${esc(title(c))}</h2>${person}<label>Day and time<input id="at" name="at" type="datetime-local" value="${local(at)}" required></label>${buttons('Book test drive')}</form>`);
    onSubmit($('#drive'), async d => { await api('POST', `/cars/${c.id}/drives`, { name: d.name, phone: d.phone, at: new Date(d.at).toISOString() }); await done(`Test drive booked for ${d.name}`); });
  }
  function openDrive(d) {
    const c = data.cars.find(x => x.id === d.car_id);
    openSheet(`<h2 id="sheet-title">Test drive</h2><dl><dt>Customer</dt><dd>${esc(d.name)}</dd><dt>Phone</dt><dd>${esc(d.phone)}</dd><dt>Car</dt><dd>${esc(c ? title(c) : '')}</dd><dt>Time</dt><dd>${esc(when(d.at))}</dd></dl><p class="err" role="alert"></p>
      <div class="acts">${can('showroom.sell') ? '<button class="go" data-r="done">They drove the car</button><button data-r="missed">They did not come</button>' : ''}<button class="close">Close</button></div>`);
    sheet.querySelectorAll('[data-r]').forEach(b => b.onclick = () => run(sheet, async () => { await api('POST', `/drives/${d.id}/${b.dataset.r}`); await done('Test drive closed'); }));
  }
  function pay(c) {
    openSheet(`<form id="pay"><h2 id="sheet-title">Payment from ${esc(c.sale.customer)}</h2><p>Still owes ${money(left(c))}</p><div class="two">${moneyIn('amount', 'Amount', euro(left(c)), 'required')}<label>Paid by<select id="how" name="method">${HOW}</select></label></div>${buttons('Save payment')}</form>`);
    onSubmit($('#pay'), async d => { await api('POST', `/sales/${c.sale.id}/pay`, { amount_cents: cents(d.amount), paid_cents: c.sale.paid_cents, method: d.method }); await again(c.id, `${money(cents(d.amount))} received`); });
  }
  function cost(c) {
    openSheet(`<form id="cost"><h2 id="sheet-title">Add a cost, ${esc(title(c))}</h2><label>What for<select id="kind" name="kind">${Object.entries(KINDS).map(([k, n]) => `<option value="${k}" ${k === 'repair' ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="two">${moneyIn('amount', 'Amount', '', 'required')}<label>Note<input id="cnote" name="note" autocomplete="off"></label></div>${buttons('Save cost')}</form>`);
    onSubmit($('#cost'), async d => { await api('POST', `/cars/${c.id}/costs`, { kind: d.kind, amount_cents: cents(d.amount), note: d.note }); await again(c.id, 'Cost saved'); });
  }
  function cancel(c) {
    const paid = c.sale.paid_cents;
    openSheet(`<form id="cancel"><h2 id="sheet-title">Cancel this sale?</h2><p>${esc(title(c))} goes back on sale.${paid ? ` ${esc(c.sale.customer)} has paid ${money(paid)}.` : ''}</p>
      ${paid ? `<label>That money<select id="refund" name="refund"><option value="cash">Give it back in cash</option><option value="card">Give it back to the card</option><option value="bank">Give it back by bank transfer</option><option value="keep">Keep it</option></select></label>` : '<input type="hidden" name="refund" value="keep">'}${buttons('Cancel the sale')}</form>`);
    onSubmit($('#cancel'), async d => { await api('POST', `/sales/${c.sale.id}/cancel`, { refund: d.refund, paid_cents: paid }); tab = 'for_sale'; await done(`${title(c)} is for sale again`); });
  }
  function carForm(c) {
    const v = k => esc(c?.[k] ?? ''), txt = (k, n, more = '') => `<label>${n}<input id="c-${k}" name="${k}" autocomplete="off" value="${v(k)}" ${more}></label>`;
    const sel = (k, n, l) => `<label>${n}<select id="c-${k}" name="${k}">${opts(l, c?.[k])}</select></label>`;
    openSheet(`<form id="car"><h2 id="sheet-title">${c ? 'Change price or details' : 'Add a car'}</h2>
      <div class="two">${txt('make', 'Make', 'required')}${txt('model', 'Model', 'required')}${txt('year', 'Year', 'type="number" inputmode="numeric" min="1900" required')}${txt('km', 'Kilometres', 'type="number" inputmode="numeric" min="0" required')}
      ${sel('fuel', 'Fuel', FUELS)}${sel('body', 'Type', BODIES)}${sel('color', 'Colour', Object.keys(COLORS))}${txt('plate', 'Plate, if it has one')}</div>${txt('vin', 'VIN', 'maxlength="17"')}
      <div class="two">${c ? '' : moneyIn('cost', 'What you paid for it', '', 'required')}<label>Date bought<input id="c-bought" name="bought_on" type="date" value="${c ? v('bought_on') : local(new Date()).slice(0, 10)}" required></label>
      ${moneyIn('price', 'Asking price', euro(c?.price_cents), 'required')}${moneyIn('min', 'Lowest price for salespeople', euro(c?.min_price_cents), 'required')}</div>
      <label>Where is it now<select id="c-status" name="status"><option value="for_sale">In the showroom, for sale</option><option value="coming" ${c?.status === 'coming' ? 'selected' : ''}>On the way</option></select></label>${buttons(c ? 'Save changes' : 'Add car')}</form>`);
    onSubmit($('#car'), async d => {
      const { cost, price, min, ...b } = d; Object.assign(b, { year: Number(d.year), km: Number(d.km), price_cents: cents(price), min_price_cents: cents(min) });
      if (!c) b.cost_cents = cents(cost);
      await api(c ? 'PUT' : 'POST', c ? `/cars/${c.id}` : '/cars', b); tab = d.status; await done(c ? 'Changes saved' : `${d.make} ${d.model} added`);
    });
  }
  return view;
};
