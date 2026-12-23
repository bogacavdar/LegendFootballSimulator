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
    L=ELLE.get((c['ad'],c['dog']))
    if not L or not c['yil']: return False
    for (y1,p1),(y2,p2) in zip(L,L[1:]):
        for y in range(y1,y2+1):
            v=c['yil'].get(str(y))
            if v: d=round(p1+(p2-p1)*(y-y1)/(y2-y1))-v[0]; c['yil'][str(y)]=[v[0]+d]+[max(12,min(98,x+d)) for x in v[1:]]
    ELLE[c['ad'],c['dog'],'ok']=1; return True
AD_={}
for s_ in (pathlib.Path(__file__).resolve().parent/'elle_ad.txt').read_text('utf-8').splitlines():
    if s_.strip() and s_[0]!='#': a_,d_=[i.strip() for i in s_.split('|')]; AD_[a_]=d_
import re
KUCUK_=re.compile(r"^(de|da|do|dos|das|del|di|du|la|le|van|von|der|den|ter|ten|bin|ibn|al|el|y|e|i|zu|af|of|[a-zçğıöşü]{1,3}[-'’].*|van-der-.*)$")
def ad_duzelt(p,c):
    """Kaynakta bozuk yazilmis adlar: once elle_ad.txt, sonra genel temizlik (parantezli yil, esittir isareti, kucuk harfle baslayan soyad)"""
    a=AD_.get(p) or re.sub(r'\s*\(\d{4}\)$','',c['ad']).replace('=','').strip()
    k=a.split(' ')
    if p not in AD_ and any(w[:1].islower() and not KUCUK_.match(w) for w in k): a=' '.join(w if i and KUCUK_.match(w) else ('-'.join(q[:1].upper()+q[1:] for q in w.split('-')) if w[:1].islower() else w) for i,w in enumerate(k))
    c['ad']=a
def yukselt(c,lig):
    if c['yil']: uzat(c)
    return 0 if elle_(c) else yukselt_(c,lig)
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
