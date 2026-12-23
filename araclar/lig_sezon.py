"""1975'ten bugune 6 ligin her sezonundaki takimlar ve gercek siralama, en.wikipedia sezon sayfalarindan (CC BY-SA 4.0) -> veri/ligler.json
{ 'TR': { '1999': [[Q-kimlik, sayfa adi], ...] } }  (yil: sezonun basladigi yil). Indirilenler veri/lig_ham/ altinda kalir, yeniden cekilmez."""
import urllib.error,json,gzip,re,html,time,pathlib,urllib.request,urllib.parse,sys
K=pathlib.Path(__file__).resolve().parent.parent; K=K if (K/'veri/toplu').exists() else K.parent; H=K/'veri/lig_ham'; H.mkdir(parents=True,exist_ok=True)
UA={'User-Agent':'FootballDataCheck/0.1 (generic client)','Accept-Encoding':'gzip'}
def api(**k):
    u='https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode(dict(k,format='json',formatversion=2,maxlag=5))
    for n in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60) as r: b=r.read(); d=json.loads(gzip.decompress(b) if r.headers.get('Content-Encoding')=='gzip' else b)
            if d.get('error',{}).get('code')=='maxlag': time.sleep(5); continue
            return d
        except urllib.error.HTTPError as e: w=int(e.headers.get('Retry-After') or 5)+1; print('bekle',e.code,w,flush=True); time.sleep(w)
        except OSError as e: time.sleep(3+4*n)
    raise SystemExit('api yanit vermiyor')
s=lambda y:f'{y}–{(y+1)%100:02}' if y!=1999 else '1999–2000'
AD={'TR':lambda y:[f'{s(y)} Süper Lig',f'{s(y)} 1.Lig',f'{s(y)} Turkish First Football League',f'{s(y)} Turkish 1.Lig'],
 'EN':lambda y:[f'{s(y)} Football League First Division' if y<1992 else f'{s(y)} FA Premier League',f'{s(y)} Premier League',f'{s(y)} Football League'][:2 if y>=1992 else 1]+([f'{s(y)} Football League'] if y<1992 else []),
 'ES':lambda y:[f'{s(y)} La Liga'],'IT':lambda y:[f'{s(y)} Serie A'],'DE':lambda y:[f'{s(y)} Bundesliga'],
 'FR':lambda y:[f'{s(y)} Ligue 1',f'{s(y)} French Division 1',f'{s(y)} Division 1',f'{s(y)} French Division 1 season']}
# Diger ligler. TAKVIM: sezonu tek takvim yilinda oynanan yillar. Baslangic yillari BAS'ta; olmayan yil bos kalir
t=lambda *a:(lambda y:[f'{s(y)} {n}' for n in a])
def tk_(takvim,*a): return lambda y:[(f'{y} {n}' if takvim(y) else f'{s(y)} {n}') for n in a]
TAKVIM={'SE':lambda y:True,'NO':lambda y:True,'DK':lambda y:y<1991,'RU':lambda y:y<2011,'BR':lambda y:True}
AD2={'NL':t('Eredivisie'),'PT':t('Primeira Divisão','Primeira Liga'),'BE':t('Belgian First Division','Belgian First Division A','Belgian Pro League'),
 'SC':t('Scottish Premier Division','Scottish Premier League','Scottish Premiership'),'GR':t('Alpha Ethniki','Super League Greece'),'CH':t('Nationalliga A','Swiss Super League'),
 'AT':t('Austrian Football Bundesliga'),'SE':tk_(TAKVIM['SE'],'Allsvenskan'),'NO':lambda y:tk_(TAKVIM['NO'],*(['Norwegian First Division'] if y<1990 else ['Tippeligaen','Eliteserien','Norwegian Premier League']))(y),
 'DK':lambda y:tk_(TAKVIM['DK'],'Danish 1st Division' if y<1991 else 'Danish Superliga')(y),'PL':t('Ekstraklasa'),'CZ':t('Czechoslovak First League','Czech First League'),'RO':lambda y:tk_(lambda y:False,'Divizia A' if y<2006 else 'Liga I')(y),
 'RS':t('Yugoslav First League','First League of FR Yugoslavia','First League of Serbia and Montenegro','Serbian SuperLiga'),'HR':lambda y:tk_(lambda y:False,*(['Croatian First Football League','Croatian First League'] if y<2022 else ['Croatian Football League']))(y),
 'RU':tk_(TAKVIM['RU'],'Soviet Top League','Russian Top League','Russian Top Division','Russian Premier League'),'UA':t('Ukrainian Premier League','Vyshcha Liha','Ukrainian Top League'),
 'D2':t('2. Bundesliga'),'D3':t('3. Liga'),'BR':tk_(TAKVIM['BR'],'Campeonato Brasileiro Série A'),'SA':t('Saudi Pro League','Saudi Professional League','Saudi Premier League')}
BAS={'D2':1981,'D3':2008,'BR':2003,'UA':1992,'HR':1992}
def sayfalar(ad):
    """Vikimetin, 50'ser 50'ser; diskte saklanir. {istenen ad: metin}"""
    f=H/'metin.json.gz'; M=json.loads(gzip.decompress(f.read_bytes())) if f.exists() else {}
    e=[a for a in dict.fromkeys(ad) if a not in M]
    for i in range(0,len(e),50):
        g=e[i:i+50]; X={}; y={}; k={}
        while 1:
            d=api(action='query',titles='|'.join(g),redirects=1,prop='revisions',rvprop='content',rvslots='main',**k)
            for z in ('normalized','redirects'):
                for r in d['query'].get(z,[]): y[r['from']]=r['to']
            for p in d['query'].get('pages',[]):
                if p.get('revisions'): X[p['title']]=p['revisions'][0]['slots']['main']['content']
            k=d.get('continue')
            if not k: break
            time.sleep(1)
        for a in g:
            t=a
            while t in y: t=y[t]
            M[a]=X.get(t,'')
        f.write_bytes(gzip.compress(json.dumps(M,ensure_ascii=False).encode())); print(i+len(g),'/',len(e),flush=True); time.sleep(1)
    return M
BAG=re.compile(r'\[\[([^\]\|#]+)(?:#[^\]\|]*)?(?:\|([^\]]*))?\]\]')
def baglar(q):
    for a,b in BAG.findall(q):
        a=a.replace('_',' ').strip()
        if a and ':' not in a and not re.match(r'\d{4}',a) and not re.search(r'\b(Cup|League|Liga|Serie|Division|Bundesliga|promotion|relegation)\b',a): yield a[0].upper()+a[1:]
def tablo(x,ham=False,hepsi=False,ilk=False):
    """Puan durumundaki takimlar, sirasiyla"""
    if not ham and (v:=tablo(x,True,hepsi,ilk)): return v
    x=re.sub(r'<!--[^\n]*?-->' if ham else r'<!--.*?-->|<ref[^>]*/>|<ref[^>/]*>.*?</ref>','',x,flags=re.S); A=[]
    for m in re.finditer(r'\{\{\s*#invoke:\s*[Ss]ports table',x):   # yeni bicim
        d=0; i=m.start()
        for q in re.finditer(r'\{\{|\}\}',x[i:]):
            d+=1 if q[0]=='{{' else -1
            if not d: break
        b=x[i:i+q.end()]; ad={k:next(baglar(v),None) for k,v in re.findall(r'\|\s*name_(\w+)\s*=\s*([^\n]*)',b)}
        sr=[k for _,k in sorted((int(n),k) for n,k in re.findall(r'\|\s*team(\d+)\s*=\s*(\w+)',b))]
        if not sr:
            o=re.search(r'\|\s*team_order\s*=\s*([^|\n]+)',b); sr=[k.strip() for k in o[1].split(',')] if o else []
        if not sr and 'auto_generate_standings' in b:   # suren sezon: sira mac sonuclarindan hesaplanir
            pn={k:[0,0,0,0] for k in ad}
            for h,k,g1,g2 in re.findall(r'\|\s*match_([^\W_]+)_([^\W_]+)\s*=[^|\n\d]*(?:\[\S+\s+)?(\d+)\s*[–-]\s*(\d+)',re.sub(r'\[\[[^\]|]*\|([^\]]*)\]\]',r'\1',b)):
                if h in pn and k in pn:
                    g1,g2=int(g1),int(g2)
                    for t_,x_,y_ in ((h,g1,g2),(k,g2,g1)): pn[t_][0]+=3 if x_>y_ else int(x_==y_); pn[t_][1]+=x_-y_; pn[t_][2]+=x_; pn[t_][3]+=1
            for k,q_ in re.findall(r'\|\s*adjust_points_(\w+)\s*=\s*[−-](\d+)',b):
                if k in pn: pn[k][0]-=int(q_)
            sr=sorted(pn,key=lambda k:[-v for v in pn[k][:3]])
        A.append([ad[k] for k in sr if ad.get(k)])
    for b in re.findall(r'(?:\{\{\s*[Ff]b cl\d? team.*?\}\}\s*)+',x,re.S): A.append([n for q in re.split(r'\{\{\s*[Ff]b cl\d? team',b) for n in list(baglar(q))[:1]])
    for b in re.findall(r'\{\|.*?\n\|\}',x,re.S):   # duz tablo
        if not re.search(r'\b(Pts|Points|P(?:oin)?ts)\b',b[:1500]) or not re.search(r'\b(W|Won|Wins)\b',b[:1500]): continue
        A.append(list(dict.fromkeys(n for q in re.split(r'\n\|-',b)[1:] for n in list(baglar(q))[:1])))
    A=[list(dict.fromkeys(a)) for a in A]; 
    if ilk: return next((a for a in A if 9<=len(a)<=24),[])   # ayni sayfada ikinci lig de varsa
    if hepsi: return max((a for a in A if 8<=len(a)<=24),key=len,default=[])   # bolunen liglerde en kalabalik tablo normal sezondur
    return next((a for a in A if 15<=len(a)<=24),[])
SABLON=re.compile(r'\{\{\s*(?:Template:)?(\d{4}[–-]\d{2,4} [^{}|\n]*?table[^{}|\n]*?)\s*(?:\|[^{}]*)?\}\}',re.I)
if __name__=='__main__':
    AD.update(AD2); I=[(l,y) for l in AD for y in range(BAS.get(l,1975),2027)]
    M=sayfalar([t for l,y in I for t in AD[l](y)])
    ek2=['Template:'+m for l,y in I for t in AD[l](y) for m in SABLON.findall(M[t])]; M=sayfalar(list(M)+ek2); S={}
    for l,y in I:
        S[l,y]=[]
        for t in AD[l](y):
            h=l in AD2; v=max([tablo(M[t],hepsi=True,ilk=l=='AT')]+[tablo(M['Template:'+m],hepsi=True) for m in SABLON.findall(M[t])],key=len) if h else tablo(M[t]) or next((w for m in SABLON.findall(M[t]) if (w:=tablo(M['Template:'+m]))),[])
            if v: S[l,y]=v; break
    if len(S['PL',2001])<14: S['PL',2001]=[]   # iki grupla baslayan sezon
    for l in AD2:   # tek bir sezonun tablosu okunamadiysa bir sonrakinin takimlari alinir (2. Bundesliga 1991: iki grup)
        for y in range(2025,BAS.get(l,1975)-1,-1):
            if not S[l,y]: print('komsu yildan',l,y); S[l,y]=S[l,y+1]
    A=sorted({n for v in S.values() for n in v}); kf=H/'kimlik.json'; Q=json.loads(kf.read_text('utf-8')) if kf.exists() else {}; A0=A; A=[n for n in A if n not in Q]
    for i in range(0,len(A),50):
        d=api(action='query',titles='|'.join(A[i:i+50]),redirects=1,prop='pageprops',ppprop='wikibase_item')['query']; y={}; time.sleep(1.5)
        for z in ('normalized','redirects'):
            for r in d.get(z,[]): y[r['from']]=r['to']
        B={p['title']:p.get('pageprops',{}).get('wikibase_item') for p in d['pages']}
        for n in A[i:i+50]:
            t=n
            while t in y: t=y[t]
            Q[n]=B.get(t)
        kf.write_text(json.dumps(Q,ensure_ascii=False),'utf-8')
    A=A0
    R={}
    for (l,y),v in S.items():
        if v or l in list(R)[:6]: R.setdefault(l,{})[str(y)]=[[Q[n],n] for n in v]
    (K/'veri/ligler.json').write_text(json.dumps(R,ensure_ascii=False),'utf-8')
    for l in R: print(l,'eksik',[y for y,v in R[l].items() if not v],'sayi',sorted({len(v) for v in R[l].values()}),'sampiyonlar',[v[0][1][:14] for v in R[l].values() if v][::6])
    print('kimliksiz',[n for n in A if not Q[n]])
