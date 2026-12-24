// Builds preview/: the same screens with sample data and no server.
const fs = require('node:fs'), path = require('node:path');
const at = (...p) => path.join(__dirname, '..', ...p);
const { roles } = require('../db/structure');
fs.mkdirSync(at('preview'), { recursive: true });
for (const f of ['i18n.js', 'app.js', 'showroom.js', 'offices.js', 'wash.js', 'energy.js', 'shop.js', 'maintenance.js', 'transport.js', 'rules.js', 'style.css']) fs.copyFileSync(at('public', f), at('preview', f));
const list = roles.map(([key, name, rank, unit_kind, reports_to, perms]) => ({ key, name, rank, unit_kind, reports_to, perms }));
fs.writeFileSync(at('preview/demo.js'), fs.readFileSync(at('scripts/demo.js'), 'utf8').replace('/*ROLES*/[]', () => JSON.stringify(list)));
fs.writeFileSync(at('preview/index.html'), fs.readFileSync(at('public/index.html'), 'utf8')
  .replace(/<link rel="(manifest|apple-touch-icon)".*\n/g, '')
  .replace('</title>', '</title>\n<meta name="claude:search" content="Phone app preview for airport car park, showroom, rental office, car wash, EV charging, shop, maintenance and transport staff. Pick a role, then see free spaces, park cars, take payments, sell showroom cars, tick off sale papers, invoice office tenants, run the car wash queue, EV chargers and shop till, report and fix problems, plan staff rides, view income and profit, and manage staff, using sample data. Yellow airport-sign look with drawn parking spaces, offices and cars.">')
  .replace('<script src="showroom.js">', '<script src="demo.js"></script>\n<script src="showroom.js">'));
