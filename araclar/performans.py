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
def yukselt(c,lig):
    if c['yil']: uzat(c)
    return yukselt_(c,lig)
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
