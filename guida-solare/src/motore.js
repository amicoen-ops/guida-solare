/* Guida solare: motore di calcolo.
   Funzioni pure: nessun accesso a pagina, rete o Home Assistant.
   Convenzioni (le stesse di Home Assistant): energia kWh per periodo e >= 0, potenza kW media oraria,
   azimut 0-360 con 180 = Sud, tempi in ore locali, null = dato mancante (mai 0). */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica();
  else radice.MotoreSolare = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RAD = Math.PI / 180, GIORNI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const ORE = 8760;

  /* PVGIS 5.3, 45N 8E, 1 kWp orizzontale, perdite 14%: valori mensili pubblicati (kWh). */
  const PVGIS_ORIZZ = [39.09, 54.58, 94.00, 115.90, 139.72, 150.62, 160.03, 137.60, 100.64, 64.94, 36.87, 31.48];

  /* Tecnologie di accumulo. "fonte" dice da dove viene il numero, "stato" quanto e' solido. */
  const BATTERIE = {
    lfp: { nome: 'Litio ferro fosfato (LFP)', breve: 'LFP', resa: 0.90, vuotoW: 20, dod: 0.90, cPot: 0.5, cicli: 6000, anni: 15, fine: 0.70, eurKWh: 600,
      note: 'La più diffusa nelle case. Consumo a vuoto molto diverso da un prodotto all’altro: da 4 a 64 W nei test HTW Berlin 2026.', stato: 'buono' },
    nmc: { nome: 'Litio NMC (ioni di litio)', breve: 'Li-ion NMC', resa: 0.90, vuotoW: 20, dod: 0.90, cPot: 0.5, cicli: 3000, anni: 12, fine: 0.70, eurKWh: 650,
      note: 'Più compatta, meno cicli dichiarati. Frequente negli impianti installati fino a pochi anni fa.', stato: 'medio' },
    sale: { nome: 'Batteria al sale (sodio-nichel cloruro)', breve: 'Al sale', resa: 0.80, vuotoW: 36, dod: 0.80, cPot: 0.25, cicli: 4500, anni: 15, fine: 0.80, eurKWh: 1200,
      note: 'Lavora a circa 265-300 °C: il riscaldamento interno consuma sempre, circa 230 kWh l’anno in uno studio su una casa reale. Verificare chi garantisce assistenza: il produttore svizzero innovenergy ha chiesto l’insolvenza nel 2024.', stato: 'debole' },
    ioni: { nome: 'Ioni di sodio', breve: 'Ioni di sodio', resa: 0.88, vuotoW: 20, dod: 0.90, cPot: 0.5, cicli: 4000, anni: 12, fine: 0.70, eurKWh: 700,
      note: 'Non è la batteria al sale: è una tecnologia diversa e recente. Pochi dati indipendenti, valori da sostituire con quelli della scheda tecnica.', stato: 'ipotesi' }
  };

  const somma = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };

  function b64u16(testo) {
    const bin = typeof atob === 'function' ? atob(testo) : Buffer.from(testo, 'base64').toString('binary');
    const n = bin.length / 2, out = new Uint16Array(n);
    for (let i = 0; i < n; i++) out[i] = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8);
    return out;
  }

  /* ---------- Calendario 2026 (non bisestile), ora locale italiana ---------- */
  const FESTE = new Set(['1-1', '1-6', '4-6', '4-25', '5-1', '6-2', '8-15', '10-4', '11-1', '12-8', '12-25', '12-26']);
  const calendario = (() => {
    const mese = new Uint8Array(ORE), ora = new Uint8Array(ORE), tipo = new Uint8Array(ORE), fascia = new Uint8Array(ORE), giorno = new Uint16Array(ORE);
    let i = 0, g = 0;
    for (let m = 0; m < 12; m++) for (let d = 1; d <= GIORNI[m]; d++, g++) {
      const sett = (4 + g) % 7;                       // 1/1/2026 = giovedi (0 = domenica)
      const festa = sett === 0 || FESTE.has((m + 1) + '-' + d);
      const t = festa ? 2 : sett === 6 ? 1 : 0;       // 0 feriale, 1 sabato, 2 domenica o festa
      for (let h = 0; h < 24; h++, i++) {
        mese[i] = m; ora[i] = h; tipo[i] = t; giorno[i] = g;
        fascia[i] = t === 2 ? 3 : t === 1 ? (h >= 7 && h < 23 ? 2 : 3)
          : h >= 8 && h < 19 ? 1 : (h === 7 || (h >= 19 && h < 23)) ? 2 : 3;
      }
    }
    return { mese, ora, tipo, fascia, giorno };
  })();
  /* Ora legale 2026: dal 29 marzo al 25 ottobre. Ora UTC da cui leggere il sole per l'ora locale i. */
  const LEG_DA = 87 * 24 + 2, LEG_A = 297 * 24 + 3;
  const utcDi = i => (i - (i >= LEG_DA && i < LEG_A ? 2 : 1) + ORE) % ORE;

  /* ---------- Sole ---------- */
  function posizioneSole(oraUtc, lat, lon) {
    const g = 2 * Math.PI / 365 * (Math.floor(oraUtc / 24) + ((oraUtc % 24) - 12) / 24);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const H = ((oraUtc % 24) * 60 + eq + 4 * lon) / 4 - 180, h = H * RAD, f = lat * RAD;
    const cz = Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(h);
    const zen = Math.acos(Math.max(-1, Math.min(1, cz)));
    const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(f) - Math.tan(dec) * Math.cos(f)) / RAD + 180;
    return { zenit: zen / RAD, azimut: (az + 360) % 360 };
  }
  function cosIncidenza(zenit, azSole, incl, azPiano) {
    return Math.cos(zenit * RAD) * Math.cos(incl * RAD) + Math.sin(zenit * RAD) * Math.sin(incl * RAD) * Math.cos((azSole - azPiano) * RAD);
  }
  function irraggiamentoIsotropo({ dni, ghi, dhi, zenit, azSole, incl, azPiano, albedo = 0.2 }) {
    const c = cosIncidenza(zenit, azSole, incl, azPiano);
    const diretta = dni * Math.max(0, c), diffusa = dhi * (1 + Math.cos(incl * RAD)) / 2, riflessa = ghi * albedo * (1 - Math.cos(incl * RAD)) / 2;
    return { aoi: Math.acos(c) / RAD, diretta, diffusa, riflessa, totale: diretta + diffusa + riflessa };
  }
  /* Hay-Davies: parte della diffusa arriva dalla direzione del sole. */
  function diffusaHayDavies(dhi, dni, dniExtra, cosI, cosZ, incl) {
    const A = Math.min(1, Math.max(0, dni / dniExtra)), Rb = Math.max(0, cosI) / Math.max(cosZ, 0.01745);
    return { circ: dhi * A * Rb, cielo: dhi * (1 - A) * (1 + Math.cos(incl * RAD)) / 2 };
  }
  const AR = 0.16, IAM0 = 1 - Math.exp(-1 / AR);
  const iamDiretta = c => c <= 0 ? 0 : (1 - Math.exp(-c / AR)) / IAM0;
  function iamDiffusa(incl) {
    const c1 = 4 / (3 * Math.PI), c2 = 0.5 * AR - 0.154, b = Math.max(1e-6, incl) * RAD, s = Math.sin(b);
    const ts = s + (Math.PI - b - s) / (1 + Math.cos(b)), tr = s + (b - s) / (1 - Math.cos(b));
    return { cielo: 1 - Math.exp(-(c1 + c2 * ts) * ts / AR), terra: incl < 0.01 ? 0 : 1 - Math.exp(-(c1 + c2 * tr) * tr / AR) };
  }
  const temperaturaCella = (G, Ta, v, u0 = 26.9, u1 = 6.2) => Ta + G / (u0 + u1 * v);
  const HULD = [-0.017237, -0.040465, -0.004702, 0.000149, 0.000170, 0.000005];
  function potenzaHuld(G, Tc, pstc) {
    if (G <= 0) return 0;
    const g = G / 1000, t = Tc - 25, l = Math.log(g), k = HULD;
    return Math.max(0, pstc * g * (1 + k[0] * l + k[1] * l * l + k[2] * t + k[3] * t * l + k[4] * t * l * l + k[5] * t * t));
  }
  const potenzaLineare = (G, Tc, pstc, gamma) => pstc * G / 1000 * (1 + gamma * (Tc - 25));
  const perditeComposte = l => 1 - l.reduce((p, x) => p * (1 - x), 1);

  function caricaMeteo(b64) {
    const a = b64u16(b64), m = { G: new Float32Array(ORE), Gb: new Float32Array(ORE), Gd: new Float32Array(ORE), T: new Float32Array(ORE), W: new Float32Array(ORE), lat: 45, lon: 8, scarto: 0.1761 };
    for (let i = 0; i < ORE; i++) { m.G[i] = a[5 * i]; m.Gb[i] = a[5 * i + 1]; m.Gd[i] = a[5 * i + 2]; m.T[i] = (a[5 * i + 3] - 500) / 10; m.W[i] = a[5 * i + 4] / 10; }
    return m;
  }
  /* Produzione oraria di 1 kWp in ora UTC, kWh, con perdite di sistema L (frazione). */
  function produzioneUtc(meteo, incl, az, L, integrato) {
    const out = new Float64Array(ORE), poa = new Float64Array(ORE), iam = iamDiffusa(incl);
    for (let i = 0; i < ORE; i++) {
      const g = meteo.G[i]; if (g <= 0) continue;
      const s = posizioneSole(i + meteo.scarto, meteo.lat, meteo.lon), cz = Math.cos(s.zenit * RAD);
      const c = cosIncidenza(s.zenit, s.azimut, incl, az), giorno = Math.floor(i / 24);
      const dir = s.zenit < 90 ? meteo.Gb[i] * Math.max(0, c) : 0;
      const extra = 1361 * (1 + 0.034 * Math.cos(2 * Math.PI * (giorno - 2) / 365));
      const d = s.zenit < 90 ? diffusaHayDavies(meteo.Gd[i], meteo.Gb[i], extra, c, cz, incl) : { circ: 0, cielo: meteo.Gd[i] * (1 + Math.cos(incl * RAD)) / 2 };
      const rif = g * 0.2 * (1 - Math.cos(incl * RAD)) / 2, k = iamDiretta(c);
      poa[i] = dir + d.circ + d.cielo + rif;
      const eff = (dir + d.circ) * k + d.cielo * iam.cielo + rif * iam.terra;
      const Tc = temperaturaCella(eff, meteo.T[i], meteo.W[i]) + (integrato ? 0.012 * eff : 0);
      out[i] = potenzaHuld(eff, Tc, 1) * (1 - L);
    }
    return { e: out, poa };
  }
  function perMese(serie) { const m = new Array(12).fill(0); for (let i = 0; i < ORE; i++) m[calendario.mese[i]] += serie[i]; return m; }

  /* Fattori che portano l'anno tipo sulla media pluriennale PVGIS dello stesso punto. */
  let cacheFattori = null;
  function fattoriMedi(meteo) {
    if (cacheFattori && cacheFattori.m === meteo) return cacheFattori.f;
    const base = perMese(produzioneUtc(meteo, 0, 180, 0.14, false).e), f = base.map((b, m) => PVGIS_ORIZZ[m] / b);
    cacheFattori = { m: meteo, f }; return f;
  }
  /* Falde: [{kwp, incl, az}]. pvgis: 12 valori mensili dell'intero impianto (kWh) oppure annuo in kWh/kWp. */
  function produzione(meteo, { falde, perdite = 0.14, ombre = 0, integrato = false, acMax = Infinity, pvgisMesi = null, resaAnnua = null }) {
    const tot = new Float64Array(ORE), f = fattoriMedi(meteo);
    for (const x of falde) {
      if (!(x.kwp > 0)) continue;
      const u = produzioneUtc(meteo, x.incl, x.az, perdite, integrato).e;
      for (let i = 0; i < ORE; i++) { const j = utcDi(i); tot[i] += u[j] * f[calendario.mese[i]] * x.kwp * (1 - ombre); }
    }
    if (pvgisMesi) { const m = perMese(tot); for (let i = 0; i < ORE; i++) { const k = calendario.mese[i]; tot[i] *= m[k] > 0 ? pvgisMesi[k] * (1 - ombre) / m[k] : 0; } }
    else if (resaAnnua) { const k = falde.reduce((s, x) => s + x.kwp, 0) * resaAnnua / somma(tot); for (let i = 0; i < ORE; i++) tot[i] *= k; }
    let tagliata = 0;
    for (let i = 0; i < ORE; i++) if (tot[i] > acMax) { tagliata += tot[i] - acMax; tot[i] = acMax; }
    return { ore: tot, mesi: perMese(tot), anno: somma(tot), tagliata };
  }

  /* ---------- Consumi ---------- */
  function casuale(seme) { let a = seme >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* profilo: 864 valori ARERA (mese x tipo giorno x ora). irregolare: 0 = media di molte famiglie; >0 = singola casa. */
  function consumi({ profilo, annuo, irregolare = 1, spostaKWhGiorno = 0 }) {
    const c = new Float64Array(ORE), r = casuale(20261228);
    for (let i = 0; i < ORE; i++) {
      const k = calendario.mese[i] * 72 + calendario.tipo[i] * 24 + calendario.ora[i];
      const u = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
      c[i] = profilo[k] * (irregolare > 0 ? 0.25 + 0.75 * Math.exp(irregolare * u - irregolare * irregolare / 2) : 1);
    }
    const mAtteso = perMese(Float64Array.from({ length: ORE }, (_, i) => profilo[calendario.mese[i] * 72 + calendario.tipo[i] * 24 + calendario.ora[i]])), m = perMese(c), t = somma(mAtteso);
    for (let i = 0; i < ORE; i++) { const k = calendario.mese[i]; c[i] *= mAtteso[k] / m[k] * annuo / t; }
    return spostaKWhGiorno > 0 ? spostaCarichi(c, spostaKWhGiorno) : c;
  }
  /* Toglie fino a q kWh al giorno dalle ore 18-23 (al massimo il 60% di ogni ora) e li mette tra le 11 e le 15. */
  function spostaCarichi(c, q) {
    const o = Float64Array.from(c);
    for (let g = 0; g < 365; g++) {
      let disp = 0; for (let h = 18; h < 24; h++) disp += o[g * 24 + h] * 0.6;
      const x = Math.min(q, disp); if (x <= 0) continue;
      for (let h = 18; h < 24; h++) o[g * 24 + h] -= o[g * 24 + h] * 0.6 * x / disp;
      for (let h = 11; h < 15; h++) o[g * 24 + h] += x / 4;
    }
    return o;
  }

  /* ---------- Accumulo ---------- */
  /* b: {nom, dod, resa, pot (kW), vuotoW, soh}. Priorita': casa, batteria, rete. Nessuna carica dalla rete. */
  function simula(pv, carico, b, opz = {}) {
    const n = pv.length, cu = b && b.nom > 0 ? b.nom * b.dod * (b.soh ?? 1) : 0, eta = cu ? Math.sqrt(b.resa) : 1, P = cu ? b.pot : 0, aux = cu ? (b.vuotoW || 0) / 1000 : 0;
    const F = opz.fascia || calendario.fascia, conSerie = !!opz.serie;
    let S = opz.s0 ?? 0, S0, r;
    for (let giro = 0; giro < (opz.unGiro ? 1 : 6); giro++) {
      S0 = S; r = { pv: 0, carico: 0, diretto: 0, carica: 0, scarica: 0, immissione: 0, prelievo: 0, vuoto: 0, prelF: [0, 0, 0, 0], imm: null };
      if (conSerie) r.serie = { diretto: new Float64Array(n), scarica: new Float64Array(n), carica: new Float64Array(n), prelievo: new Float64Array(n), immissione: new Float64Array(n), stato: new Float64Array(n) };
      for (let i = 0; i < n; i++) {
        const L = carico[i] + aux, p = pv[i], d = p < L ? p : L, sur = p - d, def = L - d;
        const c = cu ? Math.max(0, Math.min(sur, P, (cu - S) / eta)) : 0; S += c * eta;
        const q = cu ? Math.max(0, Math.min(def, P, S * eta)) : 0; S -= q / eta;
        const im = sur - c, pr = def - q;
        r.pv += p; r.carico += carico[i]; r.vuoto += aux; r.diretto += d; r.carica += c; r.scarica += q; r.immissione += im; r.prelievo += pr; r.prelF[F[i] || 0] += pr;
        if (conSerie) { const s = r.serie; s.diretto[i] = d; s.carica[i] = c; s.scarica[i] = q; s.immissione[i] = im; s.prelievo[i] = pr; s.stato[i] = S; }
      }
      if (Math.abs(S - S0) < 1e-6) break;
    }
    r.deltaS = S - S0; r.eta = eta;
    r.autoconsumo = r.pv > 0 ? (r.pv - r.immissione) / r.pv : 0;
    r.autosufficienza = r.carico > 0 ? Math.max(0, 1 - r.prelievo / r.carico) : 0;
    r.cicli = cu ? r.scarica / eta / (b.nom * b.dod) : 0;
    r.efficienzaReale = r.carica > 0 ? Math.max(0, (r.scarica - r.vuoto) / r.carica) : null;
    return r;
  }

  /* Potenza che serve per l'autosufficienza. pv1: produzione oraria di 1 kWp; batteria: capacita' nominale -> oggetto batteria o null.
     pareggio: in un anno produci quanto consumi. isola: la rete da' al massimo 1 - soglia del consumo; null se non basta nemmeno il limite. */
  function autosufficienza({ pv1, consumi: L, batteria, capacita = [], soglia = .99, limite = 60 }) {
    const resa = somma(pv1), anno = somma(L), pareggio = resa > 0 ? anno / resa : null, copre = (k, b) => simula(pv1.map(x => x * k), L, b).autosufficienza;
    const isola = capacita.map(cap => {
      const b = batteria(cap); if (!(resa > 0)) return { cap, kwp: null };
      let lo = pareggio, hi = pareggio * limite; if (copre(hi, b) < soglia) return { cap, kwp: null };
      while (hi / lo > 1.01) { const m = Math.sqrt(lo * hi); if (copre(m, b) >= soglia) hi = m; else lo = m; }
      return { cap, kwp: hi };
    });
    return { pareggio, isola, consumo: anno };
  }

  /* ---------- Economia ---------- */
  function van(tasso, flussi) { return flussi.reduce((s, x, t) => s + x / Math.pow(1 + tasso, t), 0); }
  function tir(flussi) {
    let a = -0.95, b = 1.5; const fa = van(a, flussi), fb = van(b, flussi);
    if (!(fa > 0 && fb < 0)) return null;
    for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (van(m, flussi) > 0) a = m; else b = m; }
    return (a + b) / 2;
  }
  /* Primo momento (anni, con decimali) in cui l'investimento e' recuperato. */
  function rientro(flussi) {
    let cum = flussi[0]; if (cum >= 0) return 0;
    for (let t = 1; t < flussi.length; t++) { const p = cum; cum += flussi[t]; if (cum >= 0) return t - 1 + -p / flussi[t]; }
    return null;
  }
  /* Momento dal quale il saldo resta >= 0 fino alla fine, sostituzioni comprese (null se alla fine e' in perdita). */
  function rientroStabile(flussi) {
    let cum = 0, ultimo = 0; const c = flussi.map(x => (cum += x));
    if (c[c.length - 1] < 0) return null;
    for (let t = 0; t < c.length; t++) if (c[t] < -1e-9) ultimo = t + 1;
    if (ultimo === 0) return 0;
    return ultimo - 1 + -c[ultimo - 1] / (c[ultimo] - c[ultimo - 1]);
  }
  const costoEnergia = (r, pz) => pz.f1 != null ? r.prelF[1] * pz.f1 + (r.prelF[2] + r.prelF[3] + r.prelF[0]) * (pz.f23 ?? pz.f1) : r.prelievo * pz.acquisto;

  /* Vita utile dell'accumulo: la piu' corta tra calendario e cicli. */
  const vitaBatteria = (b, cicliAnno) => Math.min(b.anni, cicliAnno > 0 ? b.cicli / cicliAnno : Infinity);

  /* Valuta un investimento contro una situazione di partenza.
     prima/dopo: {pv: Float64Array (anno 1), batteria: {...}|null}; stessi consumi (o consumiDopo). */
  function valuta(o) {
    const { consumi: L, prima, dopo, prezzi, costi, fisco = {}, anni = 25, degrado = 0.005, tasso = 0.03 } = o, Ld = o.consumiDopo || L;
    /* fine: { vita, smonta, rimonta }: anni che restano ai pannelli, spesa per toglierli e per metterne di nuovi. Dopo il cambio la resa torna piena. */
    const fineP = costi.fine && costi.fine.vita > 0 ? { smonta: 0, rimonta: 0, ...costi.fine, vita: Math.max(1, Math.round(costi.fine.vita)) } : null, etaP = t => fineP ? (t - 1) % fineP.vita : t - 1;
    const kFine = Math.pow(1 - degrado, anni - 1), scala = (v, k) => v && Float64Array.from(v, x => x * k);
    const nullo = new Float64Array(ORE);
    function punti(s, car) {                                  // simulazioni ai 4 estremi: impianto nuovo/vecchio, batteria nuova/a fine vita
      const pv = s.pv || nullo, b = s.batteria, pvF = scala(pv, kFine);
      const A = simula(pv, car, b), B = simula(pvF, car, b);
      if (!b) return { A, B, C: A, D: B, vita: Infinity };
      const bf = { ...b, soh: b.fine };
      return { A, B, C: simula(pv, car, bf), D: simula(pvF, car, bf), vita: Math.max(1, vitaBatteria(b, A.cicli)) };
    }
    const P0 = punti(prima, L), P1 = punti(dopo, Ld);
    const anno = (P, t) => {                                  // t = 1..anni
      const x = kFine < 1 ? (1 - Math.pow(1 - degrado, P === P1 ? etaP(t) : t - 1)) / (1 - kFine) : 0;
      const eta = P.vita === Infinity ? 0 : ((t - 1) % Math.max(1, Math.round(P.vita))) / Math.max(1, Math.round(P.vita));
      const mix = k => (P.A[k] * (1 - x) + P.B[k] * x) * (1 - eta) + (P.C[k] * (1 - x) + P.D[k] * x) * eta;
      const mixF = i => (P.A.prelF[i] * (1 - x) + P.B.prelF[i] * x) * (1 - eta) + (P.C.prelF[i] * (1 - x) + P.D.prelF[i] * x) * eta;
      return { prelievo: mix('prelievo'), immissione: mix('immissione'), pv: mix('pv'), prelF: [0, 1, 2, 3].map(mixF) };
    };
    const pImm = t => (prezzi.anniSsp > 0 && t <= prezzi.anniSsp ? prezzi.ssp : prezzi.vendita * (1 - (fisco.irpefVendita || 0)));
    const crescita = t => Math.pow(1 + (prezzi.aumento || 0), t - 1);
    /* curva(t): di quanto cambia il prezzo che paghi nell'anno t rispetto a oggi; con la curva l'energia ceduta resta al prezzo di oggi. inflazione: su manutenzione e ricambi.
       tassa: { kwh, da }: €/kWh sull'energia autoconsumata in piu', dall'anno "da" del conto. */
    const kA = prezzi.curva || crescita, kV = prezzi.curva ? () => 1 : crescita, infl = t => Math.pow(1 + (prezzi.inflazione || 0), t - 1), tassa = prezzi.tassa && prezzi.tassa.kwh > 0 ? prezzi.tassa : null;
    const C0 = Math.max(0, costi.totale - (costi.contributo || 0)), detraibile = Math.min(C0, fisco.tetto ?? 96000) * (fisco.aliquota || 0);
    const rata = Math.min(detraibile / 10, fisco.irpefDisponibile ?? Infinity);
    const flussi = [-C0], dettaglio = [], vita = P1.vita === Infinity ? null : Math.max(1, Math.round(P1.vita));
    for (let t = 1; t <= anni; t++) {
      const e0 = anno(P0, t), e1 = anno(P1, t), a0 = costoEnergia(e0, prezzi), a1 = costoEnergia(e1, prezzi), k = o.fattore ?? 1, senza = a0 * kA(t) - e0.immissione * pImm(t) * kV(t);
      const risparmio = (senza - a1 * kA(t) + e1.immissione * pImm(t) * kV(t)) * k, detr = t <= 10 ? rata : 0;
      const imposta = tassa && t >= tassa.da ? Math.max(0, (e1.pv - e1.immissione) - (e0.pv - e0.immissione)) * tassa.kwh : 0;
      let sost = 0;
      if (vita && t % vita === 0 && t < anni) sost += (costi.sostBatteria ?? 0);
      if ((costi.inverterAnni || [costi.inverterAnno]).includes(t) && t < anni) sost += costi.inverter || 0;
      if (fineP && t % fineP.vita === 0) sost += fineP.smonta + (t < anni ? fineP.rimonta : 0);
      sost *= infl(t);
      const man = (typeof costi.manutenzione === 'function' ? costi.manutenzione(t) : costi.manutenzione || 0) * infl(t);
      const f = risparmio + detr - man - sost - imposta, acquistoBase = (a0 - a1) * k;
      flussi.push(f); dettaglio.push({ anno: t, risparmio, detrazione: detr, manutenzione: man, sostituzioni: sost, tassa: imposta, senza, con: senza - risparmio, acquistoBase, altro: f - acquistoBase * kA(t), flusso: f });
    }
    let cum = 0;
    return {
      investimento: C0, risparmioAnno1: dettaglio[0].risparmio, detrazioneAnnua: rata, detrazionePersa: Math.max(0, detraibile / 10 - rata) * 10,
      flussi, dettaglio, cumulato: flussi.map(x => (cum += x)), /* il rientro e' quello definitivo, ricambi compresi; primo = primo pareggio */ rientro: rientroStabile(flussi), primo: rientro(flussi), rientroAttualizzato: rientro(flussi.map((x, t) => x / Math.pow(1 + tasso, t))),
      van: van(tasso, flussi), tir: tir(flussi), vitaBatteria: vita, prima: P0.A, dopo: P1.A, dopoFineVita: P1.C
    };
  }
  /* Costo di 1 kWh prodotto (LCOE) dal solo fotovoltaico. */
  function lcoe({ costo, energiaAnno1, costiAnnui = 0, sostituzioni = {}, degrado = 0.005, tasso = 0.03, anni = 25 }) {
    let c = costo, e = 0;
    for (let t = 1; t <= anni; t++) { const k = Math.pow(1 + tasso, t); c += (costiAnnui + (sostituzioni[t] || 0)) / k; e += energiaAnno1 * Math.pow(1 - degrado, t - 1) / k; }
    return e > 0 ? c / e : null;
  }

  /* ---------- Diagnosi ---------- */
  function diagnosi({ attesiMesi, misuratiMesi, eta, degrado = 0.005, stringhe = 0 }) {
    const k = Math.pow(1 - degrado, Math.max(0, eta)), mesi = [];
    let A = 0, M = 0;
    for (let m = 0; m < 12; m++) {
      const a = attesiMesi[m] * k, x = misuratiMesi[m];
      mesi.push({ mese: m, atteso: a, misurato: x, indice: x == null || !(a > 0) ? null : x / a });
      if (x != null) { A += a; M += x; }
    }
    const validi = mesi.filter(x => x.indice != null), indice = A > 0 ? M / A : null, segnali = [];
    const media = q => { const v = mesi.filter(x => q.includes(x.mese) && x.indice != null); const a = v.reduce((s, x) => s + x.atteso, 0); return v.length ? v.reduce((s, x) => s + x.misurato, 0) / a : null; };
    const inverno = media([10, 11, 0, 1]), estate = media([4, 5, 6, 7]);
    if (indice != null) {
      const perdita = 1 - indice;
      if (validi.length < 12) segnali.push({ peso: 0, titolo: 'Letture incomplete', testo: 'Mancano ' + (12 - validi.length) + ' mesi: il confronto stagionale è parziale.' });
      if (perdita <= 0.05) segnali.push({ peso: 1, titolo: 'Resa nella norma', testo: 'Lo scarto resta entro circa il 5%: la variabilità naturale di un anno è circa ±3%, quindi non dimostra un guasto.' });
      else {
        if (stringhe > 1) for (let n = 1; n < stringhe; n++) if (Math.abs(perdita - n / stringhe) < 0.05 && inverno != null && estate != null && Math.abs(inverno - estate) < 0.08)
          segnali.push({ peso: 5, titolo: 'Possibile stringa ferma', testo: 'Manca circa ' + n + '/' + stringhe + ' della produzione, in modo costante. Controlla la corrente di ogni ingresso dell’inverter e i fusibili.' });
        if (inverno != null && estate != null && inverno < estate - 0.10) segnali.push({ peso: 4, titolo: 'Ombre con il sole basso', testo: 'D’inverno perde molto più che d’estate. Cerca alberi, camini o edifici a Sud e guarda se il calo cade sempre alle stesse ore.' });
        if (inverno != null && estate != null && estate < inverno - 0.10) segnali.push({ peso: 4, titolo: 'Limite nelle ore forti', testo: 'D’estate perde più che d’inverno. Controlla inverter troppo piccolo o surriscaldato, e gli arresti per tensione di rete alta.' });
        const vuoti = mesi.filter(x => x.indice != null && x.indice < indice - 0.25);
        const soloInverno = vuoti.every(x => [10, 11, 0, 1].includes(x.mese)) && inverno != null && estate != null && inverno < estate - 0.10;
        if (vuoti.length && vuoti.length <= 3 && !soloInverno) segnali.push({ peso: 5, titolo: 'Mesi con fermo impianto', testo: 'Il calo è concentrato in pochi mesi: guarda il registro eventi dell’inverter e del differenziale.' });
        if (!segnali.some(s => s.peso >= 4)) segnali.push({ peso: 3, titolo: 'Perdita uniforme', testo: 'Può essere sporco, un inverter che rende meno o moduli degradati. Lava una stringa e confrontala con le altre prima di spendere.' });
      }
    }
    return { mesi, indice, atteso: A, misurato: M, persa: Math.max(0, A - M), inverno, estate, segnali: segnali.sort((a, b) => b.peso - a.peso) };
  }

  /* ---------- Lettura di file ---------- */
  function leggiPvgis(testo) {
    const j = JSON.parse(testo), f = j.outputs && j.outputs.monthly && j.outputs.monthly.fixed;
    if (!Array.isArray(f) || f.length !== 12) throw new Error('Il file non contiene i 12 valori mensili di PVGIS (PVcalc).');
    const mesi = f.slice().sort((a, b) => a.month - b.month).map(x => Number(x.E_m));
    if (mesi.some(x => !Number.isFinite(x) || x < 0)) throw new Error('Il file PVGIS contiene valori mensili non validi.');
    const kwp = Number(j.inputs?.pv_module?.peak_power);
    return { mesi, kwp: kwp > 0 ? kwp : null };
  }
  /* CSV: due colonne "data ora; kWh" oppure una riga per giorno con 24 ore o 96 quarti d'ora, come nella curva di carico del distributore. Somma i quarti d'ora per ora e riporta tutto sul calendario di calcolo. */
  function rigaGiorno(l) {
    const c = l.split(l.includes(';') ? ';' : l.includes('\t') ? '\t' : ',').map(x => x.trim().replace(/^"|"$/g, '')); if (c.length < 25) return null;
    const p = c.findIndex(x => /^(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|\d{4}-\d{1,2}-\d{1,2}|\d{8})$/.test(x)); if (p < 0) return null;
    const q = c[p], y = /^\d{8}$/.test(q) ? [q.slice(0, 4), q.slice(4, 6), q.slice(6)] : /^\d{4}-/.test(q) ? q.split('-') : q.split(/[\/.-]/).reverse(), a = +y[0], mo = y[1] - 1, d = +y[2];
    const v = c.slice(p + 1), n = v.filter(x => /^-?\d+([.,]\d+)?$/.test(x)).length, passi = v.length >= 92 && n > 24 ? 4 : v.length >= 23 && v.length <= 26 ? 1 : 0;
    if (!passi || mo < 0 || mo > 11 || d < 1 || d > GIORNI[mo]) return null;
    const ore = []; for (let h = 0; h < 24; h++) { const z = v.slice(h * passi, h * passi + passi).filter(x => /^\d+([.,]\d+)?$/.test(x)).map(x => parseFloat(x.replace(',', '.'))); if (z.length) ore.push([h, z.reduce((s, x) => s + x, 0) * passi / z.length]); }
    return { a, mo, d, ore };
  }
  function leggiConsumi(testo) {
    const s = new Float64Array(ORE), n = new Uint16Array(ORE); let righe = 0, scartate = 0;
    const viste = new Map();
    for (const l of testo.split(/\r?\n/)) {
      if (!l.trim()) continue;
      const g = rigaGiorno(l);
      if (g) { for (const [h, x] of g.ore) { const i = (GIORNI.slice(0, g.mo).reduce((a, b) => a + b, 0) + g.d - 1) * 24 + h, k = g.a + '-' + i; viste.set(k, (viste.get(k) || 0) + x); righe++; } continue; }
      const m = l.match(/(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{2})/) || (() => { const x = l.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})[ ;,T]+(\d{1,2}):(\d{2})/); return x && [x[0], x[3], x[2], x[1], x[4], x[5]]; })();
      const v = m && l.slice(l.indexOf(m[0]) + m[0].length).match(/[;,\t]\s*"?(-?\d+(?:[.,]\d+)?)/);
      if (!m || !v) { scartate++; continue; }
      const mo = +m[2] - 1, d = +m[3], h = +m[4], x = parseFloat(v[1].replace(',', '.'));
      if (mo < 0 || mo > 11 || d < 1 || d > GIORNI[mo] || h > 23 || !(x >= 0)) { scartate++; continue; }
      const i = (GIORNI.slice(0, mo).reduce((a, b) => a + b, 0) + d - 1) * 24 + h, k = m[1] + '-' + i;
      viste.set(k, (viste.get(k) || 0) + x); righe++;
    }
    for (const [k, x] of viste) { const i = +k.split('-')[1]; s[i] += x; n[i]++; }
    let coperte = 0; for (let i = 0; i < ORE; i++) if (n[i]) { s[i] /= n[i]; coperte++; }
    if (coperte < ORE * 0.9) throw new Error('Servono almeno 11 mesi di dati orari: ne ho letti ' + Math.round(coperte / 730) + '.');
    const med = Array.from({ length: 288 }, () => [0, 0]);
    for (let i = 0; i < ORE; i++) if (n[i]) { const q = med[calendario.mese[i] * 24 + calendario.ora[i]]; q[0] += s[i]; q[1]++; }
    for (let i = 0; i < ORE; i++) if (!n[i]) { const q = med[calendario.mese[i] * 24 + calendario.ora[i]]; s[i] = q[1] ? q[0] / q[1] : somma(s) / coperte; }
    return { ore: s, annuo: somma(s), righe, scartate, coperte };
  }

  return { ORE, GIORNI, BATTERIE, PVGIS_ORIZZ, calendario, utcDi, somma, perMese, b64u16, caricaMeteo, posizioneSole, cosIncidenza, irraggiamentoIsotropo, diffusaHayDavies, iamDiretta, iamDiffusa,
    temperaturaCella, potenzaHuld, potenzaLineare, perditeComposte, produzioneUtc, produzione, consumi, spostaCarichi, simula, autosufficienza, vitaBatteria, van, tir, rientro, rientroStabile, valuta, lcoe, diagnosi, leggiPvgis, leggiConsumi };
});
