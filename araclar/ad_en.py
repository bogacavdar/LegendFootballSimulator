"""Ingilizce surumde oyuncu ve hoca adlari: Turkce okunusla yazilmis yabanci adlarin Ingilizce yazilisi -> oyun/dil_ad.js
python -I -X utf8 araclar/ad_en.py <veri klasoru> [ornek sayisi]
Kaynak: Wikidata'nin Ingilizce etiketi ve Ingilizce Vikipedi basligi (veri/toplu/ad_en.tsv, makale.tsv). Ikisi de yoksa harf cevirisi, o da yalnizca Turkce harfi olan sozcukte.
Veri dosyalarindaki ad, kayit ve arama degismez. Turk vatandasi olan kimsenin adi ve o adlarda gecen hicbir sozcuk listeye girmez.
Cikti: DIL_KISI={s:'Şevçenko|Shevchenko|...', t:'tam ad|full name|...'}. Once tam ad, sonra tek sozcuk degisir; boylece yalniz soyadi yazan mac anlatimi da calisir."""
import sys,re,json,difflib,pathlib,collections,urllib.parse,unicodedata
B=pathlib.Path(__file__).resolve().parent; KOK=B.parent; SINIR=150_000
# Latin harfi kullanmayan ulkeler
YAZI=set('Q159 Q15180 Q212 Q184 Q219 Q221 Q403 Q236 Q36704 Q83286 Q37024 Q225 Q230 Q399 Q227 Q232 Q265 Q874 Q813 Q863 Q41 Q229 Q801 Q79 Q794 Q796 Q851 Q878 Q846 Q817 Q398 Q842 Q805 Q810 Q822 Q858 Q219060 Q1016 Q1049 Q948 Q262 Q1028 Q869 Q668 Q889 Q115 Q711 Q8646 Q865 Q924 Q986'.split())
TRH=re.compile('[ığşİĞŞçÇöÖüÜâîû]'); SOZ=re.compile(r"[^\W\d_][^\W\d_'’]*")
duz=lambda s: re.sub(r'\W','',''.join(c for c in unicodedata.normalize('NFD',s.replace('ı','i').replace('đ','dj').replace('ø','o').replace('ł','l')) if not unicodedata.combining(c)).lower())
HRF=dict(zip('ışçğöü','y sh ch g o u'.split()))
def harf(s): return ''.join((lambda t: t.capitalize() if c.isupper() else t)(HRF.get(c.lower() if c!='İ' else 'i',c) if c.lower() in HRF else 'I' if c=='İ' else c) for c in s)
def oku(V,f):
    for l in open(V/'toplu'/f,encoding='utf-8'):
        m=re.match(r'<[^>]*/(Q\d+)>\t(.*)',l)
        if m: yield m[1],m[2]
def oyundaki():
    """oyunda adi gecen herkes: {ad: {'q': kimlikler, 'y': dogum yillari, 'g': en yuksek guc}}"""
    A=collections.defaultdict(lambda: dict(q=set(),y=set(),g=0)); J=lambda f: (lambda t: json.loads(t[t.index('{',t.index(',') if '(' in t[:12] else 0):t.rindex('}')+1]))(f.read_text('utf-8'))
    def kisi(r,yil=0):
        o=A[r[0]]; o['g']=max(o['g'],r[4]); r[7:8] and r[7] and o['y'].add(r[7]); r[8:9] and r[8] and o['q'].add('Q%d'%r[8])
        if yil and not r[7:8]: o['y']|={yil-r[3],yil-r[3]-1}
    for f in (KOK/'oyun/sezon').glob('*-*.js'):
        for L in J(f).values():
            for r in L:
                kisi(r)
                if f.name[:2]=='TR': A[r[0]]['tr']=1          # Turkiye liginde oynamis; vatandasligi bilinmiyorsa Turk sayilir
    for f in (KOK/'oyun/avrupa').glob('*.js'):
        for t in J(f).values(): [kisi(r) for r in t[2]]
    for f in (KOK/'oyun/kadro').glob('[12]*.js'):
        for L in J(f).values(): [kisi(r,int(f.name[:4])) for r in L if isinstance(r,list)]
    for f in (KOK/'oyun/havuz').glob('Q*.js'):
        t=f.read_text('utf-8')
        for r in json.loads(t[t.index('['):t.rindex(']')+1]): o=A[r[0]]; o['y'].add(r[2]); o['g']=max(o['g'],max((y[1] for y in r[5]),default=0))
    H=set()
    sys.path.insert(0,str(B)); from kulup_verisi import kulup_oku
    for f in (KOK/'oyun/kulup').glob('*.js'):
        for ad,o in kulup_oku(f.stem).items():
            for h in o.get('h',[]): H.add(h[0]); A[h[0]]['g']=max(A[h[0]]['g'],80); f.stem=='TR' and A[h[0]].update(tr=1)
    return A,H
def kaynak(V):
    et=lambda x: re.sub(r'"@[\w-]+$','',x)[1:]; EN={}; AD=collections.defaultdict(set); UL=collections.defaultdict(set); YIL=collections.defaultdict(set)
    for f in('ad_en','ad_en_ek'):
        for q,x in oku(V,f+'.tsv'): EN[q]=et(x); AD[et(x)].add(q)
    for f in('ad_tr','ad_tr_ek','ad_mul','ad_mul_ek'):
        for q,x in oku(V,f+'.tsv'): AD[et(x)].add(q)
    for f in('makale_tr','makale_tr_ek'):
        for q,x in oku(V,f+'.tsv'): AD[baslik(x)].add(q)
    MK={q:baslik(x) for f in('makale','makale_en_ek') for q,x in oku(V,f+'.tsv')}
    for f in('sporuyruk','sporuyruk_ek','uyruk','uyruk_ek'):
        for q,x in oku(V,f+'.tsv'): UL[q].add(x.rsplit('/',1)[-1].rstrip('>'))
    for f in('dogum','dogum_ek'):
        for q,x in oku(V,f+'.tsv'):
            if m:=re.search(r'\b(1[89]\d\d|20\d\d)-',x): YIL[q].add(int(m[1]))
    return EN,MK,AD,UL,YIL
baslik=lambda x: re.sub(r'\s*\([^)]*\)$','',urllib.parse.unquote(x.strip('<>').split('/wiki/',1)[1]).replace('_',' '))
def uy(tr,en):
    """ayni adin iki yazilisi mi: sozcuk sayisi ayni, harfler Latin, sozcukler birbirine benziyor"""
    a,b=tr.split(' '),en.split(' ')
    if len(a)!=len(b) or re.search(r'[^\x00-\u024f\u1e00-\u1eff\u2018\u2019\u02bc]',en) or any(c.isdigit() or c in ',(' for c in en): return False
    return all(x==y or difflib.SequenceMatcher(None,duz(harf(x)),duz(y)).ratio()>=.55 for x,y in zip(a,b))
def turk_yazisi(tr,en,slav=False):
    """fark yalnizca aksan ya da kisaltma degil, okunusu Turkce harfe cevrilmis"""
    return duz(tr)!=duz(en) or re.sub('İ','I',tr)==en or slav and bool(TRH.search(tr))          # yalnizca isareti dusmus ad (Taşdemir, Tasdemir) aslinda Turkce ya da Latin harflidir
SLAV=set('Q159 Q15180 Q212 Q184 Q219 Q221 Q403 Q236 Q36704 Q83286 Q37024 Q225'.split())
def cevir(ad,U):
    """harf cevirisi: Slav adlarinda i -> y, otekilerde i"""
    return harf(ad if U&SLAV else ad.replace('ı','i').replace('ü','u').replace('ö','o'))
def topla(V):
    """-> degisecekler [(guc, ad, Ingilizcesi)], korunan sozcukler {Turk, bilinmeyen, ayni kalan}, harf cevirisiyle yazilanlar"""
    A,H=oyundaki(); EN,MK,AD,UL,YIL=kaynak(V); C=[]; K=dict(t=set(),b=set(),a=set()); hc=[]
    for ad,o in A.items():
        q=set(o['q']); q=q or {x for x in AD.get(ad,()) if not o['y'] or not YIL.get(x) or YIL[x]&o['y']}
        U=set().union(*(UL.get(x,()) for x in q)) if q else set(); S=SOZ.findall(ad)
        if 'Q43' in U or not U and o.get('tr'): K['t'].update(S); continue          # Turk vatandasi: dokunulmaz
        if not q: K['t' if o.get('tr') else 'b'].update(S); continue
        E=[e for x in sorted(q) for e in(MK.get(x),EN.get(x)) if e]; yb=bool(U&YAZI); M=[MK[x] for x in sorted(q) if x in MK] or E; b=next((e for e in M+E if uy(ad,e)),None)
        if re.search('[^a-zA-ZığşŞçÇİöÖüÜâÂîÎûÛ \'’.-]',ad): yb=False          # ć, é, ō gibi harf varsa ad zaten Turkce okunusla yazilmamis
        if not b and yb and len(q)==1 and (TRH.search(ad) or re.search(r'\b(?:e[a-zşç]|bin|Muhammed|Ahmed)\b',ad)): b=next((e for e in E if not re.search(r'[^\x00-\u024f\u1e00-\u1eff\u2018\u2019\u02bc]|[\d,(]',e) and len(e.split())<5 and difflib.SequenceMatcher(None,duz(harf(ad)),duz(e)).ratio()>=.4),None)
        if yb and b and ad not in M and turk_yazisi(ad,b,bool(U&SLAV)) or not yb and b and re.search('[ığşŞİ]',ad) and duz(ad)!=duz(b) and not re.search('[şŞ]',b): C.append((o['g'],ad,b))
        elif yb and not b and re.search('[ığşŞçÇİ]',ad) and not E: b=cevir(ad,U); C.append((o['g'],ad,b)); hc.append((ad,b))
        else: K['a'].update(S)
    return A,C,K,hc
def main():
    V=pathlib.Path(sys.argv[1]); A,C,K,hc=topla(V); W_=collections.defaultdict(collections.Counter)
    for g,ad,b in C:
        x,y=ad.split(' '),b.split(' ')
        if len(x)==len(y):
            for i,(p,q) in enumerate(zip(x,y)): W_[p][q]+=(difflib.SequenceMatcher(None,duz(cevir(p,set())),duz(q)).ratio()>=.5)*max(1,g-40)*(2 if i else 1)
    # genel sozcuk, ulke, kulup adi olan hicbir sozcuk tek basina degismez
    G=set()
    for f in('en.tsv','adlar.txt'):
        G|=set(re.findall(r"[^\W\d_]+",(B/'ceviri'/f).read_text('utf-8')))
    from kulup_verisi import js_oku
    for ys in js_oku('oyun/sezon/dizin.js').values():
        for v in ys.values():
            for a in v['t']: G|=set(SOZ.findall(a))
    for a in js_oku('oyun/havuz/dizin.js')['k']: G|=set(SOZ.findall(a[1]))
    W={}; atla=[]
    for p,c in W_.items():
        q=c.most_common(1)[0][0]
        if p==q or len(p)<3 or not c[q]: continue
        if p in G or p in K['t'] or p in K['a'] or p in K['b'] and not re.search('[ığşŞçÇİ]',p): atla.append((sum(c.values()),p,q,'G' if p in G else 't' if p in K['t'] else 'a' if p in K['a'] else 'b')); continue
        W[p]=q
    # altyapidan cikan uydurma genclerin adlari (oyun/ad.js) da ayni okunusla yazili
    s=(KOK/'oyun/ad.js').read_text('utf-8'); J=json.loads(s[s.index('{'):s.rindex('}')+1]); n=0; TA=set(','.join(J['Türkiye']).split(',')); W={p:q for p,q in W.items() if p not in TA}
    for u,L in J.items():
        if u in('Rusya','Ukrayna','Sovyetler Birliği'):
            for p in ','.join(L).split(','):
                if re.search('[ığşŞçÇİ]',p) and p not in W and p not in K['t'] and p not in G: W[p]=cevir(p,SLAV); n+=1
    # baska birinin uzun adinin icinde gecen tam ad (Hasan Ali, Hasan Ali Kaldırım) listeye girmez
    CA={ad for _,ad,_ in C}; IC=set()
    for ad in A:
        if ad not in CA:
            w=ad.split(' '); IC.update(' '.join(w[i:j]) for i in range(len(w)) for j in range(i+2,len(w)+1))
    soz=lambda ad: ' '.join(W.get(x,x) for x in ad.split(' '))
    T=sorted(((g,ad,b) for g,ad,b in C if soz(ad)!=b and ad not in IC),key=lambda t:(-t[0],t[1]))
    J_=lambda L: '|'.join(f'{a}|{b}' for a,b in L).replace("'","\\'")
    def yaz(T): return ("/* Üretilen dosya: araclar/ad_en.py. Yalnızca İngilizcede yüklenir: Türkçe okunuşla yazılmış yabancı adların İngilizcesi. s: tek sözcük, t: tam ad */\nDIL_KISI={s:'"+J_(sorted(W.items()))+"',\nt:'"+J_((a,b) for _,a,b in T)+"'};\n")
    while len(yaz(T).encode())>SINIR: T=T[:-50]
    (KOK/'oyun/dil_ad.js').write_text(yaz(T),'utf-8',newline='\n'); print('ad',len(C),'sozcuk',len(W),'(ad.js',n,') tam ad',len(T),'harf cevirisi',len(hc),'KB',round(len(yaz(T).encode())/1024,1))
    return A,C,K,hc,W,T,sorted(atla,reverse=True)
if __name__=='__main__': main()
