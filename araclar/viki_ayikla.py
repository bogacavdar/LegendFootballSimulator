"""Ingilizce Vikipedi sayfasindan futbolcu bilgisi: mevki, boy, dogum, kulup/milli donemleri, sezon sezon mac-gol.
sayfa(metin) -> dict ya da None. Dogrudan calistirilinca veri/dump/en -> veri/viki/en_ayik.jsonl.gz"""
import re,json,gzip,pathlib,sys,collections
KOK=pathlib.Path(__file__).resolve().parent.parent
TEM=re.compile(r'<!--.*?-->|<ref[^>]*/>|<ref.*?</ref\s*>',re.S|re.I)
def kapan(x,i):                                             # i'deki {{ icin kapanisin sonu
    n=0
    for m in re.compile(r'\{\{|\}\}').finditer(x,i):
        n+=1 if m[0]=='{{' else -1
        if n==0: return m.end()
    return len(x)
def alanlar(k):                                             # {{kutu|a=b|...}} -> sozluk; ic ice [[ ]] {{ }} korunur
    r={}; d=0; b=0; p=[]; i=0; k=k[2:-2]
    while i<len(k):
        c=k[i:i+2]
        if c in('{{','[['): d+=1; i+=2; continue
        if c in('}}',']]'): d-=1; i+=2; continue
        if k[i]=='|' and d==0: p.append(k[b:i]); b=i+1
        i+=1
    p.append(k[b:])
    for a in p[1:]:
        if '=' in a: u,v=a.split('=',1); r[u.strip().lower().replace(' ','_')]=v.strip()
    return r
BAG=re.compile(r'\[\[([^|\]\[]+)(?:\|([^\]\[]*))?\]\]')
def duz(s):
    s=BAG.sub(lambda m:m[2] if m[2] is not None else m[1],s)
    for _ in range(3): s=re.sub(r'\{\{\s*(?:nowrap|nobr|small|abbr|tooltip|sort|flagicon[^|{}]*)\s*\|([^{}|]*)(?:\|[^{}]*)?\}\}',r'\1',s,flags=re.I); s=re.sub(r'\{\{[^{}]*\}\}','',s)
    return re.sub(r"<[^>]*>|'''?|&nbsp;",' ',s).strip()
def bag(s):
    m=BAG.search(s)
    if not m or re.match(r'(file|image):',m[1],re.I): return None
    h=m[1].replace('_',' ').split('#')[0].strip(); return h[:1].upper()+h[1:] if h else None
def sayi(s):
    m=re.match(r'^[^\d\-–—]*(\d{1,4})',duz(s).replace(',','')); return int(m[1]) if m else None
YY=re.compile(r'(1[89]\d\d|20\d\d)')
def yillar(s):
    s=duz(s); y=[int(a) for a in YY.findall(s)]
    if not y: return None,None
    if len(y)>1: return y[0],y[-1]
    m=re.search(r'\d{4}\s*[–—\-/]\s*(\d\d)?(?!\d)',s)
    if m: return (y[0],y[0]//100*100+int(m[1])+(100 if int(m[1])<y[0]%100 else 0)) if m[1] else (y[0],0)   # 0 = suruyor
    return (None,y[0]) if re.match(r'^\s*(\?|–|—|-)',s) else (y[0],y[0])
def donem(k,o):
    if o=='national_': k={re.sub(r'^national(?=years|caps|goals)','national_',a):b for a,b in k.items()}
    r=[]
    for i in range(1,41):
        c=k.get(f'{o}clubs{i}') if o!='national_' else k.get(f'national_team{i}') or k.get(f'nationalteam{i}')
        if not c: continue
        a=duz(c); n=re.sub(r'^\W*→\s*|\(loan.*?\)|\(on loan\)','',a).strip()
        if not n: continue
        y1,y2=yillar(k.get(f'{o}years{i}',''))
        r.append([y1,y2,bag(c),n[:80],int('loan' in a.lower() or '→' in a),sayi(k.get(f'{o}caps{i}','')),sayi(re.sub(r'^\s*\(','',k.get(f'{o}goals{i}','')))])
    return r
def izgara(w):
    G=[]; tas={}
    for sat in re.split(r'\n\s*\|-[^\n]*',w):
        h=[]
        for l in sat.split('\n')[0 if G or tas else 1:]:
            l=l.strip()
            if not l or l[:2] in('|+','|}'): continue
            if l[0] in '|!':
                for c in re.split(r'\|\||!!' if l[0]=='!' else r'\|\|',l[1:]):
                    m=re.match(r'^((?:[^\[\]{}|]|\{\{[^{}]*\}\})*)\|(?!\|)(.*)$',c,re.S); oz,d=(m[1],m[2]) if m and ('=' in m[1] or not m[1].strip()) else ('',c)
                    f=lambda a:int((re.search(r'(?:^|(?<=[\s"\']))'+a+r'\s*=\s*["\']?\s*(\d+)',oz,re.I) or [0,1])[1])   # basinda bosluk ya da tirnak: |!colspan="2"| yazimini tarayici da saymaz
                    h.append([d.strip().lstrip('|').strip(),f('rowspan'),min(f('colspan'),40),l[0]=='!'])
            elif h: h[-1][0]+=' '+l
        if not h: continue
        s=[]; j=0; h=h[::-1]
        while h or j in tas:
            if j in tas:
                d,n,b=tas[j]; s.append((d,b))
                if n>1: tas[j]=(d,n-1,b)
                else: del tas[j]
                j+=1; continue
            d,rs,cs,b=h.pop()
            for _ in range(cs):
                s.append((d,b))
                if rs>1: tas[j]=(d,rs-1,b)
                j+=1
        G.append(s)
        if len(G)>200: break
    return G
SEZ=re.compile(r'(1[89]\d\d|20\d\d)(?:\s*[–—\-/]\s*(\d{2,4}))?')
def sezyil(y,h):                                            # "2023–23" gibi yazim hatasinda baglantinin gittigi sezon (2022–23) gecerlidir
    m=SEZ.search(y)
    if m and m[2] and h and not 0<(int(m[2])-int(m[1]))%100<50: return SEZ.search(h) or m
    return m
def sezon(x):
    en=[]
    for w in re.findall(r'\{\|(.*?)\n\s*\|\}',x,re.S):
        b=w[:3000].lower()
        if 'season' not in b or not('apps' in b or 'app' in b or 'matches' in b): continue
        G=izgara(w)
        if len(G)<3: continue
        n=next((i for i,s in enumerate(G) if not all(h for _,h in s) or re.search(r'\d{4}',s[0][0]+(s[1][0] if len(s)>1 else ''))),0)
        if not n: continue
        B=[' / '.join(dict.fromkeys(duz(G[i][j][0]).lower() for i in range(n) if j<len(G[i]))) for j in range(max(map(len,G[:n])))]
        ba=lambda *a,ilk=0:next((j for j in range(ilk,len(B)) if any(q in B[j] for q in a)),None)
        jk=ba('club','team'); js=ba('season','year'); jm=next((j for j in range(len(B)) if re.search(r'\bapps?\b|appearances|matches',B[j]) and j not in(jk,js)),None)
        if jk is None or js is None or jk==js or jm is None or 'national team' in B[jk]: continue
        jg=jm+1 if jm+1<len(B) and 'goal' in B[jm+1] else None; jl=next((j for j in range(len(B)) if re.search('division|league',B[j]) and j<jm and j not in(jk,js)),None)
        jt=next((j for j in range(len(B)) if B[j].startswith('total') and re.search(r'app|matches',B[j])),None); ja=jm+2 if jm+2<len(B) and 'assist' in B[jm+2] else None
        r=[]
        for s in G[n:]:
            if len(s)<=jm: continue
            y=duz(s[js][0]); k=duz(s[jk][0]); m=sezyil(y,bag(s[js][0]))
            if not m or re.search('total|career',(k+y).lower()) or not k: continue
            al=lambda j:sayi(s[j][0]) if j is not None and j<len(s) else None
            r.append([int(m[1]),int(bool(m[2])),bag(s[jk][0]),k[:80],(bag(s[jl][0]),duz(s[jl][0])[:60]) if jl is not None else None,al(jm),al(jg),al(jt),al(jt+1) if jt is not None else None,al(ja)])
        if len(r)>len(en): en=r
    ad={}
    for r in en:
        n=re.sub(r'\s*\(.*','',r[3]).lower()
        if r[2]: ad.setdefault(n,r[2])
    for r in en: r[2]=r[2] or ad.get(re.sub(r'\s*\(.*','',r[3]).lower())
    return en
def sayfa(x):
    x=TEM.sub('',x); m=re.search(r'\{\{\s*infobox[ _]+(football|soccer)[ _]*(biography|player)[^|}]*',x,re.I)
    if not m: return None
    k=alanlar(x[m.start():kapan(x,m.start())]); o={}
    o['mev']=[a[1][:1].upper()+a[1][1:] for a in BAG.finditer(k.get('position',''))] or ([duz(k['position'])[:80]] if k.get('position') else [])
    b=k.get('height',''); h=re.search(r'\b([12])[.,](\d\d)(?!\d)',b) or re.search(r'm\s*=\s*([12])[.,](\d\d)',b); c=re.search(r'\b(1[4-9]\d|2[01]\d)\s*(?:cm|\||\})',b)
    b=re.sub(r'\|\s*(ft|in)\s*(?=\|)',r' \1 ',b)
    f=re.search(r'(?:ft\s*=\s*|\|\s*)?([4-7])\s*(?:ft|\'|\|)\s*(?:\|?\s*(?:in\w*\s*=)?\s*)?(\d{1,2})?',b)
    o['boy']=int(h[1]+h[2]) if h else int(c[1]) if c else round(int(f[1])*30.48+int(f[2] or 0)*2.54) if f else None
    m=re.search(r'\|\s*(1[89]\d\d|20\d\d)\s*\|',k.get('birth_date','')+'|') or YY.search(duz(k.get('birth_date',''))) ; o['dog']=int(m[1]) if m else None
    o['ad']=duz(k.get('name',''))[:80]; o['kul']=donem(k,''); o['gen']=donem(k,'youth_') ; o['mil']=donem(k,'national_'); o['sez']=sezon(x); return o
if __name__=='__main__':
    from multiprocessing import Pool
def dosya(f):
    r=[]
    with gzip.open(f,'rt',encoding='utf-8') as g:
        for t,q,x in json.load(g):
            try: o=sayfa(x)
            except Exception as e: r.append([t,q,{'hata':repr(e)}]); continue
            if o: r.append([t,q,o])
    return r
if __name__=='__main__':
    fs=sorted((KOK/'veri/dump/en').glob('*.json.gz')); c=collections.Counter()
    with Pool(6) as P, gzip.open(KOK/'veri/viki/en_ayik.jsonl.gz','wt',encoding='utf-8',compresslevel=5) as g:
        for r in P.imap(dosya,fs,1):
            for t,q,o in r:
                c['n']+=1; c['hata']+='hata' in o
                if 'hata' in o: print(t,o); continue
                for a in('mev','boy','dog','kul','mil','sez'): c[a]+=bool(o[a])
                c['donem']+=len(o['kul']); c['donem_macli']+=sum(a[5] is not None for a in o['kul']); c['donem_yilli']+=sum(a[0] is not None for a in o['kul']); c['sezon_satiri']+=len(o['sez']); g.write(json.dumps([t,q,o],ensure_ascii=False)+'\n')
    print(dict(c))
