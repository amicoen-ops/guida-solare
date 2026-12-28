const { test } = require('node:test'), assert = require('node:assert'), C = require('../src/cer.js');
const vicino = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} invece di ${b}`);
test('dati ufficiali 2025: 129 €/MWh pagati alle CER, circa 40 € per kW', () => { vicino(C.MEDIA, .12925, 5e-5); vicino(C.PER_KW, 39.88, .01); vicino(C.kWMembro, 8.01, .01); });
test('la media pagata sta tra il minimo e il massimo di legge', () => { for (const r of ['Piemonte', 'Lazio', 'Sicilia']) { const l = C.limiti(r); assert.ok(l.min < C.MEDIA && l.max > .127, r); } vicino(C.limiti('Piemonte').max, .1419); vicino(C.limiti('Campania').min, .0919); });
test('conta solo il consumo nelle ore di sole', () => { const p = [1, 1, 1, 1], s = [0, .05, .5, 0]; vicino(C.diGiorno(p, s, 8), .4 + 1); });
test('membro: a mano', () => {
  const x = C.membro({ prelievo: [1000, 1000], sole: [1e6, 0], immissione: 2000, usata: .5, quota: .5, valore: .1, quotaAnnua: 10 }); vicino(x.consumo, 50); vicino(x.produzione, 50); vicino(x.anno, 90);
  vicino(C.membro({ prelievo: [0], sole: [0], immissione: 1000, usata: 1, quota: 1, incentivato: false }).produzione, 11.9);
});
test('il contributo dura 20 anni e non tocca la spesa iniziale', () => { const f = C.aggiungi(Array(26).fill(0), 10); assert.strictEqual(f[0], 0); assert.strictEqual(f[20], 10); assert.strictEqual(f[21], 0); });
test('corrispettivo GSE', () => { assert.deepStrictEqual([3, 4.5, 20, 100, 1000].map(C.costoGse), [0, 15, 15, 95, 995]); });
