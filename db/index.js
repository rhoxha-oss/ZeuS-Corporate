const { Pool } = require('pg');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./structure');
const scrypt = promisify(crypto.scrypt);

const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://localhost/business_app' });

// A dropped idle connection must not stop the app; the next request opens a new one.
pool.on('error', e => console.error('Database connection lost:', e.message));

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + (await scrypt(pw, salt, 32)).toString('hex');
}
async function checkPassword(pw, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), await scrypt(pw, Buffer.from(salt, 'hex'), 32));
}
async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally { c.release(); }
}

// Starting prices for the businesses of a location, only where none are set yet.
async function seed(c, loc, kinds) {
  const unit = async k => kinds.includes(k) && (await c.query('select id from units where location_id=$1 and kind=$2', [loc, k])).rows[0]?.id;
  const park = await unit('parking'), wash = await unit('wash'), energy = await unit('energy');
  if (park && !(await c.query('select 1 from parking_rates where unit_id=$1', [park])).rowCount)
    for (const [d, p] of S.rates) await c.query('insert into parking_rates values($1,$2,$3)', [park, d, p]);
  if (wash && !(await c.query('select 1 from wash_types where unit_id=$1', [wash])).rowCount)
    for (const w of S.washTypes) await c.query('insert into wash_types(unit_id,name,price_cents,fleet_cents) values($1,$2,$3,$4)', [wash, ...w]);
  if (energy) await c.query('insert into energy_prices values($1,$2,$3) on conflict do nothing', [energy, ...S.energyPrices]);
}
// Adds businesses to a location. The real spaces, offices and chargers are set later in the app.
async function addUnits(c, loc, kinds) {
  for (const [kind, name] of S.units.filter(u => kinds.includes(u[0])))
    await c.query(`insert into units(location_id,kind,name,live,capacity) values($1,$2,$3,true,$4) on conflict (location_id,name) do nothing`, [loc, kind, name, { parking: 50, offices: 1 }[kind] ?? null]);
  await seed(c, loc, kinds);
}

// Creates tables, businesses and roles. Never overwrites capacity or prices already set in the app.
async function setup() {
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  await tx(async c => {
    const L = S.location;
    await c.query('insert into locations(name,timezone,currency) values($1,$2,$3) on conflict do nothing', [L.name, L.timezone, L.currency]);
    const loc = (await c.query('select id from locations where name=$1', [L.name])).rows[0].id;
    for (const [kind, name, live, cap] of S.units)
      await c.query(`insert into units(location_id,kind,name,live,capacity) values($1,$2,$3,$4,$5)
        on conflict (location_id,name) do update set live=excluded.live, capacity=coalesce(units.capacity,excluded.capacity)`, [loc, kind, name, live, cap]);
    for (const r of S.roles)
      await c.query(`insert into roles(key,name,rank,unit_kind,reports_to,perms) values($1,$2,$3,$4,$5,$6)
        on conflict (key) do update set name=excluded.name, rank=excluded.rank, unit_kind=excluded.unit_kind,
        reports_to=excluded.reports_to, perms=excluded.perms`, r);
    await seed(c, loc, S.units.map(u => u[0]));
    const energy = (await c.query(`select id from units where location_id=$1 and kind='energy'`, [loc])).rows[0].id;
    if (!(await c.query('select 1 from chargers where unit_id=$1', [energy])).rowCount) {
      let n = 0;
      for (const [count, kind, kw] of S.chargers) for (let i = 0; i < count; i++) await c.query('insert into chargers(unit_id,number,kind,kw) values($1,$2,$3,$4)', [energy, ++n, kind, kw]);
    }
  });
}
module.exports = { pool, tx, setup, addUnits, kinds: S.units.map(u => u[0]), hashPassword, checkPassword };
