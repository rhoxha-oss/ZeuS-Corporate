// Finds every text a person can read in the app: words in the screens, and messages from the server.
const fs = require('node:fs'), path = require('node:path'), acorn = require('acorn');
const at = (...p) => path.join(__dirname, '..', ...p);
const ENT = { amp: '&', times: '×', nbsp: ' ' };
const clean = s => s.replace(/&(\w+);/g, (m, k) => ENT[k] || m).replace(/\s+/g, ' ').trim();
// "{0} cars, {1}" keeps only its own numbering, starting at 0.
const number = s => { let n = 0; return s.replace(/\{\}/g, () => `{${n++}}`); };
const readable = s => !/="|^(GET|POST|PUT|PATCH|DELETE|EUR|DC|Enter)$/.test(s) && /\p{L}{2}/u.test(s.replace(/\{\}/g, ''));
function parts(raw) { // raw text or HTML, with {} where a value goes
  const out = [];
  if (/[<>]/.test(raw)) {
    for (const m of raw.matchAll(/(?:placeholder|aria-label)="([^"]*)"/g)) out.push(m[1]);
    raw = raw.replace(/^[^<>]*>/, m => /="|^\{\}[^<]*"/.test(m) ? '' : m.slice(0, -1)).replace(/<[^>]*(>|$)/g, '\n');
  }
  return out.concat(raw.split('\n')).map(clean).filter(readable).map(number);
}
const walk = (n, fn, up = []) => { if (!n || typeof n.type !== 'string') return; fn(n, up); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, fn, [n, ...up])); else if (v && typeof v === 'object') walk(v, fn, [n, ...up]); } };
function texts() {
  const found = new Map(), add = (s, f) => { if (!found.has(s)) found.set(s, f); };
  for (const f of fs.readdirSync(at('public')).filter(f => f.endsWith('.js') && f !== 'i18n.js')) walk(acorn.parse(fs.readFileSync(at('public', f), 'utf8'), { ecmaVersion: 'latest' }), (n, up) => {
    const raw = n.type === 'TemplateLiteral' ? n.quasis.map(q => q.value.cooked).join('{}') : n.type === 'Literal' && typeof n.value === 'string' ? n.value : null;
    if (raw === null) return;
    if (n.type === 'Literal' && raw === 'Enter') return; // the Enter key
    // plain lower-case words without spaces are keys and ids, not text
    if (!/[<>]/.test(raw) && (!/[A-Z]|\s/.test(raw) || /^[#.[/]|querySelector|=>|^\w+-\w+$/.test(raw))) return;
    parts(raw).forEach(s => add(s, f));
  });
  for (const f of ['app.js', 'showroom.js', 'offices.js', 'wash.js', 'energy.js', 'shop.js']) walk(acorn.parse(fs.readFileSync(at(f), 'utf8'), { ecmaVersion: 'latest' }), n => {
    const arg = n.type === 'NewExpression' && n.callee.name === 'Fail' ? n.arguments[1] : null, grab = x => { if (!x) return;
      if (x.type === 'Literal' && typeof x.value === 'string') add(x.value, f); else if (x.type === 'TemplateLiteral') add(number(x.quasis.map(q => q.value.cooked).join('{}')), f);
      else if (x.type === 'ConditionalExpression') { grab(x.consequent); grab(x.alternate); } };
    grab(arg);
    if (n.type === 'CallExpression' && ['int', 'cents'].includes(n.callee.name)) n.arguments.slice(1).forEach(x => { if (x.type === 'Literal' && /^[A-Z].*\.$/.test(x.value)) add(x.value, f); });
  });
  const S = require('../db/structure');
  S.roles.forEach(r => add(r[1], 'structure')); S.units.forEach(u => add(u[1], 'structure')); S.washTypes.forEach(w => add(w[0], 'structure'));
  return found;
}
module.exports = { texts };
if (require.main === module) for (const [s, f] of texts()) console.log(s);
