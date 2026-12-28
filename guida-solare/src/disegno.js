/* Guida solare: tetto disegnato in pianta. Falde a poligono, posa dei moduli, ombre calcolate in tre dimensioni. Funzioni pure.
   Coordinate in metri: x verso est, y verso sud, z in alto da terra. az: verso dove scende la falda, 180 = sud. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(require('./tetto.js')); else radice.DisegnoSolare = fabbrica(radice.TettoSolare);
})(typeof self !== 'undefined' ? self : this, function (TT) {
  'use strict';
  const RAD = Math.PI / 180, GIOCO = .02, PIANO = 5, STACCO = .3, SOPRA = .1;
  const OST = { camino: { nome: 'Camino', l: .8, p: .8, h: 1.2 }, lucernario: { nome: 'Lucernario', l: .9, p: 1.2, h: .1 }, albero: { nome: 'Albero', l: 4, p: 4, h: 8 }, edificio: { nome: 'Casa vicina', l: 10, p: 8, h: 7 } };
  const giu = az => [Math.sin(az * RAD), -Math.cos(az * RAD)], lungo = az => [Math.cos(az * RAD), Math.sin(az * RAD)], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const dentro = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const puntoSeg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], n = x * x + y * y, t = n ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / n)) : 0; return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y); };
  const incrocia = (a, b, c, d) => { const v = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return v(a, b, c) * v(a, b, d) < 0 && v(c, d, a) * v(c, d, b) < 0; };
  /* Distanza tra i bordi di due poligoni; 0 se si toccano. */
  function distanza(A, B) {
    let m = Infinity; for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length]; for (let j = 0; j < B.length; j++) { const c = B[j], d = B[(j + 1) % B.length]; if (incrocia(a, b, c, d)) return 0; m = Math.min(m, puntoSeg(a, c, d), puntoSeg(b, c, d), puntoSeg(c, a, b), puntoSeg(d, a, b)); } } return m;
  }
  const semplice = p => { for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) if ((j + 1) % p.length !== i && incrocia(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length])) return false; return true; };

  /* Altezza della falda nel punto (x, y): la gronda, cioe' il punto piu' basso, sta a f.alt metri da terra. */
  function quota(f) { const d = giu(f.az), t = Math.tan(f.incl * RAD), m = Math.max(...f.p.map(p => dot(p, d))); return (x, y) => f.alt + t * (m - (x * d[0] + y * d[1])); }
  /* Misure in pianta: larghezza lungo la gronda, profondita' lungo la pendenza. */
  function misure(f) { const u = lungo(f.az), d = giu(f.az), a = f.p.map(p => dot(p, u)), b = f.p.map(p => dot(p, d)); return { largo: Math.max(...a) - Math.min(...a), prof: Math.max(...b) - Math.min(...b), area: area(f.p) / Math.cos(f.incl * RAD) }; }
  /* Cambia larghezza o profondita' tenendo fermo il centro. */
  function ridimensiona(f, largo, prof) {
    const u = lungo(f.az), d = giu(f.az), m = misure(f), a = f.p.map(p => dot(p, u)), b = f.p.map(p => dot(p, d)), ca = (Math.max(...a) + Math.min(...a)) / 2, cb = (Math.max(...b) + Math.min(...b)) / 2, ka = m.largo > 0 ? largo / m.largo : 1, kb = m.prof > 0 ? prof / m.prof : 1;
    return f.p.map((_, i) => { const x = ca + (a[i] - ca) * ka, y = cb + (b[i] - cb) * kb; return [u[0] * x + d[0] * y, u[1] * x + d[1] * y]; });
  }
  /* Corpo di casa pronto: una, due o quattro falde, o tetto piano. asse: direzione del lato lungo, gradi da nord. */
  function corpo(tipo, { x = 0, y = 0, lungo: L = 12, corto: C = 8, asse = 90, incl = 20, alt = 6 } = {}) {
    const e = giu(asse), s = lungo(asse), P = (a, b) => [x + e[0] * a + s[0] * b, y + e[1] * a + s[1] * b], l = L / 2, c = C / 2, g = a => ((Math.round(a * 10) / 10) % 360 + 360) % 360, base = { incl: tipo === 'piano' ? 0 : incl, alt, mod: true, verso: 'auto', tolti: [], telaio: tipo === 'piano' ? 15 : 0 };
    const sud = [asse + 90, asse + 270].map(g).sort((a, b) => Math.abs(a - 180) - Math.abs(b - 180))[0], tutto = [P(-l, -c), P(l, -c), P(l, c), P(-l, c)];
    if (tipo === 'una' || tipo === 'piano') return [{ ...base, az: sud, p: tutto }];
    if (tipo === 'due') return [{ ...base, az: g(asse + 90), p: [P(-l, 0), P(l, 0), P(l, c), P(-l, c)] }, { ...base, tolti: [], az: g(asse + 270), p: [P(-l, -c), P(l, -c), P(l, 0), P(-l, 0)] }];
    const r = Math.max(0, l - c), A = P(-r, 0), B = P(r, 0), col = r > .01 ? [A, B] : [A];
    return [{ ...base, az: g(asse + 90), p: [...col, P(l, c), P(-l, c)] }, { ...base, tolti: [], az: g(asse + 270), p: [P(-l, -c), P(l, -c), ...col.slice().reverse()] }, { ...base, tolti: [], az: g(asse), p: [B, P(l, -c), P(l, c)] }, { ...base, tolti: [], az: g(asse + 180), p: [A, P(-l, c), P(-l, -c)] }];
  }
  const sagoma = o => o.t === 'albero' ? Array.from({ length: 8 }, (_, i) => [o.x + o.l / 2 * Math.cos((i + .5) * Math.PI / 4), o.y + o.l / 2 * Math.sin((i + .5) * Math.PI / 4)])
    : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = lungo(o.az), d = giu(o.az); return [o.x + u[0] * a * o.l / 2 + d[0] * b * o.p / 2, o.y + u[1] * a * o.l / 2 + d[1] * b * o.p / 2]; });
  const suTetto = o => o.t === 'camino' || o.t === 'lucernario';
  /* Falda sotto un punto: la piu' alta, se due si sovrappongono. */
  const sotto = (dis, x, y) => { let m = null, z = -1; for (const f of dis.fogli) if (dentro(f.p, x, y)) { const q = quota(f)(x, y); if (q > z) { z = q; m = f; } } return m && { f: m, z }; };
  const cima = (dis, o) => suTetto(o) ? (sotto(dis, o.x, o.y)?.z ?? 0) + o.h : o.h;

  /* Posa a griglia allineata: prova piu' partenze e tiene quella con piu' moduli, a parita' la piu' centrata. */
  function posa(f, dis, { alt, larg, lat = 45 }) {
    const piano = f.incl < PIANO, gradi = piano ? f.telaio || 0 : 0, u = lungo(f.az), d = giu(f.az), ci = Math.cos(f.incl * RAD), margine = dis.marg === '' || dis.marg == null ? (piano ? TT.MARGINE.piano : TT.MARGINE.falda) : dis.marg, z = quota(f);
    const inP = p => [dot(p, u), -dot(p, d) / ci], fuoriP = (a, b) => [u[0] * a - d[0] * b * ci, u[1] * a - d[1] * b * ci], P = f.p.map(inP), as = P.map(p => p[0]), bs = P.map(p => p[1]), a0 = Math.min(...as) + margine, a1 = Math.max(...as) - margine, b0 = Math.min(...bs) + margine, b1 = Math.max(...bs) - margine;
    const osta = dis.ost.filter(o => suTetto(o)).map(o => sagoma(o).map(inP)).filter(q => q.some(p => dentro(P, ...p)) || distanza(q, P) === 0);
    const prova = (A, W) => {
      const h = A * Math.cos(gradi * RAD), pb = h + (gradi ? Math.max(GIOCO, TT.spazioFile(A, gradi, lat)) : GIOCO), pa = W + GIOCO, na = Math.floor((a1 - a0 + GIOCO) / pa + 1e-9), nb = Math.floor((b1 - b0 + pb - h) / pb + 1e-9); let m = { n: 0, celle: [] };
      if (na < 1 || nb < 1 || na * nb > 5000) return { ...m, h, W, A, pb };
      const buona = (x, y) => { const q = [[x, y], [x + W, y], [x + W, y + h], [x, y + h]]; if (!q.every(c => dentro(P, c[0], c[1])) || distanza(q, P) < margine - 1e-6) return false; for (const p of P) if (p[0] > x && p[0] < x + W && p[1] > y && p[1] < y + h) return false; return osta.every(o => distanza(q, o) >= STACCO && !dentro(o, x + W / 2, y + h / 2) && !(o[0][0] > x && o[0][0] < x + W && o[0][1] > y && o[0][1] < y + h)); };
      const ra = a1 - a0 - na * pa + GIOCO, rb = b1 - b0 - nb * pb + pb - h, par = (resto, passo) => [resto / 2, 0, resto, ...[1, 2, 3, 4, 5].map(i => i * passo / 6)], giri = na * nb > 800 ? 3 : 8, cx = (a0 + a1) / 2, cy = (b0 + b1) / 2;
      for (const oa of par(ra, pa).slice(0, giri)) for (const ob of par(rb, pb).slice(0, giri)) {
        const celle = []; let sx = 0, sy = 0; for (let j = -1; j <= nb; j++) { const y = b0 + ob + j * pb; if (y < b0 - 1e-6 || y + h > b1 + 1e-6) continue; for (let i = -1; i <= na; i++) { const x = a0 + oa + i * pa; if (x < a0 - 1e-6 || x + W > a1 + 1e-6 || !buona(x, y)) continue; celle.push([x, y]); sx += x + W / 2; sy += y + h / 2; } }
        const n = celle.length, s = n ? Math.hypot(sx / n - cx, sy / n - cy) : 0; if (n > m.n || (n && n === m.n && s < m.s - 1e-6)) m = { n, s, celle };
      }
      return { ...m, h, W, A, pb };
    };
    const v = f.verso === 'o' ? null : prova(alt, larg), o = f.verso === 'v' ? null : prova(larg, alt), m = !v ? o : !o ? v : o.n > v.n ? o : v, alza = m.A * Math.sin(gradi * RAD);
    const moduli = m.celle.map(([a, b]) => { const q = [fuoriP(a, b), fuoriP(a + m.W, b), fuoriP(a + m.W, b + m.h), fuoriP(a, b + m.h)], p3 = q.map((p, i) => [p[0], p[1], z(p[0], p[1]) + SOPRA + (i > 1 ? alza : 0)]); return { q, p3, via: f.tolti.some(t => dentro(q, t[0], t[1])) }; });
    return { moduli, n: moduli.length, netti: moduli.filter(x => !x.via).length, verso: m === o ? 'o' : 'v', margine, piano, incl: piano && gradi ? gradi : f.incl, az: f.az };
  }

  /* ---- ombre: per ogni modulo e per ogni posizione del sole, quanta luce diretta arriva ---- */
  const PA = 5, PE = 3, NA = 360 / PA, NE = 90 / PE, casella = (az, el) => Math.min(NE - 1, Math.max(0, Math.floor(el / PE))) * NA + Math.floor(((az % 360) + 360) % 360 / PA) % NA;
  function solidi(dis) { return [...dis.fogli.map((f, i) => ({ p: f.p, z: quota(f), f: i })), ...dis.ost.map(o => { const h = cima(dis, o); return { p: sagoma(o), z: () => h, f: -1 }; })].map(s => { const c = s.p.reduce((a, p) => [a[0] + p[0] / s.p.length, a[1] + p[1] / s.p.length], [0, 0]); return { ...s, c, r: Math.max(...s.p.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) }; }); }
  /* Il raggio che parte da (x, y, z) verso (dx, dy) in pianta, salendo di tg per metro, incontra il solido? */
  function ferma(s, x, y, z, dx, dy, tg) {
    const cx = s.c[0] - x, cy = s.c[1] - y, lungoR = cx * dx + cy * dy; if (lungoR < -s.r || Math.abs(cx * dy - cy * dx) > s.r) return false;
    const t = dentro(s.p, x, y) ? [0] : []; for (let i = 0; i < s.p.length; i++) { const a = s.p[i], b = s.p[(i + 1) % s.p.length], ex = b[0] - a[0], ey = b[1] - a[1], k = dx * ey - dy * ex; if (Math.abs(k) < 1e-12) continue; const wx = a[0] - x, wy = a[1] - y, q = (wx * ey - wy * ex) / k, w = (wx * dy - wy * dx) / k; if (q > 1e-9 && w >= 0 && w < 1) t.push(q); }
    t.sort((a, b) => a - b); for (let i = 0; i + 1 < t.length; i += 2) for (const q of [t[i], t[i + 1]]) if (z + q * tg < s.z(x + q * dx, y + q * dy) - 1e-6) return true;
    return false;
  }
  /* Sei punti per modulo, due per ognuno dei tre diodi: se uno dei due e' in ombra, quel terzo di modulo si ferma. */
  const PUNTI = [1 / 6, .5, 5 / 6].map(a => [.08, .92].map(b => [a, b]));
  const punto = (m, a, b) => [0, 1, 2].map(k => (m.p3[0][k] * (1 - a) + m.p3[1][k] * a) * (1 - b) + (m.p3[3][k] * (1 - a) + m.p3[2][k] * a) * b);
  function vista(m, verso, i, S, dx, dy, tg) { let n = 0; for (const terzo of PUNTI) { let ok = true; for (const [a, b] of terzo) { const p = verso === 'o' ? punto(m, b, a) : punto(m, a, b); for (const s of S) if (s.f !== i && ferma(s, p[0], p[1], p[2], dx, dy, tg)) { ok = false; break; } if (!ok) break; } if (ok) n++; } return n; }
  /* pose: risultato di posa() per ogni falda. Rende, per falda, la quota di sole diretto per casella e quella di cielo; per modulo, le stesse cose. */
  function ombre(dis, pose) {
    const S = solidi(dis), dir = []; for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { const el = (e + .5) * PE, az = (a + .5) * PA, d = giu(az); dir.push({ el, az, d, tg: Math.tan(el * RAD), ce: Math.cos(el * RAD), se: Math.sin(el * RAD) }); }
    return pose.map((P, i) => {
      const vivi = P.moduli.filter(m => !m.via), d = giu(P.az), si = Math.sin(P.incl * RAD), ci = Math.cos(P.incl * RAD), media = new Float32Array(NA * NE), peso = dir.map(k => Math.max(0, k.se * ci + k.ce * si * dot(k.d, d)) * k.ce); let cielo = 0;
      const totale = peso.reduce((a, b) => a + b, 0), moduli = vivi.map(m => { const v = new Uint8Array(NA * NE); let c = 0; for (let k = 0; k < dir.length; k++) if (peso[k] > 0) { v[k] = vista(m, P.verso, i, S, dir[k].d[0], dir[k].d[1], dir[k].tg); media[k] += v[k] / 3 / vivi.length; c += peso[k] * v[k] / 3; } cielo += c / totale / vivi.length; return { m, v, cielo: c / totale }; });
      return { media, cielo: vivi.length ? cielo : 1, moduli };
    });
  }
  /* Quota di produzione che resta, ora per ora, e perdita annua di ogni modulo. */
  function fattori(M, meteo, P, o, lat, lon) {
    const Gb = Float32Array.from(meteo.Gb), Gd = Float32Array.from(meteo.Gd), G = Float32Array.from(meteo.G), k = new Float64Array(M.ORE).fill(1), W = new Float64Array(NA * NE); let diretta = 0, diffusa = 0; const conta = new Float64Array(NA * NE);
    for (let i = 0; i < M.ORE; i++) if (meteo.G[i] > 0) {
      const s = M.posizioneSole(i + meteo.scarto, lat, lon), el = 90 - s.zenit; let l = 1; if (el > 0 && Gb[i] > 0) { const c = casella(s.azimut, el), q = Math.max(0, M.cosIncidenza(s.zenit, s.azimut, P.incl, P.az)); l = q > 0 ? o.media[c] : 1; W[c] += Gb[i] * q; diretta += Gb[i] * q; conta[c]++; }
      const via = Gb[i] * (1 - l) * Math.max(0, Math.sin(el * RAD)), viaD = Gd[i] * (1 - o.cielo); diffusa += Gd[i]; Gb[i] *= l; Gd[i] -= viaD; G[i] = Math.max(Gd[i], G[i] - via - viaD);
    }
    const con = M.produzioneUtc({ ...meteo, G, Gb, Gd }, P.incl, P.az, .14, false).e, senza = M.produzioneUtc(meteo, P.incl, P.az, .14, false).e; for (let i = 0; i < M.ORE; i++) { const j = M.utcDi(i); if (senza[j] > 0) k[i] = Math.min(1, con[j] / senza[j]); }
    const cd = (1 + Math.cos(P.incl * RAD)) / 2 * diffusa, tot = diretta + cd; return { k, moduli: o.moduli.map(x => { let d = 0; for (let c = 0; c < W.length; c++) if (W[c] > 0) d += W[c] * (1 - x.v[c] / 3); return { m: x.m, perdita: tot > 0 ? (d + cd * (1 - x.cielo)) / tot : 0 }; }) };
  }
  /* Accetta un disegno solo se ha la forma giusta: arriva anche da testo incollato. */
  function valida(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.fogli)) return null; const num = (v, a, b, def) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : def, giro = v => ((num(v, -1e4, 1e4, 180) % 360) + 360) % 360, pt = p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Math.abs(v) <= 500);
    const fogli = o.fogli.slice(0, 24).filter(f => f && Array.isArray(f.p) && f.p.length >= 3 && f.p.length <= 20 && f.p.every(pt) && area(f.p) > .5 && semplice(f.p)).map(f => ({ p: f.p.map(p => [p[0], p[1]]), incl: num(f.incl, 0, 70, 20), az: giro(f.az), alt: num(f.alt, 0, 60, 6), mod: f.mod !== false, verso: ['auto', 'v', 'o'].includes(f.verso) ? f.verso : 'auto', telaio: num(f.telaio, 0, 45, 0), tolti: Array.isArray(f.tolti) ? f.tolti.filter(pt).slice(0, 400).map(p => [p[0], p[1]]) : [] }));
    const ost = (Array.isArray(o.ost) ? o.ost : []).slice(0, 40).filter(x => x && Object.hasOwn(OST, x.t) && pt([x.x, x.y])).map(x => ({ t: x.t, x: x.x, y: x.y, l: num(x.l, .1, 100, OST[x.t].l), p: num(x.p, .1, 100, OST[x.t].p), az: giro(x.az), h: num(x.h, 0, 60, OST[x.t].h) }));
    return fogli.length || ost.length ? { fogli, ost, marg: typeof o.marg === 'number' && Number.isFinite(o.marg) ? num(o.marg, 0, 3, '') : '' } : null;
  }
  return { OST, STACCO, PIANO, giu, lungo, area, dentro, distanza, semplice, quota, misure, ridimensiona, corpo, sagoma, suTetto, sotto, cima, posa, solidi, ferma, vista, ombre, fattori, casella, valida };
});
