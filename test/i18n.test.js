const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rows } = require('../public/i18n');
const { texts } = require('../scripts/texts');
test('every text in the app is in Albanian and Italian', () => {
  const have = new Set(rows.map(r => r[0]));
  assert.deepEqual([...texts()].filter(([s]) => !have.has(s)).map(([s, f]) => `${f}: ${s}`), []);
});
test('no empty, repeated or broken translations', () => {
  const values = s => [...s.matchAll(/\{\d\}/g)].map(m => m[0]).sort().join();
  assert.deepEqual(rows.filter((r, i) => r.length !== 3 || r.some(x => !x) || rows.findIndex(q => q[0] === r[0]) !== i).map(r => r.join('|')), []);
  // "No parked cars" drops the word on purpose: the open tab already shows it.
  assert.deepEqual(rows.filter(r => !/^No \{0\} cars/.test(r[0]) && (values(r[0]) !== values(r[1]) || values(r[0]) !== values(r[2]))).map(r => r[0]), []);
});
