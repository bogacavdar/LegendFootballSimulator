"""veri/forma_ham -> oyun/forma.js. Her takimin bilinen yillari, 12 harf: yil(2) yil(2) + ic saha [ana, ikinci, desen, sort] + deplasman [ana, ikinci, desen, sort] (yoksa ----).
Desen (DSN, oyun.js): c cubuklu, i ince cubuk, w genis cubuk, y yatay halka, p parcali, q dort parca, s orta serit, x / z sag / sol omuzdan inen kusak, b gogus bandi, v V, d dama, k farkli renk kol, - duz.
Kaynakta govde rengi beyaz birakilip renk resimle verilmis olabilir: oyle yillarda takimin bilinen rengi (kariyer_ekran.js, secme.js) ya da komsu yillar kullanilir.
Desen once resmin genel adindan okunur (_whitestripes). Adi takima ozel resimlerin (_ajax1819h) sekli yazmaz: o yillarda takimin surekli deseni gecerlidir (DESEN, yoksa kulubun sayfasindaki cumle: metin.json)."""
import json,re,sys,subprocess,collections,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent)); import forma_cek as F
D=F.D
PAL={'K':'c8202f','B':'f4f4f4','S':'1b1b1f','L':'1b2a5a','M':'1c4fae','G':'6db7e8','Y':'0f8a4a','R':'f5d000','A':'f5a11c','T':'f0701a','D':'7d1d2f','E':'5f2c86','H':'5a3a28','P':'f2a9c4','g':'8d949c','k':'0f5132','c':'2f8fe0','m':'e6529a','t':'16a3a3','n':'9ed36a','b':'e9dcb0','o':'b8923a','d':'4a4f57','f':'d9f03c','l':'22309a','N':'17307a'}
def lab(h):
    r=[int(h[i:i+2],16)/255 for i in(0,2,4)]; r=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in r]
    X=[(.4124*r[0]+.3576*r[1]+.1805*r[2])/.9505,.2126*r[0]+.7152*r[1]+.0722*r[2],(.0193*r[0]+.1192*r[1]+.9505*r[2])/1.089]; f=[x**(1/3) if x>.008856 else 7.787*x+16/116 for x in X]
    return(116*f[1]-16,500*(f[0]-f[1]),200*(f[1]-f[2]))
PL={k:lab(v) for k,v in PAL.items()}; AD={'white':'B','black':'S','red':'K','blue':'M','navy':'L','green':'Y','yellow':'R','gold':'A','sky':'G','claret':'D','maroon':'D','purple':'E','orange':'T','skyblue':'G','darkblue':'L','lightblue':'G'}
# Vikipedi'nin cig tonlari: parlak mavi/kirmizi sahadaki gercek tona cekilir
CIG={'0000ff':'M','ff0000':'K','ffff00':'R','00ff00':'Y','ffffff':'B','000000':'S'}; onb={}
def renk(h):
    h=(h or '').lower().strip()
    if re.fullmatch('[0-9a-f]{3}',h): h=''.join(x*2 for x in h)
    if not re.fullmatch('[0-9a-f]{6}',h): return ''
    if h in CIG: return CIG[h]
    if h not in onb:
        a=lab(h); onb[h]=min(PL,key=lambda k:(a[0]-PL[k][0])**2*.6+(a[1]-PL[k][1])**2+(a[2]-PL[k][2])**2)
    return onb[h]
RN={**AD,'burgundy':'D','violet':'E','amber':'A','darkgreen':'k','royal':'M','grey':'g','gray':'g','pink':'P','brown':'H','bordeaux':'D','aqua':'G','garnet':'D','crimson':'K','azure':'c'}; RX='|'.join(sorted(RN,key=len,reverse=True))
def desen(b):
    """Resmin genel adi -> desen harfi, adinda yazan renkler. Omuz, kenar, yaka seritleri desen sayilmaz"""
    b=re.sub(r'[ -]','_',(b or '').lower()); r=[RN[x] for x in re.findall(RX,b.split('_on_')[0].split('onwhite')[0])]
    if re.search('shoulder|sholder|sleeve|adidas|neck|collar|sides|triangle|piping|cross|stripe_?on|(right|left)stripe|trim|cuff|transparent|shadow|little|_top',b): return '',[]
    for t,x in(('i','pinstripe|(thin|narrow)[a-z_]*(stripes|vertical)|stripes_?thin|thinlines'),('w','(thick|wide|broad)[a-z_]*(stripes|vertical)|stripes_?(thick|wide)'),('b','horizontalsash|horizontal(?!_?stripes)|hoophigh|pectoral|chest_?band'),('y','hoops|hooped|horizontal_?stripes'),('c','stripes|striped'),('q','quarters'),('p','halves|half(?!oot)'),('x','left_?(diagonal_?)?sash'),('z','sash|diagonal'),('v','chevron'),('d','squares|chequ|checke'),('s','vertical|middle_?stripe|central_?stripe')):
        if re.search(x,b): return t,r
    return '',[]
def kit(k):
    g,l=renk(k.get('g')),renk(k.get('k')); d,r=desen(k.get('b')); b=k.get('b') or ''; r=[x for x in r if x!=g]; ad=re.sub(RX+'|thin|new|h|a|t','',re.sub(r'[\W_]','',b.lower()))
    return {'g':g,'k':l if l!=g else '','s':renk(k.get('s')),'d':d,'i':r[0] if r else '','b':b,'oz':bool(not d and re.search('[a-z]{2}.*\\d\\d',b.lower()) and ad)}
def ayir(v):
    """Ilk forma ic saha, ikincisi deplasman; basliklari varsa onlara bakilir"""
    v=[k for k in v if renk(k.get('g')) and not re.search(r'annivers',k.get('a') or '')]; bas=lambda k:(k.get('a') or '').lower(); e=next((k for k in v if re.search(r'home|domestic|first|1st',bas(k))),v[0] if v else None); a=next((k for k in v if re.search(r'away|second|2nd|change',bas(k))),None)
    if not a: a=next((k for k in v if k is not e and not re.search(r'third|3rd|gk|goal|keeper|cup|europ|alter',bas(k)) and not (renk(k.get('g'))==renk(e.get('g')) and renk(k.get('k'))==renk(e.get('k')))),None)
    if e and not bas(e) and re.search(r'\d ?_?(a|away)\d?$',(e.get('b') or '').lower()): a,e=e,None      # sayfada yalnizca deplasman var
    return (kit(e) if e else None),(kit(a) if a else None)
def kimlik():
    js="const fs=require('fs');global.window=global;let a=fs.readFileSync('oyun/oyun.js','utf8').split('\\n').find(l=>l.startsWith('const FORMA'));let s=fs.readFileSync('oyun/secme.js','utf8');let i=s.indexOf('const KFORMA = '),j=s.indexOf('Object.assign(FORMA, KFORMA);');let k=fs.readFileSync('oyun/kariyer_ekran.js','utf8');let p=k.indexOf('const BOYA = '),q=k.indexOf('/* Sahadaki forma.');console.log(JSON.stringify(eval('(()=>{'+a+s.slice(i,j)+'Object.assign(FORMA,KFORMA);'+k.slice(p,q)+'return {F:FORMA,D:DESEN,S:SORT,B:BOYA}})()')))"
    x=json.loads(subprocess.run(['node','-e',js],cwd=D,capture_output=True,text=True,encoding='utf-8',check=True).stdout); T={v:k for k,v in x['B'].items()}; R={}
    for u,(a,b) in x['F'].items():
        d=x['D'].get(u,''); R[u]=[renk(a[1:]),d[1:] or renk(b[1:]),d[:1],T.get(x['S'].get(u,''),'')]
    return R
# Kulubun sayfasindaki forma cumlelerinden gozle okunan surekli desenler (metin.json). Desen, varsa desenin rengi ve ana renk; @ sonrasi cumlenin soyledigi yillar (1991- : o yildan beri). Kusagin yonu Vikipedi'deki cizimden (rightsash: bakanin sagi, giyenin sol omzu)
MDUZ={'Sampdoria':'b','Boavista':'d','Brescia':'v@1991-','Rayo Vallecano':'z','CR Vasco da Gama':'z','Peru':'z','Hırvatistan':'dB','Ajax':'sKB','Paris Saint-Germain':'sK@1973-','Arsenal':'kB','Hibernian':'kB','Middlesbrough':'b@1997,2000,2004,2008'}
# O yilin ciziminin gozle okunan deseni [ic saha, deplasman]: surekli desenden ayrilan, adi sekil soylemeyen yillar
GOZ={('Bursaspor',2009):'ys',('Bursaspor',2010):'ys'}
# O yilin Vikipedi cizimine gozle bakilarak yazilan son soz [ic saha, deplasman]: tek harf yalnizca deseni, dort harf butun formayi (ana, ikinci, desen, sort) degistirir. Resim adindan sekli okunamayan ve takimin surekli deseninden ayrilan yillar (27.12.2026)
CIZ={('Barcelona',2008):'p',('Barcelona',2010):'w',('Barcelona',2014):'w',('Barcelona',2015):'y',('Barcelona',2017):'i',('Barcelona',2018):'i',('Barcelona',2019):'d',('Athletic Club',2015):'w',('Brighton & Hove Albion',2018):'w',('Crystal Palace',2012):'w',('Crystal Palace',2013):'p SKzS',
 **{('Bologna',y):'w' for y in(2016,2017,2018,2019)},**{('Beşiktaş',y):'BS-S' for y in(2012,2015,2017,2018)},('Beşiktaş',2014):'BSbS',('Beşiktaş',2016):'BgiS'}
def ciz(u,y,x):
    c=CIZ.get((u,y),''); a,b=(c.split(' ')+[''])[:2]
    e,d=x[:4],x[4:]; return (a if len(a)==4 else e[:2]+a+e[3] if a else e)+(b if len(b)==4 else d)
def myil(m,y):
    """Cumlenin gecerli oldugu yil mi"""
    v=m.split('@')[1] if '@' in m else ''; return not v or(y>=int(v[:-1]) if v[-1]=='-' else str(y) in v.split(','))
def metinkim():
    """Kulubun ve milli takimin sayfasindaki surekli forma cumlesi -> desen harfi. Gecmis yil, deplasman ve rakip cumleleri elenir"""
    # Yil ya da donem soyleyen cumle surekli degildir; yilsiz cumlede de aliskanlik anlatan bir soz aranir
    KO=r"\baway\b|third|badge|crest|logo|emblem|adidas|goalkeep|\bflag|scarf|briefly|alternat|on the sides|shoulder|trim|season|\b(?:18|19|20)\d\d|outset|once|until|original|initial|foundation|founded|began|first|previous|temporar|change|supporters|fans|rare|occasion|other |while|occurred|decorated|V collar|established|was formed|theor|clash|explanation|friendly|early|different|varied|various|sometimes|adopted|returned|historian|striped (?:sho|sto|so)|white stripes\.$"
    OL=r"tradition|usual|always|typical|customar|generally|throughout|history|ever since|well known|known for"
    SK=[('i',r'pin.?stripe'),('d',r'checke?re?d|chequ'),('z',r'sash|diagonal'),('v',r'\bV\b(?! liga)|chevron'),('q',r'\bquarter(?:s|ed)\b'),('b',r'(?:chest|horizontal|broad|across the (?:chest|centre|center)).{0,25}\bbands?\b|\bbands?\b.{0,25}(?:chest|centre|center)|horizontal (?:red|white|blue|black) (?:stripe|band)\b'),('s',r'(?:central|middle|broad|thick|single).{0,30}\bstripe\b|vertical (?:white |red )?bar'),('y',r'hoop|horizontal(?:ly)? .{0,14}strip(?:es|ed)'),('p',r'halves|half[- ]and[- ]half'),('k',r'(?:white|contrasting|sky blue|blue|red) sleeves'),('c',r'strip(?:es|ed)\b')]
    R={}
    for t,v in F.oku('metin.json',{}).items():
        for c in v:
            if re.search(KO,c,re.I) or not re.search(OL,c,re.I): continue
            d=next((k for k,x in SK if re.search(x,c)),'')
            if d: R.setdefault(t,(d,c)); break
    return R
def adlar():
    """(kimlik, yil) -> oyundaki ad; oyundaki ad -> (kimlik, sayfa)"""
    d=(D/'oyun/sezon/dizin.js').read_text('utf-8'); dz=json.JSONDecoder().raw_decode(d[d.index('{'):])[0]; A={}; S={}
    for l,Y in dz.items():
        for y,v in Y.items():
            w=F.LG_[l].get(y) or []
            for u,(_,r,*_x) in v['t'].items(): q,a=w[r-1]; A[(q or 'N:'+a,int(y))]=u; S.setdefault(u,collections.Counter())[a]+=1
    return A,S
YAKIN=[set('KD'),set('MLc'),set('Gc'),set('YK'[:1]+'k'),set('RAb'),set('AT'),set('Sd'),set('Sg'),set('Bg'),set('LS'),set('LE')]
YAKIN+=[set('NL'),set('NM'),set('Nl'),set('Ml'),set('Ll'),set('El')]
yk=lambda a,b:a==b or any(a in s and b in s for s in YAKIN)
benzer=lambda e,k:yk(e['g'],k[0]) or bool(k[2] and yk(e['g'],k[1]))
def kur():
    F.LG_=F.LG(); KM=kimlik(); MT=metinkim(); KIM={}; A,S=adlar(); SZ=F.oku('sezon.json'); KL=F.oku('kulup.json',{}); H=collections.defaultdict(dict); R={}; N=collections.Counter(); bos=[]
    for t,L in F.eslesme().items():
        if SZ.get(t):
            for q,y in L:
                if (q,y) in A: H[A[q,y]][y]=ayir(SZ[t])
    for u in S:
        for a,_ in S[u].most_common():
            if KL.get(a): H[u].setdefault(2026,ayir(KL[a])); break
    for u in S:
        h={y:v for y,v in H[u].items() if v[0] or v[1]}; k=KM.get(u); O=[]; mt=next((MT[a][0] for a,_ in S[u].most_common() if a in MT),''); mt=MDUZ.get(u,mt); KIM[u]=mt[:1]; mz=mt; mt=mz.split('@')[0]
        if not k and h:      # taninmayan kulup: govde ve kol renklerinin cogunlugu; desenli beyaz yillar az sayilir
            c=collections.Counter()
            for e,_ in h.values():
              if e: c[e['g']]+=.3 if e['g']=='B' and e['b'] and not e['d'] and len(h)>1 else 1
            if not c: bos.append(u); continue
            h={y:v for y,v in h.items() if v[0]}; g=c.most_common(1)[0][0]; c2=collections.Counter(x for e,_ in h.values() for x in(e['i'],e['k'],e['s']) if x and x!=g); d=collections.Counter(e['d'] for e,_ in h.values() if e['d']).most_common(1)
            k=[g,c2.most_common(1)[0][0] if c2 else 'S' if g=='B' else 'B',d[0][0] if d and d[0][1]*2>=len(h) else '','']; N['cogunluk']+=1
        elif k: N['taninan']+=1; k=[mt[2:] or k[0],*k[1:]]; dc=collections.Counter(e['d'] for e,_ in h.values() if e and e['d'] and benzer(e,k)).most_common(1); mt=mt or(dc[0][0] if dc and not k[2] and dc[0][1]>=3 and dc[0][1]>=.35*len(h) else ''); mz=mz or mt      # adinda deseni yazan yillar cogunluktaysa takimin surekli desenidir
        else: bos.append(u); N['bos']+=1; continue
        ys=sorted(h); bz=[not h[y][0] or benzer(h[y][0],k) or bool(h[y][1] and benzer(h[y][1],k)) or h[y][0]['g']=='B' for y in ys]
        for j,y in enumerate(ys):
            e,a=h[y]; mt=mz.split('@')[0] if myil(mz,y) else ''; gz=GOZ.get((u,y),''); mt=gz[:1] or mt
            if e and len(mt)>2 and yk(e['g'],mt[1]) and not e['d']: e=dict(e,g=mt[2],k='',oz=True)      # govde rengi seritin rengiyle yazilmis
            if e and u in KM and k[0]!='S' and e['g']=='S' and e['b'] and not k[2] and not e['d'] or e and e['g'] in 'GR' and e['g']==k[1] and e['b'] and k[0] in 'SD': e=dict(g=k[0],k='',s=e['s'],d='',i='',b='',oz=True)      # govde rengi resmin altinda kalan zemin
            if e and not bz[j]:      # takimin renginden uzak ic saha: art arda en az iki yil surmuyor ya da resmin adi ic sahaya benzemiyorsa sayfa eksiktir
                p=j; q=j
                while p>0 and not bz[p-1]: p-=1
                while q<len(ys)-1 and not bz[q+1]: q+=1
                if q-p<1 or (u in KM and not re.search(r'h(ome)?\d?$',e['b'].lower())): a=a or e; e=None; N['aykiri']+=1
            if not e: e=dict(g=k[0],k='',s='',d='',i='',b='',oz=False)
            if a and not benzer(e,k) and benzer(a,k): e,a=a,e      # sayfada sirasi karismis
            g,i,d,s=e['g'],e['i'] or e['k'],e['d'],e['s']; bz_=yk(g,k[0]) or (k[2] and yk(g,k[1])) or (g=='B' and e['b'] and k[0]!='B')
            if bz_ and k[2] and (not d or d in k[2]+'ciwp'):
                # ayni kulup kimligi: cubuklu/parcali forma her yil ayni sirayla yazilir; cubugun kalinligi yilin adindan
                if g=='B' and k[0]!='B' and k[1]!='B': N['resimle verilen beyaz']+=1
                g,i,d=k[0],k[1],(d if k[2]=='c' and d in('i','w') else k[2])
            elif d:      # yilin deseni adinda yaziyor
                if yk(g,k[0]) and u in KM or bz_ and g=='B' and k[0]!='B' and k[1]=='B' and i in('','B') or bz_ and g=='B' and k[0]!='B' and i and i!=k[0]: g=k[0]
                i=i if i and i!=g else (k[1] if k[1]!=g else k[0])
            elif bz_:
                if g=='B' and k[0]!='B': N['resimle verilen beyaz']+=1
                kol=e['k'] if e['k'] and g!='B' and yk(g,k[0]) and not yk(e['k'],g) and not(e['k']=='B' and e['oz']and u not in KM) else ''; g,i=k[0],k[1]
                if mt and (e['oz'] or e is not h[y][0] or u in MDUZ): d=mt[0]; i=mt[1:2] or(kol if kol and d=='k' else i)
                elif kol: d,i='k',kol
            else: i=i or (k[1] if k[1]!=g else k[0]); N['kimlikten farkli']+=1; d='k' if e['k'] and g!='B' and not yk(e['k'],g) else ''; i=e['k'] if d else i
            if i==g: i=k[1] if k[1]!=g else 'B' if g!='B' else 'S'
            s=s or k[3] or ('B' if g!='B' else 'S'); z='----'
            if a and a['g']:
                ag,ad=a['g'],a['d'] or gz[1:]; ai=a['i'] or a['k']; ad=ad or('k' if a['k'] and ag!='B' and not yk(a['k'],ag) else ''); ai=ai if ai and ai!=ag else (g if g!=ag else i); z=ag+ai+(ad or '-')+(a['s'] or ag)
                if yk(ag,g) and d not in tuple('cwypqd'): z='----'
            O.append((y,ciz(u,y,g+i+(d or '-')+s+z)))
        if not O: O=[(2026,k[0]+k[1]+(k[2] or '-')+(k[3] or ('B' if k[0]!='B' else 'S'))+'----')]
        P=[]      # art arda ayni olan yillar tek satir
        for n,(y,x) in enumerate(O):
            if P and P[-1][1]==x: P[-1][2]=y
            else: P.append([y,x,y])
        R[u]=''.join(f'{y%100:02}{b%100:02}{x}' for y,x,b in P); N['kayit']+=len(P); N['yil']+=len(h)
    for u in list(bos):      # sezon ve kulup sayfasinda formasi yazmayanlar: kulubun metninde yazan renkleri
        x=EKRENK.get(u); x=R.get(x,'')[-12:][4:8] if x and len(x)>4 else x and x[:2]+(x[2:] or '-')+('B' if x[0]!='B' else 'S')
        if x: R[u]='2626'+x[:4]+'----'; bos.remove(u)
    if 'kimlik' in sys.argv: print('METIN',[(u,KIM[u],MT[next(a for a,_ in S[u].most_common() if a in MT)][1][:150]) for u in KIM if KIM[u] and u not in MDUZ and not(KIM[u]=='c' and KM.get(u,'---')[2]=='c')])
    return R,bos,N
EK={'Türkiye':'Turkey','CIS':'CIS','Sovyet Sosyalist Cumhuriyetler Birliği':'Soviet Union','Amerika Birleşik Devletleri':'United States','Cabo Verde':'Cape Verde','Çekya':'Czech Republic','Kuzey İrlanda':'Northern Ireland','İrlanda':'Republic of Ireland','Yugoslavya':'Yugoslavia','FR Yugoslavia':'FR Yugoslavia','Sırbistan-Karadağ':'Serbia and Montenegro','Fildişi Sahili':'Ivory Coast','Demokratik Kongo Cumhuriyeti':'DR Congo','Zaire':'Zaire','Batı Almanya':'West Germany','Çin':'China','İran':'Iran','Güney Kore':'South Korea','Kuzey Kore':'North Korea'}
ESAD={'USA':'United States','China PR':'China','Korea Republic':'South Korea','IR Iran':'Iran','Côte d\'Ivoire':'Ivory Coast','Czechia':'Czech Republic','Ireland':'Republic of Ireland','Cote d\'Ivoire':'Ivory Coast','Congo DR':'DR Congo','Türkiye':'Turkey','USSR':'Soviet Union','Bosnia & Herzegovina':'Bosnia and Herzegovina'}
# Kaynak: kulubun Vikipedi sayfasi (metin, lakap ya da halef kulubun formasi) ve Wikidata. Iki harf: ana renk ve ikinci renk, ucuncu harf c cubuklu. Uzun ad: ikinci takim ana takimin formasini giyer
EKRENK={'York City':'KB','Astra Giurgiu':'BS','Viitorul Constanța':'MS','Orléans':'KR','Mantova':'BK','Poitiers':'SB','Dacia Unirea Brăila':'BM','Nitra':'MB','Inter Sibiu':'MSc','ACS Poli Timișoara':'BE','Torpedo Zaporizhzhia':'BM','Minaur Baia Mare':'RM','Al Wehda':'KB','Al Hazem':'RM','Cavese':'MB','Linz':'MB','Wettingen':'MB','Goiás':'YB','Tondela':'RY','Vaslui':'RY','Sportul Studențesc București':'BS','Fakel Voronezh':'MB','CS Mioveni':'RY','Swarovski Tirol':'BM','Concarneau':'KB','Arles':'MR',
'Celta B':'Celta de Vigo','Real Zaragoza B':'Real Zaragoza','Bucaspor':'RM','Tirsense':'SBc','Felgueiras':'MKc','Lommel':'YB','Waasland-Beveren':'RM','Clydebank':'BK','Assyriska FF':'KB','Třinec':'KB','1. FC Tatran Prešov':'YB','CS Turnu Severin':'MB','Mogren':'RM','Javor Ivanjica':'BK','Luch-Energiya Vladivostok':'RM','Volga Nizhny Novgorod':'MB','1. FC Schweinfurt 05':'YB','Kolos Kovalivka':'BS','Torquay United':'RM','Cosenza 1914':'NK','Alicante':'MB','Mardinspor':'NKc','1461 Trabzon':'MDc','Mons':'KB','K. Beerschot':'EB','FCM Bacău':'KM'}
def milliler(KM):
    """Turnuvada giyilenler: en cok giyilen ve milli takimin rengine uyan ic saha, oteki deplasman"""
    M=F.oku('milli.json',{}); T=F.oku('milli_liste.json',{}); tr=collections.defaultdict(set); TV=json.loads((D/'veri/turnuvalar.json').read_text('utf-8')); EN={}
    AD=next(x for x in (D/'oyun/dil_en.js').read_text('utf-8').splitlines() if x.startswith('DIL_AD=')); EN.update(json.JSONDecoder().raw_decode(AD[7:])[0])      # ulke adlarinin Ingilizcesi
    U={u for t in TV if int(t[:4])>=1975 for u in TV[t]}
    for u in U:
        z=re.sub(r' [A-Z]{3}$','',u); z=EK.get(z) or EN.get(z) or z; tr[ESAD.get(z,z)].add(u)
    G=collections.defaultdict(lambda:collections.defaultdict(collections.Counter)); yok=collections.Counter()
    for t,v in M.items():
        for k in v or []:
            a=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]',r'\1',k.get('a') or ''); m=re.search(r'\{\{\s*[Ff]b?[\w-]*\|([A-Za-z ]+)',k.get('a') or ''); a=re.sub(r'\{\{\s*nowrap\|([^}]*)\}\}',r'\1',a); a=re.sub(r"[\'\[\]]|<.*|\(.*",'',a).strip() or (m[1] if m else ''); a=ESAD.get(a,a)
            if a not in tr: yok[a[:30]]+=1; continue
            q=kit(k)
            if q['g']:
                for u in tr[a]: G[u][int(T[t][:4])][q['g'],q['k'],q['s'],q['d'],q['i'],q['oz']]+=1
    AC=lambda e:f'{e} '+("men's national soccer team" if e in('United States','Canada','Australia') else 'national soccer team' if e=='South Africa' else 'national football team')
    if 'ulke' in sys.argv: F.cek('ulke.json',[AC(e) for e in tr])
    UL=F.oku('ulke.json',{})
    for e,W in tr.items():
        v=UL.get(AC(e))
        if v:
            h,d=ayir(v)
            for u in W:
                if 2026 not in G[u]:
                    for q,n in((h,2),(d,1)):
                        if q and q['g']: G[u][2026][q['g'],q['k'],q['s'],q['d'],q['i'],q['oz']]+=n
    R={}; MT=metinkim()
    for u in U:
        mt=next((MT[AC(e)][0] for e in tr if u in tr[e] and AC(e) in MT),''); mt=MDUZ.get(re.sub(r' [A-Z]{3}$','',u),mt).split('@')[0]; mr=mt[1:2]; mt=mt[:1]; k=KM.get(re.sub(r' [A-Z]{3}$','',u)) or KM.get(u); O=[]; Y=G.get(u,{}); top=collections.Counter(x[0] for c in Y.values() for x in c.elements())
        if not k:
            if not top: continue
            g=top.most_common(1)[0][0]; n=sum(top.values())
            for q in map(kit,UL.get(AC(next(e for e in tr if u in tr[e]))) or []):      # takimin sayfasindaki ic saha formasi turnuvalarda da yeterince giyildiyse renk odur
                if q['g'] and re.search(r'h\w?$',(q.get('b') or '').lower()) and sum(c for x,c in top.items() if yk(x,q['g']))>=n*(.35 if q['g']=='B' else .15): g=max((x for x in top if yk(x,q['g'])),key=lambda x:top[x]); break
            i=collections.Counter(z for c in Y.values() for x in c.elements() for z in(x[4],x[1],x[2]) if z and z!=g).most_common(1); k=[g,i[0][0] if i else('S' if g=='B' else 'B'),'','']
        for y in sorted(Y):
            c=Y[y]; ic=[x for x,_ in c.most_common() if yk(x[0],k[0])]; ds=[x for x,_ in c.most_common() if not yk(x[0],k[0])]; h=ic[0] if ic else (k[0],'',k[3],'','',False); d=ds[0] if ds else None
            if not h[3]: v=next((x for x in ic if x[3] and yk(x[0],h[0])),None); h=(h[0],h[1],h[2],v[3],v[4],h[5]) if v else h      # ayni formanin desenini adi yazan baska macin kutusu verir
            i=h[4] or h[1] or k[1]; i=i if i!=k[0] else k[1] if k[1]!=k[0] else('B' if k[0]!='B' else 'S'); ds_=k[2] or h[3] or(mt if h[5] or u in MDUZ else '') or('k' if h[1] and h[0]!='B' and not yk(h[1],h[0]) else ''); i=mr if mr and ds_==mt and not h[3] else k[1] if k[2] or ds_==mt and mt and not h[3] and k[1]!=k[0] else i
            O.append((y,k[0]+i+(ds_ or '-')+(h[2] or k[3] or('B' if k[0]!='B' else 'S'))+((d[0]+(d[4] if d[4] and d[4]!=d[0] else d[1] if d[1] else (k[0] if k[0]!=d[0] else k[1]))+(d[3] or('k' if d[1] and d[0]!='B' and not yk(d[1],d[0]) else '-'))+(d[2] or d[0])) if d else '----')))
        if not O: O=[(2026,k[0]+k[1]+(k[2] or '-')+(k[3] or('B' if k[0]!='B' else 'S'))+'----')]
        P=[]
        for y,x in O:
            if P and P[-1][1]==x: P[-1][2]=y
            else: P.append([y,x,y])
        R[u]=''.join(f'{y%100:02}{b%100:02}{x}' for y,x,b in P)
    print('milli',len(R),'turnuvadan',sum(1 for u in U if u in G),'/',len(U),'eslesmeyen baslik',yok.most_common(25),'YOK',[u for u in U if u not in R]); return R
if __name__=='__main__':
    R,bos,N=kur(); R.update(milliler(kimlik())); print(dict(N)); print('BOS',len(bos),', '.join(bos)[:3000])
    if 'yaz' in sys.argv:
        m=json.dumps(R,ensure_ascii=False,separators=(',',':')); b=json.dumps({k:'#'+v for k,v in PAL.items()},separators=(',',':'))
        (D/'oyun/forma.js').write_text("'use strict';\n/* Takimlarin yil yil ic saha ve deplasman formalari (araclar/forma_verisi.py). Kaynak: Vikipedi sezon sayfalari */\nconst FBOYA="+b+',\nYFORMA='+m+';\n','utf-8',newline='\n'); print((D/'oyun/forma.js').stat().st_size); X=[x for v in R.values() for x in re.findall('.{12}',v)]; assert all(len(v)%12==0 for v in R.values()); print('ic',collections.Counter(x[6] for x in X),'dep',collections.Counter(x[10] for x in X))
    for u in sys.argv[1:]:
        if u in R: print(u,re.findall(r'(\d\d)(\d\d)(.{4})(.{4})',R[u]))
