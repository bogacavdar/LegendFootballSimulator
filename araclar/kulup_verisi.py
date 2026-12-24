"""Kulup profili verisi: teknik direktorler, kupalar, kurulus yili, sehir, stat -> oyun/kulup/<LIG>.js
python -I -X utf8 araclar/kulup_verisi.py <veri klasoru> <yanit klasoru> [adim ...]
  dok  veri/dump/en (Vikipedi biyografileri, CC BY-SA 4.0) -> <yanit>/hoca_ham.jsonl.gz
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
    a=re.sub(r'\([^)]*\)','',a).lower().replace('ı','i').replace('ø','o').replace('ł','l').replace('đ','d').replace('æ','ae').replace('ß','ss'); a=''.join(c for c in unicodedata.normalize('NFD',a) if not unicodedata.combining(c)); return ' '.join(re.sub(r'[^a-z0-9 ]',' ',a.replace("'",'').replace('’','')).split())
DISI=re.compile(r"assist|ass'?t|\basst|youth|goalk|\bgk\b|keeper|technical|sport(?:s|ing)?\b|director|scout|fitness|wom[ae]n|femen|frauen|fémin|ladies|reserve|academ|\bu-?\s?\d\d|under[- ]\d\d|analy|presid|general manag|administ|coordin|physi|futsal|beach|amateur|junior|staff|consult|advis|condition|first[- ]team coach|team manager|\bb team|\b(?:ii|b)\)|develop|chairman|ceo|\bvp\b|owner|observ|trainee|supervis|liaison|kit |secretar|kids|school|coach educ|video|mental|set.?piece|loan|indoor|legends|veteran|city team|regional|\bheads? of|spokes|represent|delegat|selector|^\s*coach\s*$",re.I)
KOTU=re.compile(r"\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|apr|jun|jul|aug|sept?|oct|nov|dec) ?\d*\)|^(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\b|\bpresent\b|\bxx|^\W*(?:to|until|since|from|and|as|with|was|the|in|for|by|after|then|also|again|season|current|former|interim|caretaker|acting|manager|coach|head coach|name|period|years?|position|player|assistant|staff|nationality|date|club|team|honours|trophies|notes?|ref|see|list)\b|\bvacant\b|unknown|\btba\b|\btbd\b|^none\b|^n/a|n/a$|commission|committee|^no manager|\d|^totals?\b|\b(?:january|february|april|june|july|august|september|october|november|december)\b|https?:|\bnot? (?:exist|info|club|team)|did not|\bgames\b|leadership|kicker|-\w+-\w+-|merged with|\bcoached\b|\bleague\b|\bcup\b",re.I)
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
    """Football manager history sablonu -> [([(sayfa, yazi), ...], ilk, son, gecici)] sirali"""
    m=re.search(r'\|\s*list1?\s*=',x)
    if not m: return []
    g=re.sub(r'<!--.*?-->','',x[m.end():],flags=re.S); g=re.split(r'\n\s*\}\}|\n\s*\|\s*\w+\s*=|<noinclude>',g)[0]; R=[]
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
        h=bag(p); t=duz(p); g=bool(re.search(r'caretaker|interim|\ba\.i|acting|\(c\)|\(i\)',t,re.I)); t=re.sub(r'\(.*?\)|\[.*?\]|\*|†|‡|\d','',t).strip(" ,-–'")
        if t and len(t)>3 and not re.search(r'vacant|unknown|\btba\b|\btbd\b|^none|n/a|pre-?season|\bseason\b|end of|mutual|sacked|resign|contract|\bboard\b|committee',t,re.I): R.append((h,t,g))
    return R
# ---------------------------------------------------------------- 5. kulup basina kanit: kim, ne zaman, hangi kaynaktan
def evren(V,Y):
    """temel() + kulup kodu -> oyundaki kulupler. BAG_(baslik) baglantiyi, kod(q) Wikidata kodunu asil kulup koduna cevirir"""
    from ayni_kulup import CIFT,LISTE,oz,B2
    F,U,S,BAS=temel(V,Y); BIZ=collections.defaultdict(set)
    for d,v in F.items():
        for ad,o in v.items():
            for q in list(o['q'])+[S[s]['q'] for s in o['sayfa'] if s in S and S[s]['q']]: BIZ[q].add((d,ad))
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
    bagla.BAS=BAS; return F,U,S,BIZ,kod,bagla
def sablon_sec(H,BIZ,kod,bagla):
    """hangi 'X managers' sablonu hangi kulubun: o sablonu kullanan hocalarin en cok calistigi kulup"""
    TS=collections.defaultdict(collections.Counter); TN=collections.Counter(); R={}
    for o in H:
        qs={bagla(l) or bagla.BAS.get(l) or l for y,l,t in o['ku'] if l}
        for n in o['nb']: TN[n]+=1; TS[n].update(qs)
    for n,c in TS.items():
        if c and not re.search(r'winning|national under|[Ww]omen|[Rr]eserve|U-?\d\d|under-\d\d|Premier League managers$|RLFC|Trinity coaches|County football',n):
            q,k=c.most_common(1)[0]
            if q in BIZ and k>=.45*TN[n]: R[n]=(q,k,TN[n])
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
        return ''
    for _ in range(5):
        y=re.sub(r'\{\{\s*([^{}|]*?)\s*(?:\|([^{}]*))?\}\}',g,x)
        if y==x: break
        x=y
    return x.replace('\x03','|')
def tarih2(s):
    s=re.sub(r'\b(\d{1,2})[./](\d{1,2})[./](1[89]\d\d|20\d\d)\b',lambda m:f"{m[1]} {AYAD[int(m[2])-1]} {m[3]}" if 1<=int(m[2])<=12 else f"{m[2]} {AYAD[(int(m[1])-1)%12]} {m[3]}",s); s=re.sub(r'\b(0?[1-9]|1[0-2])[./](1[89]\d\d|20\d\d)\b',lambda m:f"{AYAD[int(m[1])-1]} {m[2]}",s); return tarih(s)
_G=r"(?:(?:\d{1,2}(?:st|nd|rd|th)?\.?\s+)?[A-Z][a-z]{2,8}\.?,?\s+(?:\d{1,2}(?:st|nd|rd|th)?,?\s+)?'?(?:1[89]\d\d|20\d\d|\d\d(?!\d))|\d{1,2}[./]\d{1,2}[./](?:1[89]\d\d|20\d\d)|\d{1,2}[./](?:1[89]\d\d|20\d\d)|(?:1[89]\d\d|20\d\d)-\d\d-\d\d|(?:early |late |summer |autumn |winter |spring |mid-?)?(?:1[89]\d\d|20\d\d))"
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
        elif re.fullmatch(r'\d\d',z): b=(a[0]//100*100+int(z)+(100 if int(z)<a[0]%100 else 0),0,0) if a else None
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
        if re.search(r'staff|assistant|chair|president|honour|troph|kit|sponsor|winning managers|nationalit|most ',b,re.I) or not ad or not (ka and kb or kp): continue
        if any(re.match(r'position|club|team$|player(?!s? caps)|assistant',h) for h in H[1:] or H): continue
        gb=bool(re.search(r'caretaker|interim',b,re.I)); on={}
        for s in S_:
            cift=[(ad[0],kp[n]) for n in range(1)] if not(ka and kb) else None
            if len(ad)>1 and len(kp)==len(ad): cift=list(zip(ad,kp))
            for j,k in cift or [(ad[0],None)]:
                if j>=len(s): continue
                P=liste_kisiler(re.split(r'<br\s*/?>|\n|(?<=\]\])\s*(?:,|&|/|\+| and | und )\s*(?=\[\[)|(?<=\w) (?:&|und|and) (?=[A-ZÀ-Ž])',s[j]),gz)
                if not P: continue
                gi=gb or ITAL(s[j])
                if k is None:
                    a,z=(s[c[0]] if c[0]<len(s) else '' for c in(ka,kb)); a,z=tarih2(duz(a)),tarih2(duz(z)) if duz(z).strip() else None
                    if a and a[0]<9999:
                        z=z or (9999,0,0); D=[(a,z)]
                    else: D=[]
                else: D=[(a,z) for a,z,_,_ in araliklar(re.sub(r'<br\s*/?>',' , ',s[k]) if k<len(s) else '')]
                sz=k is not None and re.match(r'season',H[k])
                if k is not None and H[k]=='year': D=[(a,None if z==a else z) for a,z in D]
                for h,t,g in P:
                    for a,z in D: R.append((h,t,a,z,g or gi,'s' if sz else ''))
    for l in x.split('\n'):
        if not re.match(r'\s*[*#:•]|\s*(?:1[89]|20)\d\d',l) or not re.search(r'\d{4}',l) or len(l)>400: continue
        t=re.sub(r'\[\[(?:File|Image):[^\]]*\]\]','',l).lstrip(' *#:•'); y=re.sub(r'\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]',lambda m:'\x01'*len(m[0]),t); D=[d for d in araliklar_ham(y)]
        if not D: continue
        k=t
        for a,z,i,j in reversed(D): k=k[:i]+' \x02 '+k[j:]
        P=liste_kisiler(re.split(r'(?<=\]\])\s*(?:,|&|/|\+| and | und )\s*(?=\[\[)|\x02|(?<=\w) (?:&|und|and) (?=[A-ZÀ-Ž])',k),gz)
        for h,ad,g in P[:3]:
            if re.search(r'\b(?:League|Cup|season|won|lost|champion|title|stadium)\b',ad,re.I) and not h or len(ad.split())>5: continue
            for a,z,_,_ in D: R.append((h,ad,a,z,g or bool(re.search(r'caretaker|interim|\ba\. ?i\.',t,re.I)) or ITAL(t),''))
    return R
def araliklar_ham(t): return araliklar(t.replace('<','‹').replace('[[','⟦'))
BOLUM=re.compile(r'\n(==+)\s*([^=\n]*(?:[Mm]anagers|[Cc]oaches|[Mm]anagerial|[Cc]oaching|[Tt]rainers|[Hh]ead coach|[Mm]anagement history)[^=\n]*?)\s*==+([\s\S]*?)(?=\n==[^=]|\Z)')
def liste_sayfalari(Y,T,BIZ,S,kod):
    """hocalar listesi sayfalari: sablondaki managerlist= baglantisi ve 'List of <kulup> managers' -> {baslik: kulup kodu}"""
    P,Yn,_=depo(Y,'en'); L={}
    for n,(q,_,_) in T.items():
        t='Template:'+n; t=Yn.get(t,t); m=re.search(r'\|\s*managerlist\s*=\s*([^\n]*)',P[t]['x']) if t in P else None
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
def kanitlar(V,Y):
    """{kulup kodu: [kanit]}. kanit: p kisi (kod ya da 'n:'+ad), ad, a baslama, b bitis ((9999,0,0) suruyor, None bilinmiyor), k kaynak (A bilgi kutusu, B istatistik tablosu, C sablon, D Wikidata, E sezon sayfasi, F degisiklik tablosu), g gecici, n bas antrenor degil, i sira"""
    F,U,S,BIZ,kod,bagla=evren(V,Y); H=[json.loads(l) for l in gzip.open(Y/'hoca_ham.jsonl.gz','rt',encoding='utf-8')]; T=sablon_sec(H,BIZ,kod,bagla); P,Yn,_=depo(Y,'en')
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
    gor=set()
    for n,(q,_,_) in T.items():
        t='Template:'+n; t=Yn.get(t,t)
        if t not in P or (q,t) in gor: continue
        gor.add((q,t)); m=re.search(r'\|\s*managerlist\s*=\s*([^|\n]*)',P[t]['x'])
        for i,(K,a,b,g) in enumerate(sablon(P[t]['x'])):
            for h,ad in K:
                p=kisi(h) if h else 'n:'+sade(ad); AD.setdefault(p,adla(h,ad)); KN[q].append(dict(p=p,a=ys(a),b=ys(b),k='C',g=g,n=False,i=i,s=t,ort=len(K)))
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
        gor.add((q,o['t'])); ekle(q,o['x'],'G',o['t'])
    for s,p in S.items():
        q=p['q'] and kod(p['q'])
        if q:
            for m in BOLUM.finditer(p['x']):
                if not re.search(r'staff|administration|assistant|youth|era$|\(\d{4}',m[2],re.I): ekle(q,m[3],'H',s)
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
    K=[]; gr=collections.defaultdict(list); f=[k for k in L if k['k']=='F']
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
def kisi_esle(L,ADI):
    """kodu bilinmeyen (yalniz soyadi ya da baska yazim) kisileri ayni kulupteki kodlu kisiyle birlestirir"""
    ad={p:sade(ADI(p)) for p in {k['p'] for k in L}}; DEG={}; D=collections.defaultdict(list)
    for k in L:
        z=[d[0] for d in(k['a'],k['b']) if d] or [k['y']]; D[k['p']].append((z[0],min(z[-1],2026)))
    yak=lambda a,b: min(len(a),len(b))>4 and difflib.SequenceMatcher(None,a,b).ratio()>=.8
    for p in list(ad):
        if not p.startswith('n:') or not ad[p]: continue
        w=ad[p].split(); A=[]
        for q in ad:
            if q==p or not ad[q] or q.startswith('n:') and not (-len(ad[q].split()),q)<(-len(w),p): continue
            v=ad[q].split(); tam=ad[q]==ad[p] or set(v)==set(w); soy=v[-1]==w[-1] or len(w)==1 and w[0] in v or len(v)==1 and v[0] in w or yak(w[-1],v[-1])
            if not tam and not soy and not(set(v)&set(w)): continue
            ilk=len(w)==1 or len(v)==1 or w[0][0]==v[0][0] or w[0] in v or v[0] in w      # on ad da uyuyor mu
            ayni=any(abs(a-c)<=1 and abs(b-d)<=1 for a,b in D[p] for c,d in D[q]); es=min(max(0,c-b,a-d)+min(abs(a-c),abs(b-d)) for a,b in D[p] for c,d in D[q])
            if tam and es<=6 or soy and ilk and es<=1 or soy and ayni and len(w[-1])>4 or ayni and any(len(x)>3 for x in({w[-1]}&set(v))|({v[-1]}&set(w))): A.append((not tam,not soy,es,q.startswith('n:'),q))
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
    for n in range(2):
        for c,d in zip(G,G[1:]):
            if not c['b'] or not d['a']: 
                if not c['b'] and d['a'] and dar(d['A']) and c['src']&LISTE_K and d['src']&LISTE_K: c['B']=list(d['A']); c['b']=d['a']
                continue
            b,a=c['B'],d['A']; liste=bool((c['src']&LISTE_K) and (d['src']&LISTE_K))
            if not dar(b) and dar(a):
                if b[0]<=a[0]<=b[1]: c['B']=[max(a[0],c['A'][0])]*2 if a[0]>=c['A'][0] else b
                elif 0<a[0]-b[1]<=100: c['B']=[b[1]]*2
            elif dar(b) and not dar(a):
                if a[0]<=b[1]<=a[1]: d['A']=[min(b[1],d['B'][1])]*2
                elif 0<a[0]-b[1]<=100: d['A']=[a[0]]*2
            elif not dar(b) and not dar(a) and liste and a[0]-b[1]==1: c['B']=[b[1]]*2; d['A']=[a[0]]*2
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
            if kes>=(20 if dar else 1) or y in E[c['p']] and min(b[1],w1)-max(a[0],w0)>=5: R[y].append(c)
    for y,v in R.items():
        if any(c['z'] for c in v) and any(not c['z'] and not c['g'] for c in v): R[y]=[c for c in v if not c['z']]
    return R
EKAD=set('van von der den de da do di dos das del della degli delle el al bin ben abu ibn zu ten ter te la le y e i af av du des het op bel los las st and'.split())
def adlar(V,G):
    """kisi kodu -> ekrandaki ad. Oyunculardaki kural: once Turkce etiket, yoksa Ingilizce, yoksa genel; Latin harfleriyle"""
    from latin import latin
    ist={k['p'] for v in G['KN'].values() for k in v if k['p'][0]=='Q'}; ad={}
    for d in('ad_mul','ad_en','ad_tr'):
        for e in('','_ek'):
            f=V/'toplu'/(d+e+'.tsv')
            if not f.exists(): continue
            for l in open(f,encoding='utf-8'):
                m=re.match(r'<.*/(Q\d+)>\t"(.*)"(?:@[\w-]+)?$',l)
                if m and m[1] in ist: ad[m[1]]=m[2].replace('\\"','"')
    for l in (B/'elle_ad.txt').read_text('utf-8').splitlines():
        if l[:1]=='Q': a,b=l.split('|'); ad[a.strip()]=b.strip()
    for q,t in {**harita(V,'makale_en_ek',1),**harita(V,'makale',1)}.items():
        if q in ad:
            t=re.sub(r'\s*\([^)]*\)$','',t); x,y=sade(latin(ad[q])).split(),sade(t).split()
            if x and y and not set(x)&set(y) and max(difflib.SequenceMatcher(None,i,j).ratio() for i in x for j in y)<.7: ad[q]=t
    G['EKSIK']=sorted(ist-set(ad)-set(G['AD'])); W=DEPO.get('wd',({},{},{}))[2]
    def adi(p):
        a=ad.get(p) or next((W[p]['l'][d] for d in('tr','en','mul',*W.get(p,{}).get('l',{})) if d in W.get(p,{}).get('l',{})),None) or G['AD'].get(p) or (p[2:].title() if p[:2]=='n:' else p)
        a=re.sub(r'\s+',' ',latin(re.sub(r'\s*\([^)]*\)?$','',a.replace('_',' ')))).strip(' ,;'); a=re.sub(r'^(\w+), (\w+)$',r'\1 \2',re.sub(r',? (Jr|Sr)\b\.?$',r' \1.',a))
        return ' '.join(w[:1].upper()+w[1:] if w.islower() and n and w.isalpha() and w not in EKAD else w for n,w in enumerate(a.split()))
    return adi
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
    K.sort(key=lambda t:(t[0],t[1][1])); S=[]
    for t,k,b in K:
        o=S[-1] if S else None
        if o and o[1][0]==k[0] and k[1]<=o[1][2]+1 and len(o[1])==len(k): o[1][2]=max(o[1][2],k[2]); continue
        if o and len(o[1])==len(k)==3 and o[1][1:]==k[1:] and abs(o[0]-t)<20 and abs(o[2]-b)<20 and o[1][0]!=k[0] and k[2]>k[1]:         # iki kisi birlikte calistirmis; soyadi ayniysa ayni kisinin iki yazimi
            if sade(o[1][0]).split()[-1:]!=sade(k[0]).split()[-1:]: o[1][0]+=', '+k[0]
            continue
        S.append((t,k,b))
    return [k for _,k,_ in S]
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
KELLE={'Red Bull Bragantino':1928,'Newcastle United':1892,'Genk':1988,'Metz':1932,'Erzurumspor F.K.':None,'Hacettepe':None}   # kaynaklar esit bolununce kulubun kendi soyledigi yil; belirsizse bos
# sehir: bugun Turkcede kullanilmayan eski adlarin ve ilce / belediye adlarinin yerine
SAD={'Vodina':'Edessa','İzdin':'Lamia','Yenişehir':'Larissa','Karaferye':'Veria','Kesriye':'Kastoria','Tırhala':'Trikala','Tripoliçe':'Tripoli','Kandiye':'Heraklion','Katerin':'Katerini','Pirgos, Yunanistan':'Pirgos','Alacahisar':'Kruševac','Pasarofça':'Požarevac','Semendire':'Smederevo','Öziçe':'Užice','İvranye':'Vranje','Böğürdelen':'Šabac','Taşlıca':'Pljevlja','Beçe':'Bečej','Ub, Sırbistan':'Ub','Yeni Belgrad':'Belgrad','Yenipazar':'Novi Pazar',
 'Karloçe':'Karlovac','Koproniçe':'Koprivnica','Ösek':'Osijek','Pola':'Pula','Feyomi':'Rijeka','Siska':'Sisak','Desbot':'Slavonski Brod','İspelet':'Split','Varsedin':'Varaždin','Vinkofçe':'Vinkovci','Valkovar':'Vukovar','Zadra':'Zadar','Çakatorna':'Čakovec','Ostroviyets Sviyentokjıski':'Ostrowiec Świętokrzyski','Walbrzych':'Wałbrzych','Znaym':'Znojmo','Benesov':'Benešov','Saint-Gilles/Sint-Gillis':'Brüksel','Brunswick':'Braunschweig','Valensiya':'Valencia','Katanya':'Catania','Firenze':'Floransa',"Reggio nell'Emilia":'Reggio Emilia','Amager Adası':'Kopenhag','Kamaniçe':'Kamyanets-Podilskiy','Yarçallı':'Naberejnıye Çelnı','Kızılyar':'Krasnoyarsk','Akmescit':'Simferopol','Tümen':'Tyumen','Sankt-Peterburg':'St. Petersburg','Taguatinga, Federal Bölgesi':'Taguatinga','Abha FC':'Ebha','Ad Dammam':'Dammam','Hazregrad':'Razgrad','Falkirk (konsey alanı)':'Falkirk','Brighton & Hove':'Brighton','Horwich':'Bolton','Herning Municipality':'Herning',
 'Erdel Belgradı':'Alba Iulia','Baka':'Bacău','Banya':'Baia Mare','Besterce':'Bistrița','İbrail':'Brăila','Boze':'Buzău','Karakale':'Caracal','Kaloşvar':'Cluj-Napoca','Krayova':'Craiova','Söreyn':'Drobeta-Turnu Severin','Kalas':'Galați','Yergöğü':'Giurgiu','Hünyadi':'Hunedoara','Mekişvar':'Mediaș','Sekelhisarı':'Miercurea Ciuc','Varat':'Oradea','Köseler':'Petroșani','Piyatre':'Piatra Neamț','Pişt':'Pitești','Reşce':'Reșița','Satmar':'Satu Mare','Hıdırlez':'Sfântu Gheorghe','Sibin':'Sibiu','Suçava':'Suceava','Tirgovişte':'Târgoviște','Tirgozi':'Târgu Jiu','Targul':'Târgu Mureș','Brănești (Aylifo)':'Brănești',
 'West Berlin':'Berlin',"Villeneuve-d'Ascq":'Lille','Falmer':'Brighton','Ibrox':'Glasgow','Parkhead':'Glasgow','Maryhill':'Glasgow','Leith':'Edinburgh','Gorgie':'Edinburgh','Monaco':'Monako','Chania':'Hanya','Mytilene':'Midilli','Molenbeek':'Brüksel','Forest':'Brüksel','Karaburma':'Belgrad','Zvezdara':'Belgrad','Novi Beograd':'Belgrad','Dnipropetrovsk':'Dnipro','Priština':'Priştine','Vladikavkaz':'Vladikafkas','Al-Hasa':'El-Ahsa','Buraidah':'Büreyde','Ḥaʼil':'Hail','Al-Kharj':'El-Harc','Unaizah':'Uneyze','Diriyah':'Diriye','Wals-Siezenheim':'Salzburg','Maria Enzersdorf':'Mödling','Villares de la Reina':'Salamanca','Ovidiu':'Köstence','Oeiras':'Lizbon','Herfølge':'Køge','Zeytinburnu':'İstanbul','Pendik':'İstanbul','İzmit':'Kocaeli','Adapazarı':'Sakarya','Karvina':'Karviná','Sankt Pölten':'St. Pölten'}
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
        for y in range(max(SB[p]['ac'],1960),B[0]):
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
# ---------------------------------------------------------------- 9. adimlar: kanit -> kur -> say
AVT={'Astana':'KZ','BATE Borisov':'BY','HJK Helsinki':'FI','Skonto':'LV','Shamrock Rovers':'IE'}   # AV dosyasinda tek takvim yilinda oynayanlar
def kulup_sayfasi():
    return {p['q']:p for p in DEPO['en'][0].values() if p['q'] and p['x'] and ':' not in p['t'] and not p['t'].startswith('List of')}
def kanit(V,Y):
    """butun kaynaklar -> <yanit>/kanit.pickle"""
    import pickle
    G=sezon_kanit(V,kanitlar(V,Y)); kod={q:G['kod'](q) for q in list(G['BIZ'])}; stat_kanit(Y,G,kulup_sayfasi()); varliklar(Y,sorted({o['q'] for o in G['SB'].values() if o['q']}))
    pickle.dump({**{k:G[k] for k in('AD','F','U','STT','T','SB','SY')},**{k:dict(G[k]) for k in('KN','LK','BIZ','QS')},'kod':kod},open(Y/'kanit.pickle','wb'),4); print(sum(map(len,G['KN'].values())),'kanit',len(G['SB']),'stat')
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
    K.sort(key=lambda t:(t[0],t[1][1])); R=[]
    for _,k in K:
        if R and R[-1][0]==k[0] and k[1]<=R[-1][2]+1 and len(R[-1])==len(k): R[-1][2]=max(R[-1][2],k[2])
        else: R.append(k)
    return R
def ulke_yil(U):
    """{oyundaki ulke adi: oyunda ilk gorundugu turnuva yili}. Yalnizca Asya / Okyanusya / Kuzey Amerika elemelerinde gecenler yazilmaz (dosya boyu)"""
    s=(KOK/'oyun/eleme.js').read_text('utf-8'); E=json.loads(s[s.index('=',s.index('window.ELEME'))+1:].rstrip(';\n ')); R={}; al=set()
    for d in js_oku('oyun/kadro/dizin.js'):
        for u in d[2]: R[u]=min(R.get(u,9999),int(d[0][:4])); al.add(U.get(u))
    for k,t in E.items():
        for u in [u for g in t.get('g',[]) for u in g[0]]+list(t.get('d',[])):
            if u in R or 'avrupa' in k or U.get(u) in al: R[u]=min(R.get(u,9999),int(k[:4]))
    return R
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
                if h: C[d][ad]=dict(h=h)
                continue
            o={}; ys=[y for _,y in G['F'][d][ad]['y']]; l='UA' if d=='RU' and ad in UK else AVT.get(ad,'AV') if d=='AV' else d; son=1991 if d=='RU' and ad not in UK and ulke(q) and not ulke(q)&{'Q159','Q15180'} else 2026
            if k:=kurulus(W.get(q,{}),PQ[q]['x'] if q in PQ else '',min(ys or [2026]),ad): o['k']=k
            if (d,ad) in SH: o['s']=SH[d,ad]
            st=[k for k in statlar(G,W,PQ,q,l) if k[2]>=1974]
            for (n,p,c),a,b in st:
                n=stat_ad(G,W,n,p); T=o.setdefault('st',[])
                if T and T[-1][0]==n and (T[-1][3:] or [None])[0]==c and T[-1][2]==a-1: T[-1][2]=b
                else: T.append([n,a,b]+([c] if c else []))
            for k in o.get('st',[]): k[2]=0 if k[2]>=2026 else k[2]
            if h:=hocalar(G,l,ad,q,ADI,son): o['h']=h
            C[d][ad]=o
    return G,C
STAD_AD={'Brentford Topluluk Stadyumu':'Gtech Community Stadyumu','Seramik Stadyumu':'Estadio de la Cerámica','MSV Arena Stadyumu':'MSV-Arena'}
def stat_ad(G,W,n,p):
    """statin yazilacak adi: Turkce etiketi, yoksa sayfa adi. n o yillardaki adi (yonlendirme), p sayfanin bugunku adi"""
    e=W.get(G['SB'][p]['q'] or '',{}).get('l',{}); a=e.get('tr') if n==p and e.get('tr') else re.sub(r'\s*\([^)]*\)$','',n); a=re.sub(r'\bStadı$','Stadyumu',a); a=re.sub(r'^New (?=.*(?:Stadium|Stad[ıy]))','Yeni ',re.sub(r'(?<=\w), \w[\w ]+$','',a)); a=re.sub(r'^Olympic Stadium$','Olimpiyat Stadyumu',a); a=re.sub(r'\bNational Stadium$','Ulusal Stadyumu',a); return STAD_AD.get(a:=re.sub(r'\s*\([^)]*\)$','',re.sub(r'\b(?:Municipal )?Stadium$','Stadyumu',a)).strip(),a)
def satir(ad,o):
    J=lambda v: json.dumps(v,ensure_ascii=False,separators=(',',':'))
    return J(ad)+':{'+','.join(f'{k}:'+('{'+','.join(f'{a}:{J(b)}' for a,b in v.items())+'}' if isinstance(v,dict) else J(v)) for k,v in o.items())+'}'
def kur(V,Y):
    """-> oyun/kulup/<LIG>.js"""
    G,C=hazirla(V,Y); D=KOK/'oyun/kulup'; D.mkdir(exist_ok=True); SIRA={d:list(v) for d,v in G['F'].items()}; SIRA['ULKE']=sorted(G['U'])
    for d,L in SIRA.items():
        t=f"KULUP('{d}',{{\n"+''.join(satir(a,C[d][a])+',\n' for a in L if C[d].get(a))+'});\n'; (D/f'{d}.js').write_text(t,'utf-8',newline='\n'); print(d,len(C[d]),round(len(t.encode())/1024),'KB')
ADIM=dict(dok=dok,kanit=kanit,kur=kur)
if __name__=='__main__':
    V,Y=map(pathlib.Path,sys.argv[1:3]); Y.mkdir(exist_ok=True)
    for a in sys.argv[3:] or list(ADIM): t=time.time(); ADIM[a](V,Y); print(a,round(time.time()-t),'sn',flush=True)
