"""Her oyuncunun her sezonki performansi -> veri/form.json.gz  {oyuncu: {yil: [fark, golden gelen fark]}}   (2001-02 sezonu = yil 2002)
python -B -X utf8 araclar/form.py   (veri_yenile.sh basta calistirir, performans.py uygular)
Puanin temeli (un, yas, kulup duzeyi) hesapla.py ve performans.py'den gelir. Burada yalniz "o sezon kendisinden beklenene gore nasil oynadi" olculur, iki yone de gider:
  takim  : takim ligi, kadro gucune gore beklenen siradan iyi mi kotu mu bitirdi. Istatistigi olmayan oyuncu da payini alir
  forma  : gucune ve takimina gore beklenenden cok mu az mi oynadi. Sakatlik olabilir, dususu sinirlidir
  gol    : mevkisine, gucune, ligine gore beklenen gol ile attigi gol (Poisson; az macta kanit zayif, fark kuculur)
Beklentiler butun oyunculardan olculur, lig ve mevki ortalamasi degismez. Ada gore kural yoktur."""
import json,gzip,math,pathlib,collections,sys
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'; sys.path.insert(0,str(K/'araclar'))
import numpy as np, performans as F
F.FORM.clear(); F.FORM['kapali']=1
from ayni_kulup import esle,asil; from mac_kadro import ek_kadro
LG=json.loads((V/'ligler.json').read_text('utf-8')); ALT=('E2','E3','I2','S2','F2','T2'); SUREN=2026   # bitmemis sezonun sirasi ve mac sayisi kanit degildir
TK={}; BOY={}   # (kulup,sezon) -> (lig, sira 0-1), (lig,sezon) -> mac sayisi
for alt in(1,0):
    for l,ys in LG.items():
        if (l in ALT)!=bool(alt): continue
        for y,tk in ys.items():
            BOY[l,int(y)]=2*(len(tk)-1)
            for i,(q,_) in enumerate(tk):
                if q: TK[asil(q),int(y)]=(l,i/max(1,len(tk)-1))
LIGI={k:l for k,(l,_) in TK.items() if l not in ALT}
EK,YENI=ek_kadro()
def hepsi():
    for f in sorted((V/'oyuncular').glob('*.gz')):
        for p,c in json.loads(gzip.decompress(f.read_bytes())).items(): yield p,EK.get(p) or esle(c)
    yield from YENI.items()
GR={'KL':0,'STP':1,'BEK':2,'DOS':3,'OS':4,'OOS':5,'KNT':6,'SF':7}
R=[]; ADI=[]; kat=[]   # oyuncu no, yil, puan, mevki, lig no, mac, gol, takim no
LN={l:i+1 for i,l in enumerate(LG)}; TN={}; 
for p,c in hepsi():
    if c.get('kadin') or c.get('mevki_tahmin')==2 or not c.get('yil') or not c['mevki'] or max(map(int,c['yil']))<1974: continue
    F.ad_duzelt(p,c); F.sezon_temiz(c); e=F.elli(c); F.yukselt(c,LIGI); mm=F.macli(c); n=None; W={}
    for x in c.get('sezon',()):
        if isinstance(x[0],int) and x[2] and x[3]: w=W.setdefault(x[0],{}).setdefault(x[2],[0,0,0]); w[0]+=x[3]; w[1]+=x[4] or 0; w[2]|=x[4] is None
    for ys,v in c['yil'].items():
        y=int(ys); s=y-1
        if s<1973 or s>=SUREN+1: continue
        q=None; m=g=-1
        if s in W:
            q=max(W[s],key=lambda t:W[s][t][0]); m,g,bos=W[s][q]; g=-1 if bos or g>m*1.4 else g
        else:
            A=[d for d in c['kulup'] if d[1] and d[1]<=s<(d[2] or SUREN+2) and d[3]!=0]; q=max(A,key=lambda d:(d[1],-(d[2] or 9999)))[0] if A else None
        k=TK.get((q,s))
        if not k and m<0: continue
        if n is None: n=len(ADI); ADI.append(p); kat.append(.4 if e else 1)
        R.append((n,y,v[0],GR[c['mevki'][0]],LN[k[0]] if k else 0,m,g,TN.setdefault((q,s),len(TN)) if k else -1,y-c['dog']))
    c.clear()
R=np.array(R,np.float32); kat=np.array(kat,np.float32); i,y,r,mv,lg,m,g,t,yas=R.T; i=i.astype(int); mv=mv.astype(int); lg=lg.astype(int); t=t.astype(int); s=y.astype(int)-1
print('oyuncu',len(ADI),'oyuncu-sezon',len(R),'macli',int((m>=0).sum()),'ligi belli',int((t>=0).sum()),flush=True)
# ---- takim
ters=[k for k in TN]; S=np.full(len(TN),np.nan); N=np.zeros(len(TN)); o=np.lexsort((-(r+np.minimum(np.where(m<0,12,m),30)*.25),t)); o=o[t[o]>=0]; b=np.searchsorted(t[o],np.arange(len(TN)+1))
for j in range(len(TN)):
    x=o[b[j]:b[j+1]]; N[j]=len(x)
    if len(x)>=14: S[j]=r[x[:11]].mean()
lj=np.array([LN[TK[k][0]] for k in ters]); sj=np.array([k[1] for k in ters]); oj=np.array([TK[k][1] for k in ters]); H=np.full(len(TN),np.nan)
for j in range(len(TN)):
    if np.isnan(S[j]) or sj[j]>=SUREN: continue
    for gen in(1,3,8):
        x=(lj==lj[j])&(abs(sj-sj[j])<=gen)&~np.isnan(S)
        if x.sum()>=24: break
    else: continue
    # sira -> guc: dogru degil, tepede ve dipte acilan egri (kup terimi)
    u=oj[x]-.5; A=np.stack([np.ones(len(u)),u,u**3],1); k=np.linalg.lstsq(A,S[x],rcond=None)[0]; u=oj[j]-.5; H[j]=k@[1,u,u**3]
fark=np.nan_to_num((H-S)*.6*np.clip((N-13)/8,0,1)); fark=np.clip(fark,-5*np.minimum(1,oj/.2),5.5*np.minimum(1,(1-oj)/.15))   # sampiyon takimin payi eksi, sonuncununki arti olamaz
mac=np.array([BOY.get((TK[k][0],k[1]),34) for k in ters]); pay=np.where((m>=0)&(t>=0),np.minimum(1,m/mac[t]),np.nan)
dt=np.where(t>=0,fark[t]*np.where(np.isnan(pay),.85,.45+.55*np.nan_to_num(pay)),0); r1=r+dt
# ---- forma: beklenen oynama payi = f(gucu - takiminin gucu), dilim dilim olculur
Hs=np.where(np.isnan(H),S,S+fark); fa=np.where(t>=0,r1-Hs[t],np.nan); ok=~np.isnan(fa)&~np.isnan(pay)&(s<SUREN); da=np.zeros(len(R))
kl=mv==0
for gr in(kl,~kl):
    x=np.where(ok&gr)[0]; c=np.clip(np.round(fa[x]/2).astype(int),-12,6); ort=np.array([pay[x[c==a]].mean() if (c==a).sum()>200 else np.nan for a in range(-12,7)])
    print('oynama payi',np.round(ort,2)); q=~np.isnan(ort); bek=np.interp(fa[x],np.arange(-12,7)[q]*2,ort[q]); da[x]=np.clip((pay[x]-bek)*6,-2,3)
r2=r1+da
# ---- gol: log(beklenen gol/mac) = mevki + lig + egim*(puan-70), Poisson; puan ~ N(beklenen, SIG)
SIG=5.5; gx=np.where((g>=0)&(m>=5)&(mv>=4))[0]; dg=np.zeros(len(R)); EG=np.zeros(8)
for a in(4,5,6,7):
    x=gx[mv[gx]==a]; L=sorted(set(lg[x])); z=np.stack([(r2[x]-70)/10]+[(lg[x]==l)*1. for l in L],1); w=np.zeros(z.shape[1]); w[1:]=math.log(g[x].sum()/m[x].sum())
    for _ in range(12):
        mu=m[x]*np.exp(z@w); w+=np.linalg.solve((z*mu[:,None]).T@z+np.diag([1]+[20]*len(L)),z.T@(g[x]-mu)-np.r_[0,20*(w[1:]-np.average(w[1:]))])
    # egim olcumu puandaki hata yuzunden kucuk cikar; en az .55 (10 puan = 1,7 kat gol)
    e=max(w[0],.55)/10; mu=m[x]*np.exp(z@w); fz=.07*mu**2+mu; dg[x]=np.clip(SIG**2*e*(g[x]-mu)*mu/fz/(1+SIG**2*e*e*mu*mu/fz),-5,7)*({4:.6,5:.9}.get(a,1)); EG[a]=w[0]
    bos=(g[x]==0)&(mu>=7); dg[x[bos]]=0; print('golu yazilmamis',int(bos.sum()))   # en az 7 gol beklenirken 0: kaynakta gol yok demektir, kanit sayilmaz
    print('mevki',a,'egim',round(w[0],2),'ort fark',round(dg[x].mean(),2),'dagilim',np.round(np.percentile(dg[x],[5,25,50,75,95]),1))
dg=np.where(mv==4,np.maximum(dg,-1.5),dg)                       # orta sahanin isi yalniz gol degildir
d=np.clip(dt+da+dg,-7,8); u=np.where(d>0,np.clip((100-r)/18,.3,1),1); d=d*u*kat[i]; dg=dg*u*kat[i]   # tepede yer daralir: 90'lik oyuncu 70'lik kadar yukselemez
d=np.where(kat[i]<1,np.clip(d,-2,2),d)
# ---- sezonlar arasi: kendi sezonu agir basar, komsu sezonlar hafifce. Kaniti olmayan sezon oncekinin yarisini tasir
O=collections.defaultdict(dict)
for a,yy,x,gg in zip(i.tolist(),y.astype(int).tolist(),d.tolist(),dg.tolist()): O[a][yy]=(x,gg)
C={}
for a,ys in O.items():
    son=max(ys); u={}
    if son==SUREN and SUREN+1 not in ys or son==SUREN+1:
        x,gg=ys.get(SUREN,(0,0)); z=ys.get(SUREN+1,(0,0)); ys[SUREN+1]=(.5*x+.7*z[0],.5*gg+.7*z[1])
    for yy,(x,gg) in ys.items():
        k=[ys[n] for n in(yy-1,yy+1) if n in ys]; f=.78*x+.22*sum(n[0] for n in k)/len(k) if k else .9*x
        if round(f): u[yy]=[round(f),round(.8*gg)]
    if u: C[ADI[a]]=u
with open(V/'form.json.gz','wb') as f, gzip.GzipFile('','wb',9,f,mtime=0) as z: z.write(json.dumps(C,separators=(',',':')).encode())
A=np.array([v[0] for u in C.values() for v in u.values()]); print('yazilan oyuncu',len(C),'sezon',len(A),'ortalama',round(float(A.sum()/len(R)),3),'yukselen',int((A>0).sum()),'dusen',int((A<0).sum()),'dagilim',np.percentile(A,[1,10,50,90,99]),'MB',round((V/'form.json.gz').stat().st_size/1e6,1))
