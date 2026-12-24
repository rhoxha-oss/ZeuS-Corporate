// Preview only: sample data in the browser in place of the server. Never served by the real app.
{
const DAY = 864e5, t = Date.now(), at = d => new Date(t + d * DAY).toISOString();
const names = ['Anna Weber', 'Luca Rossi', 'Elira K.', 'John Miller', 'Marta Nowak', 'Dritan H.', 'Sofia Costa', 'Peter Jansen', 'Ina B.', 'Marco Bianchi', 'Claire Martin', 'Besa L.'];
const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77);
const plate = i => 'AB' + (100 + (i * 37) % 900) + 'CDEFGHKLMNPR'[i % 12] + 'STVXZ'[i % 5];
let n = 0;
const stay = o => ({ id: ++n, plate: plate(n), customer_name: names[n % 12], customer_phone: '+1 555 01' + String(n % 100).padStart(2, '0'), space: null, arrived_at: null, left_at: null, ...o });
const spaces = Array.from({ length: 120 }, (_, i) => i + 1).filter(() => rnd() < .66);
let db = {
  capacity: 120, rates: [{ min_days: 1, day_cents: 1000 }, { min_days: 4, day_cents: 800 }, { min_days: 8, day_cents: 600 }],
  stays: [...spaces.map((s, i) => { const a = -rnd() * 6 - .1, to = i < 2 ? -.08 * (i + 1) : i < 5 ? .015 * i : 1 + rnd() * 7;
      return stay({ status: 'parked', space: s, arrived_at: at(a), planned_from: at(a), planned_to: at(to) }); }),
    ...[-.01, .02, .04, 1.2, 1.6, 2.1, 3.3].map(d => stay({ status: 'booked', planned_from: at(d), planned_to: at(d + 4) }))],
  pays: [], staff: [],
};
const pays = [[320, 180], [410, 260], [290, 340], [380, 220], [520, 410], [460, 390], [140, 90]];
pays.forEach(([cash, card], i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); db.pays.push({ day: d.toDateString(), by: 'Arta (sample)', cash: cash * 100, card: card * 100, bank: 0, unit: 'parking' }); });
const day = d => { const x = new Date(t + d * DAY); return [x.getFullYear(), String(x.getMonth() + 1).padStart(2, '0'), String(x.getDate()).padStart(2, '0')].join('-'); };
let cid = 0;
db.cars = [['Volkswagen', 'Golf', 2019, 92000, 'Diesel', 'Hatchback', 'Blue', 14900, 14200, 11200, 38], ['Mercedes-Benz', 'C 220', 2018, 121000, 'Diesel', 'Sedan', 'Black', 21900, 20900, 17400, 64], ['Toyota', 'RAV4', 2020, 68000, 'Hybrid', 'SUV', 'White', 26500, 25500, 21800, 21],
  ['Audi', 'A4', 2017, 138000, 'Diesel', 'Sedan', 'Grey', 15900, 15000, 12100, 97], ['Ford', 'Transit', 2019, 154000, 'Diesel', 'Van', 'Silver', 16400, 15600, 12900, 45], ['Renault', 'Clio', 2021, 41000, 'Petrol', 'Hatchback', 'Red', 12300, 11800, 9700, 12],
  ['Hyundai', 'Tucson', 2020, 77000, 'Diesel', 'SUV', 'Brown', 20900, 20000, 16800, 30, 'reserved'], ['Skoda', 'Octavia', 2019, 99000, 'Diesel', 'Sedan', 'Green', 14500, 13900, 11400, 52, 'reserved'], ['Peugeot', '3008', 2018, 104000, 'Diesel', 'SUV', 'Blue', 16900, 16200, 13500, 71, 'sold'], ['Tesla', 'Model 3', 2021, 58000, 'Electric', 'Sedan', 'White', 25900, 24900, 21900, 3, 'coming']]
  .map(([make, model, year, km, fuel, body, color, price, min, cost, days, status = 'for_sale']) => ({ id: ++cid, make, model, year, km, fuel, body, color, plate: '', vin: 'SAMPLE' + (1000 + cid), price_cents: price * 100, min_price_cents: min * 100, bought_on: day(-days), days_here: days, status, sold_at: status === 'sold' ? at(0) : null,
    costs: [{ id: cid * 10, kind: 'purchase', amount_cents: cost * 100, note: '' }, { id: cid * 10 + 1, kind: 'transport', amount_cents: 45000, note: '' }, ...(cid % 2 ? [{ id: cid * 10 + 2, kind: 'repair', amount_cents: 32000, note: 'brakes and service' }] : [])], sale: null }));
[[7, 'Elira K.', 20500, 2000, ['contract', 'id']], [8, 'Peter Jansen', 14200, 14200, ['contract', 'id', 'invoice', 'ownership']], [9, 'Marta Nowak', 16700, 16700, ['contract', 'id', 'invoice', 'ownership', 'insurance']]]
  .forEach(([id, customer, price, paid, papers]) => { db.cars[id - 1].sale = { id, customer, phone: '+1 555 012' + id, price_cents: price * 100, paid_cents: paid * 100, papers, seller: 'Blerta (sample)' }; });
[[-3, 2000, 'card'], [-2, 14200, 'bank'], [-1, 16700, 'bank']].forEach(([d, n, m]) => db.pays.push({ day: new Date(t + d * DAY).toDateString(), by: 'Blerta (sample)', cash: 0, card: 0, bank: 0, [m]: n * 100, unit: 'showroom' }));
db.drives = [{ id: 1, car_id: 3, at: at(.08), name: 'Sofia Costa', phone: '+1 555 0131' }, { id: 2, car_id: 1, at: at(1.1), name: 'John Miller', phone: '+1 555 0132' }];
const U = [['parking', 'Parking', true], ['offices', 'Rental offices'], ['energy', 'Solar and EV charging'], ['wash', 'Car wash'], ['shop', 'Tobacco shop'], ['showroom', 'Car showroom', true], ['maintenance', 'Maintenance']];
const ROLES = /*ROLES*/[];
const role = k => ROLES.find(r => r.key === k);
[['Sample manager', 'location_manager'], ['Genti (sample)', 'parking_manager'], ['Arta (sample)', 'parking_cashier'], ['Ilir (sample)', 'gate_attendant'], ['Dea (sample)', 'sales_manager'], ['Blerta (sample)', 'salesperson'], ['Andi (sample)', 'paperwork_officer'], ['Mira (sample)', 'wash_supervisor'], ['Sokol (sample)', 'electrician']]
  .forEach(([name, r], i) => db.staff.push({ id: i + 1, name, phone: '+1 555 010' + i, role_key: r, active: true }));
let who = null;
const fail = m => { throw new Error(m); };
const has = p => role(who).perms.includes(p) || fail('Your role does not allow this.');
const today = d => new Date(d).toDateString() === new Date().toDateString();
const myKind = () => role(who).unit_kind;
const seen = r => r.rank > role(who).rank && (!myKind() || r.unit_kind === myKind());
const full = s => ({ ...s, role: role(s.role_key).name, rank: role(s.role_key).rank, unit: U.find(u => u[0] === role(s.role_key).unit_kind)?.[1] || null });
const parked = () => db.stays.filter(s => s.status === 'parked');
const free = () => { for (let i = 1; i <= db.capacity; i++) if (!parked().some(s => s.space === i)) return i; fail('The car park is full.'); };
const ME = { ceo: 'Owner (sample)', parking_manager: 'Genti (sample)', parking_cashier: 'Arta (sample)', gate_attendant: 'Ilir (sample)', sales_manager: 'Dea (sample)', salesperson: 'Blerta (sample)', paperwork_officer: 'Andi (sample)' };
async function api(method, url, b = {}) {
  const [p, qs] = url.split('?'), q = new URLSearchParams(qs), m = p.match(/^\/(stays|staff)\/(\d+)(?:\/(\w+))?$/), now = new Date();
  if (p === '/me') { if (!who) fail('Please log in.'); const r = role(who); return { name: ME[who], role: r.name, rank: r.rank, perms: r.perms }; }
  if (p === '/logout') { who = null; return {}; }
  if (p === '/units') return U.filter(u => !myKind() || u[0] === myKind()).map(([kind, name, live], i) => ({ id: i, name, kind, live: !!live, location: 'Airport Park & Go', staff: db.staff.filter(s => s.active && role(s.role_key).unit_kind === kind).length }));
  if (p === '/parking' && method === 'GET') { has('parking.view');
    const byFrom = (a, z) => a.planned_from < z.planned_from ? -1 : 1, byTo = (a, z) => a.planned_to < z.planned_to ? -1 : 1;
    return { currency: 'EUR', capacity: db.capacity, rates: db.rates, parked: parked().map(s => ({ space: s.space, overdue: new Date(s.planned_to) < now })),
      arriving: db.stays.filter(s => s.status === 'booked' && (today(s.planned_from) || new Date(s.planned_from) < now)).sort(byFrom),
      leaving: parked().filter(s => today(s.planned_to) || new Date(s.planned_to) < now).sort(byTo),
      income_today: role(who).perms.includes('money.view') ? db.pays.filter(x => today(x.day) && x.unit === 'parking').reduce((a, x) => a + x.cash + x.card, 0) : undefined }; }
  if (p === '/parking') { has('parking.setup'); if (!b.rates.some(r => r.min_days === 1) || new Set(b.rates.map(r => r.min_days)).size < b.rates.length) fail('Check the prices. One must start from day 1, and each start day can appear once.');
    const top = Math.max(0, ...parked().map(s => s.space)); if (top > b.capacity) fail(`A car is parked in space ${top}, so you need at least ${top} spaces.`);
    db.capacity = b.capacity; db.rates = b.rates.sort((x, y) => x.min_days - y.min_days); return {}; }
  if (p === '/stays' && method === 'GET') { has('parking.view'); const s = q.get('q').toLowerCase(), pl = Rules.cleanPlate(s), st = q.get('status');
    const key = x => st === 'parked' ? x.planned_to : st === 'booked' ? x.planned_from : x.left_at || '';
    return db.stays.filter(x => x.status === st && (!s || pl && x.plate.includes(pl) || x.customer_name.toLowerCase().includes(s))).sort((a, z) => (key(a) < key(z) ? -1 : 1) * (st === 'left' ? -1 : 1)); }
  if (p === '/stays') { has('parking.gate'); const pl = Rules.cleanPlate(b.plate), from = b.arrive_now ? now : new Date(b.from), to = new Date(b.to);
    if (pl.length < 3) fail('Enter the plate number.'); if (to <= from) fail('Leaving must be after arriving.'); if (to < now) fail('The leaving time is in the past.');
    if (b.arrive_now && parked().some(s => s.plate === pl)) fail(`${pl} is already parked here.`);
    if (db.stays.filter(s => ['booked', 'parked'].includes(s.status) && new Date(s.planned_from) < to && new Date(s.planned_to) > from).length >= db.capacity) fail('No spaces left for those dates.');
    const s = stay({ plate: pl, customer_name: b.name, customer_phone: b.phone, planned_from: from.toISOString(), planned_to: b.to, status: b.arrive_now ? 'parked' : 'booked', space: b.arrive_now ? free() : null, arrived_at: b.arrive_now ? from.toISOString() : null });
    db.stays.push(s); return s; }
  if (m?.[1] === 'stays') { const s = db.stays.find(x => x.id == m[2]);
    if (m[3] === 'arrive') { has('parking.gate'); s.space = free(); s.status = 'parked'; s.arrived_at = now.toISOString(); return s; }
    if (m[3] === 'cancel') { has('parking.gate'); s.status = 'cancelled'; return {}; }
    has('parking.pay'); const c = Rules.price(db.rates, s.arrived_at, now).cents; if (c !== b.expected) fail('The price has changed. Check the new amount.');
    s.status = 'left'; s.left_at = now.toISOString(); db.pays.push({ day: now.toDateString(), by: ME[who], cash: b.method === 'cash' ? c : 0, card: b.method === 'card' ? c : 0, bank: 0, unit: 'parking' }); return {}; }
  if (p === '/money') { has('money.view'); const add = l => l.reduce((a, x) => ({ cash: a.cash + x.cash, card: a.card + x.card, bank: a.bank + x.bank }), { cash: 0, card: 0, bank: 0 }), mine = db.pays.filter(x => !myKind() || x.unit === myKind());
    const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { day: [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'), ...add(mine.filter(x => x.day === d.toDateString())) }; });
    const t = mine.filter(x => today(x.day)); return { currency: 'EUR', week, units: U.filter(u => u[2] && (!myKind() || u[0] === myKind())).map(([k, name]) => ({ name, ...add(mine.filter(x => x.unit === k)) })), people: [...new Set(t.map(x => x.by))].map(name => ({ name, ...add(t.filter(x => x.by === name)) })) }; }
  const sr = p.match(/^\/(showroom|cars|sales|drives)(?:\/(\d+))?(?:\/(\w+))?(?:\/(\d+))?$/);
  if (sr) return showroom(method, sr, b);
  has('staff.manage');
  if (p === '/roles') return ROLES.filter(seen);
  if (p === '/staff' && method === 'GET') return db.staff.filter(s => seen(role(s.role_key))).map(full).sort((a, z) => z.active - a.active || a.rank - z.rank);
  if (p === '/staff') { const ph = Rules.cleanPhone(b.phone); if (!ph) fail('Enter the phone number with its country code, like +355 69 123 4567.'); if (db.staff.some(s => Rules.cleanPhone(s.phone) === ph)) fail('Someone already uses this phone number.');
    db.staff.push({ id: db.staff.length + 1, name: b.name, phone: ph, role_key: b.role, active: true }); return {}; }
  if (m) { db.staff.find(s => s.id == m[2]).active = b.active; return {}; }
  fail('Not found.');
}
function showroom(method, [, kind, id, act, sub], b) {
  has('showroom.view');
  const cost = c => c.costs.reduce((a, x) => a + x.amount_cents, 0), costs = role(who).perms.includes('showroom.cost');
  if (kind === 'showroom') {
    const sold = db.cars.filter(c => c.status === 'sold');
    return { currency: 'EUR', drives: db.drives, month: costs ? { sold: sold.length, profit_cents: sold.reduce((a, c) => a + c.sale.price_cents - cost(c), 0) } : undefined,
      cars: db.cars.map(({ costs: l, min_price_cents, ...c }) => ({ ...c, sale: c.sale && { ...c.sale }, ...(costs ? { min_price_cents, cost_cents: l.reduce((a, x) => a + x.amount_cents, 0) } : {}) })) };
  }
  const c = db.cars.find(x => kind === 'sales' ? x.sale?.id == id : x.id == id), money = (n, m) => db.pays.push({ day: new Date().toDateString(), by: ME[who], cash: 0, card: 0, bank: 0, [m]: n, unit: 'showroom' });
  const phone = () => Rules.cleanPhone(b.phone) || fail('Enter the phone number with its country code, like +355 69 123 4567.');
  if (kind === 'drives') { has('showroom.sell'); db.drives = db.drives.filter(d => d.id != id); return {}; }
  if (kind === 'cars' && !act) { has('showroom.manage'); if (b.min_price_cents > b.price_cents) fail('The lowest price cannot be above the asking price.');
    const days_here = Math.max(0, Math.round((Date.now() - new Date(b.bought_on + 'T12:00')) / DAY)), { cost_cents, ...f } = b;
    if (c) Object.assign(c, f, { days_here }); else db.cars.push({ id: ++cid, ...f, days_here, sale: null, sold_at: null, costs: [{ id: cid * 10, kind: 'purchase', amount_cents: cost_cents, note: '' }] }); return {}; }
  if (act === 'costs') { if (method === 'GET') { has('showroom.cost'); return c.costs.map(x => ({ ...x })); } has('showroom.manage');
    if (method === 'DELETE') c.costs = c.costs.filter(x => x.id != sub); else c.costs.push({ id: Date.now(), kind: b.kind, amount_cents: b.amount_cents > 0 ? b.amount_cents : fail('Check the amount.'), note: b.note }); return {}; }
  if (act === 'drives') { has('showroom.sell'); if (new Date(b.at) < Date.now() - 36e5) fail('Choose a time from now on.'); if (db.drives.some(d => d.car_id === c.id && Math.abs(new Date(d.at) - new Date(b.at)) < 36e5)) fail('This car already has a test drive within an hour of that time.');
    db.drives.push({ id: Date.now(), car_id: c.id, at: b.at, name: b.name, phone: phone() }); db.drives.sort((x, y) => x.at < y.at ? -1 : 1); return {}; }
  if (act === 'sell') { has('showroom.sell'); if (b.deposit_cents > b.price_cents) fail('The deposit is more than the price.'); if (b.price_cents < c.min_price_cents && !role(who).perms.includes('showroom.manage')) fail('This price is too low for you to agree. Ask your manager.');
    c.sale = { id: c.id, customer: b.name, phone: phone(), price_cents: b.price_cents, paid_cents: b.deposit_cents, papers: [], seller: ME[who] }; c.status = 'reserved'; if (b.deposit_cents) money(b.deposit_cents, b.method); return {}; }
  if (act === 'pay') { has('showroom.sell'); if (!(b.amount_cents > 0)) fail('Check the amount.'); if (b.amount_cents > c.sale.price_cents - c.sale.paid_cents) fail('That is more than the customer still owes.'); c.sale.paid_cents += b.amount_cents; money(b.amount_cents, b.method); return {}; }
  if (act === 'paper') { has('showroom.papers'); c.sale.papers = c.sale.papers.filter(x => x !== b.paper).concat(b.done ? b.paper : []); return {}; }
  if (act === 'handover') { has('showroom.papers'); c.status = 'sold'; c.sold_at = new Date().toISOString(); db.drives = db.drives.filter(d => d.car_id !== c.id); return {}; }
  if (act === 'cancel') { has('showroom.manage'); if (c.sale.paid_cents && b.refund !== 'keep') money(-c.sale.paid_cents, b.refund); c.sale = null; c.status = 'for_sale'; return {}; }
  fail('Not found.');
}
function login(root, start) {
  root.innerHTML = `<div class="login"><div class="wrap"><div class="head"><div class="p">P</div><h1>Park &amp; Go<br>staff app</h1></div>
    <p style="margin-bottom:16px;font-weight:600">Choose who you are, to see what each person sees.</p>
    <div class="acts">${Object.keys(ME).map(k => `<button class="dark" data-k="${k}">${role(k).name}</button>`).join('')}</div>
    <p style="margin-top:18px">Preview with sample cars, people and prices. Changes disappear when you close or reload the page.</p></div></div>`;
  root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { who = b.dataset.k; start(); });
}
window.DEMO = { api, login };
}
