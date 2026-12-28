"""Crea dati/comuni.json. Uso: python3 -I estrai_comuni.py CARTELLA_CLIMA_PORTALE COMUNI_CSV USCITA"""
import csv,sys,struct,base64,json,collections
C,R,OUT=sys.argv[1:4]
reg={r['codice']:r for r in csv.DictReader(open(R,encoding='utf8'))}
m=collections.defaultdict(dict);sardi={}
for r in csv.DictReader(open(C+'/dati/clima_mensile.csv',encoding='utf8')): m[r['codice_istat']][int(r['mese'])]=(float(r['temperatura_media']),float(r['radiazione_kwh_m2_giorno']),float(r['quota_radiazione_diretta'])); sardi.setdefault((r['comune'],int(r['codice_istat'][:3])>=90),r['codice_istat'])
# Coordinate assenti nella fonte: messe a mano, precise a circa 1 km (il calcolo usa solo latitudine e longitudine a 0,01 gradi).
for k,(a,o) in {'018082':(44.99,9.25),'024027':(45.44,11.58),'024071':(45.43,11.58)}.items():
    if not reg[k]['coordinate.lat'].strip(): reg[k]['coordinate.lat'],reg[k]['coordinate.lng']=a,o
Z=list(csv.DictReader(open(C+'/dati/zone_climatiche.csv',encoding='utf8')));b=bytearray();nomi=[];prov=[];regioni=sorted({x['regione.nome'] for x in reg.values()});pr={}
for z in Z:
    k=z['codice_istat'];x=reg[k]
    if x['regione.nome']=='Sardegna' and k not in m: m[k]=m[sardi[(z['comune'],True)]]   # la Sardegna ha codici nuovi in uno dei due archivi
    nomi.append(z['comune']);prov.append(z['sigla_provincia']);pr[z['sigla_provincia']]=regioni.index(x['regione.nome'])
    b+=struct.pack('<4h',round(float(z['altitudine_casa_comunale'])),int(z['gradi_giorno']),round(float(x['coordinate.lat'])*100),round(float(x['coordinate.lng'])*100))+bytes(['ABCDEF'.index(z['zona_climatica'])])
    for i,(o,s) in enumerate(((10,6),(0,33),(45,7))): b+=bytes([max(0,min(255,round((m[k][q][i]+(o if i==0 else -o))*s))) for q in range(1,13)])
assert all(len(m[z['codice_istat']])==12 for z in Z)
json.dump({'nomi':'|'.join(nomi),'prov':'|'.join(prov),'regioni':regioni,'provReg':pr,'dati':base64.b64encode(b).decode()},open(OUT,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(Z),len(b)//len(Z),regioni)
