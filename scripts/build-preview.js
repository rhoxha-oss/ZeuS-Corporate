// Builds preview/: the same screens with sample data and no server.
const fs = require('node:fs'), path = require('node:path');
const at = (...p) => path.join(__dirname, '..', ...p);
const { roles } = require('../db/structure');
fs.mkdirSync(at('preview'), { recursive: true });
for (const f of ['app.js', 'rules.js', 'style.css']) fs.copyFileSync(at('public', f), at('preview', f));
const list = roles.map(([key, name, rank, unit_kind, reports_to, perms]) => ({ key, name, rank, unit_kind, reports_to, perms }));
fs.writeFileSync(at('preview/demo.js'), fs.readFileSync(at('scripts/demo.js'), 'utf8').replace('/*ROLES*/[]', () => JSON.stringify(list)));
fs.writeFileSync(at('preview/index.html'), fs.readFileSync(at('public/index.html'), 'utf8')
  .replace(/<link rel="(manifest|apple-touch-icon)".*\n/g, '')
  .replace('</title>', '</title>\n<meta name="claude:search" content="Phone app preview for airport car park staff. Pick a role, then see free spaces, park cars, take payments, view income and manage staff, using sample data. Yellow airport-sign look with a drawn map of parking spaces. Also called a parking management or business management app.">')
  .replace('<script src="app.js">', '<script src="demo.js"></script>\n<script src="app.js">'));
