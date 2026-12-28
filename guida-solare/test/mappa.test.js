const test = require('node:test'), assert = require('assert'), zlib = require('node:zlib'), M = require('../src/mappa.js');
const vicino = (a, b, t) => assert.ok(Math.abs(a - b) <= t, a + ' invece di ' + b);
/* ---- mappa finta: scritta qui, senza dati di luoghi veri ---- */
const vi = n => { const o = []; do { const r = n % 128; n = Math.floor(n / 128); o.push(n ? r + 128 : r); } while (n); return o; }, blocco = (c, b) => [...vi(c * 8 + 2), ...vi(b.length), ...b], tx = s => [...Buffer.from(s)], zz = n => n < 0 ? -2 * n - 1 : 2 * n;
function geom(tipo, parti) { let x = 0, y = 0; const o = [], v = p => { o.push(...vi(zz(p[0] - x)), ...vi(zz(p[1] - y))); [x, y] = p; }; for (const p of parti) { o.push(...vi(9)); v(p[0]); if (p.length > 1) { o.push(...vi((p.length - 1) * 8 + 2)); p.slice(1).forEach(v); } if (tipo === 3) o.push(...vi(15)); } return o; }
function livello(nome, el) { const k = [], val = [], f = el.map(({ tipo, parti, dati }) => { const t = Object.entries(dati).flatMap(([c, v]) => { if (!k.includes(c)) k.push(c); if (!val.includes(v)) val.push(v); return [...vi(k.indexOf(c)), ...vi(val.indexOf(v))]; }); return blocco(2, [...blocco(2, t), ...vi(24), ...vi(tipo), ...blocco(4, geom(tipo, parti))]); });
  return blocco(3, [...vi(120), ...vi(2), ...blocco(1, tx(nome)), ...f.flat(), ...k.flatMap(c => blocco(3, tx(c))), ...val.flatMap(v => { if (typeof v === 'string') return blocco(4, blocco(1, tx(v))); const b = Buffer.alloc(4); b.writeFloatLE(v); return blocco(4, [21, ...b]); }), ...vi(40), ...vi(4096)]); }
/* archivio con radice -> foglia -> riquadri, e posizioni oltre 32 bit */
const LONTANO = 2 ** 33;
function archivio(riquadri) {
  const v = riquadri.map(([x, y, b]) => ({ id: M.indice(14, x, y), b: zlib.gzipSync(Buffer.from(b)) })).sort((a, b) => a.id - b.id); let pos = 0; for (const e of v) { e.pos = pos; pos += e.b.length; }
  const cart = l => { let p = 0; return zlib.gzipSync(Buffer.from([...vi(l.length), ...l.flatMap(e => { const d = e.id - p; p = e.id; return vi(d); }), ...l.flatMap(e => vi(e.serie)), ...l.flatMap(e => vi(e.lung)), ...l.flatMap(e => vi(e.pos + 1))])); };
  const foglia = cart(v.map(e => ({ id: e.id, serie: 1, lung: e.b.length, pos: e.pos }))), radice = cart([{ id: v[0].id, serie: 0, lung: foglia.length, pos: 0 }]), h = Buffer.alloc(127); h.write('PMTiles'); h[7] = 3; const w = (n, i) => { h.writeUInt32LE(n % 2 ** 32, i); h.writeUInt32LE(Math.floor(n / 2 ** 32), i + 4); };
  w(127, 8); w(radice.length, 16); w(127 + radice.length, 40); w(LONTANO, 56); h[97] = 2; h[98] = 2; const testa = Buffer.concat([h, radice, foglia]), dati = Buffer.concat(v.map(e => e.b));
  return (da, a) => new Uint8Array(da >= LONTANO ? dati.subarray(da - LONTANO, a + 1 - LONTANO) : testa.subarray(da, a + 1));
}
const LAT = 45, LON = 9, [CX, CY] = M.riquadro(LAT, LON), X = Math.floor(CX), Y = Math.floor(CY), LATO = 40075016.686 * Math.cos(Math.PI / 4) / 2 ** 14, u = m => Math.round(m / LATO * 4096);
const rett = (x, y, a, b) => [[x, y], [x + a, y], [x + a, y + b], [x, y + b]], casa = (id, p) => ({ tipo: 3, parti: [p], dati: { id, height: 6.5 } }), num = (via, n, x, y, c = 'Provina') => ({ tipo: 1, parti: [[[x, y]]], dati: { street: via, number: n, address_levels: `[{"value":"Piemonte"},{"value":"${c}"}]` } });
function finta() {
  const D = u(12), P = u(8), e = archivio([[X, Y, livello('building', [casa('a', rett(1000, 1000, D, P)), casa('piccola', rett(1000, 1100, 5, 5)), casa('bordo', rett(4096 - 20, 2000, u(8) + 20 > 100 ? 100 : 60, P))])], [X + 1, Y, livello('building', [casa('bordo', rett(-20, 2000, 60, P))])]]);
  const n = archivio([[X, Y, livello('address', [num('VIA ROSSI MARIO', '3', 1010, 990), num('VIA ROSSI MARIO', '12', 3000, 3000), num('VIA PO', '7', 500, 500), num('VIA PROVINA', '3', 900, 900), num('VIA DEI TIGLI', '4', 700, 700, 'Altrove')])], [X + 1, Y, livello('address', [num('VIA DEI TIGLI', '4', 50, 50)])]]);
  const s = archivio([[X, Y, livello('segment', [{ tipo: 2, parti: [[[0, 990], [2000, 990]]], dati: { '@name': 'Via Mario Rossi', subtype: 'road' } }])]]), viste = [];
  return { viste, testo: async () => '<Prefix>tiles/2026-11-18.0/</Prefix><Prefix>tiles/2026-12-16.0/</Prefix><Prefix>tiles/prova/</Prefix>', leggi: async (url, a, b) => { viste.push(url); return (url.includes('buildings') ? e : url.includes('addresses') ? n : s)(a, b); } };
}
test('numero del riquadro: valori della specifica PMTiles', () => { assert.deepStrictEqual([[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0], [2, 0, 0]].map(a => M.indice(...a)), [0, 1, 2, 3, 4, 5]); const s = new Set(); for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) s.add(M.indice(4, x, y)); assert.strictEqual(s.size, 256); assert.strictEqual(Math.min(...s), 85); assert.strictEqual(Math.max(...s), 340); });
test('legge edifici, vie e numeri dall\'ultima versione, e misura la casa di 12 x 8 m', async () => {
  const f = finta(), z = M.zona({ lat: LAT, lon: LON, comune: 'Provina', ...f }); await z.copri(['buildings', 'addresses', 'transportation'], 0, 0, 1, 1); assert.strictEqual(z.versione, '2026-12-16.0'); assert.ok(f.viste.every(x => x.includes('2026-12-16.0')));
  const a = z.misura(z.edifici.get('a')); vicino(a.rett.lungo, 12, .3); vicino(a.rett.corto, 8, .3); vicino(a.rett.asse, 90, .01); vicino(a.area, 96, 5); vicino(a.pieno, 1, .001); assert.strictEqual(a.alto, 6.5); assert.strictEqual([...z.vie.values()][0].nome, 'Via Mario Rossi');
});
test('edificio a cavallo di due riquadri: misurato intero e senza contare due volte l\'area', async () => {
  const z = M.zona({ lat: LAT, lon: LON, ...finta() }); await z.copri(['buildings'], 0, 0, 1, 1); const e = z.edifici.get('bordo'); assert.ok(e.tagliato); await z.completa(e); vicino(e.rett.lungo, 60 / 4096 * LATO, .5); vicino(e.area, 60 / 4096 * LATO * u(8) / 4096 * LATO, 1); assert.strictEqual(e.pezzi.length, 2);
});
test('ricerca: ordine delle parole, comune nel testo, numero mancante, vie corte, comune vicino', async () => {
  const z = M.zona({ lat: LAT, lon: LON, comune: 'Provina', ...finta() }), c = async t => { const r = await z.cerca(t, { raggio: 1 }); return r.esito + (r.indirizzo ? ' ' + r.indirizzo.via + ' ' + r.indirizzo.n : ''); };
  assert.strictEqual(await c('Via Mario Rossi 12, Provina'), 'numero VIA ROSSI MARIO 12'); assert.strictEqual(await c('via rossi 3 Provina'), 'numero VIA ROSSI MARIO 3'); assert.strictEqual(await c('via po 7'), 'numero VIA PO 7'); assert.strictEqual(await c('via Provina 3'), 'numero VIA PROVINA 3');
  assert.strictEqual((await c('via Rossi 99')).slice(0, 6), 'vicino'); assert.strictEqual(await c('via Verdi 1'), 'niente'); assert.strictEqual(await c('12'), 'vuoto');
  const r = await z.cerca('via dei tigli 4', { raggio: 1 }); assert.strictEqual(r.indirizzo.suo, true); assert.strictEqual(z.vicini((await z.cerca('via rossi 3')).indirizzo.p).length, 0);
  await z.copri(['buildings'], 0, 0, 1, 1); assert.deepStrictEqual(z.vicini((await z.cerca('via rossi 3')).indirizzo.p).map(e => e.id), ['a']);
});
test('in rete parte solo il riquadro, mai il testo cercato', async () => { const f = finta(), z = M.zona({ lat: LAT, lon: LON, comune: 'Provina', ...f }); await z.cerca('Via Mario Rossi 12', { raggio: 1 }); assert.ok(f.viste.length && f.viste.every(x => !/rossi|provina|12$/i.test(x))); });
test('rete assente: errore, e al secondo tentativo riparte', async () => { const f = finta(); let giu = true; const z = M.zona({ lat: LAT, lon: LON, testo: f.testo, leggi: async (...a) => { if (giu) throw new Error('rete'); return f.leggi(...a); } }); await assert.rejects(z.copri(['buildings'], 0, 0, 1, 1)); giu = false; await z.copri(['buildings'], 0, 0, 1, 1); assert.ok(z.edifici.size); });
test('rettangolo e falda: casa di 14 x 9 m ruotata di 20 gradi', () => {
  const g = 20 * Math.PI / 180, q = [[0, 0], [14, 0], [14, 9], [0, 9]].map(([x, y]) => [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g)]), r = M.rettangolo(q); vicino(r.lungo, 14, 1e-6); vicino(r.corto, 9, 1e-6); vicino(r.asse, 110, 1e-6);           // y verso sud: 90 + 20
  assert.deepStrictEqual(M.falda(r), { largo: 14, prof: 4.5, az: 200, az2: 20 }); assert.deepStrictEqual(M.falda(r, true), { largo: 9, prof: 7, az: 110, az2: 290 }); assert.strictEqual(M.rettangolo([[0, 0], [1, 1]]), null);
});
test('catasto: riquadro richiesto nel punto giusto e nella misura giusta', () => {
  const u = new URL(M.catasto(LAT, LON, { x: -50, y: -25, w: 100, h: 50 }, 800)), q = u.searchParams, [a, b, c, d] = q.get('bbox').split(',').map(Number);
  assert.strictEqual(q.get('crs'), 'EPSG:6706'); assert.deepStrictEqual([q.get('width'), q.get('height')], ['800', '400']); vicino((a + c) / 2, LAT, 1e-6); vicino((b + d) / 2, LON, 1e-9);
  /* lunghezza di un grado a 45 gradi: 111132 m verso nord, 78847 m verso est */
  vicino((c - a) * 111132, 50, .3); vicino((d - b) * 78847, 100, .3); assert.ok(a < c && b < d, 'prima la latitudine, poi la longitudine');
  const g = new URL(M.catasto(LAT, LON, { x: 0, y: 0, w: 100, h: 200 }, 3000)).searchParams; assert.ok(+g.get('width') <= 2048 && +g.get('height') <= 2048); vicino(g.get('height') / g.get('width'), 2, .01);
});
test('catasto: Trento e Bolzano hanno un catasto proprio', () => { assert.deepStrictEqual(['TO', 'TN', 'BZ', 'NA'].map(M.haCatasto), [true, false, false, true]); });
test('casa segnata a mano: muri dal catasto, tetto piu\' largo della sporgenza', () => {
  const s = M.sagoma([[0, 0], [10, 0], [10, 6], [0, 6]], .5); vicino(s.muro.lungo, 10, .01); vicino(s.muro.corto, 6, .01); vicino(s.rett.lungo, 11, .01); vicino(s.rett.corto, 7, .01); vicino(s.area, 60, .01); vicino(s.pieno, 1, .001);
  vicino(M.sagoma([[0, 6], [10, 6], [10, 0], [0, 0]], 0).area, 60, .01); assert.strictEqual(M.sagoma([[0, 0], [10, 0]]), null); assert.strictEqual(M.sagoma([[0, 0], [5, 0], [10, 0]]), null);
  assert.ok(M.sagoma([[0, 0], [10, 0], [10, 3], [4, 3], [4, 6], [0, 6]]).pieno < .85, 'casa a L riconosciuta');
});
