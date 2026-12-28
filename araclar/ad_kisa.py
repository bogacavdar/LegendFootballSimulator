"""Nufustaki uzun adi yerine bilinen adiyla anilan oyuncular (Fernandão, Marquinhos): python -X utf8 araclar/ad_kisa.py <veri/viki klasoru> -> araclar/ad_kisa.txt
Kural geneldir: uyruklarindan biri LAT icinde olan oyuncunun Vikipedi sayfa basligi oyundaki adindan daha az sozcukluyse (ya da ayni sozcukler ters siradaysa: Élber Giovane) baslik kullanilir.
Ayni takimda ayni yillarda ya da ayni dogum yilinda ayni adi tasiyan baska biri varsa eski ad kalir; ikisi de yeni ad alacaksa guclu olan alir. performans.py uygular; viki_ayikla.py ya da hesapla.py yeniden calisinca bu da calisir"""
import json,gzip,pathlib,re,sys,collections
K=pathlib.Path(__file__).resolve().parent.parent
LAT={'Brezilya','Portekiz','İspanya','Angola','Mozambik','Yeşil Burun Adaları','Yeşil Burun','Cabo Verde','Gine-Bissau','São Tomé ve Príncipe'}
ENG={}
def kur(viki):
    import birlestir as B; from performans import AD_,ad_duzelt
    oy={**B.harita('makale_en_ek'),**B.harita('makale')}; BAS={}
    for l in gzip.open(pathlib.Path(viki)/'en_ayik.jsonl.gz','rt',encoding='utf-8'): t,q,o=json.loads(l); BAS[oy.get(t) or q]=re.sub(r'\s*\(.*?\)$','',t)
    A={}; Y={}; GC={}; GM={t for t,v in json.loads((K/'veri/takimlar.json').read_text('utf-8')).items() if v['tur'] in('kulup','milli')}; TK=collections.defaultdict(list); DOG=collections.Counter()
    for f in (K/'veri/oyuncular').glob('*.gz'):
        for p,c in json.loads(gzip.decompress(f.read_bytes())).items():
            if c.get('kadin'): continue
            ad_duzelt(p,c,0); a=A[p]=c['ad']; DOG[a,c['dog']]+=max((v[0] for y,v in c['yil'].items() if int(y)>=1975),default=0)>=65
            GC[p]=max((v[0] for y,v in c['yil'].items() if int(y)>=1975),default=0)
            for d in c['kulup']+c['milli']:
                if d[1] and d[0] in GM and d[3]!=0 and GC[p]:   # oyunda gorunmeyenle cakisma sayilmaz
                    TK[d[0]].append((d[1],d[2] or (d[1]+3),p))
            b=BAS.get(p)
            if b and p not in AD_ and set(c.get('uyruk') or ())&LAT and (len(b.split())<len(a.split()) or sorted(b.split())==sorted(a.split())) and b!=a and re.fullmatch(r"[A-Za-zÀ-ž][A-Za-zÀ-ž .'’-]+",b): Y[p]=(b,c['dog'])
    S=lambda p:Y[p][0] if p in Y else A.get(p); n=0
    while 1:   # cakisan her ad eskiye doner; donen ad yeni cakisma acmasin diye durulana kadar
        at=set(); d=collections.defaultdict(list)
        for p,v in Y.items(): d[v].append(p)
        for v,L in d.items(): L.sort(key=lambda p:(-GC[p],p)); at|=set(L[not DOG[v]:])
        for L in TK.values():
            g=collections.defaultdict(list)
            for b,s,p in L: g[S(p)].append((b,s,p))
            for a,v in g.items():
                for i,(b,s,p) in enumerate(v):
                    for b2,s2,q in v[i+1:]:
                        if p!=q and b<=s2 and b2<=s: I={p,q}&Y.keys(); at|=I if len(I)<2 else {min(I,key=lambda p:(GC[p],p))}; ENG.update({x:({p,q}-{x}).pop() for x in I})
        if not at: break
        n+=len(at); [Y.pop(p) for p in at]
    return A,Y,n
if __name__=='__main__':
    A,Y,n=kur(sys.argv[1]); print('bilinen adi yazilan',len(Y),'cakistigi icin eski kalan',n)
    (K/'araclar/ad_kisa.txt').write_text('# Vikidata numarasi|bilinen ad (Vikipedi sayfa basligi). araclar/ad_kisa.py uretir, elle duzeltme elle_ad.txt icine yazilir\n'+''.join(f'{p}|{Y[p][0]}\n' for p in sorted(Y,key=lambda p:(len(p),p))),'utf-8',newline='\n')
