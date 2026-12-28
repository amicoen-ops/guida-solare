const test = require('node:test'), assert = require('assert'), T = require('../src/terzi.js'), M = require('../src/motore.js'), D = require('../dati/dati.json');
const vicino = (a, b, t) => assert.ok(Math.abs(a - b) <= t, a + ' invece di ' + b), meteo = M.caricaMeteo(D.tmy);
test('prestito: rata e interessi della formula classica, TAEG con e senza spese', () => {
  const p = T.piano(10000, .06, 10, 25); vicino(p.rata, 111.0205, 1e-3); vicino(p.totInteressi, 111.0205 * 120 - 10000, .1); vicino(p.residuo[9], 0, 1e-6); vicino(p.pagato.reduce((a, x) => a + x, 0), 13322.46, .1);
  vicino(T.taeg(10000, p.rata, 120), 1.005 ** 12 - 1, 1e-6); assert.ok(T.taeg(9700, p.rata, 120) > .068); vicino(T.piano(1200, 0, 1, 5).rata, 100, 1e-9); assert.strictEqual(T.taeg(1200, 100, 12), 0);
});
test('prestito: il debito e gli interessi tornano con i flussi, importo mai oltre la spesa', () => {
  const f = [-10000, ...Array(25).fill(1200)], x = T.conPrestito({ flussi: f, importo: 5e4, tan: .06, anni: 10, spese: 100 }), S = a => a.reduce((s, v) => s + v, 0);
  assert.strictEqual(x.importo, 10000); assert.strictEqual(x.propri[0], -100); vicino(S(x.propri), S(x.conInteressi), 1e-6); vicino(S(f) - S(x.propri), x.totInteressi + 100, 1e-6); assert.strictEqual(x.anniSotto, 10);
  const z = T.conPrestito({ flussi: f, importo: 0, tan: .06, anni: 10 }); assert.deepStrictEqual(z.propri, f);
});
test('orizzonte: interpolazione anche attraverso il nord', () => {
  const p = [{ az: 90, h: 10 }, { az: 180, h: 0 }, { az: 270, h: 20 }]; vicino(T.orizzonteA(p, 135), 5, 1e-9); vicino(T.orizzonteA(p, 90), 10, 1e-9); vicino(T.orizzonteA(p, 0), 15, 1e-9); assert.strictEqual(T.orizzonteA([], 10), 0);
});
test('orizzonte: libero non toglie nulla, piu\' alto toglie di piu\', resta la luce diffusa', () => {
  const f = { incl: 30, az: 180 }, prof = h => [0, 90, 180, 270].map(az => ({ az, h })), tot = h => { const k = T.fattoreOrizzonte(M, meteo, f, prof(h), 45, 8), pv = M.produzione(meteo, { falde: [{ kwp: 1, ...f }] }).ore; return pv.reduce((a, x, i) => a + x * k[i], 0) / M.somma(pv); };
  assert.strictEqual(tot(0), 1); const a = tot(10), b = tot(25), c = tot(90); assert.ok(1 > a && a > b && b > c && c > .2 && c < .6, [a, b, c].join()); assert.ok(a > .9);
});
test('orientamento migliore: nel nord Italia verso sud, 30-40 gradi', () => {
  const m = T.orientamentoMigliore((incl, az) => M.produzione(meteo, { falde: [{ kwp: 1, incl, az }] }).anno); assert.ok(m.incl >= 30 && m.incl <= 40 && Math.abs(m.az - 180) <= 10, JSON.stringify(m));
});
test('gia\' recuperato: incentivi e spese passate divisi tra gli anni', () => {
  const o = { da: 2020, oggi: 2025, auto: 0, imm: 0, prezzi: { acquisto: .3, vendita: .1 }, spesa: 6000, incassi: 7200, spese: 600 }, r = T.giaRecuperato(o); vicino(r.anni[0].cum, -4900, 1e-6); vicino(r.anni.at(-1).cum, r.avuto - 6000, 1e-6); assert.strictEqual(r.pari, 2025);
});
test('gia\' recuperato: conto a mano su due anni, quota e anno del pareggio', () => {
  const o = { da: 2024, oggi: 2025, auto: 1000, imm: 1000, prezzi: { acquisto: .3, vendita: .1 }, degrado: 0 }; let r = T.giaRecuperato(o); vicino(r.bolletta, .5 * (265 + 110) + 285 + 100, 1e-9); assert.strictEqual(r.quota, null);
  r = T.giaRecuperato({ ...o, spesa: 1000, aliquota: .5 }); vicino(r.avuto, 572.5 + 50, 1e-9); assert.strictEqual(r.pari, null); assert.strictEqual(r.futuro, 2026);
  r = T.giaRecuperato({ ...o, spesa: 500 }); assert.strictEqual(r.pari, 2025); assert.strictEqual(r.manca, 0); assert.ok(T.giaRecuperato({ ...o, ssp: .5 }).bolletta > 572.5);
});
