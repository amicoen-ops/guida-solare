/* Guida solare: programmi per Chronos Scheduler (https://github.com/Pricesswg/Chronos-Scheduler, MIT) e lettura dei dati da Home Assistant.
   Nessuna pagina qui: solo conti, piu' due funzioni che ricevono callWS da chi le chiama. */
(function (radice, crea) { if (typeof module === 'object' && module.exports) module.exports = crea(); else radice.ChronosSolare = crea(); })(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const ORE = 8760, GIORNI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], INIZIO = GIORNI.map((_, m) => GIORNI.slice(0, m).reduce((a, b) => a + b, 0));
  /* segue: si ferma da solo quando ha finito, quindi puo' accendersi e spegnersi con il sole. Gli altri girano per un numero fisso di ore.
     kwh, w, oggi: valori di partenza da correggere. Scaldacqua: 80 litri scaldati di 35 gradi = 80 x 1,163 x 35 / 1000 = 3,3 kWh. */
  const APPARECCHI = {
    boiler: { nome: 'Scaldacqua elettrico', breve: 'Scaldacqua', segue: true, w: 1200, kwh: 3.3, oggi: 19, rec: 18, mesi: [0, 11] },
    auto: { nome: 'Auto elettrica in garage di giorno', breve: 'Ricarica auto', segue: true, w: 2300, kwh: 6, oggi: 21, rec: 0, mesi: [0, 11] },
    piscina: { nome: 'Pompa della piscina', breve: 'Pompa piscina', segue: false, w: 750, kwh: 4.5, oggi: 20, mesi: [5, 8] },
    altro: { nome: 'Altro apparecchio a orario', breve: 'Apparecchio', segue: false, w: 1000, kwh: 2, oggi: 19, mesi: [0, 11] }
  };
  /* Finestra in cui l'apparecchio puo' seguire il sole; soglie in rapporto alla sua potenza; minuti di conferma, contro le nuvole. */
  const FINESTRA = [8, 18], ACCENDE = .9, SPEGNE = .4, CONFERMA = 3;
  const slug = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'apparecchio';
  const mezz = x => Math.ceil(x * 2 - 1e-9) / 2;

  /* Confronta la giornata di oggi con quella spostata sul sole. pv, consumi: kWh ora per ora; i consumi comprendono gia' l'apparecchio.
     Il resto della casa si ottiene togliendo in proporzione l'energia dell'apparecchio. null se l'apparecchio supera l'80% dei consumi. */
  function confronta({ pv, consumi, kwh, w, oggi, mesi = [0, 11], segue = true, rec = 18 }) {
    const kW = w / 1000, tot = consumi.reduce((a, b) => a + b, 0), attivi = []; for (let g = 0; g < 365; g++) { const m = INIZIO.findIndex((x, i) => g >= x && g < x + GIORNI[i]); if (mesi[0] <= mesi[1] ? m >= mesi[0] && m <= mesi[1] : m >= mesi[0] || m <= mesi[1]) attivi.push(g); }
    const anno = kwh * attivi.length; if (!(kW > 0 && kwh > 0) || anno > tot * .8 || kwh > kW * 24) return null;
    const resto = consumi.map(x => x * (1 - anno / tot)), A = Float64Array.from(resto), B = Float64Array.from(resto), metti = (v, i0, e) => { for (let i = i0; e > 1e-9; i++) { const x = Math.min(kW, e); v[i % ORE] += x; e -= x; } };
    const sole = i => Math.max(0, pv[i] - resto[i]); let usato = 0, recuperi = 0, inizio = null;
    for (const g of attivi) metti(A, g * 24 + oggi, kwh);
    if (segue) for (const g of attivi) {
      let e = kwh; for (let h = FINESTRA[0]; h < FINESTRA[1] && e > 1e-9; h++) { const i = g * 24 + h; if (sole(i) < kW * ACCENDE) continue; const x = Math.min(kW, e); B[i] += x; e -= x; usato += Math.min(x, sole(i)); }
      if (e > 1e-9) { recuperi++; metti(B, g * 24 + (rec < FINESTRA[0] ? 24 : 0) + rec, e); }
    } else {
      const ore = Math.ceil(kwh / kW - 1e-9), copre = h0 => { let s = 0; for (const g of attivi) { let e = kwh; for (let h = h0; e > 1e-9; h++) { const x = Math.min(kW, e); s += Math.min(x, sole((g * 24 + h) % ORE)); e -= x; } } return s; };
      let max = -1; for (let h = 5; h + ore <= 22; h++) { const s = copre(h); if (s > max + 1e-6) { max = s; inizio = h; } } if (inizio == null) inizio = 0, max = copre(0);
      usato = max; for (const g of attivi) metti(B, g * 24 + inizio, kwh);
    }
    return { oggi: A, sole: B, anno, usato, quota: usato / anno, recuperi, giorni: attivi.length, inizio };
  }

  /* Il programma nel formato di esportazione di Chronos (chronos_export 1): si importa dalla procedura guidata, che lo crea spento. */
  function programma({ nome, entita, sensore, kwh, w, segue = true, rec = 18, inizio = 11, mesi = [0, 11] }) {
    const tipo = entita.startsWith('input_boolean.') ? 'input_boolean' : 'plug', off = { id: 'turn_off' }, on = { id: 'turn_on', trigger: 'both', end_action: off }, dur = Math.min(24, Math.max(.5, mezz(kwh / (w / 1000))));
    let blocchi, regole = [];
    if (segue) {
      const r = { start: rec, end: Math.min(24, rec + dur), action: on }, f = { start: FINESTRA[0], end: FINESTRA[1], action: { id: 'turn_off', trigger: 'both', end_action: off } };
      blocchi = rec < FINESTRA[0] ? [{ ...r, end: Math.min(FINESTRA[0], r.end) }, f] : [f, r];
      const su = Math.round(w * ACCENDE / 10) * 10, giu = Math.round(w * SPEGNE / 10) * 10;
      regole = [{ then: `Segue il sole: accende da ${su} W, spegne sotto ${giu} W`, active: true, effect: 'hold', block_index: blocchi.indexOf(f), hold_var: sensore, hold_on: su, hold_off: giu, hold_dwell_min: CONFERMA, hold_action_id: 'turn_on', hold_release_action_id: 'turn_off' }];
    } else blocchi = [{ start: inizio, end: Math.min(24, inizio + dur), action: on }];
    const tutto = mesi[0] === 0 && mesi[1] === 11;
    return { chronos_export: 1, card_version: 'guida-solare', schedule: { name: nome, device_type: tipo, device_ids: [], days: [1, 1, 1, 1, 1, 1, 1], enabled: false, group: 'Sole', blocks: blocchi, date_range: tutto ? null : { start_month: mesi[0] + 1, start_day: 1, end_month: mesi[1] + 1, end_day: GIORNI[mesi[1]] }, weather_rules: regole }, devices: [{ entity_id: entita, alias: nome, type: tipo }] };
  }

  /* Crea il programma in Chronos con gli stessi comandi della sua scheda. Resta spento: lo accende la persona, dopo averlo guardato. */
  async function creaInChronos(callWS, p) {
    const s = structuredClone(p.schedule), regole = s.weather_rules || [], ent = p.devices[0].entity_id; delete s.weather_rules;
    if ((await callWS({ type: 'chronos/schedules/list' })).some(x => x.name === s.name)) throw new Error('esiste');
    let d = (await callWS({ type: 'chronos/devices/list' })).find(x => x.entity_id === ent);
    if (!d) d = await callWS({ type: 'chronos/devices/add', entity_id: ent, alias: p.devices[0].alias });
    const fatto = await callWS({ type: 'chronos/schedules/save', schedule: { ...s, device_ids: [String(d.id)], enabled: false } });
    try { for (const r of regole) { const { block_index, ...x } = r; await callWS({ type: 'chronos/rules/save', rule: { ...x, targets: [{ schedule_id: fatto.id, block_index }] } }); } }
    catch (e) { await callWS({ type: 'chronos/schedules/remove', schedule_id: fatto.id }); throw e; }   // mai un programma senza la sua regola
    return fatto.id;
  }

  /* Ultimi 12 mesi dalla dashboard Energia. consumiOre: 8760 valori sul calendario del motore; dove manca un'ora uso la media di quel mese e di quell'ora. */
  async function leggiCasa(callWS, { adesso = new Date(), fuso } = {}) {
    let p; try { p = await callWS({ type: 'energy/get_prefs' }); } catch { throw new Error('senza-energia'); }
    const v = p.energy_sources || [], piu = [], meno = [], sole = [], agg = (l, ...x) => l.push(...x.filter(Boolean));
    for (const s of v) {
      if (s.type === 'solar') { agg(piu, s.stat_energy_from); agg(sole, s.stat_energy_from); }
      else if (s.type === 'battery') { agg(piu, s.stat_energy_from); agg(meno, s.stat_energy_to); }
      else if (s.type === 'grid') { agg(piu, s.stat_energy_from, ...(s.flow_from || []).map(x => x.stat_energy_from)); agg(meno, s.stat_energy_to, ...(s.flow_to || []).map(x => x.stat_energy_to)); }
    }
    if (!v.some(s => s.type === 'grid') || !piu.length) throw new Error('senza-energia');
    const fine = new Date(adesso); fine.setMinutes(0, 0, 0); const da = new Date(fine - 365 * 864e5), ids = [...new Set([...piu, ...meno])];
    const R = await callWS({ type: 'recorder/statistics_during_period', start_time: da.toISOString(), end_time: fine.toISOString(), statistic_ids: ids, period: 'hour', units: { energy: 'kWh' }, types: ['change'] });
    const F = new Intl.DateTimeFormat('en-GB', { timeZone: fuso, month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }), indici = new Map(), indice = t => { if (!indici.has(t)) { const q = Object.fromEntries(F.formatToParts(t).map(x => [x.type, +x.value])); indici.set(t, q.month === 2 && q.day === 29 ? -1 : (INIZIO[q.month - 1] + q.day - 1) * 24 + q.hour); } return indici.get(t); };
    const somma = l => { const m = new Map(); for (const id of l) for (const x of R[id] || []) if (x.change != null) { const t = +new Date(x.start); m.set(t, (m.get(t) || 0) + x.change); } return m; };
    const P = somma(piu), N = somma(meno), S = somma(sole), rete = somma(v.filter(s => s.type === 'grid').flatMap(s => [s.stat_energy_from, ...(s.flow_from || []).map(x => x.stat_energy_from)]).filter(Boolean));
    const c = new Float64Array(ORE), n = new Uint8Array(ORE); for (const [t, x] of P) { const i = indice(t); if (i < 0 || !rete.has(t)) continue; c[i] += Math.max(0, x - (N.get(t) || 0)); n[i]++; }
    const ore = n.reduce((a, x) => a + (x > 0), 0); if (ore < 24 * 28) throw new Error('pochi-dati');
    const mh = Array.from({ length: 12 }, () => Array.from({ length: 24 }, () => [0, 0])), h_ = Array.from({ length: 24 }, () => [0, 0]), M = i => { let m = 11; while (INIZIO[m] * 24 > i) m--; return m; };
    for (let i = 0; i < ORE; i++) if (n[i]) { c[i] /= n[i]; for (const q of [mh[M(i)][i % 24], h_[i % 24]]) { q[0] += c[i]; q[1]++; } }
    for (let i = 0; i < ORE; i++) if (!n[i]) { const q = mh[M(i)][i % 24], z = q[1] ? q : h_[i % 24]; c[i] = z[1] ? z[0] / z[1] : 0; }
    const pm = new Array(12).fill(0), pn = new Array(12).fill(0); for (const [t, x] of S) { const i = indice(t); if (i >= 0) { pm[M(i)] += x; pn[M(i)]++; } }
    return { consumiOre: c, ore, misuratiMesi: sole.length ? pm.map((x, m) => pn[m] >= GIORNI[m] * 24 * .95 ? Math.round(x) : null) : null };
  }
  return { APPARECCHI, FINESTRA, ACCENDE, SPEGNE, CONFERMA, slug, confronta, programma, creaInChronos, leggiCasa };
});
