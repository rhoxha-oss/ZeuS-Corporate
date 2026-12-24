// First run: OWNER_NAME="..." OWNER_PHONE="+355..." OWNER_PASSWORD="..." npm run setup
const { pool, setup, hashPassword } = require('../db');
const { cleanPhone } = require('../public/rules');
(async () => {
  await setup();
  const { OWNER_NAME, OWNER_PHONE, OWNER_PASSWORD } = process.env;
  const has = (await pool.query(`select 1 from staff where role_key='ceo'`)).rowCount;
  if (has) console.log('Database updated. The CEO account already exists.');
  else {
    if (!OWNER_NAME || !cleanPhone(OWNER_PHONE) || (OWNER_PASSWORD || '').length < 8)
      throw new Error('Set OWNER_NAME, OWNER_PHONE (with country code) and OWNER_PASSWORD (8+ characters) to create the CEO account.');
    await pool.query(`insert into staff(name,phone,password_hash,must_change,role_key) values($1,$2,$3,false,'ceo')`,
      [OWNER_NAME, cleanPhone(OWNER_PHONE), await hashPassword(OWNER_PASSWORD)]);
    console.log('Database ready. CEO account created.');
  }
  await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
