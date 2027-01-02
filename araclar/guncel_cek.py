"""Suren sezonun kulup kadrolari: Ingilizce Vikipedi kulup sayfalarindaki guncel kadro (CC BY-SA 4.0) -> ../veri/guncel_ham/ (depoya girmez)
guncel_cek.py kulup   veri/ligler.json'daki son sezonun kulup sayfalari
guncel_cek.py kisi    kadrolarda baglantisi olan oyuncularin Vikidata kimligi, kimligi bizde olmayanlarin bilgisi. Kaldigi yerden surer."""
import json,re,sys,time,gzip,pathlib,urllib.request,urllib.parse,urllib.error
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'; H=K.parent/'veri/guncel_ham'; H.mkdir(parents=True,exist_ok=True); YIL='2026'
UA={'User-Agent':'FootballDataCheck/0.1 (generic client)','Accept-Encoding':'gzip'}; dur=[0.0]
def api(h,**k):
    b=urllib.parse.urlencode(dict(k,format='json',formatversion=2)).encode()
    for n in range(9):
        time.sleep(max(0,dur[0]-time.time()))
        try:
            r=urllib.request.urlopen(urllib.request.Request(f'https://{h}/w/api.php',b,UA),timeout=60); d=r.read(); return json.loads(gzip.decompress(d) if r.headers.get('Content-Encoding')=='gzip' else d)
        except urllib.error.HTTPError as e:
            w=int(e.headers.get('Retry-After') or 5); dur[0]=time.time()+w+1; print('bekle',e.code,w,flush=True)
        except (OSError,ValueError) as e: print('tekrar',repr(e)[:90],flush=True); time.sleep(3+3*n)
    raise SystemExit('yanit yok')
P=lambda x,n:[x[i:i+n] for i in range(0,len(x),n)]
oku=lambda a:json.loads((H/a).read_text('utf-8')) if (H/a).exists() else {}
yaz=lambda a,d:(H/a).write_text(json.dumps(d,ensure_ascii=False),'utf-8')
def baslik(ad,adlar,prop,kaydet,**k):   # yonlendirmeler ve yazim duzeltmeleri izlenir. Tek sira, aralikli: sunucu hiz siniri koyuyor
    for n,p in enumerate(P(adlar,ad)):
        d=api('en.wikipedia.org',action='query',titles='|'.join(p),redirects=1,prop=prop,maxlag=5,**k).get('query',{}); N={x['from']:x['to'] for a in ('normalized','redirects') for x in d.get(a,())}; S={x['title']:x for x in d.get('pages',())}; o={}
        for t in p:
            u=t
            for _ in range(3): u=N.get(u,u)
            o[t]=S.get(u) or {}
        kaydet(o); time.sleep(1.2)
        if n%10==0: print(n*ad,'/',len(adlar),flush=True)
if __name__=='__main__':
    if sys.argv[1]=='kulup':
        Q=sorted({q for v in json.loads((V/'ligler.json').read_text('utf-8')).values() for q,_ in v.get(YIL,()) if q}); SL=oku('baslik.json'); yok=[q for q in Q if q not in SL]
        for p in P(yok,50):
            for q,e in api('www.wikidata.org',action='wbgetentities',ids='|'.join(p),props='sitelinks')['entities'].items(): SL[q]={k[:-4]:v['title'] for k,v in e.get('sitelinks',{}).items() if re.fullmatch('(en|de|fr|es|it|pt|nl|pl|cs|ro|sr|hr|uk|ru|tr|sv|no|da|el)wiki',k)}
            yaz('baslik.json',SL); time.sleep(1.2)
        S=oku('kulup.json'); A=[SL[q]['en'] for q in Q if 'en' in SL.get(q,{}) and SL[q]['en'] not in S]
        def kay(o):
            for t,x in o.items():
                if x.get('revisions'): S[t]=[x['revisions'][0]['timestamp'][:10],x['revisions'][0]['slots']['main']['content']]
            yaz('kulup.json',S)
        baslik(20,A,'revisions',kay,rvprop='content|timestamp',rvslots='main')
        print('kulup',len(Q),'en sayfasi',len(S),'en yok',[q for q in Q if 'en' not in SL.get(q,{})])
    if sys.argv[1]=='kisi':
        sys.path.insert(0,str(K/'araclar')); from guncel_ayik import ayikla
        A=sorted({x[2] for _,s in oku('kulup.json').values() for x in ayikla(s)[0] if x[2] and x[2][0]!=':'}); Q=oku('kimlik.json')
        def kay(o): Q.update({t:x.get('pageprops',{}).get('wikibase_item','') for t,x in o.items()}); yaz('kimlik.json',Q)
        baslik(50,[a for a in A if a not in Q],'pageprops',kay,ppprop='wikibase_item')
        var=set()
        for f in (V/'oyuncular').glob('*.gz'): var|=json.loads(gzip.decompress(f.read_bytes())).keys()
        S=oku('kisi.json'); B=[a for a in A if Q.get(a) and Q[a] not in var and a not in S]; print('baslik',len(A),'kimligi yok',sum(not Q.get(a) for a in A),'bizde yok',len(B),flush=True)
        def kay2(o):
            S.update({t:x['revisions'][0]['slots']['main']['content'] for t,x in o.items() if x.get('revisions')}); yaz('kisi.json',S)
        baslik(40,B,'revisions',kay2,rvprop='content',rvslots='main'); print('bitti',len(S))
    if sys.argv[1]=='takim':   # yeni oyuncularin eski kulupleri: sayfa basligi -> kimlik
        sys.path.insert(0,str(K/'araclar')); from viki_ayikla import sayfa
        A=set()
        for x in oku('kisi.json').values():
            o=sayfa(x)
            if o: A|={k[2] for k in o['kul']+o['mil'] if k[2]}
        Q=oku('takim.json')
        def kay3(o): Q.update({t:x.get('pageprops',{}).get('wikibase_item','') for t,x in o.items()}); yaz('takim.json',Q)
        baslik(50,sorted(a for a in A if a not in Q),'pageprops',kay3,ppprop='wikibase_item'); print('bitti',len(A),sum(not v for v in Q.values()))
    if sys.argv[1]=='gecmis':   # sayfasi olmayan oyuncular icin: ayni kulubun 6 hafta onceki listesi. Uydurma ekleme bu kadar durmaz
        sys.path.insert(0,str(K/'araclar')); from guncel_ayik import ayikla
        Q=oku('kimlik.json'); G=oku('gecmis.json'); A=[t for t,(z,s) in oku('kulup.json').items() if t not in G and any(not Q.get(x[2]) for x in ayikla(s)[0])]
        for n,t in enumerate(A):
            r=(api('en.wikipedia.org',action='query',titles=t,redirects=1,prop='revisions',rvprop='content|timestamp',rvslots='main',rvlimit=1,rvstart=sys.argv[2]+'T00:00:00Z',maxlag=5).get('query',{}).get('pages') or [{}])[0].get('revisions')
            if r: G[t]=[r[0]['timestamp'][:10],[[x[0],x[1]] for x in ayikla(r[0]['slots']['main']['content'])[0]]]
            if n%20==0 or n==len(A)-1: yaz('gecmis.json',G); print(n,'/',len(A),flush=True)
            time.sleep(.6)
        print('bitti',len(G))
