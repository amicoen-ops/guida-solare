const { test } = require('node:test'), assert = require('node:assert'), C = require('../src/chronos.js');
const vicino = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} invece di ${b}`), somma = v => v.reduce((a, b) => a + b, 0);
const giorno = f => Array.from({ length: 8760 }, (_, i) => f(i % 24, Math.floor(i / 24))), pv = giorno(h => h >= 9 && h < 17 ? 3 : 0), consumi = giorno(() => .5);
test('confronto: stessa energia nell\'anno, spostata sotto il sole', () => {
  const r = C.confronta({ pv, consumi, kwh: 3, w: 1500, oggi: 19 }); vicino(somma(r.oggi), somma(consumi), 1e-6); vicino(somma(r.sole), somma(consumi), 1e-6); vicino(r.quota, 1, 1e-9); assert.strictEqual(r.recuperi, 0); assert.ok(r.sole[9] > 1.5 && r.sole[19] < .5);
});
test('senza sole recupera tutto all\'orario di riserva', () => { const r = C.confronta({ pv: giorno(() => 0), consumi, kwh: 3, w: 1500, oggi: 19 }); assert.strictEqual(r.recuperi, 365); assert.strictEqual(r.usato, 0); assert.ok(r.sole[18] > 1.5); });
test('stagione, orario fisso e apparecchio troppo grande', () => {
  const r = C.confronta({ pv, consumi, kwh: 2, w: 1000, oggi: 20, mesi: [5, 8], segue: false }); assert.strictEqual(r.giorni, 122); assert.ok(r.inizio >= 9 && r.inizio <= 15); assert.strictEqual(C.confronta({ pv, consumi, kwh: 11, w: 1500, oggi: 19 }), null);
});
test('programma: formato di Chronos, spento, blocchi dentro il giorno', () => {
  for (const rec of [0, 18, 22]) {
    const p = C.programma({ nome: 'x', entita: 'switch.a', sensore: 'sensor.s', kwh: 6, w: 1200, rec }); assert.strictEqual(p.chronos_export, 1); assert.strictEqual(p.schedule.enabled, false);
    const b = p.schedule.blocks; b.forEach((x, i) => { assert.ok(x.start < x.end && x.end <= 24); if (i) assert.ok(x.start >= b[i - 1].end); });
    const r = p.schedule.weather_rules[0]; assert.strictEqual(b[r.block_index].start, 8); assert.deepStrictEqual([r.hold_on, r.hold_off], [1080, 480]);
  }
});
const finto = (nomi = [], errore) => { const fatti = []; return { fatti, ws: async m => { fatti.push(m); switch (m.type) { case 'chronos/schedules/list': return nomi.map(name => ({ name })); case 'chronos/devices/list': return []; case 'chronos/devices/add': return { id: 7 }; case 'chronos/schedules/save': return { id: 's1' }; case 'chronos/rules/save': if (errore) throw new Error('no'); } } }; };
test('crea in Chronos: apparecchio, programma spento, regola; se la regola fallisce toglie il programma', async () => {
  const p = C.programma({ nome: 'x', entita: 'switch.a', sensore: 'sensor.s', kwh: 3, w: 1200 }), a = finto(), b = finto([], true); assert.strictEqual(await C.creaInChronos(a.ws, p), 's1');
  assert.deepStrictEqual(a.fatti.map(x => x.type.slice(8)), ['schedules/list', 'devices/list', 'devices/add', 'schedules/save', 'rules/save']); assert.strictEqual(a.fatti[3].schedule.enabled, false); assert.deepStrictEqual(a.fatti[3].schedule.device_ids, ['7']); assert.deepStrictEqual(a.fatti[4].rule.targets, [{ schedule_id: 's1', block_index: 0 }]);
  await assert.rejects(C.creaInChronos(b.ws, p)); assert.strictEqual(b.fatti.at(-1).type, 'chronos/schedules/remove'); await assert.rejects(C.creaInChronos(finto(['x']).ws, p), /esiste/);
});
test('legge la casa dalla dashboard Energia: rete + sole - ceduta', async () => {
  const adesso = new Date('2026-06-30T12:00:00Z'), serie = v => Array.from({ length: 24 * 365 }, (_, i) => ({ start: +adesso - (24 * 365 - i) * 36e5, change: v }));
  const ws = async m => m.type === 'energy/get_prefs' ? { energy_sources: [{ type: 'grid', flow_from: [{ stat_energy_from: 'a' }], flow_to: [{ stat_energy_to: 'b' }] }, { type: 'solar', stat_energy_from: 'c' }] } : { a: serie(.3), b: serie(.1), c: serie(.4) };
  const r = await C.leggiCasa(ws, { adesso, fuso: 'Europe/Rome' }); vicino(somma(r.consumiOre), .6 * 8760, 1); assert.strictEqual(r.consumiOre.length, 8760); vicino(r.misuratiMesi[0], 298, 1);
  await assert.rejects(C.leggiCasa(async () => ({ energy_sources: [] })), /senza-energia/);
});
