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
    ...[-.01, .02, .04, 1.2, 1.6, 2.1, 3.3].map(d => stay({ status: 'booked', planned_from: at(d), planned_to: at(d + 4) })),
    ...[[-.02, 3, 'cash'], [-.05, 4, 'card'], [-.09, 2, 'cash']].map(([d, n, method]) => stay({ status: 'left', arrived_at: at(d - n + .1), planned_from: at(d - n + .1), planned_to: at(d), left_at: at(d), payments: [{ cents: n > 3 ? 3200 : n * 1000, method, note: '', at: at(d), by: 'Arta (sample)' }] }))],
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
const U = [['parking', 'Parking', true], ['offices', 'Rental offices', true], ['energy', 'Solar and EV charging', true], ['wash', 'Car wash', true], ['shop', 'Tobacco shop', true], ['showroom', 'Car showroom', true], ['maintenance', 'Maintenance', true], ['transport', 'Staff transport', true]];
const ROLES = /*ROLES*/[];
const role = k => ROLES.find(r => r.key === k);
[['Sample manager', 'location_manager'], ['Genti (sample)', 'parking_manager'], ['Arta (sample)', 'parking_cashier'], ['Ilir (sample)', 'gate_attendant'], ['Dea (sample)', 'sales_manager'], ['Blerta (sample)', 'salesperson'], ['Andi (sample)', 'paperwork_officer'], ['Vera (sample)', 'property_manager'], ['Mira (sample)', 'wash_supervisor'], ['Lori (sample)', 'shop_manager'], ['Dona (sample)', 'shop_seller'], ['Rea (sample)', 'energy_manager'], ['Eva (sample)', 'charger_support'], ['Taulant (sample)', 'charger_technician'], ['Lira (sample)', 'wash_cashier'], ['Besnik (sample)', 'washer'], ['Sokol (sample)', 'electrician'], ['Agron (sample)', 'maintenance_manager'], ['Bujar (sample)', 'mechanic'], ['Zana (sample)', 'cleaner'], ['Fatos (sample)', 'transport_manager'], ['Kujtim (sample)', 'staff_driver'], ['Luan (sample)', 'staff_driver']]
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
const ME = { ceo: 'Owner (sample)', parking_manager: 'Genti (sample)', parking_supervisor: 'Edon (sample)', parking_cashier: 'Arta (sample)', gate_attendant: 'Ilir (sample)', sales_manager: 'Dea (sample)', salesperson: 'Blerta (sample)', paperwork_officer: 'Andi (sample)', property_manager: 'Vera (sample)', wash_supervisor: 'Mira (sample)', wash_shift: 'Gent (sample)', wash_cashier: 'Lira (sample)', washer: 'Besnik (sample)', energy_manager: 'Rea (sample)', energy_shift: 'Ina (sample)', charger_support: 'Eva (sample)', charger_technician: 'Taulant (sample)', shop_manager: 'Lori (sample)', shop_shift: 'Niko (sample)', shop_seller: 'Dona (sample)', maintenance_manager: 'Agron (sample)', mechanic: 'Bujar (sample)', transport_manager: 'Fatos (sample)', staff_driver: 'Kujtim (sample)' };
async function api(method, url, b = {}) {
  const [p, qs] = url.split('?'), q = new URLSearchParams(qs), m = p.match(/^\/(stays|staff)\/(\d+)(?:\/(\w+))?$/), now = new Date();
  if (p === '/me') { if (!who) fail('Please log in.'); const r = role(who); const place = { id: 1, name: 'Airport Park & Go' }; return { name: ME[who], role: r.name, rank: r.rank, perms: r.perms, location: place, ...(who === 'ceo' ? { locations: [place] } : {}) }; }
  if (/^\/locations/.test(p)) fail('The preview has one location only.');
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
    return db.stays.filter(x => x.status === st && (!s || pl && x.plate.includes(pl) || x.customer_name.toLowerCase().includes(s))).sort((a, z) => (key(a) < key(z) ? -1 : 1) * (st === 'left' ? -1 : 1)).map(x => role(who).perms.some(y => /^parking\.(pay|refund)$/.test(y)) ? x : { ...x, payments: undefined }); }
  if (p === '/stays') { has('parking.gate'); const pl = Rules.cleanPlate(b.plate), from = b.arrive_now ? now : new Date(b.from), to = new Date(b.to);
    if (pl.length < 3) fail('Enter the plate number.'); if (to <= from) fail('Leaving must be after arriving.'); if (to < now) fail('The leaving time is in the past.');
    if (b.arrive_now && parked().some(s => s.plate === pl)) fail(`${pl} is already parked here.`);
    if (db.stays.filter(s => ['booked', 'parked'].includes(s.status) && new Date(s.planned_from) < to && new Date(s.planned_to) > from).length >= db.capacity) fail('No spaces left for those dates.');
    const s = stay({ plate: pl, customer_name: b.name, customer_phone: b.phone, planned_from: from.toISOString(), planned_to: b.to, status: b.arrive_now ? 'parked' : 'booked', space: b.arrive_now ? free() : null, arrived_at: b.arrive_now ? from.toISOString() : null });
    db.stays.push(s); return s; }
  if (m?.[1] === 'stays') { const s = db.stays.find(x => x.id == m[2]);
    if (m[3] === 'arrive') { has('parking.gate'); s.space = free(); s.status = 'parked'; s.arrived_at = now.toISOString(); return s; }
    if (m[3] === 'cancel') { has('parking.gate'); s.status = 'cancelled'; return {}; }
    if (m[3] === 'refund') { has('parking.refund'); const paid = s.payments[0], back = -s.payments.slice(1).reduce((n, x) => n + x.cents, 0);
      if (!b.note.trim()) fail('Write the reason.'); if (b.cents > paid.cents - back) fail('That is more than the customer paid.');
      s.payments.push({ cents: -b.cents, method: paid.method, note: b.note, at: now.toISOString(), by: ME[who] }); db.pays.push({ day: now.toDateString(), by: ME[who], cash: 0, card: 0, bank: 0, [paid.method]: -b.cents, unit: 'parking' }); return {}; }
    has('parking.pay'); const c = Rules.price(db.rates, s.arrived_at, now).cents; if (c !== b.expected) fail('The price has changed. Check the new amount.');
    s.status = 'left'; s.left_at = now.toISOString(); s.payments = [{ cents: c, method: b.method, note: '', at: s.left_at, by: ME[who] }]; db.pays.push({ day: now.toDateString(), by: ME[who], cash: b.method === 'cash' ? c : 0, card: b.method === 'card' ? c : 0, bank: 0, unit: 'parking' }); return {}; }
  if (p === '/money') { has('money.view'); const add = l => l.reduce((a, x) => ({ cash: a.cash + x.cash, card: a.card + x.card, bank: a.bank + x.bank }), { cash: 0, card: 0, bank: 0 }), mine = db.pays.filter(x => !myKind() || x.unit === myKind());
    const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { day: [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'), ...add(mine.filter(x => x.day === d.toDateString())) }; });
    const t = mine.filter(x => today(x.day)); return { currency: 'EUR', week, units: U.filter(u => u[2] && !['maintenance', 'transport'].includes(u[0]) && (!myKind() || u[0] === myKind())).map(([k, name]) => ({ name, ...add(mine.filter(x => x.unit === k)) })), people: [...new Set(t.map(x => x.by))].map(name => ({ name, ...add(t.filter(x => x.by === name)) })) }; }
  const sr = p.match(/^\/(showroom|cars|sales|drives)(?:\/(\d+))?(?:\/(\w+))?(?:\/(\d+))?$/);
  if (/^\/(wash|washes|offices|invoices|tenants|leases)(\/|$)/.test(p)) return rentals(method, p, q, b);
  if (/^\/(energy|chargers|charges)(\/|$)/.test(p)) return energy(method, p, b);
  if (/^\/shop(\/|$)/.test(p)) return shop(method, p, b);
  if (/^\/(maintenance|jobs)(\/|$)/.test(p)) return maint(method, p, b);
  if (/^\/(transport|rides)(\/|$)/.test(p)) return transport(method, p, b, q);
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
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const NOW = new Date(), mon = (n, d = 1) => iso(new Date(NOW.getFullYear(), NOW.getMonth() + n, d));
db.set = { vat: 0, wash_vat: 0, count: 12, from: 'Your company name (sample)\nAirport road 1' };
db.types = [['Outside only', 500, 400], ['Inside and outside', 1000, 800], ['Full clean', 2500, 2000]].map(([name, price_cents, fleet_cents], i) => ({ id: i + 1, name, price_cents, fleet_cents }));
db.tenants = ['Blue Road Rentals', 'City Wheels', 'Sunny Cars', 'Easy Drive', 'Coast Rent', 'Alpine Auto', 'Go Mobility', 'Star Cars', 'Metro Rent'].map((name, i) => ({ id: i + 1, name: name, contact: names[i], phone: '+1 555 014' + i }));
db.leases = [1, 2, 3, 4, 5, 6, 7, 8, 9, 1].map((tenant_id, i) => ({ id: i + 1, office: i + 1, tenant_id, rent_cents: 45000, first_month: mon(-8), ends_on: i === 3 ? iso(new Date(t + 40 * DAY)) : null }));
db.inv = []; db.washes = []; let ino = 0, wid = 0;
const tname = id => db.tenants.find(x => x.id === id)?.name || null;
const mkInv = o => { const net = o.lines.reduce((a, l) => a + l.amount_cents, 0); const i = { id: ++ino, number: `${NOW.getFullYear()}-${String(ino).padStart(4, '0')}`, bill_from: db.set.from, bill_to: tname(o.tenant_id), net_cents: net, total_cents: net + Math.round(net * o.vat_percent / 100), issued_on: iso(NOW), payments: [], cancelled: false, ...o }; db.inv.push(i); return i; };
const settle = (i, at) => i.payments.push({ amount_cents: i.total_cents, method: 'bank', taken_at: at });
const dayName = s => new Date(s + 'T12:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const mkRent = (l, period) => mkInv({ kind: 'rent', tenant_id: l.tenant_id, lease: l.id, period, due_on: period.slice(0, 8) + '05', vat_percent: db.set.vat, lines: [{ text: `Rent, office ${l.office}, ${dayName(period)}`, amount_cents: l.rent_cents }] });
[-1, 0].forEach(n => db.leases.forEach(l => { const i = mkRent(l, mon(n)); i.issued_on = mon(n); if (n < 0 && l.id !== 5 || n === 0 && ![2, 5].includes(l.id)) settle(i, mon(n, 4) + 'T10:00'); }));
{ const i = mkInv({ kind: 'wash', tenant_id: 1, period: mon(-1), due_on: mon(0, 5), vat_percent: 0, lines: [3, 9, 17, 24].map(n => ({ text: `${mon(-1, n).split('-').reverse().join('/')}, ${plate(n)}, Inside and outside`, amount_cents: 800 })) }); i.issued_on = mon(0); }
const mkWash = o => { const w = { id: ++wid, plate: plate(wid + 40), type_name: 'Inside and outside', price_cents: 1000, tenant_id: null, status: 'waiting', washer: null, paid_cents: 0, created_at: at(-.03), done_at: null, invoiced: false, ...o }; db.washes.push(w); return w; };
mkWash({ status: 'washing', washer: 'Besnik (sample)', paid_cents: 1000 }); mkWash({ status: 'washing', washer: 'Besnik (sample)', tenant_id: 3, price_cents: 800 });
mkWash({ paid_cents: 1000 }); mkWash({ tenant_id: 1, price_cents: 400, type_name: 'Outside only' }); mkWash({});
mkWash({ status: 'done', washer: 'Besnik (sample)', done_at: at(0), paid_cents: 1000 }); mkWash({ status: 'done', washer: 'Besnik (sample)', done_at: at(0), tenant_id: 1, price_cents: 800 }); mkWash({ status: 'done', washer: 'Besnik (sample)', done_at: at(0), price_cents: 2500, type_name: 'Full clean' });
const book = (unit, n, m) => db.pays.push({ day: new Date().toDateString(), by: ME[who], cash: 0, card: 0, bank: 0, [m]: n, unit });
[[-4, 120, 60], [-3, 145, 80], [-2, 95, 110], [-1, 160, 75], [0, 30, 0]].forEach(([d, c, k]) => db.pays.push({ day: new Date(t + d * DAY).toDateString(), by: 'Lira (sample)', cash: c * 100, card: k * 100, bank: 0, unit: 'wash' }));
const paidOf = i => i.payments.reduce((a, p) => a + p.amount_cents, 0);
const showInv = i => ({ ...i, payments: [...i.payments], paid_cents: paidOf(i), late: !i.cancelled && i.due_on < iso(new Date()) && paidOf(i) < i.total_cents });
const renting = id => db.leases.some(l => l.tenant_id === id && (!l.ends_on || l.ends_on >= iso(new Date())));
function rentals(method, p, q, b) {
  const [, kind, id, act] = p.match(/^\/(\w+)(?:\/(\w+))?(?:\/([\w-]+))?$/), day = iso(new Date());
  if (kind === 'wash' && !id) { has('wash.view'); return { currency: 'EUR', types: db.types, companies: db.tenants.filter(x => renting(x.id)), people: ((n) => n ? [{ name: 'Besnik (sample)', n }] : [])(db.washes.filter(w => w.status === 'done' && w.washer === 'Besnik (sample)').length), washes: db.washes.filter(w => w.status !== 'cancelled').map(w => ({ ...w, company: tname(w.tenant_id) })) }; }
  if (kind === 'wash') { has('wash.manage'); if (!b.types.length || !b.types.every(x => x.price_cents > 0 && x.fleet_cents > 0)) fail('Give every wash type a name and both prices.'); db.types = b.types.map((x, i) => ({ ...x, id: Date.now() + i })); return {}; }
  if (kind === 'washes' && !id) { has('wash.pay'); const x = db.types.find(y => y.id === b.type), pl = Rules.cleanPlate(b.plate); if (pl.length < 3) fail('Enter the plate number.'); if (db.washes.some(w => w.plate === pl && ['waiting', 'washing'].includes(w.status))) fail(`${pl} is already in the queue.`);
    const price = b.company ? x.fleet_cents : x.price_cents; if (b.method) book('wash', price, b.method); return mkWash({ plate: pl, type_name: x.name, price_cents: price, tenant_id: b.company || null, paid_cents: b.method ? price : 0, created_at: new Date().toISOString() }); }
  if (kind === 'washes') { const w = db.washes.find(x => x.id == id);
    if (act === 'start') { has('wash.work'); w.status = 'washing'; w.washer = ME[who]; } if (act === 'finish') { has('wash.work'); w.status = 'done'; w.done_at = new Date().toISOString(); }
    if (act === 'pay') { has('wash.pay'); w.paid_cents = w.price_cents; book('wash', w.price_cents, b.method); }
    if (act === 'cancel') { has('wash.manage'); if (w.invoiced) fail('This wash is already on an invoice.'); if (w.paid_cents) book('wash', -w.paid_cents, 'cash'); w.status = 'cancelled'; } return {}; }
  has('offices.view');
  const waiting = x => db.washes.filter(w => w.tenant_id === x && w.status === 'done' && !w.invoiced);
  if (kind === 'offices' && !id) return { currency: 'EUR', due_day: 5, count: db.set.count, vat: db.set.vat, wash_vat: db.set.wash_vat, invoice_from: db.set.from,
    leases: db.leases.filter(l => !l.ends_on || l.ends_on >= day).map(l => ({ ...l, tenant: tname(l.tenant_id), days_left: l.ends_on ? Math.round((new Date(l.ends_on) - new Date(day)) / DAY) : null })).sort((x, y) => x.office - y.office),
    tenants: db.tenants.map(x => ({ ...x, washes: waiting(x.id).length, wash_cents: waiting(x.id).reduce((a, w) => a + w.price_cents, 0) })).sort((x, y) => x.name < y.name ? -1 : 1),
    open: db.inv.filter(i => !i.cancelled && paidOf(i) < i.total_cents).map(showInv).sort((x, y) => x.due_on < y.due_on ? -1 : 1) };
  if (kind === 'offices') { has('offices.manage'); Object.assign(db.set, { vat: b.vat, wash_vat: b.wash_vat, count: b.count, from: b.invoice_from }); return {}; }
  if (kind === 'invoices' && !id) { const c = q.get('status') === 'cancelled'; return db.inv.filter(i => i.cancelled === c && (c || paidOf(i) >= i.total_cents)).map(showInv).reverse(); }
  if (kind === 'invoices') { const i = db.inv.find(x => x.id == id); if (!act) return showInv(i);
    if (act === 'pay') { has('offices.pay'); if (!(b.amount_cents > 0)) fail('Check the amount.'); if (b.amount_cents > i.total_cents - paidOf(i)) fail('That is more than they still owe.'); i.payments.push({ amount_cents: b.amount_cents, method: b.method, taken_at: new Date().toISOString() }); book(i.kind === 'rent' ? 'offices' : 'wash', b.amount_cents, b.method); }
    if (act === 'cancel') { has('offices.manage'); i.cancelled = true; db.washes.forEach(w => { if (w.invoiced === i.id) w.invoiced = false; }); } return {}; }
  if (kind === 'tenants' && act) { has('offices.pay'); const l = waiting(Number(id)); const i = mkInv({ kind: 'wash', tenant_id: Number(id), period: mon(0), due_on: day > mon(0, 5) ? mon(1, 5) : mon(0, 5), vat_percent: db.set.wash_vat, lines: l.map(w => ({ text: `${iso(new Date(w.done_at)).split('-').reverse().join('/')}, ${w.plate}, ${w.type_name}`, amount_cents: w.price_cents })) }); l.forEach(w => w.invoiced = i.id); return {}; }
  has('offices.manage');
  if (kind === 'tenants') { Object.assign(db.tenants.find(x => x.id == id), { name: b.name, contact: b.contact, phone: b.phone }); return {}; }
  if (id) { const l = db.leases.find(x => x.id == id); if (b.ends_on && b.ends_on < l.first_month) fail('Check the end date.'); l.rent_cents = b.rent_cents; l.ends_on = b.ends_on; return {}; }
  const first = b.first_month + '-01'; if (!b.tenant && !b.name) fail("Enter the company's name."); if (!b.tenant && db.tenants.some(x => x.name.toLowerCase() === b.name.toLowerCase())) fail('There is already a company with this name.'); if (b.ends_on && b.ends_on < first) fail('Check the end date.');
  if (db.leases.some(l => l.office === b.office && (!l.ends_on || l.ends_on >= first) && (!b.ends_on || l.first_month <= b.ends_on))) fail(`Office ${b.office} is already rented for those dates.`);
  let tenant_id = b.tenant; if (!tenant_id) { tenant_id = db.tenants.length + 1; db.tenants.push({ id: tenant_id, name: b.name, contact: b.contact, phone: b.phone }); }
  const l = { id: db.leases.length + 1, office: b.office, tenant_id, rent_cents: b.rent_cents, first_month: first, ends_on: b.ends_on }; db.leases.push(l);
  for (let n = -12; n <= 0; n++) if (mon(n) >= first) mkRent(l, mon(n)); return {};
}
db.eprice = { ac_mills: 350, dc_mills: 550 }; let xid = 0;
db.chargers = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, number: i + 1, kind: i < 20 ? 'AC' : 'DC', kw: i < 20 ? 22 : 60, active: true, fault: null, reported_at: null, faults: [] }));
db.charges = [];
const charge = o => { const x = { id: ++xid, plate: 'EV' + (200 + xid * 13) + 'ABCDEFGH'[xid % 8], status: 'charging', price_mills: 350, started_at: at(-.05), ended_at: null, wh: null, amount_cents: null, paid_cents: 0, ...o }; db.charges.push(x); return x; };
[[2, .02], [3, .06], [6, .1], [9, .04], [14, .08], [17, .01], [21, .015], [23, .02]].forEach(([n, a]) => charge({ charger_id: n, started_at: at(-a), price_mills: n > 20 ? 550 : 350 }));
for (let k = 0; k < 6; k++) for (let j = 0; j < 14 + k * 2; j++) { const n = 1 + (k * 7 + j * 3) % 25, wh = 9000 + (j * 7919 + k * 3571) % 38000, m = n > 20 ? 550 : 350, c = Rules.chargeCents(wh, m); charge({ charger_id: n, status: 'done', ended_at: at(k - 6 + j / 400), wh, price_mills: m, amount_cents: c, paid_cents: c }); db.pays.push({ day: new Date(t + (k - 6 + j / 400) * DAY).toDateString(), by: 'Eva (sample)', cash: 0, bank: 0, card: c, unit: 'energy' }); }
charge({ charger_id: 5, status: 'done', ended_at: new Date().toISOString(), wh: 18400, amount_cents: 644 });
Object.assign(db.chargers[11], { fault: 'Screen is black, no power', reported_at: at(-.2) }); Object.assign(db.chargers[23], { fault: 'Cable lock is stuck', reported_at: at(-1.1) });
db.chargers[7].faults = [{ note: 'Card reader not working', fixed_at: at(-3), fix_note: 'Restarted and updated', fixed_by: 'Taulant (sample)' }];
db.days = Object.fromEntries([410, 385, 460, 290, 445, 430].map((n, i) => [day(i - 6), { solar_kwh: n, grid_kwh: [60, 110, 90, 330, 200, 290][i] }]));
function energy(method, p, b) {
  const [, kind, id, act] = p.match(/^\/(\w+)(?:\/(\w+))?(?:\/(\w+))?$/), some = (...l) => l.some(x => role(who).perms.includes(x)) || fail('Your role does not allow this.');
  has('energy.view'); const book = (n, m) => db.pays.push({ day: new Date().toDateString(), by: ME[who], cash: 0, card: 0, bank: 0, [m]: n, unit: 'energy' });
  if (kind === 'energy' && !id) return { currency: 'EUR', prices: { ...db.eprice }, chargers: db.chargers.filter(c => c.active).map(c => { const x = db.charges.find(y => y.charger_id === c.id && y.status === 'charging'); return { ...c, session: x?.id || null, plate: x?.plate, started_at: x?.started_at, price_mills: x?.price_mills }; }),
    unpaid: db.charges.filter(x => x.status === 'done' && x.paid_cents < x.amount_cents).map(x => ({ ...x, number: x.charger_id })),
    week: Array.from({ length: 7 }, (_, i) => { const k = day(i - 6), l = db.charges.filter(x => x.status === 'done' && iso(new Date(x.ended_at)) === k); return { day: k, solar_kwh: null, grid_kwh: null, ...db.days[k], sold_wh: l.reduce((a, x) => a + x.wh, 0), sessions: l.length }; }) };
  if (id === 'prices') { has('energy.manage'); db.eprice = b; return {}; }
  if (id === 'day') { some('energy.fix', 'energy.manage'); db.days[b.day] = { solar_kwh: b.solar_kwh, grid_kwh: b.grid_kwh }; return {}; }
  if (kind === 'charges') { const x = db.charges.find(y => y.id == id);
    if (act === 'stop') { has('energy.serve'); if (!(b.wh >= 0 && b.wh <= 300000)) fail('Enter the energy in kWh, up to 300.'); const c = Rules.chargeCents(b.wh, x.price_mills); Object.assign(x, { status: 'done', ended_at: new Date().toISOString(), wh: b.wh, amount_cents: c, paid_cents: b.method ? c : 0 }); if (b.method) book(c, b.method); return { amount_cents: c }; }
    if (act === 'pay') { has('energy.serve'); x.paid_cents = x.amount_cents; book(x.amount_cents, b.method); return {}; }
    has('energy.manage'); if (x.paid_cents) book(-x.paid_cents, 'card'); x.status = 'cancelled'; x.ended_at ||= new Date().toISOString(); return {}; }
  const c = db.chargers.find(x => x.id == id);
  if (act === 'history') return { sessions: db.charges.filter(x => x.charger_id === c.id && x.status !== 'charging').sort((x, y) => x.ended_at < y.ended_at ? 1 : -1).slice(0, 10).map(x => ({ ...x })), faults: c.faults };
  if (act === 'start') { has('energy.serve'); const plate = Rules.cleanPlate(b.plate); if (plate.length < 3) fail('Enter the plate number.'); charge({ charger_id: c.id, plate, started_at: new Date().toISOString(), price_mills: c.kind === 'DC' ? db.eprice.dc_mills : db.eprice.ac_mills }); return {}; }
  if (act === 'fault') { some('energy.serve', 'energy.fix', 'energy.manage'); c.fault = b.note; c.reported_at = new Date().toISOString(); return {}; }
  if (act === 'fixed') { has('energy.fix'); c.faults.unshift({ note: c.fault, fixed_at: new Date().toISOString(), fix_note: b.note, fixed_by: ME[who] }); c.fault = null; return {}; }
  has('energy.manage'); if (c) { Object.assign(c, { kind: b.kind, kw: b.kw, active: b.active }); return {}; }
  const n = db.chargers.length + 1; db.chargers.push({ id: n, number: n, kind: b.kind, kw: b.kw, active: true, fault: null, reported_at: null, faults: [] }); return { number: n };
}
let pid = 0, tid = 0;
db.goods = [['Sample Red', 'Cigarettes', 420, 340, 46, 1], ['Sample Blue', 'Cigarettes', 420, 340, 38, 1], ['Sample Gold', 'Cigarettes', 480, 390, 8, 1], ['Sample Menthol', 'Cigarettes', 450, 365, 27, 1], ['Slim White', 'Cigarettes', 460, 370, 52, 1], ['Classic 100s', 'Cigarettes', 500, 405, 31, 1], ['Rolling tobacco 30 g', 'Tobacco', 780, 610, 19, 1], ['Pipe tobacco 50 g', 'Tobacco', 1250, 960, 6, 1], ['Small cigars, 10', 'Tobacco', 890, 680, 14, 1], ['Gas lighter', 'Lighters and papers', 150, 60, 64, 1], ['Rolling papers', 'Lighters and papers', 100, 35, 71, 1], ['Filters, 120', 'Lighters and papers', 120, 50, 40, 1], ['Water 0.5 l', 'Drinks', 100, 35, 58, 0], ['Cola 0.33 l', 'Drinks', 150, 70, 0, 0], ['Chewing gum', 'Drinks', 120, 60, 33, 0]]
  .map(([name, category, price_cents, cost_cents, stock, adult]) => ({ id: ++pid, name, category, barcode: '20000000' + (10 + pid), price_cents, cost_cents, stock, low_at: 10, adult: !!adult, active: true, moves: [{ qty: stock, kind: 'delivery', note: 'Sample supplier', at: at(-2), name: 'Lori (sample)' }] }));
db.tickets = []; db.closes = [{ staff: 'shop_seller', name: 'Dona (sample)', at: at(-1), expected_cents: 21450, counted_cents: 21450, note: '' }, { staff: 'shop_seller', name: 'Dona (sample)', at: at(-2), expected_cents: 18720, counted_cents: 18520, note: 'Gave wrong change' }]; db.suppliers = ['Sample supplier'];
const ticket = (items, method, seller, cash) => { const total = items.reduce((a, x) => a + x.qty * x.g.price_cents, 0); const s = { id: ++tid, sold_at: new Date().toISOString(), total_cents: total, method, cancelled: false, seller, cash, lines: items, items: items.map(x => `${x.qty} x ${x.g.name}`).join(', ') }; db.tickets.unshift(s); db.pays.push({ day: new Date().toDateString(), by: seller, cash: 0, card: 0, bank: 0, [method]: total, unit: 'shop' }); return s; };
[[[0, 2], [9, 1]], [[4, 1]], [[6, 1], [10, 2]], [[12, 2], [14, 1]], [[1, 3]]].forEach((l, i) => ticket(l.map(([n, qty]) => ({ g: db.goods[n], qty })), i % 2 ? 'card' : 'cash', 'Dona (sample)', 'shop_seller'));
[[-5, 190, 80], [-4, 215, 95], [-3, 170, 120], [-2, 187, 110], [-1, 214, 90]].forEach(([d, c, k]) => db.pays.push({ day: new Date(t + d * DAY).toDateString(), by: 'Dona (sample)', cash: c * 100, card: k * 100, bank: 0, unit: 'shop' }));
function shop(method, p, b) {
  has('shop.view'); const [, kind, id, act] = p.match(/^\/shop(?:\/(\w+))?(?:\/(\d+))?(?:\/(\w+))?$/), perms = role(who).perms, costs = perms.includes('shop.cost'), g = db.goods.find(x => x.id == id);
  const mv = (x, qty, k, note = '') => { x.stock += qty; x.moves.unshift({ qty, kind: k, note, at: new Date().toISOString(), name: ME[who] }); };
  if (!kind) return { currency: 'EUR', products: db.goods.filter(x => x.active).map(({ moves, cost_cents, ...x }) => ({ ...x, ...(costs ? { cost_cents } : {}) })).sort((x, y) => x.category === y.category ? 0 : x.category < y.category ? -1 : 1), sales: db.tickets.map(({ lines, ...s }) => ({ ...s })), closes: db.closes.filter(c => costs || perms.includes('shop.counts') || c.staff === who).slice(0, 10), suppliers: db.suppliers,
    month_profit: costs ? 84250 + db.tickets.filter(s => !s.cancelled).reduce((a, s) => a + s.lines.reduce((n, x) => n + x.qty * (x.g.price_cents - x.g.cost_cents), 0), 0) : undefined };
  if (kind === 'sales' && !id) { has('shop.sell'); const l = b.items.map(x => ({ g: db.goods.find(y => y.id === x.id), qty: x.qty })); l.forEach(x => { if (x.g.stock < x.qty) fail(`Only ${x.g.stock} of ${x.g.name} in stock. If you have more, ask your manager to correct it.`); }); l.forEach(x => mv(x.g, -x.qty, 'sale')); return ticket(l, b.method, ME[who], who); }
  if (kind === 'close') { has('shop.sell'); const l = db.tickets.filter(s => s.cash === who && !s.counted); if (!l.length) fail('You have no sales since your last cash count.'); l.forEach(s => s.counted = true); const c = { staff: who, name: ME[who], at: new Date().toISOString(), note: b.note, counted_cents: b.counted_cents, expected_cents: l.filter(s => s.method === 'cash' && !s.cancelled).reduce((a, s) => a + s.total_cents, 0) }; db.closes.unshift(c); return { ...c }; }
  has('shop.manage');
  if (kind === 'sales') { const s = db.tickets.find(x => x.id == id); s.cancelled = true; s.lines.forEach(x => mv(x.g, x.qty, 'return')); db.pays.push({ day: new Date().toDateString(), by: ME[who], cash: 0, card: 0, bank: 0, [s.method]: -s.total_cents, unit: 'shop' }); return {}; }
  if (kind === 'deliveries') { if (!b.items.length) fail('Add at least one product.'); if (new Set(b.items.map(x => x.id)).size < b.items.length) fail('A product is on the list twice.'); if (!db.suppliers.includes(b.supplier)) db.suppliers.push(b.supplier); b.items.forEach(x => { const y = db.goods.find(z => z.id === x.id); y.cost_cents = Math.round((y.stock * y.cost_cents + x.qty * x.cost_cents) / (y.stock + x.qty)); mv(y, x.qty, 'delivery', b.supplier); }); return {}; }
  if (act === 'moves') return g.moves.slice(0, 15).map(x => ({ ...x }));
  if (act === 'count') { if (b.stock !== g.stock) mv(g, b.stock - g.stock, 'count', b.note); return {}; }
  if (!(b.price_cents > 0)) fail('Check the price.'); if (db.goods.some(x => x !== g && x.active && (x.name.toLowerCase() === b.name.toLowerCase() || b.barcode && x.barcode === b.barcode))) fail('Another product has this name or barcode.');
  const f = { name: b.name, category: b.category || 'Other', barcode: b.barcode, price_cents: b.price_cents, low_at: b.low_at, adult: b.adult, active: b.active !== false };
  if (g) Object.assign(g, f); else { const x = { id: ++pid, ...f, cost_cents: b.cost_cents, stock: 0, moves: [] }; db.goods.push(x); if (b.stock) mv(x, b.stock, 'count', 'Starting stock'); } return {};
}
let jid = 0;
const sid = n => db.staff.find(s => s.name === n)?.id ?? 0, by = n => ({ worker: n, assigned_to: sid(n) });
const job = (title, place_unit, place, kind, reporter, o = {}) => ({ id: ++jid, title, place_unit, place, kind, reporter, urgent: false, status: 'open', created_at: at(-.2), started_at: null, done_at: null, done_note: '', cost_cents: 0, assigned_to: null, worker: null, ...o });
db.jobs = [job('Barrier at exit 2 does not open', 'Parking', 'Exit 2', 'electric', 'Ilir (sample)', { urgent: true, created_at: at(-.02) }),
  job('Pressure washer leaks water', 'Car wash', 'Bay 1', 'mechanic', 'Besnik (sample)', { status: 'doing', started_at: at(-.05), ...by('Bujar (sample)') }),
  job('Light is out above spaces 40 to 48', 'Parking', 'Row D', 'electric', 'Genti (sample)', by('Sokol (sample)')),
  job('Air conditioning is noisy', 'Rental offices', 'Office 5', 'mechanic', 'Vera (sample)', { created_at: at(-2.2) }),
  job('Floor is wet near the entrance', 'Tobacco shop', '', 'cleaning', 'Dona (sample)', { created_at: at(-.04) }),
  job('Shelf is broken', 'Tobacco shop', '', 'other', 'Dona (sample)', { status: 'done', created_at: at(-3), started_at: at(-2.1), done_at: at(-2), done_note: 'New brackets fitted', cost_cents: 1800, ...by('Bujar (sample)') }),
  job('Cable holder is loose', 'Solar and EV charging', 'Charger 12', 'electric', 'Eva (sample)', { status: 'done', created_at: at(-5), started_at: at(-4.1), done_at: at(-4), done_note: 'Tightened the screws', ...by('Sokol (sample)') })];
function maint(method, p, b) {
  const [, top, id, act] = p.match(/^\/(maintenance|jobs)(?:\/(\w+))?(?:\/(\w+))?$/), now = new Date().toISOString(), me = sid(ME[who]), boss = role(who).perms.includes('maintenance.manage');
  const places = U.filter(u => u[0] !== 'maintenance').map(([, name], i) => ({ id: i + 1, name })), copy = x => JSON.parse(JSON.stringify(x)), active = j => j.status === 'open' || j.status === 'doing';
  if (top === 'maintenance') { has('maintenance.view'); return copy({ currency: 'EUR', me, jobs: db.jobs.filter(active).sort((a, z) => z.urgent - a.urgent || a.id - z.id), done: db.jobs.filter(j => !active(j)).sort((a, z) => (a.done_at < z.done_at ? 1 : -1)),
    workers: boss ? db.staff.filter(s => s.active && role(s.role_key).unit_kind === 'maintenance').map(s => ({ id: s.id, name: s.name, role: role(s.role_key).name })) : undefined, month_cost: db.jobs.filter(j => j.status === 'done').reduce((a, j) => a + j.cost_cents, 0) }); }
  if (id === 'mine') return copy({ jobs: db.jobs.filter(j => j.reporter === ME[who]).map(({ cost_cents, ...j }) => j).reverse(), places, my_place: places.find(x => x.name === U.find(u => u[0] === myKind())?.[1])?.id ?? null });
  if (!id) { const title = String(b.title || '').trim(); if (title.length < 3) fail('Write what the problem is.'); if (db.jobs.some(j => active(j) && j.reporter === ME[who] && j.title.toLowerCase() === title.toLowerCase())) fail('You have already reported this. The team can see it.');
    db.jobs.push(job(title, places.find(x => x.id === b.where)?.name || null, b.place.trim(), b.kind, ME[who], { urgent: b.urgent, created_at: now })); return {}; }
  const j = db.jobs.find(x => x.id == id), others = () => { if (j.assigned_to && j.assigned_to !== me && !boss) fail('This job was given to someone else.'); };
  if (act === 'start') { has('maintenance.work'); others(); Object.assign(j, { status: 'doing', started_at: now, assigned_to: me, worker: ME[who] }); return {}; }
  if (act === 'finish') { has('maintenance.work'); others(); if (!b.note.trim()) fail('Write what you did.'); Object.assign(j, { status: 'done', done_at: now, started_at: j.started_at || now, done_note: b.note, cost_cents: b.cost_cents, ...(j.assigned_to ? {} : { assigned_to: me, worker: ME[who] }) }); return {}; }
  has('maintenance.manage');
  if (act === 'assign') { const w = db.staff.find(s => s.id === b.worker); Object.assign(j, { assigned_to: w?.id ?? null, worker: w?.name ?? null }); return {}; }
  if (act === 'cancel') { if (!b.note.trim()) fail('Write the reason.'); Object.assign(j, { status: 'cancelled', done_at: now, done_note: b.note }); return {}; }
  if (act === 'cost') { j.cost_cents = b.cost_cents; return {}; }
  Object.assign(j, { status: 'open', done_at: null, started_at: null }); return {};
}
[['Arta (sample)', 'Market square'], ['Ilir (sample)', 'School street 4'], ['Besnik (sample)', 'Bus station'], ['Dona (sample)', 'Hill road, near the bakery'], ['Lira (sample)', 'North roundabout'], ['Eva (sample)', 'Old mill']].forEach(([n, pickup]) => Object.assign(db.staff.find(s => s.name === n), { needs_ride: true, pickup }));
let rid = 0;
const clock = (h, m) => { const x = new Date(); x.setHours(h, m, 0, 0); return x.toISOString(); };
const seat = (n, time = '', status = 'booked') => { const s = db.staff.find(x => x.name === n); return { id: s.id, name: s.name, phone: s.phone, pickup: s.pickup || '', lat: null, lng: null, time, status }; };
const clockOf = t => new Date(t).toTimeString().slice(0, 5);
const ride = (direction, starts_at, vehicle, driver, people, status = 'planned') => ({ id: ++rid, direction, starts_at, at: clockOf(starts_at), vehicle, seats: 8, status, driver_id: driver ? sid(driver) : null, driver, people });
db.rides = [ride('to_work', clock(5, 30), 'Van 1', 'Kujtim (sample)', [seat('Arta (sample)', '05:40', 'in'), seat('Ilir (sample)', '05:50', 'in'), seat('Besnik (sample)', '06:05', 'absent')], 'done'),
  ride('to_work', clock(13, 15), 'Van 2', 'Luan (sample)', [seat('Dona (sample)', '13:25'), seat('Lira (sample)', '13:40')]),
  ride('to_home', clock(14, 15), 'Van 1', 'Kujtim (sample)', [seat('Arta (sample)'), seat('Ilir (sample)'), seat('Besnik (sample)')]),
  ride('to_home', clock(22, 15), 'Van 2', null, [seat('Dona (sample)'), seat('Lira (sample)')])];
function transport(method, p, b, q) {
  const boss = role(who).perms.includes('transport.manage'), me = sid(ME[who]), self = db.staff.find(s => s.id === me), copy = x => JSON.parse(JSON.stringify(x)), two = n => String(n).padStart(2, '0');
  const dk = t => { const x = new Date(t); return [x.getFullYear(), two(x.getMonth() + 1), two(x.getDate())].join('-'); };
  const place = (s, x) => { if (x.needs_ride && x.pickup.trim().length < 3) fail('Write where the driver should stop.'); if (s) Object.assign(s, { needs_ride: x.needs_ride, pickup: x.pickup.trim() }); return {}; };
  if (p === '/transport/mine') return method === 'PUT' ? place(self, b) : copy({ needs_ride: !!self?.needs_ride, pickup: self?.pickup || '', pin: false,
    rides: db.rides.filter(r => ['planned', 'driving'].includes(r.status) && r.people.some(x => x.id === me)).map(r => ({ direction: r.direction, starts_at: r.starts_at, at: r.at, vehicle: r.vehicle, pickup_time: r.people.find(x => x.id === me).time, driver: r.driver, driver_phone: db.staff.find(s => s.id === r.driver_id)?.phone })) });
  const pm = p.match(/^\/transport\/people\/(\d+)$/);
  if (pm) { has('transport.manage'); return place(db.staff.find(s => s.id == pm[1]), b); }
  if (p === '/transport') { has('transport.view'); const on = q.get('day') || dk(Date.now());
    return copy({ day: on, today: dk(Date.now()), me, rides: db.rides.filter(r => dk(r.starts_at) === on && (boss || r.driver_id === me)).sort((a, z) => (a.starts_at < z.starts_at ? -1 : 1)),
      ...(boss ? { people: db.staff.filter(s => s.active).map(s => ({ id: s.id, name: s.name, needs_ride: !!s.needs_ride, pickup: s.pickup || '', unit: full(s).unit })).sort((a, z) => a.name.localeCompare(z.name)),
        drivers: db.staff.filter(s => s.active && role(s.role_key).unit_kind === 'transport').map(s => ({ id: s.id, name: s.name })), vehicles: [...new Set(db.rides.map(r => r.vehicle))].map(vehicle => ({ vehicle, seats: 8 })) } : {}) }); }
  const [, id, act] = p.match(/^\/rides(?:\/(\d+))?(?:\/(\w+))?$/), r = db.rides.find(x => x.id == id);
  const put = (x, old) => { has('transport.manage'); if (!x.vehicle.trim()) fail('Enter the vehicle.'); if (x.passengers.length > x.seats) fail('There are more passengers than seats.');
    const hit = c => x.passengers.some(y => y.id === c.id), clash = db.rides.find(o => o !== old && o.status !== 'cancelled' && o.direction === x.direction && dk(o.starts_at) === x.day && o.people.some(hit));
    if (clash) fail(`${clash.people.find(hit).name} is already on another ride that day.`);
    const w = db.staff.find(s => s.id === x.driver), people = x.passengers.map((c, i) => ({ ...seat(db.staff.find(s => s.id === c.id).name, c.time || ''), i })).sort((a, z) => (a.time || '99').localeCompare(z.time || '99') || a.i - z.i);
    const next = { direction: x.direction, starts_at: new Date(`${x.day}T${x.time}`).toISOString(), at: x.time, vehicle: x.vehicle.trim(), seats: x.seats, driver_id: w?.id ?? null, driver: w?.name ?? null, people };
    if (old) Object.assign(old, next); else db.rides.push({ id: ++rid, status: 'planned', ...next }); return {}; };
  if (!id || method === 'PUT') return put(b, r);
  if (act === 'copy') { const t = new Date(r.starts_at); return put({ day: b.day, time: `${two(t.getHours())}:${two(t.getMinutes())}`, direction: r.direction, vehicle: r.vehicle, seats: r.seats, driver: r.driver_id, passengers: r.people.map(x => ({ id: x.id, time: x.time })) }); }
  if (act === 'cancel') { has('transport.manage'); r.status = 'cancelled'; return {}; }
  has('transport.drive');
  if (act === 'start') { r.status = 'driving'; if (!r.driver_id) Object.assign(r, { driver_id: me, driver: ME[who] }); return {}; }
  if (act === 'seat') { r.people.find(x => x.id === b.staff).status = b.status; return {}; }
  if (r.people.some(x => x.status === 'booked')) fail('Mark every passenger first: on board or not here.'); r.status = 'done'; return {};
}
function login(root, start) {
  root.innerHTML = `<div class="login"><div class="wrap"><div class="head"><div class="p">P</div><h1>Park &amp; Go<br>staff app</h1></div>
    ${I18n.picker()}
    <p style="margin-bottom:16px;font-weight:600">Choose who you are, to see what each person sees.</p>
    <div class="acts pair">${Object.keys(ME).map(k => `<button class="dark" data-k="${k}">${role(k).name}</button>`).join('')}</div>
    <p style="margin-top:18px">Preview with sample cars, people and prices. Changes disappear when you close or reload the page.</p></div></div>`;
  I18n.bind(() => login(root, start));
  root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { who = b.dataset.k; start(); });
}
window.DEMO = { api, login };
}
