"""Futbolcularin Vikipedi sayfalarini (CC BY-SA 4.0) 50'ser 50'ser indirir -> veri/viki/<dil>/<no>.json.gz. Kaldigi yerden surer.
Kullanim: viki_indir.py liste  (futbolcu kutusu olan butun en sayfalari) | viki_indir.py sayfa [en|diger]"""
import json,gzip,http.client,urllib.parse,pathlib,sys,time,collections,threading,queue
KOK=pathlib.Path(__file__).resolve().parent.parent; T=KOK/'veri/toplu'; V=KOK/'veri/viki'; V.mkdir(exist_ok=True)
UA={'User-Agent':'FootballDataCheck/0.1 (generic client)','Accept-Encoding':'gzip','Content-Type':'application/x-www-form-urlencoded'}
yerel=threading.local(); dur=[0.0]
def api(dil,**k):
    b=urllib.parse.urlencode(dict(k,format='json',formatversion=2,maxlag=5)).encode()
    for n in range(12):
        time.sleep(max(0,dur[0]-time.time()))
        try:
            c=getattr(yerel,'c',None)
            if not c or yerel.d!=dil: yerel.c=c=http.client.HTTPSConnection(f'{dil}.wikipedia.org',timeout=90); yerel.d=dil
            c.request('POST','/w/api.php',b,UA); r=c.getresponse(); h=r.read()
            if r.status in(429,503): w=int(r.getheader('Retry-After') or 5); dur[0]=time.time()+w+1; print('bekle',r.status,w,flush=True); continue
            if r.status!=200: raise OSError(r.status)
            d=json.loads(gzip.decompress(h) if r.getheader('Content-Encoding')=='gzip' else h)
            if 'error' in d:
                if d['error']['code']=='maxlag': time.sleep(5); continue
                raise OSError(d['error'])
            return d
        except (OSError,http.client.HTTPException,ValueError) as e: yerel.c=None; print('tekrar',dil,repr(e)[:150],flush=True); time.sleep(2+3*n)
    raise SystemExit('api yanit vermiyor')
def liste():
    s={}; k={}
    while 1:
        d=api('en',action='query',generator='embeddedin',geititle='Template:Infobox football biography',geinamespace=0,geilimit=500,prop='pageprops',ppprop='wikibase_item',**k)
        for p in d.get('query',{}).get('pages',[]): s[p['title']]=p.get('pageprops',{}).get('wikibase_item') or s.get(p['title'])
        k=d.get('continue')
        if len(s)%5000<500: print(len(s),flush=True)
        if not k: break
    (T/'viki_kutu.json').write_text(json.dumps(s,ensure_ascii=False),'utf-8'); print('BITTI',len(s),sum(v is None for v in s.values()))
ONCE='tr de it es fr pt nl pl ru uk ar sv cs da no hu'.split()
def sayfalar(ne):
    M={}
    for dil in ['en']+ONCE:
        f=T/('makale.tsv' if dil=='en' else f'makale_{dil}.tsv'); M[dil]={}
        for l in list(open(f,encoding='utf-8'))[1:]:
            a,b=l.rstrip('\n').split('\t'); M[dil][a.split('/')[-1][:-1]]=urllib.parse.unquote(b[1:-1].split('/wiki/')[1]).replace('_',' ')
    if ne=='en':
        t=set(M['en'].values()); f=T/'viki_kutu.json'
        if f.exists(): t|=set(json.loads(f.read_text('utf-8')))
        return {'en':t}
    R=collections.defaultdict(set); n=collections.Counter()
    for dil in ONCE:                                   # en sayfasi olmayanlar: en cok 2 dil. Turkce sayfa her zaman
        for q,t in M[dil].items():
            if dil=='tr' or q not in M['en'] and n[q]<2: R[dil].add(t); n[q]+=1
    return R
def indir(ne):
    q=queue.Queue(); top=0
    for dil,ts in sayfalar(ne).items():
        d=V/dil; d.mkdir(exist_ok=True); var=set(); sira=0
        for f in d.glob('*.json.gz'):
            sira=max(sira,int(f.name.split('.')[0])+1)
            with gzip.open(f,'rt',encoding='utf-8') as g: var|={x[0] for x in json.load(g)}
        ts=sorted(ts-var); top+=len(ts); print(dil,'kalan',len(ts),'var',len(var),flush=True)
        for i in range(0,len(ts),50): q.put((dil,sira+i//50,ts[i:i+50]))
    say=[0]; bas=time.time()
    def is_():
        while 1:
            try: dil,no,ts=q.get_nowait()
            except queue.Empty: return
            S={}; Q={}; k={}
            while 1:
                d=api(dil,action='query',prop='revisions|pageprops',ppprop='wikibase_item',rvprop='content',rvslots='main',titles='|'.join(ts),**k)
                for p in d.get('query',{}).get('pages',[]):
                    if p.get('revisions'): S[p['title']]=p['revisions'][0]['slots']['main'].get('content','')
                    if p.get('pageprops'): Q[p['title']]=p['pageprops'].get('wikibase_item')
                k=d.get('continue')
                if not k: break
            o=[[t,Q.get(t),x] for t,x in S.items()]+[[t,None,''] for t in ts if t not in S]
            f=V/dil/f'{no:05}.json.gz'; g=f.with_suffix('.yarim'); g.write_bytes(gzip.compress(json.dumps(o,ensure_ascii=False).encode(),5)); g.replace(f)
            say[0]+=len(ts)
            if say[0]//50%40==0: print(f'{say[0]}/{top} {say[0]/(time.time()-bas):.0f} sayfa/sn',flush=True)
    th=[threading.Thread(target=is_) for _ in range(2)]; [t.start() for t in th]; [t.join() for t in th]
    print('BITTI',say[0],'/',top,flush=True)
if __name__=='__main__': liste() if sys.argv[1]=='liste' else indir(sys.argv[2])
