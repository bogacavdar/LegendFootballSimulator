"""1975'ten bugune 6 ligin her sezonundaki takimlar ve gercek siralama, en.wikipedia sezon sayfalarindan (CC BY-SA 4.0) -> veri/ligler.json
{ 'TR': { '1999': [[Q-kimlik, sayfa adi], ...] } }  (yil: sezonun basladigi yil). Indirilenler veri/lig_ham/ altinda kalir, yeniden cekilmez.
Ciktida ADSIZ (tabloda satiri olup adi okunamayan takim), AYNI SAYFA, TABLO YOK ya da SAYI TUTMUYOR gorunurse o sezonun listesi eksiktir."""
import urllib.error,json,gzip,re,html,time,pathlib,urllib.request,urllib.parse,sys,itertools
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
 'RU':lambda y:tk_(TAKVIM['RU'],*(['Soviet Top League'] if y<1992 else ['Russian Top League','Russian Top Division','Russian Premier League']))(y),'UA':t('Ukrainian Premier League','Vyshcha Liha','Ukrainian Top League'),
 'D2':t('2. Bundesliga'),'D3':t('3. Liga'),'BR':tk_(TAKVIM['BR'],'Campeonato Brasileiro Série A'),'SA':t('Saudi Pro League','Saudi Professional League','Saudi Premier League')}
# Alt ligler. E2, E3: Ingiltere (1991'e kadar dort kume tek sayfada), I2 Italya, S2 Ispanya, F2 Fransa (tek grup oldugu 1993'ten), T2 Turkiye (Ingilizce sayfalari 2001'den)
AD2.update({'E2':lambda y:[f'{s(y)} '+('Football League' if y<1992 else 'Football League First Division' if y<2004 else 'Football League Championship' if y<2016 else 'EFL Championship')]+([f'{s(y)} Football League'] if 1992<=y<2004 else []),
 'E3':lambda y:[f'{s(y)} '+('Football League' if y<1992 else 'Football League Second Division' if y<2004 else 'Football League One' if y<2016 else 'EFL League One')]+([f'{s(y)} Football League'] if 1992<=y<2004 else []),
 'I2':t('Serie B'),'S2':t('Segunda División'),'F2':t('French Division 2','Division 2','Ligue 2'),'T2':t('TFF First League','TFF 1. Lig','Turkish Second League Category A','TFF Lig A')})
BAS={'D2':1981,'D3':2008,'BR':2003,'UA':1992,'HR':1992,'F2':1993,'T2':2001}
# Butun takimlari tek tabloda gostermeyen, gruplarla oynanan sezonlar: (takim sayisi, sayfadaki tablolarin numaralari). Tablolar sirayla dizilir, yazilan takim bir daha yazilmaz.
# Parantez icindekiler ayni basamagin gruplaridir: her birinden sirayla bir takim alinir, kume dusenler en sona kalir.
# Normal sezonun ardindan play-off ya da ikinci asama oynanan liglerde sira ilk asamanin sirasidir (en kalabalik ya da ilk tablo); sampiyon ilk sirada olmayabilir
SON={('RU',1992):(20,2,3),('PL',2001):(16,2,3),('D2',1991):(24,(0,2),(1,3)),('SA',1981):(20,(1,0)),('SA',1985):(12,2,3,4),('CH',1976):(12,1,2),('CH',1977):(12,1,2),('CH',1978):(12,1,2)}
KIMLIK={'VfB Mödling':'Q379681','Union Wels':'Q137964'}   # sayfasi olmayan ya da bagi baska bir kulubun sayfasina giden kulupler (ekranda yazan ad)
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
def baglar(q):   # yil araligiyla baslayan ad sezon sayfasidir, '1909 Bologna F.C.' kuluptur
    for a,b in BAG.findall(q):
        a=a.replace('_',' ').strip()
        if a and ':' not in a and not re.match(r'\d{4}[–-]\d',a) and not re.search(r'\b(Cup|League|Liga|Serie|Division|Bundesliga|promotion|relegation)\b',a): yield a[0].upper()+a[1:]
def tablolar(x,ham=False):
    """Sayfadaki puan tablolari, sirasiyla: (takimlar, kume dusenler, notlar)"""
    x=re.sub(r'<!--.*?-->' if ham else r'<!--.*?-->|<ref[^>]*/>|<ref[^>/]*>.*?</ref>','',x,flags=re.S); A=[]
    for m in re.finditer(r'\{\{\s*#invoke:\s*[Ss]ports table',x):   # yeni bicim
        d=0; i=m.start()
        for q in re.finditer(r'\{\{|\}\}',x[i:]):
            d+=1 if q[0]=='{{' else -1
            if not d: break
        b=x[i:i+q.end()]; yz=dict(re.findall(r'\|\s*name_([^=|\n{}]+?)\s*=\s*([^\n]*)',b)); ad={k:e[1] if (e:=re.search(r'\|([^\]|]+)\]\]',v)) and e[1] in KIMLIK else next(baglar(v),None) for k,v in yz.items()}   # anahtarda harf disi da olur: W-B, B/G, B.93
        no={int(n):k.strip() for n,k in re.findall(r'\|\s*team(\d+)\s*=([^|\n{}=<]*)',b)}; sr=[no[n] for n in sorted(no) if no[n]]
        if not sr:
            o=re.search(r'\|\s*team_order\s*=\s*([^|\n]+)',b); sr=[k.strip() for k in o[1].split(',') if k.strip()] if o else []
        if not sr and 'auto_generate_standings' in b:   # suren sezon: sira mac sonuclarindan hesaplanir
            pn={k:[0,0,0,0] for k in ad}
            for h,k,g1,g2 in re.findall(r'\|\s*match_([^_=|\n]+)_([^_=|\n]+?)\s*=[^|\n\d]*(?:\[\S+\s+)?(\d+)\s*[–-]\s*(\d+)',re.sub(r'\[\[[^\]|]*\|([^\]]*)\]\]',r'\1',b)):
                if h in pn and k in pn:
                    g1,g2=int(g1),int(g2)
                    for t_,x_,y_ in ((h,g1,g2),(k,g2,g1)): pn[t_][0]+=3 if x_>y_ else int(x_==y_); pn[t_][1]+=x_-y_; pn[t_][2]+=x_; pn[t_][3]+=1
            for k,q_ in re.findall(r'\|\s*adjust_points_([^=|\n]+?)\s*=\s*[−-](\d+)',b):
                if k in pn: pn[k][0]-=int(q_)
            sr=sorted(pn,key=lambda k:[-v for v in pn[k][:3]])
        mc={k:sum(int(z[1]) for a in ('win','draw','loss') if (z:=re.search(rf'\|\s*{a}_{re.escape(k)}\s*=[^|\n\d]*(\d+)',b))) for k in sr}; en=max(mc.values(),default=0); T=[]; D=set(); N=[]
        for k in sr:
            n=ad.get(k)
            if not n: N.append('ADSIZ '+k); continue
            if en>=10 and 0<mc[k]<=en/4: N.append(f'cekildi {n}, {mc[k]} mac'); continue   # sezon basinda cekilen takim. Sonradan cekilip butun maclari silinen (0 mac) listede kalir
            if n in T: N.append(f'AYNI SAYFA {n}: ikinci satir baska bir kulupse KIMLIK listesine yazilmali')
            T.append(n)
            if re.search(rf'\|\s*status_{re.escape(k)}\s*=\s*R\b',b): D.add(n)
        A.append((T,D,N))
    for b in re.findall(r'(?:\{\{\s*[Ff]b cl\d? team.*?\}\}\s*)+',x,re.S): A.append(([n for q in re.split(r'\{\{\s*[Ff]b cl\d? team',b) for n in list(baglar(q))[:1]],set(),[]))
    for b in re.findall(r'\{\|.*?\n\|\}',x,re.S):   # duz tablo
        if not re.search(r'\b(Pts|Points|P(?:oin)?ts)\b',b[:1500]) or not re.search(r'\b(W|Won|Wins)\b',b[:1500]): continue
        A.append(([n for q in re.split(r'\n\|-',b)[1:] for n in list(baglar(q))[:1]],set(),[]))
    return [(list(dict.fromkeys(a)),d,n) for a,d,n in A]
def tablo(x,hepsi=False,ilk=False):
    """Sayfadaki lig tablosu: (takimlar sirasiyla, notlar)"""
    for ham in (True,False):
        A=[(a,n) for a,_,n in tablolar(x,ham) if (9 if ilk else 8 if hepsi else 15)<=len(a)<=24]   # ilk: ayni sayfada ikinci lig de varsa. hepsi: bolunen liglerde en kalabalik tablo normal sezondur
        if A: return max(A,key=lambda a:len(a[0])) if hepsi and not ilk else A[0]
    return [],[]
def son_sira(X,n,*B):
    """SON'daki sezon: secilen tablolardan son siralama"""
    A=[a for x in X for a in tablolar(x)]; v=[]; D=set()
    for b in B:
        if isinstance(b,int): v+=A[b][0]
        else: v+=[t for s in itertools.zip_longest(*(A[i][0] for i in b)) for t in s if t]; D|=set().union(*(A[i][1] for i in b))
    v=list(dict.fromkeys(v)); return [t for t in v if t not in D]+[t for t in v if t in D],['SAYI TUTMUYOR %d/%d'%(len(v),n)]*(len(v)!=n)+[s for b in B for i in ([b] if isinstance(b,int) else b) for s in A[i][2]]
CEKILDI={('E3',2019):'Bury F.C.'}   # tabloda yazili ama hic oynamadan ligden cikarildi
def ing(M,l,y,S):
    """Ingiltere 2 ve 3: ayni sayfada art arda duran kumelerden ust kumelerin ardindan gelen tablo"""
    ust=[set(S['EN',y][0] if isinstance(S['EN',y],tuple) else S['EN',y])]+([set(S['E2',y])] if l=='E3' else [])
    for t_ in AD2[l](y):
        X=[M.get(t_,'')]; X+=[M.get('Template:'+m,'') for m in SABLON.findall(X[0])]
        for x,ham in itertools.product(X,(True,False)):
            for a,_,n in tablolar(x,ham):
                if 18<=len(a)<=24 and not any(len(set(a)&u)>len(a)/2 for u in ust): return [k for k in a if k!=CEKILDI.get((l,y))],n
    return [],[]
SABLON=re.compile(r'\{\{\s*(?:Template:)?(\d{4}[–-]\d{2,4} [^{}|\n]*?table[^{}|\n]*?)\s*(?:\|[^{}]*)?\}\}',re.I)
if __name__=='__main__':
    AD.update(AD2); I=[(l,y) for l in AD for y in range(BAS.get(l,1975),2027)]
    M=sayfalar([t for l,y in I for t in AD[l](y)])
    ek2=['Template:'+m for l,y in I for t in AD[l](y) for m in SABLON.findall(M[t])]; M=sayfalar(list(M)+ek2); S={}
    for l,y in I:
        S[l,y]=[]
        for t in AD[l](y):
            h=l in AD2; X=[M[t]]+[M['Template:'+m] for m in SABLON.findall(M[t])]
            if not M[t]: continue
            v,n=ing(M,l,y,S) if l in ('E2','E3') else son_sira(X,*SON[l,y]) if (l,y) in SON else max((tablo(x,hepsi=h,ilk=l=='AT' and not i) for i,x in enumerate(X)),key=lambda a:len(a[0])) if h else next((w for x in X if (w:=tablo(x))[0]),([],[]))
            if v: S[l,y]=v; [print(l,y,s) for s in n]; break
        if not S[l,y]: print('TABLO YOK',l,y)
    v=S['PL',2005]; v.insert(5,v.pop(v.index('Lech Poznań')))   # sayfa, sezon bitince Amica ile birlesen Lech'i sona yazar; puani 6.lik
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
        if v or l in list(R)[:6]: R.setdefault(l,{})[str(y)]=[[KIMLIK.get(n) or Q[n],n] for n in v]
    (K/'veri/ligler.json').write_text(json.dumps(R,ensure_ascii=False),'utf-8')
    for l in R: print(l,'eksik',[y for y,v in R[l].items() if not v],'sayi',sorted({len(v) for v in R[l].values()}),'sampiyonlar',[v[0][1][:14] for v in R[l].values() if v][::6])
    print('kimliksiz',[n for n in A if not Q[n]])
