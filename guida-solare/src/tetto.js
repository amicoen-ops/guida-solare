/* Guida solare: quanti moduli entrano sul tetto. Funzioni pure, misure in metri.
   Falda vista di fronte: x lungo la gronda, y dalla gronda al colmo. Tetto piano: vista dall'alto. */
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica(); else radice.TettoSolare = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RAD = Math.PI / 180, GIOCO = .02;
  /* Bordi liberi: sulla falda da 0,3 a 0,5 m, pratica di posa (si calcola con 0,5); 0,6 m sul tetto piano e' il minimo dei manuali K2.
     1 m dove l'edificio e' soggetto ai controlli dei Vigili del Fuoco (nota DCPREV 14030/2025). */
  const MARGINE = { falda: .5, faldaMin: .3, piano: .6 };
  /* Una lunghezza presa dall'alto, su una mappa, e' piu' corta di quella vera sulla falda. */
  const lunghezzaFalda = (pianta, incl) => pianta / Math.cos(Math.min(80, Math.max(0, incl)) * RAD);
  /* Spazio in pianta tra due file inclinate: niente ombra a mezzogiorno del 21 dicembre. */
  const spazioFile = (lung, incl, lat) => lung * Math.sin(incl * RAD) / Math.tan(Math.max(5, 90 - lat - 23.45) * RAD);

  function posa({ largo, prof, colmo, margine, a, l, piano, incl, lat }) {
    const gradi = piano ? incl : 0, h = a * Math.cos(gradi * RAD), passo = piano ? h + Math.max(GIOCO, spazioFile(a, gradi, lat)) : a + GIOCO, dx = (largo - colmo) / 2;
    const lato = margine * Math.hypot(prof, dx) / prof, moduli = [], righe = [];                        // margine misurato in perpendicolare al bordo obliquo
    for (let y = margine; y + h <= prof - margine + 1e-9; y += passo) {
      const alto = largo - 2 * dx * (y + h) / prof - 2 * lato, n = Math.max(0, Math.floor((alto + GIOCO) / (l + GIOCO) + 1e-9)); if (!n) continue;
      const x0 = (largo - (n * (l + GIOCO) - GIOCO)) / 2; for (let i = 0; i < n; i++) moduli.push({ x: x0 + i * (l + GIOCO), y, w: l, h }); righe.push(n);
    }
    return { moduli, righe, n: moduli.length };
  }
  /* o: largo, prof, colmo (null = come la gronda), margine, alt e larg del modulo, verso 'auto' | 'v' | 'o', piano, incl, lat, tolti: indici da escludere. */
  function disposizione(o) {
    const { largo, prof, alt, larg, piano = false, incl = 0, lat = 45, verso = 'auto', tolti = [] } = o;
    if (!(largo > 0) || !(prof > 0) || !(alt > 0) || !(larg > 0)) return null;
    const colmo = piano || o.colmo == null ? largo : Math.min(largo, Math.max(0, o.colmo)), margine = o.margine ?? (piano ? MARGINE.piano : MARGINE.falda), b = { largo, prof, colmo, margine, piano, incl, lat };
    const v = posa({ ...b, a: alt, l: larg }), h = posa({ ...b, a: larg, l: alt }), scelto = verso === 'o' || (verso === 'auto' && h.n > v.n) ? h : v, fuori = new Set(tolti.filter(i => i >= 0 && i < scelto.n));
    return { ...scelto, verso: scelto === h ? 'o' : 'v', altri: scelto === h ? v.n : h.n, colmo, margine, largo, prof, piano, fuori, netti: scelto.n - fuori.size, superficie: (largo + colmo) / 2 * prof };
  }
  return { MARGINE, lunghezzaFalda, spazioFile, disposizione };
});
