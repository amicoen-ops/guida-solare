const t = require('node:test'), a = require('node:assert'), fs = require('fs'), path = require('path');
const D = require('../src/disegno.js'), TT = require('../src/tetto.js'), M = require('../src/motore.js');
const meteo = M.caricaMeteo(JSON.parse(fs.readFileSync(path.join(__dirname, '../dati/dati.json'))).tmy), mod = { alt: 1.762, larg: 1.134, lat: 45 };
const dis = (fogli, ost = []) => ({ fogli, ost, marg: '' }), pose = d => d.fogli.map(f => D.posa(f, d, mod)), vicino = (x, y, e, m) => a.ok(Math.abs(x - y) <= e, `${m || ''} ${x} vs ${y}`);
const fatt = d => { const p = pose(d), o = D.ombre(d, p); return p.map((x, i) => { const f = D.fattori(M, meteo, x, o[i], 45, 7.7), e = M.produzione(meteo, { falde: [{ kwp: 1, incl: x.incl, az: x.az }] }).ore; return { ...f, perdita: 1 - M.somma(e.map((v, h) => v * f.k[h])) / M.somma(e), n: x.netti }; }); };

t('due falde: orientamenti opposti, colmo in comune e piu\' alto della gronda', () => {
  const [s, n] = D.corpo('due', { lungo: 10, corto: 8, asse: 90, incl: 30, alt: 5 }); a.deepEqual([s.az, n.az], [180, 0]);
  vicino(D.quota(s)(0, 4), 5, 1e-9); vicino(D.quota(s)(0, 0), 5 + 4 * Math.tan(Math.PI / 6), 1e-9); vicino(D.quota(n)(0, 0), D.quota(s)(0, 0), 1e-9);
});
t('quattro falde: coprono la pianta e si incontrano alla stessa altezza', () => {
  const f = D.corpo('quattro', { lungo: 12, corto: 8, asse: 37, incl: 25 }); vicino(f.reduce((s, x) => s + D.area(x.p), 0), 96, 1e-6);
  for (const x of f) for (const p of x.p) for (const y of f) if (y.p.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6)) vicino(D.quota(x)(...p), D.quota(y)(...p), .02);
});
t('su una falda rettangolare entrano gli stessi moduli del conto a rettangolo', () => {
  for (const [L, P, i] of [[10, 5, 0.1], [12, 4.3, 20], [7.3, 6, 35], [4, 3, 17]]) {
    const f = D.corpo('una', { lungo: L, corto: P, incl: Math.max(5, i) })[0], r = TT.disposizione({ largo: L, prof: TT.lunghezzaFalda(P, f.incl), alt: mod.alt, larg: mod.larg }); a.equal(D.posa(f, dis([f]), mod).n, r.n, `${L}x${P}`);
  }
});
t('la posa rispetta i bordi e gira insieme alla casa', () => {
  const n = [0, 23, 90, 141].map(asse => { const f = D.corpo('due', { lungo: 11, corto: 9, asse, incl: 22 }), d = dis(f), p = pose(d); for (const m of p[0].moduli) { a.ok(m.q.every(c => D.dentro(f[0].p, ...c))); a.ok(D.distanza(m.q, f[0].p) >= .5 * Math.cos(22 * Math.PI / 180) - 1e-6); } return p[0].n; }); a.ok(n.every(x => x === n[0] && x > 5), n.join());
});
t('camino e lucernario tolgono posto, con 30 cm di stacco; l\'albero no', () => {
  const f = D.corpo('una', { lungo: 12, corto: 6 }), con = t => D.posa(f[0], dis(f, [{ t, x: 0, y: 0, l: .8, p: .8, az: 180, h: 1 }]), mod), pieno = D.posa(f[0], dis(f), mod).n;
  const c = con('camino'); a.ok(c.n < pieno); const q = D.sagoma({ t: 'camino', x: 0, y: 0, l: .8, p: .8, az: 180 }); for (const m of c.moduli) a.ok(D.distanza(m.q, q) > .27); a.equal(con('albero').n, pieno);
});
t('un ostacolo piu\' piccolo di un modulo non resta sotto il modulo', () => {
  const f = D.corpo('una', { lungo: 12, corto: 6 }); for (let x = -4; x < 4; x += .37) { const o = { t: 'lucernario', x, y: .3, l: .2, p: .2, az: 180, h: .1 }; for (const m of D.posa(f[0], dis(f, [o]), mod).moduli) a.ok(!D.dentro(m.q, x, .3)); }
});
t('falda a L: nessun modulo esce dall\'angolo rientrante', () => {
  const f = { ...D.corpo('una')[0], p: [[0, 0], [10, 0], [10, 4], [5, 4], [5, 9], [0, 9]] }, p = D.posa(f, dis([f]), mod); a.ok(p.n > 6); for (const m of p.moduli) a.ok(m.q.every(c => D.dentro(f.p, ...c)) && !D.dentro(m.q, 5, 4));
});
t('tetto piano: telai inclinati e file distanziate', () => { const f = D.corpo('piano', { lungo: 12, corto: 10 })[0], p = D.posa(f, dis([f]), mod); a.equal(p.incl, 15); const z = p.moduli[0].p3; a.ok(z[2][2] - z[0][2] > .2); a.equal(p.margine, .6); });
t('i moduli tolti restano tolti anche se cambia la taglia', () => { const f = D.corpo('una', { lungo: 12, corto: 6 })[0], p = D.posa(f, dis([f]), mod), c = [0, 1].map(k => p.moduli[3].q.reduce((s, q) => s + q[k], 0) / 4); f.tolti = [c]; a.equal(D.posa(f, dis([f]), mod).netti, p.n - 1); a.equal(D.posa(f, dis([f]), { ...mod, larg: 1.05 }).moduli.filter(m => m.via).length, 1); });
t('il raggio si ferma sul muro secondo l\'altezza: 10 m a 10 m di distanza sono 45 gradi', () => {
  const s = D.solidi(dis([], [{ t: 'edificio', x: 0, y: 15, l: 40, p: 10, az: 180, h: 10 }]))[0], T = g => Math.tan(g * Math.PI / 180);
  a.ok(D.ferma(s, 0, 0, 0, 0, 1, T(44))); a.ok(!D.ferma(s, 0, 0, 0, 0, 1, T(46))); a.ok(!D.ferma(s, 0, 0, 0, 0, -1, T(10))); a.ok(!D.ferma(s, 0, 0, 0, 1, 0, T(10)));
});
t('senza ostacoli una falda a sud non perde nulla', () => { const f = fatt(dis(D.corpo('una', { lungo: 8, corto: 5 })))[0]; vicino(f.perdita, 0, 1e-6); });
t('il colmo non fa ombra sulla falda a sud e poca su quella a nord', () => { const [s, n] = fatt(dis(D.corpo('due', { lungo: 10, corto: 9, incl: 20 }))); a.ok(s.perdita < .01, s.perdita); a.ok(n.perdita < .03, n.perdita); });
t('una casa alta a sud toglie molto, la stessa a nord quasi niente', () => {
  const f = () => D.corpo('una', { lungo: 8, corto: 5, alt: 5 }), casa = y => fatt(dis(f(), [{ t: 'edificio', x: 0, y, l: 20, p: 8, az: 180, h: 14 }]))[0].perdita, S = casa(12), N = casa(-12); a.ok(S > .25 && S < .8, S); a.ok(N < .12, N); a.ok(casa(30) < S);
});
t('un muro a sud lungo coincide con l\'ostacolo all\'orizzonte equivalente', () => {
  const T3 = require('../src/terzi.js'), f = D.corpo('una', { lungo: 4, corto: 3, incl: 20, alt: 5 }), d = dis(f, [{ t: 'edificio', x: 0, y: 34, l: 100, p: 8, az: 180, h: 5.6 + 30 * Math.tan(35 * Math.PI / 180) }]);
  const prof = [{ az: 90, h: 0 }, { az: 121, h: 0 }, ...[...Array(11)].map((_, i) => { const az = 130 + i * 10; return { az, h: Math.atan(Math.tan(35 * Math.PI / 180) * Math.cos((az - 180) * Math.PI / 180)) * 180 / Math.PI }; }), { az: 239, h: 0 }, { az: 270, h: 0 }];
  const k = T3.fattoreOrizzonte(M, meteo, { incl: 20, az: 180 }, prof, 45, 7.7), e = M.produzione(meteo, { falde: [{ kwp: 1, incl: 20, az: 180 }] }).ore, oriz = 1 - M.somma(e.map((v, i) => v * k[i])) / M.somma(e); a.ok(oriz > .1, oriz); const O = D.ombre(d, pose(d))[0], soloDir = D.fattori(M, meteo, pose(d)[0], { ...O, cielo: 1 }, 45, 7.7).k; const sole = 1 - M.somma(e.map((v, i) => v * soloDir[i])) / M.somma(e); vicino(sole, oriz, .03, 'perdita');
});
t('vicino al camino i moduli perdono di piu\'', () => { const f = D.corpo('una', { lungo: 12, corto: 6 }), F = fatt(dis(f, [{ t: 'camino', x: 0, y: 1.5, l: 1, p: 1, az: 180, h: 2.5 }]))[0], q = F.moduli.map(x => [Math.hypot((x.m.q[0][0] + x.m.q[2][0]) / 2, (x.m.q[0][1] + x.m.q[2][1]) / 2 - 1.5), x.perdita]).sort((x, y) => x[0] - y[0]); a.ok(q[0][1] > q.at(-1)[1] + .02, JSON.stringify(q)); });
t('valida: rifiuta forme sbagliate e rimette nei limiti', () => {
  a.equal(D.valida(null), null); a.equal(D.valida({ fogli: 'x' }), null); a.equal(D.valida({ fogli: [{ p: [[0, 0], [1, 1]] }] }), null); a.equal(D.valida({ fogli: [{ p: [[0, 0], [4, 4], [4, 0], [0, 4]] }] }), null);
  const v = D.valida({ fogli: [{ p: [[0, 0], [5, 0], [5, 5]], incl: 999, az: -90, verso: '<b>', tolti: ['x', [1, 1]] }], ost: [{ t: 'toString', x: 0, y: 0 }, { t: 'camino', x: 1, y: 1, h: NaN }], marg: 'a' }); a.equal(v.fogli[0].incl, 70); a.equal(v.fogli[0].az, 270); a.equal(v.fogli[0].verso, 'auto'); a.equal(v.fogli[0].tolti.length, 1); a.equal(v.ost.length, 1); a.equal(v.ost[0].h, 1.2); a.equal(v.marg, '');
});
