/* Guida solare: ottimizzatori per modulo, stringhe con orientamenti diversi e sistemi tutto in uno (Bluetti).
   Funzioni pure. Prezzi degli ottimizzatori IVA esclusa, dei sistemi Bluetti come esposti dal negozio ufficiale. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(); else radice.AlternativeSolare = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* RECUPERO: quota della perdita per ombre che torna. 542 ottimizzatori Tigo misurati: perdita 8,3% invece di 13%, cioe' il 36%.
     PERSE: quanto costano in energia. Tra 0,2-0,4% (prova danese all'aperto) e 1,5% (ZHAW, laboratorio): uso 1%. */
  const RECUPERO = .36, PERSE = .01;
  const OTTIM = {
    tigoSel: { nome: 'Tigo solo sui moduli in ombra', breve: 'Tigo sui moduli in ombra', garanzia: '5 anni, 25 se collegati alla rete Tigo' },
    tigo: { nome: 'Tigo su tutti i moduli', breve: 'Tigo su tutti', garanzia: '5 anni, 25 se collegati alla rete Tigo' },
    se: { nome: 'SolarEdge: inverter e ottimizzatori', breve: 'SolarEdge', garanzia: '25 anni gli ottimizzatori' }
  };
  /* Variazione di energia rispetto alla stringa semplice.
     ombre: quota persa dalla stringa; perdOrient: quota persa mettendo orientamenti diversi nella stessa stringa; quota: moduli con ottimizzatore;
     risolve: falso se gli ottimizzatori sono solo su alcuni moduli, perche' la differenza di orientamento resta. */
  function guadagno({ ombre = 0, perdOrient = 0, quota = 1, recupero = RECUPERO, perse = PERSE, risolve = true }) {
    const dopo = (1 - ombre + ombre * recupero) * (1 - perse * quota) * (risolve ? 1 : 1 - perdOrient), prima = (1 - ombre) * (1 - perdOrient);
    return prima > 0 ? dopo / prima - 1 : 0;
  }
  /* Ombra (quota) sopra la quale gli ottimizzatori rendono almeno g. */
  function sogliaOmbre(g, o) { for (let x = 0; x <= .8; x += .001) if (guadagno({ ...o, ombre: x }) >= g) return x; return null; }
  /* Due falde sulla stessa stringa: la corrente e' unica. Il punto migliore e' tenere tutti i moduli alla corrente della falda piu' debole,
     oppure escluderla con i diodi e lasciare lavorare solo l'altra. a, b: kWh orari delle due falde; n1, n2: moduli. */
  function stringaMista(a, b, n1, n2) {
    const k = new Float64Array(a.length); let unita = 0, piena = 0;
    for (let i = 0; i < a.length; i++) { const t = a[i] + b[i]; if (!(t > 0)) { k[i] = 1; continue; } const x = a[i] / n1, y = b[i] / n2, m = Math.max((n1 + n2) * Math.min(x, y), a[i], b[i]); k[i] = m / t; unita += m; piena += t; }
    return { k, perdita: piena > 0 ? 1 - unita / piena : 0 };
  }
  /* Sistemi Bluetti: inverter ibrido e batterie dello stesso marchio. kit = prezzo con il numero minimo di batterie, passo = ogni batteria in piu'.
     Resa 82% e consumo a vuoto 50-64 W sono della scheda EP600: per EP760 ed EP2000 non ho trovato il dato e uso lo stesso.
     Durata: come le altre LFP (6.000 cicli, 15 anni). E' un'ipotesi a favore: un articolo parla di 3.500 cicli. */
  const BLUETTI = {
    ep760: { nome: 'Bluetti EP760', fase: 'monofase', kW: 7.6, mod: 4.96, min: 1, max: 4, kit: 8087, passo: 2900, cei: 'non trovato' },
    ep600: { nome: 'Bluetti EP600', fase: 'trifase', kW: 6, mod: 4.96, min: 1, max: 16, kit: 5587, passo: 2500, cei: 'dichiarato nella scheda' },
    ep2000: { nome: 'Bluetti EP2000', fase: 'trifase', kW: 10.5, mod: 7.35, min: 2, max: 21, kit: 10397, passo: 3199, cei: 'non trovato' }
  };
  const BLU = { resa: .82, vuotoW: 57, dod: .9, cPot: .5, cicli: 6000, anni: 15, fine: .7 };
  function bluetti(id, cap) {
    const b = BLUETTI[id], n = Math.min(b.max, Math.max(b.min, Math.round(cap / b.mod))), nom = n * b.mod;
    return { ...b, id, n, nom, prezzo: b.kit + (n - b.min) * b.passo, ricambio: n * b.passo, batteria: { ...BLU, nome: b.nome, breve: b.nome, nom, pot: Math.min(b.kW, nom * BLU.cPot) } };
  }
  return { RECUPERO, PERSE, OTTIM, guadagno, sogliaOmbre, stringaMista, BLUETTI, BLU, bluetti };
});
