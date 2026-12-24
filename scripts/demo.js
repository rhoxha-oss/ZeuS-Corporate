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
pays.forEach(([cash, card], i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); db.pays.push({ day: d.toDateString(), by: 'Arta (sample)', cash: cash * 100, card: card * 100 }); });
const U = [['parking', 'Parking', true], ['offices', 'Rental offices'], ['energy', 'Solar and EV charging'], ['wash', 'Car wash'], ['shop', 'Tobacco shop'], ['showroom', 'Car showroom'], ['maintenance', 'Maintenance']];
const ROLES = /*ROLES*/[];
const role = k => ROLES.find(r => r.key === k);
[['Sample manager', 'location_manager'], ['Genti (sample)', 'parking_manager'], ['Arta (sample)', 'parking_cashier'], ['Ilir (sample)', 'gate_attendant'], ['Mira (sample)', 'wash_supervisor'], ['Sokol (sample)', 'electrician']]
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
const ME = { ceo: 'Owner (sample)', parking_manager: 'Genti (sample)', parking_cashier: 'Arta (sample)', gate_attendant: 'Ilir (sample)', wash_supervisor: 'Mira (sample)' };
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
      income_today: role(who).perms.includes('money.view') ? db.pays.filter(x => today(x.day)).reduce((a, x) => a + x.cash + x.card, 0) : undefined }; }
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
    s.status = 'left'; s.left_at = now.toISOString(); db.pays.push({ day: now.toDateString(), by: ME[who], cash: b.method === 'cash' ? c : 0, card: b.method === 'card' ? c : 0 }); return {}; }
  if (p === '/money') { has('money.view'); const add = l => l.reduce((a, x) => ({ cash: a.cash + x.cash, card: a.card + x.card }), { cash: 0, card: 0 });
    const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { day: [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'), ...add(db.pays.filter(x => x.day === d.toDateString())) }; });
    const t = db.pays.filter(x => today(x.day)); return { currency: 'EUR', week, people: [...new Set(t.map(x => x.by))].map(name => ({ name, ...add(t.filter(x => x.by === name)) })) }; }
  has('staff.manage');
  if (p === '/roles') return ROLES.filter(seen);
  if (p === '/staff' && method === 'GET') return db.staff.filter(s => seen(role(s.role_key))).map(full).sort((a, z) => z.active - a.active || a.rank - z.rank);
  if (p === '/staff') { const ph = Rules.cleanPhone(b.phone); if (!ph) fail('Enter the phone number with its country code, like +355 69 123 4567.'); if (db.staff.some(s => Rules.cleanPhone(s.phone) === ph)) fail('Someone already uses this phone number.');
    db.staff.push({ id: db.staff.length + 1, name: b.name, phone: ph, role_key: b.role, active: true }); return {}; }
  if (m) { db.staff.find(s => s.id == m[2]).active = b.active; return {}; }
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
