const test = require('node:test'), assert = require('assert'), P = require('../src/prezzi.js'), M = require('../src/motore.js');
const vicino = (a, b, t) => assert.ok(Math.abs(a - b) <= t, a + ' invece di ' + b), OG = { prezzo: .382, adesso: 2026.99 };
test('modello: una crescita costante viene ritrovata', () => { const s = {}; for (let a = 2000; a < 2021; a++) s[a] = 10 * 1.03 ** (a - 2000); const m = P.modello(s); vicino(m.crescita, .03, 1e-9); vicino(m.livello(2030), .1 * 1.03 ** 30, 1e-9); });
test('storia: 3,5% l\'anno, come calcolato a parte con numpy', () => { vicino(P.MOD.crescita, .035, .0005); vicino(P.MOD.errore, .0031, .0002); vicino(P.MOD.phi, .26, .01); vicino(P.MOD.livello(2026), .2935, .001); });
test('proiezione: dal picco si scende verso la tendenza, poi si risale; basso < tendenza < alto', () => {
  const r = P.proietta(OG), m = v => v.reduce((a, b) => a + b) / v.length; assert.ok(r.sopra > .3 && r.sopra < .45); assert.ok(r.tendenza[1] < .382 && r.tendenza[24] > .382); assert.ok(m(r.basso) < m(r.tendenza) && m(r.tendenza) < m(r.alto)); assert.deepStrictEqual(P.proietta(OG).basso, r.basso); assert.ok(m(r.inflazione) < m(r.basso)); vicino(r.inflazione[24], .2904 * 1.02 ** 25.99 - .039, .002);
  const b = P.proietta({ ...OG, prezzo: .2 }); assert.ok(b.tendenza[3] > .2, 'chi paga meno della tendenza risale'); vicino(b.tendenza[20], r.tendenza[20], .001);
});
test('prova all\'indietro: la tendenza sbaglia meno del prezzo fermo', () => { for (const f of [2008, 2010, 2012, 2015, 2018]) { const s = Object.fromEntries(Object.entries(P.STORIA).filter(([a]) => a <= f)), m = P.modello(s), n = 2026 - f, veri = Object.entries(P.STORIA).filter(([a]) => a > f).map(x => x[1] / 100), v = veri.reduce((a, b) => a + b) / n, x = Math.log(s[f] / 100 / m.livello(f)); let q = 0; for (let i = 1; i <= n; i++) q += m.livello(f + i) * Math.exp(x * m.phi ** i) / n; const e = q / v - 1; assert.ok(e < -.1 && e > -.2, f + ': ' + e); assert.ok(Math.abs(e) < Math.abs(s[f] / 100 / v - 1)); } });
const L = new Float64Array(M.ORE).fill(.4), pv = Float64Array.from(L, (_, i) => i % 24 > 8 && i % 24 < 17 ? 1 : 0), val = (prezzi, costi = { totale: 5000, manutenzione: 100 }) => M.valuta({ consumi: L, prima: {}, dopo: { pv }, prezzi: { acquisto: .3, vendita: .05, ...prezzi }, costi, fisco: { aliquota: .36 } });
test('curva costante = prezzo fermo; la curva tocca solo l\'energia comprata', () => {
  const a = val({}), b = val({ curva: () => 1 }), c = val({ curva: () => 2 }); a.flussi.forEach((f, i) => vicino(f, b.flussi[i], 1e-9)); vicino(c.dettaglio[0].risparmio - a.dettaglio[0].risparmio, a.dettaglio[0].acquistoBase, 1e-9);
});
test('tassa sull\'autoconsumo: 8 ore da 0,4 kWh al giorno, dal quarto anno; inflazione solo sulle spese', () => {
  const t = val({ tassa: { kwh: .05, da: 4 }, inflazione: .02 }).dettaglio; assert.strictEqual(t[2].tassa, 0); vicino(t[3].tassa, 8 * .4 * 365 * .05, 1); vicino(t[10].manutenzione, 100 * 1.02 ** 10, 1e-9);
});
test('dettaglio: spesa senza, spesa con e saldo tornano; esiti rifanno lo stesso rientro', () => {
  const curva = t => 1.02 ** t, r = val({ curva, tassa: { kwh: .03, da: 2 } }); let s = -r.investimento; r.dettaglio.forEach(d => { s += d.senza - d.con + d.detrazione - d.manutenzione - d.sostituzioni - d.tassa; }); vicino(s, r.cumulato.at(-1), 1e-6);
  const e = P.esiti({ investimento: r.investimento, dettaglio: r.dettaglio, prezzo: .3, futuri: [r.dettaglio.map(d => .3 * curva(d.anno))] }); vicino(e.mezzo, r.rientro, 1e-6); assert.strictEqual(e.quota, 1);
});
test('autosufficienza: sole costante di 8 ore, senza batteria impossibile, con batteria grande bastano il pareggio e le perdite', () => {
  const b = nom => nom ? { nom, dod: 1, resa: .9, pot: 50, vuotoW: 0 } : null, r = M.autosufficienza({ pv1: pv, consumi: L, batteria: b, capacita: [0, 20] });
  vicino(r.pareggio, 1.2, 1e-9); assert.strictEqual(r.isola[0].kwp, null); vicino(r.isola[1].kwp, (.4 * 8 + (.4 * 16 - .01 * 9.6) / .9) / 8, .03);
});
