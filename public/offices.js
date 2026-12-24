// Rental offices and invoices. app.js passes in the shared helpers.
window.Offices = ({ api, can, money, when, local, esc, frame, openSheet, onSubmit, run, done, show, sheet, root, setCur }) => {
  const $ = s => document.querySelector(s);
  const HOW = '<option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="card">Card</option>';
  const NAMES = { cash: 'Cash', card: 'Card', bank: 'Bank transfer' };
  let d, tab = 'open';
  const date = s => new Date(s + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const monthOf = s => new Date(s + 'T12:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const cents = v => Math.round(Number(v) * 100), left = i => i.total_cents - i.paid_cents, sum = l => l.reduce((a, i) => a + left(i), 0);
  const today = () => local(new Date()).slice(0, 10);
  const now = office => { const l = d.leases.filter(x => x.office === office); return l.find(x => x.first_month <= today()) || l[0]; };
  const buttons = go => `<p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">${go}</button><button type="button" class="close">Close</button></div>`;
  const moneyIn = (id, label, value = '') => `<label>${label}<input id="${id}" name="${id}" type="number" inputmode="decimal" min="0.01" step="0.01" value="${value}" required></label>`;
  const invRow = i => `<button class="row" data-inv="${Number(i.id)}"><span><b>${esc(i.bill_to)}</b><small>${i.kind === 'rent' ? 'Rent' : 'Car washes'}, ${esc(monthOf(i.period))}</small></span><em class="${i.late ? 'late' : ''}">${money(left(i) || i.total_cents)}<small>${i.cancelled ? 'Cancelled' : !left(i) ? 'Paid' : `${i.late ? 'Late, due' : 'Due'} ${esc(date(i.due_on))}`}</small></em></button>`;

  async function view() {
    d = await api('GET', '/offices'); setCur(d.currency);
    return () => {
      const late = d.open.filter(i => i.late), used = new Set(d.leases.map(l => l.office)).size;
      frame(`<h1>${late.length ? `${money(sum(late))} is late` : 'No late payments'}</h1>
        <div class="doors">${Array.from({ length: d.count }, (_, i) => { const l = now(i + 1), bad = l && late.some(x => x.tenant_id === l.tenant_id);
          return `<button data-office="${i + 1}" class="${l ? bad ? 'bad' : 'let' : ''}"><b>${i + 1}</b><small>${l ? esc(l.tenant) : 'Free'}</small></button>`; }).join('')}</div>
        <div class="key"><span>${used} of ${d.count} rented</span><span>${money(sum(d.open))} still to be paid</span></div>`,
        `<section><h2>Invoices</h2><div class="seg">${[['open', 'To be paid'], ['paid', 'Paid'], ['cancelled', 'Cancelled']].map(([k, n]) => `<button data-it="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div><div id="invs"></div></section>
        <section><h2>Companies</h2>${d.tenants.map(t => { const o = d.open.filter(i => i.tenant_id === t.id); return `<button class="row" data-ten="${Number(t.id)}"><span><b>${esc(t.name)}</b><small>${esc(d.leases.filter(l => l.tenant_id === t.id).map(l => 'Office ' + l.office).join(', ') || 'No contract now')}</small></span><em>${o.length ? `Owes ${money(sum(o))}` : 'Nothing owed'}<small>${t.washes ? `${t.washes} ${t.washes === 1 ? 'wash' : 'washes'} not invoiced` : ''}</small></em></button>`; }).join('') || '<p class="empty">Tap a free office above to add the first company.</p>'}</section>
        ${can('offices.manage') ? `<section><h2>Invoice settings</h2><form id="oset"><label>Your company's name, address and tax number, shown on invoices<textarea id="ofrom" name="from" rows="3">${esc(d.invoice_from)}</textarea></label>
          <div class="two"><label>VAT on rent, %<input id="ovat" name="vat" type="number" inputmode="numeric" min="0" max="50" value="${Number(d.vat)}" required></label><label>VAT on company washes, %<input id="owvat" name="wash" type="number" inputmode="numeric" min="0" max="50" value="${Number(d.wash_vat)}" required></label></div>
          <label>Number of offices<input id="ocount" name="count" type="number" inputmode="numeric" min="1" max="500" value="${Number(d.count)}" required></label><p class="err" role="alert"></p><button class="go">Save settings</button></form></section>` : ''}`);
      const list = async () => {
        const mine = tab; let l = d.open;
        if (tab !== 'open') { try { l = await api('GET', '/invoices?status=' + tab); } catch (e) { if ($('#invs')) $('#invs').innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; } }
        if (mine !== tab || !$('#invs')) return;
        $('#invs').innerHTML = l.map(invRow).join('') || `<p class="empty">${{ open: 'Everything is paid.', paid: 'No paid invoices yet.', cancelled: 'No cancelled invoices.' }[tab]}</p>`;
        $('#invs').querySelectorAll('[data-inv]').forEach(b => b.onclick = () => invoice(b.dataset.inv));
      };
      list();
      root.querySelectorAll('[data-it]').forEach(b => b.onclick = () => { tab = b.dataset.it; root.querySelectorAll('[data-it]').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
      root.querySelectorAll('[data-office]').forEach(b => b.onclick = () => office(Number(b.dataset.office)));
      root.querySelectorAll('[data-ten]').forEach(b => b.onclick = () => company(d.tenants.find(t => t.id === Number(b.dataset.ten))));
      if ($('#oset')) onSubmit($('#oset'), async f => { await api('PUT', '/offices/settings', { invoice_from: f.from, vat: Number(f.vat), wash_vat: Number(f.wash), count: Number(f.count) }); await done('Settings saved. They apply to new invoices.'); });
    };
  }
  function office(n) {
    const l = now(n);
    if (!l) return can('offices.manage') ? contract(n) : openSheet(`<h2 id="sheet-title">Office ${n}</h2><p>Free</p><div class="acts"><button class="close">Close</button></div>`);
    const next = d.leases.filter(x => x.office === n && x !== l);
    openSheet(`<h2 id="sheet-title">Office ${n}</h2><p>${esc(l.tenant)}</p><dl><dt>Rent each month</dt><dd>${money(l.rent_cents)}</dd><dt>Paid on</dt><dd>Day ${Number(d.due_day)}</dd><dt>First month charged</dt><dd>${esc(monthOf(l.first_month))}</dd><dt>Contract ends</dt><dd class="${l.days_left !== null && l.days_left < 60 ? 'late' : ''}">${l.ends_on ? esc(date(l.ends_on)) : 'No end date'}</dd>${next.map(x => `<dt>Next</dt><dd>${esc(x.tenant)}, ${esc(monthOf(x.first_month))}</dd>`).join('')}</dl>
      ${can('offices.manage') ? `<form id="lease" style="margin-top:20px"><div class="two">${moneyIn('rent', 'New rent, from the next invoice', l.rent_cents / 100)}<label>Contract ends (empty means no end)<input id="ends" name="ends" type="date" value="${esc(l.ends_on || '')}"></label></div><p class="err" role="alert"></p><button class="go">Save contract</button></form>${l.ends_on ? '<div class="acts"><button id="nextc">Add the next company</button></div>' : ''}` : ''}
      <div class="acts"><button class="close">Close</button></div>`);
    if ($('#lease')) onSubmit($('#lease'), async f => { await api('PUT', '/leases/' + l.id, { rent_cents: cents(f.rent), ends_on: f.ends || null }); await done(`Office ${n} saved`); });
    if ($('#nextc')) $('#nextc').onclick = () => contract(n);
  }
  function contract(n) {
    openSheet(`<form id="con"><h2 id="sheet-title">Rent out office ${n}</h2>
      ${d.tenants.length ? `<label>Company<select id="tenant" name="tenant"><option value="">New company</option>${d.tenants.map(t => `<option value="${Number(t.id)}">${esc(t.name)}</option>`).join('')}</select></label>` : ''}
      <div id="newten" style="display:grid;gap:16px"><label>Company name<input id="tname" name="name" autocomplete="off"></label><div class="two"><label>Contact person<input id="tcontact" name="contact" autocomplete="off"></label><label>Phone<input id="tphone" name="phone" type="tel" autocomplete="off"></label></div></div>
      ${moneyIn('rent', 'Rent each month')}<div class="two"><label>First month to charge<input id="first" name="first" type="month" value="${today().slice(0, 7)}" required></label><label>Contract ends (optional)<input id="ends" name="ends" type="date"></label></div>
      <p class="dim">Rent invoices are made on the 1st and are due on day ${Number(d.due_day)}.</p>${buttons('Save contract')}</form>`);
    if ($('#tenant')) $('#tenant').onchange = e => $('#newten').style.display = e.target.value ? 'none' : 'grid';
    onSubmit($('#con'), async f => { await api('POST', '/leases', { office: n, tenant: f.tenant ? Number(f.tenant) : undefined, name: f.name, contact: f.contact, phone: f.phone, rent_cents: cents(f.rent), first_month: f.first, ends_on: f.ends || null }); await done(`Office ${n} is rented`); });
  }
  function company(t) {
    const o = d.open.filter(i => i.tenant_id === t.id);
    openSheet(`<h2 id="sheet-title">${esc(t.name)}</h2><dl>${[['Contact', t.contact], ['Phone', t.phone]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}<dt>Owes</dt><dd>${money(sum(o))}</dd><dt>Washes not invoiced</dt><dd>${Number(t.washes)}, ${money(t.wash_cents)}</dd></dl>
      <p class="err" role="alert"></p>${t.washes && can('offices.pay') ? '<div class="acts"><button class="go" id="invw">Invoice these washes now</button></div><p class="dim" style="margin-top:8px">Otherwise this happens by itself when the month is over.</p>' : ''}
      ${o.map(invRow).join('')}${can('offices.manage') ? `<h3>Company details</h3><form id="ten"><label>Company name<input id="tname" name="name" value="${esc(t.name)}" required></label><div class="two"><label>Contact person<input id="tcontact" name="contact" value="${esc(t.contact)}"></label><label>Phone<input id="tphone" name="phone" type="tel" value="${esc(t.phone)}"></label></div><p class="err" role="alert"></p><button>Save details</button></form>` : ''}
      <div class="acts"><button class="close">Close</button></div>`);
    sheet.querySelectorAll('[data-inv]').forEach(b => b.onclick = () => invoice(b.dataset.inv));
    if ($('#invw')) $('#invw').onclick = () => run(sheet, async () => { await api('POST', `/tenants/${t.id}/invoice-washes`); tab = 'open'; await done(`Wash invoice made for ${t.name}`); });
    if ($('#ten')) onSubmit($('#ten'), async f => { await api('PUT', '/tenants/' + t.id, f); await done('Details saved'); });
  }
  async function invoice(id) {
    let i; try { i = await api('GET', '/invoices/' + id); } catch (e) { return openSheet(`<p class="err">${esc(e.message)}</p><div class="acts"><button class="close">Close</button></div>`); }
    const net = i.total_cents - i.net_cents;
    openSheet(`<div class="paper"><h2 id="sheet-title" tabindex="-1" autofocus style="outline:0">Invoice ${esc(i.number)}</h2>${i.cancelled ? '<p class="late"><b>Cancelled</b></p>' : ''}
      ${i.bill_from ? `<p class="from">${esc(i.bill_from)}</p>` : ''}<dl><dt>To</dt><dd>${esc(i.bill_to)}</dd><dt>Date</dt><dd>${esc(date(i.issued_on))}</dd><dt>Due</dt><dd class="${i.late ? 'late' : ''}">${esc(date(i.due_on))}</dd></dl>
      <h3>${i.kind === 'rent' ? 'Rent' : `Car washes (${i.lines.length})`}</h3><dl>${i.lines.map(l => `<dt>${esc(l.text)}</dt><dd>${money(l.amount_cents)}</dd>`).join('')}${i.vat_percent ? `<dt>Before VAT</dt><dd>${money(i.net_cents)}</dd><dt>VAT ${Number(i.vat_percent)}%</dt><dd>${money(net)}</dd>` : ''}</dl>
      <p style="margin-top:16px">Total</p><p class="big">${money(i.total_cents)}</p>
      ${i.payments.length ? `<dl>${i.payments.map(p => `<dt>${NAMES[p.method]}, ${esc(when(p.taken_at))}</dt><dd>${money(p.amount_cents)}</dd>`).join('')}<dt><b>Still to pay</b></dt><dd>${money(left(i))}</dd></dl>` : ''}</div>
      ${!i.cancelled && left(i) && can('offices.pay') ? `<form id="ipay" style="margin-top:20px"><div class="two">${moneyIn('amount', 'Amount received', left(i) / 100)}<label>Paid by<select id="how" name="method">${HOW}</select></label></div><p class="err" role="alert"></p><button class="go">Save payment</button></form>` : ''}
      <div class="acts" id="iacts"><p class="err" role="alert"></p>${window.DEMO ? '' : '<button id="print">Print or save as PDF</button>'}${!i.cancelled && !i.paid_cents && can('offices.manage') ? '<button class="no" id="icancel">Cancel this invoice</button>' : ''}<button class="close">Close</button></div>`);
    if ($('#print')) $('#print').onclick = () => print();
    if ($('#ipay')) onSubmit($('#ipay'), async f => { await api('POST', `/invoices/${i.id}/pay`, { amount_cents: cents(f.amount), paid_cents: i.paid_cents, method: f.method }); await done(`${money(cents(f.amount))} received from ${i.bill_to}`); });
    if ($('#icancel')) $('#icancel').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = i.kind === 'wash' ? 'Tap again. The washes go back to "not invoiced"' : 'Tap again. This month will not be charged'; return; }
      run($('#iacts'), async () => { await api('POST', `/invoices/${i.id}/cancel`); await done(`Invoice ${i.number} cancelled`); }); };
  }
  return view;
};
