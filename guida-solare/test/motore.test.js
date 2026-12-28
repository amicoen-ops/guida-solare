const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const M = require('../src/motore.js'), D = JSON.parse(fs.readFileSync(path.join(__dirname, '../dati/dati.json')));
const meteo = M.caricaMeteo(D.tmy), vicino = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m || ''} ${a} atteso ${b} ±${t}`);
const prof = (r, c) => M.b64u16(D.profili[r][c]);

test('irraggiamento isotropo (pvlib)', () => {
  const r = M.irraggiamentoIsotropo({ dni: 600, ghi: 500, dhi: 180, zenit: 50, azSole: 210, incl: 30, azPiano: 180 });
  vicino(r.aoi, 27.330, 0.001); vicino(r.diretta, 533.03, 0.01); vicino(r.diffusa, 167.94, 0.01); vicino(r.riflessa, 6.70, 0.01); vicino(r.totale, 707.67, 0.01);
});
test('temperatura di cella e potenza (pvlib)', () => {
  vicino(M.temperaturaCella(800, 20, 1), 44.17, 0.01); vicino(M.potenzaHuld(800, 50, 5000), 3547.1, 0.1); vicino(M.potenzaHuld(200, 25, 5000), 922.9, 0.1); vicino(M.potenzaLineare(800, 50, 5000, -0.0035), 3650, 0.01);
});
test('perdite composte (PVWatts)', () => vicino(M.perditeComposte([.02, .03, 0, .02, .02, .005, .015, .01, 0, .03]), 0.14076, 1e-5));
test('produzione orizzontale uguale a PVGIS mese per mese', () => {
  const p = M.produzione(meteo, { falde: [{ kwp: 1, incl: 0, az: 180 }] });
  vicino(p.anno, 1125.46, 6); p.mesi.forEach((x, m) => vicino(x, M.PVGIS_ORIZZ[m], 1.5, 'mese ' + m));
});
test('orientamenti: rapporti vicini a quelli PVGIS di Pisa', () => {
  const e = az => M.produzione(meteo, { falde: [{ kwp: 1, incl: 30, az }] }).anno, s = e(180);
  vicino(e(90) / s, 1112.9 / 1400.1, 0.04, 'est'); vicino(e(270) / s, 1133.2 / 1400.1, 0.04, 'ovest'); vicino(e(0) / s, 777.9 / 1400.1, 0.05, 'nord');
});
test('batteria: caso a 6 ore calcolato a mano', () => {
  const r = M.simula([0, 1, 3, 4, 1, 0], [.5, .5, 1, 1, 2, 3], { nom: 5, dod: .9, resa: .9, pot: 2, vuotoW: 0 }, { unGiro: true, serie: true });
  vicino(r.prelievo, 1.5, 1e-9); vicino(r.immissione, 1, 1e-9); vicino(r.autoconsumo, 0.8889, 1e-4); vicino(r.autosufficienza, 0.8125, 1e-9);
  [0, .4743, 2.3717, 4.2691, 3.2150, 1.1068].forEach((x, i) => vicino(r.serie.stato[i], x, 1e-4));
});
test('batteria: bilanci energetici su un anno, per ogni tecnologia', () => {
  const pv = M.produzione(meteo, { falde: [{ kwp: 6, incl: 30, az: 180 }] }).ore, L = M.consumi({ profilo: prof('Piemonte', '3 kW'), annuo: 3500 });
  vicino(M.somma(L), 3500, 1e-6);
  for (const b of Object.values(M.BATTERIE)) {
    const r = M.simula(pv, L, { ...b, nom: 10, pot: 10 * b.cPot });
    vicino(r.pv, r.diretto + r.carica + r.immissione, 1e-6); vicino(r.carico + r.vuoto, r.diretto + r.scarica + r.prelievo, 1e-6);
    vicino(r.carica * r.eta - r.scarica / r.eta, r.deltaS, 1e-6); vicino(r.deltaS, 0, 1e-5);
    assert.ok(r.efficienzaReale < b.resa);
  }
});
/* Studio tedesco (Weniger, HTW Berlin 2014): 30% senza batteria, 59% con 1 kWh utile per MWh. Clima e consumi italiani danno valori un po' piu' alti:
   qui si controlla solo l'ordine di grandezza, e l'interfaccia mostra sempre anche un rientro prudente. */
test('autoconsumo: ordine di grandezza rispetto allo studio HTW', () => {
  const p = M.produzione(meteo, { falde: [{ kwp: 1, incl: 30, az: 180 }] }), k = p.anno / 1000;
  for (const c of ['3 kW', '6 kW']) {
    const L = M.consumi({ profilo: prof('Piemonte', c), annuo: p.anno }), a = M.simula(p.ore, L, null), b = M.simula(p.ore, L, { nom: k / .9, dod: .9, resa: .9, pot: .6 * k, vuotoW: 0 });
    vicino(a.autoconsumo, 0.32, 0.05, c); vicino(b.autoconsumo, 0.63, 0.06, c);
  }
});
test('economia: VAN, TIR, rientro, LCOE', () => {
  vicino(M.van(.05, [-1000, 300, 300, 300, 300, 300]), 298.84, 0.01); vicino(M.tir([-1000, 300, 300, 300, 300, 300]), 0.15238, 1e-5);
  const f = [-9000]; for (let t = 1; t <= 25; t++) f.push(5896 * Math.pow(.995, t - 1) * (.42 * .28 + .58 * .10) - 100 - (t === 13 ? 1500 : 0));
  vicino(f[1], 935.34, 0.01); vicino(M.van(.03, f), 5354.25, 0.05); vicino(M.tir(f), 0.07989, 1e-5);
  vicino(M.lcoe({ costo: 9000, energiaAnno1: 5896, costiAnnui: 100, sostituzioni: { 13: 1500 } }), 0.12067, 1e-5);
  assert.strictEqual(M.rientro([-100, 10, 10]), null); vicino(M.rientro([-100, 60, 60]), 1.6667, 1e-3);
  vicino(M.rientro([-100, 60, 60, -50, 60]), 1.6667, 1e-3); vicino(M.rientroStabile([-100, 60, 60, -50, 60]), 3.5, 1e-9, 'una sostituzione sposta il rientro definitivo'); assert.strictEqual(M.rientroStabile([-100, 60, 60, -50]), null); assert.strictEqual(M.rientro([0, 5]), 0);
});
test('valutazione: conti di un caso senza degrado rifatti a mano', () => {
  const pv = M.produzione(meteo, { falde: [{ kwp: 4, incl: 30, az: 180 }] }).ore, L = M.consumi({ profilo: prof('Lombardia', '3 kW'), annuo: 3000 });
  const v = M.valuta({ consumi: L, prima: {}, dopo: { pv }, prezzi: { acquisto: .38, vendita: .05 }, costi: { totale: 6000 }, fisco: { aliquota: .5, irpefDisponibile: 200, irpefVendita: 0 }, degrado: 0 });
  const r = M.simula(pv, L, null), a = (3000 - r.prelievo) * .38 + r.immissione * .05;
  vicino(v.risparmioAnno1, a, 1e-6); vicino(v.detrazioneAnnua, 200, 1e-9); vicino(v.detrazionePersa, 1000, 1e-9);
  const t = 6000 / (a + 200); vicino(v.rientro, t <= 10 ? t : (6000 - 2000) / a, 1e-6);
});
test('fasce e calendario', () => {
  const c = M.calendario; assert.strictEqual(c.tipo[0], 2); assert.strictEqual(c.tipo[24], 0); assert.strictEqual(c.tipo[48], 1); assert.strictEqual(c.tipo[72], 2);
  assert.strictEqual(c.fascia[24 + 8], 1); assert.strictEqual(c.fascia[24 + 7], 2); assert.strictEqual(c.fascia[24 + 19], 2); assert.strictEqual(c.fascia[24 + 23], 3); assert.strictEqual(c.fascia[72 + 12], 3);
  assert.strictEqual(c.tipo[(31 + 28 + 31 + 5) * 24], 2, 'lunedi di Pasqua 6 aprile 2026');
});
test('diagnosi: stringa ferma, ombre, resa normale', () => {
  const a = [60, 80, 120, 130, 150, 155, 165, 150, 120, 90, 60, 50];
  const s = M.diagnosi({ attesiMesi: a, misuratiMesi: a.map(x => x / 2), eta: 0, stringhe: 2 }); assert.match(s.segnali[0].titolo, /stringa/); vicino(s.indice, .5, 1e-9);
  const o = M.diagnosi({ attesiMesi: a, misuratiMesi: a.map((x, m) => x * ([10, 11, 0, 1].includes(m) ? .6 : .97)), eta: 0 }); assert.match(o.segnali[0].titolo, /Ombre/);
  const n = M.diagnosi({ attesiMesi: a, misuratiMesi: a.map(x => x * .97), eta: 0 }); assert.match(n.segnali[0].titolo, /norma/);
  const m = M.diagnosi({ attesiMesi: a, misuratiMesi: a.map((x, i) => i ? x : null), eta: 0 }); assert.strictEqual(m.mesi[0].indice, null); vicino(m.indice, 1, 1e-9);
});
test('lettura file: consumi a quarti d’ora e PVGIS', () => {
  let t = 'data;kWh\n'; for (let g = 0; g < 365; g++) { const d = new Date(Date.UTC(2025, 0, 1 + g)).toISOString().slice(0, 10); for (let q = 0; q < 96; q++) t += `${d} ${String(q >> 2).padStart(2, '0')}:${String((q % 4) * 15).padStart(2, '0')};0,1\n`; }
  const r = M.leggiConsumi(t); vicino(r.annuo, 3504, 1e-6); assert.strictEqual(r.scartate, 1);
  assert.throws(() => M.leggiConsumi('2025-01-01 00:00;1'), /11 mesi/); assert.throws(() => M.leggiPvgis('{"outputs":{}}'), /PVGIS/);
});
test('25 anni: l’interpolazione coincide con la simulazione di ogni singolo anno', () => {
  const pv = M.produzione(meteo, { falde: [{ kwp: 4.5, incl: 25, az: 180 }] }).ore, L = M.consumi({ profilo: prof('Piemonte', '3 kW'), annuo: 3500 }), b = { ...M.BATTERIE.lfp, nom: 5, pot: 2.5 };
  const v = M.valuta({ consumi: L, prima: {}, dopo: { pv, batteria: b }, prezzi: { acquisto: .382, vendita: .0475 }, costi: { totale: 9300, sostBatteria: 3000 }, fisco: { irpefVendita: .23 } });
  for (const t of [1, 5, 10, 15, 16, 25]) {
    const eta = ((t - 1) % v.vitaBatteria) / v.vitaBatteria, r = M.simula(pv.map(x => x * Math.pow(.995, t - 1)), L, { ...b, soh: 1 - (1 - b.fine) * eta });
    const atteso = (3500 - r.prelievo) * .382 + r.immissione * .0475 * .77;
    assert.ok(Math.abs(v.dettaglio[t - 1].risparmio / atteso - 1) < 0.01, `anno ${t}: ${v.dettaglio[t - 1].risparmio} / ${atteso}`);
  }
});
test('ombre invernali non segnalate come fermo impianto', () => {
  const a = [60, 80, 120, 130, 150, 155, 165, 150, 120, 90, 60, 50], d = M.diagnosi({ attesiMesi: a, misuratiMesi: a.map((x, m) => x * ([11, 0].includes(m) ? .2 : m === 1 || m === 10 ? .4 : .8)), eta: 0 });
  assert.ok(!d.segnali.some(s => /fermo/.test(s.titolo))); assert.match(d.segnali[0].titolo, /Ombre/);
});
test('fine vita: spesa di smontaggio, pannelli nuovi e resa che riparte', () => {
  const V = require('../src/motore.js').valuta, pv = new Float64Array(8760).fill(1), consumi = new Float64Array(8760).fill(2), o = { consumi, prima: {}, dopo: { pv }, prezzi: { acquisto: .1, vendita: 0 }, degrado: .01 };
  const a = V({ ...o, costi: { totale: 0 } }).dettaglio, b = V({ ...o, costi: { totale: 0, fine: { vita: 20, smonta: 1000, rimonta: 2000 } } }).dettaglio, c = V({ ...o, costi: { totale: 0, fine: { vita: 25, smonta: 1000, rimonta: 2000 } } }).dettaglio, vic = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} ${y}`);
  vic(a[20].risparmio, 876 * .99 ** 20); vic(b[19].risparmio, a[19].risparmio); vic(b[20].risparmio, 876); assert.strictEqual(b[19].sostituzioni, 3000); assert.strictEqual(c[24].sostituzioni, 1000); vic(c[24].risparmio, a[24].risparmio);
});
