// The airport location: its businesses and staff roles. Safe to edit and re-run with `npm run setup`.
const location = { name: 'Airport Park & Go', timezone: 'Europe/Tirane', currency: 'EUR' };

// [kind, name, live, capacity: parking spaces or number of offices]
const units = [
  ['parking', 'Parking', true, 120],
  ['offices', 'Rental offices', true, 12],
  ['energy', 'Solar and EV charging', true, null],
  ['wash', 'Car wash', true, null],
  ['shop', 'Tobacco shop', true, null],
  ['showroom', 'Car showroom', true, null],
  ['maintenance', 'Maintenance', true, null],
  ['transport', 'Staff transport', true, null],
];

const P = { view: 'parking.view', gate: 'parking.gate', pay: 'parking.pay', refund: 'parking.refund', setup: 'parking.setup', money: 'money.view', staff: 'staff.manage' };
const C = { view: 'showroom.view', sell: 'showroom.sell', papers: 'showroom.papers', cost: 'showroom.cost', manage: 'showroom.manage' };
const O = { view: 'offices.view', pay: 'offices.pay', manage: 'offices.manage' };
const W = { view: 'wash.view', work: 'wash.work', pay: 'wash.pay', manage: 'wash.manage' };
const E = { view: 'energy.view', serve: 'energy.serve', fix: 'energy.fix', manage: 'energy.manage' };
const S = { view: 'shop.view', sell: 'shop.sell', cost: 'shop.cost', counts: 'shop.counts', manage: 'shop.manage' };
const M = { view: 'maintenance.view', work: 'maintenance.work', manage: 'maintenance.manage' };
const T = { view: 'transport.view', drive: 'transport.drive', manage: 'transport.manage' };
const parkingAll = Object.values(P);
const showroomAll = [...Object.values(C), P.money, P.staff];
const all = [...new Set([...parkingAll, ...showroomAll, ...Object.values(O), ...Object.values(W), ...Object.values(E), ...Object.values(S), ...Object.values(M), ...Object.values(T)])];
// [key, name, rank, unit kind, reports to, permissions]
const roles = [
  ['ceo', 'CEO', 0, null, null, [...all, 'locations.manage']],
  ['finance_head', 'Head of finance', 10, null, 'ceo', [P.view, P.money, C.view, C.cost, O.view, O.pay, W.view, E.view, S.view, S.cost, S.counts, M.view]],
  ['hr_head', 'Head of HR', 10, null, 'ceo', [P.staff]],
  ['location_manager', 'Location manager', 20, null, 'ceo', all],
  ['parking_manager', 'Parking manager', 30, 'parking', 'location_manager', parkingAll],
  ['parking_supervisor', 'Parking shift supervisor', 40, 'parking', 'parking_manager', [P.view, P.gate, P.pay]],
  ['parking_cashier', 'Parking cashier', 50, 'parking', 'parking_supervisor', [P.view, P.gate, P.pay]],
  ['gate_attendant', 'Gate attendant', 50, 'parking', 'parking_supervisor', [P.view, P.gate]],
  ['shuttle_driver', 'Shuttle driver', 50, 'parking', 'parking_supervisor', [P.view]],
  ['property_manager', 'Property manager', 30, 'offices', 'location_manager', [...Object.values(O), P.money, P.staff]],
  ['billing_officer', 'Contracts and billing officer', 50, 'offices', 'property_manager', [O.view, O.pay]],
  ['energy_manager', 'Energy manager', 30, 'energy', 'location_manager', [...Object.values(E), P.money, P.staff]],
  ['energy_shift', 'EV charging shift supervisor', 40, 'energy', 'energy_manager', [E.view, E.serve, E.fix]],
  ['charger_technician', 'Charger technician', 50, 'energy', 'energy_shift', [E.view, E.fix]],
  ['charger_support', 'Customer support', 50, 'energy', 'energy_shift', [E.view, E.serve]],
  ['wash_supervisor', 'Car wash manager', 30, 'wash', 'location_manager', [...Object.values(W), P.money, P.staff]],
  ['wash_shift', 'Car wash shift supervisor', 40, 'wash', 'wash_supervisor', [W.view, W.work, W.pay]],
  ['washer', 'Washer', 50, 'wash', 'wash_shift', [W.view, W.work]],
  ['wash_cashier', 'Car wash cashier', 50, 'wash', 'wash_shift', [W.view, W.pay]],
  ['shop_manager', 'Shop manager', 30, 'shop', 'location_manager', [...Object.values(S), P.money, P.staff]],
  ['shop_shift', 'Shop shift supervisor', 40, 'shop', 'shop_manager', [S.view, S.sell, S.counts]],
  ['shop_seller', 'Shop seller', 50, 'shop', 'shop_shift', [S.view, S.sell]],
  ['sales_manager', 'Sales manager', 30, 'showroom', 'location_manager', showroomAll],
  ['salesperson', 'Salesperson', 50, 'showroom', 'sales_manager', [C.view, C.sell]],
  ['paperwork_officer', 'Paperwork officer', 50, 'showroom', 'sales_manager', [C.view, C.papers]],
  ['maintenance_manager', 'Maintenance manager', 30, 'maintenance', 'location_manager', [...Object.values(M), P.staff]],
  ['transport_manager', 'Transport coordinator', 30, 'transport', 'location_manager', [...Object.values(T), P.staff]],
  ['staff_driver', 'Staff driver', 50, 'transport', 'transport_manager', [T.view, T.drive]],
  ['mechanic', 'Mechanic', 50, 'maintenance', 'maintenance_manager', [M.view, M.work]],
  ['electrician', 'Electrician', 50, 'maintenance', 'maintenance_manager', [M.view, M.work]],
  ['cleaner', 'Cleaner', 50, 'maintenance', 'maintenance_manager', [M.view, M.work]],
];

// Placeholder prices: [from this many days, cents per day]. Managers change them in the app.
const rates = [[1, 1000], [4, 800], [8, 600]];

// Placeholder car wash prices: [name, normal cents, rental company cents].
const washTypes = [['Outside only', 500, 400], ['Inside and outside', 1000, 800], ['Full clean', 2500, 2000]];

// Placeholder chargers [how many, AC normal or DC fast, kW] and prices in thousandths of a euro per kWh.
const chargers = [[20, 'AC', 22], [5, 'DC', 60]];
const energyPrices = [350, 550];

module.exports = { chargers, energyPrices, location, units, roles, rates, washTypes };
