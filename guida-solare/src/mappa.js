/* Guida solare: immagine della mappa catastale (servizio WMS dell'Agenzia delle Entrate) e, dalle mappe aperte Overture,
   vie, numeri civici e sagome degli edifici dove il catasto statale non arriva (formato PMTiles, riquadri vettoriali).
   Legge solo i riquadri della zona richiesta. Codice proprio, scritto dalle specifiche pubbliche PMTiles 3 e MVT 2.1.
   La rete e' passata da fuori: leggi(url, da, a) -> Uint8Array, testo(url) -> stringa. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(); else radice.MappaSolare = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const BASE = 'https://overturemaps-extras-us-west-2.s3.amazonaws.com/', Z = 14, RAD = Math.PI / 180, TERRA = 40075016.686;
  const decomprimi = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  /* Interi a lunghezza variabile: moltiplicazioni e non spostamenti di bit, perche' le posizioni superano 32 bit. */
  function lettore(b, i = 0, fine = b.length) {
    return { get i() { return i; }, set i(x) { i = x; }, get finito() { return i >= fine; },
      num() { let r = 0, k = 1, x; do { if (i >= fine) throw new Error('dati interrotti'); x = b[i++]; r += (x & 127) * k; k *= 128; } while (x > 127); return r; } };
  }
  function indice(z, x, y) {                                    // numero del riquadro lungo la curva di Hilbert
    let d = (4 ** z - 1) / 3; for (let s = 2 ** (z - 1); s >= 1; s /= 2) { const rx = x & s ? 1 : 0, ry = y & s ? 1 : 0; d += s * s * ((3 * rx) ^ ry); if (!ry) { if (rx) { x = s - 1 - (x & (s - 1)); y = s - 1 - (y & (s - 1)); } [x, y] = [y & (s - 1), x & (s - 1)]; } else { x &= s - 1; y &= s - 1; } } return d;
  }
  function cartella(b) {
    const l = lettore(b), n = l.num(), v = []; let id = 0;
    for (let i = 0; i < n; i++) v.push({ id: id += l.num() }); for (const e of v) e.serie = l.num(); for (const e of v) e.lung = l.num();
    v.forEach((e, i) => { const o = l.num(); e.pos = o === 0 && i ? v[i - 1].pos + v[i - 1].lung : o - 1; }); return v;
  }
  function trova(v, id) { let a = 0, b = v.length - 1; while (a <= b) { const m = (a + b) >> 1; if (v[m].id <= id) a = m + 1; else b = m - 1; } const e = v[b]; return e && (e.serie === 0 || id < e.id + e.serie) ? e : null; }
  function archivio(url, leggi) {
    let testa; const cartelle = new Map(), dir = (da, n) => { const k = da + ':' + n; if (!cartelle.has(k)) { const p = leggi(url, da, da + n - 1).then(async b => cartella(testa.interna === 2 ? await decomprimi(b) : b)); p.catch(() => cartelle.delete(k)); cartelle.set(k, p); } return cartelle.get(k); };
    const apri = () => testa ||= leggi(url, 0, 126).then(b => {
      const d = new DataView(b.buffer, b.byteOffset, b.byteLength), n = i => d.getUint32(i, true) + d.getUint32(i + 4, true) * 2 ** 32; if (String.fromCharCode(...b.subarray(0, 7)) !== 'PMTiles' || b[7] !== 3) throw new Error('formato non previsto');
      return testa = { radice: [n(8), n(16)], foglie: n(40), dati: n(56), interna: b[97], riquadri: b[98], max: b[101] }; }).catch(e => { testa = null; throw e; });
    return async (z, x, y, massimo = Infinity) => {                // oltre il massimo (byte) non scarica: {grande}
      const h = await apri(), id = indice(z, x, y); let [da, n] = h.radice;
      for (let i = 0; i < 4; i++) { const e = trova(await dir(da, n), id); if (!e) return null; if (e.serie) { if (e.lung > massimo) return { grande: e.lung }; const b = await leggi(url, h.dati + e.pos, h.dati + e.pos + e.lung - 1); return h.riquadri === 2 ? decomprimi(b) : b; } da = h.foglie + e.pos; n = e.lung; } return null;
    };
  }
  const TX = new TextDecoder();
  function livelli(b) {
    const campi = (da, a, f) => { const l = lettore(b, da, a); while (!l.finito) { const t = l.num(), c = Math.floor(t / 8), w = t % 8; if (w === 0) f(c, l.num()); else { const n = w === 2 ? l.num() : w === 5 ? 4 : w === 1 ? 8 : NaN; if (!(n >= 0)) throw new Error('riquadro illeggibile'); f(c, l.i, l.i + n); l.i += n; } } }, zz = n => n % 2 ? -(n + 1) / 2 : n / 2, out = {};
    campi(0, b.length, (c, i, j) => {
      if (c !== 3) return; const L = { nome: '', extent: 4096, chiavi: [], valori: [], f: [] };
      campi(i, j, (c, p, q) => { if (c === 1) L.nome = TX.decode(b.subarray(p, q)); else if (c === 5) L.extent = p; else if (c === 3) L.chiavi.push(TX.decode(b.subarray(p, q))); else if (c === 2) L.f.push([p, q]);
        else if (c === 4) { let v = null; campi(p, q, (c, r, s) => { const d = () => new DataView(b.buffer, b.byteOffset + r, s - r); v = c === 1 ? TX.decode(b.subarray(r, s)) : c === 2 ? d().getFloat32(0, true) : c === 3 ? d().getFloat64(0, true) : c === 6 ? zz(r) : c === 7 ? !!r : r; }); L.valori.push(v); } });
      out[L.nome] = { extent: L.extent, elementi: L.f.map(([p, q]) => {
        const e = { tipo: 0, dati: {}, parti: [] }; campi(p, q, (c, r, s) => {
          if (c === 3) e.tipo = r; else if (c === 2) { const l = lettore(b, r, s); while (!l.finito) { const k = l.num(); e.dati[L.chiavi[k]] = L.valori[l.num()]; } }
          else if (c === 4) { const l = lettore(b, r, s); let x = 0, y = 0, g; while (!l.finito) { const t = l.num(), m = t & 7, n = t >> 3; if (m === 7) { if (g) g.push(g[0].slice()); continue; } for (let k = 0; k < n; k++) { x += zz(l.num()); y += zz(l.num()); if (m === 1) e.parti.push(g = []); g.push([x, y]); } } } });
        return e; }) };
    }); return out;
  }
  const riquadro = (lat, lon, z = Z) => { const n = 2 ** z, s = Math.sin(lat * RAD); return [(lon + 180) / 360 * n, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
  /* ---- geometria, in metri: x verso est, y verso sud ---- */
  const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return Math.abs(a) / 2; };
  const dentro = (q, g) => { let d = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][1] > q[1]) !== (g[j][1] > q[1]) && q[0] < (g[j][0] - g[i][0]) * (q[1] - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) d = !d; return d; };
  const distanza = (p, g) => { if (dentro(p, g)) return 0; let m = Infinity; for (let i = 1; i < g.length; i++) { const a = g[i - 1], x = g[i][0] - a[0], y = g[i][1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); m = Math.min(m, Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y)); } return m; };
  function involucro(p) { const s = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), m = v => { const o = []; for (const q of v) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; }; return [...m(s), ...m(s.reverse())]; }
  /* Rettangolo piu' piccolo che contiene la sagoma. asse: direzione del lato lungo, gradi da nord, 0-180. */
  function rettangolo(punti) {
    const h = involucro(punti); let m = null; if (h.length < 3) return null;
    h.forEach((a, i) => { const b = h[(i + 1) % h.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!n) return; const ux = (b[0] - a[0]) / n, uy = (b[1] - a[1]) / n; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (const p of h) { const u = p[0] * ux + p[1] * uy, v = -p[0] * uy + p[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const L = u1 - u0, C = v1 - v0; if (!m || L * C < m.L * m.C) m = L >= C ? { L, C, ux, uy } : { L: C, C: L, ux: -uy, uy: ux }; });
    return m && { lungo: m.L, corto: m.C, asse: ((Math.atan2(m.ux, -m.uy) / RAD) % 180 + 180) % 180 };
  }
  /* Falda: due falde uguali con il colmo a meta', lungo il lato lungo o (girato) lungo quello corto. az: falda piu' a sud. */
  function falda(r, girato = false) {
    const asse = (r.asse + (girato ? 90 : 0)) % 180, z = [(asse + 90) % 360, (asse + 270) % 360].sort((a, b) => Math.abs(a - 180) - Math.abs(b - 180)), t = x => Math.round(x * 10) / 10;
    return { largo: t(girato ? r.corto : r.lungo), prof: t((girato ? r.lungo : r.corto) / 2), az: Math.round(z[0]) % 360, az2: Math.round(z[1]) % 360 };
  }
  const ritaglia = (p, n) => { for (const [k, v, s] of [[0, 0, 1], [0, n, -1], [1, 0, 1], [1, n, -1]]) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[(i || p.length) - 1], b = p[i], ia = (a[k] - v) * s >= 0, ib = (b[k] - v) * s >= 0; if (ia !== ib) { const t = (v - a[k]) / (b[k] - a[k]); o.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } if (ib) o.push(b); } p = o; if (!p.length) break; } return p; };
  /* ---- catasto ----
     Il servizio non lascia leggere i dati alle pagine web, solo mostrare le immagini: qui si prepara la richiesta.
     lat, lon: punto di origine; q: riquadro in metri dall'origine {x, y, w, h}, con y verso sud; px: larghezza in punti.
     Trento e Bolzano hanno un catasto proprio, fuori da questo servizio. */
  const CATASTO = 'https://wms.cartografia.agenziaentrate.gov.it/inspire/wms/ows01.php', haCatasto = prov => !['TN', 'BZ'].includes(prov);
  function coordinate(lat, lon, [x, y]) { const c = TERRA * Math.cos(lat * RAD), m = Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) - y / c * 2 * Math.PI; return [(2 * Math.atan(Math.exp(m)) - Math.PI / 2) / RAD, lon + x / c * 360]; }
  function catasto(lat, lon, q, px) {
    const a = coordinate(lat, lon, [q.x, q.y + q.h]), b = coordinate(lat, lon, [q.x + q.w, q.y]), k = Math.min(1, 2048 / px, 2048 / (px * q.h / q.w)), f = x => x.toFixed(8);
    return `${CATASTO}?service=WMS&version=1.3.0&request=GetMap&layers=CP.CadastralParcel,fabbricati,strade,acque,codice_plla&styles=&crs=EPSG:6706&bbox=${f(a[0])},${f(a[1])},${f(b[0])},${f(b[1])}&width=${Math.round(px * k)}&height=${Math.round(px * k * q.h / q.w)}&format=image/png`;
  }
  /* Casa segnata a mano, angolo per angolo. gronda: di quanto il tetto sporge dai muri, che sono quelli del catasto. */
  function sagoma(p, gronda = 0) {
    const muro = p.length > 2 && rettangolo(p); if (!muro || muro.corto < .5) return null; const g = [...p, p[0]].map(q => q.slice()), a = area(g);
    return { id: 'mia', catasto: true, pezzi: [g], punti: p.map(q => q.slice()), area: a, muro, pieno: a / (muro.lungo * muro.corto), rett: { ...muro, lungo: muro.lungo + 2 * gronda, corto: muro.corto + 2 * gronda } };
  }
  const pulita = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  /* Zona attorno a un punto (lat, lon). Coordinate in metri dal punto. */
  function zona({ lat, lon, comune = '', leggi, testo }) {
    const lato = TERRA * Math.cos(lat * RAD) / 2 ** Z, [cx, cy] = riquadro(lat, lon), presi = { buildings: new Map(), addresses: new Map(), transportation: new Map() }, edifici = new Map(), numeri = [], vie = new Map(); let arch, versione;
    const apri = () => arch ||= testo(BASE + '?list-type=2&prefix=tiles/&delimiter=/').then(t => { const v = [...t.matchAll(/<Prefix>tiles\/(\d{4}-\d\d-\d\d\.\d+)\/<\/Prefix>/g)].map(m => m[1]).sort(); if (!v.length) throw new Error('mappa non trovata'); versione = v[v.length - 1]; return Object.fromEntries(Object.keys(presi).map(k => [k, archivio(`${BASE}tiles/${versione}/${k}.pmtiles`, leggi)])); }).catch(e => { arch = null; throw e; });
    const usa = { buildings(l, m, k) {
      for (const e of l.building ? l.building.elementi : []) { if (e.tipo !== 3 || !e.parti.length) continue; const p = e.parti.reduce((a, b) => area(b) > area(a) ? b : a), n = l.building.extent, id = e.dati.id || k + ':' + edifici.size, tagliato = p.some(q => q[0] < 0 || q[1] < 0 || q[0] > n || q[1] > n), d = edifici.get(id) || { id, pezzi: [], punti: [], area: 0, alto: e.dati.height > 0 ? e.dati.height : null, tagliato: false };
        d.tagliato ||= tagliato;
        const v = tagliato ? ritaglia(p, n) : p; d.punti.push(...p.map(m)); if (v.length > 2) { const w = v.map(m); if (w[0][0] !== w[w.length - 1][0] || w[0][1] !== w[w.length - 1][1]) w.push(w[0].slice()); d.pezzi.push(w); d.area += area(w); } d.rett = null; edifici.set(id, d); }
    }, addresses(l, m) { for (const e of l.address ? l.address.elementi : []) { const p = e.parti[0] && e.parti[0][0], n = l.address.extent; if (p && p[0] >= 0 && p[1] >= 0 && p[0] < n && p[1] < n && e.dati.street) numeri.push({ suo: !comune || pulita((/.*"value":"([^"]*)"/.exec(e.dati.address_levels || '') || [])[1]) === pulita(comune), via: e.dati.street, n: String(e.dati.number ?? ''), p: m(p), chiave: pulita(e.dati.street) }); }
    }, transportation(l, m, k) { for (const e of l.segment ? l.segment.elementi : []) if (e.tipo === 2 && e.dati.subtype !== 'rail' && e.dati.subtype !== 'water') { let nome = e.dati['@name'] || ''; if (!nome && e.dati.names) try { nome = JSON.parse(e.dati.names).primary || ''; } catch { /* senza nome */ } vie.set(k + ':' + vie.size, { nome, linee: e.parti.map(p => p.map(m)) }); } } };
    const TETTO = { transportation: 12e5 }; let scaricati = 0; const carica = (cosa, x, y) => { const k = x + ',' + y, g = presi[cosa]; if (!g.has(k)) { const p = apri().then(a => a[cosa](Z, x, y, TETTO[cosa])).then(b => { if (!b || b.grande) return; if (cosa === 'addresses') scaricati += b.length; const l = livelli(b), ext = (Object.values(l)[0] || {}).extent || 4096; usa[cosa](l, q => [(x + q[0] / ext - cx) * lato, (y + q[1] / ext - cy) * lato], k); }); p.catch(() => g.delete(k)); g.set(k, p); } return g.get(k); };
    /* riquadri che coprono x0..x1, y0..y1 (metri) */
    const copri = (cose, x0, y0, x1, y1) => { const v = []; for (let x = Math.floor(cx + x0 / lato); x <= Math.floor(cx + x1 / lato); x++) for (let y = Math.floor(cy + y0 / lato); y <= Math.floor(cy + y1 / lato); y++) for (const c of cose) v.push(carica(c, x, y)); return Promise.all(v); };
    const misura = e => { e.rett ||= rettangolo(e.punti); e.pieno = e.rett ? e.area / (e.rett.lungo * e.rett.corto) : 0; return e; };
    /* Un edificio a cavallo di due riquadri va misurato con tutti e due. */
    async function completa(e) { if (e.tagliato) { const x = e.punti.map(p => p[0]), y = e.punti.map(p => p[1]); await copri(['buildings'], Math.min(...x) - 1, Math.min(...y) - 1, Math.max(...x) + 1, Math.max(...y) + 1); } return misura(e); }
    /* Edifici sopra i 40 m2 dal piu' vicino, perche' i numeri civici sono segnati sulla strada. */
    const vicini = (p, max = 60) => [...edifici.values()].filter(e => e.area >= 40).map(e => ({ e, d: Math.min(...e.pezzi.map(g => distanza(p, g))) })).filter(x => x.d <= max).sort((a, b) => a.d - b.d).map(x => x.e);
    /* Cerca via e numero tra gli indirizzi scaricati, allargando a cerchi attorno a un punto. Il testo resta qui: in rete parte solo il riquadro.
       massimo: byte di indirizzi da scaricare (non compressi), per non esagerare nelle citta'. */
    const GENERICHE = new Set(['via', 'viale', 'corso', 'piazza', 'piazzale', 'vicolo', 'strada', 'largo', 'della', 'delle', 'dello', 'del', 'dei', 'degli', 'dal', 'alla']);
    const utili = t => { const v = pulita(t).split(' ').filter(x => x.length > 1 && !/^\d/.test(x) && !GENERICHE.has(x)), l = v.filter(x => x.length > 2); return l.length ? l : v; };
    async function cerca(t, { centro = [0, 0], raggio = 3, massimo = 4e7 } = {}) {
      let q = String(t).split(',')[0]; if (!utili(q).length) q = String(t); const c = pulita(comune); let testo_ = pulita(q); if (c && testo_.endsWith(' ' + c) && utili(testo_.slice(0, -c.length)).length) testo_ = testo_.slice(0, -c.length).trim();
      const num = pulita(t).split(' ').filter(x => /^\d{1,4}[a-z]?$/.test(x)), parole = utili(testo_); if (!parole.length) return { esito: 'vuoto' };
      const scegli = () => { let m = null; for (const a of numeri) { const w = a.parole ||= utili(a.via), n = parole.filter(x => w.includes(x)).length; if (!n) continue; const nn = pulita(a.n), preciso = num.includes(nn), tutta = n === parole.length || n === w.length;
        const s = (tutta ? 100 : 0) + 20 * n - 2 * (w.length - n) + (w.includes(parole[0]) ? 10 : 0) + (a.suo ? 50 : 0) + (preciso ? 9 : num.some(x => parseInt(x, 10) === parseInt(nn, 10)) ? 6 : 0) - Math.min(3, Math.hypot(a.p[0] - centro[0], a.p[1] - centro[1]) / 5000); if (!m || s > m.s) m = { s, a, preciso, tutta }; } return m; };
      const x0 = Math.floor(cx + centro[0] / lato), y0 = Math.floor(cy + centro[1] / lato), inizio = scaricati; let m = null, limite = false;
      for (let k = 0; k <= raggio && !limite; k++) { for (let i = -k; i <= k && !limite; i++) { const v = []; for (let j = -k; j <= k; j++) if (Math.max(Math.abs(i), Math.abs(j)) === k) v.push(carica('addresses', x0 + i, y0 + j)); await Promise.all(v); limite = scaricati - inizio > massimo; } m = scegli(); if (m && m.tutta && m.a.suo && (!num.length || m.preciso)) break; }
      if (!m || !m.tutta) return { esito: limite ? 'lontano' : 'niente' }; return { esito: !num.length ? 'via' : m.preciso ? 'numero' : 'vicino', indirizzo: m.a };
    }
    return { edifici, numeri, vie, copri, cerca, vicini, completa, misura, get versione() { return versione; } };
  }
  return { BASE, CATASTO, haCatasto, coordinate, catasto, sagoma, Z, indice, cartella, livelli, archivio, riquadro, rettangolo, falda, area, distanza, zona, pulita };
});
