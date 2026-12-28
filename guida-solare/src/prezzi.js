/* Guida solare: prezzo dell'elettricita' dal 1995 a oggi e proiezione. Nessuna rete, nessun DOM. */
(function (radice, crea) { if (typeof module === 'object' && module.exports) module.exports = crea(); else radice.PrezziSolare = crea(); })(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  /* Centesimi al kWh, tutto compreso, famiglia tipo (3 kW, 2.700 kWh), media dell'anno.
     2004-2026: ARERA, maggior tutela, media dei quattro trimestri. Il 3° e 4° trimestre 2026 vengono dal comunicato del 29/9/2026, che e' per 2.000 kWh: riportati a 2.700.
     1995-2003: indice Istat dell'elettricita' per le famiglie (1995 = 100, Relazioni annuali dell'Autorita' 2000, 2001, 2004, 2005), agganciato alla media 2004. Il 1996 manca. */
  const STORIA = { 1995: 12.36, 1997: 11.51, 1998: 11.71, 1999: 11.23, 2000: 12.15, 2001: 12.52, 2002: 12.34, 2003: 12.7, 2004: 12.29, 2005: 12.92, 2006: 14.8, 2007: 15.64, 2008: 17.42, 2009: 16.8, 2010: 15.82, 2011: 16.18, 2012: 18.73, 2013: 19.08, 2014: 19.11, 2015: 18.69, 2016: 18.47, 2017: 19.28, 2018: 20.4, 2019: 20.67, 2020: 17.89, 2021: 23.37, 2022: 48.72, 2023: 32.25, 2024: 23.46, 2025: 29.04, 2026: 31.97 };
  /* Parte della bolletta che non dipende dai kWh, in €/kWh: 0,421 tutto compreso meno 0,382 di parte variabile, 4° trimestre 2026. */
  const FISSO = 0.039;
  /* Prezzi al consumo +63% tra 2000 e 2025 (Istat, "Storie di dati: l'inflazione", ottobre 2026): 2% l'anno. */
  const INFLAZIONE = 0.02;
  /* Ipotesi, non norme in vigore: oggi l'autoconsumo fino a 20 kW non paga accisa ne' oneri. 0,0227 accisa, 0,0332 oneri del 4° trimestre 2026, IVA 10%. */
  const TASSE = { accisa: 0.0227 * 1.1, oneri: (0.0227 + 0.0332) * 1.1 };

  /* Retta sui logaritmi (crescita costante) e, attorno alla retta, scarti che si riassorbono di anno in anno. */
  function modello(storia = STORIA) {
    const x = Object.keys(storia).map(Number).sort((a, b) => a - b), y = x.map(a => Math.log(storia[a])), n = x.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
    const sxx = x.reduce((s, a) => s + (a - mx) ** 2, 0), b = x.reduce((s, a, i) => s + (a - mx) * (y[i] - my), 0) / sxx, retta = a => my + b * (a - mx), r = x.map((a, i) => y[i] - retta(a));
    let num = 0, den = 0; const coppie = []; for (let i = 1; i < n; i++) if (x[i] === x[i - 1] + 1) { num += r[i] * r[i - 1]; den += r[i - 1] ** 2; coppie.push([r[i - 1], r[i]]); }
    const phi = Math.max(0, Math.min(.95, den ? num / den : 0)), e = coppie.map(([p, q]) => q - phi * p), me = e.reduce((s, q) => s + q, 0) / e.length;
    return { b, crescita: Math.exp(b) - 1, errore: Math.sqrt(r.reduce((s, q) => s + q * q, 0) / (n - 2) / sxx), phi, urti: e.map(q => q - me), livello: a => Math.exp(retta(a)) / 100, primo: x[0], ultimo: x[n - 1] };
  }
  const MOD = modello();
  function caso(seme) { let a = seme >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* prezzo: quello che paghi oggi, parte variabile, €/kWh. adesso: anno con decimali. Restituisce i prezzi (parte variabile) nei prossimi anni; l'indice 0 e' il primo anno.
     tendenza: si torna sulla retta e la si segue. basso, alto: le proiezioni che stanno al 10° e al 90° posto su 100, ordinate per prezzo medio. */
  function proietta({ prezzo, adesso, anni = 25, quante = 2000, m = MOD, seme = 1995 }) {
    const x0 = Math.log((prezzo + FISSO) / m.livello(adesso)), var_ = v => Math.max(.02, v - FISSO), rnd = caso(seme), T = [...Array(anni).keys()];
    const tendenza = T.map(i => var_(m.livello(adesso + i + .5) * Math.exp(x0 * m.phi ** (i + .5))));
    /* inflazione: prezzo medio del 2025 fermo in termini reali. E' l'ipotesi piu' vicina a Terna-Snam, Documento di descrizione degli scenari 2026, tabella 6: gas 36,2 €/MWh nel 2025 e 37,3 nel 2040, al netto dell'inflazione. */
    const reale = a => STORIA[2025] / 100 * Math.pow(1 + INFLAZIONE, a - 2025.5), r0 = Math.log((prezzo + FISSO) / reale(adesso)), inflazione = T.map(i => var_(reale(adesso + i + .5) * Math.exp(r0 * m.phi ** (i + .5))));
    const normale = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const futuri = []; for (let k = 0; k < quante; k++) { const db = normale() * m.errore; let s = x0, somma = 0; const p = T.map(i => { s = i ? s * m.phi + m.urti[Math.floor(rnd() * m.urti.length)] : s * Math.sqrt(m.phi) + m.urti[Math.floor(rnd() * m.urti.length)] / 2; const v = var_(m.livello(adesso + i + .5) * Math.exp(s + db * (i + .5))); somma += v; return v; }); futuri.push({ p, somma }); }
    futuri.sort((a, b) => a.somma - b.somma); const media = (da, a) => { const f = futuri.slice(Math.floor(quante * da), Math.ceil(quante * a)); return T.map(i => f.reduce((s, q) => s + q.p[i], 0) / f.length); };
    return { tendenza, inflazione, basso: media(.05, .15), alto: media(.85, .95), fermo: T.map(() => prezzo), futuri: futuri.map(f => f.p), sopra: Math.exp(x0) - 1 };
  }
  /* Quota dei futuri in cui la spesa e' recuperata alla fine, e rientro nel caso di mezzo. d: dettaglio di Motore.valuta. */
  function esiti({ investimento, dettaglio, prezzo, futuri }) {
    const r = futuri.map(p => { let c = -investimento, t0 = null; dettaglio.forEach((d, i) => { const f = d.acquistoBase * p[i] / prezzo + d.altro, c0 = c; c += f; if (c < 0) t0 = null; else if (t0 == null) t0 = i + (f > 0 ? -c0 / f : 0); }); return { fine: c, t0 }; });
    const o = r.map(x => x.t0 ?? Infinity).sort((a, b) => a - b), q = k => { const v = o[Math.min(o.length - 1, Math.floor(o.length * k))]; return v === Infinity ? null : v; };
    return { quota: r.filter(x => x.fine >= 0).length / r.length, mezzo: q(.5), presto: q(.1), tardi: q(.9) };
  }
  return { STORIA, FISSO, INFLAZIONE, TASSE, MOD, modello, proietta, esiti };
});
