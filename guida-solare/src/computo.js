/* Guida solare: dimensionamento elettrico e meccanico e computo dei costi di installazione.
   Funzioni pure. Prezzi unitari in euro IVA esclusa; il totale aggiunge spese generali, utile e IVA. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(); else radice.ComputoSolare = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* Portate (A). DC: H1Z2Z2-K, due cavi affiancati su superficie, aria 60 °C (EN 50618), qui a 70 °C (x0,92).
     AC: guida ABB del corso, tab. 7.9, cavo multipolare EPR in tubo a 30 °C, qui a 45 °C (x0,87). */
  const IZ_DC = { 4: 44, 6: 57, 10: 79 }, K_DC = 0.92, IZ_AC = { 2: { 4: 40, 6: 51, 10: 69, 16: 91 }, 3: { 4: 35, 6: 44, 10: 60, 16: 80 } }, K_AC = 0.87;
  /* Resistenza a caldo (ohm/km): DC da R20 a 90 °C, AC valori a 80 °C della guida ABB (tripolari). */
  const R_DC = { 4: 5.09 * 1.2751, 6: 3.39 * 1.2751, 10: 1.95 * 1.2751 }, R_AC = { 4: 5.68, 6: 3.78, 10: 2.27, 16: 1.43 };
  const TAGLIE_IN = [16, 20, 25, 32, 40, 50, 63], TAGLIE_MONO = [3, 3.68, 4.6, 5, 6], TAGLIE_TRI = [5, 6, 8, 10, 12, 15, 17, 20, 25, 30];
  const MODULO = { wp: 450, voc: 39.7, vmp: 33.0, isc: 14.2, imp: 13.6, bVoc: -0.26, gP: -0.30, alt: 1.762, larg: 1.134 };
  const TETTI = {
    tegole: { nome: 'Tetto a falda con tegole o coppi', passo: 1.0, ore: 1.5, staffa: 'Staffa regolabile per tegole o coppi', pz: 9.2 },
    lamiera: { nome: 'Lamiera grecata', passo: 1.0, ore: 1.0, staffa: 'Staffa per lamiera con guarnizione', pz: 5 },
    piano: { nome: 'Tetto piano, triangoli zavorrati', passo: 0, ore: 1.2, staffa: 'Triangolo e zavorra per modulo', pz: 45 }
  };
  const PREZZI = { modulo: 80, inverterFisso: 550, inverterKw: 110, barra: 5.2, centrale: 1.3, terminale: 1.4, giunto: 3, cavoDc4: 0.95, cavoDc6: 1.3, cavoDc10: 2.3, mc4: 3, sezionatore: 45, spdDc: 45, fusibili: 25,
    cavoAc4: 2.4, cavoAc6: 3.5, cavoAc10: 7.2, cavoAc16: 11, spdAc: 40, magnetoDiff: 130, magnetoDiffTri: 260, spi: 700, quadro: 60, tubo: 4, terra: 1.2, minuteria: 60, pratiche: 500, sicurezza: 500, batSez: 50, ottimTigo: 42, ottimSe: 64, batCavi: 60, batMt: 130 };

  /* 3% di margine sulla tensione massima: copre la tolleranza di targa del modulo. */
  function stringhe(n, inv, mod, tMin = -10, tMax = 70) {
    const vocF = mod.voc * (1 + mod.bVoc / 100 * (tMin - 25)), vmpC = mod.vmp * (1 + mod.gP / 100 * (tMax - 25)), vmpF = mod.vmp * (1 + mod.gP / 100 * (tMin - 25));
    const nMax = Math.min(Math.floor(inv.vMax * 0.97 / vocF), Math.floor(inv.mpptMax / vmpF)), nMin = Math.ceil(inv.mpptMin / vmpC);
    for (let s = Math.max(1, Math.ceil(n / Math.max(1, nMax))); s <= n; s++) {
      const base = Math.floor(n / s), resto = n % s, lista = Array.from({ length: s }, (_, i) => base + (i < resto ? 1 : 0));
      if (base < nMin) break;
      /* lunghezze diverse solo se ogni stringa ha il suo ingresso MPPT */
      if (resto && s > inv.nMppt) continue;
      return { ok: true, lista, nMin, nMax, vocF, vmpC, vocStringa: lista[0] * vocF, vmpStringa: lista[s - 1] * vmpC };
    }
    return { ok: false, lista: [n], nMin, nMax, vocF, vmpC, vocStringa: n * vocF, vmpStringa: n * vmpC };
  }
  /* Prima sezione che regge sia la portata sia la caduta di tensione; null se nessuna basta. */
  const scegli = (tab, k, iz, r, L, I, fatt, V, limite) => {
    for (const s of Object.keys(tab).map(Number).sort((a, b) => a - b)) {
      const cdt = fatt * L * I * r[s] / 1000 / V * 100;
      if (tab[s] * k >= iz && cdt <= limite) return { sezione: s, portata: tab[s] * k, cdt, ok: true };
    }
    const s = Math.max(...Object.keys(tab).map(Number)); return { sezione: s, portata: tab[s] * k, cdt: fatt * L * I * r[s] / 1000 / V * 100, ok: false };
  };

  function dimensiona(o) {
    const mod = { ...MODULO, ...o.modulo }, n = Math.max(0, Math.round(o.kwp * 1000 / mod.wp)), kwpReale = n * mod.wp / 1000;
    if (!n) return null;
    const tri = o.fasi === 3 || (o.fasi !== 1 && kwpReale / 1.25 > 6), taglie = tri ? TAGLIE_TRI : TAGLIE_MONO;
    const pInv = o.pInv > 0 ? o.pInv : taglie.find(p => p >= kwpReale / 1.25) ?? Math.ceil(kwpReale / 1.25);
    const inv = { vMax: tri ? 1000 : 600, mpptMin: tri ? 160 : 90, mpptMax: tri ? 900 : 550, nMppt: 2, ...o.inverter };
    const st = stringhe(n, inv, mod), nS = st.lista.length;
    const dc = scegli(IZ_DC, K_DC, 1.25 * mod.isc, R_DC, o.lDc, mod.imp, 2, Math.min(...st.lista) * mod.vmp, o.cdtDc ?? 1);
    const ib = pInv * 1000 / (tri ? 400 * Math.sqrt(3) : 230), iMax = 1.1 * ib, In = TAGLIE_IN.find(x => x >= iMax) ?? null;
    const ac = scegli(IZ_AC[tri ? 3 : 2], K_AC, In ?? iMax, R_AC, o.lAc, ib, tri ? Math.sqrt(3) : 2, tri ? 400 : 230, o.cdtAc ?? 1.5);
    /* struttura: moduli in verticale, due binari per fila */
    const file = Math.max(1, Math.min(n, Math.round(o.file || Math.ceil(n / 10)))), tetto = TETTI[o.tetto] || TETTI.tegole, righe = Array.from({ length: file }, (_, i) => Math.floor(n / file) + (i < n % file ? 1 : 0));
    const passo = o.passo > 0 ? o.passo : tetto.passo; let staffe = 0, binari = 0, giunti = 0, centrali = 0, terminali = 0;
    for (const m of righe) {
      const L = m * mod.larg + (m - 1) * 0.02 + 0.2;
      if (tetto.passo) { staffe += 2 * (Math.ceil((L - 0.4) / passo) + 1); binari += 2 * L; giunti += 2 * (Math.ceil(L / 3) - 1); } else staffe += m;
      centrali += 2 * (m - 1); terminali += 4;
    }
    const lato = Math.max(...righe) * (mod.larg + 0.02);
    return { mod, n, kwpReale, tri, pInv, inv, st, nS, dc, ib, iMax, In, ac, file, righe, tetto, staffe, binari, giunti, centrali, terminali, lato, altezza: file * (mod.alt + 0.02), area: n * mod.alt * mod.larg, spiEsterna: pInv > 11.08, fusibili: nS / inv.nMppt > 2 };
  }

  /* Ottimizzatori: pezzi e ore (9 minuti l'uno, stima). Con SolarEdge cambia anche l'inverter: prezzo dai negozi (SE3680H, SE5000H). */
  const inverterSe = kw => 210 + 170 * kw;
  function ottimizzatori(o, tipo, n) {
    const P = { ...PREZZI, ...o.prezzi }, cod = tipo === 'se' ? 'ottimSe' : 'ottimTigo';
    const righe = [{ gruppo: 'Ottimizzatori', cod, voce: tipo === 'se' ? 'Ottimizzatore SolarEdge S500B' : 'Ottimizzatore Tigo TS4-A-O', q: n, un: 'pz', pu: P[cod], tot: n * P[cod] },
      { gruppo: 'Ottimizzatori', cod: null, voce: 'Montaggio e configurazione', q: .15 * n + 1, un: 'ore', pu: o.costoOra ?? 28, tot: (.15 * n + 1) * (o.costoOra ?? 28) }];
    return { righe, ...totale(righe, o) };
  }
  /* Righe del computo. o.prezzi = prezzi corretti dall'utente; o.costoOra = costo dell'ora di un operaio. */
  function computo(o) {
    const d = dimensiona(o); if (!d) return null;
    const P = { ...PREZZI, staffa: d.tetto.pz, inverter: o.ottim && o.ottim.tipo === 'se' ? inverterSe(d.pInv) : PREZZI.inverterFisso + PREZZI.inverterKw * d.pInv, ...o.prezzi }, righe = [];
    const r = (gruppo, cod, voce, q, un) => { if (q > 0) righe.push({ gruppo, cod, voce, q, un, pu: P[cod], tot: q * P[cod] }); };
    const mDc = Math.ceil(2 * o.lDc * d.nS * 1.05 + 2 * d.lato * (d.file > 1 ? 1 : 0.5)), mAc = Math.ceil(o.lAc * 1.05);
    r('Moduli e inverter', 'modulo', 'Modulo da ' + d.mod.wp + ' W', d.n, 'pz');
    r('Moduli e inverter', 'inverter', 'Inverter ibrido ' + (o.ottim && o.ottim.tipo === 'se' ? 'SolarEdge ' : '') + (d.tri ? 'trifase' : 'monofase') + ' da ' + String(d.pInv).replace('.', ',') + ' kW', 1, 'pz');
    r('Struttura di fissaggio', 'staffa', d.tetto.staffa, d.staffe, 'pz');
    r('Struttura di fissaggio', 'barra', 'Profilo in alluminio', Math.ceil(d.binari), 'm');
    r('Struttura di fissaggio', 'giunto', 'Giunto tra profili', d.giunti, 'pz');
    r('Struttura di fissaggio', 'centrale', 'Morsetto centrale', d.centrali, 'pz');
    r('Struttura di fissaggio', 'terminale', 'Morsetto terminale', d.terminali, 'pz');
    r('Struttura di fissaggio', 'minuteria', 'Viti, guarnizioni, sigillante', 1, 'corpo');
    r('Lato corrente continua', 'cavoDc' + d.dc.sezione, 'Cavo solare H1Z2Z2-K 1×' + d.dc.sezione + ' mm²', mDc, 'm');
    r('Lato corrente continua', 'mc4', 'Coppia di connettori MC4', 2 * d.nS + 2 * (d.file - 1), 'pz');
    r('Lato corrente continua', 'sezionatore', 'Sezionatore DC 2P 32 A 1000 V', d.nS, 'pz');
    r('Lato corrente continua', 'spdDc', 'Scaricatore SPD DC tipo 2, 1000 V', Math.min(d.nS, d.inv.nMppt), 'pz');
    if (d.fusibili) r('Lato corrente continua', 'fusibili', 'Portafusibili e fusibili di stringa', d.nS, 'pz');
    r('Lato corrente alternata', 'cavoAc' + d.ac.sezione, 'Cavo FG16OR16 ' + (d.tri ? '5G' : '3G') + d.ac.sezione + ' mm²', mAc, 'm');
    if (d.tri && !(o.prezzi && o.prezzi['cavoAc' + d.ac.sezione] != null)) { const x = righe[righe.length - 1]; x.pu *= 1.6; x.tot = x.q * x.pu; }
    r('Lato corrente alternata', d.tri ? 'magnetoDiffTri' : 'magnetoDiff', 'Magnetotermico differenziale ' + (d.tri ? '4P' : '2P') + ' C' + (d.In ?? '>63') + ' tipo A', 1, 'pz');
    r('Lato corrente alternata', 'spdAc', 'Scaricatore SPD AC tipo 2', d.tri ? 2 : 1, 'pz');
    if (d.spiEsterna) r('Lato corrente alternata', 'spi', 'Protezione di interfaccia esterna', 1, 'pz');
    r('Lato corrente alternata', 'quadro', 'Quadri e centralini', d.tri ? 3 : 2, 'pz');
    r('Lato corrente alternata', 'tubo', 'Tubo o canalina con accessori', Math.ceil(o.lDc + o.lAc), 'm');
    r('Lato corrente alternata', 'terra', 'Conduttore di terra FS17 6 mm²', Math.ceil(o.lDc + o.lAc + d.lato), 'm');
    /* ore uomo: stima per fasi, sostituibile dal totale dell'utente */
    const fasi = [['Cantiere, accesso e scarico materiale', 3], ['Staffe, profili e moduli', 1 + d.tetto.ore * d.n], ['Cavi e tubi', 1 + 0.15 * (o.lDc + o.lAc)], ['Quadri, protezioni e inverter', 4 + 1 * d.nS + (d.tri ? 2 : 0)], ['Prove, messa in servizio e consegna', 2]];
    const calcolate = fasi.reduce((a, x) => a + x[1], 0), ore = o.ore > 0 ? o.ore : calcolate, k = ore / calcolate, eOra = o.costoOra ?? 28;
    for (const [v, h] of fasi) righe.push({ gruppo: 'Manodopera', cod: null, voce: v, q: h * k, un: 'ore', pu: eOra, tot: h * k * eOra });
    if (o.ottim) righe.push(...ottimizzatori(o, o.ottim.tipo, Math.min(d.n, o.ottim.n || d.n)).righe);
    r('Sicurezza e pratiche', 'sicurezza', 'Ponteggio o piattaforma, anticaduta', 1, 'corpo');
    r('Sicurezza e pratiche', 'pratiche', 'Progetto, connessione, GSE, ENEA', 1, 'corpo');
    return { d, righe, ore, oreCalcolate: calcolate, ...totale(righe, o) };
  }
  function totale(righe, o) {
    const netto = righe.reduce((a, x) => a + x.tot, 0), ricarico = netto * (o.ricarico ?? 0.276), iva = (netto + ricarico) * (o.iva ?? 0.10);
    return { netto, ricarico, iva, totale: netto + ricarico + iva };
  }
  /* Mantenere l'impianto: visite, lavaggio, piccoli guasti, grandine e danni, usura dell'inverter. Prezzi IVA inclusa.
     eta = anni dell'impianto oggi, etaInv = anni dell'inverter. I piccoli guasti crescono con l'eta'. */
  function manutenzione({ n, kwp, eta = 0, etaInv = eta, visita = 150, ogni = 0, lavaggio = 8, lavaggi = 1, danni = 'polizza', polizza = 150, inverter = 1500, vitaInv = 13, totale = null, anni = 25 }) {
    const valore = kwp * 1400, freq = ogni > 0 ? ogni : eta >= 10 ? 1 : 2, guasti = t => .003 * valore * (1 + (eta + t - 1) / 10), pul = Math.max(lavaggi > 0 ? 80 : 0, n * lavaggio) * lavaggi, dan = danni === 'polizza' ? polizza : danni === 'proprio' ? .005 * valore : 0;
    const voci = [
      { id: 'visita', nome: 'Visita e controlli elettrici', nota: freq === 1 ? 'ogni anno' : `ogni ${freq} anni`, anno: visita / freq },
      { id: 'lavaggio', nome: 'Lavaggio dei pannelli', nota: lavaggi > 0 ? `${n} moduli, ${String(lavaggi).replace('.', ',')} ${lavaggi === 1 ? 'volta' : 'volte'} l’anno` : 'non previsto', anno: pul },
      { id: 'danni', nome: 'Grandine e danni', nota: { polizza: 'polizza', proprio: 'a tuo carico: accantoni lo 0,5% del valore', coperto: 'già nella polizza della casa' }[danni], anno: dan },
      { id: 'guasti', nome: 'Piccoli guasti', nota: 'connettori, fusibili, monitoraggio: crescono con l’età', anno: guasti(1) }];
    const inv = []; for (let t = Math.max(1, vitaInv - etaInv); t < anni; t += vitaInv) inv.push(t);
    const fisse = voci[0].anno + pul + dan, annua = t => totale ?? fisse + guasti(t); let tot = 0; for (let t = 1; t <= anni; t++) tot += annua(t);
    return { voci, annua, inverterAnni: inv, inverter, primo: annua(1), totale: tot + inv.length * inverter, media: (tot + inv.length * inverter) / anni };
  }
  /* Fine vita dei pannelli. Il trattamento non si paga: per i pannelli venduti dal 13/8/2012 e' a carico del produttore (D.Lgs. 49/2014, art. 24-bis).
     Restano a chi li possiede smontaggio, sicurezza e trasporto; per il cambio, i moduli nuovi sulle staffe che ci sono gia'. Le ore sono una stima: meta' della posa. */
  function fineVita({ n, tetto = 'tegole', costoOra = 28, prezzi, ...o }) {
    const P = { ...PREZZI, ...prezzi }, h = TETTI[tetto].ore / 2 * n;
    return { smonta: totale([{ tot: (8 + h) * costoOra }, { tot: P.sicurezza }, { tot: 100 }], o).totale, rimonta: totale([{ tot: n * P.modulo }, { tot: h * costoOra }], o).totale, ore: 8 + h };
  }
  /* Allaccio della batteria: protezioni, cavi e ore. Con inverter gia' ibrido servono meno ore. */
  function allaccioBatteria(o) {
    const P = { ...PREZZI, ...o.prezzi }, h = o.esistente ? 9 : 4, righe = [
      { voce: 'Sezionatore o fusibile di batteria', q: 1, un: 'pz', cod: 'batSez', pu: P.batSez }, { voce: 'Cavi di potenza e comunicazione', q: 1, un: 'corpo', cod: 'batCavi', pu: P.batCavi },
      ...(o.esistente ? [{ voce: 'Magnetotermico differenziale dedicato', q: 1, un: 'pz', cod: 'batMt', pu: P.batMt }] : []), { voce: 'Posa, collegamento e configurazione', q: h, un: 'ore', cod: null, pu: o.costoOra ?? 28 }];
    for (const x of righe) { x.gruppo = 'Allaccio della batteria'; x.tot = x.q * x.pu; }
    return { righe, ore: h, ...totale(righe, o) };
  }
  return { MODULO, TETTI, PREZZI, stringhe, dimensiona, computo, ottimizzatori, inverterSe, allaccioBatteria, manutenzione, fineVita, IZ_DC, IZ_AC, K_DC, K_AC };
});
