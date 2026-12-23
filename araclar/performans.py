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
def yukselt(c,lig):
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
