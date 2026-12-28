/* Guida solare: interfaccia. Un solo elemento <guida-solare>, che oggi vive in una pagina
   e domani puo' essere registrato come pannello di Home Assistant senza cambiare i calcoli. */
{
const M = window.MotoreSolare, K = window.ComputoSolare, DATI = window.DATI_SOLARE, G = window.LuogoSolare, A = G.carica(window.COMUNI_SOLARE), TV = window.TermicaVista, Q = window.AlternativeSolare, T3 = window.TerziSolare, TT = window.TettoSolare, PZ = window.PrezziSolare, MP = window.MappaSolare, DS = window.DisegnoSolare, DV = window.DisegnoVista, MS = window.ModuliSolare;
const LATI = [['oE', 'Est', 90], ['oSE', 'Sud-est', 135], ['oS', 'Sud', 180], ['oSO', 'Sud-ovest', 225], ['oO', 'Ovest', 270]];
const n0 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' }), n1 = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), n2 = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), n3 = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
const eur = x => n0.format(Math.round(x)) + '\u00a0€', pct = x => n0.format(x * 100) + '%', kwh = x => n0.format(x) + '\u00a0kWh';
const anniT = x => x == null ? 'non rientra' : n1.format(x) + '\u00a0anni';
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const CHIAVE = 'guida-solare-v1';
const FISCO = {
  p26: ['Spesa 2026, prima casa: 50%', .5], a26: ['Spesa 2026, altri immobili: 36%', .36],
  p27: ['Spesa 2027, prima casa, legge oggi in vigore: 36%', .36], a27: ['Spesa 2027, altri immobili, legge oggi in vigore: 30%', .30],
  p27b: ['Spesa 2027, prima casa, se passa la legge di bilancio: 50%', .5], no: ['Nessuna detrazione', 0]
};
const BASE = {
  modo: 'nuovo', regione: 'Piemonte', contratto: '3 kW', annuo: 3500, sposta: 0,
  kwp: 4.5, incl: 25, az: 180, ombre: 0, falde: 'una', incl2: 25, az2: 270, quota2: 50, ottim: 'no', nOmbra: '', recOmbre: 36, contributo: 0, oE: 0, oSE: 0, oS: 0, oSO: 0, oO: 0, prestito: 0, tan: 7, durataP: 10, speseP: 200, spesaAll: '', detrAll: 50, incassiAll: 0, speseAll: 0, resa: '', anno: 2018, tec: 'lfp', cap: 5, resaB: '', vuotoB: '', cicliB: '', anniB: '',
  costoModo: 'computo', tetto: 'tegole', fasi: '0', wp: 450, file: '', passo: '', lDc: 15, lAc: 15, ore: '', costoOra: 28, ricarico: 27.6, voc: '', vmp: '', isc: '', imp: '', bVoc: '', gP: '', pInv: '', vMax: '', mpptMin: '', mpptMax: '', pz: {},
  pannello: 'trina:450', comune: 'Torino|TO', area: '', tLargo: '', tProf: '', tColmo: '', tLargo2: '', tProf2: '', tColmo2: '', tMis: 'tetto', tMarg: '', tVerso: 'auto', tTolti: '', mAlt: 1.762, mLarg: 1.134, eurKwp: 1400, eurKwhB: '', preventivo: '', inverter: 1500, vitaInv: 13, annoInv: '', visita: 150, ogni: '', lavaggio: 8, lavaggi: 1, danni: 'polizza', polizza: 150, manTot: '', manConta: false,
  prezzoModo: 'unico', acquisto: 0.382, f1: 0.379, f23: 0.383, vendita: 0.0475, prezzoFut: 'tendenza', aumento: 3, tassa: 'no', tassaKwh: 0.05, tassaDa: 2030,
  fisco: 'p27', irpef: 2000, irpefV: 23, ssp: false, sspVal: 0.15, sspAnno: 2033,
  dis: null, disUsa: false, misurati: Array(12).fill(''), stringhe: 1, interv: 'batteria', costoRec: 400, recupero: 60, pvgis: null, pvgisKwp: null, ...TV.base
};
/* I campi del modulo che vengono dalla scheda tecnica. Chi li cambia a mano passa ad "Altro pannello". */
const DA_SCHEDA = ['wp', 'mAlt', 'mLarg', 'voc', 'vmp', 'isc', 'imp', 'bVoc', 'gP'], daScheda = k => { const m = MS.modulo(k); return m ? { pannello: k, wp: m.wp, mAlt: m.a, mLarg: m.l, voc: m.voc, vmp: m.vmp, isc: m.isc, imp: m.imp, bVoc: m.bVoc, gP: m.gP } : { pannello: '' }; };
Object.assign(BASE, daScheda(BASE.pannello));
const trovaComune = k => { const [n, p] = String(k).split('|'); return A.nomi.findIndex((x, i) => x === n && A.prov[i] === p); };
const nomeC = c => `${c.nome} (${c.prov})`, REG = r => Object.keys(DATI.profili).find(k => k === r || r.startsWith(k)) || null;
const campo = (id, et, un, att = '', aiuto = '') => `<label for="${id}"><span>${et}</span><span class="in"><input id="${id}" type="number" inputmode="decimal" ${att}><i>${un}</i></span>${aiuto ? `<small>${aiuto}</small>` : ''}</label>`;
const scelta = (id, et, op, aiuto = '') => `<label for="${id}"><span>${et}</span><select id="${id}">${op.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>${aiuto ? `<small id="${id}-n">${aiuto}</small>` : ''}</label>`;
const esc = t => String(t).replace(/[&<>"']/g, x => '&#' + x.charCodeAt(0) + ';');
const L = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

const STILE = `
:host{display:block;--bg:light-dark(#fff,#14130f);--ink:light-dark(#17150d,#f3f0e4);--ink2:light-dark(#5c5747,#b4ae9b);--sole:light-dark(#ffd21f,#3b3000);--soleInk:light-dark(#17150d,#ffe684);--pan:light-dark(#fff8dc,#1f1d16);--riga:light-dark(#e4dcc0,#3a3628);
--s1:light-dark(#257de0,#338ced);--s2:light-dark(#f47230,#e76624);--s3:light-dark(#00b894,#00a888);--grigio:light-dark(#b9b3a1,#6d6858);--bene:light-dark(#00691a,#5ed477);--male:light-dark(#b3261e,#ff8f86);
background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif}
*{box-sizing:border-box;min-width:0}h1,h2,h3{font-family:"Space Grotesk",system-ui,sans-serif;line-height:1.1;margin:0;font-weight:600}h2{font-size:26px}h3{font-size:18px}p{margin:0;max-width:68ch}a{color:inherit;text-underline-offset:3px}
.lato{padding-inline:max(16px,calc((100% - 1240px)/2))}
.testa{background:var(--sole);color:var(--soleInk);padding-block:22px 14px;display:flex;flex-wrap:wrap;gap:14px 28px;align-items:center;justify-content:space-between}
.testa h1{font-size:clamp(28px,4vw,38px)}
.seg{display:inline-flex;flex-wrap:wrap;border:2px solid currentColor;border-radius:10px;overflow:hidden}.seg button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:9px 16px;font-weight:600}.seg button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
:is(button,input,select,a,summary,textarea):focus-visible{outline:3px solid var(--s1);outline-offset:2px}
.sempre{position:sticky;top:0;z-index:5;background:var(--sole);color:var(--soleInk);padding-block:10px 14px;border-bottom:2px solid var(--ink);display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,2fr);gap:10px 32px;align-items:center}
.frase{font:600 clamp(21px,2.9vw,34px)/1.12 "Space Grotesk",system-ui,sans-serif}.frase small{display:block;font:500 14px/1.4 Inter,system-ui,sans-serif;margin-top:4px}
.cifre{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 16px}.cifre div{font-size:13px;line-height:1.3}.cifre b{display:block;font:600 21px/1.2 "Space Grotesk",system-ui,sans-serif}
.corpo{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:36px;padding-block:28px 48px;align-items:start}
.dati{display:grid;gap:12px}.dati details{background:var(--pan);border-radius:12px;padding:4px 16px}.dati summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}.dati summary::-webkit-details-marker{display:none}.dati summary::after{content:"+";margin-left:auto;font-size:22px}.dati details[open]>summary::after{content:"–"}
.griglia{display:grid;gap:12px;padding-bottom:16px}
label{display:grid;gap:4px;font-size:15px}label small,.nota{font-size:13px;line-height:1.45;color:var(--ink2)}
.in{display:flex;border:1.5px solid var(--riga);border-radius:8px;background:var(--bg);align-items:center}.in input{flex:1;border:0;background:none;color:inherit;font:16px Inter,system-ui,sans-serif;padding:9px 10px;min-height:44px;width:100%}.in i{font-style:normal;color:var(--ink2);font-size:14px;padding-right:10px;white-space:nowrap}
select{font:16px Inter,system-ui,sans-serif;min-height:46px;border:1.5px solid var(--riga);border-radius:8px;background:var(--bg);color:inherit;padding:8px;width:100%}
.spunta{display:flex;gap:10px;align-items:center;min-height:44px}.spunta input{width:22px;height:22px}
.bott{font:600 15px Inter,system-ui,sans-serif;min-height:44px;padding:8px 14px;border-radius:8px;border:2px solid var(--ink);background:var(--bg);color:var(--ink);cursor:pointer}
input[type=file]{font-size:14px;max-width:100%;min-height:44px}
.esiti{display:grid;gap:44px}section{display:grid;gap:14px}
.graf{position:relative}svg{display:block;width:100%;overflow:visible}svg text{fill:var(--ink2);font:13px Inter,system-ui,sans-serif}svg text.f{fill:var(--ink);font-weight:600}
.sugg{position:absolute;pointer-events:none;background:var(--ink);color:var(--bg);font-size:13px;line-height:1.4;border-radius:8px;padding:7px 10px;transform:translate(-50%,-100%);white-space:nowrap;display:none}
.leg{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:14px}.leg span::before{content:"";display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;background:var(--c)}
.tab{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px}th{font-weight:600;text-align:left;vertical-align:bottom;font-size:14px}td,th{padding:10px 12px 10px 0;border-bottom:1px solid var(--riga)}td+td,th+th{text-align:right;font-variant-numeric:tabular-nums}tr.scelta td{background:var(--pan)}tr.scelta td:first-child{box-shadow:inset 0 0 0 99px var(--pan);font-weight:600}td small{display:block;color:var(--ink2);font-weight:400}
.riga{display:grid;grid-template-columns:78px minmax(0,1fr) 190px;gap:12px;align-items:center;font-size:15px}.riga .b{height:18px;background:var(--s3);border-radius:0 4px 4px 0;min-width:2px}.riga.sup{grid-template-columns:minmax(0,1fr) auto;gap:4px 12px}.riga.sup .b{grid-column:1/-1;height:14px}.riga.sup small{color:var(--ink2)}.riga.disp{grid-template-columns:130px minmax(0,1fr) 110px}.mappa{display:grid;gap:10px}#mp-corpo{display:grid;gap:10px}.mp-cerca{display:flex;gap:10px;align-items:end;flex-wrap:wrap}.mp-cerca label{flex:1 1 220px}.mp-g{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}@container (min-width:720px){.mp-g{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)}}.mappa{container-type:inline-size}.mp-m{position:relative;align-self:start;border:1.5px solid var(--riga);border-radius:12px;overflow:hidden}.mp-m svg{display:block;position:relative;width:100%;height:420px;touch-action:none;background:var(--pan)}.mp-m.cat{background:#fdecbf}.mp-m.cat svg{background:none;cursor:crosshair}.mp-m .via{font-size:4px;fill:var(--ink2)}.mp-m.cat text{fill:#14130f;stroke:#fff;stroke-width:.5px;paint-order:stroke;font-weight:600}#mp-cat{position:absolute;max-width:none;user-select:none}.mp-t{position:absolute;left:8px;bottom:8px;margin:0;padding:4px 10px;border-radius:8px;background:#fff;color:#14130f;font-size:14px}.mp-m .mia{fill:#2a78d6;fill-opacity:.35;stroke:#0b3f86;pointer-events:none}.mp-m .ang{fill:#fff;stroke:#0b3f86;cursor:move}.mp-m .mira{fill:none;stroke:#14130f;pointer-events:none;visibility:hidden}.mp-m svg:focus-visible .mira{visibility:visible}.mp-z{position:absolute;right:8px;top:8px;display:grid;gap:6px}.mp-z button{width:44px;padding:0;font-size:20px}.mp-m .ed{fill:var(--grigio);stroke:var(--pan);stroke-width:.4;cursor:pointer}.mp-m .ed.qui{fill:var(--s1);stroke:var(--ink)}.mp-m .str{fill:none;stroke:var(--riga);stroke-width:4;stroke-linecap:round}.mp-m text{fill:var(--ink);font-size:2.6px;text-anchor:middle;pointer-events:none}.mp-m .lontano text{display:none}#mp-d{display:grid;gap:10px;align-content:start}#mp-d dl{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:0;font-size:15px}#mp-d dd{margin:0;font-weight:600;text-align:right}.mp-b{display:flex;flex-wrap:wrap;gap:8px}.tetto svg{width:100%;height:auto;max-height:420px;display:block}.tetto [data-t]{cursor:pointer;outline:none}.tetto [data-t]:focus-visible{stroke:var(--ink);stroke-width:.09}.riga.sens{grid-template-columns:230px minmax(0,1fr) 170px}.binario{background:var(--pan);border-radius:4px}.binario .b{display:block;border-radius:4px;background:var(--s1)}.riga.scelta{font-weight:600}
.testo{font:16px Inter,system-ui,sans-serif;min-height:46px;width:100%;border:1.5px solid var(--riga);border-radius:8px;background:var(--bg);color:inherit;padding:9px 10px}.luogo{padding-bottom:4px}.scelte{display:flex;flex-wrap:wrap;gap:8px}.scelte:empty{display:none}.mini{min-height:44px;padding:6px 10px;font-size:14px}.segn b{font:600 21px/1.2 "Space Grotesk",system-ui,sans-serif}td{white-space:normal}td+td{white-space:nowrap}.si{color:var(--bene);font-weight:600}.no{color:var(--male);font-weight:600}
.segn{border-top:2px solid var(--ink);padding-top:10px;display:grid;gap:4px}.mesi{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px}
.fondo{background:var(--pan);padding-block:36px 48px}.fondo .due{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:28px 40px;margin-top:18px}.fondo ul{margin:8px 0 0;padding-left:20px}.fondo li{margin-bottom:8px}code{font-size:14px;overflow-wrap:anywhere}
.due2{grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px 28px;padding:0}.q4{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.q4 .segn{align-content:start}.gr td{font-weight:600;border-bottom:2px solid var(--ink);padding-top:20px}.tt td{font-weight:600}#comp-t input{width:92px;font:16px Inter,system-ui,sans-serif;min-height:44px;text-align:right;padding:6px 8px;border:1.5px solid var(--riga);border-radius:8px;background:var(--bg);color:inherit}
textarea{width:100%;min-height:90px;font:13px/1.4 ui-monospace,monospace;border:1.5px solid var(--riga);border-radius:8px;background:var(--bg);color:inherit;padding:10px}[hidden]{display:none!important}
@media(max-width:860px){.corpo{grid-template-columns:minmax(0,1fr)}.sempre{grid-template-columns:minmax(0,1fr)}.cifre b{font-size:18px}.riga{grid-template-columns:62px minmax(0,1fr) 150px;font-size:14px}}
@media(max-width:560px){.stack thead{display:none}.stack tr{display:grid;padding-block:10px;border-bottom:1px solid var(--riga)}.stack td{border:0;padding:3px 0;display:flex;justify-content:space-between;gap:12px;text-align:right}.stack td:first-child{display:block;text-align:left;font-weight:600}.stack td+td::before{content:attr(data-l);color:var(--ink2);text-align:left}.cifre{gap:6px 10px;grid-template-columns:repeat(2,minmax(0,1fr))}.cifre div{display:flex;flex-direction:column}.sempre{padding-block:8px 10px}.cifre b{font-size:17px}}
@media(max-width:560px){.riga.sens{grid-template-columns:minmax(0,1fr) auto}.riga.sens .binario{grid-column:1/-1;order:3}#anni-t{font-size:12.5px}#anni-t th{font-size:12px}#comp-t{font-size:14px}:is(#comp-t,#anni-t) :is(td,th){padding-right:6px}#comp-t :is(td,th):last-child{padding-right:0}#comp-t input{width:70px;padding-inline:5px}}
@media print{.dati,.sempre{position:static}}
`;

const MAPPA = `<div class="mappa"><div id="mp-inizio"><button type="button" class="bott" id="mp-apri">Trova casa sulla mappa catastale</button><p class="nota" style="margin-top:8px">Scarica dalla rete la zona attorno a casa: l’immagine dal catasto dell’Agenzia delle Entrate, i numeri civici da Overture Maps. I due server vedono la zona che chiedi e il tuo indirizzo di rete; non ricevono la via, il numero né i dati del progetto.</p></div>
<div id="mp-corpo" hidden><div class="mp-cerca"><label for="mp-ind"><span>Via e numero</span><input id="mp-ind" class="testo" type="text" autocomplete="off"></label><button type="button" class="bott" id="mp-trova">Trova</button></div><p class="nota" id="mp-n" role="status"></p>
<div class="mp-g"><div class="mp-m"><img id="mp-cat" alt="" referrerpolicy="no-referrer" draggable="false" hidden><svg id="mp-s" role="application" tabindex="0" aria-label="Mappa. Con la tastiera: frecce per spostarti, più e meno per ingrandire, Invio per mettere un angolo della casa al centro, Canc per toglierlo"></svg><div class="mp-z"><button type="button" class="bott mini" id="mp-piu" aria-label="Ingrandisci">+</button><button type="button" class="bott mini" id="mp-meno" aria-label="Rimpicciolisci">−</button></div><p class="mp-t" id="mp-cn" role="status" hidden></p></div><div id="mp-d" role="status"></div></div>
<p class="nota" id="mp-f"></p></div></div>`;
const HTML = `
<header class="testa lato"><h1>Guida solare</h1><div class="seg" role="group" aria-label="Percorso"><button id="m-nuovo" data-modo="nuovo">Impianto nuovo</button><button id="m-esistente" data-modo="esistente">Impianto esistente</button><button id="m-calore" data-modo="calore">Riscaldamento</button></div></header>
<div class="sempre lato" aria-live="polite"><div class="frase" id="frase"></div><div class="cifre" id="cifre"></div></div>
<main class="corpo lato"><form class="dati" id="modulo">
<p class="nota" id="esempio">Dati di esempio: sostituiscili con i tuoi. Restano salvati solo su questo dispositivo.</p>
<div class="griglia luogo"><label for="indirizzo"><span>Indirizzo della casa, con il comune</span><input id="indirizzo" class="testo" type="text" autocomplete="off" placeholder="Via Roma 12, Rivoli (TO)"><small id="ind-n" role="status"></small></label><div id="scelte" class="scelte"></div></div>
<div id="f-sole" class="dati"><div id="b-interv" hidden><label for="interv"><span>Intervento da valutare</span><select id="interv"><option value="batteria">Aggiungere la batteria</option><option value="recupero">Recuperare la resa persa</option><option value="sposta">Spostare i consumi di giorno</option><option value="tutto">Tutti e tre insieme</option></select></label></div>
<details open><summary>Investimento e prezzo dell’energia</summary><div class="griglia">
${campo('preventivo', 'Investimento totale da preventivo', '€', 'min="0" step="100" placeholder="calcolato"', 'Vuoto: lo calcolo con materiali, protezioni, cavi e ore. IVA inclusa.')}
${scelta('prezzoModo', 'Come paghi l’energia', [['unico', 'Prezzo unico'], ['fasce', 'F1 e F2-F3']])}
<div id="p-unico">${campo('acquisto', 'Prezzo che paghi oggi', '€/kWh', 'min="0" step="0.001"', 'Solo la parte variabile della bolletta, tasse e IVA incluse. 0,382 è la tariffa ARERA dei clienti vulnerabili, 4° trimestre 2026.')}</div>
<div id="p-fasce" class="griglia" style="padding:0">${campo('f1', 'Prezzo F1', '€/kWh', 'min="0" step="0.001"')}${campo('f23', 'Prezzo F2-F3', '€/kWh', 'min="0" step="0.001"')}</div>
${campo('vendita', 'Energia ceduta alla rete', '€/kWh', 'min="0" step="0.001"', '0,0475 è il minimo garantito del ritiro dedicato 2026. Se il prezzo di mercato è più alto, prendi quello.')}
${scelta('prezzoFut', 'Prezzo dell’energia nei prossimi anni', [['tendenza', 'Segue la crescita dal 1995'], ['inflazione', 'Cresce solo come l’inflazione'], ['fermo', 'Resta quello di oggi'], ['basso', 'Crescita dal 1995, futuri bassi'], ['alto', 'Crescita dal 1995, futuri alti'], ['mano', 'Aumento scelto da me']], 'Il grafico e il rientro per ogni ipotesi sono in “Il prezzo dell’energia”.')}
<div id="p-aumento">${campo('aumento', 'Aumento annuo del prezzo', '%', 'step="0.5" min="-10" max="15"')}</div>
${scelta('tassa', 'Tassa futura sull’energia che ti produci', [['no', 'Nessuna, come oggi'], ['accisa', 'Accisa: 0,025 €/kWh'], ['oneri', 'Accisa e oneri di sistema: 0,061 €/kWh'], ['mano', 'Valore scelto da me']], 'È un’ipotesi: non conosco norme in vigore che la prevedano.')}
<div id="p-tassa" class="griglia" style="padding:0"><div id="p-tassak">${campo('tassaKwh', 'Tassa sull’energia autoconsumata', '€/kWh', 'min="0" max="1" step="0.005"')}</div>${campo('tassaDa', 'Dall’anno', '', 'min="2026" max="2055" step="1"')}</div>
</div></details>
<details open><summary>Accumulo</summary><div class="griglia">
${scelta('tec', 'Tecnologia', [['no', 'Senza batteria'], ...Object.entries(M.BATTERIE).map(([k, b]) => [k, b.nome])], ' ')}
${campo('cap', 'Capacità nominale', 'kWh', 'min="0" max="60" step="0.5"')}
${campo('eurKwhB', 'Costo della batteria, senza posa', '€/kWh', 'min="0" step="10"', 'IVA inclusa. Protezioni, cavi e ore di allaccio li aggiungo io.')}
<details><summary>Dati dalla scheda tecnica</summary><div class="griglia">${campo('resaB', 'Resa di andata e ritorno', '%', 'min="40" max="100" step="1"')}${campo('vuotoB', 'Consumo a vuoto', 'W', 'min="0" max="500" step="1"')}${campo('cicliB', 'Cicli dichiarati', '', 'min="100" step="100"')}${campo('anniB', 'Vita di calendario', 'anni', 'min="1" max="30" step="1"')}</div></details>
</div></details>
<details open><summary>Impianto fotovoltaico</summary><div class="griglia">
<p class="nota" id="dis-n" hidden><b>Potenza, inclinazione, orientamento e ombre vengono dal tetto disegnato.</b> Per cambiarle a mano, sotto il disegno scegli “Non usare più il disegno”.</p>
${campo('kwp', 'Potenza', 'kWp', 'min="0" max="200" step="0.1"')}${campo('incl', 'Inclinazione', 'gradi', 'min="0" max="90" step="1"')}
<div id="b-modulo">${scelta('pannello', 'Pannello', [...MS.TAGLIE, ['', 'Altro: dati a mano']], ' ')}</div>
${campo('az', 'Orientamento', 'gradi', 'min="0" max="360" step="5"', '90 Est, 180 Sud, 270 Ovest.')}${campo('ombre', 'Perdita per ombre', '%', 'min="0" max="90" step="1"')}
${scelta('falde', 'Falde del tetto', [['una', 'Tutti i moduli su una falda'], ['due', 'Due falde, ognuna sul suo ingresso'], ['dueS', 'Due falde sulla stessa stringa']])}<div id="b-falda2" class="griglia" style="padding:0">${campo('incl2', 'Seconda falda: inclinazione', 'gradi', 'min="0" max="90" step="1"')}${campo('az2', 'Seconda falda: orientamento', 'gradi', 'min="0" max="360" step="5"')}${campo('quota2', 'Moduli sulla seconda falda', '%', 'min="5" max="95" step="5"')}</div>
<div id="b-ottim">${scelta('ottim', 'Ottimizzatori', [['no', 'Nessuno'], ...Object.entries(Q.OTTIM).map(([k, x]) => [k, x.nome])])}</div>
<details><summary>Dati degli ottimizzatori</summary><div class="griglia">${campo('nOmbra', 'Moduli in ombra', '', 'min="1" max="400" step="1" placeholder="un terzo"')}${campo('recOmbre', 'Ombra recuperata', '%', 'min="0" max="100" step="1"', '36% è la media misurata su 542 ottimizzatori.')}</div></details>
<details><summary>Ostacoli all’orizzonte</summary><div class="griglia"><p class="nota">Case, alberi o colline che coprono tutto il tetto insieme. Scrivi quanti gradi salgono sopra l’orizzonte: un ostacolo più alto del tetto di 10 metri, a 30 metri di distanza, vale 18 gradi. Non contarli anche nella perdita per ombre.</p>${LATI.map(([k, n]) => campo(k, n, 'gradi', 'min="0" max="80" step="1"')).join('')}</div></details>
${campo('resa', 'Resa annua da PVGIS', 'kWh/kWp', 'min="0" step="10" placeholder="calcolata"', 'Vuoto: la calcolo per il tuo comune.')}
<label for="fpvgis"><span>File PVGIS (JSON)</span><input id="fpvgis" type="file" accept=".json,application/json"><small id="pvgis-n"></small></label>
<div id="b-anno">${campo('anno', 'Anno di entrata in funzione', '', 'min="1995" max="2027" step="1"')}<details><summary>Quanto è costato allora</summary><div class="griglia">${campo('spesaAll', 'Spesa di allora', '€', 'min="0" step="100"', 'Serve a dire quanta ne hai già recuperata.')}${campo('detrAll', 'Detrazione di allora, in 10 anni', '%', 'min="0" max="110" step="1"')}${campo('incassiAll', 'Incentivi incassati finora', '€', 'min="0" step="100"', 'Per esempio il Conto Energia.')}${campo('speseAll', 'Manutenzione e riparazioni finora', '€', 'min="0" step="50"')}</div></details></div>
</div></details>
<details open id="b-costopv"><summary>Spazio sul tetto</summary><div class="griglia">
${scelta('tMis', 'Come misuri la profondità', [['tetto', 'Sul tetto, lungo la pendenza'], ['mappa', 'Dall’alto, su una mappa']], ' ')}
${campo('tLargo', 'Larghezza, lungo la gronda', 'm', 'min="0" max="200" step="0.1"')}${campo('tProf', 'Profondità, dalla gronda al colmo', 'm', 'min="0" max="100" step="0.1"')}
<div id="b-colmo">${campo('tColmo', 'Lunghezza del colmo', 'm', 'min="0" max="200" step="0.1" placeholder="come la gronda"', 'Più corta della gronda se la falda è un trapezio, 0 se è un triangolo.')}</div>
<div id="b-tetto2" class="griglia" style="padding:0">${campo('tLargo2', 'Seconda falda: larghezza', 'm', 'min="0" max="200" step="0.1"')}${campo('tProf2', 'Seconda falda: profondità', 'm', 'min="0" max="100" step="0.1"')}${campo('tColmo2', 'Seconda falda: colmo', 'm', 'min="0" max="200" step="0.1" placeholder="come la gronda"')}</div>
<details><summary>Bordi e verso dei moduli</summary><div class="griglia">${campo('tMarg', 'Distanza libera dai bordi', 'm', 'min="0" max="3" step="0.05"', 'Vuoto: 0,5 m sulla falda, 0,6 m sul tetto piano. Sulla falda di solito si sta tra 0,3 e 0,5 m. Metti 1 m se l’edificio è soggetto ai controlli dei Vigili del Fuoco.')}${scelta('tVerso', 'Verso dei moduli', [['auto', 'Quello che ne fa entrare di più'], ['v', 'In verticale'], ['o', 'In orizzontale']])}${campo('area', 'Oppure: superficie utile', 'm²', 'min="0" step="1" placeholder="non serve"', 'Solo se non hai le misure: il conto è meno preciso.')}</div></details>
</div></details>
<details><summary>Manutenzione e usura</summary><div class="griglia">
<label class="spunta" for="manConta" id="b-gia"><input id="manConta" type="checkbox"><span>Metti tutta la manutenzione a carico dell’intervento</span></label>
${campo('visita', 'Visita di controllo', '€', 'min="0" step="10"')}${campo('ogni', 'Una visita ogni', 'anni', 'min="1" max="10" step="1" placeholder="secondo l’età"')}
${campo('lavaggio', 'Lavaggio, per modulo', '€', 'min="0" step="1"', 'Minimo 80 € a uscita.')}${campo('lavaggi', 'Lavaggi all’anno', '', 'min="0" max="6" step="0.5"')}
${scelta('danni', 'Grandine e danni', [['polizza', 'Polizza dedicata'], ['coperto', 'Già nella polizza della casa'], ['proprio', 'Nessuna polizza: accantono']])}<div id="b-pol">${campo('polizza', 'Costo della polizza', '€/anno', 'min="0" step="10"')}</div>
${campo('inverter', 'Cambio dell’inverter', '€', 'min="0" step="100"')}${campo('vitaInv', 'Durata dell’inverter', 'anni', 'min="5" max="25" step="1"')}<div id="b-annoinv">${campo('annoInv', 'Anno dell’inverter attuale', '', 'min="1995" max="2027" step="1" placeholder="come l’impianto"')}</div>
${campo('manTot', 'Oppure: contratto annuo tutto compreso', '€/anno', 'min="0" step="10" placeholder="somma delle voci"', 'L’inverter resta a parte.')}
</div></details>
<details open id="b-inst"><summary>Installazione</summary><div class="griglia">
${scelta('costoModo', 'Costo dell’impianto', [['computo', 'Computo: materiali e ore'], ['forfait', 'A forfait, per kWp']])}
<div id="p-forfait">${campo('eurKwp', 'Costo a forfait', '€/kWp', 'min="0" step="50"')}</div>
<div id="p-computo" class="griglia" style="padding:0">
${scelta('tetto', 'Tipo di tetto', Object.entries(K.TETTI).map(([k, t]) => [k, t.nome]))}${campo('file', 'File di moduli', '', 'min="1" max="20" step="1"')}
${campo('lDc', 'Cavo dai moduli all’inverter', 'm', 'min="1" max="200" step="1"', 'Sola andata.')}${campo('lAc', 'Cavo dall’inverter al quadro', 'm', 'min="1" max="300" step="1"')}
${campo('ore', 'Ore uomo totali', 'ore', 'min="1" step="1"', 'Vuoto: stimate. Una squadra di 2 persone per 2 giorni fa 32 ore.')}${campo('costoOra', 'Costo di un’ora', '€/h', 'min="0" step="1"')}${campo('ricarico', 'Spese generali e utile', '%', 'min="0" max="100" step="0.1"', '27,6% è la quota usata dal prezzario del Piemonte.')}
<details><summary>Dati di modulo e inverter</summary><div class="griglia">${scelta('fasi', 'Collegamento', [['0', 'Automatico'], ['1', 'Monofase'], ['3', 'Trifase']])}<p class="nota">Vengono dalla scheda tecnica del pannello scelto. Se li cambi, il pannello diventa “Altro”.</p>${campo('mAlt', 'Lato lungo del modulo', 'm', 'min="0.5" max="3" step="0.001"')}${campo('mLarg', 'Lato corto del modulo', 'm', 'min="0.3" max="2" step="0.001"')}${campo('wp', 'Potenza del modulo', 'W', 'min="100" max="800" step="5"')}${campo('voc', 'Voc', 'V', 'min="5" max="100" step="0.1"')}${campo('vmp', 'Vmp', 'V', 'min="5" max="100" step="0.1"')}${campo('isc', 'Isc', 'A', 'min="1" max="30" step="0.1"')}${campo('imp', 'Imp', 'A', 'min="1" max="30" step="0.1"')}${campo('bVoc', 'Coefficiente di Voc', '%/°C', 'min="-0.6" max="0" step="0.01"')}${campo('gP', 'Coefficiente di potenza', '%/°C', 'min="-0.6" max="0" step="0.01"')}
${campo('pInv', 'Potenza inverter', 'kW', 'min="1" max="100" step="0.1"')}${campo('vMax', 'Tensione DC massima', 'V', 'min="50" max="1500" step="10"')}${campo('mpptMin', 'MPPT da', 'V', 'min="20" max="1000" step="10"')}${campo('mpptMax', 'MPPT fino a', 'V', 'min="50" max="1500" step="10"')}${campo('passo', 'Distanza tra le staffe', 'm', 'min="0.2" max="3" step="0.1"')}</div></details>
</div></div></details>
<details><summary>Casa e consumi</summary><div class="griglia">
${campo('annuo', 'Consumo annuo', 'kWh', 'min="100" step="100"', 'Lo trovi in bolletta.')}${scelta('regione', 'Regione del profilo orario', Object.keys(DATI.profili).sort().map(r => [r, r]))}${scelta('contratto', 'Potenza del contratto', [['3 kW', 'fino a 3 kW'], ['4,5 kW', 'da 3 a 4,5 kW'], ['6 kW', 'da 4,5 a 6 kW']])}
${campo('sposta', 'Consumi spostati a mezzogiorno', 'kWh/giorno', 'min="0" max="15" step="0.5"', 'Lavatrice, lavastoviglie, boiler: dalle 18-24 alle 11-15.')}
<label for="fcons"><span>Consumi reali (CSV: data e ora; kWh)</span><input id="fcons" type="file" accept=".csv,.txt,text/csv"><small id="cons-n">Almeno 11 mesi, orari o a quarti d’ora. Va bene anche la curva di carico del distributore, con un giorno per riga.</small></label>
</div></details>
<details><summary>Detrazione e scambio sul posto</summary><div class="griglia">
${campo('contributo', 'Contributo regionale o comunale', '€', 'min="0" step="100"', 'Lo tolgo dalla spesa e dalla parte detraibile. Verifica che il bando sia cumulabile.')}${scelta('fisco', 'Detrazione in 10 anni', Object.entries(FISCO).map(([k, v]) => [k, v[0]]))}
${campo('irpef', 'IRPEF che puoi ancora scalare', '€/anno', 'min="0" step="100"', 'Se paghi meno imposta della rata, la differenza si perde.')}${campo('irpefV', 'Aliquota sul ricavo dell’energia ceduta', '%', 'min="0" max="43" step="1"')}
<div id="b-ssp" class="griglia" style="padding:0"><label class="spunta" for="ssp"><input id="ssp" type="checkbox"><span>Ho ancora lo scambio sul posto</span></label><div id="ssp-c" class="griglia" style="padding:0">${campo('sspVal', 'Valore di 1 kWh immesso con lo scambio', '€/kWh', 'min="0" step="0.01"', 'Dai conguagli GSE: contributo diviso kWh immessi. 0,15 è solo un esempio.')}${campo('sspAnno', 'Anno di uscita', '', 'min="2025" max="2045" step="1"', '15 anni dopo il primo accesso (ARERA 457/2024).')}</div></div>
</div></details>
<details><summary>Prestito</summary><div class="griglia">${campo('prestito', 'Importo finanziato', '€', 'min="0" step="500"', '0 se paghi subito. Al massimo conto tutta la spesa.')}${campo('tan', 'TAN', '%', 'min="0" max="30" step="0.1"', '7% è solo un esempio: usa quello della tua offerta.')}${campo('durataP', 'Durata', 'anni', 'min="1" max="20" step="1"')}${campo('speseP', 'Spese iniziali', '€', 'min="0" step="10"', 'Istruttoria, imposta, perizia.')}</div></details>
</div><div id="f-calore" class="dati" hidden>${TV.modulo({ campo, scelta })}</div>
<details><summary>Salva o riprendi il progetto</summary><div class="griglia"><p class="nota">Copia il testo e conservalo: incollandolo qui riapri lo stesso progetto. I file caricati vanno ricaricati.</p><textarea id="testo" aria-label="Dati del progetto"></textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="bott" id="copia">Copia il progetto</button><button type="button" class="bott" id="apri">Apri dal testo</button><button type="button" class="bott" id="azzera">Torna all’esempio</button></div><p class="nota" id="salva-n" role="status"></p></div></details>
</form>
<div class="esiti"><section id="s-luogo"><h2 id="t-luogo"></h2><p id="p-luogo"></p><div id="luogo-t" class="griglia due2 q4"></div><p class="nota" id="pvgis-l"></p></section>
<div id="e-calore" class="esiti" hidden>${TV.esiti}</div><div id="e-sole" class="esiti">
<section><h2 id="t-cum"></h2><p id="p-cum"></p><div class="graf" id="g-cum"></div><div class="leg" id="l-cum"></div></section>
${DV.html(MAPPA)}
<section id="s-tetto"><h2 id="t-tetto"></h2><p id="p-tetto"></p>
<div id="tetto-d" class="griglia"></div><div><button type="button" class="bott" id="tettousa"></button> <button type="button" class="bott" id="tettotutti">Rimetti tutti</button></div><p class="nota" id="tetto-n"></p><div id="b-quanti"><h3 id="t-quanti"></h3><div class="tab" style="margin-top:8px"><table class="stack" id="quanti-t"></table></div><p class="nota" id="quanti-n"></p></div>
<details><summary class="bott" style="display:inline-block">Come misuro il tetto</summary><ol style="margin:12px 0 0;padding-left:20px;display:grid;gap:8px"><li>La via più rapida è “Trova casa sulla mappa catastale”, nel disegno del tetto. Per una misura più precisa apri una mappa satellitare e usa lo strumento che misura le distanze: in Google Maps è “Misura distanza”, con il tasto destro.</li><li>Misura la gronda da un angolo all’altro, poi la distanza dalla gronda al colmo. Scegli “Dall’alto, su una mappa”: la converto io nella lunghezza vera, con l’inclinazione che hai scritto.</li><li>Per l’inclinazione guarda il progetto di casa. Una pendenza del 30% vale 17 gradi, del 35% 19, del 45% 24.</li><li>Controlla una misura dal vero, per esempio il muro sotto la gronda, e ricorda che la gronda sporge. Non salire sul tetto senza protezioni.</li></ol></details></section>
<section id="s-storia"><h2 id="t-storia"></h2><p id="p-storia"></p><details><summary class="bott" style="display:inline-block">Mostra anno per anno</summary><div class="tab" style="margin-top:12px"><table class="stack" id="storia-t"></table></div></details><p class="nota" id="storia-n"></p></section>
<section id="s-prest"><h2 id="t-prest"></h2><p id="p-prest"></p><div id="prest-t" class="griglia due2 q4"></div><p class="nota">Il rientro con il prestito conta anche gli interessi e le spese iniziali.</p></section>
<section id="s-diag" hidden><h2 id="t-diag"></h2><p class="nota">Inserisci la produzione letta sull’inverter o sul contatore, in kWh. I mesi vuoti restano fuori dal confronto.</p><div class="mesi">${MESI.map((m, i) => `<label for="mis${i}"><span>${m}</span><span class="in"><input id="mis${i}" type="number" inputmode="decimal" min="0" step="1"></span></label>`).join('')}</div>
<div class="griglia" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));padding:0">${campo('stringhe', 'Numero di stringhe', '', 'min="1" max="50" step="1"')}${campo('recupero', 'Quota della perdita recuperabile', '%', 'min="0" max="100" step="5"')}${campo('costoRec', 'Costo dell’intervento', '€', 'min="0" step="50"')}</div>
<div class="graf" id="g-diag"></div><div class="leg"><span style="--c:var(--grigio)">Atteso</span><span style="--c:var(--s2)">Misurato</span></div><div id="segnali" class="griglia"></div><h3>Quale intervento rende di più</h3><p class="nota">Senza la manutenzione, che è uguale per tutti.</p><div class="tab"><table class="stack" id="t-int"></table></div></section>
<section id="s-comp"><h2 id="t-comp"></h2><p id="p-comp"></p><div id="dimens" class="griglia due2"></div><div class="tab"><table id="comp-t"></table></div><p class="nota">Prezzi unitari IVA esclusa, da negozi in linea a dicembre 2026: correggili con quelli del tuo fornitore e il rientro si aggiorna. Il dimensionamento è preliminare: carichi di neve e vento, cortocircuito, terra e coordinamento delle protezioni li verifica il progettista.</p><div><button type="button" class="bott" id="copiacomp">Copia il computo</button> <button type="button" class="bott" id="pzreset">Ripristina i prezzi</button> <span class="nota" id="comp-n" role="status"></span></div></section>
<section id="s-man"><h2 id="t-man"></h2><p id="p-man"></p><div class="tab"><table class="stack" id="man-t"></table></div></section>
<section id="s-ori"><h2 id="t-ori"></h2><p id="p-ori"></p><div class="tab"><table class="stack" id="ori-t"></table></div></section>
<section id="s-mod"><h2 id="t-mod"></h2><p id="p-mod"></p><div class="tab"><table class="stack" id="mod-t"></table></div><p class="nota" id="mod-n"></p></section>
<section id="s-ott"><h2 id="t-ott"></h2><p id="p-ott"></p><div class="tab"><table class="stack" id="ott-t"></table></div><p class="nota" id="ott-n"></p></section>
<section><h2 id="t-tec">Quale batteria conviene</h2><p id="p-tec"></p><div class="tab"><table class="stack" id="tec-t"></table></div><p class="nota">Il rientro della sola batteria confronta la sua spesa con il risparmio che aggiunge, detrazione compresa, dentro la sua vita utile. “Non rientra” vuol dire che si consuma prima di ripagarsi.</p></section>
<section id="s-blu"><h2 id="t-blu"></h2><p id="p-blu"></p><div class="tab"><table class="stack" id="blu-t"></table></div><p class="nota" id="blu-n"></p></section>
<section id="s-taglia"><h2 id="t-taglia"></h2><p class="nota">Risparmio annuo aggiunto dalla batteria scelta, per taglia, e rientro della sola batteria.</p><div class="griglia" id="taglie"></div></section>
<section id="s-prezzo"><h2 id="t-prezzo"></h2><p id="p-prezzo"></p><div class="graf" id="g-prezzo"></div><div class="leg" id="l-prezzo"></div><div class="tab"><table class="stack" id="prezzi-t"></table></div><p id="n-prezzo"></p><details><summary class="bott" style="display:inline-block">Mostra i prezzi dal 1995</summary><div class="tab" style="margin-top:12px"><table id="storico-t"></table></div></details><p class="nota">Prezzo tutto compreso per una famiglia da 2.700 kWh e 3 kW. Le proiezioni sono in euro correnti: anche manutenzione e ricambi crescono del 2% l’anno. L’energia ceduta alla rete resta al prezzo di oggi. È una stima fatta sul passato, non una previsione.</p></section>
<section id="s-sens"><h2 id="t-sens"></h2><p class="nota">Cambio un dato alla volta e rifaccio il conto. La barra va dal rientro migliore al peggiore.</p><div class="griglia" id="sens"></div></section>
<section><h2 id="t-mesi"></h2><div class="graf" id="g-mesi"></div><div class="leg"><span style="--c:var(--s2)">Dal sole, subito</span><span style="--c:var(--s3)">Dalla batteria</span><span style="--c:var(--s1)">Dalla rete</span></div></section>
<section id="s-anni"><h2 id="t-anni"></h2><p id="p-anni"></p><div class="graf" id="g-anni"></div><div class="leg" id="l-anni"></div><p id="n-tassa"></p><details><summary class="bott" style="display:inline-block">Mostra la tabella</summary><div class="tab" style="margin-top:12px"><table id="anni-t"></table></div></details></section>
<section id="s-aut"><h2 id="t-aut"></h2><p id="p-aut"></p><div class="griglia" id="aut"></div><p class="nota" id="n-aut"></p></section>
</div></div></main>
<footer class="fondo lato"><h2>Come nasce ogni numero</h2><div class="due">
<div><h3>Formule</h3><ul>
<li><b>Rientro</b>: momento in cui risparmi e detrazioni, meno manutenzione e sostituzioni, hanno restituito l’investimento. Se una sostituzione riporta il saldo sotto zero, lo scrivo sotto il titolo del grafico.</li>
<li><b>Risparmio</b>: <code>prelievo evitato × prezzo pagato + energia ceduta × prezzo di vendita netto</code>.</li>
<li><b>Prezzo dei prossimi anni</b>: retta sui logaritmi dei prezzi 1995-2026, cioè crescita costante; la distanza di oggi dalla retta si riduce ogni anno di circa tre quarti, come in passato. Basso e alto vengono da 2.000 futuri che ripetono gli sbalzi veri. Provato all’indietro dal 2008, 2010, 2012, 2015 e 2018, il metodo è rimasto sotto i prezzi veri dell’11-18%; tenere fermo il prezzo, del 23-33%.</li>
<li><b>Confronto con e senza impianto</b>: somma della parte variabile delle bollette, più acquisto, manutenzione, ricambi ed eventuale tassa, meno detrazione ed energia ceduta. La differenza tra le due linee è lo stesso saldo del rientro.</li>
<li><b>Tassa futura</b>: <code>energia autoconsumata × tassa</code>, dall’anno che scegli. I valori proposti sono accisa e oneri che paghi oggi sull’energia della rete, IVA compresa.</li>
<li><b>Superficie per l’autosufficienza</b>: aumento i pannelli finché, ora per ora, sole e batteria coprono il 99% dei consumi.</li>
<li><b>Rientro prudente</b>: lo stesso conto con il 10% di risparmio in meno. Il calcolo a ore è ottimista: rispetto a misure ogni 10 secondi sovrastima di circa il 9%.</li>
<li><b>Resa reale dell’accumulo</b>: <code>(energia restituita − consumo a vuoto) ÷ energia assorbita</code>, sull’anno intero. È sempre più bassa della resa in scheda tecnica.</li>
<li><b>Batteria ora per ora</b>: prima la casa, poi la batteria, poi la rete; nessuna carica dalla rete. La capacità cala fino al valore di fine vita, poi la batteria si ricompra allo stesso prezzo.</li>
<li><b>Fotovoltaico</b>: sole orario, temperatura dei moduli, perdite di sistema 14%, calo 0,5% l’anno.</li></ul></div>
<div><h3>Da dove vengono i dati</h3><ul>
<li>Prezzi dell’elettricità: 2004-2026 ${L('https://www.arera.it/dati-e-statistiche/dettaglio/andamento-del-prezzo-dellenergia-elettrica-per-il-consumatore-domestico-tipo-in-maggior-tutela', 'ARERA, famiglia tipo in maggior tutela')}, con il ${L('https://www.arera.it/fileadmin/allegati/com_stampa/26/Comunicato_stampa_ARERA_aggiornamento_Maggior_Tutela_IV_TRIM_2026.pdf', 'comunicato del 4° trimestre 2026')} riportato da 2.000 a 2.700 kWh. 1995-2003: ricostruiti con l’indice Istat pubblicato nelle ${L('https://www.arera.it/allegati/relaz_ann/01/capitolo2.pdf', 'relazioni annuali dell’Autorità')}; manca il 1996. Prima del 1995 non ho trovato una serie ufficiale confrontabile.</li>
<li>Ipotesi “solo inflazione”: prezzo del 2025 fermo in termini reali, come il gas nel ${L('https://download.terna.it/terna/Documento_Descrizione_Scenari_2026_8df2616cc49b332.pdf', 'documento scenari Terna-Snam 2026')} (36,2 €/MWh nel 2025, 37,3 nel 2040). Terna stessa avverte che sono ipotesi di calcolo, non previsioni.</li>
<li>Inflazione al 2% l’anno: ${L('https://www.istat.it/wp-content/uploads/2026/10/storie-dati-inflazione.pdf', 'Istat')}, prezzi +63% tra 2000 e 2025.</li>
<li>Accisa: esente l’energia da rinnovabili per uso proprio fino a 20 kW (${L('https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1995-10-26;504~art52', 'D.Lgs. 504/1995, art. 52')}).</li>
<li>Sole: ${L('https://github.com/pvlib/pvlib-python/blob/v0.16.2/tests/data/tmy_45.000_8.000_2005_2023.csv', 'anno tipo PVGIS 2005-2023')}, © Unione europea.</li>
<li>Consumi orari: ${L('https://www.arera.it/dati-e-statistiche/dettaglio/analisi-dei-consumi-dei-clienti-domestici', 'ARERA, prelievi domestici 2025')} per regione, clienti residenti. Sono medie: le rendo irregolari come quelli di una casa sola.</li>
<li>Litio: 2-3 punti di capacità persi l’anno ${L('https://ideas.repec.org/a/nat/natene/v9y2024i11d10.1038_s41560-024-01620-9.html', 'misurati su 21 case (RWTH Aachen)')}; consumo a vuoto da ${L('https://solar.htw-berlin.de/studien/stromspeicher-inspektion-2026/', 'HTW Berlin 2026')}. Costi: tra 400 e 1.500 €/kWh secondo le guide di mercato 2026, che non concordano.</li>
<li>Al sale: resa 80-85% dal ${L('https://www.sandia.gov/app/uploads/sites/163/2022/02/ESHB_Ch4_Sodium_Spoerke-1.pdf', 'manuale DOE')}; vita da una ${L('https://www.epple-energie.de/images/download/Solar/innovenergy_Datenblatt-salidomo.pdf', 'scheda del produttore')}; riscaldamento da uno ${L('https://www.researchgate.net/publication/320050279_Application_of_a_Simplified_Thermal-Electric_Model_of_a_Sodium-Nickel_Chloride_Battery_Energy_Storage_System_to_a_Real_Case_Residential_Prosumer', 'studio su una casa')}. Il costo di 1.200 €/kWh viene da fonti vecchie: chiedi un preventivo. Resa e riscaldamento potrebbero sovrapporsi in parte, quindi il risultato può essere un po’ severo.</li>
<li>Materiali: prezzi di negozi in linea, tra cui ${L('https://www.puntoenergiashop.it/it/peimar/pannello-solare-fotovoltaico-bifacciale-450w-monocristallino-peimar-cornice-nera.html', 'modulo da 450 W')}, ${L('https://www.sovatem.it/interruttori-e-commutatori/sezionatore-lovato-corrente-continua-dc-gd032at3-32a-1000vdc-fotovoltaico', 'sezionatore DC')}, ${L('https://www.stockelettrico.it/products/15519-Cavo-Elettrico-FG16OR16-3G6-Cavo-CPR-FG16OR16-3G6mm2-con-giallo-verde-AL-METRO/', 'cavo FG16OR16')}, ${L('https://www.puntoenergiashop.it/it/componenti-fissaggio/staffa-di-fissaggio-regolabile-fotovoltaico-per-coppi-tegole.html', 'staffa per tegole')}. MC4, tubo, quadri, trifase, ponteggio e allaccio batteria sono stime mie.</li>
<li>Ore uomo: stima tarata su 4 ore per kW (${L('https://www.osti.gov/servlets/purl/1225621', 'Berkeley Lab')}) e circa 6-7 ore su tetti esistenti (${L('https://www.osti.gov/biblio/1964054', 'NREL')}), dati americani. Costo di 28 €/h: tra i 22,76 e i 30,13 € delle ${L('https://www.ipsoa.it/documents/quotidiano/2026/10/28/metalmeccanici-aggiornato-costo-medio-orario-lavoro-giugno-2026', 'tabelle ministeriali 2026')}.</li>
<li>Portate dei cavi: ${L('https://www.hes.com.tr/assets/doc/urunler-pdf/en/331.pdf', 'EN 50618')} per il lato DC, guida ABB del corso per il lato AC. La guida è del 2008: il progettista confronti con la CEI 64-8 del 2024.</li>
<li>Manutenzione: visita 100-300 € e lavaggio 5-10 € a modulo (${L('https://enera.it/blog/manutenzione-fotovoltaico-cosa-fare-frequenza-costi', 'guida 2026')}), polizza 100-200 € l’anno (${L('https://reonic.com/it-it/blog/assicurazione-impianto-fotovoltaico-guida-installatori/', 'guida 2026')}). Sono siti commerciali: chiedi un preventivo. Piccoli guasti e quota accantonata per i danni sono stime mie.</li>
<li>Inverter: dopo 15 anni il 34% ha avuto un primo guasto (${L('https://www.pv-magazine.com/2023/02/08/survey-shows-34-3-failure-rate-for-residential-inverters-over-15-years/', 'Politecnico di Berna, 2.121 apparecchi')}). Metto un cambio a 13 anni: è prudente.</li>
<li>Comuni: gradi giorno e zone dal DPR 412/1993; sole e temperature 1996-2025 da ${L('https://github.com/addisfederico-web/clima-portale', 'dati Copernicus ERA5 modificati')}; coordinate da ${L('https://github.com/RP92/comuni-italiani', 'ISTAT e Garda Informatica, CC BY 4.0')}.</li>
<li>Resa per comune: 527 punti ${L('https://github.com/Kaleb-kass/LCA-Study/blob/HEAD/data/processed/pvgis_it_yield.csv', 'PVGIS 5.3 SARAH3')}, © Unione europea, raccolti da Kaleb Kassa (licenza MIT). Togliendo un punto alla volta l’errore mediano è 2,4%; per otto città già pubblicate lo scarto medio è 2,3%, a Napoli circa 7%.</li>
<li>Temperature di progetto: ${L('https://www.gazzettaufficiale.it/eli/id/1978/02/06/077U1052/sg', 'DPR 1052/1977')}. Neve: NTC 2018, par. 3.4.2.</li>
<li>Moduli: misure, potenza, tensioni e correnti dalle schede tecniche, condizioni STC: ${MS.SCHEDE.map(m => `${L(m.scheda, m.marca)} (${m.versione})`).join(', ')}; prove di durata ${L('https://www.ooitech.com/pvel-mid-year-scorecard-reliability-update.html', 'Kiwa PVEL 2026')}; prezzi ${L('https://www.greeneconomy.it/it/moduli-fotovoltaici/1971-longi-hi-mo-x10-scientist-lr7-54hvd-475m.html', 'Green Economy')}.</li>
${TV.fonti(L)}
<li>Ottimizzatori: recupero del 36% ${L('https://www.mdpi.com/1996-1073/16/2/970', 'misurato su 542 Tigo')}; con ombre leggere la stringa semplice rende uguale o di più (${L('https://www.pv-magazine.com/2024/12/06/string-inverters-best-for-partially-shaded-pv-systems-says-iea-pvps/', 'IEA PVPS 2024')}, ${L('https://www.solarquotes.com.au/blog/panel-optimisers-danish-study/', 'prova danese')}, ${L('https://digitalcollection.zhaw.ch/handle/11475/27169', 'ZHAW')}). Prezzi: ${L('https://www.mrwatt.eu/it/negozio/ottimizzatori-di-potenza-fotovoltaico/ottimizzatore-solaredge-s500b-500w-voc-125v.html', 'SolarEdge S500B')}, ${L('https://www.gssolar.eu/it/prodotti/ottimizzatore-tigo-ts4-o', 'Tigo TS4-A-O')}, ${L('https://www.greeneconomy.it/it/inverter/1092-solaredge-home-hub-se3680h-rwbmnbf54.html', 'inverter SolarEdge')}. Le ore di montaggio sono una stima mia.</li>
<li>Bluetti: prezzi del negozio ufficiale (${L('https://it.bluettipower.eu/products/ep760-b500-backup-della-batteria-domestica', 'EP760')}, ${L('https://it.bluettipower.eu/products/bluetti-ep600-b500-backup-domestico', 'EP600')}) e di una ${L('https://en.techreviewer.de/bluetti-ep2000-flexibler-energiespeicher-fuer-unabhaengige-energieversorgung/', 'recensione')} per EP2000; resa e consumo dalla ${L('https://iqcom.cloud/user/pages/03.energy/02.bluetti/02.ep-series/03.ep600-b500/EP600%20Technical%20Specification%20V1.1.pdf', 'scheda EP600')}; CEI 0-21 dal ${L('https://bluetti.com/wp-content/uploads/2025/01/%E7%94%B5%E5%AD%90%E7%89%88-EP600-flyer-fr-V2.0-EU.pdf', 'volantino EP600')}. Ho letto per intero solo la scheda EP600; prezzi e volantino li conosco dai risultati di ricerca: chiedi un preventivo.</li>
<li>Prestito, orizzonte, orientamento migliore e quota già recuperata: codice adattato da ${L('https://github.com/AntoG00/PVLab', 'PV Lab')} e ${L('https://github.com/archeido-srl/solariq', 'SolarIQ')}, con licenza ${L('https://polyformproject.org/licenses/noncommercial/1.0.0', 'PolyForm Noncommercial 1.0.0')}. Required Notice: Copyright 2026 Antonio Guida. Required Notice: Copyright Archeido S.r.l. (https://archeido.com). Questa pagina è solo per uso non commerciale. I prezzi storici sono medie approssimate: per il 2023 ARERA indica una ${L('https://www.arera.it/fileadmin/allegati/docs/24/62-2024-I-eel_-_integrazione.pdf', 'media di 0,388 €/kWh')}, quote fisse comprese, contro lo 0,301 usato qui.</li>
<li>Misure dalla mappa: rettangolo più piccolo che contiene gli angoli che hai segnato sulla mappa catastale, più la sporgenza del tetto. Il catasto disegna i muri, non le gronde, e non è un rilievo: la precisione dipende dal foglio. Dove usi invece le sagome dalle foto aeree, sono riconosciute quasi tutte in automatico. Il loro lettore è stato provato su 276 edifici di un comune piemontese: rispetto ai dati di partenza lo scarto tipico è di 13-17 cm, il massimo circa mezzo metro. Non è un confronto con misure prese dal vero.</li>
<li>Spazio sul tetto: distanza dai bordi di 0,6 m sul tetto piano dai ${L('https://catalogue-test.k2-systems.com/media/29/b2/e3/S-Dome-6-Xpress-assembly-it.pdf', 'manuali K2')}, 1 m per gli edifici soggetti a controllo dalla ${L('https://www.vigilfuoco.it/sites/default/files/2025-09/COORD_NOTA_01_09_2025_n_14030_linee_guida_FV.pdf', 'nota dei Vigili del Fuoco')} (letti solo dai risultati di ricerca); sulla falda da 0,3 a 0,5 m è pratica di posa: non ho trovato una norma nazionale che fissi questa misura per le case, controlla il regolamento edilizio del comune. Tra un modulo e l’altro lascio 2 cm. Spazio tra le file: sole di mezzogiorno del 21 dicembre, come nel materiale del corso.</li>
<li>Ioni di sodio: resa, cicli e vita sono ipotesi mie, non dati misurati.</li></ul></div>
<div><h3>Norme e prezzi al 28 dicembre 2026</h3><ul>
<li>Minimo garantito 2026: 47,5 €/MWh (ARERA). I valori 2027 non erano ancora pubblicati.</li>
<li>Scambio sul posto: chiuso ai nuovi impianti, uscita dopo 15 anni (${L('https://www.arera.it/fileadmin/allegati/docs/24/457-2024-R-efr.pdf', 'ARERA 457/2024')}).</li>
<li>Detrazione 2027 al 50%: dipende dalla legge di bilancio, non ancora in Gazzetta. Tetto di spesa 96.000 €. Che copra anche la batteria risulta da fonti secondarie.</li>
<li>IVA: 10% sul fotovoltaico. Su una batteria aggiunta dopo risulta il 22%: controlla che il preventivo la includa.</li></ul></div>
<div><h3>Cosa non fa</h3><ul>
<li>Non sostituisce il progetto e la verifica di un tecnico abilitato.</li>
<li>Non carica la batteria dalla rete e non calcola tariffe dinamiche, comunità energetiche o Conto Energia. Se l’impianto è in Conto Energia, senti il GSE prima di modificarlo.</li>
<li>Non legge ancora Home Assistant: usa già le sue unità, e il collegamento passerà dal metodo <code>collega()</code>.</li></ul></div>
</div></footer>`;

class GuidaSolare extends HTMLElement {
  constructor() { super(); this.r = this.attachShadow({ mode: 'open' }); this.s = structuredClone(BASE); this.consumiReali = null; this.memo = {}; }
  $(id) { return this.r.getElementById(id); }
  connectedCallback() {
    if (this.pronto) return; this.pronto = true;
    this.r.innerHTML = `<style>${STILE}${DV.stile}</style>${HTML}`;
    this.meteo = M.caricaMeteo(DATI.tmy);
    try { this.fondi(JSON.parse(localStorage.getItem(CHIAVE) || 'null')); } catch { /* memoria non disponibile */ }
    this.scrivi();
    this.r.addEventListener('input', e => this.leggi(e.target)); this.r.addEventListener('change', e => { if (e.target.type === 'file') this.file(e.target); else this.leggi(e.target); });
    this.$('modulo').addEventListener('submit', e => e.preventDefault());
    this.r.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => { this.s.modo = b.dataset.modo; this.scrivi(); this.salva(); this.calcola(); }));
    this.$('copia').addEventListener('click', async () => { const t = this.$('testo'); t.value = JSON.stringify(this.s); try { await navigator.clipboard.writeText(t.value); this.avviso('Progetto copiato.'); } catch { t.select(); this.avviso('Copia il testo selezionato.'); } });
    this.$('apri').addEventListener('click', () => { try { this.fondi(JSON.parse(this.$('testo').value)); this.scrivi(); this.salva(); this.calcola(); this.avviso('Progetto aperto.'); } catch { this.avviso('Il testo non è un progetto valido.'); } });
    this.$('azzera').addEventListener('click', () => { this.s = structuredClone(BASE); this.$('indirizzo').value = ''; this.$('scelte').innerHTML = ''; this.consumiReali = null; this.$('cons-n').textContent = 'Almeno 11 mesi, orari o a quarti d’ora.'; this.scrivi(); this.salva(); this.calcola(); this.avviso('Dati di esempio ripristinati.'); });
    this.$('indirizzo').addEventListener('input', () => { clearTimeout(this.attI); this.attI = setTimeout(() => this.indirizzo(), 250); });
    this.$('indirizzo').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(this.attI); this.indirizzo(); } });
    this.$('scelte').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) this.scegliComune(+b.dataset.c); });
    this.$('mod-t').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const m = G.MODULI.find(x => x.id === b.dataset.m); this.scegliModulo(m.chiave); this.$('mod-n').textContent = `${m.nome} è ora nel computo, con misure, potenza, tensioni e correnti della sua scheda tecnica.`; });
    this.mappaEventi(); this.dz = new DV.Editor(this);
    this.$('tetto-d').addEventListener('click', e => this.togli(e.target.closest('[data-t]'))); this.$('tetto-d').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const b = e.target.closest('[data-t]'); if (b) { e.preventDefault(); this.togli(b); } } });
    this.$('tettotutti').addEventListener('click', () => { this.s.tTolti = ''; this.salva(); this.calcola(); });
    this.$('tettousa').addEventListener('click', () => { const t = this.ris.tetto; if (t && t.n) this.metti(this.ris.dividi ? this.ris.nOra : t.n); });
    this.$('quanti-t').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) this.metti(+b.dataset.q); });
    this.$('copiacomp').addEventListener('click', async () => { const t = this.testoComputo(); try { await navigator.clipboard.writeText(t); this.$('comp-n').textContent = 'Computo copiato: incollalo in un foglio di calcolo.'; } catch { this.$('testo').value = t; this.$('testo').closest('details').open = true; this.$('testo').select(); this.$('comp-n').textContent = 'Copia il testo selezionato in “Salva o riprendi”.'; } });
    this.$('pzreset').addEventListener('click', () => { this.s.pz = {}; this.salva(); this.calcola(); this.$('comp-n').textContent = 'Prezzi ripristinati.'; });
    this.oss = new ResizeObserver(() => { const w = this.clientWidth; if (w !== this.w) { this.w = w; if (this.ris) this.grafici(); } }); this.oss.observe(this);
    this.calcola();
  }
  disconnectedCallback() { this.oss?.disconnect(); this.pronto = false; }
  /* Punto di aggancio per Home Assistant: kWh orari su 8760 ore locali e/o 12 mesi di produzione misurata. */
  collega({ consumiOre, misuratiMesi } = {}) {
    if (consumiOre) { if (consumiOre.length !== M.ORE) throw new Error('Servono 8760 valori orari'); this.consumiReali = Float64Array.from(consumiOre); this.s.annuo = Math.round(M.somma(this.consumiReali)); }
    if (misuratiMesi) this.s.misurati = misuratiMesi.map(x => x == null ? '' : x);
    this.scrivi(); this.calcola();
  }
  /* ---- mappa catastale: si scarica solo dopo il tocco sul pulsante ---- */
  mappaEventi() {
    const $ = i => this.$(i), svg = $('mp-s'), dita = new Map(); let mosso = 0, tra = 0, ang = null, suAng = false; const dove = e => { const v = this.mp.v, b = svg.getBoundingClientRect(), k = v.w / b.width; return [v.x + (e.clientX - b.left - b.width / 2) * k, v.y + (e.clientY - b.top - b.height / 2) * k]; };
    $('mp-apri').addEventListener('click', () => { $('mp-inizio').hidden = true; $('mp-corpo').hidden = false; $('mp-ind').value = $('indirizzo').value; this.mappaApri(); $('mp-ind').focus(); });
    $('mp-trova').addEventListener('click', () => this.mappaCerca()); $('mp-ind').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); this.mappaCerca(); } });
    const zoom = k => { if (this.mp) { this.mp.v.w *= k; this.mappaVista(); } }; $('mp-piu').addEventListener('click', () => zoom(.6)); $('mp-meno').addEventListener('click', () => zoom(1.6));
    svg.addEventListener('wheel', e => { if (!this.mp) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : .87); }, { passive: false });
    svg.addEventListener('pointerdown', e => { if (!dita.size) mosso = 0; dita.set(e.pointerId, [e.clientX, e.clientY]); tra = 0; const a = e.target.closest('[data-v]'); suAng = !!a; ang = a && dita.size === 1 ? +a.dataset.v : null; if (a) svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', e => { const p = dita.get(e.pointerId); if (!p || !this.mp) return; const v = this.mp.v, k = v.w / svg.clientWidth, x = e.clientX - p[0], y = e.clientY - p[1]; dita.set(e.pointerId, [e.clientX, e.clientY]); mosso += Math.abs(x) + Math.abs(y);
      if (ang !== null && dita.size === 1) { const q = this.mp.trac[ang]; if (q) { q[0] += x * k; q[1] += y * k; this.mappaSagoma(); } } else if (dita.size === 1) { v.x -= x * k; v.y -= y * k; this.mappaVista(); } else { const [a, b] = [...dita.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (tra) zoom(tra / d); tra = d; } });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) svg.addEventListener(n, e => { dita.delete(e.pointerId); tra = 0; if (ang !== null) { ang = null; this.mappaTraccia(); } });
    svg.addEventListener('keydown', e => { const m = this.mp; if (!m) return; const p = m.v.w / 20, f = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] }[e.key]; if (f) { m.v.x += f[0]; m.v.y += f[1]; this.mappaVista(); } else if (e.key === '+') zoom(.8); else if (e.key === '-') zoom(1.25); else if (m.cat && e.key === 'Enter') { m.trac.push([m.v.x, m.v.y]); this.mappaTraccia(); } else if (m.cat && (e.key === 'Delete' || e.key === 'Backspace')) { m.trac.pop(); this.mappaTraccia(); } else return; e.preventDefault(); });
    $('mp-d').addEventListener('input', e => { if (e.target.id === 'mp-gr' && this.mp) { this.mp.gronda = e.target.value; this.mappaTraccia(true); } });
    svg.addEventListener('click', e => { if (this.mp && this.mp.cat) { if (mosso < 8 && !suAng) { this.giroM = (this.giroM || 0) + 1; this.mp.trac.push(dove(e)); this.mappaTraccia(); } return; } const b = e.target.closest('[data-e]'); if (b && mosso < 8) { this.giroM = (this.giroM || 0) + 1; this.$('mp-n').textContent = ''; this.mp.vicini = null; this.mappaScegli(b.dataset.e); } });
    $('mp-d').addEventListener('click', e => { const b = e.target.closest('[data-az]'); if (b) this.mappaAzione(b.dataset.az); });
  }
  mappaApri() {
    const c = this.luogo, u = c.nome + '|' + c.prov; if (this.mp && this.mp.u === u) return this.mp;
    const rete = async (url, h) => { const f = await fetch(url, { headers: h, referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!f.ok) throw new Error('mappa ' + f.status); return f; };
    this.mp = { u, v: { x: 0, y: 0, w: 420 }, z: MP.zona({ lat: c.lat, lon: c.lon, comune: c.nome, testo: async x => (await rete(x)).text(), leggi: async (x, a, b) => new Uint8Array(await (await rete(x, { Range: `bytes=${a}-${b}` })).arrayBuffer()) }), sel: null, girato: false, vicini: null, lat: c.lat, lon: c.lon, trac: [], gronda: '0.5', img: null };
    this.mappaFonte(MP.haCatasto(c.prov)); return this.mp;
  }
  /* cat: true mappa catastale, si segna la casa a mano; false sagome Overture, si tocca la casa. */
  mappaFonte(cat) {
    const m = this.mp; m.cat = cat; m.sel = null; m.k = ''; m.vicini = null; m.trac = []; this.$('mp-s').innerHTML = ''; this.$('mp-n').textContent = ''; this.$('mp-s').parentNode.classList.toggle('cat', cat); this.$('mp-cat').hidden = true; m.img = m.vuole = null; this.$('mp-cn').hidden = true;
    this.$('mp-f').innerHTML = `${cat ? `Mappa: ${L('https://geoportale.cartografia.agenziaentrate.gov.it/', 'Agenzia delle Entrate, cartografia catastale')}, licenza CC BY 4.0. ` : `Edifici: Microsoft e ${L('https://www.openstreetmap.org/copyright', 'contributori di OpenStreetMap')}, licenza ODbL. `}Vie e numeri civici: ${L('https://overturemaps.org/', 'Overture Maps')}, dati pubblici italiani, CC BY 4.0. ${MP.haCatasto(m.u.split('|')[1]) ? `<button type="button" class="bott mini" data-fonte="${cat ? 0 : 1}">${cat ? 'La casa non c’è: prova le sagome dalle foto aeree' : 'Torna alla mappa catastale'}</button>` : 'A Trento e Bolzano il catasto è separato e questa mappa non lo copre: vedi le sagome dalle foto aeree.'}`;
    const b = this.$('mp-f').querySelector('[data-fonte]'); if (b) b.addEventListener('click', () => { this.giroM = (this.giroM || 0) + 1; this.mappaFonte(b.dataset.fonte === '1'); this.$('mp-f').querySelector('[data-fonte]').focus(); });
    if (cat) this.mappaTraccia(); else this.$('mp-d').innerHTML = '<p>Scrivi via e numero, oppure trascina la mappa e tocca casa tua.</p>'; this.mappaVista();
  }
  /* L'immagine copre un po' piu' della vista: si richiede solo quando si esce dal bordo o cambia molto l'ingrandimento. */
  mappaCatasto() {
    const m = this.mp, svg = this.$('mp-s'), v = m.v, r = (svg.clientHeight || 340) / (svg.clientWidth || 340), i = m.vuole || m.img, w = v.w, h = v.w * r; if (i && !i.rotta && v.x - w / 2 >= i.x && v.x + w / 2 <= i.x + i.w && v.y - h / 2 >= i.y && v.y + h / 2 <= i.y + i.h && i.w / w < 3.2) return;
    const W = w * 1.6, H = h * 1.6, q = { x: v.x - W / 2, y: v.y - H / 2, w: W, h: H }; q.url = MP.catasto(m.lat, m.lon, q, Math.min(2048, Math.round((svg.clientWidth || 340) * 1.6 * Math.min(2, window.devicePixelRatio || 1)))); m.vuole = q;
    const n = this.$('mp-cn'); n.hidden = false; n.textContent = 'Scarico il catasto…'; const prova = new Image(); prova.referrerPolicy = 'no-referrer'; const fatto = ok => { if (this.mp !== m || m.vuole !== q) return; if (ok) { m.img = q; m.vuole = null; const e = this.$('mp-cat'); e.replaceWith(prova); prova.id = 'mp-cat'; prova.alt = ''; prova.draggable = false; n.hidden = true; this.mappaPosa(); } else { q.rotta = true; n.textContent = 'Il catasto non risponde: riprova tra poco'; } }; prova.onload = () => fatto(true); prova.onerror = () => fatto(false); prova.src = q.url;
  }
  mappaPosa() { const m = this.mp, i = m.img, e = this.$('mp-cat'); if (!i || !m.cat) return; const svg = this.$('mp-s'), v = m.v, k = (svg.clientWidth || 340) / v.w; Object.assign(e.style, { width: i.w * k + 'px', height: i.h * k + 'px', left: (i.x - v.x + v.w / 2) * k + 'px', top: (i.y - v.y) * k + (svg.clientHeight || 340) / 2 + 'px' }); }
  /* Sagoma segnata dalla persona. */
  mappaSagoma() {
    const m = this.mp, svg = this.$('mp-s'); if (!m || !m.cat) return; let g = svg.querySelector('#mp-p'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'mp-p'; svg.append(g); } const px = m.v.w / (svg.clientWidth || 340), F = x => x.toFixed(2), v = m.v;
    g.innerHTML = (m.trac.length > 1 ? `<polygon class="mia" stroke-width="${F(2.5 * px)}" points="${m.trac.map(p => p.map(F).join(',')).join(' ')}"/>` : '') + m.trac.map((p, i) => `<circle class="ang" data-v="${i}" cx="${F(p[0])}" cy="${F(p[1])}" r="${F(9 * px)}" stroke-width="${F(2.5 * px)}"/>`).join('') + `<path class="mira" stroke-width="${F(2 * px)}" d="M${F(v.x - 12 * px)} ${F(v.y)}H${F(v.x + 12 * px)}M${F(v.x)} ${F(v.y - 12 * px)}V${F(v.y + 12 * px)}"/>`;
  }
  mappaTraccia(campo) {
    const m = this.mp; if (!m || !m.cat) return; const g = Number(String(m.gronda).replace(',', '.')); m.sel = MP.sagoma(m.trac, Number.isFinite(g) ? Math.min(3, Math.max(0, g)) : 0); this.mappaSagoma(); if (m.sel) { this.mappaMisure(campo); return; }
    this.$('mp-d').innerHTML = `<p><b>Segna casa tua.</b> Tocca gli angoli dei muri uno dopo l’altro, girando attorno alla casa: ne bastano quattro. Poi li puoi trascinare.</p><p class="nota">${m.trac.length ? `Angoli messi: ${m.trac.length}. ` : 'Se la via non basta, cerca il numero della tua particella: è scritto nella visura e nell’atto di acquisto. '}Gli edifici sono le forme arancioni.</p>${m.trac.length ? `<div class="mp-b"><button type="button" class="bott mini" data-az="togli">Togli l’ultimo angolo</button></div>` : ''}`;
  }
  mappaErrore() { this.$('mp-n').innerHTML = `Non riesco a scaricare la mappa: manca la rete, oppure questa pagina non può usarla. Prova dalla ${L('https://amicoen-ops.github.io/guida-solare/guida-solare/guida-solare.html', 'guida online')}, o misura a mano come spiegato sotto.`; }
  mappaVista() {
    const m = this.mp, svg = this.$('mp-s'), v = m.v; v.w = Math.min(1300, Math.max(30, v.w)); const r = (svg.clientHeight || 340) / (svg.clientWidth || 340);
    if (m.cat) { this.mappaPosa(); this.mappaSagoma(); }
    svg.setAttribute('viewBox', [v.x - v.w / 2, v.y - v.w * r / 2, v.w, v.w * r].map(x => x.toFixed(2)).join(' ')); svg.firstElementChild?.classList.toggle('lontano', v.w > 330);
    clearTimeout(this.attM); this.attM = setTimeout(async () => { if (this.mp !== m) return; if (m.cat) { this.mappaCatasto(); try { await m.z.copri(['addresses', 'transportation'], v.x - v.w / 2, v.y - v.w * r / 2, v.x + v.w / 2, v.y + v.w * r / 2); if (this.mp === m && m.cat) this.mappaDisegna(); } catch { /* senza numeri civici la mappa resta usabile */ } return; } const n = this.$('mp-n'), q = [v.x - v.w / 2, v.y - v.w * r / 2, v.x + v.w / 2, v.y + v.w * r / 2]; if (!m.z.edifici.size && !/^Cerco/.test(n.textContent)) n.textContent = 'Scarico la zona…';
      try { await m.z.copri(['buildings', 'addresses', 'transportation'], ...q); if (this.mp === m) { this.mappaDisegna(); if (n.textContent === 'Scarico la zona…') n.textContent = m.z.edifici.size ? '' : 'Qui la mappa non ha edifici: spostati verso casa tua.'; } } catch { if (this.mp === m) this.mappaErrore(); } }, 200);
  }
  mappaDisegna() {
    const m = this.mp, z = m.z, svg = this.$('mp-s'), t = x => esc(String(x)), k = [z.edifici.size, z.vie.size, z.numeri.length].join(); 
    if (m.k !== k) { m.k = k; const nomi = new Map(); for (const s of z.vie.values()) for (const l of s.linee) if (s.nome && l.length > (nomi.get(s.nome) || []).length) nomi.set(s.nome, l); const p = q => q.map(x => x[0].toFixed(1) + ',' + x[1].toFixed(1)).join(' ');
      svg.innerHTML = '<g>' + (m.cat ? [] : [...z.vie.values()]).map(s => s.linee.map(l => `<polyline class="str" points="${p(l)}"/>`).join('')).join('') + (m.cat ? [] : [...z.edifici.values()]).filter(e => e.area > 0).map(e => e.pezzi.map(g => `<polygon class="ed" data-e="${t(e.id)}" points="${p(g)}"/>`).join('')).join('') + z.numeri.map(a => `<text x="${a.p[0].toFixed(1)}" y="${a.p[1].toFixed(1)}">${t(a.n)}</text>`).join('') + [...nomi].map(([n, l]) => { const q = l[l.length >> 1]; return `<text class="via" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${t(n)}</text>`; }).join('') + '<circle id="mp-c" r="3" cx="-1e5" cy="0" fill="none" stroke="var(--s2)" stroke-width=".8" pointer-events="none"/></g>'; }
    svg.firstElementChild.classList.toggle('lontano', m.v.w > 330); svg.querySelectorAll('.ed').forEach(e => e.classList.toggle('qui', !!m.sel && e.dataset.e === m.sel.id)); if (m.punto) { const c = svg.querySelector('#mp-c'); c.setAttribute('cx', m.punto[0]); c.setAttribute('cy', m.punto[1]); } this.mappaSagoma();
  }
  async mappaCerca() {
    const m = this.mappaApri(), n = this.$('mp-n'), t = this.$('mp-ind').value, giro = this.giroM = (this.giroM || 0) + 1, vale = () => this.mp === m && this.giroM === giro; n.textContent = 'Cerco tra i numeri civici della zona…';
    try {
      const r = await m.z.cerca(t, { centro: [m.v.x, m.v.y] }); if (!vale()) return;
      if (!r.indirizzo) { n.textContent = r.esito === 'vuoto' ? 'Scrivi il nome della via.' : r.esito === 'lontano' ? 'Non l’ho trovata qui vicino. Sposta la mappa verso casa tua e riprova.' : `Non trovo questa via a ${m.u.split('|')[0]}. Controlla il nome, oppure trascina la mappa e tocca casa tua.`; return; }
      const a = r.indirizzo, nome = a.via.toLowerCase().replace(/(^|[\s'’.])(\p{L})/gu, x => x.toUpperCase()); m.punto = a.p; m.v = { x: a.p[0], y: a.p[1], w: m.cat ? 90 : 130 }; this.mappaVista(); const detto = r.esito === 'numero' ? `${nome} ${a.n}. ` : r.esito === 'via' ? `${nome}: manca il numero, ti mostro il ${a.n}. ` : `Il numero cercato non c’è: ti mostro ${nome} ${a.n}. `;
      if (m.cat) { m.trac = []; m.sel = null; m.k = ''; this.mappaDisegna(); this.mappaTraccia(); n.textContent = detto + 'I numeri sono segnati sulla strada, con un cerchio: ora tocca gli angoli di casa tua.'; return; } await m.z.copri(['buildings'], a.p[0] - 60, a.p[1] - 60, a.p[0] + 60, a.p[1] + 60); if (!vale()) return; m.vicini = m.z.vicini(a.p).map(e => e.id); this.mappaDisegna();
      n.textContent = detto + (m.vicini.length ? 'I numeri sono segnati sulla strada: controlla che la casa in blu sia la tua.' : 'Vicino non ci sono edifici disegnati.');
      if (m.vicini.length) await this.mappaScegli(m.vicini[0]);
    } catch { if (vale()) this.mappaErrore(); }
  }
  async mappaScegli(id) {
    const m = this.mp, e = m.z.edifici.get(id); if (!e) return; m.girato = false; try { await m.z.completa(e); } catch { this.mappaErrore(); return; } m.sel = e.rett ? e : null; m.k = e.tagliato ? '' : m.k; this.mappaDisegna(); this.mappaMisure();
  }
  mappaMisure(campo) {
    const m = this.mp, e = m.sel, d = this.$('mp-d'); if (!e) { d.innerHTML = '<p>Questa sagoma non si può misurare.</p>'; return; }
    const piano = this.s.tetto === 'piano', f = MP.falda(e.rett, m.girato), pun = g => ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'][Math.round(g / 45) % 8], b = (a, t) => `<button type="button" class="bott mini" data-az="${a}">${t}</button>`;
    const muri = e.catasto ? `<dt>Muri, dal catasto</dt><dd>${n1.format(e.muro.lungo)} × ${n1.format(e.muro.corto)} m</dd>` : '', sporge = e.catasto ? `<label for="mp-gr"><span>Quanto sporge il tetto dai muri, m</span><input id="mp-gr" type="number" inputmode="decimal" min="0" max="3" step="0.1" value="${esc(String(m.gronda))}"></label>` : '';
    const testo = `<dl>${muri}${piano ? `<dt>Lato lungo${e.catasto ? ' del tetto' : ''}</dt><dd>${n1.format(e.rett.lungo)} m</dd><dt>Lato corto</dt><dd>${n1.format(e.rett.corto)} m</dd>` : `<dt>Larghezza, lungo la gronda</dt><dd>${n1.format(f.largo)} m</dd><dt>Profondità di una falda, dall’alto</dt><dd>${n1.format(f.prof)} m</dd><dt>Falda più a sud</dt><dd>${f.az}°, ${pun(f.az)}</dd>`}<dt>Superficie ${e.catasto ? 'dentro i muri' : 'in pianta'}</dt><dd>${n0.format(e.area)} m²</dd></dl>`
      + (e.pieno < .85 ? '<p class="nota"><b>Sagoma irregolare:</b> può essere una casa a L o più case unite. Le misure sono del rettangolo che la contiene, quindi troppo grandi: correggile con la tua parte.</p>' : '') + `<div class="mp-b">${piano ? b('disegna', 'Disegna questo tetto') + b('piano', 'Usa queste misure') : b('disegna', 'Disegna questo tetto') + b('una', 'Usa questa falda') + b('due', 'Usa le due falde') + b('gira', 'Colmo sull’altro lato')}${m.vicini && m.vicini.length > 1 ? b('altra', 'È la casa accanto') : ''}${e.catasto ? b('togli', 'Togli l’ultimo angolo') + b('rifai', 'Ricomincia') : ''}</div>`
      + `<p class="nota">${piano ? '' : `Suppongo due falde uguali, con il colmo ${m.girato ? 'lungo il lato corto' : 'lungo il lato lungo'}. L’inclinazione la mappa non la sa: controllala in “Impianto fotovoltaico”. `}${e.catasto ? 'La sporgenza è una stima: misurala. ' : ''}Possibile errore di circa un metro: verifica un lato dal vero.</p>`;
    if (campo && this.$('mp-mis')) { this.$('mp-mis').innerHTML = testo; return; } d.innerHTML = sporge + `<div id="mp-mis" style="display:grid;gap:10px">${testo}</div>`;
  }
  mappaAzione(a) {
    const m = this.mp, s = this.s, e = m.sel; if (a === 'altra') { const i = m.vicini.indexOf(e.id); this.mappaScegli(m.vicini[(i + 1) % m.vicini.length]).then(() => this.$('mp-d').querySelector('[data-az=altra]')?.focus()); return; }
    if (a === 'togli' || a === 'rifai') { if (a === 'togli') m.trac.pop(); else m.trac = []; m.girato = false; this.mappaTraccia(); const t = this.$('mp-d').querySelector(`[data-az=${a}]`); (t || this.$('mp-s')).focus({ preventScroll: true }); return; }
    if (a === 'disegna') { this.dz.daMappa(e, m.z, m.girato, m.img); return; }
    if (a === 'gira') { m.girato = !m.girato; this.mappaMisure(); this.$('mp-d').querySelector('[data-az=gira]').focus(); return; }
    s.disUsa = false; const f = MP.falda(e.rett, m.girato), t = x => Math.round(x * 10) / 10; s.tTolti = ''; s.tColmo = '';
    if (a === 'piano') { s.tLargo = t(e.rett.lungo); s.tProf = t(e.rett.corto); s.falde = 'una'; } else { s.tMis = 'mappa'; s.tLargo = f.largo; s.tProf = f.prof; s.az = f.az; if (a === 'due') { if (s.falde === 'una') s.falde = 'due'; s.tLargo2 = f.largo; s.tProf2 = f.prof; s.tColmo2 = ''; s.az2 = f.az2; s.incl2 = s.incl; s.quota2 = 50; } else s.falde = 'una'; }
    this.scrivi(); this.salva(); this.calcola(); this.$('mp-n').textContent = e.pieno < .85 ? 'Misure messe nel progetto, ma sono troppo grandi: correggi larghezza e profondità in “Spazio sul tetto” con la tua parte di casa.' : 'Misure messe nel progetto. Qui sotto vedi quanti moduli entrano.';
  }
  /* L'indirizzo non viene salvato ne' inviato: serve solo a riconoscere il comune e, sulla mappa, a trovare la via tra quelle gia' scaricate. */
  indirizzo() {
    const t = this.$('indirizzo').value, r = t.trim().length > 2 ? G.cerca(A, t) : null, box = this.$('scelte'), nota = this.$('ind-n');
    if (!t.trim()) { box.innerHTML = ''; return this.scrivi(); }
    if (!r || !r.scelte || !r.scelte.length) { box.innerHTML = ''; nota.textContent = 'Non riconosco il comune: scrivi il nome per intero, con la sigla della provincia.'; return; }
    box.innerHTML = r.scelte.length > 1 ? r.scelte.map(i => `<button type="button" class="bott mini" data-c="${i}">${A.nomi[i]} (${A.prov[i]})</button>`).join('') : '';
    if (r.incerto) nota.textContent = 'Più comuni possibili: scegli il tuo.'; else this.scegliComune(r.scelte[0], true);
  }
  scegliComune(i, tieni) {
    const c = A.leggi(i); this.s.comune = c.nome + '|' + c.prov; const g = REG(c.regione); if (g) this.s.regione = g; if (!tieni) this.$('scelte').innerHTML = '';
    this.scrivi(); this.salva(); this.calcola();
  }
  /* Un tocco su un modulo lo toglie o lo rimette: camini, lucernari, antenne. */
  togli(b) {
    if (!b) return; const c = b.dataset.t, x = new Set(this.s.tTolti.split(',').filter(Boolean)); if (!x.delete(c)) x.add(c);
    this.s.tTolti = [...x].join(','); this.salva(); this.calcola(); this.r.querySelector(`[data-t="${c}"]`)?.focus();
  }
  metti(n) {
    const t = this.ris.tetto, s = this.s; s.kwp = Math.round(n * this.opz('wp', 450, 100, 800)) / 1000; s.file = '';
    if (t && t.b && t.n) s.quota2 = this.quotaPer(n, t);
    this.scrivi(); this.salva(); this.calcola();
  }
  /* Percentuale sulla seconda falda per n moduli: quella scelta, corretta solo se una falda non li tiene. */
  quotaPer(n, t) {
    const q = this.val('quota2', 5, 95), vuole = Math.round(n * q / 100), b = Math.min(t.b.netti, Math.max(n - t.a.netti, vuole));
    return b === vuole ? q : Math.min(95, Math.max(5, Math.round(b / n * 1000) / 10));
  }
  /* Quanti moduli entrano, per falda. a, l: lati del modulo. */
  misuraTetto(a, l, tolti = true, bordo) {
    const s = this.s, piano = s.tetto === 'piano', due = s.falde !== 'una', fuori = s.tTolti.split(',').filter(Boolean), uno = (z, k, incl) => {
      const pr = this.val('tProf' + k, 0, 100), d = pr > 0 && TT.disposizione({ largo: this.val('tLargo' + k, 0, 200), prof: s.tMis === 'mappa' && !piano ? TT.lunghezzaFalda(pr, incl) : pr, colmo: s['tColmo' + k] === '' ? null : this.val('tColmo' + k, 0, 200), margine: bordo ?? (s.tMarg === '' ? undefined : this.val('tMarg', 0, 3)), alt: a, larg: l, verso: s.tVerso, piano, incl, lat: this.luogo.lat, tolti: tolti ? fuori.filter(x => x[0] === z).map(x => +x.slice(1)) : [] });
      return d || null; };
    const A1 = uno('a', '', this.val('incl', 0, 90)), B1 = due ? uno('b', '2', this.val('incl2', 0, 90)) : null; if (!A1) return null;
    return { a: A1, b: B1, manca2: due && !B1, n: A1.netti + (B1 ? B1.netti : 0), piano };
  }
  avviso(t) { this.$('salva-n').textContent = t; }
  fondi(o) {                                                    // accetta solo chiavi note e del tipo giusto
    if (!o || typeof o !== 'object') return;
    const s = structuredClone(BASE), num = v => v === '' || (typeof v === 'number' && Number.isFinite(v));
    for (const k in BASE) {
      if (!(k in o)) continue; const v = o[k], b = BASE[k];
      if (k === 'misurati') { if (Array.isArray(v) && v.length === 12 && v.every(num)) s[k] = v; }
      else if (k === 'pvgis') { if (Array.isArray(v) && v.length === 12 && v.every(x => typeof x === 'number' && x >= 0)) s[k] = v; }
      else if (k === 'pz') { if (v && typeof v === 'object') for (const c in v) if ((c in K.PREZZI || c === 'staffa' || c === 'inverter') && Number.isFinite(v[c]) && v[c] >= 0) s.pz[c] = v[c]; }
      else if (k === 'comune') { if (typeof v === 'string' && trovaComune(v) >= 0) s[k] = v; }
      else if (k === 'tTolti') { if (typeof v === 'string' && v.length < 4000 && /^([ab]\d{1,4}(,|$))*$/.test(v)) s[k] = v; }
      else if (k === 'dis') s[k] = DS.valida(v);
      else if (k === 'pvgisKwp') { if (typeof v === 'number' && v > 0) s[k] = v; }
      else if (typeof b === 'boolean') s[k] = v === true;
      else if (typeof b === 'number' || b === '') { if (num(v)) s[k] = v; }
      else if (typeof v === 'string') { const el = this.$(k); if (k === 'modo' ? ['nuovo', 'esistente', 'calore'].includes(v) : el && [...el.options].some(x => x.value === v)) s[k] = v; }
    }
    if (o.pannello === undefined && DA_SCHEDA.some(k => k in o)) { const m = s.voc === '' && MS.CONFRONTO.find(x => x.wp === s.wp && x.a === s.mAlt && x.l === s.mLarg); s.pannello = m ? m.chiave : ''; }   // progetti salvati prima delle schede
    if (s.pannello) Object.assign(s, daScheda(s.pannello));
    if (o.prezzoFut === undefined && 'aumento' in o) { if (s.aumento) s.prezzoFut = 'mano'; else s.aumento = BASE.aumento; }   // progetti salvati prima delle proiezioni
    if (!s.dis) s.disUsa = false; this.s = s;
  }
  scrivi() {
    const s = this.s, ca = s.modo === 'calore', luogo = A.leggi(trovaComune(s.comune));
    for (const k in s) { const e = this.$(k); if (!e) continue; if (e.type === 'checkbox') e.checked = s[k]; else e.value = s[k]; }
    s.misurati.forEach((v, i) => this.$('mis' + i).value = v);
    const es = s.modo === 'esistente', bt = M.BATTERIE[s.tec];
    this.r.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === s.modo));
    const mostra = (id, v) => this.$(id).hidden = !v;
    mostra('f-sole', !ca); mostra('e-sole', !ca); mostra('f-calore', ca); mostra('e-calore', ca); mostra('b-gia', es); mostra('b-annoinv', es); mostra('b-pol', s.danni === 'polizza'); this.$('ind-n').textContent = `Clima di ${nomeC(luogo)}. L’indirizzo non lascia questo dispositivo.`; TV.scrivi(this, mostra);
    mostra('b-interv', es); mostra('b-ottim', !es); mostra('b-falda2', s.falde !== 'una'); mostra('b-anno', es); mostra('b-costopv', !es); mostra('s-diag', es); mostra('p-forfait', !es && s.costoModo === 'forfait'); mostra('p-computo', s.costoModo === 'computo' || es); mostra('b-ssp', es); mostra('ssp-c', s.ssp); mostra('p-unico', s.prezzoModo === 'unico'); mostra('p-fasce', s.prezzoModo === 'fasce'); mostra('p-aumento', s.prezzoFut === 'mano'); mostra('p-tassa', s.tassa !== 'no'); mostra('p-tassak', s.tassa === 'mano');
    const dis = !es && s.disUsa; for (const k of ['kwp', 'incl', 'az', 'falde', 'ombre']) this.$(k).disabled = dis; mostra('dis-n', dis); if (dis) mostra('b-costopv', false);
    mostra('b-tetto2', s.falde !== 'una'); mostra('b-colmo', s.tetto !== 'piano'); this.$('tMis-n').textContent = s.tetto === 'piano' ? 'Sul tetto piano le due misure sono uguali.' : s.tMis === 'mappa' ? 'Converto la misura con l’inclinazione che hai scritto.' : 'Con il metro o dal progetto.';
    this.$('tec-n').textContent = bt ? bt.note : '';
    if (bt) { this.$('eurKwhB').placeholder = bt.eurKWh; this.$('resaB').placeholder = bt.resa * 100; this.$('vuotoB').placeholder = bt.vuotoW; this.$('cicliB').placeholder = bt.cicli; this.$('anniB').placeholder = bt.anni; }
    mostra('b-modulo', !es); this.$('pannello-n').innerHTML = this.schedaModulo();
    this.$('pvgis-n').textContent = s.pvgis ? 'Caricato: ' + n0.format(M.somma(s.pvgis)) + ' kWh/anno' + (s.pvgisKwp ? ' per ' + n1.format(s.pvgisKwp) + ' kWp' : '') + '. Sostituisce la resa calcolata.' : 'Da PVGIS, “Grid connected”, scarica JSON.';
  }
  /* Un pannello dalla sua scheda: misure, potenza, tensioni e correnti insieme. Il prezzo e' una stima della guida. */
  scegliModulo(k) {
    const s = this.s, m = MS.modulo(k), prima = MS.modulo(s.pannello), a = s.mAlt + '/' + s.mLarg; Object.assign(s, daScheda(k)); if (prima?.ottim && s.ottim === prima.ottim) s.ottim = 'no'; if (m) { if (m.prezzo != null) s.pz.modulo = m.prezzo; else delete s.pz.modulo; if (m.ottim) s.ottim = m.ottim; } if (a !== s.mAlt + '/' + s.mLarg) s.tTolti = ''; this.scrivi(); this.salva(); this.calcola();
  }
  schedaModulo() {
    const s = this.s, m = MS.modulo(s.pannello); return m ? `${n3.format(m.a)} × ${n3.format(m.l)} m, ${m.wp} W, Voc ${n2.format(m.voc)} V, Isc ${n2.format(m.isc)} A. ${L(m.scheda, 'Scheda tecnica')} ${m.codice}.${m.ottim ? ' Ha già l’ottimizzatore: lo conto a parte. Il prezzo non l’ho trovato: metti quello del preventivo nel computo.' : ''}` : `Copia i dati dalla scheda tecnica del tuo pannello, in “Dati di modulo e inverter”. Quelli che lasci vuoti li stimo.`;
  }
  leggi(e) {
    const s = this.s, id = e.id, v = e.type === 'checkbox' ? e.checked : e.type === 'number' ? (e.value === '' ? '' : Number(e.value)) : e.value;
    if (id.startsWith('mis') && /^mis\d+$/.test(id)) s.misurati[+id.slice(3)] = v;
    else if (id.startsWith('pz-')) { const c = id.slice(3); if (v === '' || !(v >= 0)) delete s.pz[c]; else s.pz[c] = v; }
    else if (id === 'pannello') return this.scegliModulo(v);
    else if (id in BASE) { s[id] = v; if (DA_SCHEDA.includes(id) && s.pannello) { s.pannello = ''; this.scrivi(); } if (id === 'tetto') delete s.pz.staffa; if (['tLargo', 'tProf', 'tColmo', 'tLargo2', 'tProf2', 'tColmo2', 'tMis', 'tMarg', 'tVerso', 'tetto', 'mAlt', 'mLarg'].includes(id)) s.tTolti = ''; if (id === 'tec') { s.eurKwhB = s.resaB = s.vuotoB = s.cicliB = s.anniB = ''; } if (['tec', 'ssp', 'tetto', 'tMis', 'falde', 'prezzoModo', 'prezzoFut', 'tassa', 'costoModo', 'danni', ...TV.riscrivi].includes(id)) this.scrivi(); }
    else return;
    if (id === 'annuo') this.consumiReali = null;
    this.salva(); clearTimeout(this.att); this.att = setTimeout(() => this.calcola(), 120);
  }
  salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(this.s)); } catch { /* senza memoria la pagina funziona lo stesso */ } window.claude?.hot?.snapshot?.(() => this.s); }
  async file(e) {
    const f = e.files[0]; if (!f) return; const nota = this.$(e.id === 'fpvgis' ? 'pvgis-n' : 'cons-n');
    try {
      if (f.size > 20e6) throw new Error('File troppo grande.');
      const t = await f.text();
      if (e.id === 'fpvgis') { let r; try { r = M.leggiPvgis(t); } catch (x) { throw x instanceof SyntaxError ? new Error('Non è un file JSON di PVGIS.') : x; } this.s.pvgis = r.mesi; this.s.pvgisKwp = r.kwp; this.scrivi(); }
      else { const r = M.leggiConsumi(t); this.consumiReali = r.ore; this.s.annuo = Math.round(r.annuo); this.scrivi(); nota.textContent = 'Letti ' + n0.format(r.righe) + ' valori, ' + kwh(r.annuo) + '/anno.' + (r.scartate > 1 ? ' Righe scartate: ' + r.scartate + '.' : ''); }
      this.salva(); this.calcola();
    } catch (x) { nota.textContent = x.message; }
  }
  val(k, min = 0, max = Infinity) { const v = this.s[k]; return Math.min(max, Math.max(min, v === '' || !Number.isFinite(v) ? 0 : v)); }
  opz(k, def, min, max) { const v = this.s[k]; return v === '' ? def : Math.min(max, Math.max(min, v)); }
  batteria(tec, cap, soloPreset) {
    const b = M.BATTERIE[tec]; if (!b || !(cap > 0)) return null;
    const mio = tec === this.s.tec && !soloPreset;
    const x = { ...b, nom: cap, pot: cap * b.cPot };
    if (mio) { x.resa = this.opz('resaB', b.resa * 100, 40, 100) / 100; x.vuotoW = this.opz('vuotoB', b.vuotoW, 0, 500); x.cicli = this.opz('cicliB', b.cicli, 100, 1e5); x.anni = this.opz('anniB', b.anni, 1, 30); x.eurKWh = this.opz('eurKwhB', b.eurKWh, 0, 1e4); }
    return x;
  }
  /* Tetto disegnato: pannelli, ombre e resa di ogni falda. Si rifa' solo se cambia qualcosa che conta. */
  disegnoCalcola() {
    const s = this.s, d = s.dis, luogo = this.luogo, m = { alt: this.opz('mAlt', 1.762, .5, 3), larg: this.opz('mLarg', 1.134, .3, 2), lat: luogo.lat }, wp = this.opz('wp', 450, 100, 800) / 1000, ch = JSON.stringify([d, m, wp, s.comune]); if (this.memo.chD === ch) return this.memo.dis;
    this.memo.b33 ||= M.produzione(this.meteo, { falde: [{ kwp: 1, incl: 33, az: 180 }] }).mesi; const pose = d.fogli.map(f => f.mod ? DS.posa(f, d, m) : { moduli: [], n: 0, netti: 0, incl: f.incl, az: f.az, verso: 'v' }), om = DS.ombre(d, pose);
    const fogli = pose.map((P, i) => { const F = { incl: P.incl, az: P.az, netti: P.netti, kwp: P.netti * wp, piano: d.fogli[i].incl < DS.PIANO, perdita: 0, kwh: 0, kwhModulo: 0, moduli: [] }; if (!P.netti) return F; const x = DS.fattori(M, this.meteo, P, om[i], luogo.lat, luogo.lon), pv = G.adatta(A, luogo, M.produzione(this.meteo, { falde: [{ kwp: 1, incl: P.incl, az: P.az }] }), P.incl, P.az, this.memo.b33), resta = M.somma(pv.ore.map((v, h) => v * x.k[h]));
      F.ore = pv.ore; F.k = x.k; F.perdita = 1 - resta / pv.anno; F.kwh = resta * F.kwp; F.kwhModulo = resta * wp; const media = x.moduli.reduce((a, q) => a + q.perdita, 0) / P.netti; F.moduli = x.moduli.map(q => ({ kwh: F.kwhModulo * (1 - q.perdita) / (1 - media || 1) })); return F; });
    this.memo.chD = ch; this.memo.modD = {}; const n = fogli.reduce((a, f) => a + f.netti, 0); return this.memo.dis = { pose, fogli, n, kwp: Math.round(n * wp * 1000) / 1000, anno: fogli.reduce((a, f) => a + f.kwh, 0) };
  }
  calcola() {
    const s = this.s, es = s.modo === 'esistente', luogo = this.luogo = A.leggi(trovaComune(s.comune)), dis = !es && s.disUsa && s.dis ? this.disegnoCalcola() : null;
    if (dis) { const g = dis.fogli.filter(f => f.netti).sort((a, b) => b.netti - a.netti)[0], t = x => Math.round(x * 10) / 10; Object.assign(s, { kwp: dis.kwp, falde: 'una', ombre: 0 }, g ? { incl: t(g.incl), az: t(g.az) } : {}); for (const k of ['kwp', 'incl', 'az', 'falde', 'ombre']) this.$(k).value = s[k]; }
    const kwp = this.val('kwp', 0, 200), cap = this.val('cap', 0, 60), ombreS = this.val('ombre', 0, 90) / 100; let ombre = ombreS;
    const chP = JSON.stringify([dis && [this.memo.chD, s.recOmbre], kwp, s.incl, s.az, ombre, s.resa, s.pvgis, s.pvgisKwp, s.comune, s.falde, s.falde !== 'una' && [s.incl2, s.az2, s.quota2], LATI.map(x => s[x[0]])]);
    if (this.memo.chP !== chP) {
      const scala = s.pvgis && s.pvgisKwp ? kwp / s.pvgisKwp : 1;
      const q2 = s.falde === 'una' ? 0 : this.val('quota2', 5, 95) / 100, f1 = { kwp: kwp * (1 - q2), incl: this.val('incl', 0, 90), az: this.val('az', 0, 360) }, f2 = { kwp: kwp * q2, incl: this.val('incl2', 0, 90), az: this.val('az2', 0, 360) }, falde = q2 ? [f1, f2] : [f1]; if (dis && dis.n) falde.splice(0, 9, ...dis.fogli.filter(f => f.netti).map(f => ({ kwp: f.kwp, incl: f.incl, az: f.az })));
      this.memo.pv = M.produzione(this.meteo, { falde, ombre, pvgisMesi: s.pvgis ? s.pvgis.map(x => x * scala) : null, resaAnnua: s.resa > 0 ? s.resa * (1 - ombre) : null }); this.memo.chP = chP;
      this.memo.b33 ||= M.produzione(this.meteo, { falde: [{ kwp: 1, incl: 33, az: 180 }] }).mesi; 
      const prof = this.profilo = LATI.some(x => this.val(x[0]) > 0) ? [{ az: 45, h: 0 }, ...LATI.map(([k, , az]) => ({ az, h: this.val(k, 0, 80) })), { az: 315, h: 0 }] : null, kO = prof && falde.map(f => T3.fattoreOrizzonte(M, this.meteo, f, prof, luogo.lat, luogo.lon));
      const una = (f, o) => G.adatta(A, luogo, M.produzione(this.meteo, { falde: [f], ombre: o }), f.incl, f.az, this.memo.b33), calcolata = !dis && !s.pvgis && !(s.resa > 0), parti = q2 && kwp > 0 ? falde.map(f => una(f, ombre).ore) : null;
      if (calcolata) { if (parti) { const ore = parti[0].map((x, i) => x + parti[1][i]); this.memo.pv = { ...this.memo.pv, ore, mesi: M.perMese(ore), anno: M.somma(ore) }; } else this.memo.pv = una(f1, ombre); }
      this.memo.orizz = 0; this.memo.ombreD = this.memo.recD = null;
      if (dis && dis.n) {                                          // una falda alla volta, ognuna con le sue ombre; senza ottimizzatori la perdita cresce
        const rec = Math.min(.9, this.val('recOmbre', 0, 100) / 100), ore = new Float64Array(M.ORE), vivi = dis.fogli.filter(f => f.netti); let pieno = 0, senzaO = 0;
        vivi.forEach((f, j) => { for (let i = 0; i < M.ORE; i++) { const e = f.ore[i] * f.kwp, c = e * Math.max(0, 1 - (1 - f.k[i]) / (1 - rec)); pieno += e; senzaO += c; ore[i] += c * (kO ? kO[j][i] : 1); } });
        const t0 = M.somma(ore), q = s.resa > 0 ? s.resa * kwp / t0 : 1; if (q !== 1) for (let i = 0; i < M.ORE; i++) ore[i] *= q;
        this.memo.ombreD = pieno > 0 ? 1 - senzaO / pieno : 0; this.memo.recD = this.memo.ombreD > 0 ? 1 - (1 - vivi.reduce((a, f) => a + f.kwh, 0) / pieno) / this.memo.ombreD : 0;   // con gli ottimizzatori resta solo l'ombra vera di ogni modulo
        this.memo.orizz = senzaO > 0 ? 1 - t0 / senzaO : 0; this.memo.pv = { ...this.memo.pv, ore, mesi: M.perMese(ore), anno: M.somma(ore) };
      } else if (kO) { const p0 = this.memo.pv, ore = parti && calcolata ? parti[0].map((x, i) => (parti[0][i] = x * kO[0][i]) + (parti[1][i] *= kO[1][i])) : p0.ore.map((x, i) => x * (q2 ? (1 - q2) * kO[0][i] + q2 * kO[1][i] : kO[0][i])), anno = M.somma(ore); this.memo.orizz = p0.anno > 0 ? 1 - anno / p0.anno : 0; this.memo.pv = { ...p0, ore, mesi: M.perMese(ore), anno }; }
      this.memo.parti = parti && calcolata ? parti.map((p, j) => { const k = falde[j].kwp; return p.map(x => x / k); }) : null; this.memo.mista = parti ? Q.stringaMista(parti[0], parti[1], 1 - q2, q2) : null;
    }
    if (this.memo.ombreD != null) ombre = this.memo.ombreD;
    const ideale = this.memo.pv, mista = s.falde === 'dueS' ? this.memo.mista : null, perdOrient = mista ? mista.perdita : 0, scalaPv = f => { const ore = ideale.ore.map(f); return { ...ideale, ore, mesi: M.perMese(ore), anno: M.somma(ore) }; };
    const semplice = mista ? scalaPv((x, i) => x * mista.k[i]) : ideale, nTot = Math.max(1, Math.round(kwp * 1000 / this.opz('wp', 450, 100, 800))), nOmb = Math.min(nTot, Math.round(this.opz('nOmbra', Math.ceil(nTot / 3), 1, 400))), nOtt = k => k === 'tigoSel' ? nOmb : nTot;
    const oGua = k => ({ ombre, perdOrient, quota: nOtt(k) / nTot, risolve: k !== 'tigoSel', recupero: this.memo.recD ?? this.val('recOmbre', 0, 100) / 100 }), conOtt = k => { const o = oGua(k), t = (1 + Q.guadagno(o)) * (1 - perdOrient); return scalaPv(x => x * t); };
    const scOtt = es || s.ottim === 'no' ? null : s.ottim, pvN = scOtt ? conOtt(scOtt) : semplice, annuo = this.val('annuo', 100, 1e6), sp = this.val('sposta', 0, 15);
    const L0 = this.consumiReali || M.consumi({ profilo: M.b64u16(DATI.profili[s.regione][s.contratto]), annuo }), Lsp = q => q > 0 ? M.spostaCarichi(L0, q) : L0;
    const prezzi = { acquisto: this.val('acquisto'), vendita: this.val('vendita') };
    if (s.prezzoModo === 'fasce') { prezzi.f1 = this.val('f1'); prezzi.f23 = this.val('f23'); }
    const ora = new Date(), oggi = ora.getFullYear(), adesso = oggi + (ora - new Date(oggi, 0, 1)) / 315576e5, primo = Math.round(adesso);
    if (es && s.ssp) { prezzi.ssp = this.val('sspVal'); prezzi.anniSsp = Math.max(0, this.val('sspAnno') - oggi); }
    const prezziOggi = { ...prezzi, aumento: s.prezzoFut === 'mano' ? this.val('aumento', -10, 15) / 100 : 0 };
    /* il prezzo dei prossimi anni: per ogni ipotesi, il rapporto con quello di oggi */
    const pOggi = prezzi.f1 != null ? (prezzi.f1 + 2 * prezzi.f23) / 3 : prezzi.acquisto, kP = pOggi + '/' + adesso.toFixed(2);
    if (this.memo.kP !== kP) { this.memo.kP = kP; this.memo.proj = pOggi > 0 ? PZ.proietta({ prezzo: pOggi, adesso }) : null; }
    const proj = this.memo.proj, cresce = this.val('aumento', -10, 15) / 100, dirette = { mano: { c: t => Math.pow(1 + cresce, t - 1), i: cresce > 0 ? PZ.INFLAZIONE : 0 }, fermo: { c: () => 1, i: 0 } };
    const ipotesi = k => { const d = dirette[k] || (proj ? { c: t => proj[k][Math.min(proj[k].length, t) - 1] / pOggi, i: PZ.INFLAZIONE } : dirette.fermo); return { curva: d.c, inflazione: d.i }; };
    const tassaDa = Math.max(1, Math.round(this.val('tassaDa', 2026, 2055)) - primo + 1), tassa = s.tassa === 'no' ? null : { kwh: s.tassa === 'mano' ? this.val('tassaKwh', 0, 1) : PZ.TASSE[s.tassa], da: tassaDa };
    Object.assign(prezzi, ipotesi(s.prezzoFut), { tassa });
    const fisco = { aliquota: FISCO[s.fisco][1], tetto: 96000, irpefDisponibile: this.val('irpef'), irpefVendita: this.val('irpefV', 0, 43) / 100 };
    const comune = { prezzi, fisco }, oC = { ...this.opzComputo(kwp), ottim: scOtt ? { tipo: scOtt === 'se' ? 'se' : 'tigo', n: nOtt(scOtt) } : null }, contributo = this.val('contributo', 0, 1e6), all = K.allaccioBatteria({ ...oC, esistente: es }), costoB = b => b ? b.nom * b.eurKWh + all.totale : 0, bat = this.batteria(s.tec, cap);
    const soloBat = (pv, L, b, p = prezzi) => b && M.valuta({ ...comune, prezzi: p, consumi: L, prima: { pv }, dopo: { pv, batteria: b }, costi: { totale: costoB(b) }, anni: Math.max(1, Math.round(M.vitaBatteria(b, M.simula(pv, L, b).cicli))) });
    const comp = es || s.costoModo === 'forfait' ? null : K.computo(oC), costoPv = comp ? comp.totale : es ? 0 : kwp * this.val('eurKwp') + (scOtt ? K.ottimizzatori(oC, oC.ottim.tipo, oC.ottim.n).totale : 0);
    const R = { es, bat, prezzi, pvN, comp, all, costoPv, primo, adesso, pOggi, proj };
    const etaMan = es ? Math.max(0, oggi - this.val('anno', 1995, 2027)) : 0, nMod = comp ? comp.d.n : Math.max(1, Math.ceil(kwp * 1000 / this.opz('wp', 450, 100, 800)));
    const oMan = { n: nMod, kwp, eta: etaMan, etaInv: es && s.annoInv !== '' ? Math.max(0, oggi - this.val('annoInv', 1995, 2027)) : etaMan, visita: this.val('visita'), ogni: this.opz('ogni', 0, 1, 10), lavaggio: this.val('lavaggio'), lavaggi: this.val('lavaggi', 0, 6), danni: s.danni, polizza: this.val('polizza'), inverter: this.val('inverter'), vitaInv: this.val('vitaInv', 5, 25), totale: s.manTot === '' ? null : this.val('manTot') }; R.man = K.manutenzione(oMan); R.etaMan = etaMan;
    const tutte = { manutenzione: R.man.annua, inverterAnni: R.man.inverterAnni, inverter: R.man.inverter }, spese = es && !s.manConta ? {} : tutte;
    let caso, partenza;                                          // caso(batteria, prezzi, fattore) -> valutazione dell'investimento scelto
    if (!es) {
      const L = Lsp(sp); R.L = L; R.pvBase = pvN.ore;
      const costo = b => costoPv + costoB(b);
      caso = (b, p = prezzi, fattore = 1, C = null) => M.valuta({ ...comune, prezzi: p, fattore, consumi: L0, consumiDopo: L, prima: {}, dopo: { pv: pvN.ore, batteria: b }, costi: { totale: C ?? costo(b), contributo, ...spese, sostBatteria: costoB(b) } });
      partenza = b => costo(b);
    } else {
      const eta = Math.max(0, oggi - this.val('anno', 1995, 2027)), mis = s.misurati.map(x => x === '' ? null : x);
      const d = M.diagnosi({ attesiMesi: pvN.mesi, misuratiMesi: mis, eta, stringhe: this.val('stringhe', 1, 50) }); R.diag = d;
      const kAtt = d.indice != null ? Math.min(1.2, d.indice) * Math.pow(.995, eta) : Math.pow(.995, eta);
      const persa = d.indice != null ? Math.max(0, 1 - d.indice) : 0, kRec = kAtt + persa * Math.pow(.995, eta) * this.val('recupero', 0, 100) / 100;
      const pvA = pvN.ore.map(x => x * kAtt), pvR = pvN.ore.map(x => x * kRec); R.pvBase = pvA; R.persa = persa;
      const q = sp > 0 ? sp : 2, tipi = {
        batteria: b => ({ dopo: { pv: pvA, batteria: b }, L: L0, C: costoB(b) }), recupero: () => ({ dopo: { pv: pvR }, L: L0, C: persa > 0 ? this.val('costoRec') : 0 }),
        sposta: () => ({ dopo: { pv: pvA }, L: Lsp(q), C: 0 }), tutto: b => ({ dopo: { pv: persa > 0 ? pvR : pvA, batteria: b }, L: Lsp(q), C: costoB(b) + (persa > 0 ? this.val('costoRec') : 0) }) };
      const fai = (t, b, p = prezzi, fattore = 1, C = null, sp = spese) => { const x = tipi[t](b); return M.valuta({ ...comune, prezzi: p, fattore, consumi: L0, consumiDopo: x.L, prima: { pv: pvA }, dopo: x.dopo, costi: { ...sp, contributo, totale: C ?? x.C, sostBatteria: t === 'batteria' || t === 'tutto' ? costoB(b) : 0 } }); };
      caso = (b, p, f, C, sp) => fai(s.interv, b, p, f, C, sp); partenza = b => tipi[s.interv](b).C; R.L = tipi[s.interv](bat).L; R.q = q;
      R.interventi = Object.keys(tipi).map(t => ({ t, v: fai(t, bat, prezzi, 1, null, {}) }));
    }
    const X = s.preventivo > 0 ? s.preventivo : null;
    R.costoStimato = partenza(bat); R.v = caso(bat, prezzi, 1, X); R.prud = caso(bat, prezzi, .9, X);
    if (es) R.conMan = caso(bat, prezzi, 1, X, tutte);
    const usaB = !es || s.interv === 'batteria' || s.interv === 'tutto', capC = cap > 0 ? cap : 5;
    R.usaB = usaB;
    R.tec = ['no', ...Object.keys(M.BATTERIE)].map(k => { const b = k === 'no' ? null : this.batteria(k, capC); return { k, b, v: k === s.tec && X ? R.v : es ? (b ? M.valuta({ ...comune, consumi: L0, prima: { pv: R.pvBase }, dopo: { pv: R.pvBase, batteria: b }, costi: { totale: costoB(b), sostBatteria: costoB(b) } }) : null) : caso(b), solo: soloBat(R.pvBase, R.L, b) }; });
    R.capC = capC;
    const tb = s.tec === 'no' ? 'lfp' : s.tec; R.tb = tb;
    R.taglie = [2.5, 5, 7.5, 10, 15, 20].map(c => { const b = this.batteria(tb, c); return { c, v: soloBat(R.pvBase, R.L, b) }; });
    /* ottimizzatori: spesa in piu' ed energia in piu' rispetto alla stessa stringa senza */
    const pvS = es ? R.pvBase : semplice.ore, kEs = es && semplice.anno > 0 ? M.somma(R.pvBase) / semplice.anno : 1, o0 = { ...oC, ottim: null }, ric = 1 + (oC.ricarico ?? 0), dInv = comp && !(s.pz && s.pz.inverter != null) ? (K.inverterSe(comp.d.pInv) - K.PREZZI.inverterFisso - K.PREZZI.inverterKw * comp.d.pInv) * ric * 1.1 : 0, pI = Math.max(3, kwp / 1.25);
    R.ott = kwp > 0 && ideale.anno > 0 ? Object.keys(Q.OTTIM).map(k => { const n = nOtt(k), extra = K.ottimizzatori(o0, k === 'se' ? 'se' : 'tigo', n).totale + (k !== 'se' ? 0 : es ? (K.inverterSe(pI) + 4 * o0.costoOra) * ric * 1.1 : dInv), pv = conOtt(k).ore.map(x => x * kEs); return { k, n, extra, kwh: M.somma(pv) - M.somma(pvS), g: Q.guadagno(oGua(k)), v: M.valuta({ ...comune, consumi: R.L, prima: { pv: pvS, batteria: bat }, dopo: { pv, batteria: bat }, costi: { totale: Math.max(0, extra) } }) }; }) : [];
    R.ombre = ombre; R.perdOrient = perdOrient; R.nOmb = nOmb; R.nTot = nTot; R.oGua = oGua; R.kwhPrima = M.somma(pvS); R.stringaSola = this.memo.mista && s.falde !== 'una' ? this.memo.mista.perdita : 0;
    /* Bluetti: nel nuovo prende il posto di inverter e batteria, nell'esistente si aggiunge */
    const invRiga = comp ? comp.righe.find(x => x.cod === 'inverter').tot * ric * 1.1 : es ? 0 : 1000 * ric * 1.1, valB = (b, sost, tot) => M.valuta({ ...comune, consumi: es ? R.L : L0, consumiDopo: R.L, prima: es ? { pv: R.pvBase } : {}, dopo: { pv: R.pvBase, batteria: b }, costi: { ...(es ? {} : tutte), contributo: 0, totale: tot, sostBatteria: sost } });
    const capB = cap > 0 ? cap : 5; R.blu = kwp > 0 ? ['ep760', 'ep600', ...(capB >= 10 ? ['ep2000'] : [])].map(k => { const x = Q.bluetti(k, capB), base = (es ? 0 : costoPv - invRiga) + all.totale; return { x, base, v: valB(x.batteria, x.ricambio, base + x.prezzo) }; }) : [];
    if (R.blu.length) { const b = this.batteria('lfp', R.blu[0].x.nom, true); R.bluRif = { b, v: valB(b, costoB(b), (es ? 0 : costoPv) + costoB(b)) }; for (const y of R.blu) { let lo = 0, hi = 2e4; const al = fisco.aliquota; const annua = y.v.flussi.slice(1).reduce((a, f, i) => a + f / Math.pow(1.03, i + 1), 0) - y.v.detrazioneAnnua * [...Array(10)].reduce((a, _, i) => a + 1 / Math.pow(1.03, i + 1), 0), fatt = [...Array(10)].reduce((a, _, i) => a + 1 / Math.pow(1.03, i + 1), 0) / 10; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, C = y.base + m, van = -C + annua + Math.min(C * al / 10, fisco.irpefDisponibile) * 10 * fatt; if (van > R.bluRif.v.van) lo = m; else hi = m; } y.pari = lo; } }
    const rap = f => { const p = { ...prezzi }; for (const k of ['acquisto', 'f1', 'f23']) if (p[k] != null) p[k] = f(p[k]); return p; };
    const nomiP = { fermo: 'Resta quello di oggi', inflazione: 'Torna al 2025, poi solo inflazione', basso: 'Crescita dal 1995, futuri bassi', tendenza: 'Segue la crescita dal 1995', alto: 'Crescita dal 1995, futuri alti', mano: `Aumenta del ${n1.format(cresce * 100)}% l’anno` };
    R.scen = ['fermo', 'inflazione', 'basso', 'tendenza', 'alto', ...(s.prezzoFut === 'mano' ? ['mano'] : [])].map(k => { const p = { ...prezzi, ...ipotesi(k) }; return { k, t: nomiP[k], medio: [...Array(25)].reduce((a, _, i) => a + p.curva(i + 1), 0) / 25 * pOggi, v: k === s.prezzoFut ? R.v : caso(bat, p, 1, X), solo: soloBat(R.pvBase, R.L, bat, p) }; });
    R.esiti = proj && R.v.investimento > 0 ? PZ.esiti({ investimento: R.v.investimento, dettaglio: R.scen[3].v.dettaglio, prezzo: pOggi, futuri: proj.futuri }) : null;
    R.conTassa = caso(bat, { ...prezzi, tassa: tassa || { kwh: PZ.TASSE.oneri, da: tassaDa } }, 1, X); R.senzaTassa = tassa ? caso(bat, { ...prezzi, tassa: null }, 1, X) : R.v;
    /* quanto si muove il rientro cambiando un dato alla volta */
    if (R.v.investimento > 0) {
      const conPv = (kp, kc) => { const L = R.L.map(x => x * kc); return M.valuta({ ...comune, consumi: L0.map(x => x * kc), consumiDopo: L, prima: {}, dopo: { pv: pvN.ore.map(x => x * kp), batteria: bat }, costi: { totale: X ?? partenza(bat), contributo, ...spese, sostBatteria: costoB(bat) } }).rientro; };
      const spM = k => ({ ...spese, manutenzione: t => R.man.annua(t) * k, inverter: spese.inverter * k }), C0 = X ?? R.costoStimato, sens = [['Prezzo dell’energia ±20%', caso(bat, rap(x => x * 1.2), 1, X).rientro, caso(bat, rap(x => x * .8), 1, X).rientro], ['Spesa iniziale ±15%', caso(bat, prezzi, 1, C0 * .85).rientro, caso(bat, prezzi, 1, C0 * 1.15).rientro]];
      if (!es) { sens.push(['Produzione ±10%', conPv(1.1, 1), conPv(.9, 1)], ['Consumi di casa ±20%', conPv(1, 1.2), conPv(1, .8)]); const man = k => M.valuta({ ...comune, consumi: L0, consumiDopo: R.L, prima: {}, dopo: { pv: pvN.ore, batteria: bat }, costi: { totale: C0, contributo, ...spM(k), sostBatteria: costoB(bat) } }).rientro; sens.push(['Manutenzione e inverter ±50%', man(.5), man(1.5)]); }
      const w = x => (x[2] ?? 26) - (x[1] ?? 26); R.sens = sens.sort((a, b) => w(b) - w(a));
    } else R.sens = null;
    /* prestito: gli stessi flussi, con le rate */
    R.prest = R.v.investimento > 0 && this.val('prestito') > 0 ? (() => { const x = T3.conPrestito({ flussi: R.v.flussi, importo: this.val('prestito'), tan: this.val('tan', 0, 30) / 100, anni: Math.max(1, Math.round(this.val('durataP', 1, 20))), spese: this.val('speseP', 0, 1e5) }); return { ...x, rientro: M.rientro(x.conInteressi), van: M.van(.03, x.propri) }; })() : null;
    /* impianto esistente: quanto ha gia' reso ai prezzi veri degli anni passati */
    R.storia = null; if (es && kwp > 0 && this.val('anno', 1995, 2027) <= oggi) { const x = M.simula(R.pvBase, L0, null), auto = M.somma(R.pvBase) - x.immissione, g = new Date(), o = { da: Math.min(oggi, this.val('anno', 1995, 2027)), oggi, fine: (g - new Date(oggi, 0, 1)) / 315576e5, auto, imm: x.immissione, prezzi: { acquisto: x.prelievo > 0 && s.prezzoModo === 'fasce' ? (this.val('f1') + this.val('f23')) / 2 : prezzi.acquisto, vendita: prezzi.vendita }, ssp: s.ssp && prezzi.acquisto > 0 ? this.val('sspVal') / prezzi.acquisto : null, spesa: this.val('spesaAll', 0, 1e6), aliquota: this.val('detrAll', 0, 110) / 100, incassi: this.val('incassiAll'), spese: this.val('speseAll') }; R.storia = { ...T3.giaRecuperato(o), da: o.da, basso: T3.giaRecuperato({ ...o, k: .8 }), alto: T3.giaRecuperato({ ...o, k: 1.2 }), spesa: o.spesa }; }
    R.serie = M.simula(R.v.dopo.pv > 0 ? (es && (s.interv === 'recupero' || s.interv === 'tutto') && R.persa > 0 ? R.pvBase.map(x => x * R.v.dopo.pv / M.somma(R.pvBase)) : R.pvBase) : new Float64Array(M.ORE), R.L, usaB ? bat : null, { serie: true }).serie;
    R.valMarg = null;
    /* spazio: moduli che entrano, e quanto rende metterne di piu' o di meno */
    R.dis = dis; R.tetto = es || dis ? null : this.misuraTetto(this.opz('mAlt', 1.762, .5, 3), this.opz('mLarg', 1.134, .3, 2)); const wpM = this.opz('wp', 450, 100, 800);
    R.max = R.tetto && !R.tetto.manca2 ? R.tetto.n : !es && !dis && this.val('area') > 0 ? Math.floor(this.val('area') / (this.opz('mAlt', 1.762, .5, 3) * this.opz('mLarg', 1.134, .3, 2) * 1.06)) : null; R.nOra = Math.round(kwp * 1000 / wpM); R.nonEntra = R.max != null && R.nOra > R.max; R.dividi = !R.nonEntra && R.max > 0 && R.tetto && R.tetto.b && R.nOra > 0 && this.quotaPer(R.nOra, R.tetto) !== this.val('quota2', 5, 95);
    R.quanti = R.max > 0 && kwp > 0 ? [...new Set([.25, .5, .75, 1].map(q => Math.max(1, Math.round(R.max * q))).concat(R.nonEntra ? [] : R.nOra))].filter(n => n > 0).sort((a, b) => a - b).map(n => {
      const k = n * wpM / 1000, ott = oC.ottim && { ...oC.ottim, n: Math.max(1, Math.round(oC.ottim.n / nTot * n)) }, oK = { ...oC, kwp: k, file: n === R.nOra ? oC.file : 0, ottim: ott }, c = s.costoModo === 'forfait' ? null : K.computo(oK), P = this.memo.parti, q = R.tetto && R.tetto.b && P ? this.quotaPer(n, R.tetto) / 100 : null, pv = q == null ? pvN.ore.map(x => x * k / kwp) : pvN.ore.map((x, i) => ideale.ore[i] > 0 ? x / ideale.ore[i] * k * ((1 - q) * P[0][i] + q * P[1][i]) : 0), mm = K.manutenzione({ ...oMan, n, kwp: k });
      const C = (c ? c.totale : k * this.val('eurKwp') + (ott ? K.ottimizzatori(oK, ott.tipo, ott.n).totale : 0)) + costoB(bat); return { n, k, C, v: M.valuta({ ...comune, consumi: L0, consumiDopo: R.L, prima: {}, dopo: { pv, batteria: bat }, costi: { totale: C, contributo, manutenzione: mm.annua, inverter: mm.inverter, inverterAnni: mm.inverterAnni, sostBatteria: costoB(bat) } }) };
    }) : [];
    /* quanto vale oggi un kWh in piu' prodotto: serve a confrontare i moduli */
    const bol = e => e.prelievo * (prezzi.f1 != null ? (prezzi.f1 + 2 * prezzi.f23) / 3 : prezzi.acquisto) - e.immissione * prezzi.vendita * (1 - fisco.irpefVendita), pvB = R.pvBase, tot = M.somma(pvB), pv5 = pvB.map(x => x * 1.05);
    R.risparmioImpianto = tot > 0 ? bol(M.simula(new Float64Array(M.ORE), R.L, null)) - bol(M.simula(pvB, R.L, null)) : 0;
    if (kwp > 0 && tot > 0) R.valMarg = (bol(M.simula(pvB, R.L, bat)) - bol(M.simula(pv5, R.L, bat))) / (tot * .05);
    if (!es && kwp > 0 && tot > 0) { this.memo.cella ||= G.cellaMedia(this.meteo); R.mod = G.confrontaModuli({ c: luogo, rif: A.rif, cella: this.memo.cella, mesi: pvN.mesi, resa: pvN.anno / kwp, valore: R.valMarg, kwp, area: R.tetto || dis ? null : this.val('area') || null, quanti: dis ? x => this.memo.modD[x.a + '/' + x.l] ??= s.dis.fogli.reduce((n, f) => n + (f.mod ? DS.posa(f, s.dis, { alt: x.a, larg: x.l, lat: luogo.lat }).netti : 0), 0) : R.tetto && !R.tetto.manca2 ? x => { const t = this.misuraTetto(x.a, x.l, false), via = this.ris0(R.tetto); return Math.max(0, t.n - Math.ceil(via / (x.a * x.l) - .1)); } : null, incl: this.val('incl', 0, 90), ricarico: (1 + this.val('ricarico', 0, 100) / 100) * 1.1 }); }
    /* quanta superficie serve per l'autosufficienza, con la sola luce di casa e con il riscaldamento a pompa di calore */
    R.aut = null; if (kwp > 0 && tot > 0 && s.modo !== 'calore') {
      const pv1 = R.pvBase.map(x => x / kwp), wpA = this.opz('wp', 450, 100, 800), m2 = this.opz('mAlt', 1.762, .5, 3) * this.opz('mLarg', 1.134, .3, 2), bA = c => this.batteria(tb, c), giorni = (L, g) => Math.max(5, Math.round(M.somma(L) / 365 * g / 5) * 5);
      const kC = JSON.stringify([s.comune, s.acquisto, Object.entries(s).filter(([k]) => /^[ce][A-Z]/.test(k)), R.L[0], M.somma(R.L)]); if (this.memo.kC !== kC) { this.memo.kC = kC; try { this.memo.pdc = TV.calcola({ s: { ...s, cFv: 'no' }, vista: this, luogo, M, G, C: window.CaloreSolare, A, R, L0, prezzi: prezziOggi, fisco, bat, costoSole: 0, spese: {}, FISCO }).pdcOre; } catch { this.memo.pdc = null; } }
      const riga = (tipo, k, cap = 0) => { if (k == null) return { tipo, cap, n: null }; const n = Math.ceil(k * 1000 / wpA - 1e-6); return { tipo, cap, n, m2: n * m2, kwp: n * wpA / 1000, C: n * wpA / 1000 * this.val('eurKwp') + (cap ? costoB(bA(cap)) : 0) }; };
      const conta = (L, gg, a, b) => { const x = M.autosufficienza({ pv1, consumi: L, batteria: bA, capacita: gg.map(g => giorni(L, g)) }); return [riga(a, x.pareggio), ...x.isola.map(y => riga(b, y.kwp, y.cap))]; }, LT = this.memo.pdc && R.L.map((x, i) => x + this.memo.pdc[i]);
      R.aut = { righe: [...conta(R.L, [2, 4], 'pareggio', 'isola'), ...(LT ? conta(LT, [4], 'pareggioT', 'isolaT') : [])], mod: m2, wp: wpA, n: Math.max(1, Math.round(kwp * 1000 / wpA)), max: dis ? dis.n : R.max, dis: !!dis, tec: tb, anno: M.somma(R.L), annoT: LT && M.somma(LT) };
    }
    this.ris = R;
    if (s.modo === 'calore') { R.calore = TV.calcola({ s, vista: this, luogo, M, G, C: window.CaloreSolare, A, R, L0, prezzi: prezziOggi, fisco, bat, costoSole: partenza(bat), spese, FISCO }); }
    this.mostra();
  }
  luogoVista() {
    if (this.mp && !this.$('mp-corpo').hidden && this.mp.u !== this.luogo.nome + '|' + this.luogo.prov) this.mappaApri();
    const R = this.ris, c = this.luogo, $ = id => this.$(id), te = G.tProgetto(A, c), nv = G.neve(c), incl = this.val('incl', 0, 90), kw = this.val('kwp', 0, 200), resa = kw > 0 ? R.pvN.anno / kw : null, calore = this.s.modo === 'calore';
    $('t-luogo').textContent = calore ? `${c.nome}: ${n0.format(c.gg)} gradi giorno, zona ${c.zona}` : resa ? `A ${c.nome} un kWp produce ${n0.format(resa)} kWh l’anno` : `Il clima di ${c.nome}`;
    const p = c.pvgis, inc = Math.max(5, Math.round(p.varia * 100));
    $('p-luogo').textContent = calore ? 'Da qui vengono la potenza che serve nel giorno più freddo e l’energia di tutto l’inverno.' : this.s.pvgis || this.s.resa > 0 ? 'Uso la resa che hai inserito tu.' : `Con il tuo tetto, prima delle ombre. Il totale è tarato sui punti PVGIS vicini, scarto possibile circa ${inc}%.` + (c.quota > 400 || p.varia > .06 ? ' Qui i rilievi fanno molta differenza: usa il file PVGIS del punto esatto.' : '') + (p.km > 40 ? ' Il punto PVGIS più vicino è lontano: consideralo un valore di massima.' : '');
    const riq = (b, t) => `<div class="segn"><b>${b}</b><span>${t}</span></div>`;
    $('luogo-t').innerHTML = riq(`${n0.format(p.resa)} kWh/kWp`, 'resa PVGIS a sud, inclinazione migliore') + riq(`${n1.format(te.t).replace(',0', '')} °C`, te.dq > 200 ? `temperatura di progetto: ${te.base} °C a ${te.da}, corretta per la quota` : 'temperatura di progetto invernale') + riq(`${n1.format(c.t[6])} °C`, 'media di luglio: scalda i moduli') + riq(`${n0.format(G.tettoNeve(c, incl) * 100)} kg/m²`, `neve sul tetto a ${n0.format(incl)}°, zona ${nv.zona}, ${n0.format(c.quota)} m${nv.fuori ? '. Oltre 1.500 m serve uno studio locale' : ''}`);
    const asp = this.val('az', 0, 360) - 180, u = `https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?lat=${c.lat}&lon=${c.lon}&peakpower=1&loss=14&angle=${incl}&aspect=${asp}&outputformat=json&browser=1`;
    $('pvgis-l').innerHTML = calore ? '' : `${new Date() < new Date(2027, 0, 4) ? 'PVGIS risulta fuori servizio fino al 3 gennaio 2027. Quando torna, ' : 'Per il valore ufficiale '}scarica il ${L(u, 'file PVGIS per ' + c.nome)} e caricalo in “Impianto fotovoltaico”: prende il posto della stima. Il collegamento contiene solo le coordinate del comune, non il tuo indirizzo.`;
  }
  manVista() {
    const R = this.ris, m = R.man, s = this.s, $ = id => this.$(id), q = R.risparmioImpianto > 0 ? m.media / R.risparmioImpianto : null;
    $('t-man').textContent = `Mantenere l’impianto costa ${eur(m.media)} l’anno`;
    $('p-man').textContent = `Media su 25 anni, cambio dell’inverter compreso${q != null ? `: è il ${pct(q)} dei ${eur(R.risparmioImpianto)} che i pannelli ti fanno risparmiare ogni anno senza batteria` : ''}. ` + (R.es ? (s.manConta ? 'La metto tutta a carico dell’intervento, come hai scelto.' : `La paghi con o senza l’intervento, quindi il rientro in alto non la comprende. Mettendola tutta a suo carico: ${R.conMan.rientro == null ? 'non rientri in 25 anni' : anniT(R.conMan.rientro)}.`) + (m.inverterAnni[0] <= 2 ? ` L’inverter ha ormai superato i ${this.val('vitaInv', 5, 25) - 2} anni: metto il cambio subito.` : '') : 'È già nel rientro in alto.');
    $('man-t').innerHTML = '<thead><tr><th>Voce</th><th>Primo anno</th><th>In 25 anni</th></tr></thead><tbody>' + (s.manTot !== '' ? `<tr><td>Contratto annuo<small>tutto compreso</small></td><td data-l="Primo anno">${eur(m.primo)}</td><td data-l="In 25 anni">${eur(m.primo * 25)}</td></tr>` : m.voci.map(x => { const t = x.id === 'guasti' ? m.totale - m.inverterAnni.length * m.inverter - 25 * m.voci.slice(0, 3).reduce((a, y) => a + y.anno, 0) : x.anno * 25; return `<tr><td>${x.nome}<small>${x.nota}</small></td><td data-l="Primo anno">${eur(x.anno)}</td><td data-l="In 25 anni">${eur(t)}</td></tr>`; }).join(''))
      + `<tr><td>Usura dell’inverter<small>${m.inverterAnni.length ? 'cambio ' + m.inverterAnni.map(t => t === 1 ? 'il primo anno' : `dopo ${t} anni`).join(' e ') : 'nessun cambio in 25 anni'}</small></td><td data-l="Primo anno">${eur(m.inverterAnni.includes(1) ? m.inverter : 0)}</td><td data-l="In 25 anni">${eur(m.inverterAnni.length * m.inverter)}</td></tr><tr class="scelta"><td>Totale</td><td data-l="Primo anno">${eur(m.primo + (m.inverterAnni.includes(1) ? m.inverter : 0))}</td><td data-l="In 25 anni">${eur(m.totale)}</td></tr></tbody>`;
  }
  modVista() {
    const x = this.ris.mod, $ = id => this.$(id); $('s-mod').hidden = !x; if (!x) return;
    const b = x.migliore, c = this.luogo, lim = x.stretto;
    if (!b) { $('t-mod').textContent = lim ? 'Su questa superficie non entra nemmeno un modulo' : 'Nessuno di questi moduli regge la neve prevista'; $('p-mod').textContent = lim ? 'Controlla la superficie di tetto utile.' : 'Servono moduli o fissaggi per carichi più alti: sentine il produttore.'; }
    else {
      const altri = x.righe.filter(y => y !== b && y.reggeNeve && y.n > 0), g = y => lim ? y.netto : y.netto / y.kwp * b.kwp, dopo = altri[0], ultimo = altri[altri.length - 1], gar = y => parseInt(y.gar, 10), lunga = altri.filter(y => gar(y) > gar(b)).sort((p, q) => g(q) - g(p))[0];
      $('t-mod').textContent = `Per ${c.nome} conviene ${b.nome}`;
      $('p-mod').textContent = `${lim ? 'Su questo tetto' : 'A parità di potenza'} è quello che lascia più guadagno in 25 anni` + (dopo ? `: ${eur(g(b) - g(dopo))} più di ${dopo.nome}${g(b) - g(dopo) < 150 ? ', cioè sono quasi alla pari' : ''}${ultimo !== dopo ? `, e ${eur(g(b) - g(ultimo))} più di ${ultimo.nome}` : ''}` : '') + '. ' + (lunga && g(b) - g(lunga) < 300 ? `Per ${eur(g(b) - g(lunga))} in meno, ${lunga.nome} dà ${gar(lunga)} anni di garanzia sul prodotto invece di ${gar(b)}: è l’alternativa più prudente. ` : '') + (x.tCella > 38 ? `Qui i moduli lavorano in media a ${n0.format(x.tCella)} °C, quindi un coefficiente di temperatura basso aiuta. ` : `Qui i moduli lavorano in media a ${n0.format(x.tCella)} °C: il caldo pesa poco. `) + `La differenza di resa tra il migliore e il peggiore è solo ${n1.format((Math.max(...x.righe.map(y => y.resa)) / Math.min(...x.righe.map(y => y.resa)) - 1) * 100)}%: decide soprattutto il prezzo.`;
    }
    $('mod-t').innerHTML = '<thead><tr><th>Modulo</th><th>Efficienza</th><th>Per ogni °C</th><th>Resa qui</th><th>Moduli</th><th>Costo</th><th>Garanzia</th><th></th></tr></thead><tbody>' + x.righe.map(y => `<tr class="${y === b ? 'scelta' : ''}"><td>${y.nome}<small>${y.tec}; durata: ${y.pvel}${y.reggeNeve ? '' : `; <span class="no">neve oltre i ${n0.format(y.portata * 100)} kg/m² ammessi</span>`}</small></td><td data-l="Efficienza">${n1.format(y.eff)}%</td><td data-l="Per ogni °C">−${n3.format(-y.gP)}%</td><td data-l="Resa qui">${n0.format(y.resa)} kWh/kWp</td><td data-l="Moduli">${y.n}, ${n3.format(y.kwp)} kWp</td><td data-l="Costo">${eur(y.costo)}</td><td data-l="Garanzia">${y.gar} anni</td><td data-l="Computo"><button type="button" class="bott mini" data-m="${y.id}">Usa</button></td></tr>`).join('') + '</tbody>';
    if (!$('mod-n').textContent.includes('ora nel computo') || this.s.pz.modulo == null) $('mod-n').textContent = 'Durata: prove Kiwa PVEL 2026. Garanzia: prodotto / potenza. Costo: soli moduli, con ricarico e IVA. I prezzi di Jinko e REC sono indicativi. Non ho usato i test di resa sul campo: li pagano i produttori e si contraddicono (dal +2,4% per i contatti posteriori al +5% per i TOPCon). Neve: verifica semplice con coefficiente 1,5; il vento lo verifica il progettista.';
  }
  mostra() {
    this.luogoVista(); if (this.s.modo === 'calore') return TV.mostra(this, this.ris.calore, { eur, pct, kwh, anniT, n0, n1, n3, nomeC });
    const R = this.ris, v = R.v, s = this.s, $ = id => this.$(id), T = (id, t) => $(id).textContent = t;
    const zero = v.investimento <= 0;
    $('frase').innerHTML = (zero ? (v.risparmioAnno1 > 1 ? `Senza spendere risparmi ${eur(v.risparmioAnno1)} l’anno` : 'Nessun investimento da valutare') : v.rientro == null ? `Investi ${eur(v.investimento)}: in 25 anni non rientri` : `Investi ${eur(v.investimento)}, rientri in ${anniT(v.rientro)}`)
      + `<small>${zero ? 'Scegli un intervento con un costo per vedere il rientro.' : `Prudente: ${anniT(R.prud.rientro)}. Con l’energia a ${s.prezzoModo === 'fasce' ? n3.format(R.prezzi.f1) + ' / ' + n3.format(R.prezzi.f23) : n3.format(R.prezzi.acquisto)} €/kWh oggi${{ tendenza: ', poi lungo la crescita dal 1995', fermo: ' e per sempre', inflazione: ', poi al livello 2025 più inflazione', basso: ', poi prezzi bassi', alto: ', poi prezzi alti', mano: `, poi ${n1.format(this.val('aumento', -10, 15))}% in più l’anno` }[s.prezzoFut]}${s.preventivo > 0 ? '' : s.costoModo === 'computo' && !R.es ? ' e il computo qui sotto' : ' e costi stimati'}. ${R.nonEntra ? `<b>${R.max ? `Sul tetto c’è posto per ${n0.format(R.max)} ${R.max === 1 ? 'modulo' : 'moduli'}, non per ${n0.format(R.nOra)}.` : 'Con le misure scritte sul tetto non entra nessun modulo.'}</b> ` : ''}${this.val('contributo') > 0 ? 'Contributo già tolto. ' : ''}${R.es ? `A parte, mantenere l’impianto costa ${eur(R.man.media)} l’anno.` : 'Manutenzione compresa.'}`}</small>`;
    const eff = v.dopo.efficienzaReale;
    $('cifre').innerHTML = [[eur(v.risparmioAnno1), 'risparmio il primo anno'], [eur(v.van), 'guadagno in 25 anni, attualizzato al 3%'], [pct(v.dopo.autosufficienza), 'del consumo coperto dal sole'], [eff == null ? 'nessuna' : pct(eff), eff == null ? 'batteria' : 'resa reale della batteria']].map(([b, t]) => `<div><b>${b}</b>${t}</div>`).join('');
    T('t-cum', zero ? 'Nessuna spesa da recuperare' : v.rientro == null ? 'La spesa non si recupera in 25 anni' : `${[8, 11].includes(Math.ceil(v.rientro)) ? 'Dall’' : 'Dal '}${Math.ceil(v.rientro)}° anno guadagni`);
    const det = v.detrazioneAnnua;
    T('p-cum', `Il primo anno contano ${eur(v.risparmioAnno1)} di bolletta in meno${det > 0 ? ` e, per 10 anni, ${eur(det)} di detrazione l’anno` : ''}.` + (v.detrazionePersa > 1 ? ` Perdi ${eur(v.detrazionePersa)} di detrazione perché l’IRPEF non basta.` : '') + (v.vitaBatteria && v.vitaBatteria < 25 && R.usaB && R.bat ? ` Nel conto c’è anche una nuova batteria ogni ${v.vitaBatteria} anni.` : '') + (v.rientro > 0 && v.rientroStabile !== v.rientro ? (v.rientroStabile == null ? ' Attenzione: ricomprando la batteria il saldo torna sotto zero e a 25 anni sei in perdita.' : ` Attenzione: una sostituzione riporta il saldo sotto zero; il pareggio definitivo arriva dopo ${anniT(v.rientroStabile)}.`) : ''));
    this.computoVista(); this.manVista(); this.modVista(); this.altVista(); this.terziVista(); this.tettoVista();
    /* tecnologie */
    const righe = R.tec.map(x => {
      const no = x.k === 'no'; if (no && R.es) return '';
      const sr = no ? '' : x.solo.rientro == null ? '<span class="no">non rientra</span>' : `<span class="si">${anniT(x.solo.rientro)}</span>`;
      return `<tr class="${x.k === s.tec ? 'scelta' : ''}"><td>${no ? 'Senza batteria' : M.BATTERIE[x.k].breve}${x.b ? `<small>${n0.format(x.b.eurKWh)} €/kWh, vita ${x.v.vitaBatteria ?? x.solo.vitaBatteria} anni</small>` : ''}</td><td data-l="Investimento">${eur(x.v.investimento)}</td><td data-l="Risparmio l’anno">${eur(x.v.risparmioAnno1)}</td><td data-l="Consumo coperto">${pct(x.v.dopo.autosufficienza)}</td><td data-l="Resa reale">${no ? '–' : pct(x.v.dopo.efficienzaReale)}</td>${R.es ? '' : `<td data-l="Rientro impianto">${anniT(x.v.rientro)}</td>`}<td data-l="Rientro sola batteria">${no ? '–' : sr}</td></tr>`;
    }).join('');
    $('tec-t').innerHTML = `<thead><tr><th>Con ${n1.format(R.capC)} kWh</th><th>Investimento</th><th>Risparmio l’anno</th><th>Consumo coperto</th><th>Resa reale</th>${R.es ? '' : '<th>Rientro impianto</th>'}<th>Rientro sola batteria</th></tr></thead><tbody>${righe}</tbody>`;
    const ok = R.tec.filter(x => x.b && x.solo.rientro != null).sort((a, b) => a.solo.rientro - b.solo.rientro);
    T('p-tec', ok.length ? `A questi costi la batteria che si ripaga prima è ${M.BATTERIE[ok[0].k].breve}, in ${anniT(ok[0].solo.rientro)}.` : 'A questi costi e prezzi nessuna batteria si ripaga da sola prima di esaurirsi.');
    /* taglie */
    const mx = Math.max(1, ...R.taglie.map(x => x.v.risparmioAnno1)), buone = R.taglie.filter(x => x.v.rientro != null).sort((a, b) => a.v.rientro - b.v.rientro);
    T('t-taglia', buone.length ? `La taglia che rientra prima è ${n1.format(buone[0].c)} kWh` : 'Nessuna taglia si ripaga da sola');
    $('taglie').innerHTML = R.taglie.map(x => `<div class="riga ${x.c === R.capC && s.tec !== 'no' ? 'scelta' : ''}"><span>${n1.format(x.c)} kWh</span><span class="b" style="width:${Math.max(0, x.v.risparmioAnno1) / mx * 100}%"></span><span>${eur(x.v.risparmioAnno1)}/anno, ${x.v.rientro == null ? '<span class="no">non rientra</span>' : anniT(x.v.rientro)}</span></div>`).join('');
    /* prezzi */
    const conB = R.bat && R.usaB;
    this.prezzoVista(zero, conB);
    T('t-mesi', `Il sole copre il ${pct(v.dopo.autosufficienza)} dei consumi, ma non d’inverno`);
    this.anniVista(zero); this.autVista();
    if (R.es) {
      const d = R.diag;
      T('t-diag', d.indice == null ? 'Il tuo impianto rende quanto dovrebbe?' : `Il tuo impianto rende il ${pct(d.indice)} dell’atteso`);
      $('segnali').innerHTML = d.segnali.map(x => `<div class="segn"><h3>${x.titolo}</h3><p>${x.testo}</p></div>`).join('') + (d.persa > 0 && d.indice < .95 ? `<p>Nei mesi letti mancano ${kwh(d.persa)}.</p>` : '');
      const nomi = { batteria: R.bat ? `Batteria ${R.bat.breve} da ${n1.format(R.bat.nom)} kWh` : 'Batteria (non scelta)', recupero: R.persa > 0 ? `Recuperare ${n0.format(this.val('recupero', 0, 100))}% della perdita` : 'Recuperare la resa (inserisci le letture)', sposta: `Spostare ${n1.format(R.q)} kWh al giorno a mezzogiorno`, tutto: 'Tutti insieme' };
      $('t-int').innerHTML = '<thead><tr><th>Intervento</th><th>Spesa</th><th>Risparmio l’anno</th><th>Rientro</th></tr></thead><tbody>' + R.interventi.slice().sort((a, b) => (a.v.rientro ?? 99) - (b.v.rientro ?? 99) || b.v.risparmioAnno1 - a.v.risparmioAnno1).map(({ t, v: w }) => `<tr class="${t === s.interv ? 'scelta' : ''}"><td>${nomi[t]}</td><td data-l="Spesa">${eur(w.investimento)}</td><td data-l="Risparmio l’anno">${eur(w.risparmioAnno1)}</td><td data-l="Rientro">${w.risparmioAnno1 < 1 ? '–' : w.investimento <= 0 ? 'subito' : anniT(w.rientro)}</td></tr>`).join('') + '</tbody>';
    }
    this.grafici();
  }
  prezzoVista(zero, conB) {
    const R = this.ris, s = this.s, $ = id => this.$(id), T = (id, x) => $(id).textContent = x, P = R.proj, e = R.esiti; $('s-prezzo').hidden = !P; if (!P) return;
    const su = P.sopra; T('t-prezzo', `Dal 1995 l’elettricità è cresciuta del ${n1.format(PZ.MOD.crescita * 100)}% l’anno`);
    T('p-prezzo', (Math.abs(su) < .05 ? 'Il tuo prezzo è in linea con questa crescita.' : `Il prezzo che paghi oggi è il ${pct(Math.abs(su))} ${su > 0 ? 'sopra' : 'sotto'} questa linea. In passato distanze così si sono riassorbite in un paio d’anni: per questo la proiezione prima ${su > 0 ? 'scende' : 'sale'}, poi riprende a crescere.`));
    $('l-prezzo').innerHTML = '<span style="--c:var(--s1)">Prezzi veri, poi la tendenza (tratteggiata)</span><span style="--c:color-mix(in srgb,var(--s1) 25%,transparent)">Tra futuri bassi e alti</span><span style="--c:var(--s2)">Solo inflazione</span><span style="--c:var(--grigio)">Fermo a oggi</span>';
    $('prezzi-t').innerHTML = `<thead><tr><th>Se il prezzo…</th><th>Media in 25 anni</th><th>Rientro</th><th>Dopo 25 anni</th>${conB ? '<th>Rientro sola batteria</th>' : ''}</tr></thead><tbody>` + R.scen.map(x => { const f = x.v.cumulato[25]; return `<tr class="${x.k === s.prezzoFut ? 'scelta' : ''}"><td>${x.t}</td><td data-l="Media in 25 anni">${n3.format(x.medio)} €/kWh</td><td data-l="Rientro">${zero ? '–' : anniT(x.v.rientro)}</td><td data-l="Dopo 25 anni">${zero ? '–' : `<span><span class="${f >= 0 ? 'si' : 'no'}">${f >= 0 ? 'guadagni' : 'perdi'}</span> ${eur(Math.abs(f))}</span>`}</td>${conB ? `<td data-l="Sola batteria">${x.solo.rientro == null ? '<span class="no">non rientra</span>' : anniT(x.solo.rientro)}</td>` : ''}</tr>`; }).join('') + '</tbody>';
    T('n-prezzo', !e ? '' : `Ho ripetuto il conto su ${n0.format(P.futuri.length)} futuri, rimescolando gli sbalzi veri degli ultimi 31 anni attorno alla stessa crescita: in ${e.quota > .99 ? 'più di 99' : e.quota < .01 ? 'meno di 1' : n0.format(e.quota * 100)} ${e.quota < .01 ? 'caso' : 'casi'} su 100 dopo 25 anni la spesa è recuperata.${e.mezzo == null ? '' : ` Il rientro di mezzo è ${anniT(e.mezzo)}${e.presto != null ? `; in 8 casi su 10 sta tra ${n1.format(e.presto)} anni e ${e.tardi == null ? 'oltre 25' : n1.format(e.tardi) + ' anni'}` : ''}.`} Vale solo se i prossimi anni somigliano ai passati: se il prezzo crescesse solo come l’inflazione, guarda la seconda riga.`);
    const h = Object.entries(PZ.STORIA); $('storico-t').innerHTML = '<thead><tr><th>Anno</th><th>€/kWh</th><th>Sull’anno prima</th></tr></thead><tbody>' + h.map(([a, x], i) => `<tr><td>${a}</td><td>${n3.format(x / 100)}</td><td>${i && +h[i - 1][0] === a - 1 ? (x >= h[i - 1][1] ? '+' : '−') + n1.format(Math.abs(x / h[i - 1][1] - 1) * 100) + '%' : '–'}</td></tr>`).join('') + '</tbody>';
  }
  /* somme da oggi: quanto si spende in energia senza l'intervento e con, tutto compreso */
  somme() {
    const v = this.ris.v, senza = [0], con = [v.investimento]; v.dettaglio.forEach((d, i) => { senza.push(senza[i] + d.senza); con.push(con[i] + d.con - d.detrazione + d.manutenzione + d.sostituzioni + d.tassa); }); return { senza, con };
  }
  anniVista(zero) {
    const R = this.ris, v = R.v, s = this.s, $ = id => this.$(id), T = (id, x) => $(id).textContent = x, { senza, con } = this.somme(), n = senza.length - 1, g = senza[n] - con[n], tot = k => v.dettaglio.reduce((a, d) => a + d[k], 0), es = R.es, chi = es ? 'l’intervento' : 'il fotovoltaico';
    T('t-anni', zero ? 'I conti anno per anno' : g < 0 ? `In 25 anni ${chi} ti costa ${eur(-g)} in più: non conviene` : v.van < 0 ? `In 25 anni risparmi ${eur(g)}, ma conviene poco` : `In 25 anni ${chi} ti fa risparmiare ${eur(g)}: conviene`);
    T('p-anni', `${es ? 'Lasciando tutto com’è' : 'Senza impianto'} spendi ${eur(senza[n])} di energia. ${es ? 'Con l’intervento' : 'Con l’impianto'} ne spendi ${eur(con[n])}, tutto compreso: ${eur(v.investimento)} di acquisto, ${eur(tot('con'))} di bollette al netto dell’energia ceduta, ${es && !s.manConta ? '' : `${eur(tot('manutenzione'))} di manutenzione, `}${eur(tot('sostituzioni'))} di ricambi${tot('tassa') > 0 ? `, ${eur(tot('tassa'))} di tassa ipotizzata` : ''}${tot('detrazione') > 0 ? `, meno ${eur(tot('detrazione'))} di detrazione` : ''}.${!zero && g >= 0 && v.van < 0 ? ' Gli stessi soldi investiti al 3% l’anno renderebbero di più.' : ''} ${es && !s.manConta ? 'Quote fisse della bolletta e manutenzione non ci sono: le paghi' : 'Le quote fisse della bolletta non ci sono: le paghi'} in ogni caso.`);
    $('l-anni').innerHTML = `<span style="--c:var(--grigio)">${es ? 'Spesa lasciando tutto com’è' : 'Spesa senza impianto'}</span><span style="--c:var(--s1)">Spesa ${es ? 'con l’intervento' : 'con l’impianto'}, tutto compreso</span><span style="--c:color-mix(in srgb,var(--male) 30%,transparent)">Finora ci perdi</span><span style="--c:color-mix(in srgb,var(--bene) 30%,transparent)">Finora ci guadagni</span>`;
    const a = R.senzaTassa, b = R.conTassa, k = s.tassa === 'no' ? PZ.TASSE.oneri : s.tassa === 'mano' ? this.val('tassaKwh', 0, 1) : PZ.TASSE[s.tassa], da = n0.format(this.val('tassaDa', 2026, 2055)).replace('.', '');
    T('n-tassa', zero ? '' : `${s.tassa === 'no' ? 'E se tassassero l’energia che ti produci? Oggi non paga accisa né oneri di sistema' : 'La tassa che hai scelto è un’ipotesi'}: con ${n3.format(k)} €/kWh dal ${da} ${a.rientro == null ? 'continui a non rientrare' : b.rientro == null ? `non rientri più (senza tassa: ${anniT(a.rientro)})` : `il rientro passa da ${anniT(a.rientro)} a ${anniT(b.rientro)}`} e dopo 25 anni hai ${eur(a.cumulato[25] - b.cumulato[25])} in meno.`);
    $('anni-t').innerHTML = `<thead><tr><th>Anno</th><th>${es ? 'Com’è' : 'Senza'}</th><th>Con</th><th>Detrazione</th><th>Spese${tot('tassa') > 0 ? ' e tassa' : ''}</th><th>Totale da inizio</th></tr></thead><tbody>` + v.dettaglio.map((d, i) => `<tr><td>${R.primo + i}</td><td>${eur(d.senza)}</td><td>${eur(d.con)}</td><td>${eur(d.detrazione)}</td><td>${eur(d.manutenzione + d.sostituzioni + d.tassa)}</td><td>${eur(v.cumulato[i + 1])}</td></tr>`).join('') + '</tbody>';
  }
  autVista() {
    const R = this.ris, a = R.aut, $ = id => this.$(id), T = (id, x) => $(id).textContent = x; $('s-aut').hidden = !a; if (!a) return;
    const m = x => n0.format(x) + ' m²', md = x => `${n0.format(x)} ${x === 1 ? 'modulo' : 'moduli'}`, [pari, , quattro] = a.righe, T2 = a.righe.filter(x => x.tipo.endsWith('T')), nome = x => ({ pareggio: 'Produci in un anno quanto consumi', isola: `Senza rete, batteria da ${n0.format(x.cap)} kWh`, pareggioT: 'In un anno, scaldando anche casa e acqua con la pompa di calore', isolaT: `Senza rete e con la pompa di calore, batteria da ${n0.format(x.cap)} kWh` })[x.tipo];
    T('t-aut', quattro.n == null ? `Per pareggiare i consumi bastano ${m(pari.m2)} di pannelli` : `Per vivere senza rete servono circa ${m(quattro.m2)} di pannelli e ${n0.format(quattro.cap)} kWh di batteria`);
    T('p-aut', `Per produrre in un anno i ${kwh(a.anno)} che consumi bastano ${m(pari.m2)}, ma di notte e d’inverno useresti ancora la rete. Senza rete decide dicembre: serve molta più superficie, e più la batteria è piccola più ne serve.${a.max == null ? ' Scrivi le misure del tetto per confrontarla con lo spazio che hai.' : ` ${a.dis ? 'Sul tetto che hai disegnato ci sono' : 'Sul tetto hai posto per'} ${md(a.max)}, ${m(a.max * a.mod)}${a.max >= pari.n ? '' : ': non basta nemmeno per il pareggio'}.`}`);
    const righe = [...(a.max != null && !a.dis ? [{ t: 'Spazio che hai sul tetto', n: a.max, m2: a.max * a.mod, c: '--grigio' }] : []), { t: 'Impianto che stai valutando', n: a.n, m2: a.n * a.mod, c: '--grigio' }, ...a.righe.map(x => ({ ...x, t: nome(x), c: x.tipo.startsWith('isola') ? '--s1' : '--s2' }))], mx = Math.max(...righe.map(x => x.m2 || 0));
    $('aut').innerHTML = righe.map(x => `<div class="riga sup"><span>${x.t}</span><span>${x.n == null ? '<span class="no">non basta nessuna superficie ragionevole</span>' : `<b>${m(x.m2)}</b> · ${md(x.n)}${x.C ? ` · ${eur(Math.round(x.C / 100) * 100)}` : ''}`}</span><span class="b" style="background:var(${x.c});width:${(x.m2 || 0) / mx * 100}%"></span></div>`).join('');
    T('n-aut', `Moduli da ${n0.format(a.wp)} W con l’inclinazione e l’orientamento che hai scelto. “Senza rete” vuol dire coprire il 99% dei consumi in un anno di meteo tipico: un inverno peggiore chiede di più, o un generatore di riserva. Spesa indicativa: ${n0.format(this.val('eurKwp'))} €/kWp più la batteria.${T2.length ? ` Con la pompa di calore il consumo sale a ${kwh(a.annoT)}, stimati sulla casa descritta in “Riscaldamento”: controllala lì.` : ''}`);
  }
  confronto(box) {
    const R = this.ris, { senza, con } = this.somme(), N = senza.length - 1, W = Math.max(280, box.clientWidth), H = 330, sx = 62, dx = 26, su = 26, giu = 30, tutti = [...senza, ...con, 0], st = this.scala(Math.max(...tutti) - Math.min(...tutti) || 1), y0 = Math.floor(Math.min(...tutti) / st) * st, y1 = Math.max(st, Math.ceil(Math.max(...tutti) / st) * st);
    const X = t => sx + t / N * (W - sx - dx), Y = q => su + (y1 - q) / (y1 - y0) * (H - su - giu), P = (t, q) => X(t).toFixed(1) + ' ' + Y(q).toFixed(1), linea = z => z.map((q, t) => (t ? 'L' : 'M') + P(t, q)).join('');
    let g = ''; for (let q = y0; q <= y1 + 1e-6; q += st) g += `<line x1="${sx}" x2="${W - dx}" y1="${Y(q)}" y2="${Y(q)}" stroke="var(--${Math.abs(q) < 1e-6 ? 'ink' : 'riga'})"/><text x="${sx - 8}" y="${Y(q) + 4}" text-anchor="end">${n0.format(q)}</text>`;
    for (let t = 0; t <= N; t += 5) g += `<text x="${X(t)}" y="${H - 8}" text-anchor="middle">${t === 0 ? 'oggi' : t + ' anni'}</text>`;
    const zone = ['', '']; for (let t = 0; t < N; t++) { const a = senza[t] - con[t], b = senza[t + 1] - con[t + 1], z = (i, da, a1) => { zone[i] += `M${P(da[0], da[1])}L${P(a1[0], a1[1])}L${P(a1[0], a1[2])}L${P(da[0], da[2])}Z`; }; if (a * b >= 0) z(a + b >= 0 ? 1 : 0, [t, senza[t], con[t]], [t + 1, senza[t + 1], con[t + 1]]); else { const k = a / (a - b), q = senza[t] + k * (senza[t + 1] - senza[t]); z(a >= 0 ? 1 : 0, [t, senza[t], con[t]], [t + k, q, q]); z(b >= 0 ? 1 : 0, [t + k, q, q], [t + 1, senza[t + 1], con[t + 1]]); } }
    const r = R.v.rientro, qr = r > 0 ? senza[Math.floor(r)] + (r % 1) * ((senza[Math.floor(r) + 1] ?? senza[N]) - senza[Math.floor(r)]) : 0, sopra = senza[N] >= con[N], ys = Y(senza[N]), yc = Y(con[N]), sotto = z => Math.max(Y(z[N]), Y(z[Math.floor(N * (1 - 100 / (W - sx - dx)))])) + 18, e1 = sopra ? ys - 8 : sotto(senza), e2 = sopra ? sotto(con) : yc - 8, rs = R.v.rientroStabile, qs = rs != null && r != null && rs - r > .5 ? senza[Math.floor(rs)] + (rs % 1) * ((senza[Math.floor(rs) + 1] ?? senza[N]) - senza[Math.floor(rs)]) : null, des = X(r || 0) > W * .55;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Spesa per l’energia sommata da oggi, con e senza ${R.es ? 'intervento' : 'impianto'}">${g}<text x="${sx - 8}" y="12" text-anchor="end">€</text><path d="${linea(senza)}L${P(N, 0)}L${P(0, 0)}Z" fill="var(--grigio)" opacity=".28"/><path d="${zone[0]}" fill="var(--male)" opacity=".26"/><path d="${zone[1]}" fill="var(--bene)" opacity=".26"/><path d="${linea(senza)}" fill="none" stroke="var(--grigio)" stroke-width="2.5"/><path d="${linea(con)}" fill="none" stroke="var(--s1)" stroke-width="2.5"/><text class="f" x="${W - dx}" y="${e1}" text-anchor="end">senza: ${eur(senza[N])}</text><text class="f" x="${W - dx}" y="${e2}" text-anchor="end">con: ${eur(con[N])}</text>${r > 0 ? `<circle cx="${X(r)}" cy="${Y(qr)}" r="6" fill="var(--s1)" stroke="var(--bg)" stroke-width="2"/><text class="f" x="${X(r) + (des ? -12 : 10)}" y="${Y(qr) + (des ? -10 : 22)}" text-anchor="${des ? 'end' : 'start'}">pari dopo ${anniT(r)}</text>` : ''}${qs != null ? `<circle cx="${X(rs)}" cy="${Y(qs)}" r="6" fill="var(--s1)" stroke="var(--bg)" stroke-width="2"/><text class="f" x="${Math.min(X(rs), W - 80)}" y="${X(rs) > W - dx - 190 && Math.abs(Y(qs) + 36 - e2) < 20 ? e2 + 20 : Y(qs) + 36}" text-anchor="middle">definitivo ${anniT(rs)}</text>` : ''}<line id="cr" y1="${su}" y2="${H - giu}" stroke="var(--ink2)" visibility="hidden"/></svg><div class="sugg"></div>`;
    this.passa(box, t => X(t), sx, W - sx - dx, N, t => [Y(Math.max(senza[t], con[t])), `<b>${t ? `Dopo ${t} ${t === 1 ? 'anno' : 'anni'}` : 'Oggi'}</b><br>Senza: ${eur(senza[t])}<br>Con: ${eur(con[t])}<br>${senza[t] >= con[t] ? 'Ci guadagni' : 'Ci perdi'} ${eur(Math.abs(senza[t] - con[t]))}`]);
  }
  passa(box, X, sx, larg, N, dati) {
    const cr = box.querySelector('#cr'); box.onpointermove = e => { const t = Math.round((e.clientX - box.getBoundingClientRect().left - sx) / larg * N), d = t >= 0 && t <= N ? dati(t) : null; if (!d) return box.onpointerleave(); cr.setAttribute('x1', X(t)); cr.setAttribute('x2', X(t)); cr.setAttribute('visibility', 'visible'); this.sugg(box, X(t), ...d); };
    box.onpointerleave = () => { cr.setAttribute('visibility', 'hidden'); this.sugg(box); };
  }
  storico(box) {
    const R = this.ris, p = R.proj, F = PZ.FISSO, h = Object.entries(PZ.STORIA).map(([a, x]) => [+a + .5, x / 100]).filter(x => x[0] < R.adesso), ora = [R.adesso, R.pOggi + F], fut = k => p[k].map((x, i) => [R.adesso + i + .5, x + F]), a0 = PZ.MOD.primo, a1 = Math.ceil(R.adesso + p.tendenza.length), W = Math.max(280, box.clientWidth), H = 300, sx = 46, dx = 14, su = 26, giu = 28, alto = fut('alto'), basso = fut('basso'), ten = fut('tendenza'), inf = fut('inflazione'), hi = Math.max(ora[1], ...h.map(x => x[1]), ...alto.map(x => x[1])), st = [.05, .1, .2, .25, .5, 1, 2].find(k => k * 6 >= hi) || 5, y1 = Math.ceil(hi / st) * st;
    const X = a => sx + (a - a0) / (a1 - a0) * (W - sx - dx), Y = q => su + (y1 - q) / y1 * (H - su - giu), pt = (z, m = 'M') => z.map((x, i) => (i ? 'L' : m) + X(x[0]).toFixed(1) + ' ' + Y(x[1]).toFixed(1)).join('');
    let g = ''; for (let q = 0; q <= y1 + 1e-6; q += st) g += `<line x1="${sx}" x2="${W - dx}" y1="${Y(q)}" y2="${Y(q)}" stroke="var(--${q ? 'riga' : 'ink'})"/><text x="${sx - 8}" y="${Y(q) + 4}" text-anchor="end">${n2.format(q)}</text>`;
    for (let a = 2000; a <= a1; a += W < 520 ? 20 : 10) g += `<text x="${X(a)}" y="${H - 6}" text-anchor="middle">${a}</text>`;
    const picco = h.reduce((a, b) => b[1] > a[1] ? b : a), fine = ten[ten.length - 1];
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Prezzo dell’elettricità dal 1995 e proiezione">${g}<text x="0" y="12">€/kWh</text><path d="${pt([ora, ...alto])}${pt([...basso].reverse(), 'L')}Z" fill="var(--s1)" opacity=".18"/><path d="${pt([ora, [a1, ora[1]]])}" fill="none" stroke="var(--grigio)" stroke-width="2" stroke-dasharray="2 4"/><path d="${pt([...h, ora])}" fill="none" stroke="var(--s1)" stroke-width="2.5"/><path d="${pt([ora, ...ten])}" fill="none" stroke="var(--s1)" stroke-width="2.5" stroke-dasharray="6 5"/><path d="${pt([ora, ...inf])}" fill="none" stroke="var(--s2)" stroke-width="2" stroke-dasharray="6 5"/><circle cx="${X(ora[0])}" cy="${Y(ora[1])}" r="5" fill="var(--s1)" stroke="var(--bg)" stroke-width="2"/><text class="f" x="${X(ora[0])}" y="${Y(ora[1]) - 12}" text-anchor="${Math.abs(X(picco[0]) - X(ora[0])) < 90 ? 'start' : 'middle'}">oggi ${n2.format(ora[1])}</text>${W > 520 ? `<text x="${X(picco[0])}" y="${Y(picco[1]) - 8}" text-anchor="middle">${Math.floor(picco[0])}: ${n2.format(picco[1])}</text>` : ''}<text class="f" x="${W - dx}" y="${Y(fine[1]) - 10}" text-anchor="end">${n2.format(fine[1])}</text><text class="f" x="${W - dx}" y="${Y(inf[inf.length - 1][1]) - 8}" text-anchor="end">${n2.format(inf[inf.length - 1][1])}</text><line id="cr" y1="${su}" y2="${H - giu}" stroke="var(--ink2)" visibility="hidden"/></svg><div class="sugg"></div>`;
    this.passa(box, t => X(a0 + t + .5), sx, W - sx - dx, a1 - a0, t => { const a = a0 + t, x = h.find(z => Math.floor(z[0]) === a); if (x) return [Y(x[1]), `<b>${a}</b><br>${n3.format(x[1])} €/kWh`]; const i = ten.findIndex(z => Math.floor(z[0]) === a); return i < 0 ? null : [Y(alto[i][1]), `<b>${a}, stima</b><br>Tendenza: ${n2.format(ten[i][1])} €/kWh<br>Futuri: da ${n2.format(basso[i][1])} a ${n2.format(alto[i][1])}<br>Solo inflazione: ${n2.format(inf[i][1])}`]; });
  }
  ris0(t) { return (t.a.fuori.size + (t.b ? t.b.fuori.size : 0)) * this.opz('mAlt', 1.762, .5, 3) * this.opz('mLarg', 1.134, .3, 2); }
  tettoVista() {
    const R = this.ris, t = R.tetto, s = this.s, $ = id => this.$(id), T = (id, x) => $(id).textContent = x, wp = this.opz('wp', 450, 100, 800), kw = n => n3.format(n * wp / 1000) + ' kWp', md = n => `${n0.format(n)} ${n === 1 ? 'modulo' : 'moduli'}`, ent = (n, c = '') => n < 1 ? 'non entra nessun modulo' : `${n === 1 ? 'entra' : 'entrano'} ${c}${md(n)}`;
    $('s-dis').hidden = R.es; $('s-tetto').hidden = R.es || !!R.dis; if (!R.es) this.dz.segui(); if (R.es || R.dis) return; const via = t ? t.a.fuori.size + (t.b ? t.b.fuori.size : 0) : 0;
    $('tettousa').hidden = !t || !t.n || t.manca2 || (t.n === R.nOra && !R.dividi); $('tettotutti').hidden = !via; $('b-quanti').hidden = R.quanti.length < 2;
    if (!t) {
      $('tetto-d').innerHTML = ''; T('t-tetto', R.max == null ? 'Quanti moduli entrano sul tuo tetto?' : R.nonEntra ? `Lo spazio non basta: ${ent(R.max, 'circa ')}` : `Lo spazio basta: ${ent(R.max, 'circa ')}`);
      T('p-tetto', R.max == null ? `Servono due misure, larghezza e profondità della falda: scrivile in “Spazio sul tetto” o prendile dalla mappa qui sopra. I ${kw(R.nOra)} di adesso sono ${md(R.nOra)}, circa ${n0.format(R.nOra * this.opz('mAlt', 1.762, .5, 3) * this.opz('mLarg', 1.134, .3, 2) * 1.06)} m² senza contare i bordi.` : 'Dai soli metri quadri il conto è approssimato: con larghezza e profondità ti dico anche come disporli.'); T('tetto-n', '');
    } else {
      T('t-tetto', t.manca2 ? `Sulla prima falda ${ent(t.a.netti)}` : `Sul tuo tetto ${ent(t.n)}${t.n ? `: ${kw(t.n)}` : ''}`);
      const dis = (d, nome) => `${nome}${d.netti ? `${md(d.netti)} in ${d.verso === 'v' ? 'verticale' : 'orizzontale'} su ${n0.format(d.righe.length)} ${d.righe.length === 1 ? 'fila' : 'file'}` : 'nessun modulo'}`;
      T('p-tetto', (t.manca2 ? 'Aggiungi le misure della seconda falda. ' : R.nonEntra ? `Attenzione: nel progetto hai ${md(R.nOra)} (${kw(R.nOra)}), troppi per questo spazio. ` : R.dividi ? `Attenzione: con il ${n0.format(this.val('quota2', 5, 95))}% dei ${md(R.nOra)} sulla seconda falda, una delle due non li tiene. ` : `Nel progetto ne hai ${R.nOra}. `) + (t.b ? `${dis(t.a, 'Prima falda: ')}. ${dis(t.b, 'Seconda falda: ')}.` : t.n ? `${dis(t.a, 'Li metti così: ').replace(': ' + md(t.n), ':')}.` : 'Le misure sono troppo piccole, tolti i bordi.') + (s.tMis === 'mappa' && !t.piano ? ` La falda vera è lunga ${n1.format(t.a.prof)} m.` : ''));
      $('tetto-d').innerHTML = [['a', t.a, 'Prima falda'], ['b', t.b, 'Seconda falda']].filter(x => x[1]).map(([z, d, nome]) => {
        const k = (d.largo - d.colmo) / 2, H = d.prof, L = d.largo, g = Math.max(L, H) / 40;
        return `<div class="tetto">${t.b ? `<h3>${nome}</h3>` : ''}<svg viewBox="${-g} ${-g} ${L + 2 * g} ${H + 2 * g}" role="group" aria-label="${nome}: ${d.netti} moduli"><path d="M0 ${H}L${L} ${H}L${L - k} 0L${k} 0Z" fill="var(--pan)" stroke="var(--grigio)" stroke-width="${g / 5}"/>${d.moduli.map((m, i) => { const v = d.fuori.has(i); return `<rect data-t="${z}${i}" role="button" tabindex="0" aria-pressed="${!v}" aria-label="Modulo ${i + 1}, ${v ? 'tolto' : 'presente'}" x="${m.x.toFixed(3)}" y="${(H - m.y - m.h).toFixed(3)}" width="${m.w.toFixed(3)}" height="${m.h.toFixed(3)}" rx=".04" fill="${v ? 'transparent' : 'var(--s1)'}" stroke="${v ? 'var(--grigio)' : 'none'}" stroke-width=".04" stroke-dasharray=".15 .1"/>`; }).join('')}</svg></div>`; }).join('');
      /* sulla falda il bordo va da 30 a 50 cm: il conto e' a 50, qui quanti ne entrano a 30 */
      const largo = !t.piano && s.tMarg === '' ? this.misuraTetto(this.opz('mAlt', 1.762, .5, 3), this.opz('mLarg', 1.134, .3, 2), false, TT.MARGINE.faldaMin) : null, n50 = t.a.n + (t.b ? t.b.n : 0), stretto = !largo ? '' : largo.n > n50 ? ` Con 30 cm ${ent(largo.n)} invece di ${n50}${via ? ', prima di togliere quelli sugli ostacoli' : ''}: se l’installatore è d’accordo, scrivi 0,3 in “Bordi e verso dei moduli”.` : ' Con 30 cm non ne entrerebbero di più.';
      T('tetto-n', `${t.piano ? 'Tetto visto dall’alto, con i lati allineati all’orientamento dei moduli. Tra le file c’è lo spazio che evita l’ombra a mezzogiorno del 21 dicembre. ' : 'La gronda è in basso. '}Tocca un modulo per toglierlo dove c’è un camino, un lucernario o un’antenna, e togli anche quelli che finiscono in ombra${via ? `: ne hai tolti ${via}` : ''}. Bordo libero: ${n0.format(t.a.margine * 100)} cm.${stretto} La portata del tetto e i fissaggi li verifica il progettista.`);
      $('tettousa').textContent = R.dividi ? 'Correggi la divisione tra le falde' : `Metti ${md(t.n)} nel progetto`;
    }
    if (R.quanti.length > 1) {
      const m = R.quanti.slice().sort((a, b) => b.v.van - a.v.van)[0], piu = R.quanti.filter(x => x.v.rientro != null).sort((a, b) => a.v.rientro - b.v.rientro)[0];
      T('quanti-n', `Stessi consumi e prezzi di sopra${R.usaB && R.bat ? ', con la batteria scelta: su impianti piccoli pesa molto, prova anche senza' : ', senza batteria'}. Il guadagno è attualizzato al 3%.`);
      T('t-quanti', m.v.van <= 0 ? 'Così nessuna taglia lascia un guadagno' : m.n === R.max ? 'Riempire il tetto è la scelta che lascia più guadagno' : `Non serve riempire il tetto: ${md(m.n)} lasciano più guadagno`);
      $('quanti-t').innerHTML = '<thead><tr><th>Moduli</th><th>Investimento</th><th>Risparmio l’anno</th><th>Rientro</th><th>Guadagno in 25 anni</th><th></th></tr></thead><tbody>' + R.quanti.map(x => `<tr class="${x === m ? 'scelta' : ''}"><td>${md(x.n)}<small>${kw(x.n)}${x.n === R.max ? ', tetto pieno' : ''}${x === piu ? ', rientro più rapido' : ''}</small></td><td data-l="Investimento">${eur(x.v.investimento)}</td><td data-l="Risparmio l’anno">${eur(x.v.risparmioAnno1)}</td><td data-l="Rientro">${x.v.rientro == null ? '<span class="no">non rientra</span>' : `<span class="si">${anniT(x.v.rientro)}</span>`}</td><td data-l="Guadagno in 25 anni">${x.v.van < 0 ? '−' : ''}${eur(Math.abs(x.v.van))}</td><td data-l="Progetto">${x.n === R.nOra ? 'nel progetto' : `<button type="button" class="bott mini" data-q="${x.n}">Usa</button>`}</td></tr>`).join('') + '</tbody>';
    }
  }
  terziVista() {
    const R = this.ris, s = this.s, $ = id => this.$(id), T = (id, t) => $(id).textContent = t, g = R.storia, p = R.prest, riq = (b, t) => `<div class="segn"><b>${b}</b><span>${t}</span></div>`;
    $('s-storia').hidden = !g; $('s-prest').hidden = !p; $('s-ori').hidden = R.es || !!R.dis || !(this.val('kwp') > 0);
    if (g) {
      const forb = `${eur(g.basso.bolletta)} e ${eur(g.alto.bolletta)}`;
      T('t-storia', g.quota == null ? `Dal ${g.da} l’impianto ti ha già reso circa ${eur(g.bolletta)}` : g.quota >= 1 ? `L’impianto si è già ripagato${g.pari ? `, nel ${g.pari}` : ''}` : `Hai già recuperato il ${n0.format(g.quota * 100)}% della spesa`);
      T('p-storia', g.quota == null ? `Tra ${forb}, secondo i prezzi medi di quegli anni. Se scrivi quanto è costato, ti dico quanta spesa hai già recuperato.` : `${eur(g.avuto)} su ${eur(g.spesa)}. ${g.manca > 0 ? `Mancano ${eur(g.manca)}: ${g.futuro ? `ai prezzi di oggi li recuperi nel ${g.futuro}.` : 'ai prezzi di oggi servono più di 25 anni.'}` : 'Da qui in poi è guadagno.'} In bolletta hai risparmiato tra ${forb}.`);
      const pr = y => T3.STORICO[Math.max(2015, y)] || [R.prezzi.acquisto, R.prezzi.vendita];
      $('storia-t').innerHTML = '<thead><tr><th>Anno</th><th>Prezzo dell’energia</th><th>Risparmio</th><th>Detrazione</th>' + (g.spesa > 0 ? '<th>Saldo</th>' : '') + '</tr></thead><tbody>' + g.anni.slice(-12).map(a => `<tr class="${a.y === g.pari ? 'scelta' : ''}"><td>${a.y}</td><td data-l="Prezzo dell’energia">${n3.format(pr(a.y)[0])} €/kWh</td><td data-l="Risparmio">${eur(a.b)}</td><td data-l="Detrazione">${eur(a.d)}</td>${g.spesa > 0 ? `<td data-l="Saldo">${a.cum < 0 ? '−' : ''}${eur(Math.abs(a.cum))}</td>` : ''}</tr>`).join('') + '</tbody>';
      T('storia-n', `Prezzi medi annui approssimati, raccolti da SolarIQ${g.da < 2015 ? '; prima del 2015 uso quelli del 2015' : ''}. Suppongo gli stessi consumi di oggi, nessuna batteria e metà del primo anno. ${this.val('incassiAll') || this.val('speseAll') ? 'Incentivi e manutenzione passati sono divisi in parti uguali tra gli anni. ' : ''}${s.ssp ? 'Lo scambio sul posto è compreso.' : 'Se avevi lo scambio sul posto, attivalo in “Detrazione e scambio sul posto”: il risultato migliora.'}`);
    }
    if (p) {
      T('t-prest', p.rientro == null ? 'Con il prestito non rientri in 25 anni' : `Con il prestito rientri in ${n1.format(p.rientro)} anni${R.v.rientro != null && p.rientro > R.v.rientro + .05 ? `, non ${n1.format(R.v.rientro)}` : ''}`);
      T('p-prest', p.anniSotto ? `Per ${p.anniSotto} ${p.anniSotto === 1 ? 'anno' : 'anni'} le rate superano quello che l’impianto ti fa risparmiare: nell’anno peggiore aggiungi ${eur(-p.peggiore)} di tasca tua.` : 'Ogni anno il risparmio copre le rate: non aggiungi soldi di tasca tua.');
      $('prest-t').innerHTML = [[`${n2.format(p.rata)} €`, `al mese per ${n0.format(Math.round(this.val('durataP', 1, 20)))} anni`], [p.taeg == null ? '–' : `${n2.format(p.taeg * 100)}%`, 'TAEG, spese iniziali comprese'], [eur(p.totInteressi), 'interessi in tutto'], [(p.van < 0 ? '−' : '') + eur(Math.abs(p.van)), 'guadagno in 25 anni, attualizzato al 3%']].map(([a, b]) => riq(a, b)).join('');
    }
    if (!$('s-ori').hidden) this.orientamento();
  }
  /* La ricerca prova una sessantina di tetti: parte dopo il resto e resta in memoria per comune. */
  orientamento() {
    const l = this.luogo, incl = this.val('incl', 0, 90), ch = JSON.stringify([l.id, LATI.map(x => this.s[x[0]])]), $ = id => this.$(id), T = (id, t) => $(id).textContent = t;
    const resa = (i, a) => { const p = G.adatta(A, l, M.produzione(this.meteo, { falde: [{ kwp: 1, incl: i, az: a }] }), i, a, this.memo.b33); if (!this.profilo) return p.anno; const k = T3.fattoreOrizzonte(M, this.meteo, { incl: i, az: a }, this.profilo, l.lat, l.lon); return p.ore.reduce((t, x, j) => t + x * k[j], 0); };
    const mostra = () => {
      const m = this.memo.ori, az = this.val('az', 0, 360), mia = resa(incl, az), q = mia / m.resa, nome = a => ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'][Math.round(a / 45) % 8];
      T('t-ori', `La tua falda rende il ${n0.format(Math.min(1, q) * 100)}% della migliore possibile`);
      T('p-ori', `A ${nomeC(l)} il massimo si ottiene con ${n0.format(m.incl)} gradi verso ${nome(m.az)}: ${n0.format(m.resa)} kWh l’anno per ogni kWp. La tua ne fa ${n0.format(mia)}. ${this.memo.orizz > .002 ? `Gli ostacoli all’orizzonte ti tolgono il ${n1.format(this.memo.orizz * 100)}%: gli ottimizzatori non lo recuperano, perché coprono tutti i moduli insieme. ` : ''}${q > .93 ? 'Non vale la pena spendere in strutture per cambiare inclinazione.' : 'Se hai una falda migliore, usala per prima.'}`);
      $('ori-t').innerHTML = `<thead><tr><th>Se la falda guarda a (${n0.format(incl)} gradi)</th><th>Resa l’anno</th><th>Rispetto alla migliore</th></tr></thead><tbody>` + [90, 135, 180, 225, 270, 0].map(a => { const r = resa(incl, a); return `<tr class="${Math.abs(((az - a + 540) % 360) - 180) < 22.5 ? 'scelta' : ''}"><td>${nome(a)[0].toUpperCase() + nome(a).slice(1)}</td><td data-l="Resa l’anno">${n0.format(r)} kWh/kWp</td><td data-l="Rispetto alla migliore">${n0.format(r / m.resa * 100)}%</td></tr>`; }).join('') + '</tbody>';
    };
    clearTimeout(this.oriT); const vis = JSON.stringify([ch, incl, this.s.az]); if (this.memo.vis === vis) return;
    this.oriT = setTimeout(() => { if (this.memo.oriCh !== ch) { this.memo.ori = T3.orientamentoMigliore(resa); this.memo.oriCh = ch; } mostra(); this.memo.vis = vis; }, 250);
  }
  altVista() {
    const R = this.ris, s = this.s, $ = id => this.$(id), T = (id, t) => $(id).textContent = t, si = x => x == null ? '<span class="no">non rientra</span>' : x <= 0 ? '<span class="si">subito</span>' : `<span class="si">${anniT(x)}</span>`, segno = x => (x > 0 ? '+' : x < 0 ? '−' : '') + n0.format(Math.abs(x));
    $('s-ott').hidden = !R.ott.length; $('s-blu').hidden = !R.blu.length;
    if (R.ott.length) {
      const paga = R.ott.filter(x => x.v.risparmioAnno1 > 0 && x.v.rientro != null).sort((a, b) => b.v.van - a.v.van), meglio = paga[0], buono = meglio && meglio.v.van > 0, art = n => (n === 8 || n === 11 || (n >= 80 && n < 90) ? 'l’' : 'il ') + n + '%';
      T('t-ott', R.perdOrient > .01 ? 'Prima separa le due falde, poi pensa agli ottimizzatori' : buono && meglio.v.rientro <= 10 ? 'Con le tue ombre gli ottimizzatori convengono' : buono ? 'Gli ottimizzatori si ripagano, ma con poco guadagno' : 'Qui gli ottimizzatori non si ripagano');
      const eco = R.ott[0], netto = eco.v.investimento - eco.v.detrazioneAnnua * 10, val = R.risparmioImpianto > 0 && eco.kwh > 0 ? eco.v.risparmioAnno1 / eco.kwh : R.valMarg, soglia = val > 0 && R.kwhPrima > 0 ? Q.sogliaOmbre(netto / 23.5 / (val * R.kwhPrima), { ...R.oGua('tigoSel'), perdOrient: 0 }) : null;
      T('p-ott', (R.ombre > 0 ? `Le ombre ti tolgono ${art(Math.round(R.ombre * 100))}. ` : 'Hai indicato zero ombre. ') + (R.perdOrient > .002 ? `Due orientamenti sulla stessa stringa ti fanno perdere un altro ${n1.format(R.perdOrient * 100)}%: lo eviti quasi senza spesa collegando ogni falda a un ingresso MPPT diverso dell’inverter. ` : R.stringaSola > .002 ? `Hai fatto bene a separare le falde: sulla stessa stringa perderesti il ${n1.format(R.stringaSola * 100)}%. ` : '') + (buono ? `${R.perdOrient > .01 ? 'Se un secondo ingresso non c’è, la scelta migliore è' : 'La scelta migliore è'} ${Q.OTTIM[meglio.k].breve}: ${eur(meglio.extra)} in più, ${eur(meglio.v.risparmioAnno1)} l’anno di risparmio, ${eur(meglio.v.van)} di guadagno in 25 anni.` : soglia == null ? 'Nemmeno con molte ombre il risparmio copre la spesa.' : R.ombre < soglia ? `Il più economico, solo sui moduli in ombra, comincia a ripagarsi quando le ombre tolgono almeno ${art(Math.ceil(soglia * 100))}.` : ''));
      $('ott-t').innerHTML = '<thead><tr><th>Soluzione</th><th>Pezzi</th><th>Spesa in più</th><th>Energia l’anno</th><th>Risparmio l’anno</th><th>Rientro</th></tr></thead><tbody>' + R.ott.map(x => `<tr class="${!R.es && x.k === s.ottim ? 'scelta' : ''}"><td>${Q.OTTIM[x.k].nome}<small>Garanzia ${Q.OTTIM[x.k].garanzia}</small></td><td data-l="Pezzi">${x.n}</td><td data-l="Spesa in più">${eur(x.extra)}</td><td data-l="Energia l’anno">${segno(x.kwh)} kWh (${x.g < 0 ? '−' : '+'}${n1.format(Math.abs(x.g * 100))}%)</td><td data-l="Risparmio l’anno">${x.v.risparmioAnno1 < 0 ? '−' : ''}${eur(Math.abs(x.v.risparmioAnno1))}</td><td data-l="Rientro">${x.v.risparmioAnno1 <= 0 ? '<span class="no">non rientra</span>' : si(x.v.rientro)}</td></tr>`).join('') + '</tbody>';
      T('ott-n', 'Restituiscono in media il 36% dell’energia persa per ombre e ne consumano circa l’1%. SolarEdge funziona solo con un ottimizzatore su ogni modulo e con il suo inverter; se aggiungi una batteria, controlla quali accetta. Non ho messo in euro due vantaggi: vedere ogni modulo dal telefono e abbassare la tensione sul tetto in caso di incendio.');
    }
    if (R.blu.length) {
      const m = R.blu.slice().sort((a, b) => b.v.van - a.v.van)[0], rif = R.bluRif, d = m.v.van - rif.v.van, mono = R.blu[0];
      T('t-blu', d > 0 ? `${m.x.nome} può rendere più di una batteria LFP, se è certificato` : 'Bluetti oggi rende meno di una batteria LFP');
      T('p-blu', `${R.es ? 'Aggiunto al tuo impianto' : 'Prende il posto di inverter e batteria'}. ${d > 0 ? `${m.x.nome} lascia ${eur(d)} in più in 25 anni, ma vuole la trifase. ` : ''}In monofase c’è solo EP760: per pareggiare con una LFP da ${n1.format(rif.b.nom)} kWh il kit ${mono.pari > 50 ? `dovrebbe costare al massimo ${eur(mono.pari)}, non ${eur(mono.x.prezzo)}` : 'non basterebbe nemmeno regalato'}. Pesano il prezzo e il consumo a vuoto, circa ${n0.format(Q.BLU.vuotoW * 8.76)} kWh l’anno.`);
      const riga = (n, sm, v, c, cei, sc) => `<tr class="${sc ? 'scelta' : ''}"><td>${n}<small>${sm}</small></td><td data-l="Capacità">${n1.format(c)} kWh</td><td data-l="Investimento">${eur(v.investimento)}</td><td data-l="Risparmio l’anno">${eur(v.risparmioAnno1)}</td><td data-l="Resa reale">${pct(v.dopo.efficienzaReale ?? 0)}</td><td data-l="Rientro">${si(v.rientro)}</td><td data-l="CEI 0-21">${cei}</td></tr>`;
      $('blu-t').innerHTML = '<thead><tr><th>Sistema</th><th>Capacità</th><th>Investimento</th><th>Risparmio l’anno</th><th>Resa reale</th><th>Rientro</th><th>CEI 0-21</th></tr></thead><tbody>' + riga(R.es ? 'Batteria LFP' : 'Inverter ibrido e batteria LFP', 'la soluzione di confronto', rif.v, rif.b.nom, 'da chiedere', d <= 0) + R.blu.map(y => riga(y.x.nome, `${y.x.fase}, ${n1.format(y.x.kW)} kW, kit a ${eur(y.x.prezzo)}`, y.v, y.x.nom, y.x.cei, d > 0 && y === m)).join('') + '</tbody>';
      T('blu-n', 'Senza il certificato CEI 0-21 del modello esatto il distributore non accetta la connessione: chiedilo prima di comprare. EP600 ed EP2000 richiedono una fornitura trifase. Resa 82% e consumo a vuoto sono dichiarati per EP600, li ho usati anche per gli altri; la durata è quella di una LFP comune, un’ipotesi a favore di Bluetti. In altri negozi ho visto kit EP760 a 6.500 € con 5 kWh e a 8.718 € con 20 kWh, su pagine senza data. Il vantaggio di Bluetti è la corrente di riserva durante i blackout, che qui non ha un valore in euro.');
    }
    $('s-sens').hidden = !R.sens;
    if (R.sens) {
      T('t-sens', `Il dato che sposta di più il rientro: ${R.sens[0][0].replace(/ ±.*/, '').toLowerCase()}`); const x = v => Math.min(25, v ?? 25) / 25 * 100;
      $('sens').innerHTML = R.sens.map(([n, a, b]) => `<div class="riga sens"><span>${n}</span><span class="binario"><span class="b" style="margin-left:${x(a)}%;width:${Math.max(.6, x(b) - x(a))}%"></span></span><span>${a == null ? 'non rientra' : `da ${n1.format(a)} a ${b == null ? 'oltre 25' : n1.format(b)} anni`}</span></div>`).join('');
    }
  }
  opzComputo(kwp) {
    const s = this.s, x = (k, d, a, b) => this.opz(k, d, a, b), pres = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
    const mod = pres({ alt: x('mAlt', undefined, .5, 3), larg: x('mLarg', undefined, .3, 2), wp: x('wp', 450, 100, 800), voc: x('voc', undefined, 5, 100), vmp: x('vmp', undefined, 5, 100), isc: x('isc', undefined, 1, 30), imp: x('imp', undefined, 1, 30), bVoc: x('bVoc', undefined, -.6, 0), gP: x('gP', undefined, -.6, 0) });
    return { kwp, tetto: s.tetto, fasi: +s.fasi, file: x('file', 0, 1, 20), passo: x('passo', 0, .2, 3), lDc: x('lDc', 15, 1, 200), lAc: x('lAc', 15, 1, 300), ore: x('ore', 0, 1, 1e4), costoOra: this.val('costoOra', 0, 200), ricarico: this.val('ricarico', 0, 100) / 100, pInv: x('pInv', 0, 1, 100), modulo: mod, prezzi: s.pz,
      inverter: pres({ vMax: x('vMax', undefined, 50, 1500), mpptMin: x('mpptMin', undefined, 20, 1000), mpptMax: x('mpptMax', undefined, 50, 1500) }) };
  }
  righeComputo() {
    const R = this.ris, conB = R.bat && R.usaB, righe = [...(R.comp ? R.comp.righe : []), ...(conB ? R.all.righe : [])], netto = righe.reduce((a, x) => a + x.tot, 0), ric = netto * this.val('ricarico', 0, 100) / 100, iva = (netto + ric) * .1;
    const fine = [['Totale lavori, IVA esclusa', netto], ['Spese generali e utile', ric], ['IVA 10%', iva]]; if (conB) fine.push([`Batteria ${R.bat.breve} da ${n1.format(R.bat.nom)} kWh, IVA inclusa`, R.bat.nom * R.bat.eurKWh]);
    if (!R.comp && !R.es) fine.push(['Fotovoltaico a forfait, IVA inclusa', R.costoPv]);
    return { righe, fine, tot: fine.reduce((a, x) => a + x[1], 0) };
  }
  testoComputo() { const { righe, fine, tot } = this.righeComputo(), f = x => x.toFixed(2).replace('.', ','); return ['Voce\tQuantità\tUnità\tPrezzo €\tTotale €', ...righe.map(x => [x.voce, f(x.q), x.un, f(x.pu), f(x.tot)].join('\t')), ...fine.map(x => [x[0], '', '', '', f(x[1])].join('\t')), ['Investimento', '', '', '', f(tot)].join('\t'), ['Manutenzione, media annua su 25 anni', '', '', '', f(this.ris.man.media)].join('\t')].join('\n'); }
  computoVista() {
    const R = this.ris, $ = id => this.$(id), { righe, fine, tot } = this.righeComputo(), vedi = righe.length > 0; $('s-comp').hidden = !vedi; if (!vedi) return;
    const ore = righe.filter(x => x.un === 'ore').reduce((a, x) => a + x.q, 0), c = R.comp, d = c && c.d;
    $('t-comp').textContent = `Da dove vengono i ${eur(tot)}`;
    const mano = righe.filter(x => x.un === 'ore').reduce((a, x) => a + x.tot, 0), el = righe.filter(x => /corrente|Allaccio/.test(x.gruppo) && x.un !== 'ore').reduce((a, x) => a + x.tot, 0), st = righe.filter(x => /Struttura/.test(x.gruppo)).reduce((a, x) => a + x.tot, 0);
    $('p-comp').textContent = `${n0.format(ore)} ore uomo (${eur(mano)}), cavi e protezioni ${eur(el)}${st ? `, staffe e morsetti ${eur(st)}` : ''}, prima di spese generali e IVA.` + (this.s.preventivo > 0 ? ` Il rientro usa però il tuo preventivo di ${eur(this.s.preventivo)}.` : '') + (d && Math.abs(d.kwpReale - this.val('kwp', 0, 200)) > .02 ? ` Con ${d.n} moduli la potenza reale è ${n3.format(d.kwpReale)} kWp: usa questo valore nel campo Potenza.` : '');
    const ok = (b, t) => `<span class="${b ? 'si' : 'no'}">${b ? 'Va bene' : 'Da rivedere'}</span>: ${t}`, riq = (t, p) => `<div class="segn"><h3>${t}</h3><p>${p}</p></div>`;
    $('dimens').innerHTML = !d ? '' : (this.s.ottim === 'se' ? riq(`${d.n} moduli con ottimizzatore`, 'La tensione di stringa la regolano gli ottimizzatori: numero minimo e massimo di moduli per stringa sono nella scheda SolarEdge.') : riq(`${d.nS} ${d.nS > 1 ? 'stringhe' : 'stringa'} da ${[...new Set(d.st.lista)].join(' e ')} moduli`, ok(d.st.ok, `${n0.format(d.st.vocStringa)} V a −10 °C, limite ${d.inv.vMax} V; ${n0.format(d.st.vmpStringa)} V a 70 °C, minimo ${d.inv.mpptMin} V.`)))
      + riq(`Cavo DC da ${d.dc.sezione} mm²`, ok(d.dc.ok, `porta ${n1.format(d.dc.portata)} A, ne servono ${n1.format(1.25 * d.mod.isc)} (1,25 × Isc). Caduta ${n1.format(d.dc.cdt)}%, limite 1%.`))
      + riq(`Cavo AC da ${d.ac.sezione} mm²`, ok(d.ac.ok, `porta ${n1.format(d.ac.portata)} A a 45 °C, l’interruttore è da ${d.In ?? 'oltre 63'} A. Caduta ${n1.format(d.ac.cdt)}%, limite 1,5%.`))
      + riq(`Interruttore da ${d.In ?? 'oltre 63'} A tipo A`, ok(d.In != null, `l’inverter da ${n1.format(d.pInv)} kW eroga ${n1.format(d.ib)} A, fino a circa ${n1.format(d.iMax)} A. La soglia del differenziale (30 o 300 mA) la indica il manuale dell’inverter.${d.spiEsterna ? ' Sopra 11,08 kW serve la protezione di interfaccia esterna.' : ''}`))
      + riq(`${d.staffe} staffe, ${d.centrali + d.terminali} morsetti`, `${d.file} ${d.file > 1 ? 'file' : 'fila'}, ${n1.format(d.lato)} × ${n1.format(d.altezza)} m. Distanza e numero delle staffe vanno confermati con il calcolo di neve e vento del produttore.${d.lato > 15 ? ' Interrompi i profili ogni 15 m per la dilatazione.' : ''}`);
    const firma = righe.map(x => x.gruppo + x.voce).join('|') + fine.map(x => x[0]).join('|'), t = $('comp-t'), quante = x => (x.un === 'ore' ? n1 : n0).format(x.q) + ' ' + x.un, e2 = x => n0.format(x) + '\u00a0€';
    if (this.firma === firma && this.r.activeElement?.id?.startsWith('pz-')) { righe.forEach((x, i) => { t.querySelector('#q' + i).textContent = quante(x); t.querySelector('#k' + i).textContent = e2(x.tot); }); fine.forEach((x, i) => { t.querySelector('#f' + i).textContent = e2(x[1]); }); t.querySelector('#ftot').textContent = eur(tot); return; }
    this.firma = firma; let g = '', h = '<thead><tr><th>Voce</th><th>Quantità</th><th>Prezzo €</th><th>Totale</th></tr></thead><tbody>';
    righe.forEach((x, i) => { if (x.gruppo !== g) { g = x.gruppo; h += `<tr class="gr"><td colspan="4">${g}</td></tr>`; } h += `<tr><td>${x.voce}</td><td id="q${i}">${quante(x)}</td><td>${x.cod ? `<input id="pz-${x.cod}" type="number" inputmode="decimal" min="0" step="0.1" value="${+x.pu.toFixed(2)}" aria-label="Prezzo: ${x.voce}">` : n1.format(x.pu)}</td><td id="k${i}">${e2(x.tot)}</td></tr>`; });
    h += '<tr class="gr"><td colspan="4">Totale</td></tr>' + fine.map((x, i) => `<tr><td colspan="3" style="text-align:left">${x[0]}</td><td id="f${i}">${e2(x[1])}</td></tr>`).join('') + `<tr class="tt"><td colspan="3" style="text-align:left">Investimento</td><td id="ftot">${eur(tot)}</td></tr></tbody>`; t.innerHTML = h;
  }
  grafici() {
    const R = this.ris, v = R.v; if (this.s.modo === 'calore') return TV.grafici(this, R.calore);
    this.linea(this.$('g-cum'), v.cumulato, R.prud.cumulato, v.rientro);
    this.$('l-cum').innerHTML = '<span style="--c:var(--s1)">Con il prezzo che hai scelto</span><span style="--c:var(--grigio)">Prudente, 10% di risparmio in meno</span>';
    this.confronto(this.$('g-anni')); if (R.proj) this.storico(this.$('g-prezzo'));
    const s = R.serie; this.pile(this.$('g-mesi'), [M.perMese(s.diretto), M.perMese(s.scarica), M.perMese(s.prelievo)], ['Dal sole', 'Dalla batteria', 'Dalla rete'], ['--s2', '--s3', '--s1']);
    if (R.es) this.coppie(this.$('g-diag'), R.diag.mesi);
  }
  sugg(box, x, y, html) { const t = box.querySelector('.sugg'); if (!html) { t.style.display = 'none'; return; } t.innerHTML = html; t.style.display = 'block'; const w = t.offsetWidth / 2; t.style.left = Math.min(box.clientWidth - w, Math.max(w, x)) + 'px'; t.style.top = Math.max(t.offsetHeight, y - 8) + 'px'; }
  scala(max) { const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, max)))) / 10; return [1, 2, 2.5, 5, 10, 20, 25, 50, 100].find(k => k * p * 5 >= max) * p; }
  linea(box, a, b, r) {
    const W = Math.max(280, box.clientWidth), H = 300, sx = 62, dx = 26, su = 24, giu = 30, tutti = [...a, ...b, 0], lo = Math.min(...tutti), hi = Math.max(...tutti), st = this.scala((hi - lo) || 1), y0 = Math.floor(lo / st) * st, y1 = Math.max(st, Math.ceil(hi / st) * st);
    const X = t => sx + t / (a.length - 1) * (W - sx - dx), Y = q => su + (y1 - q) / (y1 - y0) * (H - su - giu), pt = z => z.map((q, t) => (t ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(q).toFixed(1)).join('');
    let g = ''; for (let q = y0; q <= y1 + 1e-6; q += st) g += `<line x1="${sx}" x2="${W - dx}" y1="${Y(q)}" y2="${Y(q)}" stroke="var(--${Math.abs(q) < 1e-6 ? 'ink' : 'riga'})"/><text x="${sx - 8}" y="${Y(q) + 4}" text-anchor="end">${n0.format(q)}</text>`;
    for (let t = 0; t < a.length; t += 5) g += `<text x="${X(t)}" y="${H - 8}" text-anchor="middle">${t === 0 ? 'oggi' : t + ' anni'}</text>`;
    const destra = r != null && X(r) > W * .6;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Saldo in euro anno per anno">${g}<text x="${sx - 8}" y="12" text-anchor="end">€</text><path d="${pt(b)}" fill="none" stroke="var(--grigio)" stroke-width="2" stroke-dasharray="5 4"/><path d="${pt(a)}" fill="none" stroke="var(--s1)" stroke-width="2.5"/>${r > 0 ? `<circle cx="${X(r)}" cy="${Y(0)}" r="6" fill="var(--s1)" stroke="var(--bg)" stroke-width="2"/><text class="f" x="${X(r) + (destra ? -10 : 10)}" y="${Y(0) + 20}" text-anchor="${destra ? 'end' : 'start'}">rientro: ${anniT(r)}</text>` : ''}<line id="cr" y1="${su}" y2="${H - giu}" stroke="var(--ink2)" visibility="hidden"/></svg><div class="sugg"></div>`;
    const cr = box.querySelector('#cr');
    box.onpointermove = e => { const q = box.getBoundingClientRect(), t = Math.round((e.clientX - q.left - sx) / (W - sx - dx) * (a.length - 1)); if (t < 0 || t >= a.length) return box.onpointerleave(); cr.setAttribute('x1', X(t)); cr.setAttribute('x2', X(t)); cr.setAttribute('visibility', 'visible'); this.sugg(box, X(t), Y(Math.max(a[t], b[t])), `${t ? 'Dopo ' + t + ' anni' : 'Oggi'}: ${eur(a[t])}<br>Prudente: ${eur(b[t])}`); };
    box.onpointerleave = () => { cr.setAttribute('visibility', 'hidden'); this.sugg(box); };
  }
  assi(W, H, sx, su, giu, hi) { const st = this.scala(hi), y1 = Math.ceil(hi / st) * st || st, Y = q => su + (y1 - q) / y1 * (H - su - giu); let g = `<text x="${sx - 8}" y="12" text-anchor="end">kWh</text>`; for (let q = 0; q <= y1 + 1e-6; q += st) g += `<line x1="${sx}" x2="${W}" y1="${Y(q)}" y2="${Y(q)}" stroke="var(--${q ? 'riga' : 'ink'})"/><text x="${sx - 8}" y="${Y(q) + 4}" text-anchor="end">${n0.format(q)}</text>`; return { Y, g }; }
  pile(box, serie, nomi, col, titolo = 'Da dove arriva l’energia della casa, mese per mese') {
    const W = Math.max(280, box.clientWidth), H = 260, sx = 46, su = 24, giu = 26, tot = MESI.map((_, m) => serie.reduce((a, x) => a + x[m], 0)), { Y, g } = this.assi(W, H, sx, su, giu, Math.max(...tot)), p = (W - sx) / 12, w = Math.min(34, p * .66);
    let b = ''; MESI.forEach((t, m) => { const x = sx + p * m + (p - w) / 2; let y = 0; serie.forEach((z, i) => { const a = Y(y), c = Y(y + z[m]); if (a - c > .5) b += `<rect x="${x}" y="${c + (i < serie.length - 1 ? 1 : 0)}" width="${w}" height="${Math.max(.5, a - c - (i < serie.length - 1 ? 1 : 0))}" fill="var(${col[i]})"/>`; y += z[m]; }); b += `<text x="${x + w / 2}" y="${H - 7}" text-anchor="middle">${W < 420 ? t[0] : t}</text>`; });
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${titolo}">${g}${b}</svg><div class="sugg"></div>`;
    box.onpointermove = e => { const m = Math.floor((e.clientX - box.getBoundingClientRect().left - sx) / p); if (m < 0 || m > 11) return this.sugg(box); this.sugg(box, sx + p * (m + .5), Y(tot[m]), `<b>${MESI[m]}</b><br>` + serie.map((z, i) => `${nomi[i]}: ${kwh(z[m])}`).join('<br>')); };
    box.onpointerleave = () => this.sugg(box);
  }
  coppie(box, mesi) {
    const W = Math.max(280, box.clientWidth), H = 240, sx = 46, su = 24, giu = 26, { Y, g } = this.assi(W, H, sx, su, giu, Math.max(1, ...mesi.map(x => Math.max(x.atteso, x.misurato ?? 0)))), p = (W - sx) / 12, w = Math.min(16, p * .36);
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Produzione attesa e misurata per mese">${g}${mesi.map((x, m) => { const c = sx + p * (m + .5); return `<rect x="${c - w - 1}" y="${Y(x.atteso)}" width="${w}" height="${Y(0) - Y(x.atteso)}" fill="var(--grigio)"/>` + (x.misurato == null ? '' : `<rect x="${c + 1}" y="${Y(x.misurato)}" width="${w}" height="${Y(0) - Y(x.misurato)}" fill="var(--s2)"/>`) + `<text x="${c}" y="${H - 7}" text-anchor="middle">${W < 420 ? MESI[m][0] : MESI[m]}</text>`; }).join('')}</svg><div class="sugg"></div>`;
    box.onpointermove = e => { const m = Math.floor((e.clientX - box.getBoundingClientRect().left - sx) / p), x = mesi[m]; if (!x) return this.sugg(box); this.sugg(box, sx + p * (m + .5), Y(Math.max(x.atteso, x.misurato ?? 0)), `<b>${MESI[m]}</b><br>Atteso: ${kwh(x.atteso)}<br>Misurato: ${x.misurato == null ? 'manca' : kwh(x.misurato) + ' (' + pct(x.indice) + ')'}`); };
    box.onpointerleave = () => this.sugg(box);
  }
}
const avvia = d => { if (d && typeof d === 'object') try { localStorage.setItem(CHIAVE, JSON.stringify(d)); } catch { /* */ } if (!customElements.get('guida-solare')) customElements.define('guida-solare', GuidaSolare); };
window.claude?.hot?.ready ? window.claude.hot.ready(avvia) : avvia(window.claude?.hot?.data);
}
