"""Gercek sezon istatistiginden iki sey: kim o sezon hangi kulupteydi, golcunun puani golune yakisiyor mu.
c['sezon'] satiri: [sezon, duzey, kulup, lig maci, lig golu, toplam mac, toplam gol, _]. Sezon 1999 = 1999-2000."""
import collections
LIGK={'EN':0,'ES':0,'IT':0,'DE':0,'FR':-2,'BR':-4,'PT':-4,'NL':-4,'TR':-4,'D2':-8,'D3':-14}   # digerleri -8
GOL=[(10,72),(15,77),(20,81),(25,84),(30,87),(35,89),(42,91)]
def taban(g,k):
    if g<GOL[0][0]: return 0
    for (a,p),(b,q) in zip(GOL,GOL[1:]):
        if g<=b: return p+(q-p)*(g-a)/(b-a)+k
    return GOL[-1][1]+k
def macli(c):
    """sezon -> {kulup: mac}"""
    R=collections.defaultdict(dict)
    for x in c.get('sezon',()):
        if isinstance(x[0],int) and x[2]:
            m=max(x[3] or 0,x[5] or 0)
            if m: R[x[0]][x[2]]=R[x[0]].get(x[2],0)+m
    return R
def golu(c,t,y):
    m=g=0
    for x in c.get('sezon',()):
        if x[0]==y and x[2]==t: m+=x[3] or 0; g+=x[4] or 0
    return [m,g] if m and g<=m*1.4 else None
SONYIL=2026   # verinin bittigi yil: suren sezon (2026-27) icin bir sonraki yilin puani yastan tahmin edilir
def uzat(c):
    """2027 puani: gencler son yilki artisa gore yukselir, yaslananlar duser. Yalnizca hala oynayanlar"""
    a,b=str(SONYIL),str(SONYIL+1); v=c['yil'].get(a)
    if not v or b in c['yil'] or not any(d[1] and not d[2] for d in c['kulup']): return
    o=c['yil'].get(str(SONYIL-1)); f=v[0]-o[0] if o else 0; yas=SONYIL+1-c['dog']; kl='KL' in c['mevki'][:1]
    d=max(1,min(3,f)) if yas<=20 else max(0,min(2,f)) if yas<=23 else 0 if yas<=(34 if kl else 30) else -1 if yas<=(37 if kl else 33) else -2
    c['yil'][b]=[max(40,min(97,v[0]+d))]+[max(12,min(98,x+d)) for x in v[1:]]
import pathlib
ELLE={}
for s_ in (pathlib.Path(__file__).resolve().parent/'elle_puan.txt').read_text('utf-8').splitlines():
    if s_.strip() and s_[0]!='#': a_,d_,x_=[i.strip() for i in s_.split('|')]; ELLE[a_,int(d_)]=[tuple(map(int,i.split(':'))) for i in x_.split()]
def elle_(c):
    """Son yillarin tanidik yildizlari: puani elle yazilanlar. Ozellikler ayni farkla kayar"""
    L=ELLE.get((c['ad'],c['dog'])) or ELLE.get((c.get('ad0'),c['dog']))
    if not L or not c['yil']: return False
    for (y1,p1),(y2,p2) in zip(L,L[1:]):
        for y in range(y1,y2+1):
            v=c['yil'].get(str(y))
            if v: d=round(p1+(p2-p1)*(y-y1)/(y2-y1))-v[0]; c['yil'][str(y)]=[v[0]+d]+[max(12,min(98,x+d)) for x in v[1:]]
    ELLE[c['ad'],c['dog'],'ok']=1; return True
AD_={}
for s_ in (pathlib.Path(__file__).resolve().parent/'elle_ad.txt').read_text('utf-8').splitlines():
    if s_.strip() and s_[0]!='#': a_,d_=[i.strip() for i in s_.split('|')]; AD_[a_]=d_
f_=pathlib.Path(__file__).resolve().parent/'ad_kisa.txt'; KISA_=dict(s_.split('|') for s_ in f_.read_text('utf-8').splitlines() if s_ and s_[0]!='#') if f_.exists() else {}   # bilinen ad (ad_kisa.py)
import re
KUCUK_=re.compile(r"^(de|da|do|dos|das|del|di|du|la|le|van|von|der|den|ter|ten|bin|ibn|al|el|y|e|i|zu|af|of|[a-zçğıöşü]{1,3}[-'’].*|van-der-.*)$")
def ad_duzelt(p,c,kisa=1):
    """Kaynakta bozuk yazilmis adlar: once elle_ad.txt, sonra genel temizlik (parantezli yil, esittir isareti, gorunmez karakter, kucuk harfle baslayan soyad)"""
    a=AD_.get(p) or ' '.join(re.sub(r'\s*\(\d{4}\)$','',re.sub('[\u0307\ufe20\ufe21\xad]','',re.sub('[\xa0\u202f]',' ',c['ad']))).replace('=','').split())
    k=a.split(' ')
    if p not in AD_ and any(w[:1].islower() and not KUCUK_.match(w) for w in k): a=' '.join(w if i and KUCUK_.match(w) else ('-'.join(q[:1].upper()+q[1:] for q in w.split('-')) if w[:1].islower() else w) for i,w in enumerate(k))
    c['id_']=p; c['ad0']=a; c['ad']=kisa and p not in AD_ and KISA_.get(p) or a   # ad0: elle_puan.txt ve DUZ uzun adla da bulunur
def sezon_temiz(c):
    """Kaynagin bozuk sezon satirlari. Tek kulupte bir sezonda 60 lig macini asan satir toplam satiridir, atilir; ayni satirin tekrari ve ayni kulubun 60'i asan ikinci satiri sayilmaz. Kalecinin yedigi gol attigi gol gibi yazilmissa (bir sezonda maclarin %40'indan cok) gol bos sayilir. Alex, Chilavert gibi gercekten atanlara dokunmaz"""
    S=c.get('sezon'); kl='KL' in c['mevki'][:1]
    if S:
        L=[]; G=collections.defaultdict(list)
        for x in S:
            if not isinstance(x[0],int) or not 1860<=x[0]<=SONYIL+1 or (x[3] or 0)>60: continue
            if (x[3] or 0)>46 and any(d[0]==x[2] and d[3]==x[3] and d[1] and d[2] and d[2]-d[1]>1 for d in c['kulup']): continue   # kulupteki butun yillarin toplami tek sezona yazilmis
            x=list(x)
            if (x[5] or 0)>90 or x[5] is not None and x[3] and x[5]<x[3]: x[5]=x[6]=None
            if x[3] and x[2]:
                g=G[x[0],x[2]]
                if any(a[3:5]==x[3:5] and a[1]==x[1] for a in g): continue
                g.append(x)
            L.append(x)
        # Yil etiketi iki satirda ayni yazilmis: ikisi bir sezona sigmaz ve komsu sezon bossa ilk satir onceki, yoksa ikinci satir sonraki yila gecer
        # 5 macin altindaki satirlar sayilmaz: ikinci takim kaydi ya da bir iki maclik kiralik olabilir
        yl={x[0] for x in L}; dolu={x[0] for x in L if x[3] is None or x[3]>=5}
        for (y,k),g in list(G.items()):
            iki=[a for a in g if a[3]>=5]
            if len(iki)==2 and sum(a[3] for a in iki)>42:
                if y-1 not in yl: q=iki[0]; q[0]=y-1
                elif y+1 not in dolu: q=iki[1]; q[0]=y+1
                else: continue
                g[:]=[a for a in g if a is not q]
        for g in G.values():
            if len(g)>1 and sum(a[3] for a in g)>60: m=max(g,key=lambda a:a[3]); L=[x for x in L if x is m or not any(x is a for a in g)]
        c['sezon']=L
    if kl:
        yen=any((x[3] or 0)>=5 and (x[4] or 0)>x[3]*.4 for x in c.get('sezon',()))
        for x in c.get('sezon',()):
            if yen or (x[4] or 0)>1 and x[4]>(x[3] or 0)*.4: x[4]=x[6]=None
        for d in c['kulup']:
            if d[4] and (yen or d[4]>5 and d[4]>(d[3] or 0)*.4): d[4]=None
def kulup_temiz(d,dog):
    """Kulup gecmisindeki ters ya da imkansiz yillar: bir iki yil farkla ters yazilanlar yer degistirir, sonra tek rakamlik yazim hatasi (1989-1983 -> 1989-1993), sonra yer degismis yillar (2021-2020), yoksa bitis baslangica cekilir. Baslangici duzelmeyen satir None doner; yil yazilmis mac sayisi bosalir"""
    t,b,s,m,g=d
    if not dog+10<=b<=SONYIL+1:
        b=next((x for x in (b+100,b-100,b+1000) if dog+14<=x<=(s or SONYIL)),None)
        if b is None: return None
    if s and SONYIL+1<s<=SONYIL+10: s=None   # sozlesmenin bitecegi yil yazilmis
    if s and (s<b or s>SONYIL+10):
        if 0<b-s<=2 and s>=dog+14: b,s=s,b
        r=str(s); A=[int(r[:i]+k+r[i+1:]) for i in (2,1,0) for k in '0123456789']
        s=s if s>=b and s<=SONYIL+1 else next((x for x in A if b<=x<=min(b+12,SONYIL+1)),None) or (None if s>SONYIL or b-s>15 or s<dog+14 else s) or b
        if s<b: b,s=s,b
    if m and m>60*((s or SONYIL+1)-b+1): m=g=None
    return [t,b,s,m,g]
def yukselt(c,lig):
    if c['yil']: uzat(c)
    n=0
    e=elle_(c)
    if not e: n=yukselt_(c,lig); n=seviye(c,lig) or n
    form_(c)
    if not e: tavan_(c)
    ozellik_(c); return n
FORM={}
def elli(c): return c.get('guven')==4 or bool(ELLE.get((c['ad'],c['dog'])) or ELLE.get((c.get('ad0'),c['dog'])))
def form_(c):
    """O sezonki performans: veri/form.json.gz (form.py). Puan iki yone de gider; hucumcuda farkin coguna sut ve dripling karsilik gelir"""
    if 'kapali' in FORM or c.get('form_'): return
    if not FORM:
        import json,gzip; f=pathlib.Path(__file__).resolve().parent.parent/'veri/form.json.gz'; FORM.update(json.loads(gzip.decompress(f.read_bytes())) if f.exists() else {}); FORM['']={}
    c['form_']=1
    for y,(d,g) in FORM.get(c.get('id_'),{}).items():
        v=c['yil'].get(y)
        if not v: continue
        n=max(40,min(98 if v[0]>97 else 97,v[0]+d)); f=n-v[0]; h=max(-abs(f),min(abs(f),g)) if set(c['mevki'][:1])&{'SF','OOS','KNT'} else 0
        c['yil'][y]=[n]+[max(12,min(98,round(a+f+h*k))) for a,k in zip(v[1:],(-.3,.35,-.3,-.1,-.8,-.3))]
AGR={'STP':[.1,0,.08,.04,.53,.25],'BEK':[.23,.02,.17,.14,.32,.12],'DOS':[.06,.05,.25,.12,.32,.2],'OS':[.1,.12,.35,.23,.1,.1],'OOS':[.13,.22,.27,.32,0,.06],'KNT':[.25,.2,.16,.34,0,.05],'SF':[.18,.44,.08,.18,0,.12]}   # motor.js'teki AGR ile ayni
def ozellik_(c):
    """Iki genel kural, guc degismez. Ikinci mevkisi bek olan kanat: savunmasi iki mevkinin ortalamasi (+20), gucunu asmaz. 31 yasindan sonra hiz en cok 94-2,4x(yas-30); inen pay, mevkinin agirligiyla oteki ozelliklere dagilir ki agirlikli toplam ayni kalsin"""
    m=c['mevki']
    if not m or m[0] not in AGR or c.get('kadin') or c.get('oz_'): return
    c['oz_']=1; w=AGR[m[0]]; bek=m[0]=='KNT' and m[1:2]==['BEK']
    for y,v in c['yil'].items():
        if len(v)<7: continue
        if bek: v[5]=max(v[5],min(v[5]+20,v[0]))
        t=round(94-2.4*(int(y)-c['dog']-30))
        if int(y)-c['dog']>30 and v[1]>t:
            d=(v[1]-t)*w[0]; v[1]=t
            ek=collections.Counter()
            while d>0:   # birer puan: once en az artan, esitlikte agirligi buyuk olan
                L=[i for i in range(1,6) if w[i] and v[i+1]<98 and w[i]<=d*2]
                if not L: break
                i=min(L,key=lambda i:(ek[i],-w[i])); ek[i]+=1; v[i+1]+=1; d-=w[i]
TAVAN=68; _MIL=set()
def ilk_sezon(c):
    """Ilk resmi macini oynadigi sezon. Yalnizca kaydi tam olanlarda: tablodaki maclar o kulupteki toplami tutar, oncesinde baska kulupte mac ve A milli takim yok. Emin degilse None"""
    O=[x for x in c.get('sezon',()) if isinstance(x[0],int) and x[2] and max(x[3] or 0,x[5] or 0)]
    if not O: return None
    F=min(x[0] for x in O); q={x[2] for x in O if x[0]==F}; K=[k for k in c['kulup'] if k[1]]
    d=max((k for k in K if k[0] in q and k[1]<=F<=(k[2] or SONYIL+1) and k[3]),key=lambda k:k[1],default=None)
    if not d or abs(sum(x[3] or 0 for x in O if x[2]==d[0] and x[0]<=(d[2] or SONYIL+1))-d[3])>2 or any(k is not d and k[1]<F and k[3]!=0 and k[0]!=d[0] for k in K): return None
    if not _MIL:
        import json; _MIL.update(t for t,x in json.loads((pathlib.Path(__file__).resolve().parent.parent/'veri/takimlar.json').read_text('utf-8')).items() if x['tur']=='milli')
    return None if any(k[0] in _MIL and k[3] and k[1] and k[1]<=F for k in c['milli']) else F
def tavan_(c):
    """Henuz hic resmi maca cikmamis 21 yas ve alti oyuncu TAVAN'i asmaz (Sagna 2002'de Auxerre'in yedek takimindaydi). Ilk macini oynadigi sezondan sonrasina dokunmaz. 68: alti buyuk ligde o sezon 1-10 mac oynayan genclerin ust ceyregi 64-66"""
    if c.get('guven')==4 or c.get('kadin'): return
    L=[y for y,v in c['yil'].items() if v[0]>TAVAN and int(y)-c['dog']<=21]
    if not L: return
    F=ilk_sezon(c)
    for y in L:
        if F and int(y)<=F: v=c['yil'][y]; d=v[0]-TAVAN; c['yil'][y]=[TAVAN]+[max(12,x-d) for x in v[1:]]
def yukselt_(c,lig):
    """lig: (kulup,yil)->lig kodu. Hucumcunun puani attigi gole gore cok dusukse o yil ve komsu yillar yukselir. Elle puanlananlara (guven 4) dokunmaz"""
    if c.get('guven')==4 or not c['yil'] or not set(c['mevki'])&{'SF','OOS','KNT'}: return 0
    ek=collections.defaultdict(float); G=collections.Counter()
    for x in c.get('sezon',()):
        if not isinstance(x[0],int): continue
        l=lig.get((x[2],x[0])); m,g=x[3] or 0,x[4] or 0
        if l and m>=8 and g<=m*1.4: G[x[0]]+=0; ek_=taban(g,LIGK.get(l,-8))
        else: continue
        for y,o in ((x[0],.8),(x[0]+1,.8),(x[0]-1,.4),(x[0]+2,.45)):
            v=c['yil'].get(str(y))
            if v and ek_>v[0]: ek[y]=max(ek[y],o*(ek_-v[0]))
    for y,d in ek.items():
        d=round(d)
        if d<2: continue
        v=c['yil'][str(y)]; c['yil'][str(y)]=[min(97,v[0]+d)]+[max(12,min(98,round(a+d*k))) for a,k in zip(v[1:],(.7,1.35,.7,.9,.2,.7))]
    return len(ek)
# ---- sahada kanitlanan seviye: puan yalnizca une gore dusuk kalmasin (butun liglerde, ada bakmadan)
_TG={}
def takim_guc(lig):
    """(kulup,sezon) -> o sezon oynayan en iyi 11 oyuncunun ham puan ortalamasi. Bir kez hesaplanir"""
    if _TG: return _TG
    import json,gzip
    from ayni_kulup import asil
    T=collections.defaultdict(list)
    for f in (pathlib.Path(__file__).resolve().parent.parent/'veri/oyuncular').glob('*.gz'):
        for c in json.loads(gzip.decompress(f.read_bytes())).values():
            if c.get('kadin'): continue
            sezon_temiz(c)
            for x in c.get('sezon',()):
                if isinstance(x[0],int) and (x[3] or 0)>=8 and x[2]:
                    q=x[2] if (x[2],x[0]) in lig else asil(x[2]); v=c['yil'].get(str(x[0]+1))
                    if v and (q,x[0]) in lig: T[q,x[0]].append(v[0])
    _TG.update({k:sum(sorted(v,reverse=True)[:11])/11 for k,v in T.items() if len(v)>=11}); return _TG
def seviye(c,lig):
    """Uc kanit: orta saha ve kanadin golu (mac basina), 31 yasindan sonra her hafta oynamak (dususun %40'i geri gelir), takiminin en iyi 11'i arasinda duzenli oynamak (takim ortalamasinin 5 alti taban). Yaz sonundaki puan (y+1) yukselir, komsu yillar yarisi kadar"""
    if c.get('guven')==4 or not c['yil'] or c.get('kadin'): return 0
    m0=set(c['mevki']); TG=takim_guc(lig); mt=collections.defaultdict(lambda:[0,0]); ek=collections.defaultdict(float); tep=max(v[0] for v in c['yil'].values())
    for x in c.get('sezon',()):
        if isinstance(x[0],int) and (x[2],x[0]) in lig: q=mt[x[0],x[2]]; q[0]+=x[3] or 0; q[1]+=x[4] or 0
    for (s,q),(m,g) in mt.items():
        k=LIGK.get(lig[q,s],-8); y=s+1; v=c['yil'].get(str(y)); h=0
        if not v: continue
        a=v[0]
        if m0&{'SF','OOS','KNT'} and m>=16 and g<=m*1.4:
            b=taban(g*min(1.5,max(1,34/m)),k+(0 if c['mevki'][0]=='SF' else 3)); h=a+.8*(b-a) if b else 0
        if y-c['dog']>=31 and m>=20 and 'KL' not in m0 and k>=-4: h=max(h,a+.4*(tep-a))
        if m>=22 and (q,s) in TG: h=max(h,a+.8*(TG[q,s]-5-a))
        d=min(14,h-a)
        if d>0:
            for z,o in ((y,1),(y-1,.6),(y+1,.5)): ek[z]=max(ek[z],o*d)
    n=0
    for y,d in ek.items():
        v=c['yil'].get(str(y)); d=round(d)
        if v and d>0: c['yil'][str(y)]=[min(97,v[0]+d)]+[max(12,min(98,x+d)) for x in v[1:]]; n+=1
    return n
