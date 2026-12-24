// Business rules shared by the server and the phone app.
(function (root) {
  const DAY = 864e5;
  // Every started 24 hours counts as a day.
  const days = (from, to) => Math.max(1, Math.ceil((new Date(to) - new Date(from)) / DAY));
  // Cheapest tier wins, so staying longer never costs less than a shorter stay.
  function price(rates, from, to) {
    const n = days(from, to);
    return { days: n, cents: Math.min(...rates.map(r => Math.max(n, r.min_days) * r.day_cents)) };
  }
  const cleanPlate = s => String(s || '').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 12);
  function cleanPhone(s) {
    const p = String(s || '').replace(/[\s().-]/g, '').replace(/^00/, '+');
    return /^\+\d{8,15}$/.test(p) ? p : '';
  }
  // Everything that must be ready before a sold car leaves the showroom.
  const PAPERS = [['contract', 'Contract signed'], ['id', 'Customer ID checked'], ['invoice', 'Invoice given'], ['ownership', 'Ownership transferred'], ['insurance', 'Insurance ready']];
  const FUELS = ['Diesel', 'Petrol', 'Hybrid', 'Electric', 'LPG'];
  const BODIES = ['Hatchback', 'Sedan', 'SUV', 'Van'];
  const COLORS = { Black: '#26282b', White: '#f7f7f4', Silver: '#b4b9be', Grey: '#6d7378', Blue: '#1f5fae', Red: '#c4210f', Green: '#2f6b46', Brown: '#74503a' };
  // Energy in watt-hours, price in thousandths of a euro per kWh, answer in cents.
  const chargeCents = (wh, mills) => Math.round(wh * mills / 10000);
  const api = { chargeCents, PAPERS, FUELS, BODIES, COLORS, days, price, cleanPlate, cleanPhone };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
