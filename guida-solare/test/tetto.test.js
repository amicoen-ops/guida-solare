const test = require('node:test'), assert = require('assert'), T = require('../src/tetto.js'), G = require('../src/luogo.js');
const trenta = { margine: .3 }, vicino = (a, b, t) => assert.ok(Math.abs(a - b) <= t, a + ' invece di ' + b), m = { alt: 1.762, larg: 1.134 };
test('falda 10 x 5 m: 2 file da 8 in verticale, 3 file da 5 in orizzontale', () => {
  const v = T.disposizione({ largo: 10, prof: 5, ...trenta, ...m, verso: 'v' }); assert.deepStrictEqual(v.righe, [8, 8]);          // (9,4+0,02)/1,154 = 8,16; (4,4+0,02)/1,782 = 2,48
  const o = T.disposizione({ largo: 10, prof: 5, ...trenta, ...m, verso: 'o' }); assert.deepStrictEqual(o.righe, [5, 5, 5]);      // (9,42)/1,782 = 5,29; 4,42/1,154 = 3,83
  assert.strictEqual(T.disposizione({ largo: 10, prof: 5, ...trenta, ...m }).n, 16);
});
test('misura esatta: due moduli entrano a filo, un centimetro in meno no', () => {
  const l = 2 * 1.134 + .02 + .6, h = 1.762 + .6; assert.strictEqual(T.disposizione({ largo: l, prof: h, ...trenta, ...m, verso: 'v' }).n, 2); assert.strictEqual(T.disposizione({ largo: l - .01, prof: h, ...trenta, ...m, verso: 'v' }).n, 1); assert.strictEqual(T.disposizione({ largo: l, prof: h - .01, ...trenta, ...m, verso: 'v' }).n, 0);
});
test('nessun modulo esce dai bordi e nessuno si sovrappone, anche su trapezio e triangolo', () => {
  for (const colmo of [10, 5, 0]) for (const verso of ['v', 'o']) { const d = T.disposizione({ largo: 10, prof: 6, colmo, ...trenta, ...m, verso }), k = (10 - colmo) / 2 / 6, q = Math.hypot(1, k); assert.ok(d.n > 0);
    for (const x of d.moduli) { const y = x.y + x.h; assert.ok(x.y >= .3 - 1e-9 && y <= 5.7 + 1e-9); assert.ok((x.x - k * y) / q >= .3 - 1e-6, 'sinistra'); assert.ok((10 - k * y - x.x - x.w) / q >= .3 - 1e-6, 'destra'); }
    d.moduli.forEach((a, i) => d.moduli.slice(i + 1).forEach(b => assert.ok(a.x + a.w <= b.x + 1e-9 || b.x + b.w <= a.x + 1e-9 || a.y + a.h <= b.y + 1e-9 || b.y + b.h <= a.y + 1e-9))); }
  const n = c => T.disposizione({ largo: 10, prof: 6, colmo: c, ...trenta, ...m }).n; assert.ok(n(10) > n(5) && n(5) > n(0)); vicino(T.disposizione({ largo: 10, prof: 6, colmo: 0, ...m }).superficie, 30, 1e-9);
});
test('mappa: 4,33 m in pianta a 30 gradi sono 5 m di falda', () => vicino(T.lunghezzaFalda(4.330127, 30), 5, 1e-5));
test('tetto piano: spazio tra le file vicino al coefficiente del corso (2,6 volte l\'altezza a 30 gradi)', () => {
  const h = Math.sin(Math.PI / 6); vicino(T.spazioFile(1, 30, 45) / h, 2.6, .15); assert.ok(T.spazioFile(1, 30, 38) < T.spazioFile(1, 30, 46)); vicino(T.spazioFile(1, 0, 45), 0, 1e-9);
  const p = (i) => T.disposizione({ largo: 12, prof: 10, piano: true, incl: i, lat: 45, ...m }); assert.ok(p(10).n > p(30).n); assert.strictEqual(p(10).margine, .6);
});
test('moduli tolti per camini e lucernari, indici fuori scala ignorati, dati mancanti', () => {
  const d = T.disposizione({ largo: 10, prof: 5, ...trenta, ...m, tolti: [0, 3, 3, 99, -1] }); assert.strictEqual(d.netti, 14); assert.strictEqual(T.disposizione({ largo: 0, prof: 5, ...m }), null); assert.strictEqual(T.disposizione({ largo: 1, prof: 1, ...m }).n, 0);
});
test('confronto dei moduli: il limite vale solo quando lo spazio manca davvero', () => {
  const fs = require('fs'), A = G.carica(require('../dati/comuni.json')), c = A.rif, b = { c, rif: c, cella: Array(12).fill(30), mesi: Array(12).fill(1), resa: 1300, valore: .15, kwp: 4.5, incl: 30 };
  const largo = G.confrontaModuli({ ...b, quanti: () => 40 }), stretto = G.confrontaModuli({ ...b, quanti: () => 6 }); assert.strictEqual(largo.stretto, false); assert.strictEqual(stretto.stretto, true); assert.ok(stretto.righe.every(x => x.n === 6));
});
test('bordo della falda: si calcola a 50 cm, e a 30 cm non entrano mai meno moduli', () => {
  const d = T.disposizione({ largo: 10, prof: 5, ...m }); assert.strictEqual(d.margine, .5); assert.strictEqual(d.n, 15); assert.strictEqual(d.verso, 'o');      // verticale 7 x 2 = 14, orizzontale 5 x 3 = 15
  for (let l = 3; l < 14; l += .7) for (let p = 2; p < 8; p += .6) assert.ok(T.disposizione({ largo: l, prof: p, ...m, margine: T.MARGINE.faldaMin }).n >= T.disposizione({ largo: l, prof: p, ...m }).n);
});
