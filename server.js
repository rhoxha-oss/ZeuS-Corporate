const { pool } = require('./db');
const { issueAll } = require('./invoicing');
const port = process.env.PORT || 3000;
require('./app').listen(port, () => console.log(`Running on http://localhost:${port}`));
// Makes each month's invoices soon after the 1st. Safe to run as often as you like.
const invoices = () => issueAll(pool).catch(e => console.error('Invoices could not be made:', e));
invoices();
setInterval(invoices, 36e5);
