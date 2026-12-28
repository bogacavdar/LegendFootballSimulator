"""Kulup profili verisi: teknik direktorler, kupalar, kurulus yili, sehir, stat -> oyun/kulup/<LIG>.js
python -I -X utf8 araclar/kulup_verisi.py <veri klasoru> <yanit klasoru> [adim ...]
  dok    veri/dump/en (Vikipedi biyografileri, CC BY-SA 4.0) -> <yanit>/hoca_ham.jsonl.gz
  kanit  Vikipedi (kulup, sezon, hoca listesi, kupa sayfalari, sablonlar) ve Wikidata -> <yanit>/kanit.pickle. Yanitlar <yanit>/api altinda kalir, ayni sey iki kez istenmez
  kur    kanitlari birlestirir -> oyun/kulup/<LIG>.js
  say    yazilan dosyalarin lig lig ozeti
  yama   (tek basina calisir) yazilmis dosyalarda bos kalan hoca ve statlari EKSIK_H / EKSIK_ST listesinden doldurur, baska satira dokunmaz
Adim verilmezse hepsi sirayla calisir. Yanit klasoru bossa ~200 istek atilir (saniyede en cok bir).
"""
import sys,re,json,gzip,pathlib,collections,time,unicodedata,urllib.parse,difflib
B=pathlib.Path(__file__).resolve().parent; KOK=B.parent; sys.path.insert(0,str(B))
from viki_ayikla import TEM,kapan,alanlar,duz,bag,izgara,BAG

# ---------------------------------------------------------------- 1. dokumden hocalar
AY={a:i+1 for i,a in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split())}
def tarih(s):
    """'22 September 1986' / 'July 1996' / '1996' / {{dts|..}} -> (yil,ay,gun), bilinmeyen 0; suruyor: (9999,0,0)"""
    s=re.sub(r'\{\{\s*(?:dts|date table sorting|dtsa?|sort|nowrap|small|nobr|start date|end date|date|dt)\s*\|([^{}]*)\}\}',lambda m:' '.join(p for p in m[1].split('|') if '=' not in p),s,flags=re.I)
    s=duz(s).replace(',',' ').replace('.',' ').strip(); d=s.lower()
    if re.search(r'present|current|incumbent|today|^now$',d): return (9999,0,0)
    m=re.search(r'\b(1[89]\d\d|20\d\d)-(\d\d)-(\d\d)\b',d) or re.search(r'\b(1[89]\d\d|20\d\d)\s+(\d{1,2})\s+(\d{1,2})\b',d)
    if m and 1<=int(m[2])<=12: return int(m[1]),int(m[2]),int(m[3])
    y=re.search(r'\b(1[89]\d\d|20\d\d)\b',d)
    if not y: return None
    a=re.search(r'\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b',d); g=re.search(r'\b(\d{1,2})(?:st|nd|rd|th)?\b(?!\d)',re.sub(r'\b(1[89]\d\d|20\d\d)\b',' ',d))
    if a: return int(y[1]),AY[a[1]],int(g[1]) if g and 1<=int(g[1])<=31 else 0
    return int(y[1]),0,0
def baslik(l): return re.sub(r'[^a-z ]','',duz(l).lower()).strip()
def istatistik(x):
    """'Managerial statistics' tablolari: [takim sayfasi, takim yazisi, baslama, bitis]"""
    r=[]
    for w in re.findall(r'\{\|(.*?)\n\s*\|\}',x,re.S):
        b=w[:2500]
        if not re.search(r'\bfrom\b',b,re.I) or not re.search(r'\bto\b',b,re.I): continue
        w=re.sub(r'\n\s*(\{\{\s*WDL)',r'\n|\1',w); G=izgara(w)
        i=next((i for i,s in enumerate(G[:4]) if {'from','to'}<={re.sub(r'^(from|to)\b.*',r'\1',baslik(c)) for c,_ in s}),None)
        if i is None: continue
        H=[re.sub(r'^(from|to)\b.*',r'\1',baslik(c)) for c,_ in G[i]]; jf=H.index('from'); jt=H.index('to'); jk=next((j for j,h in enumerate(H) if re.match(r'team|club|national team|side|managerial',h)),0)
        if jk in(jf,jt): continue
        son={}
        for s in G[i+1:]:
            if len(s)<=max(jk,jf,jt): continue
            k=s[jk][0]; t=duz(re.sub(r'\{\{\s*(?:fb|nft|fbu?|flagicon|flag|flagdeco|fb-rt)\s*\|([^|{}]*)(?:\|[^{}]*)?\}\}',r'\1',k)); a=tarih(s[jf][0]); z=tarih(s[jt][0])
            if not a or a[0]==9999 or not t or re.search('total|career',t.lower()): continue
            l=bag(k); n=re.sub(r'\s*\(.*','',t).strip().lower()
            if l: son[n]=l
            r.append([l or son.get(n),t[:70],a,z])
    return r
KUTU=re.compile(r'\{\{\s*infobox[^|}]*',re.I)
def sayfa(t,x):
    if not re.search(r'manager|coach',x): return None
    nb=sorted({m[1].strip() for m in re.finditer(r'\{\{\s*([^{}|\n]*?(?:managers|coaches))\s*(?:\|[^{}]*)?\}\}',x)}); x=TEM.sub('',x); ku=[]; dog=ol=None; ad=''; kad=0
    for m in KUTU.finditer(x):
        k=alanlar(x[m.start():kapan(x,m.start())]); ad=ad or duz(k.get('name',''))[:80]
        for a,o in(('birth_date','d'),('death_date','o')):
            y=re.search(r'\b(1[89]\d\d|20\d\d)\b',k.get(a,'')); 
            if y and o=='d': dog=dog or int(y[1])
            if y and o=='o': ol=ol or int(y[1])
        for i in range(1,61):
            for s in('_',''):
                c=k.get(f'manager{s}clubs{i}'); y=k.get(f'manager{s}years{i}','')
                if c and duz(c): ku.append([re.sub(r'\s+',' ',duz(y))[:40],bag(c),re.sub(r'\s+',' ',duz(c))[:90]]); break
        if ku: break
    st=istatistik(x) if re.search(r'\bfrom\b',x,re.I) else []
    if re.search(r"\[\[Category:[^\]\n]*\b[Ww]omen's (?:association )?foot|\[\[Category:Women's",x) and not re.search(r"\[\[Category:[^\]\n]*\b[Mm]en's|male foot",x): kad=1
    if not ku and not st and not nb: return None
    return dict(t=t,ad=ad,dog=dog,ol=ol,k=kad,ku=ku,st=st,nb=nb)
def dosya_oku(f):
    r=[]; n=0
    with gzip.open(f,'rt',encoding='utf-8') as g:
        for t,_,x in json.load(g):
            n+=1
            try: o=sayfa(t,x)
            except Exception as e: r.append(dict(t=t,hata=repr(e))); continue
            if o: r.append(o)
    return n,r
def dok(V,Y):
    from multiprocessing import Pool
    fs=sorted((V/'dump/en').glob('*.json.gz')); c=collections.Counter()
    with Pool(3) as P, gzip.open(Y/'hoca_ham.jsonl.gz','wt',encoding='utf-8',compresslevel=5) as g:
        for n,r in P.imap(dosya_oku,fs,2):
            c['biyografi']+=n
            for o in r:
                if 'hata' in o: c['hata']+=1; print(o); continue
                c['kayit']+=1; c['kutulu']+=bool(o['ku']); c['donem']+=len(o['ku']); c['istatistikli']+=bool(o['st']); c['tarihli_donem']+=len(o['st']); c['sablonlu']+=bool(o['nb']); g.write(json.dumps(o,ensure_ascii=False)+'\n')
    print('dok',dict(c),flush=True)
# ---------------------------------------------------------------- 2. kulupler: oyundaki ad -> Vikipedi sayfasi ve Wikidata kodu
def js_oku(f): s=(KOK/f).read_text('utf-8'); return json.loads(s[s.index('=',s.rfind('window.') if 'window.' in s else 0)+1:].rstrip(';\n '))
def kulupler():
    """-> {dosya: {ad: {'q':{kod:[yillar]}, 's':{sayfa:[yillar]}, 'y':{(lig,yil): sira}}}}. Siralar ligler.json ile ayni"""
    L=js_oku('oyun/sezon/dizin.js'); LG=json.loads((KOK/'veri/ligler.json').read_text('utf-8')); F={}
    for l,ys in L.items():
        d=F.setdefault('DE' if l in('D2','D3') else l,{})
        for y,v in ys.items():
            for ad,(g,i) in v['t'].items():
                q,s=LG[l][y][i-1]; o=d.setdefault(ad,dict(q={},s={},y={})); o['y'][l,int(y)]=i; o['s'].setdefault(s,[]).append(int(y))
                if q: o['q'].setdefault(q,[]).append(int(y))
    hep={a for d in F.values() for a in d}; HV={a[1]:a for a in js_oku('oyun/havuz/dizin.js')['k']}; AV=F['AV']={}
    for f in sorted((KOK/'oyun/avrupa').glob('*.js')):
        s=f.read_text('utf-8')
        for a in json.loads(s[s.index(',')+1:].rstrip(';\n )')):
            if a not in hep: AV.setdefault(a,dict(q={HV[a][0]:[]},s={},y={},u=HV[a][2]))['q'][HV[a][0]].append(int(f.stem))
    return F
ESAD={'Almanya':['Batı Almanya'],'Çin Halk Cumhuriyeti':['Çin'],'Sırbistan-Karadağ':['FR Yugoslavia'],'Sovyetler Birliği':['Sovyet Sosyalist Cumhuriyetler Birliği','CIS'],'Kongo Demokratik Cumhuriyeti':['DR Congo','Congo DR','Zaire'],'Gine':['Guinea'],'Gambiya':['Gambia'],'Kongo':['Congo'],'Fildişi Sahili':["Cote d'Ivoire"],'Kamerun':['Cameroon CMR'],'Fas':['Morocco MAR'],'Gana':['Ghana GHA'],'Zambiya':['Zambia ZAM'],'Mısır':['Egypt EGY']}   # milli.js ile ayni
USAYFA={'Amerika Birleşik Devletleri':"United States men's national soccer team",'Kanada':"Canada men's national soccer team",'Avustralya':"Australia men's national soccer team",'Meksika':'Mexico national football team','İrlanda':'Republic of Ireland national football team','Sovyetler Birliği':'Soviet Union national football team','Gine':'Guinea national football team','Gambiya':'Gambia national football team','Kongo':'Congo national football team','Kongo Demokratik Cumhuriyeti':'DR Congo national football team','Çin Halk Cumhuriyeti':'China national football team','Bahamalar':'Bahamas national football team','Doğu Timor':'Timor-Leste national football team','New Caledonia':'New Caledonia national football team','São Tomé and Príncipe':'São Tomé and Príncipe national football team','Yemen DPR':'South Yemen national football team'}
def ulkeler(V):
    """-> {oyundaki ulke adi: sayfa adi}. Kaynak: turnuva kadrolari, eleme gruplari, milli.js"""
    tr={}; en={}; YENI={x:u for u,L in ESAD.items() for x in L}
    for l in open(V/'toplu/ulkead.tsv',encoding='utf-8'):
        m=re.match(r'<.*/(Q\d+)>\t"(.*)"@(\w+)',l)
        if m: (tr if m[3]=='tr' else en)[m[1]]=m[2]
    T={}
    for q,a in tr.items():
        if q in en: T.setdefault(a,en[q])
    s=(KOK/'oyun/eleme.js').read_text('utf-8'); E=json.loads(s[s.index('=',s.index('window.ELEME'))+1:].rstrip(';\n ')); s=(KOK/'oyun/milli.js').read_text('utf-8'); s=s[s.index('const KON'):]; s=s[:s.index('}')]
    U=[u for d in js_oku('oyun/kadro/dizin.js') for u in d[2]]+[u for t in E.values() for g in t.get('g',[]) for u in g[0]]+[u for t in E.values() for u in t.get('d',[])]+[u for m in re.findall(r"\b[A-Z]: '([^']+)'",s) for u in m.split(',')]
    R={}
    for u in dict.fromkeys(U):
        a=YENI.get(u,u); a='Çin Halk Cumhuriyeti' if a=='Çin' else a; R[u]=USAYFA.get(a) or f"{T.get(a,a)} national football team"
    return R
# ---------------------------------------------------------------- 3. Vikipedi / Wikidata API: her yanit diskte kalir, ayni istek ikinci kez yapilmaz
SON=[0]
def api(Y,yer,ek,**k):
    import urllib.request,urllib.error,hashlib
    D=Y/'api'; D.mkdir(exist_ok=True); k=dict(k,format='json',formatversion=2); u=f'https://{yer}/w/api.php'; g=urllib.parse.urlencode(sorted(k.items())); f=D/(hashlib.md5((u+g).encode()).hexdigest()+'.json.gz')
    if f.exists(): return json.loads(gzip.decompress(f.read_bytes()))
    if len(list(D.glob('*.gz')))>=300: raise SystemExit('istek siniri doldu (300)')
    for n in range(5):
        time.sleep(max(0,2-(time.time()-SON[0]))); SON[0]=time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(u,data=g.encode(),headers={'User-Agent':'football-data-reader/1.0','Accept-Encoding':'gzip'}),timeout=120) as r: b=r.read(); d=json.loads(gzip.decompress(b) if r.headers.get('Content-Encoding')=='gzip' else b)
            break
        except urllib.error.HTTPError as e: w=int(e.headers.get('Retry-After') or 5)+1; print('bekle',e.code,w,flush=True); time.sleep(w)
        except OSError as e: print('tekrar',repr(e)[:80],flush=True); time.sleep(3+4*n)
    else: raise SystemExit('api yanit vermiyor')
    if 'error' in d: raise SystemExit(f"api hatasi {d['error']}")
    d.update(ek); f.write_bytes(gzip.compress(json.dumps(d,ensure_ascii=False).encode())); return d
DEPO={}; IDDIA=('P571','P115','P159','P131','P286','P1083','P1619','P17','P576','P31','P279','P276','P1448','P2652')
def yaz(dil,d):
    """bir API yanitini depoya isler"""
    P,Yn,E=DEPO.setdefault(dil,({},{},{}))
    for q,o in d.get('entities',{}).items():
        e=E.setdefault(q,{})
        if 'claims' in o: e['c']={p:v for p,v in o['claims'].items() if p in IDDIA}
        if 'labels' in o: e.setdefault('l',{}).update({k:v['value'] for k,v in o['labels'].items()})
        if 'sitelinks' in o: e['s']={k:v['title'] for k,v in o['sitelinks'].items()}
        if 'missing' in o: e.update(c={},l={},s={})
    g=d.get('query',{})
    for z in('normalized','redirects'):
        for r in g.get(z,[]): Yn[r['from']]=r['to']
    for p in g.get('pages',[]):
        o=P.setdefault(p['title'],dict(t=p['title'],q=None,x='',r=[],y=''))
        if p.get('missing') or p.get('invalid'): o['yok']=1
        o['q']=o['q'] or p.get('pageprops',{}).get('wikibase_item'); o['r']+=[r['title'] for r in p.get('redirects',[])]; o['y']+=d.get('_prop','revisions|pageprops')
        if p.get('revisions'): o['x']=p['revisions'][0]['slots']['main'].get('content','')
def depo(Y,dil):
    if not DEPO:
        DEPO['en']=({},{},{})
        for f in sorted((Y/'api').glob('*.gz')): d=json.loads(gzip.decompress(f.read_bytes())); yaz(d.get('_dil','en') if 'query' in d else 'wd',d)
    return DEPO.setdefault(dil,({},{},{}))
def sayfalar(Y,adlar,prop='revisions|pageprops',dil='en',**k):
    """{istenen ad: {'t': asil baslik, 'q': kod, 'x': metin, 'r': [yonlendirme basliklari]}}. Depoda olmayan 50'ser 50'ser istenir"""
    P,Yn,_=depo(Y,dil); adlar=list(dict.fromkeys(adlar)); IST=[p for p in('revisions','pageprops') if p in prop]
    def bul(a):
        for _ in range(6):
            if a in P: return P[a]
            if a not in Yn: return None
            a=Yn[a]
    e=[a for a in adlar if not (o:=bul(a)) or not o.get('yok') and any(p not in o['y'] for p in IST)]
    for i in range(0,len(e),50):
        c={}
        while 1:
            d=api(Y,dil+'.wikipedia.org',dict(_dil=dil,_prop=prop),action='query',titles='|'.join(e[i:i+50]),redirects=1,prop=prop,**({'rvprop':'content','rvslots':'main'} if 'revisions' in prop else {}),**({'ppprop':'wikibase_item'} if 'pageprops' in prop else {}),**({'rdlimit':'max','rdnamespace':0} if 'redirects' in prop else {}),**k,**c); yaz(dil,d); c=d.get('continue')
            if not c: break
    return {a:o for a in adlar if (o:=bul(a))}
def varliklar(Y,qs,props='claims|labels',diller='tr|en|mul'):
    """{kod: {'c': iddialar, 'l': adlar}}"""
    _,_,E=depo(Y,'wd'); qs=list(dict.fromkeys(qs)); K_={'claims':'c','labels':'l','sitelinks':'s'}; e=[q for q in qs if any(K_[p] not in E.get(q,{}) for p in props.split('|'))]
    for i in range(0,len(e),50): yaz('wd',api(Y,'www.wikidata.org',{},action='wbgetentities',ids='|'.join(e[i:i+50]),props=props,languages=diller))
    return {q:E[q] for q in qs if q in E}
# ---------------------------------------------------------------- 4. kaynaklarin toplanmasi
def harita(V,ad,ters=False):
    r={}
    for l in open(V/'toplu'/(ad+'.tsv'),encoding='utf-8'):
        if l[0]!='<': continue
        a,b=l.rstrip('\n').split('\t'); a=a.rsplit('/',1)[1][:-1]; b=urllib.parse.unquote(b[1:-1].split('/wiki/',1)[1]).replace('_',' ')
        if ters: r.setdefault(a,b)
        else: r[b]=a
    return r
def temel(V,Y):
    """Kulup ve milli takim sayfalari. -> F (kulupler), U (ulke: sayfa), S (sayfa: {'t','q','x','r'}), BAS (baslik: kod), AIT (kod: [(dosya, ad, ilk yil, son yil)])"""
    F=kulupler(); U=ulkeler(V); ters={**harita(V,'tsayfa_en',1),**harita(V,'tsayfa2_en',1)}; L=[]
    for d,v in F.items():
        for ad,o in v.items():
            t={}
            for s,ys in o['s'].items(): t.setdefault(next((q for q,z in o['q'].items() if max(ys) in z),None),[]).append((max(ys),s))
            o['sayfa']=[max(l)[1] for l in t.values()] or [ters[q] for q in o['q'] if q in ters]; L+=o['sayfa']
    S=sayfalar(Y,sorted(dict.fromkeys(L))+sorted(set(U.values())),'revisions|pageprops|redirects')
    BAS={**{a:b[0] for a,b in json.loads((V/'viki/baslik_en.json').read_text('utf-8')).items() if b[0]},**harita(V,'tsayfa2_en'),**harita(V,'tsayfa_en')}
    for p in S.values():
        if p['q']:
            for a in[p['t']]+p['r']: BAS[a]=p['q']
    return F,U,S,BAS
def sade(a):
    a=re.sub(r'\([^)]*\)','',a).lower().replace('ı','i').replace('ø','o').replace('ł','l').replace('đ','d').replace('æ','ae').replace('ß','ss').replace('þ','th').replace('ð','d').replace('ə','e').replace('œ','oe'); a=''.join(c for c in unicodedata.normalize('NFD',a) if not unicodedata.combining(c)); return ' '.join(re.sub(r'[^a-z0-9 ]',' ',a.replace("'",'').replace('’','')).split())
DISI=re.compile(r"assist|ass'?t|\basst|youth|goalk|\bgk\b|keeper|technical|sport(?:s|ing)?\b|director|scout|fitness|wom[ae]n|femen|frauen|fémin|ladies|reserve|academ|\bu-?\s?\d\d|under[- ]\d\d|analy|presid|general manag|administ|coordin|physi|futsal|beach|amateur|junior|staff|consult|advis|condition|first[- ]team coach|team manager|\bb team|\b(?:ii|b)\)|develop|chairman|ceo|\bvp\b|owner|observ|trainee|supervis|liaison|kit |secretar|kids|school|coach educ|video|mental|set.?piece|loan|indoor|legends|veteran|city team|regional|\bheads? of|spokes|represent|delegat|selector|^\s*coach\s*$",re.I)
KOTU=re.compile(r"\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|apr|jun|jul|aug|sept?|oct|nov|dec) ?\d*\)|^(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\b(?!\s+(?-i:[A-ZÀ-Ž])\w)|^(?:winners?|runners?)\b|the jackal|\bpresent\b|\bxx|^\W*(?:to|until|since|from|and|as|with|was|the|in|for|by|after|then|also|again|season|current|former|interim|caretaker|acting|manager|coach|head coach|name|period|years?|position|player|assistant|staff|nationality|date|club|team|honours|trophies|notes?|ref|see|list)\b|\bvacant\b|unknown|\btba\b|\btbd\b|^none\b|^n/a|n/a$|commission|committee|^no manager|\d|^totals?\b|\b(?:january|february|april|june|july|august|september|october|november|december)\b(?!\s+(?-i:[A-ZÀ-Ž])\w)|https?:|\bnot? (?:exist|info|club|team)|did not|\bgames\b|leadership|kicker|-\w+-\w+-|merged with|\bcoached\b|\bleague\b|\bcup\b",re.I)
GECICI=re.compile(r"caretaker|interim|\ba\. ?i\b|acting|temporar|provisional|^c$|^i$|^\(?c\.?\)?$|\bcare-taker|ad interim|stand-in",re.I)
YIL=re.compile(r'(1[89]\d\d|20\d\d)')
def yil_ara(s,simdi=9999):
    """bilgi kutusu / sablon yil yazisi -> (ilk, son); son 9999 suruyor, None bilinmiyor"""
    s=re.sub(r'\{\{.*?\}\}','',s).replace('&ndash;','–').strip(); m=re.match(r'^\D{0,12}(1[89]\d\d|20\d\d)\s*(?:to|[-–—−/])\s*(?:[A-Za-z]{3,9}\s+)?(1[89]\d\d|20\d\d|\d\d(?!\d))\b',s)
    if m: a=int(m[1]); b=int(m[2]) if len(m[2])==4 else a//100*100+int(m[2])+(100 if int(m[2])<a%100 else 0); return a,b
    m=re.match(r'^\D{0,12}(1[89]\d\d|20\d\d)\s*(?:to|[-–—−])\s*(.*)$',s)
    if m: return int(m[1]),(simdi if not m[2] or re.match(r'present|current|now|today|\'*present',m[2],re.I) else None)
    y=[int(a) for a in YIL.findall(s)]
    if len(y)==1 and re.match(r'^\s*(?:\?|–|-|\d\d\?\?|\d\d\d[?x])',s): return None,y[0]
    if len(y)==1: return (y[0],y[0]) if re.match(r'^\D{0,12}\d{4}\D{0,20}$',s) else (y[0],None)
    return (y[0],y[-1]) if y else (None,None)
def sablon(x):
    """'X managers' sablonu -> [(grup basligi, [([(sayfa, yazi), ...], ilk, son, gecici)])] sirali. Grup, kulubun eski adlarini ya da birlesen kulupleri ayirir"""
    x=re.sub(r'<!--.*?-->','',x,flags=re.S); GR={m[1]:m[2].strip() for m in re.finditer(r'\|\s*group(\d*)\s*=([^\n]*)',x)}
    return [(GR.get(m[1],''),sablon_liste(re.split(r'\n\s*\}\}|\n\s*\|\s*\w+\s*=|<noinclude>',x[m.end():])[0])) for m in re.finditer(r'\|\s*list(\d*)\s*=',x)]
def sablon_liste(g):
    R=[]
    for l in re.split(r'\n|\{\{·\}\}|•',g):
        l=l.strip().lstrip('*|').strip(); e=re.match(r'\{\{\s*Football manager list entry(.*)\}\}',l,re.I)
        if e:
            k=alanlar('{{x'+e[1]+'}}'); l=(k.get('name','')+' '+k.get('caretaker','')+' '+(k.get('from') or k.get('years') or '')+(' to '+k['to'] if k.get('to') else ''))
        if not l: continue
        l=re.sub(r'\{\{\s*sup\s*\|(.*?)\}\}',r'<sup>\1</sup>',l).replace('&nbsp;',' ').replace('&amp;','&'); y=re.search(r'(?:\s|\)|>|\(|\]|\'|\x01)(?:from=)?\s*((?:1[89]|20)[\dx?]{2}.*)$',re.sub(r'\[\[[^\[\]]*\]\]',lambda m:'\x01'*len(m[0]),l))
        if not y: continue
        a,b=yil_ara(re.sub(r'\bto=','',y[1]).replace('from=','').strip(' ()')); n=l[:y.start()+1]
        if re.search(r'from=',l) and re.search(r'to=\s*(\D*)$',l): b=None if re.search(r'to=\s*\S',l) else 9999
        yan=' '.join(re.findall(r'<sup>(.*?)</sup>|<small>(.*?)</small>',n) and [q for w in re.findall(r'<sup>(.*?)</sup>|<small>(.*?)</small>',n) for q in w]); yan=duz(yan).strip(' ()')
        gec=bool(re.search(r"^\W*(?:c|i|ci|c/i|ct|int|caretaker|interim)\W*$|caretaker|interim|\ba\.? ?i\b",yan,re.I) or re.search(r"\(\s*(?:''?)?\s*(?:\[\[[^\]]*\|)?\s*(?:c|i|a\. ?i\.?|ai|dual a\.i\.|caretaker[^)]*|interim[^)]*|acting)\s*(?:\]\])?\s*(?:''?)?\s*\)",n,re.I))
        n=re.sub(r'<sup>.*?</sup>|<small>.*?</small>','',n); K=[]
        for p in re.split(r'\s+(?:&|and|und|e|y)\s+|&|(?<=\]\])\s*[/,–-]\s*|\s+[/]\s+|\s*/\s*(?=\[\[)|,\s+(?=\[\[)',n):
            t=re.sub(r"\((?:''?)?(?:\[\[[^\]]*\|)?(?:c|i|a\. ?i\.?|ai|dual a\.i\.|caretaker|interim|acting|p|s|player-manager)[^)]*\)",'',p,flags=re.I); h=bag(t); t=duz(t).strip(" '-–/,.*")
            if t and not re.match(r'(unknown|vacant|none|technical commi|committee|ground comm|board|selection|directors|n/?a$|\?+$)',t,re.I) and not KOTU.search(t): K.append((h,t))
        if K and (a or b): R.append((K,a,b,gec))
    return R
def tablolar(x):
    """sayfadaki tablolar: (basliklar, satirlar, ustteki bolum adi)"""
    for m in re.finditer(r'\{\|(.*?)(?:\n\s*\|\}|\Z)',x,re.S):
        G=izgara(m[1]); i=next((i for i,s in enumerate(G[:4]) if sum(b for _,b in s)>=2 and len(s)>1 and len({baslik(c) for c,_ in s})>1),None)
        if i is None: i=next((i for i,s in enumerate(G[:3]) if len(s)>1 and sum(bool(re.match(r'(?:name|manager|coach|head coach|from|to|period|years|season|nationality|team|club)$',baslik(c))) for c,_ in s)>=2),None)
        if i is None or len(G)<i+2: continue
        H=[baslik(c) for c,_ in G[i]]; b=re.findall(r'\n==+\s*([^=\n]+?)\s*==+',x[:m.start()]); yield H,[[c for c,_ in s] for s in G[i+1:]],b[-1] if b else ''
def hucre_kisi(c):
    """tablo hucresindeki kisiler: [(sayfa, ad, gecici)]"""
    c=re.sub(r'\{\{\s*(?:flag ?icon|flagdeco|flagu?|fb[a-z-]*|flagcountry|noflag|nats?)\b[^{}]*\}\}','',c,flags=re.I); c=re.sub(r'\{\{\s*sortname\s*\|([^|{}]*)\|([^|{}]*)(?:\|([^{}]*))?\}\}',lambda m:f"[[{(m[3] or '').split('|')[0] or m[1]+' '+m[2]}|{m[1]} {m[2]}]]",c,flags=re.I); R=[]
    for p in re.split(r'<br\s*/?>|\n|(?<=\]\])\s*(?:,|&|/| and )\s*(?=\[\[|\{\{)|;',c):
        h=bag(p); t=duz(p); g=bool(re.search(r'caretaker|interim|\ba\.i|acting|\(c\)|\(i\)',t,re.I)); t=re.sub(r'\(.*?\)|\[.*?\]|\*|†|‡|\d+\s*(?:games?|matches|rounds?)\b|\d','',t).strip(" ,-–'")
        if t and len(t)>3 and not re.search(r'vacant|unknown|\btba\b|\btbd\b|^none|n/a|pre-?season|\bseason\b|end of|mutual|sacked|resign|contract|\bboard\b|committee',t,re.I): R.append((h,t,g))
    return R
# ---------------------------------------------------------------- 5. kulup basina kanit: kim, ne zaman, hangi kaynaktan
def evren(V,Y):
    """temel() + kulup kodu -> oyundaki kulupler. BAG_(baslik) baglantiyi, kod(q) Wikidata kodunu asil kulup koduna cevirir"""
    from ayni_kulup import CIFT,LISTE,oz,B2
    F,U,S,BAS=temel(V,Y); BIZ=collections.defaultdict(set); SAHIP=collections.defaultdict(set)
    for d,v in F.items():
        for ad,o in v.items():
            for q in o['q']: SAHIP[q].add((d,ad))
    for d,v in F.items():
        for ad,o in v.items():
            for q in list(o['q'])+[q for s in o['sayfa'] if s in S and (q:=S[s]['q']) and not (o['q'] and SAHIP[q]-{(d,ad)})]: BIZ[q].add((d,ad))      # sayfasi baska kulube yonlenen (VfB Mödling -> Admira Wacker) onun koduna baglanmaz
    for u,s in U.items():
        if s in S and S[s]['q']: BIZ[S[s]['q']].add(('ULKE',u))
    AL={}
    for x in re.split(r'[|\n]',CIFT): a,b=x.split('>'); AL.setdefault(a,b.split()[0])
    kod=lambda q: q if q in BIZ else LISTE.get(q) if LISTE.get(q) in BIZ else AL.get(q) if AL.get(q) in BIZ else None
    IX=collections.defaultdict(set)                       # yonlendirmesi bilinmeyen yazimlar: ad kokunden, tek adaya uyuyorsa
    for s,p in S.items():
        q=p['q'] and kod(p['q'])
        if q and not any(d=='ULKE' for d,_ in BIZ[q]):
            for a in [p['t']]+p['r']:
                if not B2.search(a) and len(oz(a))>3: IX[oz(a)].add(q)
    ELLE={'US Città di Palermo':'Q2683','R. Union Saint-Gilloise':'Q1134443'}
    def bagla(l):
        if not l: return None
        q=BAS.get(l) or BAS.get(l[0].upper()+l[1:])
        if q: return kod(q)
        if B2.search(l) or re.search(r'season|List of|Category|national',l) or re.search(r'\((?!(?:association )?(?:football|soccer)(?: club| team)?\))',l): return None   # ayracta baska sehir ya da brans yaziyor: Al-Faisaly (Amman)
        z=IX.get(oz(l),()); return next(iter(z)) if len(z)==1 else None
    bagla.BAS=BAS; bagla.IX=IX; return F,U,S,BIZ,kod,bagla
def sablon_adi(x):
    """sablonun takimi: teamname alani, yoksa basliktaki baglanti ya da yazi"""
    x=re.sub(r'<!--.*?-->','',x,flags=re.S); m=re.search(r'\|\s*teamname\s*=([^\n|]*(?:\[\[[^\]]*\]\][^\n|]*)?)',x) or re.search(r'\|\s*title\s*=([^\n]*)',x); s=m[1].strip() if m else ''; b=BAG.search(s)
    return re.sub(r'\s+',' ',b[1] if b else re.sub(r'\s*[–-]?\s*(?:managers|(?:head )?coaches)\s*$','',duz(s))).strip()
def sablon_sec(Y,H,BIZ,kod,bagla):
    """{sablon: kulup kodu}. Kulubu sablonun kendisi soyler; adi cozulmuyorsa onu kullanan hocalarin en cok calistigi kulup, yalnizca adi benziyorsa. Eski adlar (yonlendirmeler) tek sablonda toplanir"""
    from ayni_kulup import oz
    ADS=sorted({n for o in H for n in o['nb'] if not re.search(r'winning|national under|[Ww]omen|[Rr]eserve|U-?\d\d|under-\d\d|Premier League managers$|RLFC|Trinity coaches|County football',n)}); QN=collections.defaultdict(collections.Counter); TN=collections.Counter(); R={}
    for o in H:
        qs={bagla(l) or bagla.BAS.get(l) or l for y,l,t in o['ku'] if l}
        for n in o['nb']: TN[n]+=1; QN[n].update(qs)
    aday=[n for n in ADS if QN[n] and any(q in BIZ and k>=max(.45*TN[n],max(QN[n].values())) for q,k in QN[n].items())]; sayfalar(Y,['Template:'+n.replace('_',' ') for n in aday],'revisions'); P,Yn,_=depo(Y,'en'); TS=collections.defaultdict(collections.Counter); TT=collections.Counter()
    for n in aday: t='Template:'+n.replace('_',' '); t=Yn.get(t,t); TS[t].update(QN[n]); TT[t]+=TN[n]
    for t,c in TS.items():
        if t not in P or not P[t]['x']: continue
        a=sablon_adi(P[t]['x']); q=next((z for v in dict.fromkeys([a,re.sub(r'\s*\([^)]*\)','',a),*a.split(' / ')]) if (z:=bagla(v.strip()))),None)
        if not q:
            L=sorted(c.items(),key=lambda z:(-z[1],str(z[0])))[:2]
            if L[0][0] in BIZ and L[0][1]>=.45*TT[t] and (len(L)<2 or L[1][1]<L[0][1]) and L[0][0] in bagla.IX.get(oz(a),()): q=L[0][0]
        if q: R[t]=q
    return R
AYAD='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
def temizle(x):
    """tablo ve satirlardaki kucuk sablonlar duz yaziya: tarih, ad, bayrak"""
    x=TEM.sub('',x).replace('&nbsp;',' ').replace('&ndash;','–').replace('&thinsp;',' '); x=re.sub(r'\[\[([^\[\]|]*)\|([^\[\]]*)\]\]','[[\\1\x03\\2]]',x)   # baglantinin cizgisi sablonu bolmesin
    def g(m):
        a=m[1].strip().lower(); p=[q.strip() for q in (m[2] or '').split('|')]; d=[q for q in p if not re.match(r'[a-z_-]+\d*\s*=',q)]
        if a in('dts','date table sorting','dtsa','start date','end date','start-date','end-date','date','start date and age','startdate','enddate','sortdate','dts2','time'):
            d=[q for q in d if q and q not in('dmy','mdy','my','y')]
            return ' '+(f"{d[2]} {AYAD[int(d[1])-1]} {d[0]}" if len(d)>2 and d[1].isdigit() and 1<=int(d[1])<=12 and d[2].isdigit() else f"{AYAD[int(d[1])-1]} {d[0]}" if len(d)==2 and d[1].isdigit() and 1<=int(d[1])<=12 and len(d[0])==4 else f"{' '.join(d[1:][::-1])} {d[0]}" if d and re.fullmatch(r'\d{4}',d[0]) else ' '.join(d))+' '
        if a in('sortname','sort name','hs'):
            if len(d)<2: return ' '.join(d)
            b=next((q.split('=',1)[1] for q in p if q.startswith('dab=')),''); t=f"{d[0]} {d[1]}".strip(); return t if 'nolink=1' in p else f"[[{d[2] if len(d)>2 and d[2] else t+(f' ({b})' if b else '')}\x03{t}]]"
        if a in('sort','sorttext'): return d[-1] if d else ''
        if a in('tooltip','abbr','abbrlink','hover title'): return d[0] if d else ''
        if '\n*' in (m[2] or '') or '\n#' in (m[2] or ''): return '\n'.join(d)+'\n'
        if a in('nowrap','nobreak','nowraplinks','small','nobr','center','big','sup','resize','smaller','nbsp','abbr','ubl','unbulleted list','plainlist','hidden sort','flagicon text','lang','ill','interlanguage link','nts','ntsh'):
            if a=='sup': return f"<sup>{d[0] if d else ''}</sup>"
            if a in('ill','interlanguage link'): return f"[[{d[0]}]]" if d else ''
            if a in('ubl','unbulleted list','plainlist'): return '<br>'.join(d)
            if a in('lang',): return d[-1] if d else ''
            if a in('ntsh','nbsp'): return ' '
            return d[0] if d else ''
        if a in('dagger','†'): return '†'
        if a in('double-dagger','double dagger','‡'): return '‡'
        if a in('ndash','–','snd','spaced ndash','en dash','dash'): return ' – '
        if re.match(r'wdl|won|w/d/l',a): return '|'
        return ' '                                        # bosluk: 'rowspan=3 |{{DEN}}||1967' hucresinin cizgileri birlesip satiri kaydirmasin
    for _ in range(5):
        y=re.sub(r'\{\{\s*([^{}|]*?)\s*(?:\|([^{}]*))?\}\}',g,x)
        if y==x: break
        x=y
    return x.replace('\x03','|')
def tarih2(s):
    s=re.sub(r'\b(\d{1,2})[./](\d{1,2})[./](1[89]\d\d|20\d\d)\b',lambda m:f"{m[1]} {AYAD[int(m[2])-1]} {m[3]}" if 1<=int(m[2])<=12 else f"{m[2]} {AYAD[(int(m[1])-1)%12]} {m[3]}",s); s=re.sub(r'\b(0?[1-9]|1[0-2])[./](1[89]\d\d|20\d\d)\b',lambda m:f"{AYAD[int(m[1])-1]} {m[2]}",s); return tarih(s)
_AY=r"(?:Jan(?:uary)?|Feb(?:r?uary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun[ei]?|Jul[yi]?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|[Ee]arly|[Ll]ate|[Ss]ummer|[Aa]utumn|[Ww]inter|[Ss]pring|[Ff]all|[Ee]nd)"
_G=r"(?:(?:\d{1,2}(?:st|nd|rd|th)?\.?\s+)?"+_AY+r"\.?,?\s+(?:\d{1,2}(?:st|nd|rd|th)?,?\s+)?'?(?:1[89]\d\d|20\d\d|\d\d(?!\d))|\d{1,2}[./]\d{1,2}[./](?:1[89]\d\d|20\d\d)|\d{1,2}[./](?:1[89]\d\d|20\d\d)|(?:1[89]\d\d|20\d\d)-\d\d-\d\d|(?:early |late |summer |autumn |winter |spring |mid-?)?(?:1[89]\d\d|20\d\d))"
ARA=re.compile(rf"(?P<a>{_G}|\?+)\s*(?:–|-|—|−|‒|to|until|till|/)\s*(?P<b>{_G}|\d\d(?!\d)|\?+|(?:the )?[Pp]resent|[Cc]urrent|[Nn]ow\b|[Tt]oday|[Dd]ate)?|(?P<t>(?:[Ss]ince |from )?{_G})")
def araliklar(t):
    """yazidaki donemler: [(baslama, bitis, yer)]. '1996–2000', 'July 2003 – 5 June 2005', '1997', '2019–present', '1951, 1957–58'"""
    R=[]; t=duz(t) if '[[' in t or '<' in t else t
    for m in ARA.finditer(t):
        if m['t']:
            a=tarih2(m['t'])
            if a: R.append((a,(9999,0,0) if re.match('since',m['t'],re.I) else a,m.start(),m.end()))
            continue
        a=tarih2(m['a']) if m['a'][0]!='?' else None; z=m['b']
        if not z: b=(9999,0,0)
        elif z[0]=='?': b=None
        elif re.match(r'(?:the )?(?:present|current|now|today|date)',z,re.I): b=(9999,0,0)
        elif a and (n:=re.search(r"(?<!\d)'?(\d\d)$",z)): y=a[0]//100*100+int(n[1])+(100 if int(n[1])<a[0]%100 else 0); b=(y,0,0) if z==n[1] else tarih2(z[:n.start()]+str(y)) or None
        else: b=tarih2(z) or None
        if a or b: R.append((a,b,m.start(),m.end()))
    return R
def liste_kisiler(L,gz):
    R=[]
    for q in L:
        z=liste_kisi(q,gz)
        if z and not z[0] and re.search(r', | ?/ ?',z[1]) and all(len(a.split())>1 for a in re.split(r', | ?/ ?',z[1])): R+=[(None,a.strip(),z[2]) for a in re.split(r', | ?/ ?',z[1])]
        elif z: R.append(z)
    return R
def liste_kisi(p,gz):
    """bir parca yazidaki kisi: (sayfa, ad, gecici). gz: sayfanin gecici hoca isareti"""
    h=bag(p); g=bool(re.search(r'caretaker|interim|\ba\. ?i\b|acting|<sup>\s*(?:c|i|\(c\)|\(i\))\s*</sup>|\((?:c|i)\)',p,re.I) or gz and re.search(gz,p)); t=re.sub(r'<sup>.*?</sup>','',p); t=duz(t); t=re.sub(r'\([^)]*\)|\[[^\]]*\]|[*†‡§#^]','',t); t=re.sub(r"\s+",' ',t).strip(" ,-–'.:;/&")
    if ')' in t or '(' in t: t=re.split(r'[()]',t)[0].strip(" ,-–'.:;/&")
    return (h,t,g) if t and len(t)>2 and len(t.split())<7 and not KOTU.search(t) else None
def liste_oku(x):
    """'Managers' bolumu ya da 'List of X managers' sayfasi -> [(sayfa, ad, baslama, bitis, gecici)]"""
    x=temizle(x); R=[]; gz=''
    m=re.search(r"(†|‡|§|<sup>[^<\n]{1,3}</sup>)[^\n†‡§]{0,34}?(?:caretaker|interim|temporary)",x,re.I) or re.search(r"(\*)\s*(?:=|–|-|:|denotes|indicates|signifies|\))[^\n*]{0,30}(?:caretaker|interim)",x,re.I); gz=re.escape(m[1]) if m else ''
    ital=bool(re.search(r"italic[^\n]{0,80}(?:caretaker|interim|temporary)|(?:caretaker|interim|temporary)[^\n]{0,80}italic",x,re.I)); ITAL=lambda c: ital and bool(re.match(r"^\W*''(?!')",c.strip()) or re.search(r"''\[\[[^\]]*\]\]''",c))
    for H,S_,b in tablolar(re.sub(r'\n\s*(\{\{\s*WDL)',r'\n|\1',x)):
        ad=[j for j,h in enumerate(H) if re.match(r'(?:name|nane|manager|managers|head coach|head coaches|coach|coaches|trainer|manager name|name and nationality|football manager)\b',h)]; ka=[j for j,h in enumerate(H) if re.match(r'(?:from|start|f$|appointed|first match|career start|date from|began|date appointed|joined)',h)]; kb=[j for j,h in enumerate(H) if re.match(r'(?:to$|to |until|end|t$|departed|last match|career end|date to|finish|left|sacked|resigned|date departed)',h)]; kp=[j for j,h in enumerate(H) if re.match(r'(?:period|tenure|tenures|years?|dates?|term|season|seasons|career|stages|duration$|time period|spell|.* career$|.* tenure$|time$)',h)]
        if not ad and ka and kb and H[0] in('team',''): ad=[0]
        if not(ka and kb) and len(ad)==1 and len(kp)==2 and kp[1]==kp[0]+1 and H[kp[0]]==H[kp[1]]: ka,kb=kp[:1],kp[1:]      # 'Period' basligi iki sutunu birden kapliyor: gelis ve gidis
        if re.search(r'staff|assistant|chair|president|honour|troph|kit|sponsor|winning managers|nationalit|most ',b,re.I) or not ad or not (ka and kb or kp): continue
        if any(re.match(r'position|club|team$|player(?!s? caps)|assistant',h) for h in H[1:] or H) or len(kp)>len(ad) and any(re.match('chair|presid|owner',h) for h in H): continue
        gb=bool(re.search(r'caretaker|interim',b,re.I)); on={}
        for s in S_:
            cift=[(ad[0],kp[n]) for n in range(1)] if not(ka and kb) else None
            if len(ad)>1 and len(kp)==len(ad): cift=list(zip(ad,kp))
            for j,k in cift or [(ad[0],None)]:
                if j>=len(s): continue
                P=liste_kisiler(re.split(r'<br\s*/?>|\n|(?<=\]\])\s*(?:,|&|/|\+| and | und )\s*(?=\[\[)|(?<=\w)\s+(?:&|und|and)\s+(?=[A-ZÀ-Ž])',s[j]),gz)
                if not P: continue
                gi=gb or ITAL(s[j])
                if k is None:
                    A,Z=([q for q in re.split(r'<br\s*/?>|\n',s[c[0]] if c[0]<len(s) else '') if duz(q).strip()] for c in(ka,kb)); ta=[tarih2(duz(q)) for q in A]; tz=[tarih2(duz(q)) for q in Z]
                    if len(ta)==len(tz)>1 and all(ta) and all(tz) and all(a<=z for a,z in zip(ta,tz)): D=[(a,z,bool(gz and re.search(gz,q) or ITAL(q))) for a,z,q in zip(ta,tz,A)]
                    else:
                        a,z=(tarih2(duz(s[c[0]])) if c[0]<len(s) and duz(s[c[0]]).strip() else None for c in(ka,kb))
                        if a and not z and a[0]<2020 and ka[0] and ka[0]-1!=ad[0] and (o:=tarih2(duz(s[ka[0]-1]))) and o[:2]<=a[:2]: a,z=o,a   # uyruk sutunu eksik yazilmis satir bir sola kaymis
                        D=[(a,z or (9999,0,0),False)] if a and a[0]<9999 else [(None,z,False)] if z and z[0]<9999 else []
                else: D=[(a,z,False) for a,z,_,_ in araliklar(re.sub(r'<br\s*/?>',' , ',s[k]) if k<len(s) else '')]
                sz=k is not None and re.match(r'season',H[k])
                if k is not None and H[k]=='year': D=[(a,None if z==a else z,g) for a,z,g in D]
                es=k is None and len(P)==len(D)>1             # alt alta iki ad ve iki tarih: sirasiyla eslesir
                for i,(h,t,g) in enumerate(P):
                    for a,z,gd in D[i:i+1] if es else D: R.append((h,t,a,z,g or gi or gd,'s' if sz else ''))
    for l in x.split('\n'):
        if not re.match(r'\s*[*#:•]|\s*(?:1[89]|20)\d\d',l) or not re.search(r'\d{4}',l) or len(l)>400: continue
        t=re.sub(r'\[\[(?:File|Image):[^\]]*\]\]','',l).lstrip(' *#:•'); y=re.sub(r'\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]',lambda m:'\x01'*len(m[0]),t); D=[d for d in araliklar_ham(y)]
        if not D: continue
        k=t
        for a,z,i,j in reversed(D): k=k[:i]+' \x02 '+k[j:]
        P=liste_kisiler(re.split(r'(?<=\]\])\s*(?:,|&|/|\+| and | und )\s*(?=\[\[)|\x02|(?<=\w)\s+(?:&|und|and)\s+(?=[A-ZÀ-Ž])',k),gz)
        for h,ad,g in P[:3]:
            if re.search(r'\b(?:League|Cup|season|won|lost|champion|title|stadium)\b',ad,re.I) and not h or len(ad.split())>5: continue
            for a,z,_,_ in D: R.append((h,ad,a,z,g or bool(re.search(r'caretaker|interim|\ba\. ?i\.',t,re.I)) or ITAL(t),''))
    return R
def araliklar_ham(t): return araliklar(t.replace('<','‹').replace('[[','⟦'))
YABAN=re.compile(r"presid|chair|owner|director|captain|sponsor|\bkits?\b|staff|assistant|medical|youth|academ|wom[ae]n|reserve|\bplayers\b",re.I)
def alt_bolum(x):
    """hoca bolumunun icindeki baskan, yonetim, altyapi, yedek takim alt basliklarini cikarir"""
    P=re.split(r"(?=\n==+[^=\n]+==+|\n;[^\n]+|\n'''[^\n]*''')",x)
    return ''.join(p for p in P if not((m:=re.match(r"\n(?:==+\s*([^=\n]+?)\s*==+|;([^\n]*)|'''([^\n]*)''')",p)) and YABAN.search(m[1] or m[2] or m[3] or '')))
BOLUM=re.compile(r'\n(==+)\s*([^=\n]*(?:[Mm]anagers|[Cc]oaches|[Mm]anagerial|[Cc]oaching|[Tt]rainers|[Hh]ead coach|[Mm]anagement history)[^=\n]*?)\s*==+([\s\S]*?)(?=\n==[^=]|\Z)')
def liste_sayfalari(Y,T,BIZ,S,kod):
    """hocalar listesi sayfalari: sablondaki managerlist= baglantisi ve 'List of <kulup> managers' -> {baslik: kulup kodu}"""
    P,Yn,_=depo(Y,'en'); L={}
    for t,q in T.items():
        m=re.search(r'\|\s*managerlist\s*=\s*([^\n]*)',P[t]['x'])
        if m and (a:=re.sub(r'<!--.*?-->','',m[1]).strip().strip('[]').split('|')[0].split('#')[0].replace('_',' ').strip()) and 'Coach (' not in a and 'Manager (' not in a: L[a]=q
    for s,p in S.items():
        for m in re.finditer(r'\[\[\s*(List of [^\]|#]*?(?:managers|coaches))\s*[\]|#]',p['x']):
            if p['q'] and kod(p['q']): L.setdefault(m[1],kod(p['q']))
    return L
def sezon_sayfalari(V):
    """{(lig, yil): [(baslik, metin), ...]}: araclar/lig_sezon.py'nin indirdigi sezon sayfalari"""
    s=(B/'lig_sezon.py').read_text('utf-8'); ns={}; exec(s[s.index('s=lambda y'):s.index('def sayfalar')],ns); AD={**ns['AD'],**ns['AD2']}
    M=json.loads(gzip.decompress((V/'lig_ham/metin.json.gz').read_bytes())); R={}
    for l,g in AD.items():
        for y in range(1975,2027):
            z=[]
            for t in g(y):
                x=M.get(t)
                if x and all(x!=b for _,b in z): z.append((t,x))
            if z: R[l,y]=z
    return R
def wd_tarih(L):
    """niteleyici -> (yil, ay, gun); bilinmeyen basamak 0"""
    for z in L or []:
        v=z.get('datavalue',{}).get('value')
        if isinstance(v,dict) and v.get('time','')[0:1]=='+':
            y,a,g=v['time'][1:11].split('-'); p=v['precision']; return (int(y),int(a) if p>=10 else 0,int(g) if p>=11 else 0) if p>=9 else None
TKM_DISI=re.compile(r"\b(?:B|C|II|III|A2|U-?\d\d)\s*$|\b(?:Reserves?|Amateure?|Youth|Castilla|Juniors|Academy|Primavera|Women|Ladies|Frauen|Futsal|Beach|Olympic)\b",re.I)
ONCEKI={'Q696525':(1997,'Q595792')}                          # Blau-Weiß Linz 1997'de kuruldu, listesinin basi VOEST / FC Linz'in
def kanitlar(V,Y):
    """{kulup kodu: [kanit]}. kanit: p kisi (kod ya da 'n:'+ad), ad, a baslama, b bitis ((9999,0,0) suruyor, None bilinmiyor), k kaynak (A bilgi kutusu, B istatistik tablosu, C sablon, D Wikidata, E sezon sayfasi, F degisiklik tablosu), g gecici, n bas antrenor degil, i sira"""
    F,U,S,BIZ,kod,bagla=evren(V,Y); H=[json.loads(l) for l in gzip.open(Y/'hoca_ham.jsonl.gz','rt',encoding='utf-8')]; T=sablon_sec(Y,H,BIZ,kod,bagla); P,Yn,_=depo(Y,'en')
    MK={**harita(V,'makale'),**harita(V,'makale_en_ek')}; KN=collections.defaultdict(list); AD={}
    def adla(h,t):
        """kodu olmayan kisinin yazilacak adi: baglanti basligi ya da yazi, uzun olani"""
        a=re.sub(r'^:?[a-z]{2,3}:','',h or '',flags=re.I); r=bool(re.match(r':?(?:ru|uk|be|bg)\b',h or '')); a=re.sub(r'\s*\([^)]*\)?$','',a).strip('[] '); t=(t or '').strip('[] ')
        if r and ', ' in a: a=' '.join(a.split(', ')[::-1])
        a=a if not t or len(a.split())>=len(t.split()) or len(t.split())>4 else t; return re.sub(r',? (Jr|Sr)\b\.?',r' \1.',a).replace(',','')
    def kisi(t):
        t=re.sub(r'^:?[a-z]{2,3}:','',t)
        for _ in range(4):
            if t in MK: return MK[t]
            t2=Yn.get(t) or (t[:1].upper()+t[1:] if t[:1].islower() else None)
            if not t2: break
            t=t2
        return 'n:'+sade(t)
    ys=lambda a: None if a is None else (a,0,0)
    for o in H:
        p=kisi(o['t']); AD.setdefault(p,re.sub(r'\s*\([^)]*\)$','',o['t']))
        for y,l,t in o['ku']:
            q=bagla(l)
            if not q: continue
            a,b=yil_ara(y); nt=' '.join(re.findall(r'\(([^)]*)\)',t)); dt=re.sub(r'\([^)]*\)','',t).strip()
            if a or b: KN[q].append(dict(p=p,a=ys(a),b=ys(b),k='A',g=bool(GECICI.search(nt) or re.search('caretaker|interim',dt,re.I)),n=bool(DISI.search(nt) or TKM_DISI.search(dt) or re.search(r'assistant|coach\b.*:',dt,re.I) or o['k'] and re.search('women|ladies',t,re.I)),nt=nt))
        for l,t,a,b in o['st']:
            q=bagla(l)
            if q and a: nt=' '.join(re.findall(r'\(([^)]*)\)',t)); KN[q].append(dict(p=p,a=tuple(a),b=tuple(b) if b else None,k='B',g=bool(GECICI.search(nt)),n=bool(DISI.search(nt) or TKM_DISI.search(re.sub(r'\([^)]*\)','',t).strip())),nt=nt))
    for t,q in T.items():
        i=0; SOY=collections.defaultdict(dict)                 # sablonda ikinci kez gecen kisi yalniz soyadiyla yazilir: ilk gecisteki tam adi alinir (en cok 15 yil arayla)
        for ba,L in sablon(P[t]['x']):
            h=bag(ba); g=bagla(h) if h else bagla(duz(ba)) or q          # baska kulubun grubu ona yazilir, oyunda olmayaninki atlanir
            for K,a,b,ge in L if g else ():
                for h,ad in K:
                    p=kisi(h) if h else 'n:'+sade(ad); w=sade(adla(h,ad)).split() or ['']; z=SOY[w[-1]]
                    if len(w)==1 and not h and len(z)==1 and (a or b or 9999)-max(z.values())<=15: p=next(iter(z))
                    elif len(w)>1: z[p]=max(z.get(p,0),b or a or 0)
                    AD.setdefault(p,adla(h,ad)); KN[g].append(dict(p=p,a=ys(a),b=ys(b),k='C',g=ge,n=False,i=i,s=t,ort=len(K)))
                i+=1
    for q,e in varliklar(Y,sorted(BIZ)).items():
        for s in e['c'].get('P286',[]):
            v=s['mainsnak'].get('datavalue',{}).get('value',{}).get('id'); w=s.get('qualifiers',{}); a=wd_tarih(w.get('P580')); b=wd_tarih(w.get('P582'))
            if v and (a or b) and s['rank']!='deprecated': KN[kod(q) or q].append(dict(p=v,a=a,b=b or (None if 'P582' in w or a and a[0]<2024 else (9999,0,0)),k='D',g=False,n=False))
    def ekle(q,x,k,s):
        n=0
        for h,ad,a,b,g,z in liste_oku(x):
            p=kisi(h) if h else 'n:'+sade(ad); AD.setdefault(p,adla(h,ad)); KN[q].append(dict(p=p,a=a,b=b,k=k,g=g,n=False,i=n,s=s,z=z,t=ad)); n+=1
    LS=liste_sayfalari(Y,T,BIZ,S,kod); R=sayfalar(Y,sorted(LS),'revisions|pageprops'); gor=set()
    for a,q in LS.items():
        o=R.get(a)
        if not o or o.get('yok') or o['t'] in S or (q,o['t']) in gor or 'winning' in a: continue
        gor.add((q,o['t'])); ekle(q,alt_bolum(o['x']),'G',o['t'])
    for s,p in S.items():
        q=p['q'] and kod(p['q'])
        if q:
            for m in BOLUM.finditer(p['x']):
                if not re.search(r'staff|administration|assistant|youth|era$|\(\d{4}',m[2],re.I): ekle(q,alt_bolum(m[3]),'H',s)
    for q,(y,o) in ONCEKI.items():                         # yeni kurulan kulubun listesinde duran, onceki kulubun hocalari
        KN[o]+=[k for k in KN[q] if k['a'] and k['a'][0]<y]; KN[q]=[k for k in KN[q] if not k['a'] or k['a'][0]>=y]
    KUR={q:min((int(v['time'][1:5]) for v,_ in deger(e,'P571') if v.get('precision',0)>=9),default=0) for q,e in varliklar(Y,sorted(BIZ)).items()}
    BAS=collections.defaultdict(set)                      # biyografideki satir benzer adli baska kulube baglanmis: ayni yillar o kulubun kendi listesinde (kurulusundan onceki satirlar sayilmaz)
    for q,L in KN.items():
        for k in L:
            if k['k'] in 'CGH' and k['a'] and k['b'] and k['a'][0]>=KUR.get(q,0): BAS[k['p'],k['a'][0],k['b'][0]].add(q)
    for q,L in KN.items():
        KEN={k['p'] for k in L if k['k'] not in 'AB'}; YAN={(k['p'],k['a'][0]) for k in L if k['k'] in 'AB' and k['a'] and k['b'] and k['p'] not in KEN and BAS[k['p'],k['a'][0],k['b'][0]]-{q}}
        if YAN: print('baska kulubun hocasi',min(BIZ[q]) if q in BIZ else q,[(AD.get(p,p),y) for p,y in sorted(YAN)][:6]); L[:]=[k for k in L if k['k'] not in 'AB' or not k['a'] or (k['p'],k['a'][0]) not in YAN]
    for q,L in KN.items():                                # tablo hucresinde alt alta yazilip birlesen iki ad: ikisi de ayni kulupte tek basina geciyorsa ayrilir
        TEK={sade(AD.get(k['p'],'')):k['p'] for k in L}; EK_=[]
        for k in L:
            if k['p'][:2]!='n:' or not k.get('t') or len(w:=k['t'].split())<4: continue
            for i in range(2,len(w)-1):
                a,b=' '.join(w[:i]),' '.join(w[i:])
                if sade(a) in TEK and sade(b) in TEK: k['p']=TEK[sade(a)]; EK_.append(dict(k,p=TEK[sade(b)],t=b)); break
        L+=EK_
    return dict(F=F,U=U,S=S,BIZ=BIZ,kod=kod,bagla=bagla,KN=KN,AD=AD,kisi=kisi,adla=adla,MK=MK,T=T)
def lig_kulup(G):
    """{(lig, yil): {kulup kodu: oyundaki ad}}"""
    R=collections.defaultdict(dict); Q=collections.defaultdict(list)
    for q,z in G['BIZ'].items():
        for da in z: Q[da].append(q)
    G['QS']=Q
    for d,v in G['F'].items():
        for ad,o in v.items():
            for (l,y),i in o['y'].items():
                q=next((q for q,ys in o['q'].items() if y in ys),None); q=q and G['kod'](q) or (Q[d,ad] or [None])[0]
                if q: R[l,y][q]=ad
    return R
def sezon_kanit(V,G):
    """sezon sayfalarindaki hoca tablolari (E) ve hoca degisiklikleri (F)"""
    from ayni_kulup import oz
    LK=G['LK']=lig_kulup(G); Z=sezon_sayfalari(V); KN=G['KN']; say=collections.Counter(); G['STT']={}
    for (l,y),ps in Z.items():
        D=LK.get((l,y))
        if not D: continue
        AD=collections.defaultdict(set)
        for q,ad in D.items():
            d='DE' if l in('D2','D3') else l; o=G['F'][d][ad]
            for a in [ad]+list(o['s'])+o['sayfa']+[r for s in o['sayfa'] if s in G['S'] for r in G['S'][s]['r'] if len(r)<40 and not re.search(r"season|women|ladies|academy|history|U\d|reserve|stadium",r,re.I)]: AD[sade(a)].add(q); AD[oz(a)].add(q)
        def takim(c):
            q=G['bagla'](bag(c) or '')
            if q in D: return q
            t=re.sub(r'\([^)]*\)|\[[^\]]*\]|\d+$','',duz(c)).strip()
            for a in(sade(t),oz(t)):
                if a and len(AD.get(a,()))==1: return next(iter(AD[a]))
            w=set(sade(t).split())
            if w and max(map(len,w))>3:
                z={q for a,k in AD.items() if w<=set(a.split()) for q in k}
                if len(z)==1: return next(iter(z))
        def ekle(q,c,**k):
            for h,ad,g in hucre_kisi(c):
                p=G['kisi'](h) if h else 'n:'+sade(ad); G['AD'].setdefault(p,G['adla'](h,ad)); KN[q].append({**dict(p=p,a=None,b=None,n=False,s=(l,y),lig=l,y=y,t=ad),**k,'g':g or k.get('g',False)}); say[k['k'],l]+=1
        for _,x in ps:
            x=temizle(x)
            for H,S_,b in tablolar(x):
                jt=next((j for j,h in enumerate(H) if re.match(r'(?:team|club|teams|clubs)\b',h)),None)
                if jt is None: continue
                jc,js,jk=(next((j for j,h in enumerate(H) if j!=jt and re.match(o,h)),None) for o in(r'(?:location|city|home city|home town|hometown|town|based|municipality|home$)\b',r'(?:stadium|stadiums|stadion|arena|ground|venue|home stadium|home ground|home venue|main venue|stadia)\b',r'(?:stadium |seating |total |max |maximum )?(?:capacity|seats|cap$)'))
                if js is not None and not re.search(r'attendance|final|champion|record|play-?off',b,re.I):
                    for s in S_:
                        q=takim(s[jt]) if jt<len(s) else None
                        if q and js<len(s): G['STT'].setdefault(q,[]).append((l,y,re.split(r'\(|,|<br',re.sub(r'\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]',r'\1',s[jc]))[0] if jc is not None and jc<len(s) else '',[(bag(z),re.sub(r'\[.*?\]|\(.*?\)|[*†‡]|\d+$','',duz(z)).strip(' ,')) for z in re.split(r'<br\s*/?>|\n',s[js]) if duz(z).strip()],s[jk] if jk is not None and jk<len(s) else ''))
                jo=next((j for j,h in enumerate(H) if re.match(r'(?:outgoing|departing|outgone|former|previous|old) ?(?:manager|head coach|coach)?',h)),None); jn=next((j for j,h in enumerate(H) if re.match(r'(?:incoming|replaced by|replacement|new|appointed)',h) and 'date' not in h),None)
                if jo is not None and jn is not None:
                    vb=[j for j,h in enumerate(H) if jo<j<jn and re.search(r'date|vacancy|exit|departure$|left',h) and 'manner' not in h]; va=[j for j,h in enumerate(H) if j>jn and re.search(r'date|appoint|incoming|arriv',h)]
                    for s in S_:
                        q=takim(s[jt]) if jt<len(s) else None
                        if not q: continue
                        b_=next((d for j in reversed(vb) if j<len(s) and (d:=tarih2(duz(s[j]))) and d[1]),None); a_=next((d for j in reversed(va) if j<len(s) and (d:=tarih2(duz(s[j]))) and d[1]),None)
                        if jo<len(s) and b_: ekle(q,s[jo],k='F',b=b_)
                        if jn<len(s) and a_: ekle(q,s[jn],k='F',a=a_)
                    continue
                jm=[j for j,h in enumerate(H) if re.match(r'(?:manager|head coach|coach|trainer|current manager|current head coach|managers?|replaced coach|head coaches|managerhead coach)\b',h) and 'captain' not in h]
                if not jm or re.search(r'month|award|goal|top scor|honou?r|individual',b,re.I) or any(re.match(r'month|week|year$|award|outgoing',h) for h in H): continue
                for s in S_:
                    q=takim(s[jt]) if jt<len(s) else None
                    if q:
                        for j in jm:
                            if j<len(s): ekle(q,s[j],k='E',es='replaced' in H[j])
    G['say']=say; return G
# ---------------------------------------------------------------- 6. kanitlari birlestir: kisi basina donemler, sonra sezonlar
import datetime as _dt
SONSUZ=_dt.date(2027,6,30).toordinal(); O=lambda y,a,g: _dt.date(y,a,g).toordinal()
def aralik(d):
    """tarih -> [en erken gun, en gec gun]"""
    y,a,g=d
    if y>=9999: return [SONSUZ,SONSUZ]
    if not a: return [O(y,1,1),O(y,12,31)]
    if not g: return [O(y,a,1),O(y+a//12,a%12+1,1)-1]
    try: z=O(y,a,g)
    except ValueError: z=O(y,a,28)
    return [z,z]
AGIR={'C':3,'G':3,'F':3,'H':2.5,'B':2.5,'D':2,'A':2}
def sec(L):
    """ayni olay icin farkli kaynaklarin tarihleri [(tarih, kaynak)] -> en iyi tarih"""
    L=[(d,k) for d,k in L if d]
    if not L: return None
    c=collections.Counter()
    for d,k in {(d[0],k):(d,k) for d,k in L}.values(): c[d[0]]+=AGIR[k]
    y=max(c,key=lambda y:(c[y],y<9999)); 
    if y>=9999:
        z=[(d,k) for d,k in L if d[0]<9999 and (d[1] or k in 'CG')]; return sec(z) if z else (9999,0,0)
    a,b=O(y,1,1)-45,O(y,12,31)+45; T=[(d,k) for d,k in L if d[1] and d[0]<9999 and a<=aralik(d)[0]<=b and not(d[1:]==(1,1) and k=='D')]
    if not T: return (y,0,0)
    G=[]
    for d,k in sorted(T,key=lambda t:aralik(t[0])[0]):
        o=sum(aralik(d))/2
        if G and o-G[-1][0]<=45: G[-1][1].append((d,k)); G[-1][0]=o
        else: G.append([o,[(d,k)]])
    g=max(G,key=lambda g:(sum({k:AGIR[k] for _,k in g[1]}.values()),any(d[2] for d,_ in g[1])))[1]
    return max(g,key=lambda t:(bool(t[0][2]),'FGHBD'[::-1].find(t[1])))[0]
def kumele(L,ISARET=()):
    """bir kisinin bir kulupteki kanitlari -> donemler"""
    K=[]; gr=collections.defaultdict(list); f=[k for k in L if k['k']=='F']; SY=lambda k: min(k['b'][0],2026); IK=[k for k in L if k['k'] in 'CGDHAB' and not k['n'] and k['a'] and k['b']]
    L=[dict(k,b=None) if k in IK and SY(k)-k['a'][0]>=12 and any(j['k']!=k['k'] and abs(j['a'][0]-k['a'][0])<2 and SY(j)<SY(k)-2 for j in IK) and not any(j['k']!=k['k'] and abs(SY(j)-SY(k))<2 for j in IK) else k for k in L]      # '1999–2023' gibi yanlis bitis: baska kaynak ayni baslangica yakin bir bitis veriyorsa sayilmaz
    for k in L:
        if k['k'] in 'CGDHAB' and not k['n'] and not(k['a'] and k['a']==k['b'] and k['a'][2]): gr['CGDHAB'.index(k['k']),str(k.get('s',''))].append(k)
    on=None                                               # degisiklik tablosu: gelis ve ardindan gidis bir donem
    for k in sorted(f,key=lambda k:k['a'] or k['b']):
        if k['a']:
            if on and aralik(k['a'])[0]-aralik(on['a'])[0]<40: on['g']&=k['g']; continue
            on=dict(k,b=None); gr[6,''].append(on)
        elif on and not on['b']: on['b']=k['b']; on['g']&=k['g']
        elif not gr[6,''] or not gr[6,''][-1]['b'] or aralik(k['b'])[0]-aralik(gr[6,''][-1]['b'])[0]>60: gr[6,''].append(dict(k))
        if k['b']: on=None if not on or on['b'] else on
    for (o,_),I in sorted(gr.items()):
        kul=set(); I=sorted(I,key=lambda k:(k['a'] or k['b'],k['b'] or (9999,0,0))); J=[]
        for k in I:                                       # sezon sezon yazilmis satirlar tek donem olur
            if J and k.get('z')=='s' and J[-1].get('z')=='s' and k['a'][0]<=J[-1]['b'][0]: J[-1]=dict(J[-1],b=max(J[-1]['b'],k['b'])); continue
            if J and (k['a'],k['b'])==(J[-1]['a'],J[-1]['b']): J[-1]['g']&=k['g']; continue
            J.append(dict(k))
        for k in J:
            ya=k['a'] and k['a'][0]; yb=k['b'] and k['b'][0]; en=None; T=lambda y: min(y,2026)
            for c in K:
                if id(c) in kul: continue
                da=.6 if ya is None or c['ya'] is None else abs(ya-c['ya']); db=.6 if yb is None or c['yb'] is None else abs(T(yb)-T(c['yb']))
                if da<=1 and db<=1 and (en is None or da+db<en[0]): en=(da+db,c)
            if en:
                c=en[1]; c['it'].append(k); kul.add(id(c)); c['ya']=c['ya'] if c['ya'] is not None else ya; c['yb']=c['yb'] if c['yb'] is not None else yb; continue
            if ya and yb:
                ic=next((c for c in K if id(c) not in kul and c['ya'] and c['yb'] and c['ya']<=ya and yb<=c['yb']),None)
                if ic: ic['ek'].append(k); continue
                ka=[c for c in K if id(c) not in kul and c['ya'] and c['yb'] and ya<=c['ya'] and c['yb']<=yb]
                if ka:
                    for c in ka: c['ust'].append(k)
                    continue
            K.append(dict(it=[k],ya=ya,yb=yb,ek=[],ust=[])); kul.add(id(K[-1]))
    for c in K:
        a=sec([(k['a'],k['k']) for k in c['it']]); b=sec([(k['b'],k['k']) for k in c['it']]); c['a'],c['b']=a,b; c['src']={k['k'] for k in c['it']}; c['i']=next((k['i'] for k in c['it'] if k['k']=='C'),None)
        oy={}                                             # gecici mi: kaynaklarin oyu. Gecicileri hic isaretlemeyen liste oy vermez
        for k in c['it']:
            if k['k'] in 'ABF' or k['g'] or k.get('s') in ISARET: oy[k['k']]=oy.get(k['k'],0) or k['g']
        e=sum(map(bool,oy.values())); sure=aralik(b)[1]-aralik(a)[0] if a and b and a[1] and b[1] and b[0]<9999 else 999; c['g']=bool(e and (2*e>=len(oy) or sure<=60)) or c['src']=={'D'} and sure<32
    return K
EK=re.compile(r'(?:ovic|evic|ic|escu|eanu|opoulos|idis|akis|enko|skiy|skyi|ski|sky|ov|ev|yan|ian|sson|son|sen)$'); BAGL=set('de da do dos das del la van von der den el al e y i'.split()); SONEK={'filho','junior','jr','sr','neto','sobrinho'}
YUNAN=dict(z.split(':') for z in 'ioannis:giannis yannis:giannis yiannis:giannis georgios:giorgos yorgos:giorgos nikolaos:nikos dimitrios:dimitris konstantinos:kostas costas:kostas evangelos:vangelis vassilis:vasilis vasilios:vasilis vassilios:vasilis panayiotis:panagiotis athanasios:thanasis hristos:christos michail:michalis eleftherios:lefteris emmanouil:manolis charalampos:babis haralambos:babis stylianos:stelios'.split())   # ayni on adin iki yazimi
def ad_bol(a):
    """ad -> (bitisik yazim, [kelimeler]). Baglac ve Filho, Neto gibi ekler kelimelerden sayilmaz"""
    w=sade(a).split(); k=[YUNAN.get(x,x) for x in w if x not in BAGL] or w; return ''.join(w),k[:-1] if len(k)>1 and k[-1] in SONEK else k
def ayni_ad(w,v,ONAD):
    """iki adin yakinligi: 5 ayni ad, 4 ayni soyadi ve uyan on ad, 3 biri obur adin kisasi, 2 baska yazim (Looijen / Looyen), 1 ayni soyadi ama baska on ad (Txutxi / Jesús Aranguren), 0 ilgisiz"""
    ben=lambda a,b: difflib.SequenceMatcher(None,a,b).ratio(); (wb,w),(vb,v)=w,v
    if wb==vb or set(v)==set(w): return 5
    if len(w)==1 or len(v)==1: return 4 if w[0] in v or v[0] in w or len(w)==len(v)==1 and min(len(w[0]),len(v[0]))>4 and ben(w[0],v[0])>=.8 else 0
    yak=ben(w[0],v[0])>=.8; ilk=w[0][0]==v[0][0] or w[0] in v or v[0] in w or yak; soy=w[-1]==v[-1]
    if ilk and (soy or min(len(w[-1]),len(v[-1]))>4 and ben(w[-1],v[-1])>=.8): return 4
    if set(w)<set(v) or set(v)<set(w): return 3
    if w[-1][0]==v[-1][0] and ben(w[0],v[0])>=(.7 if w[0][0]==v[0][0] else .85) and ben(EK.sub('',w[-1]),EK.sub('',v[-1]))>=.65: return 2
    if soy and len(w[-1])>4: return 1
    for k,u in((w,v),(v,w)):                              # k: tek soyadli, u: iki soyadli (Quique Yagüe / Enrique Yagüe Nieto)
        s=k[-1]
        if len(u)>2 and (s==u[-2] or yak and min(len(s),len(u[-2]))>4 and ben(s,u[-2])>=.8) and len(s)>3 and s not in ONAD and (len(k)==2 or k[0]==u[0] and set(k[:-1])<=set(u[:-2])): return 4 if yak and len(k)==2 else 1
    return 0
def kisi_esle(L,ADI):
    """kodu bilinmeyen (yalniz soyadi ya da baska yazim) kisileri ayni kulupteki kodlu kisiyle birlestirir"""
    YA=getattr(ADI,'AD',{}); ON=getattr(ADI,'ONAD',()); ad={p:[z for z in map(ad_bol,dict.fromkeys(a for a in(ADI(p),*YA.get(p,())) if a)) if z[1]] for p in {k['p'] for k in L}}; DEG={}; D=collections.defaultdict(set)
    for k in L:
        z=[d[0] for d in(k['a'],k['b']) if d]; D[k['p']].add((z[0],min(z[-1],2026),0) if z else (k['y'],k['y']+1,1))
    def yil(P,Q):
        """(en yakin iki donemin arasi, P donemlerinin ne kadari Q'dakilerle ayni). Sezon sayfasindaki satir (e) yalniz o sezonu soyler"""
        en=99; n=0
        for a,b,e in P:
            t=0
            for c,d,f in Q:
                g=max(0,c-b,a-d); u=abs(a-c)+abs(b-d); en=min(en,g if e or f else g+min(abs(a-c),abs(b-d))); t|=not g if e or f else u<=1 or c<=a and b<=d
            n+=t
        return en,n/len(P)
    for p in list(ad):
        if not p.startswith('n:') or not ad[p]: continue
        w=ad[p][0]; A=[]
        for q in ad:
            if q==p or not ad[q] or q.startswith('n:') and not (-len(ad[q][0][1]),q)<(-len(w[1]),p): continue
            n=max(ayni_ad(w,v,ON) for v in ad[q])
            if not n: continue
            es,uy=yil(D[p],D[q])
            if es<=(0,0,0,2,1+(len(w[1])==1),6)[n] and (n>2 or uy>=.6): A.append((-n,es,q.startswith('n:'),q))
        if A: DEG[p]=min(A)[-1]
    R=[]
    for k in L:
        p=k['p']; n=0
        while p in DEG and n<5: p=DEG[p]; n+=1
        R.append(dict(k,p=p))
    return R
TAKVIM={'SE':9999,'NO':9999,'BR':9999,'DK':1991,'RU':2011,'UA':1992,'SSCB':9999,'KZ':9999,'BY':9999,'FI':9999,'LV':9999}   # bu yildan onceki sezonlar tek takvim yilinda
def pencere(l,y):
    """y sezonunun mac oynanan gunleri"""
    if l=='IE': return pencere('SE' if y>=2003 else 'EN',y)
    if y<TAKVIM.get(l,0):
        if y==2020: return {'BR':(O(2020,8,10),O(2021,2,25))}.get(l,(O(2020,6,15),O(2020,12,15)))
        return (O(y,4,15),O(y,12,5)) if l=='BR' else (O(y,4,5),O(y,11,5)) if l in('SE','NO','DK','FI') else (O(y,3,20),O(y,11,10))
    if l=='RU' and y==2011: return O(2011,3,15),O(2012,5,13)
    return O(y,9,10) if y==2020 else O(y,8,10),(O(2020,3,8) if l in('FR','NL','BE','SC') else O(2020,7,25)) if y==2019 else O(y+1,5,25)
LISTE_K=set('CGH')
TURLAR=lambda G: (G,G,[c for c in G if not c['g']])       # son tur: araya giren gecici hoca, asil hocanin ne zaman geldigini saklamasin
def komsu(G,l):
    """yalniz yili bilinen gelis ya da gidis gununu, arka arkaya gelen iki hocanin obur ucundan cikarir"""
    dar=lambda r: r[1]-r[0]<=31
    def sonra(b,ust):                                     # onceki hoca b gunu gitti: sezonun son 40 gunundeyse yenisi yaz arasinda baslamistir
        y=_dt.date.fromordinal(b).year
        for v in(y-1,y):
            w0,w1=pencere(l,v)
            if w1-40<b<=w1: return min(w1+1,ust)
        return min(b,ust)
    for c,d in zip(G,G[1:]):
        if not c['b'] or not d['a']:
            if not c['b'] and d['a'] and dar(d['A']) and c['src']&LISTE_K and d['src']&LISTE_K: c['B']=list(d['A']); c['b']=d['a']
            continue
        b,a=c['B'],d['A']; liste=bool((c['src']&LISTE_K) and (d['src']&LISTE_K))
        if not dar(b) and dar(a):
            if b[0]<=a[0]<=b[1]: c['B']=[max(a[0],c['A'][0])]*2 if a[0]>=c['A'][0] else b
            elif 0<a[0]-b[1]<=100: c['B']=[b[1]]*2
        elif dar(b) and not dar(a):
            if a[0]<=b[1]<=a[1]: d['A']=[sonra(b[1],min(a[1],d['B'][1]))]*2
            elif 0<a[0]-b[1]<=100: d['A']=[a[0]]*2
        elif not dar(b) and not dar(a) and liste and a[0]-b[1]==1: c['B']=[b[1]]*2; d['A']=[a[0]]*2
def donemler(L,l,ADI):
    """bir kulubun kanitlari -> [donem]: p, A=[en erken, en gec baslama], B=[.. bitis], src, g gecici"""
    L=[k for k in L if not k['n']]; SONC=collections.defaultdict(int)
    for k in L:
        if k['k']=='C': SONC[k['s']]=max(SONC[k['s']],k['i'])
    L=[dict(k,b=None) if k['k']=='C' and k['i']==SONC[k['s']] and k['a'] and k['a']==k['b'] else k for k in L]
    L=kisi_esle([k for k in L if (k['b'] or k['a'] or (k.get('y'),))[0]>=1974],ADI); K=[]; gr=collections.defaultdict(list)
    for k in L: gr[k['p']].append(k)
    ISARET={k.get('s') for k in L if k['g'] and k['k'] in LISTE_K}
    for p,v in gr.items():
        for c in kumele(v,ISARET):
            if not c['a'] and not c['b'] or c['b'] and c['b'][0]<1974: continue
            if c['a'] and c['b'] and c['b']<c['a'] and c['b'][0]<=c['a'][0]:
                if c['b'][0]<c['a'][0] or c['b'][1]: continue
            c['p']=p; c['A']=aralik(c['a']) if c['a'] else [0,aralik(c['b'])[1]]; c['B']=aralik(c['b']) if c['b'] else [c['A'][0],SONSUZ]; c['src']|={'E' for k in v if k['k']=='E' and c['A'][0]<=pencere(l,k['y'])[1] and c['B'][1]>=pencere(l,k['y'])[0]}; K.append(c)
    on=[c for c in K if c['b'] and c['b'][0]==9999 and c['a']]; sn=max((c['A'][1] for c in on if not c['g'] and (len(c['src'])>1 or c['src']&LISTE_K)),default=0)
    for c in on:                                          # listede bitisi yazilmamis eski donem suruyor degil, bitisi bilinmiyor
        gun=len({k['k'] for k in c['it'] if k['k'] in 'ABD' and k['b'] and k['b'][0]==9999})+any(k['k']=='E' and k['p']==c['p'] and k['y']>=2025 for k in L)
        if gun<(0 if c['A'][0]>=O(2024,7,1) else 1 if c['A'][0]>=O(2018,1,1) else 2) or c['A'][1]<sn-60 or c['A'][0]<O(2010,1,1) and any(d['A'][0]>c['A'][1]+200 and not d['g'] and d['p']!=c['p'] and len(d['src'])>1 for d in K): c['b']=None; c['B']=[c['A'][0],min([d['A'][1] for d in K if d is not c and d['A'][0]>c['A'][1] and not d['g']] or [SONSUZ])]
    for c in K: c['z']=len(c['src'])==1 and (c['src']<=set('AB') or c['src']=={'F'} and not(c['a'] and c['b']))   # zayif: tek kaynak, yalniz bos sezonu doldurur
    K=[c for c in K if len(c['src'])>1 or not(c['a'] and c['b']) or min(c['b'][0],2026)-c['a'][0]<12]
    cok=lambda c: len(c['src'])>1 and not c['g'] and c['a'] and c['b']
    for c in K:
        if len(c['src'])==1 and any(d is not c and d['p']!=c['p'] and cok(d) and min(c['B'][0],d['B'][0])-max(c['A'][1],d['A'][1])>60 for d in K): c['z']=True
    G=[c for c in K if not c['z']]; dar=lambda r: r[1]-r[0]<=31; G.sort(key=lambda c:((c['a'] or c['b'])[0],(c['b'] or (9998,))[0],sum(c['A']) if c['a'] else 2*c['B'][0],c['i'] or 0))
    for Z in TURLAR(G): komsu(Z,l)
    return G+[c for c in K if c['z'] and not c['g']]
def sezonlar(G,L,l,son=2026):
    """donemler -> {yil: [donem]}. Sezonda en az 20 gun gorev yapan; yalniz yili bilinen, kesin gorevde oldugu gun sezona dusen"""
    R=collections.defaultdict(list); E=collections.defaultdict(set)
    for k in L:
        if k['k']=='E': E[k['p']].add(k['y'])
    for c in G:
        a,b=c['A'],c['B']; dar=a[1]-a[0]<=31 and b[1]-b[0]<=31
        for y in range(1974,son+1):
            w0,w1=pencere(l,y)
            if b[1]<w0 or a[0]>w1: continue
            k0,k1=sorted((a[1],b[0])) if a[1]<=b[0] or not dar else (sum(a)/2,sum(b)/2); kes=min(k1,w1)-max(k0,w0)+1 if a[1]<=b[0] or dar else -1
            if a[1]>b[0] and not dar:                     # iki ucun biri belirsiz: bilinen gun sezonun icindeyse
                if a[1]-a[0]<=31 and w0<=a[0]<=w1-20: kes=20
                elif b[1]-b[0]<=31 and w0+20<=b[1]<=w1: kes=20
            if kes>=(20 if (k0<=w0 or a[1]-a[0]<=31) and (k1>=w1 or b[1]-b[0]<=31) else 1) or y in E[c['p']] and min(b[1],w1)-max(a[0],w0)>=5: R[y].append(c)
    for y,v in R.items():
        if any(c['z'] for c in v) and any(not c['z'] and not c['g'] for c in v): R[y]=[c for c in v if not c['z']]
    for y in range(1974,0 if l=='BR' else min(son+1,TAKVIM.get(l,0))):      # sezon tek takvim yilinda: yalniz yili yazan 'x-y' o sezonu da calistirmistir (gunleri bilinenlerde %90; Brezilya'da %73, orada bos kalir)
        if y not in R:
            w0,w1=pencere(l,y); v=[c for c in G if c['a'] and c['b'] and not c['z'] and not c['g'] and c['a'][0]<=y==c['b'][0] and c['A'][0]<=w1-20 and c['B'][1]>=w0+20]
            if v: R[y]=v
    return R
EKAD=set('van von der den de da do di dos das del della degli delle el al bin ben abu ibn zu ten ter te la le y e i af av du des het op bel los las st and'.split())
def adlar(V,G):
    """kisi kodu -> ekrandaki ad. Oyunculardaki kural: once Turkce etiket, yoksa Ingilizce, yoksa genel; Latin harfleriyle"""
    from latin import latin
    ist={k['p'] for v in G['KN'].values() for k in v if k['p'][0]=='Q'}; ad={}; YAZ=collections.defaultdict(dict)
    for d in('ad_mul','ad_en','ad_tr'):
        for e in('','_ek'):
            f=V/'toplu'/(d+e+'.tsv')
            if not f.exists(): continue
            for l in open(f,encoding='utf-8'):
                m=re.match(r'<.*/(Q\d+)>\t"(.*)"(?:@[\w-]+)?$',l)
                if m and m[1] in ist: ad[m[1]]=m[2].replace('\\"','"'); YAZ[m[1]][ad[m[1]]]=1
    for l in (B/'elle_ad.txt').read_text('utf-8').splitlines():
        if l[:1]=='Q': a,b=l.split('|'); ad[a.strip()]=b.strip()
    for q,t in {**harita(V,'makale_en_ek',1),**harita(V,'makale',1)}.items():
        if q in ad:
            t=re.sub(r'\s*\([^)]*\)$','',t); x,y=sade(latin(ad[q])).split(),sade(t).split(); YAZ[q][t]=1
            if not x or not y: continue
            if not set(x)&set(y) and max(difflib.SequenceMatcher(None,i,j).ratio() for i in x for j in y)<.7 or 1<len(y)<len(x) and (set(y)<=set(x) or len(x)>3 and y[-1] in x) or len(x)==1<len(y) and x[0] in y: ad[q]=t
    G['EKSIK']=sorted(ist-set(ad)-set(G['AD'])); W=DEPO.get('wd',({},{},{}))[2]
    def adi(p):
        a=ad.get(p) or next((W[p]['l'][d] for d in('tr','en','mul') if d in W.get(p,{}).get('l',{})),None) or G['AD'].get(p) or next(iter(W.get(p,{}).get('l',{}).values()),None) or (p[2:].title() if p[:2]=='n:' else p)
        if re.search('[≈√∆ƒ]',a): a=a.encode('mac_roman','ignore').decode('utf-8','ignore')      # bozuk kodlanmis etiket
        a=re.sub(r'^"([^"]+)"(?: -)? ',lambda m: '' if ' - ' in m[0] else m[1]+' ',a.split('|')[0]); a=re.sub(r'\s+',' ',latin(re.sub(r'\s*\([^)]*\)?$','',a.replace('_',' ')))).strip(' ,;'); a=re.sub(r'^(\w+), (\w+)$',r'\1 \2',re.sub(r',? (Jr|Sr)\b\.?$',r' \1.',a))
        return ' '.join(w[:1].upper()+w[1:] if w.islower() and n and w.isalpha() and w not in EKAD else w for n,w in enumerate(a.split()))
    ILK=collections.Counter(); SON=collections.Counter()
    for a in set(ad.values()):
        w=ad_bol(a)[1]
        if len(w)>1: ILK[w[0]]+=1; SON[w[-1]]+=1
    for p,a in G['AD'].items(): YAZ[p][a]=1
    adi.AD=YAZ; adi.ONAD={a for a,n in ILK.items() if n>4 and n>3*SON[a]}; return adi
def tekrar(S):
    """ayni kisinin yillari baska kaydinin icinde kalan satiri yazilmaz"""
    return [k for i,k in enumerate(S) if not any(z[0]==k[0] and z[1]<=k[1] and k[2]<=z[2] and len(z)<=len(k) and (j<i or z[1:3]!=k[1:3]) for j,z in enumerate(S) if j!=i)]
def hocalar(G,d,ad,q,ADI,son=2026):
    """bir kulubun kayitlari: [[ad, ilk sezon, son sezon(, 1: tek hoca, gecici)]] goreve gelis sirasinda. d dosya (lig)"""
    L=G['KN'].get(q,[]); D=donemler(L,d,ADI); R=sezonlar(D,[k for k in kisi_esle([k for k in L if not k['n'] and (k['b'] or k['a'] or (k.get('y'),))[0]>=1974],ADI) if k['k']=='E'],d,son); Y_=collections.defaultdict(list); K=[]
    for y,v in sorted(R.items()):
        asil=[c for c in v if not c['g']]
        for c in asil or v[:1]: Y_[id(c)].append((y,not asil))
    for c in D:
        a=None; bas=c['A'][1] if c['A'][0]<1 else sum(c['A'])/2
        for y,g in Y_[id(c)]:
            if a and y==a[1][2]+1 and g==(len(a[1])>3): a[1][2]=y
            else: a=(max(bas,O(y,1,1)) if a else bas,[ADI(c['p']),y,y]+([1] if g else []),sum(c['B'])/2); K.append(a)
    K.sort(key=lambda t:(t[1][1],t[0])); S=[]
    for t,k,b in K:
        o=S[-1] if S else None
        if o and o[1][0]==k[0] and k[1]<=o[1][2]+1 and len(o[1])==len(k): o[1][2]=max(o[1][2],k[2]); continue
        if o and len(o[1])==len(k)==3 and o[1][1:]==k[1:] and abs(o[0]-t)<20 and abs(o[2]-b)<20 and o[1][0]!=k[0] and k[2]>k[1]:         # iki kisi birlikte calistirmis; soyadi ayniysa ayni kisinin iki yazimi
            if sade(o[1][0]).split()[-1:]!=sade(k[0]).split()[-1:]: o[1][0]+=', '+k[0]
            continue
        S.append((t,k,b))
    return tekrar([k for _,k,_ in S])
# ---------------------------------------------------------------- 7. kurulus yili, sehir, stat
def deger(e,p):
    """Wikidata iddialari: [(deger, niteleyiciler)], tercih edilen once, reddedilen yok"""
    return [(s['mainsnak']['datavalue']['value'],s.get('qualifiers',{})) for s in sorted(e.get('c',{}).get(p,[]),key=lambda s:s['rank']!='preferred') if s['rank']!='deprecated' and s['mainsnak'].get('datavalue')]
def bilgi_kutusu(x):
    m=KUTU.search(x); return {a:temizle(v) for a,v in alanlar(x[m.start():kapan(x,m.start())]).items() if a in('founded','ground','stadium','capacity','location','city')} if m else {}
def giris(x):
    """sayfanin bilgi kutusundan sonraki ilk paragraflari, baglantisiz"""
    g=re.sub(r'<ref[^>]*/>|<ref.*?</ref>','',x,flags=re.S); m=KUTU.search(g); g=temizle(g[kapan(g,m.start()) if m else 0:][:7000]).split('\n==')[0]; return re.sub(r'\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]',r'\1',g)[:2500]
def kurulus(e,x,ilk,ad=''):
    """kurulus yili dort kaynagin oyuyla: bilgi kutusundaki ilk yil, Wikidata, sayfanin kategorisi, giris yazisi. Esitlikte bilgi kutusu. ilk: kulubun oyundaki ilk sezonu, kurulus bundan sonra olamaz"""
    h=bilgi_kutusu(x).get('founded','') if x else ''; h=re.sub(r'\[https?:[^\]]*\]|<ref.*?(?:/>|</ref>)','',h)
    I=[int(y) for p in re.split(r'<br\s*/?>|\n|;|\u2022',duz(h) if '<br' not in h else h) if not re.search(r're-?found|refound|re-?establish|reform',p,re.I) for y in re.findall(r'\b(1[89]\d\d|20\d\d)\b',p)[:1]]
    D={int(v['time'][1:5]) for v,_ in deger(e,'P571') if v.get('precision',0)>=9}; C={int(a) for a in re.findall(r'\[\[Category:[^\]]*(?:established|founded|formed) in (1[89]\d\d|20\d\d)',x)}; T={int(a) for a in re.findall(r'(?:[Ff]ounded|[Ee]stablished|[Ff]ormed|[Cc]reated)[^.]{0,60}?\b(1[89]\d\d|20\d\d)\b',giris(x) if x else '')}
    if ad in KELLE: return KELLE[ad]
    oy=collections.Counter()
    for k in(set(I[:1]),D,C,T): oy.update(y for y in k if y<=ilk)
    if not oy: return None
    n=max(oy.values()); A=[y for y in oy if oy[y]==n]
    return A[0] if len(A)==1 else I[0] if I and I[0] in A else min(D&set(A) or A) if n>1 or len(oy)==1 else None
KELLE={'Red Bull Bragantino':1928,'Newcastle United':1892,'Genk':1988,'Metz':1932,'Erzurumspor F.K.':1972,'Hacettepe':None}   # kaynaklar esit bolununce kulubun kendi soyledigi yil; belirsizse bos. Erzurumspor: 1972'de kuruldu, 2005'te belediyeye gecti
# sehir: bugun Turkcede kullanilmayan eski adlarin ve ilce / belediye adlarinin yerine
SAD={'Vodina':'Edessa','İzdin':'Lamia','Yenişehir':'Larissa','Karaferye':'Veria','Kesriye':'Kastoria','Tırhala':'Trikala','Tripoliçe':'Tripoli','Kandiye':'Heraklion','Katerin':'Katerini','Pirgos, Yunanistan':'Pirgos','Alacahisar':'Kruševac','Pasarofça':'Požarevac','Semendire':'Smederevo','Öziçe':'Užice','İvranye':'Vranje','Böğürdelen':'Šabac','Taşlıca':'Pljevlja','Beçe':'Bečej','Ub, Sırbistan':'Ub','Yeni Belgrad':'Belgrad','Yenipazar':'Novi Pazar',
 'Karloçe':'Karlovac','Koproniçe':'Koprivnica','Ösek':'Osijek','Pola':'Pula','Feyomi':'Rijeka','Siska':'Sisak','Desbot':'Slavonski Brod','İspelet':'Split','Varsedin':'Varaždin','Vinkofçe':'Vinkovci','Valkovar':'Vukovar','Zadra':'Zadar','Çakatorna':'Čakovec','Ostroviyets Sviyentokjıski':'Ostrowiec Świętokrzyski','Walbrzych':'Wałbrzych','Znaym':'Znojmo','Benesov':'Benešov','Saint-Gilles/Sint-Gillis':'Brüksel','Brunswick':'Braunschweig','Valensiya':'Valencia','Katanya':'Catania','Firenze':'Floransa',"Reggio nell'Emilia":'Reggio Emilia','Amager Adası':'Kopenhag','Kamaniçe':'Kamyanets-Podilskiy','Yarçallı':'Naberejnıye Çelnı','Kızılyar':'Krasnoyarsk','Akmescit':'Simferopol','Tümen':'Tyumen','Sankt-Peterburg':'St. Petersburg','Taguatinga, Federal Bölgesi':'Taguatinga','Abha FC':'Ebha','Ad Dammam':'Dammam','Hazregrad':'Razgrad','Falkirk (konsey alanı)':'Falkirk','Brighton & Hove':'Brighton','Horwich':'Bolton','Herning Municipality':'Herning',
 'Erdel Belgradı':'Alba Iulia','Baka':'Bacău','Banya':'Baia Mare','Besterce':'Bistrița','İbrail':'Brăila','Boze':'Buzău','Karakale':'Caracal','Kaloşvar':'Cluj-Napoca','Krayova':'Craiova','Söreyn':'Drobeta-Turnu Severin','Kalas':'Galați','Yergöğü':'Giurgiu','Hünyadi':'Hunedoara','Mekişvar':'Mediaș','Sekelhisarı':'Miercurea Ciuc','Varat':'Oradea','Köseler':'Petroșani','Piyatre':'Piatra Neamț','Pişt':'Pitești','Reşce':'Reșița','Satmar':'Satu Mare','Hıdırlez':'Sfântu Gheorghe','Sibin':'Sibiu','Suçava':'Suceava','Tirgovişte':'Târgoviște','Tirgozi':'Târgu Jiu','Targul':'Târgu Mureș','Brănești (Aylifo)':'Brănești',
 'West Berlin':'Berlin','Frankfurt am Main':'Frankfurt','Vítkovice':'Ostrava','Sogndalsfjøra':'Sogndal','Tomblaine':'Nancy',"Villeneuve-d'Ascq":'Lille','Falmer':'Brighton','Ibrox':'Glasgow','Parkhead':'Glasgow','Maryhill':'Glasgow','Leith':'Edinburgh','Gorgie':'Edinburgh','Monaco':'Monako','Chania':'Hanya','Mytilene':'Midilli','Molenbeek':'Brüksel','Forest':'Brüksel','Karaburma':'Belgrad','Zvezdara':'Belgrad','Novi Beograd':'Belgrad','Dnipropetrovsk':'Dnipro','Priština':'Priştine','Vladikavkaz':'Vladikafkas','Al-Hasa':'El-Ahsa','Buraidah':'Büreyde','Ḥaʼil':'Hail','Al-Kharj':'El-Harc','Unaizah':'Uneyze','Diriyah':'Diriye','Wals-Siezenheim':'Salzburg','Maria Enzersdorf':'Mödling','Villares de la Reina':'Salamanca','Ovidiu':'Köstence','Oeiras':'Lizbon','Herfølge':'Køge','Zeytinburnu':'İstanbul','Pendik':'İstanbul','İzmit':'Kocaeli','Adapazarı':'Sakarya','Karvina':'Karviná','Sankt Pölten':'St. Pölten'}
SELLE={'DE':{'TSV Havelse':'Garbsen','Freiburger':'Freiburg im Breisgau','FSV Salmrohr':'Salmtal'},'AT':{'WSG Tirol':'Wattens','Kärnten':'Klagenfurt','Austria Kärnten':'Klagenfurt','Favoritner':'Viyana','St. Veit':'Sankt Veit an der Glan'},'EN':{'Nottingham Forest':'Nottingham','Oldham Athletic':'Oldham','Wimbledon':'Londra'},'FR':{'Arles':'Arles','Evian Thonon Gaillard':'Thonon-les-Bains'},'GR':{'Platanias Chania':'Hanya','Kalloni':'Midilli'},'PL':{'Sandecja Nowy Sącz':'Nowy Sącz','Olimpia Poznań':'Poznań','Amica Wronki':'Wronki','Olimpia-Lechia Gdańsk':'Gdańsk'},'RU':{'Tosno':'Tosno','Dinamo Moskova':'Moskova','Torpedo-ZIL Moscow':'Moskova'},'SE':{'Dalkurd FF':'Borlänge'},'TR':{'Akhisar Belediyespor':'Akhisar','Siirtspor':'Siirt'},'IT':{'Ancona':'Ancona'},'NL':{'Den Bosch':'Den Bosch','Schiedamse Voetbal Vereniging':'Schiedam'},
 'BE':{'Tongeren':'Tongeren','Racing White Daring Molenbeek':'Brüksel','Molenbeek Brussels Strombeek':'Brüksel','K. Beringen':'Beringen','K. Sint-Niklase':'Sint-Niklaas','K. Berchem Sport':'Anvers','Lommel':'Lommel','K. Boom':'Boom'},'SC':{'Clydebank':'Clydebank'},'DK':{'Ikast FS':'Ikast','Næstved':'Næstved','Herfølge Boldklub':'Herfølge','Kjøbenhavns Boldklub':'Kopenhag','Boldklubben':'Odense','Aarhus Fremad':'Aarhus','Fredericia':'Fredericia','Midtjylland':'Herning'},'CZ':{'Dukla Banská Bystrica':'Banská Bystrica','Raven Považská Bystrica':'Považská Bystrica','Slovácká Slavia Uherské Hradiště':'Uherské Hradiště'},'RO':{'Săgeata Năvodari':'Năvodari'},'RS':{'Mladost Novi Sad':'Novi Sad','Tekstilac Odžaci':'Odžaci'},'UA':{'Oleksandriya':'Oleksandriya','Stal Kamianske':'Kamyanske','Minaj':'Minay','Livyi Bereh Kyiv':'Kiev','Poltava':'Poltava'}}
def sehirler(G,W,PQ):
    """{(dosya, ad): sehir}: sezon tablosundaki sehir (Wikidata etiketiyle Turkcesi), yoksa giris yazisinda da gecen Wikidata yeri"""
    ST={v['id'] for e in W.values() for v,_ in deger(e,'P115')}; yer=collections.defaultdict(set); R={}
    for q,e in W.items():
        l=e.get('l',{}); a=l.get('en') or l.get('mul')
        if a and q not in ST: yer[sade(a)].add(l.get('tr') or a)
    for q,z in G['BIZ'].items():
        if G['kod'][q]!=q: continue
        for d,ad in z:
            if d=='ULKE': continue
            s=SELLE.get(d,{}).get(ad)
            if not s:
                C=collections.Counter(re.sub(r'\s+',' ',k[2]).strip(" '") for k in G['STT'].get(q,[]) if k[2].strip()).most_common(1)
                if C: a=C[0][0]; t=yer.get(sade(a),()); s=SAD.get(a) or (next(iter(t)) if len(t)==1 else a)
                elif q in PQ:
                    g=giris(PQ[q]['x']); s=next((l.get('tr') or l.get('en') or l.get('mul') for p in('P159','P131') for v,_ in deger(W.get(q,{}),p) for l in[W.get(v['id'],{}).get('l',{})] if (l.get('en') or l.get('mul')) and re.search(r'\b'+re.escape(l.get('en') or l['mul'])+r'\b',g)),None)
            if s: R[d,ad]=SAD.get(s,s)
    return R
SBAS=lambda a:(lambda b:b[:1].upper()+b[1:])(re.sub(r'\s+',' ',a.split('#')[0].replace('_',' ')).strip())
def stat_kanit(Y,G,PQ):
    """stat sayfalari -> G['SB'] {baslik: {'q','kap','ac','kp','es':{ad:(ilk,son)},'kir':{kulup kodu: [(ilk yil, son yil)]}}}, G['SY'] {yazilan ad: baslik}. Baglanti yoksa yazinin kendisi baslik sayilir"""
    A=set()
    for L in G['STT'].values(): A|={SBAS(t or a) for k in L for t,a in k[3]}
    for q in G['BIZ']:
        if q in PQ: k=bilgi_kutusu(PQ[q]['x']); A.add(SBAS(bag(k.get('ground') or k.get('stadium') or '') or ''))
    A={a for a in A if len(a)>3 and not re.search(r'[\[\]{}|<>#]',a) and not re.match(r'^[\d,. ]+$',a)}; R=sayfalar(Y,sorted(A),'revisions|pageprops'); SB=G['SB']={}; SY=G['SY']={}
    for a,o in R.items():
        m=KUTU.search(o['x'])
        if not m or not re.search(r'stadium|venue|arena|ground|building',m[0],re.I): continue
        SY[a]=o['t']
        if o['t'] in SB: continue
        k=alanlar(o['x'][m.start():kapan(o['x'],m.start())]); KI=collections.defaultdict(list); yil=lambda z:int(y[1]) if(y:=re.search(r'\b(1[89]\d\d|20\d\d)\b',duz(temizle(k.get(z,''))))) else None
        if m2:=re.search(r'\{\{\s*infobox stadium/tenantlist',k.get('tenants',''),re.I):          # kulupler ve yillari ayri iki alanda
            z=alanlar(k['tenants'][m2.start():kapan(k['tenants'],m2.start())]); k['tenants']='\n'.join(a+' ('+b+')' for a,b in zip(*(re.split(r'<br\s*/?>',temizle(z.get('tenant_'+n,''))) for n in('clubs','years'))))
        for p in re.split(r'<br\s*/?>|\n|\*|(?<=[\])])\s*[,;&/]\s*(?=\[\[)|(?<=\]\]) and (?=\[\[)',temizle(re.sub(r'\{\{\s*(?:unbulleted list|ubl|plainlist|center|small|flatlist)\s*\|?',' ',k.get('tenants','')+'\n'+k.get('tenant',''),flags=re.I).replace('}}','}}\n')).replace('|\'\'\'','\n')):
            h=bag(p); q=h and G['bagla'](h)
            if not q or re.search(r'women|ladies|reserve|youth|selected|some |occasion|matches|\bII\b|\bB\b\)|U-?\d\d|UEFA Cup|European',re.sub(r'\[\[.*?\]\]','',p),re.I): continue
            t=re.sub(r'\[\[.*?\]\]','',p); Z=[]
            for a_,b_ in re.findall(r'\b(1[89]\d\d|20\d\d)\s*[–—−-]\s*(\'*present|\'*current|\'*now|1[89]\d\d|20\d\d|\d\d\b|(?=[\s,)]|$))',t,re.I):
                if not b_ or not b_[-1].isdigit(): Z.append((int(a_),9999))
                else: Z.append((int(a_),int(b_) if len(b_)==4 else int(a_)//100*100+int(b_)))
            KI[q]+=Z or [(None,None)]
        SB[o['t']]=dict(q=o['q'],kap=kapasite(duz(temizle(k.get('capacity','')))),ac=yil('opened'),kp=yil('closed') or yil('demolished'),kir=dict(KI),es=[(re.sub(r'\s+',' ',n).strip(' ,;:*'),int(a),int(b)) for n,a,b in re.findall(r"([^()<>\n;*]{4,60}?)\s*\((?:[A-Za-z ]*)((?:1[89]|20)\d\d)\s*[–—−-]\s*(?:[A-Za-z ]*)((?:1[89]|20)\d\d)\)",re.sub(r"'{2,}",'',duz(temizle(k.get('former_names','')).replace('<br>','\n').replace('<br/>','\n').replace('<br />','\n'))))])
    # bilgi kutusunda yazmayan, sayfa metninde anlatilan ortak kullanim (Inonu Stadyumu ve Ali Sami Yen sayfalari)
    for p,ad,Z in(('BJK İnönü Stadium','Beşiktaş',[(1947,2013)]),('BJK İnönü Stadium','Fenerbahçe',[(1947,1982)]),('BJK İnönü Stadium','Galatasaray',[(1972,1980),(1984,1986)]),('Şükrü Saracoğlu Stadium','Fenerbahçe',[(1982,9999)])):
        if p in SB and ('TR',ad) in G['QS']: SB[p]['kir'][G['QS']['TR',ad][0]]=Z
def kapasite(s):
    m=re.search(r'\b\d{1,3}(?:[,. ]\d{3})+\b|\b\d{4,6}\b',re.sub(r'\b(?:19|20)\d\d\b(?![,.]\d)','',s)); n=int(re.sub(r'\D','',m[0])) if m else 0; return n if 500<=n<=220000 else None
SOZ=lambda n: ' '.join(sorted(set(sade(n).split())-set('stadium arena stadion stadio estadio stade stadi stadyumu the de del di municipal comunale'.split())))
def statlar(G,W,PQ,q,l):
    """[[ad, ilk sezon, son sezon (0 suruyor), kapasite]]: sezon tablolari kesin; bos sezonlar stat sayfasindaki ve Wikidata'daki kirac yillarindan, yalniz tek stat uyuyorsa"""
    SB,SY=G['SB'],G['SY']; tek=TAKVIM.get(l,0); Y_={}; KA={}; AL={}
    for (l2,y,s,Z,k) in sorted(G['STT'].get(q,[]),key=lambda k:k[1]):
        for t,a in Z:
            a_=SBAS(t or a); p=SY.get(a_)
            if p: Y_.setdefault(y,p); AL.setdefault(y,a_); c=kapasite(duz(k)); 
            if p and c and Y_[y]==p: KA.setdefault(y,c)
            if p: break
    AD_=collections.defaultdict(set)                        # kirac yillari: sezon -> statlar
    def ara(p,a,b):                                        # sonbaharda baslayan ligde bitis yilinin bahari son sezon
        for y in range(a,2027 if b==9999 else b+(b<tek)): AD_[y].add(p)
    for p,o in SB.items():
        for a,b in o['kir'].get(q,()):
            if a: ara(p,a,b)
    BQ={o['q']:p for p,o in SB.items() if o['q']}
    for v,n in deger(W.get(q,{}),'P115'):
        p=BQ.get(v['id']); a,b=(wd_tarih(n.get(k)) for k in('P580','P582'))
        if p and a and not SB[p]['kir'].get(q) and (b or 'P582' not in n): ara(p,a[0]+(a[1]>10),b[0] if b else 9999)
    k=bilgi_kutusu(PQ[q]['x']) if q in PQ else {}; p=SY.get(SBAS(bag(k.get('ground') or k.get('stadium') or '') or '')) if k else None
    if p and 2026 not in Y_ and 2025 not in Y_: Y_[2026]=p; c=kapasite(duz(k.get('capacity',''))) or SB[p]['kap']; c and KA.setdefault(2026,c)
    B=sorted(Y_)
    for y in set(AD_)-set(Y_):
        A={p for p in AD_[y] if not(SB[p]['ac'] and SB[p]['ac']>y or SB[p]['kp'] and SB[p]['kp']<y)}
        if len(A)>1: A={p for p in A if p in {Y_.get(next((x for x in B if x>y),0)),Y_.get(next((x for x in B[::-1] if x<y),0))}} if B else A
        if len(A)==1: Y_[y]=next(iter(A))
    B=sorted(Y_)
    for a,b in zip(B,B[1:]):
        if b-a>1 and Y_[a]==Y_[b] and not any(z[0] for z in SB[Y_[a]]['kir'].get(q,())):          # kirac yillari yaziliysa bosluk bilerek vardir
            for y in range(a+1,b):
                if not AD_[y]-{Y_[a]}: Y_[y]=Y_[a]
    B=sorted(y for y in Y_ if y in AL); p=Y_[B[0]] if B else None          # yilsiz yazilmis tek stat, ilk tablodan once de onunki
    if p and (None,None) in SB[p]['kir'].get(q,()) and SB[p]['ac'] and not any(q in o['kir'] for r,o in SB.items() if r!=p and (not o['ac'] or o['ac']<B[0])):
        for y in range(max(SB[p]['ac'],1974),B[0]):
            if not AD_[y]-{p}: Y_.setdefault(y,p)
    R=[]
    for y in sorted(Y_):
        if R and R[-1][0]==Y_[y] and R[-1][2]==y-1: R[-1][2]=y
        else: R.append([Y_[y],y,y])
    C=[]
    for p,a,b in R:
        W_={y:AL[y] for y in range(a,b+1) if y in AL}; blok=[]                                # o yillardaki adi: yonlendirme adi, araya baska ad girmiyorsa
        for y,n in sorted(W_.items()):
            if blok and blok[-1][0]==n: blok[-1][2]=y
            else: blok.append([n,y,y])
        adi={y:p for y in range(a,b+1)}
        if len(blok)>1 and len({n for n,_,_ in blok})==len(blok) and all(z-x>=1 for _,x,z in blok) and len({SOZ(n) for n,_,_ in blok})==len(blok):
            for i,(n,x,z) in enumerate(blok):
                for y in range(x if i else a,(blok[i+1][1] if i+1<len(blok) else b+1)): adi[y]=n
        for n,x,z in SB[p]['es'] if p!='Camp Nou' else ():                             # stat sayfasindaki eski adlar: o yillarda bu ad kullaniliyordu
            for y in range(max(x,a),min(z,b+1)):
                if adi[y]==p: adi[y]=n
        kp={}; g=[]
        for y in range(a,b+1):
            if y in KA:
                if g and abs(g[-1][-1][1]-KA[y])<=.08*max(KA[y],g[-1][-1][1]): g[-1].append((y,KA[y]))
                else: g.append([(y,KA[y])])
        if any(len(z)>1 for z in g): g=[z for z in g if len(z)>1 or z[-1][0]==2026 and SB[p]['kap'] and abs(SB[p]['kap']-z[0][1])<=.03*z[0][1]]   # tek sezonluk sicrama yanlis yazim
        for i,z in enumerate(g):
            v=collections.Counter(c for _,c in z).most_common(1)[0][0]
            for y in range(z[0][0] if i or z[0][0]-a>3 else a,(g[i+1][0][0] if i+1<len(g) else b+1)): kp[y]=v
        for y in range(a,b+1):
            k=(adi[y],p,kp.get(y))
            if C and C[-1][0]==k and C[-1][2]==y-1: C[-1][2]=y
            else: C.append([k,y,y])
    return C
# ---------------------------------------------------------------- 8. kupalar
# ulke tur tek sayfa [@bolum] [#K]. tek 1: tek yazilan yil finalin yilidir (sezon bir once basladi), 0: o yil baslayan sezon. #K: kulup basina yil listesinden okunur
KUP='''TR l 0 List of Turkish football champions @Süper Lig
TR l 0 Turkish Federation Cup
TR k 1 Turkish Cup #K
EN l 0 List of English football champions
EN k 1 List of FA Cup finals
ES l 1 List of Spanish football champions
ES k 1 List of Copa del Rey finals
IT l 1 List of Italian football champions
IT k 1 List of Coppa Italia finals
DE l 1 List of German football champions @^(?!Arbeiter|Deutsche |Kampf)
DE l 0 DDR-Oberliga
DE k 0 List of DFB-Pokal finals
DE k 0 FDGB-Pokal
FR l 1 List of French football champions
FR k 1 List of Coupe de France finals
NL l 1 List of Dutch football champions
NL k 1 KNVB Cup
PT l 1 List of Portuguese football champions @champions and top
PT k 1 Taça de Portugal @Taça de Portugal
BE l 1 List of Belgian football champions
BE k 1 List of Belgian Cup finals
SC l 1 List of Scottish football champions
SC k 1 List of Scottish Cup finals
GR l 1 List of Greek football champions @(?i)^(?!.*Olympic)
GR k 1 List of Greek Cup finals
CH l 1 List of Swiss football champions
CH k 1 Swiss Cup @Swiss Cup
AT l 1 List of Austrian football champions
AT k 1 Austrian Cup
SE l 0 List of Swedish football champions
SE k 0 List of Svenska Cupen finals
NO l 0 List of Norwegian football champions
NO k 0 List of Norwegian Football Cup finals
DK l 0 List of Danish football champions
DK k 0 Danish Cup
PL l 0 List of Polish football champions @^List of champions
PL k 1 Polish Cup
CZ l 0 Czechoslovak First League @^19
CZ k 0 Czechoslovak Cup @Finals
CZ k 1 Czech Cup @Finals
RO l 0 List of Romanian football champions
RO k 0 List of Cupa României finals
RS l 0 List of Serbian football champions @Yugoslav|FR Yugoslavia
RS k 0 Yugoslav Cup
RS k 1 Serbia and Montenegro Cup
RS k 1 Serbian Cup @Result$
HR l 0 List of Serbian football champions @Yugoslav (?:Football|First)
HR l 1 Croatian Football League @^Champions
HR k 0 Yugoslav Cup
HR k 1 Croatian Football Cup @List of winners
RU l 0 Soviet Top League @^Performance by club #K
RU k 0 Soviet Cup
RU k 0 Russian Cup (football)
UA l 0 Soviet Top League @^Performance by club #K
UA l 1 List of Ukrainian football champions @Vyshcha Liha
UA k 0 Soviet Cup
UA k 1 Ukrainian Cup @Finals
BR l 0 List of Brazilian football champions
BR k 0 Copa do Brasil @History
SA l 1 Saudi Pro League @List of champions
SA k 1 King's Cup (Saudi Arabia) @List of champions
BG l 0 List of Bulgarian football champions
BG k 0 List of Bulgarian Cup finals
HU l 0 List of Hungarian football champions
HU k 0 Magyar Kupa
FI l 0 List of Finnish football champions
FI k 0 Finnish Cup #K
IL l 0 List of Israeli football champions #K
IL k 1 List of Israel State Cup winners @People|present
CY l 1 Cypriot First Division
CY k 1 Cypriot Cup
AZ l 1 Azerbaijan Premier League
AZ k 1 Azerbaijan Cup
SI l 0 List of Slovenian football champions
SI k 1 Slovenian Football Cup
BA l 0 List of Bosnia and Herzegovina football champions @First League|Premier
BA k 1 Bosnia and Herzegovina Football Cup @^Performance by club #K
IE l 0 League of Ireland @Division$
IE k 0 FAI Cup
MD l 0 Moldovan Super Liga @Winners
MD k 0 Moldovan Cup
LV l 0 Latvian Higher League #K
LV k 0 Latvian Football Cup
MK l 0 List of Macedonian football champions
MK k 1 Macedonian Football Cup @Winners
KZ l 0 Kazakhstan Premier League
KZ k 0 Kazakhstan Cup
BY l 0 Belarusian Premier League @Champions
BY k 0 Belarusian Cup
YU l 0 List of Serbian football champions @Yugoslav (?:Football|First)
YU k 0 Yugoslav Cup
* cl 1 List of European Cup and UEFA Champions League finals
* ue 1 List of UEFA Cup and Europa League finals
* kg 1 List of UEFA Cup Winners' Cup finals
* kf 1 List of UEFA Conference League finals'''
SEZB=re.compile(r'^(?:season|year|years|final|edition|date)$'); KAZB=re.compile(r'^(?:winners?|champions?|gold|winning (?:team|club)|club|team|titles?)\b|^(?:winner|champion)'); YILB=re.compile(r'^(?:cup)?winning ?(?:years|seasons)|^years won|^titles?$|^seasons$')
ARALIK=re.compile(r'(1[89]\d\d|20\d\d)\s*[–—−-]\s*(1[89]\d\d|20\d\d|\d\d)(?!\d)')
def yil_cifti(t,tek):
    """sezon yazisi ya da baglantisi -> (basladigi yil, bittigi yil)"""
    m=ARALIK.search(duz(t)) or next((m for b in BAG.finditer(t) if (m:=ARALIK.search(b[1]))),None)
    if m:
        a=int(m[1]); b=int(m[2]); b=b if b>99 else a//100*100+b+(100 if b<a%100 else 0); y=YIL.findall(duz(t))
        return (a,a) if y==[str(a)] and not tek else (a,b)      # yazida tek yil: takvim yilinda oynanan sezon (Isvec 1911)
    m=YIL.search(duz(t)) or YIL.search(t); return (int(m[1])-tek,int(m[1])) if m else None
def sade_ad(t): return sade(re.sub(r'\(.*?\)|\[.*?\]|<sup>.*?</sup>|[†‡*#⭐§^♦]|\d+$','',duz(t)))
def kupa_satir(x,bol,tek,kume):
    """-> [(basladigi yil, bittigi yil, [sayfalar], yazi)]. kume: kulup basina yil listesi. Baglantisiz adin sayfasi, ayni yazinin sayfadaki baglantisindan"""
    R=[]; x=temizle(x); AD=collections.defaultdict(collections.Counter)
    for b in BAG.finditer(x): AD[sade_ad(b[2] or b[1])][b[1].replace('_',' ').split('#')[0].strip()]+=1
    adi=lambda t: next((z[0][0] for p in (t,re.sub(r'\(.*','',t)) if (z:=AD[sade_ad(p)].most_common(1))),None) if sade_ad(t) else None
    for m in re.finditer(r'\{\|(.*?)(?:\n\s*\|\}|\Z)',x,re.S):
        b=(re.findall(r'\n==+\s*([^=\n]+?)\s*==+',x[:m.start()]) or [''])[-1]
        if bol and not re.search(bol,b): continue
        S=[[c for c,_ in s] for s in izgara(m[1])]
        for i in range(min(4,len(S))):
            HH=[baslik(c) for c in S[i]]; HH=HH[1:] if HH and HH[0].startswith('class') else HH; SS=S[i+1:]
            if len(set(HH))<2: continue
            if kume:
                w=next((i for i,h in enumerate(HH) if re.match('club$|team$',h)),None); j=[i for i,h in enumerate(HH) if YILB.search(h)]
                if w is None or not j: continue
                for s in SS:
                    if len(s)<=max(w,j[-1]): continue
                    c=max((s[i] for i in j),key=lambda c:len(YIL.findall(c)))
                    for p in re.split(r'[,;]\s*(?![^\[]*\]\])|<br\s*/?>',c):
                        if y:=yil_cifti(p,tek): R.append((*y,[h] if (h:=bag(s[w]) or adi(s[w])) else [],duz(s[w])))
                break
            j=[i for i,h in enumerate(HH) if SEZB.search(h)]; j=j and [i for i in j if HH[i]==min((HH[k] for k in j),key=('season','year','years','final','edition','date').index)]; w=next((i for i,h in enumerate(HH) if KAZB.search(h) and i not in j),None)
            if not j or w is None or HH[w] in('club','team','titles') and len(HH)>3: continue
            for s in SS:
                if len(s)<=max(w,j[-1]): continue
                y=next((y for i in j if (y:=yil_cifti(s[i],tek))),None)
                if not y or s[j[0]]==s[w] or re.search(r'not (?:held|played|completed|finished|awarded)|cancelled|abandon|suspended|no (?:champion|competition)|void|revoked',duz(s[w]),re.I): continue
                L=[b[1].replace('_',' ').split('#')[0].strip() for b in BAG.finditer(s[w])] or [h for p in re.split(r'\band\b|<br\s*/?>',s[w]) if (h:=adi(p))]; R.append((*y,L if re.search(r'\band\b|shared|&',duz(s[w])) else L[:1],duz(s[w])))
            break
    if not R:
        for m in re.finditer(r'\n[*#]\s*([^\n]*?(?:1[89]\d\d|20\d\d)[^\n]*?):\s*([^\n]*)',x):
            if (y:=yil_cifti(m[1],tek)) and not re.search('not (?:held|played)',m[2]): R.append((*y,[h] if (h:=bag(m[2]) or adi(m[2])) else [],duz(m[2])))
    return R
KUPAL=lambda: [re.match(r'(\S+) (\S+) (\d) (.*?)(?: @(.*?))?( #K)?$',l).groups() for l in KUP.split('\n')]
# listelerde baska adla ya da baglantisiz yazilan kulupler; kulubun kendi sayfasi da bu kupalari sayiyor
KESKI={'Atlético Aviación':('ES','Atlético Madrid'),'Ambrosiana-Inter':('IT','Inter'),'CSA Steaua București (football)':('RO','Steaua Bükreş'),'HŠK Građanski Zagreb':('HR','Dinamo Zagreb'),'Građanski Zagreb':('HR','Dinamo Zagreb')}
# listede satiri olan ama kupa sayilmayanlar: geri alinan, sampiyon ilan edilmeyen, yarida kalan final, kaynaklarin celistigi. (ulke, tur, bitis yili): kulup
KYOK={('IT','l',1927):'Torino',('DE','l',1955):'Erzgebirge Aue',('GR','k',1962):'Olympiakos',('RS','k',1941):'OFK Beograd'}
KULKE={'CSKA Sofya':'BG','Levski Sofya':'BG','Ludogorets':'BG','Újpest':'HU','Honvéd':'HU','Ferencváros':'HU','Sarajevo':'BA YU','Željezničar':'BA YU','Vardar':'MK YU','BFC Dynamo':'DE','Maccabi Tel Aviv':'IL','Maccabi Haifa':'IL','Hapoel Tel Aviv':'IL','Maribor':'SI YU','APOEL':'CY','Omonia':'CY','Karabağ':'AZ','Sheriff Tiraspol':'MD'}   # AV dosyasindakilerin ulkesi (kalani AVT)
UKOD=dict(zip('URU ITA GER BRA ENG ARG FRA ESP URS TCH NED DEN GRE POR PAR PER BOL COL CHI EGY ETH GHA COD SUD CGO MAR NGA CMR ALG CIV RSA TUN ZAM SEN KOR ISR IRN KUW KSA JPN IRQ AUS QAT'.split(),"Uruguay,Italy,Germany,Brazil,England,Argentina,France,Spain,Soviet Union,Czechoslovakia,Netherlands,Denmark,Greece,Portugal,Paraguay,Peru,Bolivia,Colombia,Chile,Egypt,Ethiopia,Ghana,DR Congo,Sudan,Congo,Morocco,Nigeria,Cameroon,Algeria,Ivory Coast,South Africa,Tunisia,Zambia,Senegal,South Korea,Israel,Iran,Kuwait,Saudi Arabia,Japan,Iraq,Australia,Qatar".split(',')))
MKUPA={'dk':'List of FIFA World Cup finals','av':'List of UEFA European Championship finals','ka':'List of Copa América finals','af':'List of Africa Cup of Nations finals','as':'List of AFC Asian Cup finals'}
def kupa_yili(u,t,s,a,b):
    """sampiyonlugun oyundaki sezon yili: sezonun basladigi yil, tek takvim yilinda oynanan liglerde yilin kendisi. Avrupa kupalari her yerde baslangic yili"""
    if u=='*': return b-1
    if 'Soviet' in s or u in('SE','NO','BR','FI','KZ','BY','LV'): return b
    if u in('DK','RU'): return b if b<TAKVIM[u]+(u=='RU') else b-1
    if u=='PL' and t=='k' and b<1960: return b
    if t=='l' and (u,b) in(('TR',1959),('RS',1952),('HR',1952),('YU',1952),('HU',1945)) and a==b: return b-1   # ilkbaharda bitenler
    return a if b-a<2 else b-1
def onur_yillari(x):
    """kulup sayfasinin basarilar bolumunde gecen butun yillar"""
    m=re.search(r'\n(==+)[^=\n]*(?:Hono[u]?rs|Achievements|Titles|Trophies|Palmar)[^=\n]*\1\s*\n(.*?)(?=\n==[^=]|\Z)',x,re.S|re.I); t=duz(temizle(m[2])) if m else ''; R={int(z) for z in YIL.findall(t)}
    for z in ARALIK.finditer(t): R.add(yil_cifti(z[0],0)[1])
    return R
def kupa_kanit(Y,G):
    """liste sayfalari -> G['KU'] {kulup kodu: [(ulke, tur, sayfa, a, b)]}, G['MKU'] {milli takim sayfasi: {tur: [yil]}}"""
    L=KUPAL(); PG=sayfalar(Y,[z[3] for z in L]+list(MKUPA.values())); G['KU']=KU=collections.defaultdict(list); G['MKU']=MK=collections.defaultdict(dict)
    for u,t,tek,s,bol,kume in L:
        for a,b,H,z in kupa_satir(PG[s]['x'],bol,int(tek),kume):
            for h in H or [re.sub(r'\s*\(.*','',z)]:
                q=(G['QS'].get(KESKI[h]) or [None])[0] if h in KESKI else H and G['bagla'](h)
                if q and not any(ad==KYOK.get((u,t,b)) for _,ad in G['BIZ'][q]): KU[q].append((u,t,s,a,b))
    for t,s in MKUPA.items():
        for m in re.finditer(r'\{\|(.*?)(?:\n\s*\|\}|\Z)',PG[s]['x'],re.S):          # ulke basina yil listesi olan tablo
            S=[[c for c,_ in r] for r in izgara(m[1])]; H=[baslik(c) for c in S[0]]; w=next((i for i,h in enumerate(H) if re.search('team|nation',h)),None); j=next((i for i,h in enumerate(H) if h in('years won','titles')),None)
            for r in S[1:] if w is not None and j is not None else ():
                k=re.search(r'\{\{\s*fb[\w-]*\|([^|}]+)',r[w],re.I); y=[int(v) for v in re.findall(r'(?<![\d–-])(?:19[1-9]\d|20\d\d)(?!\d)',duz(r[j]))]
                if y: p=UKOD.get(k[1],k[1]); MK[USAYFA['Avustralya'] if p=='Australia' else f'{p} national football team'][t]=sorted(set(y))
    print(sum(map(len,KU.values())),'kulup kupasi',len(KU),'kulup;',sum(len(y) for v in MK.values() for y in v.values()),'milli kupa',len(MK),'ulke')
def kupalar(G,PQ,d,ad,q,k):
    """-> {'l':[..],'k':[..],'cl':[..],...}. k kurulus yili: ondan once alinan kupa, kulubun kendi sayfasi saymiyorsa yazilmaz"""
    ul=set((KULKE.get(ad) or AVT.get(ad,'')).split()) if d=='AV' else {d}; ilk=9999 if d=='AV' else min(y for v in G['F'][d].values() for l,y in v['y'] if l==d); R=collections.defaultdict(set); on=onur_yillari(PQ[q]['x']) if q in PQ else ()
    for u,t,s,a,b in G['KU'].get(q,()):
        if u!='*' and u not in ul or k and b<k and b not in on: continue
        if t=='l' and (u=='FR' and b<1933 or s=='DDR-Oberliga' and b<1950): continue          # Fransa'da profesyonel lig, Dogu Almanya'da Oberliga oncesi
        y=kupa_yili(u,t,s,a,b)
        if t!='l' or y<ilk or s=='DDR-Oberliga': R[t].add(y)
    return {t:sorted(R[t]) for t in('l','k','cl','ue','kg','kf') if R[t]}
# ---------------------------------------------------------------- 9. adimlar: kanit -> kur -> say
AVT={'Astana':'KZ','BATE Borisov':'BY','HJK Helsinki':'FI','Skonto':'LV','Shamrock Rovers':'IE'}   # AV dosyasinda tek takvim yilinda oynayanlar
def kulup_sayfasi():
    return {p['q']:p for p in DEPO['en'][0].values() if p['q'] and p['x'] and ':' not in p['t'] and not p['t'].startswith('List of')}
AYRI=set()   # {(dosya, ad)}: kodu baska kulubunkiyle ayni olanlar: hoca, stat ve kupasi yazilmaz
# kulubun kendi dilindeki sayfasindan elle okunanlar (dokumdeki kaynaklarda yoktu). h: 'ad ilk-son' ('*' gecici); listenin kapsadigi yillarda otomatik bulunanin yerine gecer. h0: o yillarda yalniz bosa eklenir
OKUNAN={('AT','VfB Mödling'):{'k':1911,'s':'Mödling','h0':'Felix Latzke 1989; Ladislav Kuna 1991; Hans Krankl 1992-1993; Kurt Jara 1994','st':[['Stadion der Stadt Mödling',1974,1996,6000]]},
 ('AT','SKN St. Pölten'):{'k':2000,'st':[['Voithplatz',1974,2011,8000]]},      # 2000'den oncesi VSE / FCN St. Pölten: hocalari kalir, kurulusu yazilmaz
 ('AT','SV Austria Salzburg'):{'st':[['Lehen Stadyumu',1974,1992,18000],['Lehen Stadyumu',1993,2002,15000]]},
 ('AT','Kärnten'):{'st':[['Wörthersee Stadyumu',1974,2004,11000],['Sportanlage Fischl',2005,2008,3136]],'h':'Gerd Springer 1974; Josef Schneider 1975; Walter Rath 1976; Franz Hasil 1979; Walter Ludescher 1980-1985; Jozef Kurzeja 1986; Kurt Messner 1986; Walter Rath 1987-1988; Bernd Schumm 1988; Boris Angelow 1989; Josef Thuller 1989; Alfred Mölzer 1990; Johann Kondert 1990-1991; Zlatko Kranjčar 1991; Alois Jagodic 1991; Marin Kovačić 1992; Kurt Messner 1993; Hannes Haubitz 1993-1996; Walter Schoppitsch 1996-1997; Walter Knaller 1997-1998; Jasmin Džeko 1998; August Starek 1998-1999; Walter Schachner 2000-2001; Heinz Hochhauser 2002; Rüdiger Abramczik 2002; Hannes Haubitz 2002-2003; Didi Constantini 2003; Peter Pacult 2003-2004; Manfred Mertel 2005; Richard Huber 2006-2007; Nenad Bjelica 2007-2008'},
 ('DE','Stahl Brandenburg'):{'k':1950,'s':'Brandenburg an der Havel','st':[['Stadion am Quenz',1974,0,15500]],'h':'Karl Schäffner 1974; Siegfried Ziem 1975-1977; Karl Schäffner 1978-1982; Heinz Werner 1983-1984; Peter Kohl 1985-1988; Gerd Struppert 1989; Eckhard Düwiger 1989-1991; Günter Reinke 1991; Helmut Kosmehl 1991; Rolf Schafstall 1992; Werner Voigt 1992-1994; Christoph Ringk 1994; Peter Kohl 1995; Winfried Kräuter 1995; Lothar Hamann 1996; Uwe Öchsle 1996-1997'},
 ('DE','Hallescher FC'):{'h0':'Bernd Donau 1990-1991'},
 ('DE','Blau-Weiß 90 Berlin'):{'h0':'Dieter Fietz 1991'},      # 1991'in ilk yarisi (Klimaschefski?) kaynakta tarihsiz
 ('AT','Union Wels'):{'k':1946,'s':'Wels'},
 ('PL','RKS Radomsko'):{'k':1979,'s':'Radomsko','st':[['Stadion Miejski',2026,0,5000]]},
 ('DK','B 1893'):{'st':[['Østerbro Stadyumu',1983,2007],['Valby Idrætspark',2008,2008],['Østerbro Stadyumu',2009,2023],['Sundby Idrætspark',2024,2025],['Østerbro Stadyumu',2026,0,7000]],'h0':'Erling Bøje 1992-1993; Allan Hebo 1994; Johnny Petersen 1995-1996; Peter Grahn 1998; Christian Andersen 1999'},
 ('NO','Moss'):{'h':'Hans Jacob Henæs 1974-1975; Per Mosgaard 1976; Jan Kalnes 1977; Per Henæs 1978-1980; Anders Fægri 1981-1982; Per Mosgaard 1983; Janne Olsson 1984; Per Henæs 1984-1985*; Nils Arne Eggen 1986-1987; Stefan Lundin 1988; Bjørn Drillestad 1989; Roar Breivik 1989-1990; Anders Fægri 1990; Einar Jan Aas 1990*; Mick Speight 1991-1994; Per-Mathias Høgmo 1995-1996; Knut Torbjørn Eggen 1997-2001; Erik Brakstad 2002'},
 ('PL','KSZO Ostrowiec Świętokrzyski'):{'h':'Krzysztof Tochel 2000-2001; Janusz Batugowski 2001-2002; Włodzimierz Małowiejski 2002'},
 ('PL','Stomil Olsztyn'):{'h':'Ryszard Polak 1995; Jerzy Masztaler 1996; Bogusław Oblewski 1996-1997; Mieczysław Broniszewski 1997-1998; Romuald Szukiełowicz 1998; Bogusław Kaczmarek 1999; Stanisław Dawidczyński 2000; Józef Łobocki 2000; Dariusz Janowski 2000; Zbigniew Kieżun 2000; Marek Chojnacki 2001; Jerzy Fiutowski 2001'},
 ('TR','Erzurumspor F.K.'):{'st':[['Kâzım Karabekir Stadyumu',2005,2009],['Kâzım Karabekir Stadyumu',2010,0,21374]]}}
AYNI={('AT','SV Austria Salzburg'):('Salzburg',2004)}      # 2005'e kadar ayni kulup: o yila kadarki hocalar digerinin kaydindan
def elle(o,e,O=None,son=0):
    """kayda elle okunanlari (OKUNAN) ve ayni kulubun oteki kaydindaki hocalari (AYNI) ekler"""
    h=o.get('h',[])
    if O: h=[k[:2]+[min(k[2],son)]+k[3:] for k in O.get('h',[]) if k[1]<=son]+[k for k in h if k[1]>son]
    for a in ('h','h0'):
        if a in e:
            Y=[(m[1],int(m[2]),int(m[3] or m[2]),*([1] if m[4] else [])) for m in re.finditer(r'(\D+?) (\d{4})(?:-(\d{4}))?(\*?)(?:; |$)',e[a])]; b,s=min(k[1] for k in Y),max(k[2] for k in Y); dolu={y for k in h for y in range(k[1],k[2]+1)}
            if a=='h': h=[[k[0],x,z]+k[3:] for k in h for x,z in ((k[1],min(k[2],b-1)),(max(k[1],s+1),k[2])) if x<=z]
            else: Y=[k for k in Y if not dolu&set(range(k[1],k[2]+1))]
            h=sorted(h+[list(k) for k in Y],key=lambda k: k[1])
    r={**o,**{a:v for a,v in e.items() if a in 'ks'}}; st=sorted([k for k in o.get('st',[]) if not any(k[1]<=(x[2] or 9999) and x[1]<=(k[2] or 9999) for x in e.get('st',[]))]+e.get('st',[]),key=lambda k: k[1])
    r={**r,**({'st':st} if st else {}),**({'h':h} if h else {})}; return {a:r[a] for a in ('k','s','st','h','b') if a in r}
OMUR={('AT','WSG Tirol'):(1989,9999),('RO','Politehnica Iași'):(1974,2010)}   # hoca listesinin gecerli oldugu yillar: WSG 1971-1986 arasi Wacker Innsbruck ile tek takimdi, eski Politehnica 2010'da kapandi (adini yenisi aldi)
def kod_birlestir(G,kod):
    """oyunda tek kulup olup kaynakta birden cok kodu olanlar (Dinamo Moskova ile spor dernegi, Vålerenga Fotball ile Vålerengens IF): kanitlar cok sezonu olan kodda toplanir"""
    D=collections.defaultdict(list)
    for q,z in G['BIZ'].items():
        if kod[q]==q:
            for d,ad in z:
                if d!='ULKE': D[d,ad].append(q)
    for (d,ad),L in D.items():
        L=[q for q in L if kod[q]==q]; L.sort(key=lambda q:(-len(G['F'][d][ad]['q'].get(q,())),q))
        for q in L[1:]:
            for k in('KN','STT','KU'):
                if q in G[k]: G[k][L[0]]=list(G[k].get(L[0],()))+list(G[k].pop(q))
            for b in G['SB'].values():
                if q in b['kir']: b['kir'].setdefault(L[0],[]).extend(b['kir'].pop(q))
            for x in kod:
                if kod[x]==q: kod[x]=L[0]
def kanit(V,Y):
    """butun kaynaklar -> <yanit>/kanit.pickle"""
    import pickle
    G=sezon_kanit(V,kanitlar(V,Y)); kod={q:G['kod'](q) for q in list(G['BIZ'])}; stat_kanit(Y,G,kulup_sayfasi()); kupa_kanit(Y,G); kod_birlestir(G,kod); varliklar(Y,sorted({o['q'] for o in G['SB'].values() if o['q']}))
    pickle.dump({**{k:G[k] for k in('AD','F','U','STT','T','SB','SY')},**{k:dict(G[k]) for k in('KN','LK','BIZ','QS','KU','MKU')},'kod':kod},open(Y/'kanit.pickle','wb'),4); print(sum(map(len,G['KN'].values())),'kanit',len(G['SB']),'stat')
def milli(G,q,ADI):
    """milli takim hocalari: takvim yili, goreve gelis sirasinda"""
    D=donemler(G['KN'].get(q,[]),'ULKE',ADI); yil=lambda o:_dt.date.fromordinal(min(int(o),SONSUZ)).year; Y_=collections.defaultdict(list); K=[]
    for c in D:
        if c['A'][0]<1: continue
        a,b=yil(c['A'][1]),min(2026,yil(c['B'][0]+(-15 if c['B'][1]-c['B'][0]<=31 else 0))); a,b=(a,b) if a<=b else (b,b) if yil(c['A'][0])<=b else (a,a)
        for y in range(max(a,1974),b+1): Y_[y].append(c)
    S={}
    for y,v in Y_.items():
        w=[c for c in v if not c['g'] and not c['z']] or [c for c in v if not c['g']] or v[:1]
        for c in w: S.setdefault(id(c),(c,[]))[1].append(y)
    for c,ys in S.values():
        ys.sort(); a=None
        for y in ys:
            if a and y==a[2]+1: a[2]=y
            else: a=[ADI(c['p']),y,y]+([1] if c['g'] else []); K.append((sum(c['A'])/2 if a[1]==ys[0] else O(y,1,1),a))
    K.sort(key=lambda t:(t[1][1],t[0])); R=[]
    for _,k in K:
        if R and R[-1][0]==k[0] and k[1]<=R[-1][2]+1 and len(R[-1])==len(k): R[-1][2]=max(R[-1][2],k[2])
        else: R.append(k)
    return tekrar(R)
def ulke_yil(U):
    """{oyundaki ulke adi: oyunda ilk gorundugu turnuva yili}. Yalnizca Asya / Okyanusya / Kuzey Amerika elemelerinde gecenler yazilmaz (dosya boyu)"""
    s=(KOK/'oyun/eleme.js').read_text('utf-8'); E=json.loads(s[s.index('=',s.index('window.ELEME'))+1:].rstrip(';\n ')); R={}; al=set()
    for d in js_oku('oyun/kadro/dizin.js'):
        for u in d[2]: R[u]=min(R.get(u,9999),int(d[0][:4])); al.add(U.get(u))
    for k,t in E.items():
        for u in [u for g in t.get('g',[]) for u in g[0]]+list(t.get('d',[])):
            if u in R or 'avrupa' in k or U.get(u) in al: R[u]=min(R.get(u,9999),int(k[:4]))
    return R
def omur(h,k,e,ys,bas=0,bit=9999):
    """kulup kurulmadan once ve kapandiktan sonraki hocalar baska kulubundur (adini ya da yerini alan)"""
    D=[int(m[1]) for s in e.get('c',{}).get('P576',[]) if (m:=re.match(r'\+(\d{4})',str(s['mainsnak'].get('datavalue',{}).get('value',{}).get('time',''))))]; D=min(D) if D else 9999; D=9999 if D<=max(ys or [9999]) else D
    k=max(k or 0,bas); D=min(D,bit); return [[a,max(x,bas),min(y,D-1),*z] for a,x,y,*z in h if y>=k and x<D]
def hazirla(V,Y):
    """-> {dosya: {ad: kayit}}"""
    import pickle
    G=pickle.load(open(Y/'kanit.pickle','rb')); depo(Y,'wd'); W=DEPO['wd'][2]; PQ=kulup_sayfasi(); ADI=adlar(V,G); SH=sehirler(G,W,PQ); C=collections.defaultdict(dict); UY=ulke_yil(G['U'])
    UK={ad for ad in G['F']['UA']}; ulke=lambda q: {v['id'] for v,_ in deger(W.get(q,{}),'P17')}
    for q,z in G['BIZ'].items():
        if G['kod'][q]!=q: continue
        for d,ad in sorted(z):
            if d=='ULKE':
                h=[k for k in milli(G,q,ADI) if k[2]>=UY.get(ad,9999)-3]
                b=G['MKU'].get(G['U'][ad]) if h else None
                if h: C[d][ad]=dict(h=h,**({'b':{t:b[t] for t in MKUPA if b.get(t)}} if b else {}))
                continue
            if (d,ad) in AYRI: C[d][ad]={'s':SH[d,ad]} if (d,ad) in SH else {}; continue
            o={}; ys=[y for _,y in G['F'][d][ad]['y']]; l='UA' if d=='RU' and ad in UK else AVT.get(ad,'AV') if d=='AV' else d; son=1991 if d=='RU' and ad not in UK and ulke(q) and not ulke(q)&{'Q159','Q15180'} else 2026
            if k:=kurulus(W.get(q,{}),PQ[q]['x'] if q in PQ else '',min(ys or [2026]),ad): o['k']=k
            if (d,ad) in SH: o['s']=SH[d,ad]
            st=[k for k in statlar(G,W,PQ,q,l) if k[2]>=max(1974,o.get('k',0))]; koku=lambda n: re.sub(r'stad(?:ium|ion|yumu?|io)|est[áa]di[o]?|stade|arena|\W','',sade(n)); onp=None
            for (n,p,c),a,b in st:
                n=stat_ad(G,W,n,p); a=max(a,o.get('k',0)); T=o.setdefault('st',[])
                if T and p==onp and T[-1][0]!=n and koku(n) and koku(T[-1][0])==koku(n) and (T[-1][3:] or [None])[0]==c: T[-1][0]=n       # ayni adin iki yazimi
                if T and T[-1][0]==n and (T[-1][3:] or [None])[0]==c and T[-1][2]==a-1: T[-1][2]=b
                else: T.append([n,a,b]+([c] if c else []))
                onp=p
            for k in o.get('st',[]): k[2]=0 if k[2]>=2026 else k[2]
            if h:=omur(hocalar(G,l,ad,q,ADI,son),o.get('k'),W.get(q,{}),ys,*OMUR.get((d,ad),())): o['h']=h
            if b:=kupalar(G,PQ,d,ad,q,o.get('k')): o['b']=b
            C[d][ad]=o
    for d,ad in {**OKUNAN,**AYNI}: b,s=AYNI.get((d,ad),(None,0)); C[d][ad]=elle(C[d].get(ad,{}),OKUNAN.get((d,ad),{}),C[d][b] if b else None,s)
    for d in C:
        for ad in C[d]: C[d][ad]=eksik_tamamla(d,ad,C[d][ad])
    return G,C
# Otomatik toplamanin bos biraktigi hoca ve statlar: kulubun kendi dilindeki Vikipedi sayfasi, stat sayfasi, sezon tablosu ve Wikidata (P115, P1083) okunarak yazildi.
# Bicim: "ad ilk-son kapasite; ...", son bossa suruyor. Yalnizca bugunku stadi bilinen kulupte ilk yil 2026'dir; kapanmis kulupte sayfadaki stat oyundaki yillarina yazilir. Yalnizca bos alana islenir, dolu kayit degismez
EKSIK_ST={'AT':{'Linz':'Linzer Stadion 1979-1996','Wiener Sport-Club':'Sportclub-Platz 1979-','Eisenstadt':'Lindenstadion 1980-2006 14700; Leichtathletik-Arena Eisenstadt 2020- 1500','Wacker Innsbruck':'Tivoli 1981-1992','Neusiedl am See 1919':'Sportzentrum Neusiedl 2026-','Favoritner':'FavAC-Platz 2026- 5000',
  'St. Veit':'Jacques Lemans Arena 2005-2005 2420','DSV Leoben':'Stadion Donawitz 2000- 6000','SV Spittal':'Goldeck-Stadion 2026- 6500','Salzburger AK 1914':'SAK Sportanlage Nonntal 1985-2007; Sportzentrum Mitte 2026-','Swarovski Tirol':'Tivoli 1986-1991','Kremser':'Sepp-Doll-Stadion 1988-','Schwarz-Weiß Bregenz':'Casino-Stadion 1994-2004 12000; ImmoAgentur Stadion 2026- 5000',
  'Rheindorf Altach':'Stadion Schnabelholz 2006-2006; Cashpoint Arena 2007- 8500','TSV Hartberg':'Profertil Arena Hartberg 2018-2024 4635; Profertil Arena Hartberg 2025- 5024'},
 'BE':{'Beveren':'Freethiel Stadion 1981-2009','K. Waterschei Thor Genk':'André Dumontstadion 1981-1985','Tongeren':'De Motten 1981-2004','K. Beringen':'Mijnstadion 1981-1983','K. Sint-Niklase':'Puyenbekestadion 1984-1984','K. Berchem Sport':'Ludo Coeckstadion 1986-2017','Eendracht Aalst':'Pierre Cornelisstadion 1991-2024',
  'Lommel':'Stedelijk Sportstadion 1992-2002 12500','K. Boom':'Gemeentelijk Parkstadion 1992-1992 10000','Zuid-West-Vlaanderen':'Forestiersstadion 1995-2000 10000','K. Beringen-Heusden-Zolder':'Fenix Stadion 2003-2003; Mijnstadion 2004-2005 9416'},
 'CH':{'CS Chênois':'Stade des Trois-Chêne 1980-','Vevey-Sports 05':'Stade de Copet 1981-','Wettingen':'Stadion Altenburg 1982- 10000','Zug 94':'Herti Allmend Stadion 1984- 4900','Baden':'Scharten 1985-1987; Esp Stadyumu 1988- 7000','Kriens':'Stadion Kleinfeld 1993-2016 5100; Stadion Kleinfeld 2018- 5360','SR Delémont':'Stade de la Blancherie 1999- 5263'},
 'CZ':{'Hvězda Cheb':'Stadion Lokomotiva 1979-1995','Benešov':'Stadion U Konopiště 1994- 8300','Slovácká Slavia Uherské Hradiště':'Městský fotbalový stadion 1995-1995','AFK Atlantic Lázně Bohdaneč':'Na Bašte 1997-1997'},
 'DE':{'Freiburger':'Möslestadion 1981-1999 18000; Freiburger Stadion im Dietenbach 2008-','Remscheid':'Röntgen-Stadion 2026- 12463','VfR Bürstadt':'Waldstadion 1984-1989; Robert-Kölsch-Stadion 1990- 12000','Viktoria Aschaffenburg':'Stadion am Schönbusch 1985-','FSV Salmrohr':'Salmtalstadion 1986- 10000','SV Wacker Burghausen':'Wacker-Arena 2002- 10000',
  'TuS Koblenz':'Stadion Oberwerth 2006-2008 13500; Stadion Oberwerth 2009-2010 15000; Stadion Oberwerth 2026- 9500','Kickers Emden':'Embdena-Stadion 2008-2008 7200; Ostfriesland-Stadion 2026- 7200'},
 'DK':{'Ikast FS':'Ikast Stadion 1990-1998','Boldklubben':'Gillested Park 2026- 6000'},
 'FR':{'Avignon Foot 84':"Parc des Sports d'Avignon 1975-2009; Stade Léon Dulcy 2010- 500",'Racing Club de France Football':'Stade Léo-Lagrange 2026- 3500'},
 'GR':{'Athinaikos':'Vyronas Millî Stadyumu 1990- 4340','Korinthos':'Korinthos Stadyumu 1991-','Naoussa':'Naoussa Belediye Stadyumu 1993-','Ethnikos Asteras Kaisarianis':'Michalis Kritikopoulos Stadyumu 1998-2001 4851; Michalis Kritikopoulos Stadyumu 2026- 3205','Panelefsiniakos':'Elefsina Belediye Stadyumu 1998-','Akratitos Ano Liosia':'Yiannis Pathiakakis Stadyumu 2001- 4944'},
 'HR':{'NK Marsonia':'Gradski stadion uz Savu 1995- 10000','HNK Suhopolje':'Stadion Park 1996-1998 5000','NK Samobor':'Gradski stadion 1997- 5000',"HNK Vukovar '91":'Gradski stadion u Borovu Naselju 1999-2011 6000','NK Pomorac Kostrena':'Stadion Žuknica 2001-2013 3000'},
 'NL':{'Eindhoven':'Jan Louwers Stadion 1975-','Volendam':'Kras Stadion 1977-2021; Kras Stadion 2022-2025 7384; Kras Stadion 2026- 6984','Den Bosch':'De Vliert 1983-','Schiedamse Voetbal Vereniging':'Stadion Harga 1990-1990'},
 'NO':{'Moss':'Melløs Stadion 1980-','Haugar':'Sakkestadbanen 1981-1981','Mjølner':'Narvik Stadion 1989- 2000'},
 'PL':{'ROW 1964 Rybnik':'MOSiR Stadyumu 1975- 10304','Szombierki Bytom':'Stadion Szombierek 1975-','Gwardia Warsaw':'Stadion Gwardii 1978-1982 9000','Górnik Wałbrzych':'Stadion 1000-lecia 2026-','Olimpia Poznań':'Stadion Olimpii 1986-1994 20000','Igloopol Dębica':'Stadion Igloopolu 1990-1991','Siarka Tarnobrzeg':'Tarnobrzeg Belediye Stadyumu 2026- 3770',
  'Sokół Pniewy':'Pniewy Belediye Stadyumu 2026- 960','Olimpia-Lechia Gdańsk':'Stadion MOSiR 1995-1995 12244','Odra Wodzisław':'Stadion MOSiR 1996-2008 6620; Stadion MOSiR 2009-2011 7400','Ruch Radzionków':'Stadion Ruchu 1998-2017; SMS Radzionków 2026- 532','Szczakowianka Jaworzno':'Stadion Miejski 2026- 7000','KS Polkowice':'Stadion Miejski 2003-','Świt Nowy Dwór Mazowiecki':'Stadion Miejski 2026- 3200'},
 'PT':{'O Elvas':'Estádio Patalino 1986- 6200','Espinho':'Estádio Comendador Manuel Violas 1987-2017; Parque de Jogos Joaquim Domingos Maia 2026- 500','Tirsense':'Estádio Abel Alves de Figueiredo 1989- 8000','Leça':'Estádio do Leça FC 1995- 4529','Felgueiras':'Estádio Dr. Machado de Matos 1995-2004 7540','Campomaiorense':'Estádio Capitão César Correia 1995- 7500','Alverca':'Complexo Desportivo FC Alverca 1998- 6932','Vizela':'Estádio do FC Vizela 1989- 6000'},
 'RO':{'Sportul Studențesc București':'Regie Stadyumu 1993-2011 10020; Complexul Sportiv Tei 2026-','FCM Bacău':'Stadionul Municipal 1995-2000 17500; Stadionul Dumitru Sechelariu 2001-2004 17500; Stadionul Municipal 2005-2005 17500','CS Otopeni':'Astra Stadyumu 2008-2008; Stadionul Otopeni 2009-2012 1300'},
 'RS':{'Bečej':'Stadion kraj Tise 1995- 3000','Mladost Lučani':'Stadion Mladost 1996-2017 8000; Stadion Mladost 2018-2024 5944; SRC Mr Radoš Milovanović 2025- 6000','Železnik':'Železnik Stadyumu 1997-2004 8000','Hajduk Beograd':'Stadion Hajduk Lion 1999-2004 4500','Zvezdara':'Stadion FK Zvezdara 2001-2001 2000','Mladost Apatin':'SC Rade Svilar 2001-2006 6000','Radnički Obrenovac':'Stadion kraj Kolubare 2002-2003 5000',
  'Radnički Beograd':'Stadion FK Radnički 2004-2004 5000','Bežanija':'Stadion FK Bežanija 2006-2007 9350; Stadion FK Bežanija 2026- 2500','Mačva Šabac':'Gradski stadion 2017-2017 8000; Mačva Stadyumu 2018- 5494','Železničar Pančevo':'SC Mladost Stadyumu 2023- 2967','Tekstilac Odžaci':'Gradski stadion 2024- 3000','Jedinstvo Ub':'Dragan Džajić Stadyumu 2024- 4000'},
 'RU':{'SKA Rostov-on-Don':'SKA SKVO Stadyumu 1975-','Tekstilshchik Kamyshin':'Tekstilşik Stadyumu 2026- 10000','KAMAZ Naberezhnye Chelny':'KAMAZ Stadyumu 1993-2014; KAMAZ Stadyumu 2016- 6248','Okean Nakhodka':'Vodnik Stadyumu 1992-2014 10000','Asmaral Moskova':'Krasnaya Presnya Stadyumu 1992-1993','Lada-Tolyatti':'Torpedo Stadyumu 2026- 18000','Chernomorets Novorossiysk':'Merkez Stadyumu 2026- 12500',
  'Elista':'Spartak Stadyumu 1996-1997; Uralan Stadyumu 1998-2003 10300','Leon Saturn':'Saturn Stadyumu 1999-','Sokol Saratov':'Lokomotiv Stadyumu 2001-','PFC Spartak Nalchik':'Spartak Stadyumu 2006- 14194','Sibir Novosibirsk':'Spartak Stadyumu 2010-2018 12500'},
 'SA':{'Al-Ansar':'Prens Muhammed bin Abdülaziz Stadyumu 2004-2011 24000','Ohod Club':'Prens Muhammed bin Abdülaziz Stadyumu 2004- 24000'},
 'SE':{'IFK Sundsvall':'Baldershovs IP 2026- 5000','Enköpings':'Enavallen 2003- 4000'},
 'TR':{'Zonguldak Kömürspor':'Karaelmas Kemal Köksal Stadyumu 2026- 13795','Malatyaspor':'Malatya İnönü Stadyumu 1984-2005 13000','Kahramanmaraşspor':'12 Şubat Stadyumu 1988-1988 15000','Bakırköyspor':'Şenlikköy Stadyumu 1990-1992 8000','Aydınspor 1923':'Adnan Menderes Stadyumu 1990-1992','Vanspor':'Van Atatürk Stadyumu 1994-2013 10500','Dardanel Spor':'18 Mart Stadyumu 2026- 12692','Çamlıdere Şekerspor':'Polatlı İlçe Stadyumu 2016-2016 1500','Yimpaş Yozgatspor':'Bozok Stadyumu 2000-2014 8640','Bodrum':'Bodrum İlçe Stadyumu 2024- 3925'},
 'UA':{'Temp Shepetivka':'Temp Stadyumu 1993-1994 8000','Polissya Zhytomyr':'Merkez Stadyumu 2021- 5928'}}
EKSIK_H={'SE':{'IFK Sundsvall':'Benny Lennartsson 1979-1980; Anders Grönhagen 1991'},'NO':{'Fyllingen Fotball':'Kjell Tennfjord 1990; Roy Wassberg 2006-2007','Eik Tønsberg':'Nils Johan Semb 1988-1991; Ronny Johnsen 2020-2021','Haugar':'Barry Salvage 1982-1983; Arild Andersen 2008-2009'},'PL':{'Olimpia-Lechia Gdańsk':'Hubert Kostka 1995; Stanisław Stachura 1995'},
 'CZ':{'Slovácká Slavia Uherské Hradiště':'Antonín Juran 1993-1995; Jiří Nevrlý 1995','AFK Atlantic Lázně Bohdaneč':'Luděk Zajíc 1997; Karel Krejčík 1997; Petr Pálka 1997'},'AT':{'SV Spittal':'Walter Ludescher 1989; Adolf Blutsch 1999'}}
def eksik_tamamla(d,ad,o):
    """bos hoca ve stat alanina EKSIK_H ve EKSIK_ST satirini yazar; dolu alana dokunmaz"""
    r=dict(o)
    if not r.get('st') and (s:=EKSIK_ST.get(d,{}).get(ad)): r['st']=[[m[1],int(m[2]),int(m[3] or 0),*([int(m[4])] if m[4] else [])] for q in s.split('; ') if (m:=re.fullmatch(r'(.+?) (\d{4})-(\d{4})?(?: (\d+))?',q))]
    if not r.get('h') and (s:=EKSIK_H.get(d,{}).get(ad)): r['h']=[[m[1],int(m[2]),int(m[3] or m[2])] for q in s.split('; ') if (m:=re.fullmatch(r'(\D+?) (\d{4})(?:-(\d{4}))?',q))]
    return {a:r[a] for a in ('k','s','st','h','b') if a in r}
def yama(V,Y):
    """yazilmis oyun/kulup/<LIG>.js dosyalarinda yalnizca bos hoca ve stat alanlarini doldurur; ag ve kanit gerekmez, oteki satirlar bayt bayt ayni kalir"""
    n=[0,0]
    for d in sorted({*EKSIK_ST,*EKSIK_H}):
        f=KOK/f'oyun/kulup/{d}.js'; t=f.read_text('utf-8'); L=t.split('\n')
        for ad,o in kulup_oku(d).items():
            r=eksik_tamamla(d,ad,o)
            if r==o: continue
            b=json.dumps(ad,ensure_ascii=False)+':{'; i=[i for i,x in enumerate(L) if x.startswith(b)]; assert len(i)==1,(d,ad); L[i[0]]=satir(ad,r)+','; n[0]+='h' in r and 'h' not in o; n[1]+='st' in r and 'st' not in o
        f.write_text('\n'.join(L),'utf-8',newline='\n')
    print('hoca',n[0],'stat',n[1])
STAD_AD={'Brentford Topluluk Stadyumu':'Gtech Community Stadyumu','Seramik Stadyumu':'Estadio de la Cerámica','MSV Arena Stadyumu':'MSV-Arena'}
def stat_ad(G,W,n,p):
    """statin yazilacak adi: Turkce etiketi, yoksa sayfa adi. n o yillardaki adi (yonlendirme), p sayfanin bugunku adi"""
    e=W.get(G['SB'][p]['q'] or '',{}).get('l',{}); a=e.get('tr') if n==p and e.get('tr') else re.sub(r'\s*\([^)]*\)$','',n); a=re.sub(r'\bStadı$','Stadyumu',a); a=re.sub(r'^New (?=.*(?:Stadium|Stad[ıy]))','Yeni ',re.sub(r'(?<=\w), \w[\w ]+$','',a)); a=re.sub(r'^Olympic Stadium$','Olimpiyat Stadyumu',a); a=re.sub(r'\bNational Stadium$','Ulusal Stadyumu',a); return STAD_AD.get(a:=re.sub(r'\s*\([^)]*\)$','',re.sub(r'\b(?:Municipal )?Stadium$','Stadyumu',a)).strip(),a)
# Stadin o yillardaki adi: {(dosya, kulup): [(bugunku ad, son yil, donem adi)]}. Donem adi bos ise o yillarda stat hic yazilmaz: yanlis ad yerine sessizlik
DONEM_AD={('IT', 'Torino'): [('Torino Olimpiyat Stadyumu', 1989, 'Stadio Comunale')],
 ('IT', 'Juventus'): [('Torino Olimpiyat Stadyumu', 1989, 'Stadio Comunale')],
 ('DE', 'Borussia Dortmund'): [('Signal Iduna Park', 2005, 'Westfalenstadion')],
 ('DE', 'Hannover 96'): [('HDI-Arena', 2021, 'HDI-Arena', 'Heinz von Heiden Arena'), ('HDI-Arena', 2012, 'AWD-Arena'), ('AWD-Arena', 2001, 'Niedersachsenstadion')],
 ('DE', 'VfL Osnabrück'): [('Osnatel-Arena', 2003, 'Stadion an der Bremer Brücke')],
 ('DE', 'Energie Cottbus'): [('LEAG Energie Stadion', 2023, 'Stadion der Freundschaft')],
 ('DE', 'Würzburger Kickers'): [('Akon Arena', 2022, 'Flyeralarm Arena'), ('Flyeralarm Arena', 2012, 'Stadion am Dallenberg')],
 ('BE', 'Cercle Brugge'): [('Jan Breydel Stadyumu', 1997, 'Olympiastadion')],
 ('BR', 'Chapecoense'): [('Arena Condá', 2008, 'Estádio Índio Condá')],
 ('CZ', '1. FC Tatran Prešov'): [('Futbal Tatran Arena', 2024, 'Tatran Stadyumu')],
 ('AT', 'Wolfsberger'): [('Lavanttal-Arena', 2011, '')],
 ('NO', 'Mjøndalen Fotball'): [('Consto Arena', 2018, 'Isachsen Stadion'), ('Isachsen Stadion', 2014, 'Mjøndalen Stadion'), ('Mjøndalen Stadion', 2011, 'Nedre Eiker Stadion')],
 ('NO', 'Tromsø IL'): [('Romssa Arena', 2022, 'Alfheim Stadion')],
 ('NO', 'Hønefoss'): [('Aka Arena', 2009, '')],
 ('NO', 'Ranheim Fotball'): [('EXTRA Arena', 2010, '')],
 ('RU', 'Dinamo Moskova'): [('VTB Arena', 1990, 'Dinamo Stadyumu')],
 ('RU', 'Dinamo Tiflis'): [('Boris Paiçadze Dinamo Arena', 1994, 'Dinamo Stadyumu')],
 ('RU', 'Metalurh Zaporizhzhia'): [('Slavutych-Arena', 2005, '')],
 ('UA', 'Metalurh Zaporizhzhia'): [('Slavutych-Arena', 2005, '')],
 ('SE', 'Örebro'): [('Behrn Arena', 2007, 'Eyravallen')]}
def donem_ad(d,ad,o):
    """st satirlarini ad degisiminde boler"""
    for bu,son,eski,*yeni in DONEM_AD.get((d,ad),[]):
        R=[]
        for k in o.get('st',[]):
            if k[0]!=bu or k[1]>son: R.append(k); continue
            if eski: R.append([eski,k[1],min(k[2] or 9999,son),*k[3:]])
            if not k[2] or k[2]>son: R.append([*(yeni or [bu]),son+1,k[2],*k[3:]])
        if R: o={**o,'st':R}
        else: o={a:v for a,v in o.items() if a!='st'}
    return o
def satir(ad,o):
    J=lambda v: json.dumps(v,ensure_ascii=False,separators=(',',':'))
    return J(ad)+':{'+','.join(f'{k}:'+('{'+','.join(f'{a}:{J(b)}' for a,b in v.items())+'}' if isinstance(v,dict) else J(v)) for k,v in o.items())+'}'
def kur(V,Y):
    """-> oyun/kulup/<LIG>.js"""
    G,C=hazirla(V,Y); D=KOK/'oyun/kulup'; D.mkdir(exist_ok=True); SIRA={d:list(v) for d,v in G['F'].items()}; SIRA['ULKE']=sorted(G['U'])
    for d,L in SIRA.items():
        t=f"KULUP('{d}',{{\n"+''.join(satir(a,donem_ad(d,a,C[d][a]))+',\n' for a in L if C[d].get(a))+'});\n'; (D/f'{d}.js').write_text(t,'utf-8',newline='\n'); print(d,len(C[d]),round(len(t.encode())/1024),'KB')
def kulup_oku(d):
    """oyun/kulup/<d>.js -> {ad: kayit}"""
    t=(KOK/f'oyun/kulup/{d}.js').read_text('utf-8'); t=t[t.index('{'):t.rindex('}')+1]; t=re.sub(r'"(?:[^"\\]|\\.)*"|([{,])(\w+):',lambda m: m[0] if m[1] is None else m[1]+'"'+m[2]+'":',t); return json.loads(re.sub(r',\s*\}$','}',t))
def say(V,Y):
    """yazilan dosyalardan lig lig tablo: hocasi olan ve iki hocali kulup-sezonlar, alanlari dolu kulupler, boyut"""
    L=js_oku('oyun/sezon/dizin.js'); print('lig sezon hocali% iki+% | kulup kurulus sehir stat kupa | KB'); T=[0]*8
    for l,ys in L.items():
        O=kulup_oku('DE' if l in('D2','D3') else l); s=h=i=0; A=set()
        for y,v in ys.items():
            for a in v['t']: n=len({x[0] for x in O.get(a,{}).get('h',[]) if x[1]<=int(y)<=x[2]}); s+=1; h+=n>0; i+=n>1; A.add(a)
        k=[len(A),*(sum(z in O.get(a,{}) for a in A) for z in('k','s','st','b'))]; T=[a+b for a,b in zip(T,[s,h,i,*k])]; print(l,s,round(100*h/s,1),round(100*i/s,1),'|',*k,'|','' if l in('D2','D3') else round((KOK/f'oyun/kulup/{l}.js').stat().st_size/1024))
    print('toplam',T[0],round(100*T[1]/T[0],1),round(100*T[2]/T[0],1),'|',*T[3:])
    for d in('AV','ULKE'): O=kulup_oku(d); print(d,len(O),'kayit',sum('h' in o for o in O.values()),'hocali',sum('b' in o for o in O.values()),'kupali',round((KOK/f'oyun/kulup/{d}.js').stat().st_size/1024),'KB')
ADIM=dict(dok=dok,kanit=kanit,kur=kur,say=say); EK_ADIM=dict(yama=yama)
if __name__=='__main__':
    V,Y=map(pathlib.Path,sys.argv[1:3]); Y.mkdir(exist_ok=True)
    for a in sys.argv[3:] or list(ADIM): t=time.time(); {**ADIM,**EK_ADIM}[a](V,Y); print(a,round(time.time()-t),'sn',flush=True)
