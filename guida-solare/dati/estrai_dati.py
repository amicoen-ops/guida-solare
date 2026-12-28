import zipfile,io,sys,openpyxl,json,base64,array,re,csv
from concurrent.futures import ProcessPoolExecutor
P,TMY,OUT=sys.argv[1:4]
CL={'1_5_a_3':'3 kW','3_a_4_5':'4,5 kW','4_5_a_6':'6 kW'}
def load(a):
    n,c=a
    z=zipfile.ZipFile(P); wb=openpyxl.load_workbook(io.BytesIO(z.read(n)),read_only=True); ws=wb.worksheets[0]
    out={};rawm=set()
    for i,r in enumerate(ws.iter_rows(values_only=True)):
        if i==0: continue
        m,reg,mer,_,res,wd,ora,v=r
        if mer!='Tutti' or res!='Residente' or v is None: continue
        rawm.add(str(m))
        mm=m.month if hasattr(m,'month') else None
        if mm is None:
            s=str(m); g=re.search(r'(?:^|\D)(\d{1,2})(?:\D|$)',s.replace('2025','')); mm=int(g.group(1)) if g else None
        if mm is None: continue
        d={'Giorno feriale':0,'Sabato':1,'Domenica':2}[wd]; h=int(ora[3:])-1
        out.setdefault(reg,{})[(mm,d,h)]=v
    return c,out,sorted(rawm)
if __name__=='__main__':
    ns=[(n,CL[k]) for n in zipfile.ZipFile(P).namelist() for k in CL if k in n and 'regionale'+k in n]
    print(ns)
    prof={}
    with ProcessPoolExecutor(3) as ex:
        for c,o,rm in ex.map(load,ns):
            print(c,len(o),rm[:14],{len(x) for x in o.values()})
            for reg,x in o.items():
                if None in {k[0] for k in x}: print('mese non letto',reg); continue
                a=array.array('H',[round(x.get((m,d,h),0)*10000) for m in range(1,13) for d in range(3) for h in range(24)])
                prof.setdefault(reg,{})[c]=base64.b64encode(a.tobytes()).decode()
    rows=[l for l in open(TMY) if re.match(r'\d{8}:',l)]
    assert len(rows)==8760
    A=array.array('H')
    for l in rows:
        f=l.split(',')
        A.extend([round(max(0,float(f[3]))),round(max(0,float(f[4]))),round(max(0,float(f[5]))),round(float(f[1])*10+500),round(float(f[7])*10)])
    json.dump({'tmy':base64.b64encode(A.tobytes()).decode(),'profili':prof},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
