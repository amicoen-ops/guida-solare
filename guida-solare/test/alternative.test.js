const test = require('node:test'), assert = require('assert'), Q = require('../src/alternative.js'), K = require('../src/computo.js'), M = require('../src/motore.js');
const vicino = (a, b, t) => assert.ok(Math.abs(a - b) <= t, a + ' invece di ' + b);
test('ottimizzatori: senza ombre fanno perdere, con il 13% di ombre la perdita scende a circa 8,3%', () => {
  vicino(Q.guadagno({}), -.01, 1e-9); vicino(1 - (1 - .13) * (1 + Q.guadagno({ ombre: .13, perse: 0 })), .0832, .0002);
  assert.ok(Q.guadagno({ ombre: .02 }) < 0 && Q.guadagno({ ombre: .2 }) > .07); assert.ok(Q.guadagno({ ombre: .1, quota: .3 }) > Q.guadagno({ ombre: .1 }));
});
test('ottimizzatori: con ombre leggere o medie il guadagno resta entro il 3% indicato da IEA PVPS', () => { for (const o of [0, .02, .05, .08]) assert.ok(Math.abs(Q.guadagno({ ombre: o })) < .03); });
test('orientamenti diversi: solo ottimizzando tutti i moduli si recupera la perdita', () => { vicino(Q.guadagno({ perdOrient: .15, perse: 0 }), 1 / .85 - 1, 1e-9); vicino(Q.guadagno({ perdOrient: .15, perse: 0, risolve: false }), 0, 1e-9); });
test('soglia di ombre: inversa del guadagno', () => { const x = Q.sogliaOmbre(.03, { quota: 1 }); vicino(Q.guadagno({ ombre: x }), .03, .002); assert.strictEqual(Q.sogliaOmbre(9, {}), null); });
test('stringa mista: conti a mano', () => {
  let r = Q.stringaMista([4], [4], .5, .5); vicino(r.perdita, 0, 1e-12);           // uguali: niente perdita
  r = Q.stringaMista([4], [1], .5, .5); vicino(r.perdita, .2, 1e-12);               // la debole esclusa: 4 su 5
  r = Q.stringaMista([4], [3], .5, .5); vicino(r.perdita, 1 / 7, 1e-12);            // tutti alla corrente debole: 6 su 7
  r = Q.stringaMista([0], [0], .5, .5); assert.strictEqual(r.k[0], 1);
});
test('Bluetti: numero di batterie, prezzo del kit e potenza', () => {
  let b = Q.bluetti('ep760', 5); assert.strictEqual(b.n, 1); assert.strictEqual(b.prezzo, 8087); b = Q.bluetti('ep760', 10); assert.strictEqual(b.prezzo, 10987); vicino(b.nom, 9.92, 1e-9);
  assert.strictEqual(Q.bluetti('ep600', 10).prezzo, 8087); assert.strictEqual(Q.bluetti('ep760', 60).n, 4); assert.strictEqual(Q.bluetti('ep2000', 15).prezzo, 10397);
});
test('computo: gli ottimizzatori aggiungono le loro righe e il totale torna', () => {
  const o = { kwp: 4.5, lDc: 15, lAc: 15, tetto: 'tegole', ricarico: .276 }, a = K.computo(o), b = K.computo({ ...o, ottim: { tipo: 'tigo', n: 10 } }), x = K.ottimizzatori(o, 'tigo', 10);
  vicino(b.totale - a.totale, x.totale, 1e-6); vicino(x.totale, (420 + 2.5 * 28) * 1.276 * 1.1, 1e-6); assert.ok(K.computo({ ...o, ottim: { tipo: 'se', n: 10 } }).righe.some(r => /SolarEdge/.test(r.voce)));
});
test('contributo: abbassa la spesa e la parte detraibile', () => {
  const pv = new Float64Array(M.ORE).fill(.5), c = new Float64Array(M.ORE).fill(.4), v = k => M.valuta({ consumi: c, prima: {}, dopo: { pv }, prezzi: { acquisto: .3, vendita: .05 }, costi: { totale: 1e4, contributo: k }, fisco: { aliquota: .5 } });
  assert.strictEqual(v(2000).investimento, 8000); assert.strictEqual(v(2000).detrazioneAnnua, 400); assert.ok(v(2000).rientro < v(0).rientro);
});
test('curva di carico con un giorno per riga: 96 quarti d’ora, 24 ore, celle vuote', () => {
  const giorni = []; for (let i = 0; i < 365; i++) giorni.push(new Date(Date.UTC(2025, 0, 1 + i))); const dd = d => [String(d.getUTCDate()).padStart(2, '0'), String(d.getUTCMonth() + 1).padStart(2, '0'), d.getUTCFullYear()].join('/');
  const f = ['POD;IT001E00000000', 'Giorno;' + Array(96).fill('q').join(';'), ...giorni.map((d, i) => dd(d) + ';' + Array.from({ length: 96 }, (_, q) => i === 5 && q === 8 ? '' : '0,1').join(';'))].join('\n');
  let r = M.leggiConsumi(f); vicino(r.annuo, 3504, .01); vicino(r.ore[5 * 24 + 2], .4, 1e-9);
  r = M.leggiConsumi(giorni.map(d => dd(d) + ';' + Array(24).fill('0,4').join(';')).join('\r\n')); vicino(r.annuo, 3504, .01);
  r = M.leggiConsumi(giorni.map(d => 'IT001E1;' + dd(d).split('/').reverse().join('') + ';' + Array(96).fill('0.1').join(';')).join('\n')); vicino(r.annuo, 3504, .01);
});
