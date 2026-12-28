/* Guida solare: dispersioni dell'edificio, potenza e consumo di riscaldamento, confronto tra generatori. Funzioni pure.
   Metodo mensile semplificato da UNI/TS 11300-1; potenza di progetto come somma di trasmissione e ventilazione. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(require('./motore.js'), require('./luogo.js')); else radice.CaloreSolare = fabbrica(radice.MotoreSolare, radice.LuogoSolare);
})(typeof self !== 'undefined' ? self : this, function (M, G) {
  'use strict';
  /* strati: [nome, spessore m, conducibilita' W/mK] oppure [nome, null, resistenza m2K/W] */
  const INT = ['Intonaco interno', .015, .70], EST = ['Intonaco esterno', .02, .90];
  const MURI = {
    pietra: { nome: 'Pietra, 60 cm', s: [INT, ['Pietra', .60, 2.3], EST] }, pieni: { nome: 'Mattoni pieni, 38 cm', s: [INT, ['Mattone pieno', .38, .72], EST] },
    vuota: { nome: 'Cassa vuota, 30 cm (anni 60-80)', s: [INT, ['Forato 8 cm', null, .20], ['Intercapedine', null, .18], ['Forato 12 cm', null, .31], EST] },
    vuotaIso: { nome: 'Cassa vuota con 5 cm di isolante (anni 90)', s: [INT, ['Forato 8 cm', null, .20], ['Isolante', .05, .04], ['Forato 12 cm', null, .31], EST] },
    alveolato: { nome: 'Blocco alveolato, 30 cm', s: [INT, ['Blocco alveolato', .30, .22], EST] }, nuovo: { nome: 'Blocco alveolato e cappotto da 12 cm', s: [INT, ['Blocco alveolato', .30, .22], ['Cappotto', .12, .035], EST] }
  };
  const TETTI = {
    latero: { nome: 'Latero-cemento senza isolante', s: [INT, ['Solaio in latero-cemento 24 cm', null, .35]] }, legno: { nome: 'Legno e tegole senza isolante', s: [['Tavolato', .03, .13], ['Camera d’aria', null, .16]] },
    iso5: { nome: 'Latero-cemento con 5 cm di isolante', s: [INT, ['Solaio in latero-cemento 24 cm', null, .35], ['Isolante', .05, .038]] }, iso16: { nome: 'Con 16 cm di isolante', s: [INT, ['Solaio in latero-cemento 24 cm', null, .35], ['Isolante', .16, .036]] }
  };
  const PAVIMENTI = { nudo: { nome: 'Senza isolante', s: [['Pavimento e massetto', .08, 1.2], ['Solaio in latero-cemento 24 cm', null, .35]] }, iso4: { nome: 'Con 4 cm di isolante', s: [['Pavimento e massetto', .08, 1.2], ['Isolante', .04, .036], ['Solaio in latero-cemento 24 cm', null, .35]] }, iso10: { nome: 'Con 10 cm di isolante', s: [['Pavimento e massetto', .08, 1.2], ['Isolante', .10, .036], ['Solaio in latero-cemento 24 cm', null, .35]] } };
  const FINESTRE = { singolo: { nome: 'Vetro singolo', u: 5.0, g: .85 }, doppio: { nome: 'Doppio vetro anni 80-90', u: 3.0, g: .75 }, basso: { nome: 'Doppio vetro basso emissivo', u: 1.6, g: .60 }, triplo: { nome: 'Triplo vetro', u: 1.0, g: .50 } };
  /* Quanto conta la superficie verso ogni ambiente (valori tipici, da confermare con la norma). */
  const SOPRA = { tetto: ['Tetto o terrazzo', 1], sottotetto: ['Sottotetto non riscaldato', .8], casa: ['Casa riscaldata', 0] }, SOTTO = { terreno: ['Terreno', .45], cantina: ['Cantina o garage', .6], aperto: ['Portico aperto', 1], casa: ['Casa riscaldata', 0] };
  const RS = { muro: .17, tetto: .14, pavimento: .21 };
  function trasmittanza(strati, tipo, isolanteCm = 0, lambda = .035) { return 1 / (RS[tipo] + strati.reduce((r, [, s, x]) => r + (s == null ? x : s / x), 0) + isolanteCm / 100 / lambda); }

  /* Quota di ogni mese in cui il riscaldamento e' ammesso, per zona (DPR 74/2013). */
  const STAGIONE = { A: [1, 1, .5, 0, 0, 0, 0, 0, 0, 0, 0, 1], B: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1], C: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, .53, 1], D: [1, 1, 1, .5, 0, 0, 0, 0, 0, 0, 1, 1], E: [1, 1, 1, .5, 0, 0, 0, 0, 0, .55, 1, 1], F: Array(12).fill(1) };

  /* e: lung, larg, piani, altezza, vicini (lati uniti), finestre m2, uMuro, uTetto, uPav, uFin, g, bSopra, bSotto, ponti, ricambi, tInt */
  function edificio(e) {
    const base = e.lung * e.larg, per = 2 * (e.lung + e.larg), libero = Math.max(0, 1 - e.vicini / 4), lordo = per * libero * e.piani * (e.altezza + .3), muri = Math.max(0, lordo - e.finestre), utile = base * e.piani * .85, volume = utile * e.altezza;
    const el = [['Muri', muri, e.uMuro, 1], ['Finestre', e.finestre, e.uFin, 1], ['Tetto', base, e.uTetto, e.bSopra], ['Pavimento', base, e.uPav, e.bSotto]].map(([nome, a, u, b]) => ({ nome, a: b ? a : 0, u, b, h: a * u * b }));
    const tr = el.reduce((s, x) => s + x.h, 0), ponti = tr * e.ponti; el.push({ nome: 'Ponti termici', a: null, u: null, h: ponti }, { nome: 'Ricambio d’aria', a: null, u: null, h: .34 * e.ricambi * volume });
    return { el, H: tr + ponti + .34 * e.ricambi * volume, base, utile, volume, muri };
  }
  function fabbisogno(e, clima, tEst) {
    const d = edificio(e), tInt = e.tInt ?? 20, potenza = d.H * (tInt - tEst) / 1000, qi = d.utile <= 120 ? 7.987 * d.utile - .0353 * d.utile ** 2 : 450;
    const vert = [0, 90, 180, 270].map(a => G.suPiano(clima, 90, a)), tau = 165 / 3.6 * d.utile * 2.5 / 1000 * 1000 / d.H, a = 1 + tau / 15, mesi = [];
    for (let m = 0; m < 12; m++) {
      const f = STAGIONE[clima.zona][m], ore = 24 * G.G[m] * f, perse = d.H * Math.max(0, tInt - clima.t[m]) * ore / 1000, sole = e.finestre * .75 * .6 * e.g * .9 * vert.reduce((s, x) => s + x[m], 0) / 4 * f, dentro = qi * ore / 1000, gua = sole + dentro;
      const y = perse > 0 ? gua / perse : Infinity, eta = perse <= 0 ? 0 : Math.abs(y - 1) < 1e-6 ? a / (a + 1) : (1 - y ** a) / (1 - y ** (a + 1)); mesi.push(perse > 0 ? Math.max(0, perse - eta * gua) : 0);
    }
    const q = mesi.reduce((s, x) => s + x, 0); return { ...d, potenza, wm2: potenza * 1000 / d.utile, mesi, q, spec: q / d.utile };
  }
  /* Acqua calda: kWh utili al mese. */
  function acqua(persone, litri, clima, tw = 45) { const tm = clima.t.reduce((a, x) => a + x, 0) / 12; return { mesi: G.G.map(g => persone * litri * 1.163e-3 * (tw - tm) * g), tm, tw }; }

  /* Solare termico con f-chart (Klein, Beckman, Duffie), sola acqua calda. */
  function fchart({ A, frta, frul, V, H, N, ta, tm, tw, L }) {
    if (!(L > 0) || !(A > 0)) return 0;
    const k1 = (V / (75 * A)) ** -.25, k2 = (11.6 + 1.18 * tw + 3.86 * tm - 2.32 * ta) / (100 - ta), y = Math.min(3, A * frta * H / L), x = Math.min(18, A * frul * (100 - ta) * N * 24 / 1000 * k1 * k2 / L);
    return Math.max(0, Math.min(1, 1.029 * y - .065 * x - .245 * y * y + .0018 * x * x + .0215 * y ** 3));
  }
  function solare({ area, volume, incl, az, clima, acs, frta = .665, frul = 3.42, perse = .15 }) {   // perse: calore disperso da bollitore e tubi, stima
    const H = G.soleTarato(clima, incl, az), f = H.map((h, m) => fchart({ A: area, frta, frul, V: volume, H: h, N: G.G[m], ta: clima.t[m], tm: acs.tm, tw: acs.tw, L: acs.mesi[m] })), utile = f.map((x, m) => x * acs.mesi[m] * (1 - perse)), tot = utile.reduce((a, x) => a + x, 0);
    return { f: f.map(x => x * (1 - perse)), utile, tot, copertura: tot / acs.mesi.reduce((a, x) => a + x, 0) };
  }

  /* kWh per unita' (potere calorifico inferiore), rendimento stagionale, prezzo €/unita' (dicembre 2026), CO2 non calcolata. */
  const VETTORI = {
    metano: { nome: 'Metano', un: 'Smc', kwh: 9.59, prezzo: 1.79, etaVecchia: .80 }, gpl: { nome: 'GPL', un: 'litri', kwh: 7.0, prezzo: 2.29, etaVecchia: .80 }, gasolio: { nome: 'Gasolio', un: 'litri', kwh: 9.9, prezzo: 1.78, etaVecchia: .80 },
    pellet: { nome: 'Pellet', un: 'kg', kwh: 4.7, prezzo: .51, etaVecchia: .80 }, legna: { nome: 'Legna', un: 'kg', kwh: 4.0, prezzo: .22, etaVecchia: .60 }, elettrico: { nome: 'Elettricità, stufe e boiler', un: 'kWh', kwh: 1, prezzo: .382, etaVecchia: 1 }
  };
  const QUF = { A: 600, B: 850, C: 1100, D: 1400, E: 1700, F: 1800 };
  /* Conto Termico 3.0 (DM 7/8/2025, allegato 2). Restituisce il totale, gia' limitato al 65% della spesa. */
  const annualita = p => (p <= 35 ? 2 : 5);
  const contoTermico = {
    pdc: (p, scop, zona, spesa, kp = 1) => Math.min(.65 * spesa, p * QUF[zona] * (1 - 1 / scop) * kp * (p <= 35 ? .150 : .060) * annualita(p)),
    biomassa: (p, zona, spesa, ce = 1) => Math.min(.65 * spesa, p * QUF[zona] * (p <= 35 ? .060 : .025) * ce * annualita(p)),
    solare: (area, spesa, qu = 450) => Math.min(.65 * spesa, .35 * qu * area * 2)
  };
  /* Biomassa: il Conto Termico chiede di togliere biomassa, carbone, olio o gasolio. Per metano e GPL servono polveri sotto 1 mg/Nm3 (allegato I). */
  const biomassaAmmessa = v => ['gasolio', 'pellet', 'legna'].includes(v);
  /* COP orario: 40% del ciclo ideale, con il 10% in meno per la brina sotto i 2 °C, massimo 6. */
  const cop = (tEst, tAcqua) => Math.min(6, .4 * (tAcqua + 273.15) / Math.max(8, tAcqua - tEst) * (tEst < 2 ? .9 : 1));
  /* Carico elettrico orario della pompa di calore. ACS a 50 °C tra le 11 e le 15. */
  function caricoPdc({ mesiRisc, mesiAcs, clima, rif, meteo, tAcqua }) {
    const t = new Float64Array(M.ORE), w = new Float64Array(12), el = new Float64Array(M.ORE), c = M.calendario;
    for (let i = 0; i < M.ORE; i++) { const m = c.mese[i]; t[i] = meteo.T[M.utcDi(i)] + clima.t[m] - rif.t[m]; w[m] += Math.max(0, 18 - t[i]); }
    let q = 0, e = 0;
    for (let i = 0; i < M.ORE; i++) {
      const m = c.mese[i], qr = w[m] > 0 ? mesiRisc[m] * Math.max(0, 18 - t[i]) / w[m] : 0, qa = c.ora[i] >= 11 && c.ora[i] < 15 ? mesiAcs[m] / (G.G[m] * 4) : 0; const er = qr / cop(t[i], tAcqua); el[i] = er + qa / cop(t[i], 52); q += qr; e += er;
    }
    return { ore: el, tot: M.somma(el), scopRisc: e > 0 ? q / e : cop(7, tAcqua) };
  }
  /* Flussi di cassa di una soluzione rispetto alla situazione di partenza. */
  function economia({ spesa, evitata = 0, prima, dopo, manut = 0, conto = 0, detrazione = 0, irpef = Infinity, anni = 20, tasso = .03 }) {
    const rata = Math.min(spesa * detrazione / 10, irpef), usaConto = conto >= rata * 10, C = spesa - evitata, f = [-C];
    for (let t = 1; t <= anni; t++) f.push(prima - dopo - manut + (usaConto ? (t === 1 ? conto : 0) : t <= 10 ? rata : 0));
    let c = 0; return { spesa, evitata, risparmio: prima - dopo - manut, incentivo: usaConto ? conto : rata * 10, tipo: (usaConto ? conto : rata) <= 0 ? 'nessuno' : usaConto ? 'Conto Termico' : 'detrazione', flussi: f, cumulato: f.map(x => (c += x)), rientro: M.rientroStabile(f), van: M.van(tasso, f) };
  }
  return { MURI, TETTI, PAVIMENTI, FINESTRE, SOPRA, SOTTO, VETTORI, STAGIONE, QUF, trasmittanza, edificio, fabbisogno, acqua, fchart, solare, contoTermico, biomassaAmmessa, cop, caricoPdc, economia };
});
