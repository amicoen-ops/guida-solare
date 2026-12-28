import json,sys,numpy as np,pandas as pd,pvlib,scipy.sparse as sp
from scipy.optimize import linprog
d=json.load(open(sys.argv[1])); rows=[l.split(',') for l in open(sys.argv[2]) if l[:8].isdigit() and l[8:9]==':']
A=np.array([[float(x) for x in r[1:]] for r in rows]); T,G,Gb,Gd,W=A[:,0],A[:,2],np.maximum(A[:,3],0),A[:,4],A[:,6]
idx=pd.date_range('2025-01-01',periods=8760,freq='h',tz='UTC')+pd.Timedelta(hours=.1761)
sp_=pvlib.solarposition.get_solarposition(idx,45,8,250); ext=pvlib.irradiance.get_extra_radiation(idx)
print('piano        mio kWh/kWp  pvlib   diff%   | POA mio  pvlib')
for k,v in d['piani'].items():
    t,a=map(float,k.split(',')); aoi=pvlib.irradiance.aoi(t,a,sp_.apparent_zenith,sp_.azimuth)
    p=pvlib.irradiance.get_total_irradiance(t,a,sp_.apparent_zenith,sp_.azimuth,pd.Series(Gb,idx),pd.Series(G,idx),pd.Series(Gd,idx),dni_extra=ext,model='haydavies',albedo=.2)
    ib=pvlib.iam.martin_ruiz(aoi,.16); _m=pvlib.iam.martin_ruiz_diffuse(t,.16); sk,gr=(list(_m.values()) if hasattr(_m,'values') else _m)
    eff=p.poa_direct*ib+p.poa_sky_diffuse*sk+p.poa_ground_diffuse*np.nan_to_num(gr); eff=eff.fillna(0)
    tc=pvlib.temperature.faiman(eff,T,W,26.9,6.2); e=pvlib.pvarray.huld(eff.where(eff>0,1e-9),tc,1,cell_type='csi').clip(lower=0).sum()*.86
    print(f"{k:10s} {v['e']:9.1f} {e:9.1f} {100*(v['e']/e-1):6.2f} | {v['h']:.0f} {p.poa_global.sum()/1000:.0f}")
pv,L=np.array(d['pv']),np.array(d['L']);n=8760
print('ottimo di programmazione lineare su 8760 ore (prelievo minimo)')
for k,s in d['sim'].items():
    b=s['b'];cu=b['nom']*b['dod'];eta=b['resa']**.5;P=b['pot'];l=L+b['vuotoW']/1000
    I=sp.identity(n,format='csr');Z=sp.csr_matrix((n,n));prev=sp.diags([np.ones(n-1)],[-1],shape=(n,n),format='lil');prev[0,n-1]=1
    # variabili: c,q,im,pr,S
    Aeq=sp.vstack([sp.hstack([-I,I,-I,I,Z]),sp.hstack([-eta*I,I/eta,Z,Z,I-prev.tocsr()])]).tocsr(); beq=np.r_[l-pv,np.zeros(n)]
    r=linprog(np.r_[np.zeros(3*n),np.ones(n),np.zeros(n)],A_eq=Aeq,b_eq=beq,bounds=[(0,P)]*(2*n)+[(0,None)]*(2*n)+[(0,cu)]*n,method='highs')
    print(k,r.status,'LP',round(r.fun,2),'motore',round(s['prelievo'],2),'diff%',round(100*(s['prelievo']/r.fun-1),3),'eff',round(s['eff'],3),'cicli',round(s['cicli']))
