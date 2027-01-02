"""Suren sezonun gercek kadrolari -> veri/guncel_kadro.json (havuz_verisi.py kullanir). Once: guncel_cek.py kulup, kisi, takim
{'yil':2026,'kulup':{kimlik:{'t':tarih,'L':[[oyuncu,numara,kiralik]]}},'yeni':{oyuncu:kayit}}
Yeni oyuncu ancak kendi Vikipedi sayfasi varsa kesindir (adi, yasi, mevkisi, kulupleri oradan). Sayfasi olmayan, kulubun 6 hafta onceki listesinde de varsa alinir, yoksa yalniz kadro 20 kisiden azsa alinir; yasi tahmindir.
Puan: verimizdeki oyuncularda ayni ligde yas, kulubun gucu ve mac sayisinin puana etkisi olculur, yeni oyuncuya o uygulanir."""
import json,gzip,pathlib,re,collections,sys,hashlib,math
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'; H=K.parent/'veri/guncel_ham'; sys.path.insert(0,str(K/'araclar'))
from guncel_ayik import ayikla; from viki_ayikla import sayfa; from mac_kadro import duz,anah,uzak,yasE,ozellik,kis,zar; from ayni_kulup import esle,asil
YIL=2026; oku=lambda a:json.loads((H/a).read_text('utf-8')); D={}
for g in sorted((V/'oyuncular').glob('*.gz')):
    if int(g.name[:4])>=1980:
        for p,c in json.loads(gzip.decompress(g.read_bytes())).items():
            if not c.get('kadin'): D[p]=esle(c)
BS=oku('baslik.json'); KS=oku('kulup.json'); KM=oku('kimlik.json'); KI=oku('kisi.json'); TM,GC=[oku(a) if (H/a).exists() else {} for a in ('takim.json','gecmis.json')]
T=json.loads((V/'takimlar.json').read_text('utf-8')); LG=json.loads((V/'ligler.json').read_text('utf-8')); LIG={asil(q):l for l,v in LG.items() for q,_ in v.get(str(YIL),()) if q}
SU=collections.defaultdict(list); ADI=collections.defaultdict(list)   # kulup -> su an orada bildiklerimiz; ad -> oyuncular
for p,c in D.items():
    ADI[duz(c['ad'])].append(p)
    for k in c['kulup']:
        if k[1] and k[1]<=YIL and (not k[2] or k[2]>=YIL): SU[k[0]].append(p)
say=collections.Counter(); KU={}; ULK=collections.defaultdict(collections.Counter); ACIK={}
def benzer(ad,q,ps):   # baglantisi olmayan ad: o kulupteki bildiklerimiz, sonra ayni adli ve ayni mevkide tek oyuncu
    G={'GK':{'KL'},'DF':{'STP','BEK','DOS'},'MF':{'OS','DOS','OOS','KNT','BEK'},'FW':{'SF','KNT','OOS'}}.get(ps,set()); a=duz(ad); p1=a.split(); L=[]
    for p in SU[q]:
        b=duz(D[p]['ad']); p2=b.split()
        if a==b: return p
        if not set(D[p]['mevki'])&G and D[p].get('mevki_tahmin')!=2: continue
        if anah(a)==anah(b) or len(a)>8 and uzak(a,b)<=2 or p1 and p2 and p1[-1]==p2[-1] and p1[0][0]==p2[0][0]: L.append(p)
    if len(L)==1: return L[0]
    L=[p for p in ADI.get(a,()) if set(D[p]['mevki'])&G and 1988<=D[p]['dog']<=2010 and max(map(int,D[p]['yil']),default=0)>=2024]
    return L[0] if len(L)==1 and len(p1)>1 else None
for q0,l in sorted(LIG.items()):
    e=BS.get(q0,{}).get('en') or next((BS[x]['en'] for x in BS if asil(x)==q0 and 'en' in BS[x]),None)
    if e not in KS: say['sayfasiz']+=1; continue
    L,t=ayikla(KS[e][1])
    if t and t<f'{YIL}-07':   # sayfadaki tarih unutulmus olabilir: bu yil gelenler listede, bu yil gidenler degilse liste gunceldir
        B=[p for p in (KM.get(x[2]) for x in L) if p in D]; gel=sum(any(k[0]==q0 and (k[1] or 0)>=YIL for k in D[p]['kulup']) for p in B); git=sum(p not in SU[q0] and max((k[1] or 0 for k in D[p]['kulup']),default=0)>=YIL for p in B)
        if gel<4 or git*3>gel: say['eski liste']+=1; print('eski liste',l,e,t,gel,git); continue
        say['tarihi eski, kadrosu guncel']+=1; print('guncel sayildi',l,e,t,gel,git)
    A=[]; acik=[]
    for no,ad,b,ps,ul,kira in L:
        p=KM.get(b) or None
        if p and p not in D and b not in KI: say['sayfasi okunmadi']+=1; p=None
        if p in D and YIL-D[p]['dog']>41 and p not in SU[q0]: print('yasi tutmuyor',e,ad,D[p]['dog']); say['yasi tutmuyor']+=1; continue
        if not p: p=benzer(ad,q0,ps); say['adla bulundu']+=bool(p)
        if not p: acik.append([no,ad,ps,ul,kira,b]); continue
        if p in D and D[p]['uyruk']: ULK[ul][D[p]['uyruk'][0]]+=1
        if p not in [x[0] for x in A]: A.append([p,no,kira,b,ps,ul])
    es={(x[0],duz(x[1])) for x in GC.get(e,[0,[]])[1]}; KU[q0]=dict(t=t,L=A,l=l,n=len(L),ul=collections.Counter(x[4] for x in L).most_common(1)[0][0]); ACIK[q0]=[x+[(x[0],duz(x[1])) in es and x[0]>0] for x in acik]
UL={a:c.most_common(1)[0][0] for a,c in ULK.items() if a}
# iki kadroda gorunen oyuncu: kiralik oldugu, yoksa listesi daha yeni olan, yoksa yeni gittigi kulup
Y=collections.defaultdict(list)
for q,k in KU.items():
    for x in k['L']: Y[x[0]].append((x[2],k['t'],x[0] not in SU[q],q))
for p,L in Y.items():
    if len(L)>1:
        q=max(L)[3]; say['iki kadroda']+=1
        for *_,r in L:
            if r!=q: KU[r]['L']=[x for x in KU[r]['L'] if x[0]!=p]
AM=((r'goalkeep|keeper',['KL']),(r'cent(re|er|ral)[- ]?(back|def)|sweeper|stopper',['STP']),(r'(full|left|right|wing|side)[- ]?back|wingback|fullback',['BEK']),(r'defensive mid|holding mid',['DOS']),(r'attacking mid|second str|playmaker',['OOS']),(r'wing|(left|right|wide)[- ](mid|forw)|outside',['KNT']),(r'midfield',['OS']),(r'striker|cent(re|er)[- ]forw|forward|attacker',['SF']),(r'defen[dcs]',['?D']))
def mevkiler(w,ps,boy):
    R=[]; t=0
    for x in re.split(r'[,/;•]|\band\b',' , '.join(w)):
        for a,m in AM:
            if re.search(a,x.lower()): R+=m; break
    R=list(dict.fromkeys(R)); kesin=[m for m in R if m!='?D']; D_={'STP','BEK'}
    if '?D' in R:
        if set(kesin)&D_: R=kesin
        else: R=[m if m!='?D' else 'STP' if (boy or 183)>=185 else 'BEK' for m in R]; t=1
    if not R: R=[{'GK':'KL','DF':'STP','FW':'SF'}.get(ps,'OS')]; t=1
    if ps=='GK': R=['KL']
    return R[:3],t
mac=lambda c:sum((k[3] or 0) for k in c['kulup'])
# puan olcusu: bilinen oyuncular
def ov(p): y=D[p]['yil']; z=min(y,key=lambda a:abs(int(a)-YIL-1)); return y[z][0]
MED={}
for q,k in KU.items():
    v=sorted((ov(x[0]) for x in k['L'] if x[0] in D and D[x[0]]['yil']),reverse=True)[:14]
    if len(v)>=8: MED[q]=sum(v)/len(v)
LM=collections.defaultdict(list)
for q,m in MED.items(): LM[LIG[q]].append(m)
med=lambda q: MED.get(q) or sorted(LM[LIG[q]])[len(LM[LIG[q]])//4]
oz=lambda yas,m,kl: (1,min(m,250)**.5,yasE(yas,kl),1.*kl)
def coz(X,Z):   # en kucuk kareler
    n=len(X[0]); A=[[sum(a[i]*a[j] for a in X)+(1e-6 if i==j else 0) for j in range(n)]+[sum(a[i]*z for a,z in zip(X,Z))] for i in range(n)]
    for i in range(n):
        p=max(range(i,n),key=lambda r:abs(A[r][i])); A[i],A[p]=A[p],A[i]
        for r in range(n):
            if r!=i: f=A[r][i]/A[i][i]; A[r]=[a-f*b for a,b in zip(A[r],A[i])]
    return [A[i][n]/A[i][i] for i in range(n)]
X=[];Z=[]
for q in MED:
    for x in KU[q]['L']:
        if x[0] in D and D[x[0]]['yil']: c=D[x[0]]; X.append(oz(YIL+1-c['dog'],mac(c),c['mevki'][0]=='KL')); Z.append(ov(x[0])-MED[q])
W=coz(X,Z); hata=(sum((z-sum(a*b for a,b in zip(W,x)))**2 for x,z in zip(X,Z))/len(Z))**.5; print('olcu',[round(w,2) for w in W],'hata',round(hata,1),'ornek',len(X))
def puanla(p,q,dog,m,mv):
    kl=mv=='KL'; o=kis(med(q)+sum(a*b for a,b in zip(W,oz(YIL+1-dog,m,kl)))+(zar(p,'g')-.5)*3,40,82); R={}
    for y in range(max(dog+17,YIL-3),max(YIL+1,min(dog+(37 if kl else 35),YIL+8))+1): v=round(kis(o+yasE(y-dog,kl)-yasE(YIL+1-dog,kl),40,84)); R[str(y)]=[v]+ozellik(p,mv,v)
    return R
YENI={}; TAR={}
for q,k in KU.items():
    A=[]
    for p,no,kira,b,ps,ul in k['L']:
        if p in D:   # kaleci mi degil mi ve bizde bilinmeyen mevki: listedeki dogrudur
            c=D[p]; r=[p,no,kira]; m=c['mevki']; A.append(r); say['var']+=1
            if ps and ((ps=='GK')!=(m[:1]==['KL']) or c.get('mevki_tahmin')==2 and m[0] not in {'GK':('KL',),'DF':('STP','BEK'),'MF':('OS','DOS','OOS'),'FW':('SF','KNT')}.get(ps,m)): r.append(mevkiler([],ps,c.get('boy'))[0][0]); say['mevkisi duzeldi']+=1
            elif c.get('mevki_tahmin')==2: r.append(m[0]); say['mevkisi kesinlesti']+=1
            if not c['yil']: r+=[0]*(4-len(r))+[puanla(p,q,c['dog'],mac(c),r[3] or m[0])]; say['puansiz']+=1
            continue
        o=sayfa(KI[b]) or {}; dog=o.get('dog')
        if not dog:
            m=re.search(r'\{\{birth date[^}]*?\|(19[89]\d|20[01]\d)\|',KI[b],re.I) or re.search(r'born[^)]{0,40}?(19[89]\d|200\d|2010)',KI[b]); dog=int(m[1]) if m else None
        if not dog or not 1980<=dog<=2011: say['dogumu yok']+=1; ACIK[q].append([no,re.sub(r' \(.*','',b),ps,ul,kira,b,True]); continue
        mv,mt=mevkiler(o.get('mev') or [],ps,o.get('boy')); kul=[]
        for a in o.get('kul',()):
            t=asil(TM.get(a[2]) or '')
            if a[0] and t in T and a[0]<=YIL: kul.append([t,a[0],a[1],a[5],a[6]])
        c=dict(ad=re.sub(r'\s*\([^)]*\)$','',b) if len(b.split())<4 or not o.get('ad') else o['ad'],dog=dog,uyruk=[UL[ul]] if ul in UL else [],mevki=mv,kulup=kul,milli=[],yil={},guven=3)
        if o.get('boy'): c['boy']=o['boy']
        if mt: c['mevki_tahmin']=1
        w=' '.join(o.get('mev') or []).lower(); t_=('L' if 'left' in w else '')+('R' if 'right' in w else '')
        if t_ and p[0]=='Q': TAR[p]=t_
        c['yil']=puanla(p,q,dog,mac(c),mv[0]); YENI[p]=c; A.append([p,no,kira]); say['yeni']+=1
    # sayfasi olmayanlar: yalniz kadro eksikse, uydurma ekleme gorunen (40'tan uzun) listeden hic
    for no,ad,ps,ul,kira,b,es in sorted(ACIK[q],key=lambda x:(not x[6],x[2]!='GK' if sum((D.get(a[0]) or YENI.get(a[0]))['mevki'][0]=='KL' for a in A)<2 else 0,x[0] or 99)):
        kl=sum((D.get(a[0]) or YENI[a[0]])['mevki'][0]=='KL' for a in A)
        if k['n']>40 or len(A)>=(40 if es else 20) and not (ps=='GK' and kl<2) or not es and len(ad.split())<2: continue   # tek adli oyuncu (Brezilyalilar) ancak eski listede de varsa
        p='V'+hashlib.md5(f'guncel|{q}|{ad}'.encode()).hexdigest()[:8]; yb=ul!=k['ul']; yl_=re.search(r'born (?:\w+ )*(19[89]\d|20[01]\d)',b or ''); dog=int(yl_[1]) if yl_ else YIL-(24 if yb else 19 if no>40 else 22)-round(zar(p,'d')*3); mv,_=mevkiler([],ps,None)
        if ps=='DF' and zar(p,'m')<.45: mv=['BEK']
        YENI[p]=dict(ad=ad,dog=dog,uyruk=[UL[ul]] if ul in UL else [],mevki=mv,kulup=[],milli=[],yil=puanla(p,q,dog,max(5,(YIL-dog-19)*20) if yb else 5,mv[0]),dog_tahmin=0 if yl_ else 1,mevki_tahmin=1,guven=1); A.append([p,no,kira]); say['sayfasiz eklendi']+=1
    k['L']=A
f_=V/'taraf.tsv'; s_=f_.read_text('utf-8'); var={x.split('\t')[0] for x in s_.splitlines()}
f_.write_text(s_.rstrip('\n')+'\n'+''.join(f'{p[1:]}\t{t}\n' for p,t in sorted(TAR.items()) if p[1:] not in var),'utf-8')
C={q:dict(t=k['t'],L=k['L']) for q,k in KU.items() if len(k['L'])>=14}
for q in KU:
    if q not in C: print('az',LIG[q],T[q]['ad'],len(KU[q]['L']),'/',KU[q]['n'])
(V/'guncel_kadro.json').write_text(json.dumps(dict(yil=YIL,kulup=C,yeni=YENI),ensure_ascii=False,separators=(',',':')),'utf-8')
print('kulup',len(C),dict(say)); print('uyruk',len(UL),{a:u for a,u in list(UL.items())[:12]}); b=collections.Counter(len(k['L']) for k in C.values()); print('boy',sorted(b.items()))
