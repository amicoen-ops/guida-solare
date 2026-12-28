const M=require(__dirname+'/../src/motore.js'),fs=require('fs'),D=JSON.parse(fs.readFileSync(__dirname+'/../dati/dati.json'));
const mt=M.caricaMeteo(D.tmy),o={piani:{}};
for(const[t,a]of[[0,180],[15,180],[30,180],[45,180],[30,90],[30,270],[60,225],[30,0]]){const r=M.produzioneUtc(mt,t,a,0.14,false);o.piani[t+','+a]={e:M.somma(r.e),h:M.somma(r.poa)/1000,mesi:M.perMese(r.e)}}
const pv=M.produzione(mt,{falde:[{kwp:6,incl:30,az:180}]}).ore,L=M.consumi({profilo:M.b64u16(D.profili.Piemonte['6 kW']),annuo:4000});
o.pv=[...pv];o.L=[...L];o.sim={};
for(const k in M.BATTERIE){const b=M.BATTERIE[k];const q={...b,nom:10,pot:10*b.cPot};const r=M.simula(pv,L,q);o.sim[k]={b:q,prelievo:r.prelievo,immissione:r.immissione,scarica:r.scarica,eff:r.efficienzaReale,cicli:r.cicli}}
fs.writeFileSync(process.argv[2],JSON.stringify(o));
