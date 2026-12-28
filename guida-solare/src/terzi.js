/* Guida solare: funzioni riprese e adattate da due progetti con licenza PolyForm Noncommercial 1.0.0
   https://polyformproject.org/licenses/noncommercial/1.0.0 (testo in licenze/). Solo uso non commerciale.

   Required Notice: Copyright Archeido S.r.l. (https://archeido.com)
     da SolarIQ (https://github.com/archeido-srl/solariq): horizonAt, taglio della luce diretta sotto l'orizzonte,
     optimizeOrientation, PRICE_HISTORY e verifica di un impianto gia' installato.
   Required Notice: Copyright 2026 Antonio Guida
     da PV Lab (https://github.com/AntoG00/PVLab): loan_schedule, solve_implied_taeg e flussi con interessi.

   Modifiche: tradotte da Python e da moduli ES, collegate al motore della guida, griglia di ricerca ridotta,
   anni passati con primo anno parziale, scambio sul posto e detrazione. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(); else radice.TerziSolare = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* ---- SolarIQ ---- */
  /* Altezza dell'orizzonte, in gradi, verso un azimut. profilo: [{az, h}] ordinato per azimut. */
  function orizzonteA(profilo, azimut) {
    if (!profilo || !profilo.length) return 0;
    const a = ((azimut % 360) + 360) % 360; let prima = profilo[profilo.length - 1], dopo = profilo[0];
    for (let i = 0; i < profilo.length; i++) { if (profilo[i].az <= a) prima = profilo[i]; if (profilo[i].az >= a) { dopo = profilo[i]; break; } }
    const arco = ((dopo.az - prima.az + 360) % 360) || 1, t = ((a - prima.az + 360) % 360) / arco;
    return prima.h + (dopo.h - prima.h) * t;
  }
  /* Quota di produzione che resta, ora per ora: con il sole dietro l'ostacolo rimane solo la luce diffusa. */
  function fattoreOrizzonte(M, meteo, falda, profilo, lat, lon) {
    const k = new Float64Array(M.ORE).fill(1); if (!profilo.some(p => p.h > 0)) return k;
    const Gb = Float32Array.from(meteo.Gb), G = Float32Array.from(meteo.G);
    for (let i = 0; i < M.ORE; i++) if (Gb[i] > 0) { const s = M.posizioneSole(i + meteo.scarto, lat, lon); if (90 - s.zenit < orizzonteA(profilo, s.azimut)) { Gb[i] = 0; G[i] = Math.min(G[i], meteo.Gd[i]); } }
    const con = M.produzioneUtc({ ...meteo, G, Gb }, falda.incl, falda.az, .14, false).e, senza = M.produzioneUtc(meteo, falda.incl, falda.az, .14, false).e;
    for (let i = 0; i < M.ORE; i++) { const j = M.utcDi(i); if (senza[j] > 0) k[i] = Math.min(1, con[j] / senza[j]); }
    return k;
  }
  /* Inclinazione e orientamento che danno piu' energia: passata larga, poi rifinitura. resa(incl, az) -> kWh/kWp */
  function orientamentoMigliore(resa) {
    let m = { incl: 30, az: 180, resa: -1 }; const prova = (incl, az) => { const r = resa(incl, az); if (r > m.resa) m = { incl, az, resa: r }; };
    for (let i = 10; i <= 60; i += 10) for (let a = 120; a <= 240; a += 20) prova(i, a);
    const c = m; for (const i of [c.incl - 5, c.incl, c.incl + 5]) for (const a of [c.az - 10, c.az, c.az + 10]) if (i !== c.incl || a !== c.az) prova(i, a);
    return m;
  }
  /* Prezzi medi per le famiglie, €/kWh. SolarIQ li ricava da ARERA (acquisto) e PUN (vendita). Sono medie approssimate. */
  const STORICO = {
    2015: [.191, .052], 2016: [.184, .042], 2017: [.198, .054], 2018: [.207, .061], 2019: [.212, .052], 2020: [.196, .038],
    2021: [.231, .125], 2022: [.371, .300], 2023: [.301, .130], 2024: [.265, .110], 2025: [.285, .100], 2026: [.300, .100]
  };
  /* Quanto ha gia' reso un impianto. auto, imm: kWh di quest'anno usati in casa e ceduti. fine: parte trascorsa dell'anno in corso.
     ssp: valore di un kWh ceduto diviso il prezzo di acquisto, se c'e' lo scambio sul posto. */
  function giaRecuperato({ da, oggi, fine = 1, auto, imm, prezzi, ssp = null, degrado = .005, spesa = 0, aliquota = 0, incassi = 0, spese = 0, k = 1 }) {
    const anni = []; const altri = (incassi - spese) / Math.max(1, oggi - da + 1);   // incentivi e spese passate distribuiti in parti uguali
    let cum = -spesa, pari = null, bolletta = 0, detr = 0;
    for (let y = da; y <= oggi; y++) {
      const [acq, ven] = STORICO[Math.max(2015, y)] || [prezzi.acquisto, prezzi.vendita], q = y === oggi ? fine * (y === da ? .5 : 1) : y === da ? .5 : 1, resa = Math.pow(1 - degrado, y - oggi);
      const b = q * resa * (auto * acq + imm * (ssp != null ? ssp * acq : ven)) * k, d = y > da && y <= da + 10 ? spesa * aliquota / 10 : 0;
      bolletta += b; detr += d; cum += b + d + altri; if (pari == null && spesa > 0 && cum >= 0) pari = y; anni.push({ y, b, d, altri, cum });
    }
    const avuto = bolletta + detr + incassi - spese; let manca = Math.max(0, spesa - avuto), futuro = null;
    if (spesa > 0 && manca > 0) for (let t = 1; t <= 25; t++) {
      const b = Math.pow(1 - degrado, t) * (auto * prezzi.acquisto + imm * (ssp != null ? ssp * prezzi.acquisto : prezzi.vendita)) + (oggi + t <= da + 10 ? spesa * aliquota / 10 : 0);
      if (manca <= b) { futuro = oggi + t; break; } manca -= b;
    }
    return { anni, bolletta, detr, avuto, quota: spesa > 0 ? avuto / spesa : null, manca: Math.max(0, spesa - avuto), pari, futuro };
  }

  /* ---- PV Lab ---- */
  /* Piano di ammortamento a rata costante: pagato e debito residuo per ogni anno. */
  function piano(capitale, tan, anni, orizzonte) {
    const pagato = new Float64Array(orizzonte), interessi = new Float64Array(orizzonte), residuo = new Float64Array(orizzonte), n = Math.round(anni * 12), r = tan / 12;
    if (!(capitale > 0) || !(n > 0)) return { rata: 0, pagato, interessi, residuo, totInteressi: 0 };
    const rata = r === 0 ? capitale / n : capitale * r / (1 - Math.pow(1 + r, -n)); let saldo = capitale, tot = 0;
    for (let m = 0; m < n; m++) { const y = Math.floor(m / 12), i = saldo * r, p = Math.min(rata, saldo + i); saldo = Math.max(saldo + i - p, 0); tot += i; if (y < orizzonte) { pagato[y] += p; interessi[y] += i; residuo[y] = saldo; } }
    return { rata, pagato, interessi, residuo, totInteressi: tot };
  }
  /* TAEG: tasso annuo effettivo che pareggia i soldi ricevuti (tolte le spese) e le rate. */
  function taeg(netto, rata, mesi) {
    if (!(netto > 0) || !(rata > 0) || !(mesi > 0)) return null; if (Math.abs(rata * mesi - netto) < 1e-9 * netto) return 0; if (rata * mesi < netto) return null;
    const f = r => rata * (1 - Math.pow(1 + r, -mesi)) / r - netto; let a = 1e-12, b = 1; while (f(b) > 0 && b < 1e4) b *= 2;
    for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return Math.pow(1 + (a + b) / 2, 12) - 1;
  }
  /* flussi: anno 0..N dell'investimento pagato subito. conInteressi serve al rientro, propri sono i soldi che escono ed entrano davvero. */
  function conPrestito({ flussi, importo, tan, anni, spese = 0 }) {
    const p = Math.min(Math.max(0, importo), -flussi[0]), a = piano(p, tan, anni, flussi.length - 1);
    const conInteressi = flussi.map((f, t) => t ? f - a.interessi[t - 1] : f - spese), propri = flussi.map((f, t) => t ? f - a.pagato[t - 1] : f + p - spese);
    return { importo: p, rata: a.rata, totInteressi: a.totInteressi, taeg: taeg(p - spese, a.rata, Math.round(anni * 12)), conInteressi, propri, anniSotto: propri.slice(1).filter((x, t) => t < Math.ceil(anni) && x < -.5).length, peggiore: Math.min(0, ...propri.slice(1, Math.ceil(anni) + 1)) };
  }
  return { orizzonteA, fattoreOrizzonte, orientamentoMigliore, STORICO, giaRecuperato, piano, taeg, conPrestito };
});
