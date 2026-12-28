/* Guida solare: dal comune al clima. Funzioni pure: nessuna ricerca in rete, l'indirizzo resta sul dispositivo. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(require('./motore.js')); else radice.LuogoSolare = fabbrica(radice.MotoreSolare);
})(typeof self !== 'undefined' ? self : this, function (M) {
  'use strict';
  const RAD = Math.PI / 180, G = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MEDIO = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344], L = 45;
  /* Temperature di progetto: DPR 1052/1977, allegato 1 (Gazzetta Ufficiale 6/2/1978), una per capoluogo. */
  const TP = { TO: -8, AL: -8, AT: -8, CN: -10, NO: -5, VC: -7, AO: -10, GE: 0, IM: 0, SP: 0, SV: 0, MI: -5, BG: -5, BS: -7, CO: -5, CR: -5, MN: -5, PV: -5, SO: -10, VA: -5, TN: -12, BZ: -15, VE: -5, BL: -10, PD: -3, RO: -5, TV: -5, VR: -5, VI: -5, TS: -5, GO: -5, PN: -5, UD: -5, BO: -5, FE: -5, FC: -5, MO: -5, PR: -5, PC: -5, RA: -5, RE: -5, AN: -2, AP: -2, MC: -2, PU: -2, FI: 0, AR: 0, GR: 0, LI: 0, LU: 0, MS: 0, PI: 0, SI: -2, PG: -2, TR: -2, RM: 0, FR: 0, LT: 2, RI: -3, VT: -2, NA: 2, AV: -2, BN: -2, CE: 0, SA: 2, AQ: -5, CH: 0, PE: 2, TE: 0, CB: -4, BA: 0, BR: 0, FG: 0, LE: 0, TA: 0, PZ: -3, MT: -2, RC: 3, CZ: -2, CS: -3, PA: 5, AG: 3, CL: 0, CT: 5, EN: -3, ME: 5, RG: 0, SR: 5, TP: 5, CA: 3, NU: 0, SS: 2 };
  const CAPO = { TO: 'Torino', AL: 'Alessandria', AT: 'Asti', CN: 'Cuneo', NO: 'Novara', VC: 'Vercelli', AO: 'Aosta', GE: 'Genova', IM: 'Imperia', SP: 'La Spezia', SV: 'Savona', MI: 'Milano', BG: 'Bergamo', BS: 'Brescia', CO: 'Como', CR: 'Cremona', MN: 'Mantova', PV: 'Pavia', SO: 'Sondrio', VA: 'Varese', TN: 'Trento', BZ: 'Bolzano', VE: 'Venezia', BL: 'Belluno', PD: 'Padova', RO: 'Rovigo', TV: 'Treviso', VR: 'Verona', VI: 'Vicenza', TS: 'Trieste', GO: 'Gorizia', PN: 'Pordenone', UD: 'Udine', BO: 'Bologna', FE: 'Ferrara', FC: 'Forlì', MO: 'Modena', PR: 'Parma', PC: 'Piacenza', RA: 'Ravenna', RE: 'Reggio nell\'Emilia', AN: 'Ancona', AP: 'Ascoli Piceno', MC: 'Macerata', PU: 'Pesaro', FI: 'Firenze', AR: 'Arezzo', GR: 'Grosseto', LI: 'Livorno', LU: 'Lucca', MS: 'Massa', PI: 'Pisa', SI: 'Siena', PG: 'Perugia', TR: 'Terni', RM: 'Roma', FR: 'Frosinone', LT: 'Latina', RI: 'Rieti', VT: 'Viterbo', NA: 'Napoli', AV: 'Avellino', BN: 'Benevento', CE: 'Caserta', SA: 'Salerno', AQ: 'L\'Aquila', CH: 'Chieti', PE: 'Pescara', TE: 'Teramo', CB: 'Campobasso', BA: 'Bari', BR: 'Brindisi', FG: 'Foggia', LE: 'Lecce', TA: 'Taranto', PZ: 'Potenza', MT: 'Matera', RC: 'Reggio di Calabria', CZ: 'Catanzaro', CS: 'Cosenza', PA: 'Palermo', AG: 'Agrigento', CL: 'Caltanissetta', CT: 'Catania', EN: 'Enna', ME: 'Messina', RG: 'Ragusa', SR: 'Siracusa', TP: 'Trapani', CA: 'Cagliari', NU: 'Nuoro', SS: 'Sassari' };
  /* Province nate dopo il 1977: si usa quella da cui sono nate. */
  const NATE = { BI: 'VC', VB: 'NO', LO: 'MI', LC: 'CO', MB: 'MI', PO: 'FI', PT: 'FI', RN: 'FC', KR: 'CZ', VV: 'CZ', BT: 'BA', FM: 'AP', IS: 'CB', OR: 'CA', SU: 'CA' };
  /* Zone di neve: NTC 2018, par. 3.4.2. Le province non elencate sono in zona III. */
  const NEVE = { A: 'AO BL BG BI BZ BS CO CN LC PN SO TO TN UD VB VC VI', M: 'AL AN AT BO CR FC LO MI MO MB NO PR PV PU PC RA RE RN TV VA', II: 'AR AP AV BA BT BN CB CH FM FE FI FG FR GE GO IM IS AQ SP LU MC MN MS PD PG PE PT PO RI RO SV TE TS VE VR' };
  const norm = s => ' ' + s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

  const ALIAS = { "Reggio nell'Emilia": [' reggio emilia '], 'Reggio di Calabria': [' reggio calabria '] };

  function carica(j) {
    const b = typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(j.dati, 'base64')) : Uint8Array.from(atob(j.dati), c => c.charCodeAt(0)), v = new DataView(b.buffer, b.byteOffset), nomi = j.nomi.split('|'), prov = j.prov.split('|');
    const chiavi = nomi.map(n => [norm(n), ...(n.includes('/') ? n.split('/').map(norm) : []), ...(ALIAS[n] || [])]);
    const A = { n: nomi.length, nomi, prov, chiavi }, bin = t => typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(t, 'base64')) : Uint8Array.from(atob(t), c => c.charCodeAt(0)), pg = j.pvgis ? bin(j.pvgis) : null;
    A.leggi = i => {
      const o = i * L, r = (k, f) => Array.from({ length: 12 }, (_, m) => f(b[o + 9 + k * 12 + m]));
      return { id: i, nome: nomi[i], prov: prov[i], regione: j.regioni[j.provReg[prov[i]]], quota: v.getInt16(o, true), gg: v.getInt16(o + 2, true), lat: v.getInt16(o + 4, true) / 100, lon: v.getInt16(o + 6, true) / 100, zona: 'ABCDEF'[b[o + 8]], t: r(0, x => x / 6 - 10), h: r(1, x => x / 33), dir: r(2, x => (x / 7 + 45) / 100),
        pvgis: pg && { resa: pg[i * 4] + 256 * pg[i * 4 + 1], varia: pg[i * 4 + 2] / 100, km: pg[i * 4 + 3] } };
    };
    let d = 9, rif = 0; for (let i = 0; i < A.n; i++) { const o = i * L, x = Math.hypot(v.getInt16(o + 4, true) / 100 - 45, (v.getInt16(o + 6, true) / 100 - 8) * .7); if (x < d) { d = x; rif = i; } }
    A.rif = A.leggi(rif); return A;
  }
  /* Comuni citati nell'indirizzo, dal piu' probabile: conta la sigla, poi la posizione (il comune sta in fondo), poi la lunghezza. */
  function cerca(A, testo) {
    const t = norm(testo || ''); if (t.trim().length < 3) return [];
    const sig = (testo.toUpperCase().match(/(?:\(|\s|,)([A-Z]{2})\)?\s*(?:,?\s*ITALIA)?\s*$/) || [])[1], out = [];
    for (let i = 0; i < A.n; i++) for (const k of A.chiavi[i]) { const p = t.lastIndexOf(k); if (p >= 0) { out.push({ i, fine: p + k.length, len: k.length, sig: sig && A.prov[i] === sig ? 1 : 0 }); break; } }
    if (!out.length) { const q = t.trim(); for (let i = 0; i < A.n && out.length < 8; i++) if (A.chiavi[i][0].startsWith(' ' + q)) out.push({ i, fine: 0, len: -A.chiavi[i][0].length, sig: 0 }); }
    const best = out.sort((a, b) => b.sig - a.sig || b.fine - a.fine || b.len - a.len || a.i - b.i);
    const omonimi = best.filter(x => best[0] && x.fine === best[0].fine && x.len === best[0].len && x.sig === best[0].sig);
    return { scelte: best.slice(0, 6).map(x => x.i), incerto: best.length > 0 && (omonimi.length > 1 || best[0].fine === 0) && best.length > 1 };
  }

  /* Rapporto tra irraggiamento sul piano e sull'orizzontale, media mensile (Liu-Jordan, diffusa isotropa, albedo 0,2). */
  function trasposizione(lat, m, fd, incl, az) {
    const d = 23.45 * Math.sin(2 * Math.PI * (284 + MEDIO[m]) / 365); let s = 0, o = 0;
    for (let h = -118.75; h < 120; h += 2.5) {
      const cz = Math.sin(lat * RAD) * Math.sin(d * RAD) + Math.cos(lat * RAD) * Math.cos(d * RAD) * Math.cos(h * RAD); if (cz <= 0.02) continue;
      const z = Math.acos(cz), sa = Math.cos(d * RAD) * Math.sin(h * RAD) / Math.sin(z), ca = (Math.sin(lat * RAD) * cz - Math.sin(d * RAD)) / (Math.cos(lat * RAD) * Math.sin(z)), azs = 180 + Math.atan2(sa, ca) / RAD;
      const ci = cz * Math.cos(incl * RAD) + Math.sin(z) * Math.sin(incl * RAD) * Math.cos((azs - az) * RAD); s += Math.max(0, ci); o += cz;
    }
    return fd * s / o + (1 - fd) * (1 + Math.cos(incl * RAD)) / 2 + 0.2 * (1 - Math.cos(incl * RAD)) / 2;
  }
  const suPiano = (c, incl, az) => c.h.map((h, m) => h * G[m] * trasposizione(c.lat, m, c.dir[m], incl, az));   // kWh/m2 al mese
  /* Fattori mensili rispetto al punto di riferimento 45N 8E: sole sul piano e temperatura. */
  function fattori(A, c, incl, az) { const a = suPiano(c, incl, az), b = suPiano(A.rif, incl, az); return a.map((x, m) => x / b[m] * (1 - 0.0038 * (c.t[m] - A.rif.t[m]))); }
  /* La forma dei mesi viene dal clima ERA5; il totale annuo e' agganciato a PVGIS, con il piano di confronto a 33 gradi sud. */
  function adatta(A, c, prod, incl, az, base33) {
    const f = fattori(A, c, incl, az); if (c.pvgis && base33) { const g = fattori(A, c, 33, 180), k = c.pvgis.resa / base33.reduce((a, x, m) => a + x * g[m], 0); f.forEach((x, m) => f[m] = x * k); }
    const ore = prod.ore.map((x, i) => x * f[M.calendario.mese[i]]); return { ...prod, ore, mesi: M.perMese(ore), anno: M.somma(ore) };
  }
  /* Sole sul piano in kWh/m2, agganciato a PVGIS: resa a 33 gradi sud diviso 0,777, il rapporto medio tra resa (perdite 14%) e sole nei 527 punti. */
  function soleTarato(c, incl, az) { const h = suPiano(c, incl, az); if (!c.pvgis) return h; const k = c.pvgis.resa / .777 / suPiano(c, 33, 180).reduce((a, x) => a + x, 0); return h.map(x => x * k); }
  /* Temperatura esterna di progetto, con la regola di quota dell'allegato (1 °C ogni 200 m, solo oltre 200 m di differenza). */
  function tProgetto(A, c) {
    const p = NATE[c.prov] || c.prov, base = TP[p], i = A.nomi.findIndex((n, k) => n === CAPO[p] && A.prov[k] === p), q = i >= 0 ? A.leggi(i).quota : c.quota, dq = c.quota - q;
    return { t: dq > 200 ? base - dq / 200 : base, base, da: CAPO[p], dq };
  }
  function neve(c) {
    const z = Object.keys(NEVE).find(k => NEVE[k].split(' ').includes(c.prov)) || 'III', a = c.quota, f = { A: [1.5, 1.39, 728], M: [1.5, 1.35, 602], II: [1, .85, 481], III: [.6, .51, 481] }[z];
    const suolo = a <= 200 ? f[0] : f[1] * (1 + (a / f[2]) ** 2); return { zona: { A: 'I alpina', M: 'I mediterranea', II: 'II', III: 'III' }[z], suolo, fuori: a > 1500 };
  }
  const tettoNeve = (c, incl) => neve(c).suolo * (incl <= 30 ? .8 : incl >= 60 ? 0 : .8 * (60 - incl) / 30);
  /* Temperatura di cella media pesata sul sole, mese per mese, nel punto di riferimento. */
  function cellaMedia(meteo) {
    const s = new Float64Array(12), g = new Float64Array(12);
    for (let i = 0; i < M.ORE; i++) { const j = M.utcDi(i), x = meteo.G[j], m = M.calendario.mese[i]; if (x > 0) { s[m] += x * (meteo.T[j] + x / (26.9 + 6.2 * (meteo.W ? meteo.W[j] : 1))); g[m] += x; } }
    return Array.from(s, (x, m) => x / g[m]);
  }

  /* Moduli a confronto: dati di targa dei costruttori, prezzi indicativi IVA esclusa di dicembre 2026. */
  const MODULI = [
    { id: 'trina', nome: 'Trina Vertex S+ 450', tec: 'TOPCon', wp: 450, gP: -.29, a: 1.762, l: 1.134, neve: 5400, anno1: 1, calo: .4, gar: '25 / 30', prezzo: 75, pvel: '8 prove su 8' },
    { id: 'jinko', nome: 'Jinko Tiger Neo 450', tec: 'TOPCon', wp: 450, gP: -.29, a: 1.762, l: 1.134, neve: 6000, anno1: 1, calo: .4, gar: '15 / 30', prezzo: 70, pvel: '7 prove su 8' },
    { id: 'longi', nome: 'LONGi Hi-MO X10 475', tec: 'contatti posteriori', wp: 475, gP: -.26, a: 1.8, l: 1.134, neve: 5400, anno1: 1, calo: .35, gar: '15 / 30', prezzo: 76, pvel: '7 prove su 8' },
    { id: 'aiko', nome: 'AIKO Neostar 475', tec: 'contatti posteriori', wp: 475, gP: -.26, a: 1.757, l: 1.134, neve: 5400, anno1: 1, calo: .35, gar: '15-25 / 30', prezzo: 89, pvel: '7 prove su 8' },
    { id: 'rec', nome: 'REC Alpha Pure-RX 460', tec: 'eterogiunzione', wp: 460, gP: -.24, a: 1.728, l: 1.205, neve: 7000, anno1: 2, calo: .25, gar: '25 / 25', prezzo: 180, pvel: 'non trovato' }
  ];
  /* o: resa kWh/kWp del luogo con il modulo di riferimento, peso mensile, valore €/kWh, kwp voluti, area di tetto (null = libera), quanti(modulo): moduli che entrano, se il tetto e' misurato. */
  function confrontaModuli({ c, rif, cella, mesi, resa, valore, kwp, area, quanti = null, incl, ricarico = 1.276 * 1.1, prezzi = {}, anni = 25 }) {
    const tot = mesi.reduce((a, x) => a + x, 0), tc = mesi.reduce((a, x, m) => a + x * (cella[m] + (c ? c.t[m] - rif.t[m] : 0)), 0) / tot, carico = c ? tettoNeve(c, incl) : 0;
    const righe = MODULI.map(x => {
      const amp = x.a * x.l, max = quanti ? quanti(x) : area > 0 ? Math.floor(area / (amp * 1.06)) : Infinity, serve = Math.ceil(kwp * 1000 / x.wp - .02), n = Math.min(serve, max), k = n * x.wp / 1000;
      const r = resa * (1 + (x.gP + .29) / 100 * (tc - 25)); let vita = 0; for (let t = 1; t <= anni; t++) vita += 1 - x.anno1 / 100 - (t - 1) * x.calo / 100;
      const prezzo = prezzi[x.id] ?? x.prezzo, costo = n * prezzo * ricarico, energia = k * r * vita;
      return { ...x, prezzo, n, manca: n < serve, kwp: k, resa: r, eff: x.wp / amp / 10, energia, costo, netto: energia * valore - costo, reggeNeve: x.neve / 1.5 / 1000 >= carico, portata: x.neve / 1.5 / 1000 };
    });
    /* a parita' di potenza conta il guadagno per kWp; con tetto limitato il guadagno totale */
    const stretto = righe.some(x => x.manca), punto = x => (stretto ? x.netto : x.netto / x.kwp), idonei = righe.filter(x => x.reggeNeve && x.n > 0).sort((a, b) => punto(b) - punto(a));
    return { righe: righe.sort((a, b) => (b.n > 0 ? punto(b) : -1e9) - (a.n > 0 ? punto(a) : -1e9)), stretto, migliore: idonei[0] || null, tCella: tc, carico };
  }
  return { carica, cerca, trasposizione, suPiano, soleTarato, fattori, adatta, tProgetto, neve, tettoNeve, cellaMedia, MODULI, confrontaModuli, G };
});
