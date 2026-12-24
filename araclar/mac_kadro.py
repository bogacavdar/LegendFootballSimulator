"""Eski lig maclarinin kadro kayitlari (veri/mac_kadro.json: ad, mac, ilk 11, gol, dizilisteki sira) -> oyuncu kayitlari.
Taniyanlar mevcut oyuncuya eklenir (o sezon hangi kulupteydi, kac mac oynadi), taninmayanlar yeni oyuncu olur.
Yeni oyuncunun adi, kulubu, maci ve golu gercektir. Dogum yili, mevkisi ve puani tahmindir: oynadigi yillar, dizilisteki yeri,
kulubun o sezonki sirasi, ne kadar oynadigi ve attigi gol. havuz_verisi.py kullanir."""
import json,gzip,re,zlib,hashlib,collections,unicodedata,pathlib
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'
import sys; sys.path.insert(0,str(K/'araclar')); from ayni_kulup import esle,asil
TIP={'KL':[0,-1,-14,2,-2,0],'STP':[-9,-36,-14,-17,3,3],'BEK':[3,-24,-4,-3,0,-3],'DOS':[-7,-14,0,-4,1,2],'OS':[-4,-7,3,1,-9,-3],'OOS':[0,-1,2,3,-34,-13],'KNT':[5,-3,-3,3,-40,-13],'SF':[0,3,-13,-2,-46,0]}   # hesapla.py ile ayni
AGR={'KL':[.22,.18,.05,.25,.1,.2],'STP':[.1,0,.08,.04,.53,.25],'BEK':[.23,.02,.17,.14,.32,.12],'DOS':[.06,.05,.25,.12,.32,.2],'OS':[.1,.12,.35,.23,.1,.1],'OOS':[.13,.22,.27,.32,0,.06],'KNT':[.25,.2,.16,.34,0,.05],'SF':[.18,.44,.08,.18,0,.12]}
def duz(a):
    a=a.lower().replace('ı','i').replace('i̇','i'); return ' '.join(re.sub(r'[^a-z ]',' ',''.join(c for c in unicodedata.normalize('NFD',a) if not unicodedata.combining(c))).split())
def anah(a):
    a=duz(a).replace(' ','_'); a=re.sub(r'(.)\1+',r'\1',a); return a.replace('d','t').replace('b','p').replace('w','v').replace('q','k').replace('y','i').replace('ii','i').replace('u','o')
def uzak(a,b,s=2):
    if abs(len(a)-len(b))>s: return 9
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,z in enumerate(b,1): q.append(min(p[j]+1,q[j-1]+1,p[j-1]+(x!=z)))
        p=q
    return p[-1]
def zar(*a): return zlib.crc32('|'.join(map(str,a)).encode())/2**32   # ayni girdiye ayni sayi
kis=lambda v,a,b: max(a,min(b,v))
GUC=[(1,74),(2,72.5),(3,71),(4,69.5),(5,68),(6,67),(8,66),(10,65),(12,64),(14,63),(16,62),(18,61),(20,60)]
def guc(sira):   # o sezon ligi kacinci bitirdi -> ilk 11'in beklenen gucu
    for (a,p),(b,q) in zip(GUC,GUC[1:]):
        if sira<=b: return p+(q-p)*(sira-a)/(b-a)
    return GUC[-1][1]
def yasE(yas,kl):   # zirvesine gore yas farki
    z=30 if kl else 27; return -min(.28*max(0,z-yas)**1.6,24)-min(.5*max(0,yas-z-3)**1.35,24)
def ozellik(p,mv,ov,boy=None,gol=0):
    t=TIP[mv]; h=2.2 if mv=='KL' else 3.5; r=[(sum(zar(p,i,j) for j in range(4))-2)*1.73*h for i in range(6)]; v=[ov+a+b for a,b in zip(t,r)]
    if mv in('SF','KNT','OOS'): v[1]+=gol
    for _ in range(5):
        d=ov-sum(a*b for a,b in zip(v,AGR[mv])); v=[kis(a+d,12,99) for a in v]
    return [round(a) for a in v]
# --------------------------------------------------------------------------------------------------------------
def elle():   # elle_es.txt: baska yazimlar ve yabanci oyuncularin ulkesi
    A={}; U={}; f=K/'araclar/elle_es.txt'
    for l in f.read_text('utf-8').splitlines() if f.exists() else ():
        if l[:1]=='#': continue
        if ' = ' in l: a,b=l.split(' = '); A[duz(a)]=duz(b)
        elif ' : ' in l: a,b=l.split(' : '); U[duz(a)]=b.strip()
    return A,U
def ek_kadro(ayrinti=None):
    """-> (degisen mevcut oyuncular {kimlik: kayit}, yeni oyuncular {kimlik: kayit})"""
    f=V/'mac_kadro.json'
    if not f.exists(): return {},{}
    M=json.loads(f.read_text('utf-8')); LG=json.loads((V/'ligler.json').read_text('utf-8')); DUZ=ayrinti if ayrinti is not None else []
    EK={}; YENI={}; ESL,UL_=elle(); HD=set(ESL.values())
    for lig,B in M.items():
        TK={q for y in LG[lig] for q,_ in LG[lig][y]}; SI={(q,int(y)):(i+1,len(L)) for y,L in LG[lig].items() for i,(q,_) in enumerate(L)}; KI=B['kisi']
        ilk=min(int(y) for _,_,S in KI for y in S); son=max(int(y) for _,_,S in KI for y in S); D={}; ULK={'TR':'Türkiye'}[lig]
        for g in sorted((V/'oyuncular').glob('*.gz')):
            if not ilk-43<=int(g.name[:4])<=son-15: continue
            for p,c in json.loads(gzip.decompress(g.read_bytes())).items():
                esle(c)
                if not c.get('kadin') and (ULK in (c.get('uyruk') or ()) or any(k[0] in TK for k in c['kulup']) or duz(c['ad']) in HD): D[p]=c
        AD=collections.defaultdict(list); AN=collections.defaultdict(list); KU=collections.defaultdict(list)
        for p,c in D.items():
            AD[duz(c['ad'])].append(p); AN[anah(c['ad'])].append(p)
            for k in c['kulup']:
                if k[0] in TK and k[1]: KU[k[0]].append((p,k[1],k[2] or k[1]+max(1,round((k[3] or 25)/28))))
            for s in c.get('sezon',()):
                if isinstance(s[0],int) and s[2] in TK: KU[s[2]].append((p,s[0],s[0]+1))
        ES={}; SEB=collections.Counter()
        # listede oyunda olmayan bir ada baglanan yazim: arsivdeki iki kayit birlesir
        AR=collections.defaultdict(list)
        for k in KI: AR[duz(k[0])].append(k)
        for k in KI:
            b=ESL.get(duz(k[0]))
            if not b or b==duz(k[0]) or AD.get(b): continue
            h=next((h for h in AR[b] if h[2] and {q for y in h[2] for q in h[2][y]}&{q for y in k[2] for q in k[2][y]}),None)
            if h:
                for y,d in k[2].items():
                    for q,v in d.items():
                        o=h[2].setdefault(y,{}).get(q); h[2][y][q]=v if not o else [o[0]+v[0],o[1]+v[1],o[2]+v[2],o[3] if o[3] is not None else v[3],o[4],*o[5:]]
                k[2].clear(); SEB['yazim birlesti']+=1
        KI[:]=[k for k in KI if k[2]]
        # ayni adli iki oyuncu tek kayitta toplanmissa: bildigimiz oyuncunun o kulupte oldugu sezonlar ona ayrilir
        for i in range(len(KI)):
            ad,tek,S=KI[i]; a=duz(ad); y1,y2=min(map(int,S)),max(map(int,S))
            for p in AD.get(ESL.get(a,a),()):
                if 15<=y1-D[p]['dog'] and y2-D[p]['dog']<=42: break
                Y=[y for y in S if any(p==x and b<=int(y)<=s for q in S[y] for x,b,s in KU[q]) and 15<=int(y)-D[p]['dog']<=42]
                if Y and len(Y)<len(S): KI.append([ad,tek,{y:S.pop(y) for y in Y}]); SEB['ayrildi']+=1; break
        def uygun(p,y1,y2): return 15<=y1-D[p]['dog'] and y2-D[p]['dog']<=42
        def yakin(p,S):   # oynadigi yillara uzaklik (kulup ya da sezon kaydi)
            c=D[p]; Y=[k[1] for k in c['kulup'] if k[1]]+[k[2] for k in c['kulup'] if k[2]]+[int(y) for y in list(c['yil'])[:1]+list(c['yil'])[-1:]]
            return min((abs(int(y)-z) for y in S for z in Y),default=99)
        for i,(ad,tek,S) in enumerate(KI):
            y1,y2=min(map(int,S)),max(map(int,S)); a=duz(ad); an=anah(ad); Q={q for y in S for q in S[y]}
            kulupte=lambda p,e=1: any(p==x and b-e<=int(y)<=s-1+e for y in S for q in S[y] for x,b,s in KU[q])
            if a in ESL:
                C=sorted((p for p in AD.get(ESL[a],()) if uygun(p,y1,y2)),key=lambda p:(not kulupte(p,2),yakin(p,S)))[:1]
                if C: ES[i]=C[0]; SEB['elle']+=1; continue
                SEB['elle bulunamadi '+ad]+=1
            C=[p for p in AD.get(a,()) if uygun(p,y1,y2)]; n='ad'
            if len(C)>1: C=sorted(C,key=lambda p:(not kulupte(p,2),yakin(p,S)))[:1]
            if C and not kulupte(C[0],3) and yakin(C[0],S)>7: C=[]
            if not C:
                n='benzer'; A={x for y in S for q in S[y] for x,b,s in KU[q] if b-1<=int(y)<=s and uygun(x,y1,y2)}; p1=a.split()
                def puan(x):
                    b=duz(D[x]['ad']); p2=b.split()
                    if anah(b)==an or sorted(p1)==sorted(p2): return 0
                    u=uzak(a,b)
                    if u<=2 and len(a)>8: return u
                    if len(p1)>1 and len(p2)>1:
                        if uzak(p1[-1],p2[-1],1)<=(len(p1[-1])>4) and (p1[0][0]==p2[0][0]) and (len(p1[0])<3 or len(p2[0])<3 or uzak(p1[0],p2[0],2)<=2): return 3
                        if set(p1)<=set(p2) or set(p2)<=set(p1): return 3
                    if len(p1)==1 and p1[0] in p2 or len(p2)==1 and p2[0] in p1: return 4
                    return 9
                L=sorted((puan(x),x) for x in A); L=[x for x in L if x[0]<9 and x[0]==L[0][0]]
                if len(L)==1: C=[L[0][1]]
            if not C and not tek:
                n='anahtar'; L=[p for p in AN.get(an,()) if uygun(p,y1,y2) and yakin(p,S)<=3]
                if len(L)==1: C=L
            if C: ES[i]=C[0]; SEB[n]+=1
        # ayni oyuncuya dusen iki kayit ayni sezonda iki ayri kulupte cok mac yaptiysa zayif olani yeni kisi olur
        T=collections.defaultdict(list)
        for i,p in ES.items(): T[p].append(i)
        for p,L in T.items():
            if len(L)<2: continue
            L.sort(key=lambda i:(duz(KI[i][0])!=duz(D[p]['ad']),-sum(v[0] for y in KI[i][2].values() for v in y.values()))); var=set(KI[L[0]][2])
            for i in L[1:]:
                S=KI[i][2]; ort=var&set(S)
                if ort and duz(KI[i][0]) in (duz(D[p]['ad']),*(a for a,b in ESL.items() if b==duz(D[p]['ad']))):   # ayni kisi: o sezon icin bildigimiz kulup kalir
                    for y in ort:
                        bil=lambda T_: any(p==x and b<=int(y)<=s for q in T_[y] for x,b,s in KU[q]); o_=next(KI[j][2] for j in L if j!=i and y in KI[j][2])
                        (o_ if bil(S) and not bil(o_) else S).pop(y)
                    SEB['ayni kisi']+=1; var|=set(S)
                elif ort: del ES[i]; SEB['ayni sezon']+=1
                else: var|=set(S)
        # ---- mevki: dizilisteki sirasi (0 kaleci, 1-4 savunma, 5-7 orta saha, 8-10 hucum) ve golu
        def ozet(S):
            w=[(v[3],v[1]) for y in S for v in S[y].values() if v[3] is not None]; n=sum(b for _,b in w); m=sum(v[0] for y in S for v in S[y].values()); g=sum(v[2] for y in S for v in S[y].values())
            return (sum(a*b for a,b in w)/n if n else None),m,g,sum((v[4] or 0)*v[1] for y in S for v in S[y].values())/max(1,n)
        def mevki(i,S):
            s,m,g,kl=ozet(S); o=g/max(1,m); r=zar(KI[i][0],'mv')
            if kl>.5: return ['KL']
            if s is None: s=5+r*4 if o<.15 else 9
            if s<4.5: return (['STP','BEK'] if r<.32 else ['STP'] if r<.5 else ['BEK','STP'] if r<.66 else ['BEK']) if o<.09 or s<3.6 else ['DOS','STP']
            if s<7.1: return ['OOS','OS'] if o>.13 else (['DOS','OS'] if s<5.4 or r<.3 else ['OS','DOS'] if r<.6 else ['OS','OOS'] if r<.85 else ['OS'])
            if s<8.2 and o<.12: return ['KNT','OOS'] if r<.6 else ['OOS','KNT']
            return ['SF'] if o>.27 or r<.4 else ['SF','KNT'] if o>.16 or r<.62 else ['KNT','SF']
        # ---- puan
        def sezonP(ad,S,mv):   # {yil: o sezonki puan}
            R={}
            for y,d in S.items():
                y=int(y)
                for q,v in d.items():
                    si,n=SI[q,y]; top=2*(n-1); p=v[0]/top; G=guc(si*(18/n if n<16 else 1)); o=v[2]/max(1,v[0]); r=.7 if p>=.75 else -.6 if p>=.5 else -2 if p>=.3 else -3.6 if p>=.15 else -5.5
                    e=kis((o-.2)*13,-2,4.5) if mv in('SF',) else kis((o-.14)*13,-1.5,4) if mv in('KNT','OOS') else kis((o-.06)*14,-.8,3) if mv!='KL' else 0
                    x=(G+r+(e if v[0]>=6 else 0),v[0]+1); R[y]=x if y not in R or R[y][1]<x[1] else R[y]
            o=sum(a*b for a,b in R.values())/sum(b for _,b in R.values()); h=(zar(ad,'p')-.5)*2.6
            return {y:.6*a+.4*o+h for y,(a,_) in R.items()}
        def sezonYaz(c,S):
            var={(s[0],s[2]) for s in c.setdefault('sezon',[])}
            for y,d in sorted(S.items()):
                for q,v in d.items():
                    if (int(y),q) not in var: c['sezon'].append([int(y),1,q,v[0],v[2],v[0],v[2],None])
            c['sezon'].sort(key=lambda s:(s[0] if isinstance(s[0],int) else 0))
            H=collections.defaultdict(list)   # kulup -> eksik yillar
            for y,d in S.items():
                for q in d:
                    if not any(k[0]==q and k[1] and k[1]<=int(y)<=(k[2] or k[1]+1) for k in c['kulup']): H[q].append(int(y))
            for q,ys in H.items():
                ys.sort(); g=[ys[0],ys[0]+1]; L=[g]
                for y in ys[1:]:
                    if y-g[1]<=1: g[1]=y+1
                    else: g=[y,y+1]; L.append(g)
                for b,s in L:
                    m=sum(v[q][0] for y,v in S.items() if b<=int(y)<s and q in v); gl=sum(v[q][2] for y,v in S.items() if b<=int(y)<s and q in v)
                    k=next((k for k in c['kulup'] if k[0]==q and k[1] and (k[1]==s or k[2]==b)),None)   # bitisik kayit varsa uzat
                    if k:
                        if k[1]==s: k[1]=b
                        else: k[2]=s
                        if k[3] is not None: k[3]+=m
                        if k[4] is not None: k[4]+=gl
                    else: c['kulup'].append([q,b,s,m,gl])
            c['kulup'].sort(key=lambda k:(k[1] or 9999,k[2] or 9999))
        yuk=collections.Counter()
        for i,(ad,tek,S) in enumerate(KI):
            if not S: continue
            if i in ES:
                p=ES[i]; c=EK.setdefault(p,D[p]); sezonYaz(c,S); mv=c['mevki'][0]; kl=mv=='KL'
                if not c['yil']: continue
                R=sezonP(ad,S,mv); Y=sorted(map(int,c['yil'])); say=lambda y: min(Y,key=lambda z:abs(z-y))
                for y in range(min(R),max(R)+2):   # puani olmayan yil: en yakin yildan yas farkiyla
                    if str(y) not in c['yil']: z=say(y); v=c['yil'][str(z)]; f=round(yasE(y-c['dog'],kl)-yasE(z-c['dog'],kl)); c['yil'][str(y)]=[kis(v[0]+f,40,95)]+[kis(a+f,12,98) for a in v[1:]]; yuk['yil eklendi']+=1
                if c.get('guven')!=4:   # takimin degismez oyuncusu takimindan cok zayif olamaz
                    for y,r in R.items():
                        m=max(v[0] for v in S[str(y)].values())
                        if m<17: continue
                        for z,o in ((y,1),(y+1,1),(y-1,.5),(y+2,.5)):
                            v=c['yil'].get(str(z)); f=round((r-2.5-v[0])*o) if v else 0
                            if f>1: c['yil'][str(z)]=[v[0]+f]+[kis(a+f,12,98) for a in v[1:]]; yuk['yukseltildi']+=1
                c['yil']=dict(sorted(c['yil'].items(),key=lambda x:int(x[0])))
                continue
            s,m,g,kl=ozet(S); y1,y2=min(map(int,S)),max(map(int,S))
            if tek and m<20: SEB['tek ad atildi']+=1; continue
            mv=mevki(i,S); ka=mv[0]=='KL'; z=(20,33) if not ka else (22,35)
            a,b=y1-z[0]-1.5,y2-z[1]+3   # gencse en gec, yasliysa en erken dogum
            dog=b if y1==ilk and y2<son else a if y2==son and y1>ilk else (a+b)/2; dog=round(kis(dog+(zar(ad,'d')-.5)*3,y2-(38 if ka else 36),y1-17))
            R=sezonP(ad,S,mv[0]); p='V'+hashlib.md5(f'{lig}|{ad}|{y1}|{sorted(S[str(y1)])[0]}'.encode()).hexdigest()[:8]; yil={}
            for y in range(max(dog+17,y1-3),max(y2+1,min(dog+(36 if ka else 33),y2+6))+1):
                n=min(R,key=lambda x:(abs(x-y),x)); f=yasE(y-dog,ka)-yasE(n-dog,ka); f=f if y<n else min(f,0)-(max(0,y-y2-1)*.8 if y>y2 else 0)
                v=round(kis(R[n]+f,42,82)); yil[str(y)]=[v]+ozellik(p,mv[0],v,gol=kis((g/max(1,m)-.18)*22,-5,7))
            c=dict(ad=ad,dog=dog,uyruk=ulke(ad,UL_,ULK),mevki=mv,kulup=[],milli=[],yil=yil,dog_tahmin=1,mevki_tahmin=1,guven=1); sezonYaz(c,S); YENI[p]=c
        DUZ.append((lig,D,KI,ES,SEB,yuk,SI,KU))
    return EK,YENI
def ulke(ad,UL_,ULK):   # yabanci adi: elle yazilan liste, yoksa soyadinin eki; Turkceye ozgu harf varsa yerli
    a=duz(ad)
    if a in UL_: return [UL_[a]] if UL_[a]!='?' else []   # ?: ulkesi bilinmiyor
    if re.search('[ğı]',ad): return [ULK]
    for e,u in ((r'(i[cć]|i[cć]i)$','Yugoslavya'),(r'(escu|eanu)$','Romanya'),(r'(wicz|ski)$','Polonya'),(r'(ov|[a-z]{3}ev|enko|dze|shvili|sky)$','')):
        if re.search(e,ad.lower()): return [u] if u else []
    return [ULK]
if __name__=='__main__':
    A=[]; EK,YENI=ek_kadro(A); print('mevcut oyuncuya eklenen',len(EK),'yeni oyuncu',len(YENI))
    for lig,D,KI,ES,SEB,yuk,SI,KU in A:
        print(lig,dict(SEB),dict(yuk)); print('mevki',collections.Counter(c['mevki'][0] for c in YENI.values())); print('yabanci',[c['ad'] for c in YENI.values() if not c['uyruk']][:80])
