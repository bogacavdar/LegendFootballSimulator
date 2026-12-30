"""Vikipedi kulup sayfasindaki guncel kadro tablosu -> [[no, ad, sayfa basligi ya da '', mevki, ulke kodu, kiralik mi]], tarih (YYYY-AA)"""
import re
AY={a:i+1 for i,a in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split())}
DEGIL=re.compile(r'\bloan(ed)?\b|reserve|under[- ]?\d|\bu-?\d\d|academy|youth|\bB[ -]|second team|former|notable|retired|staff|record|women|other players|not registered|out of squad|captain|manager|history|past|season|hall of fame|dual|registration|development|all[- ]time|\bII\b|primavera|junior|international',re.I)
SAB=re.compile(r'\{\{\s*(?:(?:e?fs|football squad|football squad2|fb si|extended football squad)[ _]?\d?[ _]player2?|fs player2?)\s*\|',re.I)
def kapa(s,i):   # {{ konumundan kapanisina
    d=0; j=i
    while j<len(s)-1:
        if s[j:j+2]=='{{': d+=1; j+=2
        elif s[j:j+2]=='}}':
            d-=1; j+=2
            if not d: return j
        else: j+=1
    return len(s)
def alan(t):   # sablon alanlari: ic ice baglanti ve sablondaki | bolmez
    P=[]; d=0; b=''; i=0
    while i<len(t):
        c=t[i:i+2]
        if c in('[[','{{'): d+=1; b+=c; i+=2; continue
        if c in(']]','}}'): d-=1; b+=c; i+=2; continue
        if t[i]=='|' and not d: P.append(b); b=''
        else: b+=t[i]
        i+=1
    P.append(b); return {a.split('=',1)[0].strip().lower():a.split('=',1)[1].strip() for a in P if '=' in a}
def tarih(s):
    B=[]
    for m in re.finditer(r'(?:(\d{1,2})\s+)?([A-Z][a-z]{2})[a-z]*\.?\s*(?:\d{1,2},\s*)?(20[12]\d)|(20[12]\d)-(\d\d)-\d\d|\b(20[12]\d)\|(\d{1,2})\|\d{1,2}',s):
        if m[3]: 
            if m[2].lower() in AY: B.append(f'{m[3]}-{AY[m[2].lower()]:02}')
        elif m[4]: B.append(f'{m[4]}-{m[5]}')
        else: B.append(f'{m[6]}-{int(m[7]):02}')
    return B
def ayikla(s):
    s=re.sub(r'<!--.*?-->','',s,flags=re.S); K=[(m.start(),m.end(),len(m[1]),re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',m[2]).strip()) for m in re.finditer(r'^(=+)\s*(.*?)\s*=+\s*$',s,re.M)]
    K=[(0,0,1,'')]+K+[(len(s),len(s),1,'')]; B=[]; yol=[]
    for (a,b,d,ad),(c,*_) in zip(K,K[1:]):
        yol=[y for y in yol if y[0]<d]+[(d,ad)]; g=s[b:c]; L=[]; bol=0; son=0
        for m in SAB.finditer(g):
            if m.start()<son: continue
            ara=g[son:m.start()]; son=kapa(g,m.start())
            # ayni bolumde ikinci tablo ("Out on loan" yalniz kalin yaziyla ayrilmis olabilir)
            q=re.findall(r"^\s*(?:;|''+)\s*(.+?)\s*:?\s*(?:''+)?\s*$",ara,re.M)
            if L and any(DEGIL.search(x) for x in q): break
            f=alan(g[m.end():son-2]); n=f.get('name') or ' '.join(x for x in (f.get('first'),f.get('last')) if x)
            n=re.sub(r'<ref.*?(?:/>|</ref>)|<[^>]*>','',n,flags=re.S); l=re.search(r'\[\[([^|\]]+)(?:\|([^\]]*))?\]\]',n); so=re.search(r'\{\{\s*sortname\s*\|([^|{}]*)\|([^|{}]*)(?:\|([^|{}]*))?',n,re.I); il=re.search(r'\{\{\s*(?:ill|interlanguage link|link-interwiki)\s*\|(.*?)\}\}',n,re.I|re.S)
            if so: ad_=(so[1]+' '+so[2]).strip(); t=so[3] or ad_
            elif l: ad_=l[2] or re.sub(r'\s*\([^)]*\)$','',l[1]); t=l[1]
            elif il: p=[x.strip() for x in il[1].split('|')]; ad_=next((x.split('=')[1] for x in p if x.startswith('lt=')),re.sub(r'\s*\([^)]*\)$','',p[0])); t=':'+(p[1]+':'+(p[2] if len(p)>2 and '=' not in p[2] else p[0]) if len(p)>1 else p[0])
            else: ad_=n; t=''
            ad_=re.sub(r"\{\{.*?\}\}|'{2,}|\[|\]|\((?:captain|vice.captain|c)\)|&nbsp;",' ',ad_,flags=re.I|re.S); ad_=' '.join(ad_.split()); o=f.get('other','')
            if not ad_ or re.search(r'vacant|retired',ad_+o,re.I): continue
            no=re.sub(r'\D','',re.sub(r'<.*','',f.get('no','')))[:3]; L.append([int(no) if no else 0,ad_,t.split('#')[0].replace('_',' ').strip(),re.sub(r'[^A-Z]','',f.get('pos','').upper())[:2],re.sub(r'[^A-Za-z ]','',f.get('nat','')).strip()[:30],int(bool(re.search(r'(?:on loan|loaned) from',o,re.I))),int(bool(re.search(r'(?:on loan|loaned|at) (?:to|at)?\s*\[\[|loaned (?:out|to)|on loan (?:to|at)',o,re.I) and not re.search(r'from',o,re.I)))])
        if len(L)>=11: B.append(([y[1] for y in yol],[x[:6] for x in L if not x[6]],g))
    for y,L,g in B:
        if any(DEGIL.search(re.sub(r'(?i)^(?:players?|squad|team)(?: and| &|,) .*staff$|\(?20\d\d.{0,4}season\)?','',x)) for x in y): continue
        T=tarih(g[:max(400,SAB.search(g).start())]+g[-500:]); T=[t for t in T if '2025-01'<=t<='2026-12']; return L,max(T) if T else ''
    return [],''
if __name__=='__main__':
    import json,pathlib,collections
    H=pathlib.Path(__file__).resolve().parent.parent.parent/'veri/guncel_ham'; S=json.loads((H/'kulup.json').read_text('utf-8')); n=0; Z=collections.Counter(); az=[]; t=0; lk=0; o=collections.Counter()
    for a,(z,s) in S.items():
        L,d=ayikla(s)
        if len(L)<16: az.append((a,len(L),re.findall(r'\{\{([^{}|\n]*(?:squad|player|roster)[^{}|\n]*)',s,re.I)[:3])); continue
        n+=1; Z[d]+=1; t+=len(L); lk+=sum(bool(x[2]) for x in L); o[len(L)]+=1
    print('kadro',n,'oyuncu',t,'baglantili',lk,sorted(Z.items())); print('boy',sorted(o.items())); print(len(az),az)
    e=ayikla(S['G.D. Estoril Praia'][1]) if 'G.D. Estoril Praia' in S else None; print(e)
