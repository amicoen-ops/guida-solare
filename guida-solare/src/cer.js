/* Guida solare: comunità energetiche rinnovabili (CER). Solo conti: quanto vale per una casa l'energia condivisa. */
(function (radice, crea) { if (typeof module === 'object' && module.exports) module.exports = crea(); else radice.CerSolare = crea(); })(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  /* Dati ufficiali delle CER del DM 7/12/2023: ARERA, relazione 301/2026/I/efr, tabella 1 (anno 2025, preconsuntivo) e tabella 2 (al 30/6/2026). */
  const REALE = { anno: 2025, impianti: 898, kW: 96924, condivisa: 29905407, tariffa: 3452600, rete: 412886, giugno: { n: 3617 + 6 + 4 + 2, MW: 297.5 + 1.8 + 2.0 + 1.6, clienti: 37333 + 384 + 55 + 49 } };
  const MEDIA = (REALE.tariffa + REALE.rete) / REALE.condivisa;                        // €/kWh condiviso pagati alla comunità, tariffa più contributo di rete
  const PER_KW = (REALE.tariffa + REALE.rete) / REALE.kW;                              // €/anno per kW a fine anno: è un minimo, molti impianti sono entrati durante l'anno
  const RETE = .0119, ANNI = 20;                                                       // contributo ARERA 2026 (TRASE in bassa tensione); durata della tariffa
  const NORD = ['Emilia-Romagna', 'Friuli', 'Liguria', 'Lombardia', 'Piemonte', 'Trentino', 'Valle d', 'Veneto'], CENTRO = ['Lazio', 'Marche', 'Toscana', 'Umbria', 'Abruzzo'];
  /* Tariffa per impianti fino a 200 kW, €/kWh: 80 + max(0; 180 - prezzo zonale), al massimo 120, più 4 al Centro e 10 al Nord; con il contributo di rete. */
  function limiti(regione = '') { const e = l => l.some(x => regione.startsWith(x)), z = e(NORD) ? 10 : e(CENTRO) ? 4 : 0; return { min: (80 + z) / 1000 + RETE, max: (120 + z) / 1000 + RETE, zona: z }; }
  /* sole: produzione oraria di 1 kW; un'ora conta se in quell'ora la comunità può immettere. kWMembro: potenza media per cliente, dal dato ufficiale. */
  const kWMembro = REALE.giugno.MW * 1000 / REALE.giugno.clienti;
  const diGiorno = (prelievo, sole, kW = kWMembro) => { let s = 0; for (let i = 0; i < prelievo.length; i++) s += Math.min(prelievo[i], sole[i] * kW); return s; };
  /* usata: quota dell'energia ceduta che altri membri consumano nella stessa ora. quota: parte del contributo che lo statuto lascia al membro.
     incentivato: false per l'impianto che non ha diritto alla tariffa: resta il solo contributo di rete. */
  function membro({ prelievo, immissione = 0, sole, usata = .5, quota = .5, valore = MEDIA, quotaAnnua = 0, incentivato = true }) {
    const consumata = diGiorno(prelievo, sole), ceduta = immissione * usata, consumo = consumata * valore * quota, produzione = ceduta * (incentivato ? valore : RETE) * quota;
    return { consumata, ceduta, consumo, produzione, anno: consumo + produzione - quotaAnnua };
  }
  /* Aggiunge il contributo ai flussi di un investimento, per i 20 anni della tariffa, senza aumenti: la tariffa non segue l'inflazione. */
  const aggiungi = (flussi, anno, anni = ANNI) => flussi.map((x, t) => t >= 1 && t <= anni ? x + anno : x);
  /* Corrispettivo annuo al GSE per impianto (allegato 1 del decreto MASE 106/2024), IVA esclusa. */
  const costoGse = kW => kW <= 3 ? 0 : 15 + Math.max(0, kW - 20);
  return { REALE, MEDIA, PER_KW, RETE, ANNI, kWMembro, limiti, diGiorno, membro, aggiungi, costoGse };
});
