{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const root = $('#app'), sheet = $('#sheet');
let me = null, view = 'today', cur = 'EUR', rates = [], carTab = 'parked', carQ = '';

const api = window.DEMO?.api || (async (method, path, body) => {
  let r;
  try { r = await fetch('/api' + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), 'X-Location': localStorage.getItem('loc') || '' }, body: body && JSON.stringify(body) }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/login' && me) { me = null; sheet.close(); login('You were logged out. Please log in again.'); }
  if (!r.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
});
const can = p => me.perms.includes(p);
const money = c => new Intl.NumberFormat(I18n.locale(), { style: 'currency', currency: cur, minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const when = d => { const x = new Date(d), today = new Date().toDateString() === x.toDateString();
  const t = x.toLocaleTimeString(I18n.locale(), { hour: '2-digit', minute: '2-digit' });
  return today ? `today ${t}` : `${I18n.date(x, { weekday: 'short', day: 'numeric', month: 'short' })}, ${t}`; };
const local = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
let tt; const toast = m => { $('#toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 3500); };

// Runs a form or button once at a time and shows any problem next to it.
async function run(el, fn) {
  const err = el.querySelector('.err'), btns = el.querySelectorAll('button');
  err.textContent = ''; btns.forEach(b => b.disabled = true);
  try { await fn(); } catch (e) { err.textContent = e.message; } finally { btns.forEach(b => b.disabled = false); }
}
const onSubmit = (form, fn) => form.addEventListener('submit', e => { e.preventDefault(); run(form, () => fn(Object.fromEntries(new FormData(form)))); });

// ---------- login ----------
function login(msg = '') {
  if (window.DEMO) return window.DEMO.login(root, start);
  root.innerHTML = `<div class="login"><div class="wrap"><div class="head"><div class="p">P</div><h1>Park &amp; Go<br>staff app</h1></div>
    ${I18n.picker()}
    <form id="login"><label>Phone number<input id="phone" name="phone" type="tel" autocomplete="username" placeholder="+355 69 123 4567" required></label>
    <label>Password<input id="password" name="password" type="password" autocomplete="current-password" required></label>
    <p class="err" role="alert">${esc(msg)}</p><button class="dark">Log in</button></form></div></div>`;
  I18n.bind(() => login());
  onSubmit($('#login'), async d => { await api('POST', '/login', d); await start(); });
}
function firstPassword() {
  root.innerHTML = `<div class="login"><div class="wrap"><div class="head"><div class="p">P</div><h1>Choose your own password</h1></div>
    ${I18n.picker()}
    <form id="pw"><label>Password you were given<input id="current" name="current" type="password" autocomplete="current-password" required></label>
    <label>New password (8 characters or more)<input id="next" name="next" type="password" autocomplete="new-password" minlength="8" required></label>
    <p class="err" role="alert"></p><button class="dark">Save password</button></form></div></div>`;
  I18n.bind(firstPassword);
  onSubmit($('#pw'), async d => { await api('POST', '/password', d); await start(); });
}
async function start() {
  try { me = await api('GET', '/me'); } catch { me = null; return login(); }
  if (me.must_change) return firstPassword();
  await show(tabs()[0][0]);
}

// ---------- frame ----------
const BIZ = [['today', 'Parking', 'parking'], ['showroom', 'Car showroom', 'showroom'], ['offices', 'Rental offices', 'offices'], ['wash', 'Car wash', 'wash'], ['energy', 'Solar and EV charging', 'energy'], ['shop', 'Tobacco shop', 'shop'], ['maintenance', 'Maintenance', 'maintenance'], ['transport', 'Staff transport', 'transport']];
const mine = () => BIZ.filter(b => can(b[2] + '.view') && (!me.kinds || me.kinds.includes(b[2]))), many = () => mine().length > 1;
// People with one business go straight to it. People with several get a home page.
const tabs = () => [
  ...(many() ? [['home', 'Home']] : mine().map(([k]) => [k, { today: 'Today', showroom: 'Showroom', offices: 'Offices', wash: 'Car wash', energy: 'Chargers', shop: 'Shop', maintenance: 'Jobs', transport: 'Rides' }[k]])),
  can('parking.view') && !many() && ['cars', 'Cars'],
  can('money.view') && ['money', 'Money'], can('staff.manage') && ['staff', 'Staff'], ['more', 'More'],
].filter(Boolean);
const views = { home, today, cars, money: moneyView, staff, more };
let turn = 0;
function frame(sign, body) {
  root.innerHTML = `<header class="sign"><div class="wrap"><div class="bar">${many() && !tabs().some(t => t[0] === view) ? '<button class="back" id="back">Back to home</button>' : `<span>${esc(me.name)}, ${esc(me.role)}</span>`}<button id="out">${window.DEMO ? 'Change role' : 'Log out'}</button></div>${sign}</div></header>
    <main class="wrap">${body}</main>
    <nav aria-label="Main"><div class="wrap">${tabs().map(([k, n]) => `<button data-view="${k}" ${k === view || (k === 'home' && !tabs().some(t => t[0] === view)) ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</div></nav>`;
  $('#out').onclick = async () => { await api('POST', '/logout').catch(() => {}); me = null; login(); };
  if ($('#back')) $('#back').onclick = () => show('home');
  root.querySelectorAll('[data-view]').forEach(b => b.onclick = () => show(b.dataset.view));
}
async function show(v) {
  view = v; const t = ++turn;
  try { const draw = await views[v](); if (t === turn && me) { draw(); scrollTo(0, 0); } }
  catch (e) { if (me && t === turn) { frame('<h1>Could not load</h1>', `<p class="empty">${esc(e.message)}</p><button id="again">Try again</button>`); $('#again').onclick = () => show(v); } }
}

// ---------- home, for people with several businesses ----------
async function home() {
  const n = (c, one, more) => `${c} ${c === 1 ? one : more}`;
  const facts = {
    today: async () => { const p = await api('GET', '/parking'); cur = p.currency; const l = p.parked.filter(x => x.overdue).length; return [n(p.capacity - p.parked.length, 'space free', 'spaces free'), `${p.leaving.length} leaving today, ${l} late`]; },
    showroom: async () => { const d = await api('GET', '/showroom'), c = s => d.cars.filter(x => x.status === s).length; return [n(c('for_sale'), 'car for sale', 'cars for sale'), `${c('reserved')} reserved${d.month ? `, ${d.month.sold} sold this month` : ''}`]; },
    offices: async () => { const d = await api('GET', '/offices'), l = d.open.filter(i => i.late).reduce((a, i) => a + i.total_cents - i.paid_cents, 0); cur = d.currency; return [l ? `${money(l)} late` : 'No late payments', `${new Set(d.leases.map(x => x.office)).size} of ${d.count} offices rented`, l]; },
    wash: async () => { const d = await api('GET', '/wash'), c = s => d.washes.filter(x => x.status === s).length; return [n(c('waiting'), 'car waiting', 'cars waiting'), `${c('washing')} being washed, ${c('done')} finished`]; },
    energy: async () => { const d = await api('GET', '/energy'), on = d.chargers.filter(c => c.session).length, bad = d.chargers.filter(c => c.fault).length; return [n(d.chargers.filter(c => !c.session && !c.fault).length, 'charger free', 'chargers free'), `${on} charging, ${bad} broken`]; },
    shop: async () => { const d = await api('GET', '/shop'), l = d.sales.filter(s => !s.cancelled); cur = d.currency; return [`${money(l.reduce((a, s) => a + s.total_cents, 0))} sold today`, `${n(l.length, 'sale', 'sales')}, ${n(d.products.filter(p => p.stock <= p.low_at).length, 'product', 'products')} low in stock`]; },
    maintenance: async () => { const d = await api('GET', '/maintenance'), u = d.jobs.filter(j => j.urgent).length; return [n(d.jobs.length, 'open job', 'open jobs'), `${u} urgent, ${d.jobs.filter(j => j.status === 'doing').length} being fixed`, u]; },
    transport: async () => { const d = await api('GET', '/transport'), l = d.rides.filter(r => r.status !== 'cancelled'), u = l.filter(r => !r.driver).length; return [n(l.length, 'ride today', 'rides today'), `${l.reduce((a, r) => a + r.people.length, 0)} passengers, ${u} without a driver`, u]; },
  };
  const list = await Promise.all(mine().map(async ([k, name]) => [k, name, ...await facts[k]()]));
  const m = can('money.view') ? await api('GET', '/money') : null, t = m && m.week.at(-1);
  return () => {
    frame(`<div class="head"><div class="p">P</div><h1>${t ? `${money(t.cash + t.card + t.bank)} received today` : 'All businesses'}</h1></div>${me.locations?.length > 1 ? `<label class="place">Location<select id="place">${me.locations.map(l => `<option value="${Number(l.id)}" ${l.id === me.location.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>` : ''}`,
      `<div class="biz">${list.map(([k, name, big, small, bad]) => `<button data-biz="${k}"><b>${name}</b><strong class="${bad ? 'late' : ''}">${big}</strong><small>${small}</small></button>`).join('')}</div>`);
    root.querySelectorAll('[data-biz]').forEach(b => b.onclick = () => show(b.dataset.biz));
    if ($('#place')) $('#place').onchange = e => goTo(e.target.value);
  };
}

// ---------- parking ----------
let shown = {};
const stayRow = (s, right) => { shown[s.id] = s; return `<button class="row" data-stay="${Number(s.id)}"><span class="plate" style="flex:none">${esc(s.plate)}</span>
  <span><b>${esc(s.customer_name || 'No name')}</b><small>${s.space ? `Space ${esc(s.space)}` : esc(s.customer_phone)}</small></span><em>${right}</em></button>`; };
const late = s => s.status === 'parked' && new Date(s.planned_to) < new Date();
const leaves = s => `<span class="${late(s) ? 'late' : ''}">${late(s) ? 'Late, due' : 'Leaves'}<br>${esc(when(s.planned_to))}</span>`;
const arrives = s => `Arrives<br>${esc(when(s.planned_from))}`;
const bindStays = () => root.querySelectorAll('[data-stay]').forEach(b => b.onclick = () => openStay(shown[b.dataset.stay]));

async function today() {
  const p = await api('GET', '/parking'); cur = p.currency; rates = p.rates;
  const bySpace = new Map(p.parked.map(x => [x.space, x])), lateN = p.parked.filter(x => x.overdue).length, free = p.capacity - p.parked.length;
  return () => {
    frame(`<div class="head"><div class="p">P</div><h1>${free} ${free === 1 ? 'space' : 'spaces'} free</h1></div>
      <div class="bays" role="img" aria-label="${p.parked.length} of ${p.capacity} spaces taken">${Array.from({ length: p.capacity }, (_, i) => { const x = bySpace.get(i + 1); return `<i class="${x ? x.overdue ? 'on late' : 'on' : ''}"></i>`; }).join('')}</div>
      <div class="key"><span>${p.parked.length} parked</span><span>${lateN} late, in red</span>${p.income_today === undefined ? '' : `<span>${money(p.income_today)} taken today</span>`}</div>`,
      `${can('parking.gate') ? '<div class="acts pair" style="margin:0 0 28px"><button class="go" id="gate">Check-in</button><button id="book">New booking</button></div>' : ''}
      ${many() ? '<button id="all" style="width:100%;margin-bottom:28px">Find a car</button>' : ''}
      <section><h2>Leaving today (${p.leaving.length})</h2>${p.leaving.map(s => stayRow(s, leaves(s))).join('') || '<p class="empty">No more cars leave today.</p>'}</section>
      <section><h2>Arriving today (${p.arriving.length})</h2>${p.arriving.map(s => stayRow(s, arrives(s))).join('') || '<p class="empty">No more bookings arrive today.</p>'}</section>`);
    bindStays();
    if ($('#all')) $('#all').onclick = () => show('cars');
    if ($('#gate')) { $('#gate').onclick = () => addCar(true); $('#book').onclick = () => addCar(false); }
  };
}
async function cars() {
  const p = await api('GET', '/parking'); cur = p.currency; rates = p.rates;
  return () => {
    frame('<h1>Cars</h1>', `<input id="q" type="search" aria-label="Search plate or name" placeholder="Search plate or name" value="${esc(carQ)}">
      <div class="seg">${[['parked', 'Parked'], ['booked', 'Booked'], ['left', 'Left'], ['cancelled', 'Cancelled']].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === carTab}">${n}</button>`).join('')}</div><div id="list"></div>`);
    let n = 0;
    const load = async () => {
      const mine = ++n;
      try {
        const list = await api('GET', `/stays?status=${carTab}&q=${encodeURIComponent(carQ)}`);
        if (mine !== n || !$('#list')) return;
        const right = { parked: leaves, booked: arrives, left: s => `${s.payments?.some(x => x.cents < 0) ? 'Refunded' : 'Left'}<br>${esc(when(s.left_at))}`, cancelled: () => 'Cancelled' }[carTab];
        $('#list').innerHTML = list.map(s => stayRow(s, right(s))).join('') || `<p class="empty">No ${carTab} cars${carQ ? ' match your search' : ''}.</p>`;
        bindStays();
      } catch (e) { if (mine === n && $('#list')) $('#list').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
    };
    let w; $('#q').oninput = e => { carQ = e.target.value; clearTimeout(w); w = setTimeout(load, 250); };
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { carTab = b.dataset.tab; root.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b)); load(); });
    load();
  };
}
function openSheet(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.querySelector('.close')?.addEventListener('click', () => sheet.close()); }
const done = async msg => { sheet.close(); toast(msg); await show(view); };

function addCar(now) {
  const from = new Date(); from.setMinutes(0, 0, 0); if (!now) from.setDate(from.getDate() + 1);
  const to = new Date(from); to.setDate(to.getDate() + 3);
  openSheet(`<form id="add"><h2 id="sheet-title">${now ? 'Check-in' : 'New booking'}</h2>
    <label>Plate number<input id="plate" name="plate" autocapitalize="characters" autocomplete="off" required></label>
    <div class="two"><label>Name<input id="cname" name="name" autocomplete="off"></label><label>Phone<input id="cphone" name="phone" type="tel" autocomplete="off"></label></div>
    <div class="two">${now ? '' : `<label>Arrives<input id="from" name="from" type="datetime-local" value="${local(from)}" required></label>`}
    <label>Leaves<input id="to" name="to" type="datetime-local" value="${local(to)}" required></label></div>
    <p id="quote"></p><p class="err" role="alert"></p>
    <div class="acts pair" style="margin:0"><button class="go">${now ? 'Park this car' : 'Save booking'}</button><button type="button" class="close">Close</button></div></form>`);
  const f = $('#add'), quote = () => {
    const a = now ? new Date() : new Date(f.from.value), b = new Date(f.to.value);
    if (!(b > a)) return $('#quote').textContent = '';
    const q = Rules.price(rates, a, b); $('#quote').textContent = `About ${money(q.cents)} for ${q.days} ${q.days === 1 ? 'day' : 'days'}, paid when leaving`;
  };
  f.addEventListener('input', quote); quote();
  onSubmit(f, async d => {
    const s = await api('POST', '/stays', { plate: d.plate, name: d.name, phone: d.phone, arrive_now: now, from: now ? undefined : new Date(d.from).toISOString(), to: new Date(d.to).toISOString() });
    await done(now ? `${s.plate} goes to space ${s.space}` : `${s.plate} is booked`);
  });
}
const HOW = { cash: 'Cash', card: 'Card' };
function openStay(s) {
  const paid = s.payments?.find(x => x.cents >= 0), backs = s.payments?.filter(x => x.cents < 0) || [], back = -backs.reduce((n, x) => n + x.cents, 0);
  const q = s.status === 'parked' && Rules.price(rates, s.arrived_at, new Date());
  const facts = [['Name', s.customer_name], ['Phone', s.customer_phone], ['Space', s.status === 'parked' && s.space], ['Arrived', s.arrived_at && when(s.arrived_at)],
    [s.status === 'booked' && 'Arrives', when(s.planned_from)], [s.status !== 'left' && 'Leaves', when(s.planned_to)], ['Left', s.left_at && when(s.left_at)], ['Paid', paid && `${money(paid.cents)}, ${HOW[paid.method]}`]].filter(x => x[0] && x[1]);
  openSheet(`<h2 id="sheet-title"><span class="plate">${esc(s.plate)}</span></h2><dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    ${q ? `<p style="margin-top:18px">To pay now, ${q.days} ${q.days === 1 ? 'day' : 'days'}</p><p class="big">${money(q.cents)}</p>` : ''}<p class="err" role="alert"></p>
    ${q && can('parking.pay') ? '<div class="acts pair"><button class="go" data-pay="cash">Check-out, paid cash</button><button class="go" data-pay="card">Check-out, paid card</button></div>' : ''}
    ${q && !can('parking.pay') ? '<p class="dim">Send the driver to the cashier to pay.</p>' : ''}
    ${backs.map(x => `<div class="row"><span><b>${esc(x.note)}</b><small>${esc(when(x.at))}, ${esc(x.by)}</small></span><em>${money(-x.cents)}<small>Given back</small></em></div>`).join('')}
    <div class="acts">${paid && paid.cents > back && can('parking.refund') ? '<button id="refund">Give money back</button>' : ''}${s.status === 'booked' && can('parking.gate') ? '<button class="go" id="arrive">Check-in now</button><button class="no" id="cancel">Cancel this booking</button>' : ''}<button class="close">Close</button></div>`);
  sheet.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => run(sheet, async () => {
    try { await api('POST', `/stays/${s.id}/leave`, { method: b.dataset.pay, expected: q.cents }); }
    catch (e) {
      if (/price has changed/.test(e.message)) { rates = (await api('GET', '/parking')).rates; openStay(s); sheet.querySelector('.err').textContent = e.message; return; }
      throw e;
    }
    await done(`${s.plate} paid ${money(q.cents)} by ${b.dataset.pay}`);
  }));
  if ($('#refund')) $('#refund').onclick = () => refundStay(s, paid, back);
  if ($('#arrive')) {
    $('#arrive').onclick = () => run(sheet, async () => { const r = await api('POST', `/stays/${s.id}/arrive`); await done(`${r.plate} goes to space ${r.space}`); });
    $('#cancel').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to cancel it'; return; }
      run(sheet, async () => { await api('POST', `/stays/${s.id}/cancel`); await done(`${s.plate} booking cancelled`); }); };
  }
}

function refundStay(s, paid, back) {
  const left = paid.cents - back, max = (left / 100).toFixed(2);
  openSheet(`<form id="rform"><h2 id="sheet-title">Give money back, <span class="plate">${esc(s.plate)}</span></h2>
    <p>${paid.method === 'cash' ? 'The customer paid cash. Give cash back from the till.' : 'The customer paid by card. Also make the refund on the card terminal.'}</p>
    <label>Amount to give back<input id="ramount" name="amount" type="number" inputmode="decimal" min="0.01" max="${max}" step="0.01" value="${max}" required></label>
    <label>Reason<input id="rnote" name="note" maxlength="200" autocomplete="off" required></label><p class="err" role="alert"></p>
    <div class="acts pair" style="margin:0"><button class="go">Save refund</button><button type="button" class="close">Close</button></div></form>`);
  onSubmit($('#rform'), async f => { const cents = Math.round(Number(f.amount) * 100);
    await api('POST', `/stays/${s.id}/refund`, { cents, refunded: back, note: f.note }); await done(`${money(cents)} given back for ${s.plate}`); });
}

// ---------- money ----------
async function moneyView() {
  const m = await api('GET', '/money'); cur = m.currency;
  const kinds = [['cash', 'Cash'], ['card', 'Card'], ['bank', 'Bank transfer']], sum = d => d.cash + d.card + d.bank;
  const max = Math.max(1, ...m.week.map(d => kinds.reduce((a, [k]) => a + Math.max(0, d[k]), 0))), total = m.week.reduce((a, d) => a + sum(d), 0);
  const label = d => I18n.date(new Date(d + 'T12:00'), { weekday: 'short', day: 'numeric', month: 'short' });
  const split = x => `Cash ${money(x.cash)}, card ${money(x.card)}, bank ${money(x.bank)}`;
  return () => frame(`<h1>${money(total)} in 7 days</h1><p style="margin-top:8px;font-weight:600">Payments received, less refunds</p>`, `${m.units.length > 1 ? `<section><h2>Each business, 7 days</h2>${m.units.map(u => `<div class="row"><span><b>${esc(u.name)}</b><small>${split(u)}</small></span><em>${money(sum(u))}</em></div>`).join('')}</section>` : ''}
    <section><h2>Each day</h2>${m.week.map(d => `<div class="day"><span>${esc(label(d.day))}</span><div>${kinds.map(([k]) => `<i style="width:${Math.max(0, d[k]) / max * 100}%"></i>`).join('')}</div><b>${money(sum(d))}</b></div>`).join('')}
    <div class="key">${kinds.map(([k, n]) => `<span class="swatch ${k}">${n}</span>`).join('')}</div></section>
    <section><h2>Taken today, by person</h2>${m.people.map(x => `<div class="row"><span><b>${esc(x.name)}</b><small>Card ${money(x.card)}, bank ${money(x.bank)}</small></span><em>${x.cash < 0 ? `${money(-x.cash)} cash given back` : `${money(x.cash)} cash to hand in`}</em></div>`).join('') || '<p class="empty">No payments yet today.</p>'}</section>`);
}

// ---------- staff ----------
async function staff() {
  const [list, roles] = await Promise.all([api('GET', '/staff'), api('GET', '/roles')]);
  const n = list.filter(s => s.active).length;
  const groups = Map.groupBy ? Map.groupBy(list, s => s.unit || 'Management') : list.reduce((m, s) => m.set(s.unit || 'Management', [...(m.get(s.unit || 'Management') || []), s]), new Map());
  return () => {
    frame(`<h1>${n} ${n === 1 ? 'person' : 'people'}</h1><p style="margin-top:8px;font-weight:600">Staff below you</p>`, `${roles.length ? '<button class="go" id="new" style="margin-bottom:24px">Add a person</button>' : ''}
      ${[...groups].map(([g, l]) => `<section><h2>${esc(g)}</h2>${l.map(s => `<button class="row" data-staff="${Number(s.id)}"><span><b>${esc(s.name)}</b><small>${esc(s.role)}</small></span><em class="dim">${s.active ? esc(s.phone) : 'Switched off'}</em></button>`).join('')}</section>`).join('') || '<p class="empty">Add your first person. They log in with their phone number.</p>'}`);
    if ($('#new')) $('#new').onclick = () => {
      const kinds = [...new Set(roles.map(r => r.unit_kind || ''))], names = { '': 'Management', parking: 'Parking', offices: 'Rental offices', energy: 'Solar and EV charging', wash: 'Car wash', shop: 'Tobacco shop', showroom: 'Car showroom', maintenance: 'Maintenance', transport: 'Staff transport' };
      openSheet(`<form id="person"><h2 id="sheet-title">Add a person</h2><label>Name<input id="sname" name="name" autocomplete="off" required></label>
        <label>Phone, with country code<input id="sphone" name="phone" type="tel" autocomplete="off" placeholder="+355 69 123 4567" required></label>
        <label>Role<select id="srole" name="role">${kinds.map(k => `<optgroup label="${esc(names[k] || k)}">${roles.filter(r => (r.unit_kind || '') === k).map(r => `<option value="${esc(r.key)}">${esc(r.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        ${window.DEMO ? '' : '<label>First password (they change it when they log in)<input id="spass" name="password" autocomplete="off" minlength="8" required></label>'}
        <p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">Add person</button><button type="button" class="close">Close</button></div></form>`);
      onSubmit($('#person'), async d => { await api('POST', '/staff', d); await done(`${d.name} can now log in`); });
    };
    root.querySelectorAll('[data-staff]').forEach(b => b.onclick = () => {
      const s = list.find(x => x.id === Number(b.dataset.staff));
      openSheet(`<form id="edit"><h2 id="sheet-title">${esc(s.name)}</h2><p>${esc(s.role)}, ${esc(s.phone)}</p>
        ${window.DEMO ? '' : '<label>Give a new password<input id="npass" name="password" autocomplete="off" minlength="8" required></label><button class="go">Save new password</button>'}
        <p class="err" role="alert"></p><button type="button" id="flip" class="${s.active ? 'no' : ''}">${s.active ? 'Switch off access' : 'Switch access back on'}</button><button type="button" class="close">Close</button></form>`);
      onSubmit($('#edit'), async d => { await api('PATCH', '/staff/' + s.id, { password: d.password }); await done(`New password saved for ${s.name}`); });
      $('#flip').onclick = () => run($('#edit'), async () => { await api('PATCH', '/staff/' + s.id, { active: !s.active }); await done(s.active ? `${s.name} can no longer log in` : `${s.name} can log in again`); });
    });
  };
}

// ---------- locations ----------
async function goTo(loc) { localStorage.setItem('loc', loc); me = await api('GET', '/me'); await show('home'); }
function placeForm(l) {
  const have = l ? me.kinds : [];
  openSheet(`<form id="lf"><h2 id="sheet-title">${l ? 'Add businesses here' : 'Add a location'}</h2><label>Name of the location<input id="lname" name="name" maxlength="60" autocomplete="off" value="${esc(l?.name)}" required></label>
    <h3>Businesses at this location</h3>${BIZ.map(([, name, kind]) => `<label class="tick"><input type="checkbox" data-kind="${kind}" ${have.includes(kind) ? 'checked' : ''} ${have.includes(kind) ? 'disabled' : ''}>${name}</label>`).join('')}
    <p style="margin-top:14px">${l ? 'A business cannot be removed once it is added.' : 'Each business starts with standard prices. Set the real spaces, offices, chargers and prices in each business.'}</p>
    <p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">${l ? 'Save location' : 'Add location'}</button><button type="button" class="close">Close</button></div></form>`);
  onSubmit($('#lf'), async f => {
    const kinds = [...sheet.querySelectorAll('[data-kind]:checked')].map(c => c.dataset.kind);
    if (!kinds.length) throw new Error('Choose at least one business.');
    const r = await api(l ? 'PUT' : 'POST', l ? '/locations/' + l.id : '/locations', { name: f.name, kinds });
    sheet.close(); toast(l ? 'Location saved' : 'Location added'); await goTo(l ? l.id : r.id);
  });
}

// ---------- more ----------
async function more() {
  const units = await api('GET', '/units'), p = can('parking.setup') ? await api('GET', '/parking') : null, reported = await api('GET', '/jobs/mine').catch(() => null), rides = await api('GET', '/transport/mine').catch(() => null); if (p) cur = p.currency;
  return () => {
    const tier = r => `<div class="tier"><label>From day<input class="d" type="number" inputmode="numeric" min="1" max="366" value="${r ? Number(r.min_days) : ''}" required></label><label>${esc(cur)} per day<input class="c" type="number" inputmode="decimal" min="0" step="0.01" value="${r ? r.day_cents / 100 : ''}" required></label><button type="button" aria-label="Remove this price">×</button></div>`;
    frame(`<h1>${esc(me.location?.name || units[0]?.location || 'Park & Go')}</h1>`, `${reported ? views.maintenance.mine(reported) : ''}${rides ? views.transport.mine(rides) : ''}<section><h2>Language</h2>${I18n.picker()}</section>${me.locations ? `<section><h2>Locations</h2>${me.locations.map(l => `<button class="row" data-loc="${Number(l.id)}"><span><b>${esc(l.name)}</b></span><em>${l.id === me.location.id ? 'You are here' : ''}</em></button>`).join('')}${can('locations.manage') ? '<div class="acts pair"><button id="addloc">Add a location</button><button id="editloc">Add businesses here</button></div>' : ''}</section>` : ''}<section><h2>Businesses</h2>${units.map(u => `<div class="row"><span><b>${esc(u.name)}</b><small>${Number(u.staff)} staff</small></span><em class="${u.live ? '' : 'dim'}">${u.live ? 'Working now' : 'Screens come next'}</em></div>`).join('')}</section>
      ${p ? `<section><h2>Parking spaces and prices</h2><form id="setup"><label>Number of spaces<input id="cap" type="number" inputmode="numeric" min="1" max="5000" value="${Number(p.capacity)}" required></label>
        <div><div id="tiers">${p.rates.map(tier).join('')}</div><button type="button" id="plus">Add a price</button></div><p class="err" role="alert"></p><button class="go">Save spaces and prices</button></form></section>` : ''}
      ${window.DEMO ? '' : `<section><h2>Your password</h2><form id="pw"><label>Current password<input id="current" name="current" type="password" autocomplete="current-password" required></label><label>New password (8 characters or more)<input id="next" name="next" type="password" autocomplete="new-password" minlength="8" required></label><p class="err" role="alert"></p><button>Change password</button></form></section>`}`);
    I18n.bind(() => show('more'));
    if ($('#report')) $('#report').onclick = views.maintenance.report;
    views.transport.bindMine();
    root.querySelectorAll('[data-loc]').forEach(b => b.onclick = () => goTo(b.dataset.loc));
    if ($('#addloc')) { $('#addloc').onclick = () => placeForm(); $('#editloc').onclick = () => placeForm(me.location); }
    if (p) {
      $('#plus').onclick = () => $('#tiers').insertAdjacentHTML('beforeend', tier());
      $('#tiers').onclick = e => { if (e.target.closest('button')) e.target.closest('.tier').remove(); };
      onSubmit($('#setup'), async () => {
        await api('PUT', '/parking', { capacity: Number($('#cap').value), rates: [...document.querySelectorAll('.tier')].map(t => ({ min_days: Number(t.querySelector('.d').value), day_cents: Math.round(Number(t.querySelector('.c').value) * 100) })) });
        toast('Spaces and prices saved');
      });
    }
    if ($('#pw')) onSubmit($('#pw'), async d => { await api('POST', '/password', d); $('#pw').reset(); toast('Password changed'); });
  };
}
const shared = { toast, api, can, money, when, local, esc, frame, openSheet, onSubmit, run, done, show, sheet, root, setCur: c => cur = c };
Object.assign(views, { showroom: Showroom(shared), offices: Offices(shared), wash: Wash(shared), energy: Energy(shared), shop: Shop(shared), maintenance: Maintenance(shared), transport: Transport(shared) });
// Keep the board fresh while it is open, without interrupting a form.
setInterval(() => { if (me && ['home', 'today'].includes(view) && !sheet.open && !document.hidden) { const y = scrollY; show(view).then(() => scrollTo(0, y)); } }, 60000);
start();
}
