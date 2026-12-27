"""Takimlarin o yilki ic saha ve deplasman formalari, en.wikipedia sezon ve kulup sayfalarindan (CC BY-SA 4.0). Yalnizca renk ve desen adi saklanir -> veri/forma_ham/
forma_cek.py liste | sezon | kulup  | metin | milli   (kaldigi yerden surer, istekler arasinda bekler)"""
import json,gzip,re,time,pathlib,sys,urllib.request,urllib.parse,urllib.error,unicodedata,collections
D=pathlib.Path(__file__).resolve().parent.parent; K=D if (D/'veri/toplu').exists() else D.parent; H=K/'veri/forma_ham'; H.mkdir(parents=True,exist_ok=True)
UA={'User-Agent':'FootballDataCheck/0.1 (generic client)','Accept-Encoding':'gzip','Content-Type':'application/x-www-form-urlencoded'}
def api(**k):
    b=urllib.parse.urlencode(dict(k,format='json',formatversion=2,maxlag=5)).encode()
    for n in range(12):
        time.sleep(1.2)
        try:
            with urllib.request.urlopen(urllib.request.Request('https://en.wikipedia.org/w/api.php',b,UA),timeout=90) as r: x=r.read(); d=json.loads(gzip.decompress(x) if r.headers.get('Content-Encoding')=='gzip' else x)
            if 'error' in d: time.sleep(6); continue
            return d
        except urllib.error.HTTPError as e: w=int(e.headers.get('Retry-After') or 15)+2; print('bekle',e.code,w,flush=True); time.sleep(w)
        except (OSError,ValueError) as e: print('tekrar',repr(e)[:80],flush=True); time.sleep(5+5*n)
    raise SystemExit('api yanit vermiyor')
ALAN='pattern_b|pattern_la|pattern_sh|leftarm|body|shorts|title'
def kutular(t):
    """Sayfadaki formalar sirayla: [{b desen, l kol deseni, k kol, g govde, s sort, sd sort deseni, a baslik}]. Kutu icinde 1,2,3 ya da ayri ayri {{Football kit}}"""
    t=re.sub(r'<!--.*?-->','',t,flags=re.S); O=[]
    M={'pattern_b':'b','pattern_la':'l','leftarm':'k','body':'g','shorts':'s','pattern_sh':'sd','title':'a'}
    N={}
    for a,n,v in re.findall(r'\|\s*('+ALAN+r')([1-4])\s*=[ \t]*([^\|\n}]*)',t):
        N.setdefault(n,{}).setdefault(M[a],v.strip().lstrip('#'))
    O+=[N[n] for n in sorted(N) if N[n].get('g')]
    for x in re.finditer(r'\{\{\s*football[ _]kit\s*(?=[|\n])',t,re.I):
        i=x.end(); d=2; j=i
        while j<len(t) and d>0: d+=(t[j]=='{')-(t[j]=='}'); j+=1
        y={M[a]:v.strip().lstrip('#') for a,v in re.findall(r'\|\s*('+ALAN+r')\s*=[ \t]*((?:\[\[[^\]]*\]\]|\{\{[^}]*\}\}|[^\|\n}])*)',t[i:j])}
        if y.get('g'): y['y']=1; O.append(y)
    return O
def sayfa(T):
    """Istenen basliklar -> (metin, asil baslik)"""
    q={}; m={}; k={}
    while 1:
        d=api(action='query',prop='revisions',rvprop='content',rvslots='main',redirects=1,titles='|'.join(T),**k); u=d.get('query',{})
        for a in('normalized','redirects'):
            for x in u.get(a,[]): m[x['from']]=x['to']
        for p in u.get('pages',[]):
            if p.get('revisions'): q[p['title']]=p['revisions'][0]['slots']['main'].get('content','')
        k=d.get('continue')
        if not k: break
    o={}
    for t in T:
        a=t
        for _ in range(3): a=m.get(a,a)
        if a in q: o[t]=(q[a],a)
    return o
yaz=lambda f,v:(H/f).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')),'utf-8')
oku=lambda f,v=None:json.loads((H/f).read_text('utf-8')) if (H/f).exists() else v
def cek(f,T):
    E=oku(f,{}); T=[t for t in dict.fromkeys(T) if t not in E]; print(len(T),'sayfa kaldi',flush=True)
    for i in range(0,len(T),50):
        B=T[i:i+50]; o=sayfa(B)
        for t in B: E[t]=kutular(o[t][0]) if t in o else None
        if i//50%5==4 or i+50>=len(T): yaz(f,E); print(i+len(B),sum(1 for v in E.values() if v),flush=True)
def liste():
    S=[]
    for s in('Template:Infobox football club season',):
        k={}
        while 1:
            d=api(action='query',list='embeddedin',eititle=s,einamespace=0,eilimit=500,**k); S+=[x['title'] for x in d['query']['embeddedin']]; k=d.get('continue')
            if not k: break
    yaz('liste.json',sorted(set(S))); print(len(set(S)))
LG=lambda:json.loads((D/'veri/ligler.json').read_text('utf-8'))
def sade(s):
    s=unicodedata.normalize('NFD',re.sub(r' \(.*\)$','',s)).encode('ascii','ignore').decode().lower().replace('&','and'); s=re.sub(r'[.\']','',s)
    return ' '.join(w for w in re.split(r'[^a-z0-9]+',s) if w and w not in('fc','ac','sc','cf','afc','sk','jk','fk','as','ss','cd','ud','rcd','sv','bk','if','ssc','us','football','club','nk','hnk','rc','sd','bc','kv','the','de','fotboll','calcio','clube','futebol','foot','ball','regatas','esportiva','sociedade','1898','1912','1919','1914'))
# Sayfasi baska adla acilanlar (ligdeki ad -> sezon sayfalarindaki ad)
ES={'Djurgårdens IF Fotboll':'Djurgårdens IF','Bologna F.C.':'Bologna FC 1909','Sociedade Esportiva Palmeiras':'SE Palmeiras','Clube de Regatas Vasco da Gama':'CR Vasco da Gama','Club de Regatas Vasco da Gama':'CR Vasco da Gama','Clube de Regatas do Flamengo':'CR Flamengo','Clube de Regatas Flamengo':'CR Flamengo','Orient F.C.':'Leyton Orient F.C.','Getafe Deportivo':'Getafe CF','FSV Mainz 05':'1. FSV Mainz 05','Odense BK':'Odense Boldklub','Unione Sportiva Città di Palermo':'US Città di Palermo','SpVgg Fürth':'SpVgg Greuther Fürth','Jahn Regensburg':'SSV Jahn Regensburg','AS Nancy':'AS Nancy Lorraine','S.S.D. Piacenza Calcio 1919':'Piacenza Calcio','Cambuur Leeuwarden':'SC Cambuur','Troyes AC':'ES Troyes AC','FC Zwolle':'PEC Zwolle','SC Internacional':'Sport Club Internacional','Al-Shabab Riyadh':'Al-Shabab FC','FC Sochaux':'FC Sochaux-Montbéliard','Stade Brestois':'Stade Brestois 29','K. Sint-Truidense V.V.':'Sint-Truidense VV','Antwerp FC':'Royal Antwerp FC','Y.R. K.V. Mechelen':'KV Mechelen','K.R.C. Mechelen':'','A.C. Monza Brianza 1912':'AC Monza','Salernitana Sport':'US Salernitana 1919','Clermont Foot 63':'Clermont Foot','FK Jablonec 97':'FK Jablonec','PFC Oleksandriya':'FC Oleksandriya','FK Željezničar Sarajevo':'FK Željezničar','CFM Universitatea Cluj':'FC Universitatea Cluj','Peterborough United F. C.':'Peterborough United F.C.','Universidad de Las Palmas CF':''}
def eslesme():
    """{baslik: [(kimlik, yil)]}. Kulubun butun yillarda gectigi adlar her yil denenir"""
    A={}; L=LG(); AD=collections.defaultdict(collections.Counter)
    for t in oku('liste.json'):
        m=re.match(r'^(\d{4})(?:[–-](\d{2,4}))? (.+?) season$',t)
        if m: A.setdefault((sade(m[3]),int(m[1])),[]).append((t,m[3]))
    for Y in L.values():
        for tk in Y.values():
            for q,a in tk: AD[q or 'N:'+a][a]+=1
    R={}
    for l,Y in L.items():
        for y,tk in Y.items():
            for q,a in tk:
                k=q or 'N:'+a; t=None
                for b in [a]+[x for x,_ in AD[k].most_common() if x!=a]:
                    for x in dict.fromkeys((b,ES.get(b,''))):
                        c=A.get((sade(x),int(y))) if x else None
                        if c: t=next((t for t,z in c if z==re.sub(r' \(.*\)$','',x)),c[0][0] if len(c)==1 else None)
                        if t: break
                    if t: break
                if t and (k,int(y)) not in R.setdefault(t,[]): R[t].append((k,int(y)))
    return R
TUR={'Dünya Kupası':'{} FIFA World Cup','Avrupa Şampiyonası':'UEFA Euro {}','Copa América':'{} Copa América','Afrika Uluslar Kupası':'{} Africa Cup of Nations','Asya Kupası':'{} AFC Asian Cup'}
SEKIL=r'strip(?:e|ed|es)\b|hoop|halves|half[- ]and[- ]half|quarter(?:s|ed)\b|sash|diagonal|\bbands?\b|chevron|\bV\b|che(?:ck|qu)|sleeves'
def metin():
    """Kulup ve milli takim sayfalarinda formanin seklini anlatan cumleler -> metin.json {baslik: [cumle]}. Desen adi takima ozel olan yillarin sekli buradan okunur"""
    E=oku('metin.json',{}); T=[t for t in dict.fromkeys(list(oku('kulup.json'))+list(oku('ulke.json',{}))) if t not in E]; print(len(T),'sayfa kaldi',flush=True)
    for i in range(0,len(T),50):
        o=sayfa(T[i:i+50])
        for t in T[i:i+50]:
            x=re.sub(r'<!--.*?-->|<ref[^>]*/>|<ref.*?</ref>|\[\[(?:File|Image):[^\n]*','',o[t][0] if t in o else '',flags=re.S)
            for _ in range(4): x=re.sub(r'\{\{[^{}]*\}\}|\{\|[^{}]*\|\}','',x,flags=re.S)
            x=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]',r'\1',x); x=re.sub(r"'{2,}",'',x)
            E[t]=[c.strip()[:320] for c in re.split(r'(?<=[.!?])\s+|\n+',x) if re.search(SEKIL,c) and re.search(r'shirt|jersey|kit\b|kits\b|colou?r|uniform|strip\b|wear|wore|worn|playing in',c)][:14]
        yaz('metin.json',E); print(i+50,sum(1 for v in E.values() if v),flush=True)
def milli():
    """Turnuvalarin grup, eleme ve final sayfalarindaki mac formalari -> milli.json {baslik: kutular}"""
    A={}
    for t in json.loads((D/'veri/turnuvalar.json').read_text('utf-8')):
        y,n=t.split(' ',1)
        if int(y)>=1975: A[TUR[n].format(y)]=t
    B={}; L=list(A)
    for i in range(0,len(L),50):
        k={}
        while 1:
            d=api(action='query',prop='links',titles='|'.join(L[i:i+50]),redirects=1,plnamespace=0,pllimit=500,**k); m={x['to']:x['from'] for x in d['query'].get('redirects',[])}
            for p in d['query']['pages']:
                a=p['title']; b=m.get(a,a); y=re.search(r'\d{4}',a)
                for x in p.get('links',[]):
                    if y and y[0] in x['title'] and re.search(r'(Group|Pool|knockout|[Ff]inal|third place|second round)',x['title']) and not re.search(r'qualif|squad|Women|U-\d|under',x['title']) and (x['title'].startswith(a) or x['title'].startswith(b)): B[x['title']]=A.get(b) or A.get(a)
            k=d.get('continue')
            if not k: break
    for b,t in list(A.items()): B[b]=t
    yaz('milli_liste.json',B); cek('milli.json',sorted(B))
if __name__=='__main__':
    i=sys.argv[1]
    if i=='liste': liste()
    if i=='eslesme': e=eslesme(); print(len(e),'sayfa',sum(map(len,e.values())),'kulup-sezon'); 
    if i=='sezon': cek('sezon.json',sorted(eslesme()))
    if i=='kulup': cek('kulup.json',sorted({a for Y in LG().values() for tk in Y.values() for _,a in tk if a}))
    if i=='metin': metin()
    if i=='milli': milli()
