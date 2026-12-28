/* Guida solare: moduli fotovoltaici. Misure e valori elettrici copiati dalle schede tecniche dei produttori, condizioni STC.
   classi: potenza W -> [Voc V, Vmp V, Isc A, Imp A]. Il prezzo non sta nelle schede: e' una stima della guida. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(); else radice.ModuliSolare = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SCHEDE = [
    { id: 'trina', marca: 'Trina Vertex S+', codice: 'TSM-NEG9R.28', tec: 'TOPCon', a: 1.762, l: 1.134, peso: 21, gP: -.29, bVoc: -.24, neve: 5400, anno1: 1, calo: .4, gar: '25 / 30', rif: 450, prezzo: 75, pvel: '8 prove su 8', versione: 'TSM_EN_2026_A', scheda: 'https://www-cdn.trinasolar.com/wwwstorage/sites/7/eu-260224-datasheet-vertex-s-neg9r.28-en-2026-a-web-260224-datasheet-vertex-s-neg9r.28-en-2026-a-web.pdf',
      classi: { 450: [52.9, 44.6, 10.74, 10.09], 455: [53.4, 45, 10.77, 10.11], 460: [53.8, 45.4, 10.81, 10.14], 465: [54.2, 45.8, 10.85, 10.16], 470: [54.6, 46.1, 10.89, 10.2], 475: [55, 46.4, 10.93, 10.24] } },
    { id: 'jinko', marca: 'Jinko Tiger Neo', codice: 'JKM-54HL4R-V', tec: 'TOPCon', a: 1.762, l: 1.134, gP: -.29, bVoc: -.25, neve: 6000, anno1: 1, calo: .4, gar: '15 / 30', rif: 450, prezzo: 70, pvel: '7 prove su 8', versione: 'F2C1-EN, 2022', scheda: 'https://jinkosolar.eu/wp-content/uploads/JKM425-450N-54HL4R-V-F2C1-EN-BF-2.pdf',
      classi: { 425: [38.75, 32.18, 13.66, 13.21], 430: [38.95, 32.38, 13.73, 13.28], 435: [39.16, 32.59, 13.8, 13.35], 440: [39.38, 32.81, 13.86, 13.41], 445: [39.59, 33.02, 13.93, 13.48], 450: [39.78, 33.21, 14, 13.55] } },
    { id: 'longi', marca: 'LONGi Hi-MO X10', codice: 'LR7-54HVH', tec: 'contatti posteriori', a: 1.8, l: 1.134, gP: -.26, bVoc: -.2, neve: 5400, anno1: 1, calo: .35, gar: '15 / 30', rif: 475, prezzo: 76, pvel: '7 prove su 8', versione: 'Explorer 475-490', scheda: 'https://static.longi.com/Hi_MO_X10_Explorer_LR_7_54_HVH_475_490_M_30_30_and_15_Frame_e909d07793.pdf',
      classi: { 475: [40.18, 33.16, 15.03, 14.33], 480: [40.29, 33.28, 15.13, 14.43], 485: [40.4, 33.4, 15.23, 14.53], 490: [40.52, 33.51, 15.33, 14.63] } },
    { id: 'aiko', marca: 'AIKO Neostar', codice: 'MAH54Dw, 2P+', tec: 'contatti posteriori', a: 1.757, l: 1.134, gP: -.26, bVoc: -.22, neve: 5400, anno1: 1, calo: .35, gar: '15-25 / 30', rif: 475, prezzo: 89, pvel: '7 prove su 8', versione: 'V4.1, ottobre 2025', scheda: 'https://aikosolar.com/wp-content/uploads/2025/10/Neostar-2Pplus_188-AIKO-A-MAH54Dw_455-475W-1757x1134x30mm_White-background-and-black-frame_V4.1_202510_DsDr_EN.pdf',
      classi: { 455: [41, 34.56, 14.22, 13.17], 460: [41.06, 34.62, 14.25, 13.29], 465: [41.12, 34.68, 14.29, 13.41], 470: [41.18, 34.74, 14.32, 13.54], 475: [41.24, 34.8, 14.35, 13.66] } },
    { id: 'rec', marca: 'REC Alpha Pure-RX', codice: 'REC-AA Pure-RX', tec: 'eterogiunzione', a: 1.728, l: 1.205, peso: 22.7, gP: -.24, bVoc: -.24, neve: 7000, anno1: 2, calo: .25, gar: '20-25 / 25', rif: 460, prezzo: 180, pvel: 'non trovato', versione: 'gennaio 2025', scheda: 'https://www.recgroup.com/sites/default/files/2025-01/Web_DS_REC%20Alpha%20Pure-RX_EN.pdf',
      classi: { 460: [65.7, 54.9, 8.88, 8.38], 465: [65.7, 55.2, 8.91, 8.43], 470: [65.7, 55.4, 8.95, 8.49], 475: [65.7, 55.5, 9, 8.56], 480: [65.8, 55.6, 9.05, 8.64], 485: [65.9, 55.7, 9.11, 8.71] } },
    /* fuori dal confronto dei prezzi: ha gia' l'ottimizzatore montato e non ho trovato un prezzo affidabile */
    { id: 'se', marca: 'SolarEdge Smart', codice: 'R54JWML', tec: 'PERC, ottimizzatore integrato', a: 1.722, l: 1.134, peso: 21.4, gP: -.34, bVoc: -.29, neve: 5400, anno1: 2, calo: .55, gar: '25 / 25', rif: 410, prezzo: null, pvel: 'non trovato', ottim: 'se', versione: 'copia del distributore VP Solar', scheda: 'https://vpsolar.com/download/catalog/Moduli/SolarEdge/SPVXXX-R54JWML/Solaredge_Datasheet_smart-module-r54j-IT.pdf',
      classi: { 410: [37.21, 31.62, 13.79, 12.97], 415: [37.56, 31.92, 13.83, 13] } }
  ];
  /* chiave: 'trina:450'. Rende tutti i dati di quella taglia, o null. */
  function modulo(chiave) {
    const [id, w] = String(chiave).split(':'), m = SCHEDE.find(x => x.id === id); if (!m || !Object.hasOwn(m.classi, w)) return null; const [voc, vmp, isc, imp] = m.classi[w];
    return { ...m, chiave, wp: +w, nome: `${m.marca} ${w}`, voc, vmp, isc, imp };
  }
  const TAGLIE = SCHEDE.flatMap(m => Object.keys(m.classi).map(w => [m.id + ':' + w, `${m.marca} ${w} W`]));
  /* I modelli del confronto, ognuno nella taglia di cui conosco il prezzo. */
  const CONFRONTO = SCHEDE.filter(m => m.prezzo != null).map(m => ({ ...modulo(m.id + ':' + m.rif), id: m.id }));
  return { SCHEDE, TAGLIE, CONFRONTO, modulo };
});
