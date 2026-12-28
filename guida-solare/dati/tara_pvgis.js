/* Aggiunge a comuni.json la resa PVGIS 5.3 (SARAH3) di ogni comune, interpolata dalla griglia di 0,25 gradi di fonti/pvgis_it_yield.csv.
   La griglia e' con perdite 0: qui diventa 14%, come nel resto della guida. Uso: node dati/tara_pvgis.js */
const fs = require('fs'), q = __dirname + '/', M = require('../src/motore.js'), G = require('../src/luogo.js');
const J = JSON.parse(fs.readFileSync(q + 'comuni.json')); delete J.pvgis; const A = G.carica(J), me = M.caricaMeteo(JSON.parse(fs.readFileSync(q + 'dati.json')).tmy);
const P = fs.readFileSync(q + 'fonti/pvgis_it_yield.csv', 'utf8').trim().split('\n').slice(1).map(l => l.split(',')).map(x => ({ lat: +x[0], lon: +x[1], y: +x[4] * .86 }));
const C = Array.from({ length: A.n }, (_, i) => A.leggi(i)), prod = M.produzione(me, { falde: [{ kwp: 1, incl: 33, az: 180 }] });
const d = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180)), clima = c => G.adatta(A, c, prod, 33, 180).anno;
for (const p of P) { let k = Infinity, v; for (const c of C) { const x = d(p, c); if (x < k) { k = x; v = c; } } p.r = p.y / clima(v); }
const out = Buffer.alloc(A.n * 4);
C.forEach((c, i) => {
  const v = P.map(p => [d(c, p), p]).sort((a, b) => a[0] - b[0]).slice(0, 4), w = v.map(([k]) => 1 / Math.max(3, k) ** 2), W = w.reduce((a, b) => a + b), media = f => v.reduce((s, [, p], j) => s + w[j] * f(p), 0) / W;
  const y = v[0][0] > 40 ? clima(c) * media(p => p.r) : media(p => p.y), sp = Math.sqrt(media(p => (p.y / media(z => z.y) - 1) ** 2));   // isole lontane dalla griglia: clima corretto con il rapporto vicino
  out.writeUInt16LE(Math.round(y), i * 4); out[i * 4 + 2] = Math.min(255, Math.round(sp * 100)); out[i * 4 + 3] = Math.min(255, Math.round(v[0][0]));
});
J.pvgis = out.toString('base64'); fs.writeFileSync(q + 'comuni.json', JSON.stringify(J)); console.log(P.length, 'punti,', (fs.statSync(q + 'comuni.json').size / 1024).toFixed(0), 'KB');
