const test = require('node:test'), assert = require('assert'), C = require('../src/computo.js');
const base = { lDc: 15, lAc: 15, tetto: 'tegole' };
test('stringhe: caso di riferimento del metodo (Voc a -10 = 54,48 V; min 5, max 10)', () => {
  const m = { voc: 50.26, vmp: 42.57, bVoc: -0.24, gP: -0.34 }, r = C.stringhe(10, { vMax: 600, mpptMin: 160, mpptMax: 480, nMppt: 2 }, m);
  assert.ok(Math.abs(r.vocF - 54.482) < 0.01); assert.ok(Math.abs(r.vmpC - 36.06) < 0.01); assert.strictEqual(r.nMin, 5); assert.strictEqual(r.nMax, 10); assert.deepStrictEqual(r.lista, [10]);
});
test('impianto della scuola: 30 moduli da 350 W in 2 stringhe da 15, cavo DC da 4 o 6 mm²', () => {
  const d = C.dimensiona({ kwp: 10.5, lDc: 20, lAc: 80, cdtAc: 2, fasi: 3, pInv: 10, file: 2, tetto: 'piano', modulo: { wp: 350, voc: 40.7, vmp: 33.9, isc: 10.94, imp: 10.33, bVoc: -.28, gP: -.37, larg: 1.048, alt: 1.73 }, inverter: { vMax: 1000, mpptMin: 160, mpptMax: 900, nMppt: 2 } });
  assert.strictEqual(d.n, 30); assert.deepStrictEqual(d.st.lista, [15, 15]); assert.ok(d.dc.sezione <= 6);
  assert.ok(Math.abs(d.ib - 14.43) < 0.01); assert.ok(d.ac.cdt <= 2 && d.ac.sezione === 6, 'stessa sezione dello schema: ' + d.ac.sezione);
  assert.ok(Math.abs(d.lato - 15.7) < 0.5, 'fila da 15 moduli: ' + d.lato);
});
test('schema SMART 5,4 kWp / 5 kW: interruttore da 25 A e cavo AC da 6 mm² come nello schema', () => {
  const d = C.dimensiona({ ...base, kwp: 5.4, pInv: 5, modulo: { wp: 360 } }); assert.strictEqual(d.n, 15); assert.strictEqual(d.In, 25); assert.strictEqual(d.ac.sezione, 6);
});
test('caduta di tensione AC: 6 kW mono, 20 m, 6 mm² circa 2%', () => {
  const d = C.dimensiona({ ...base, kwp: 6.3, pInv: 6, lAc: 20, cdtAc: 3 }); assert.strictEqual(d.In, 32);
  const cdt6 = 2 * 20 * d.ib * 3.78 / 1000 / 230 * 100; assert.ok(Math.abs(cdt6 - 1.715) < .01);
});
test('Ib <= In <= Iz, 1,25 Isc <= Iz, cadute nei limiti e tensioni sicure da 1 a 40 kWp', () => {
  for (let k = 1; k <= 40; k += .45) for (const [a, b] of [[5, 5], [15, 15], [30, 40]]) {
    const d = C.dimensiona({ ...base, kwp: k, lDc: a, lAc: b }); if (!d) continue;
    assert.strictEqual(d.st.lista.reduce((x, y) => x + y, 0), d.n); assert.strictEqual(d.righe.reduce((x, y) => x + y, 0), d.n);
    if (d.st.ok) assert.ok(d.st.vocStringa <= d.inv.vMax && d.st.vmpStringa >= d.inv.mpptMin);
    if (d.dc.ok) assert.ok(d.dc.portata >= 1.25 * d.mod.isc && d.dc.cdt <= 1); if (d.ac.ok) assert.ok(d.In >= d.ib && d.ac.portata >= d.In && d.ac.cdt <= 1.5);
  }
});
test('struttura: 10 moduli in 2 file, conti a mano', () => {
  const d = C.dimensiona({ ...base, kwp: 4.5, file: 2 });      // fila: 5*1,134+4*0,02+0,2 = 5,95 m; staffe 2*(ceil(5,55)+1)=14
  assert.strictEqual(d.staffe, 28); assert.ok(Math.abs(d.binari - 23.8) < 1e-9); assert.strictEqual(d.giunti, 4); assert.strictEqual(d.centrali, 16); assert.strictEqual(d.terminali, 8);
});
test('totali: somma righe + 27,6% + IVA 10%; ore e prezzi dell’utente valgono', () => {
  const c = C.computo({ ...base, kwp: 4.5 }), s = c.righe.reduce((a, x) => a + x.q * x.pu, 0);
  assert.ok(Math.abs(c.totale - s * 1.276 * 1.1) < 1e-6); const e = C.computo({ ...base, kwp: 4.5, ore: 50, prezzi: { modulo: 0 } });
  assert.ok(Math.abs(e.righe.filter(x => x.un === 'ore').reduce((a, x) => a + x.q, 0) - 50) < 1e-9); assert.strictEqual(e.righe[0].tot, 0);
  assert.ok(c.ore / 4.5 > 4 && c.ore / 4.5 < 8.5, 'ore per kWp: ' + c.ore / 4.5);
});
test('fine vita: 10 moduli su tegole, a mano', () => {
  const x = require('../src/computo.js').fineVita({ n: 10, tetto: 'tegole', costoOra: 28 }), k = 1.276 * 1.1; assert.ok(Math.abs(x.smonta - ((8 + 7.5) * 28 + 600) * k) < 1e-6); assert.ok(Math.abs(x.rimonta - (800 + 7.5 * 28) * k) < 1e-6);
});
