"""1975-1995 savunmacilari: bilgi kutusunda yalniz "savunmaci" yazan (mevkisi boydan tahmin edilen) oyuncunun yeri sayfanin yazisindan okunur.
Yeri kutuda yazan 2.200 oyuncuda yazi ile kutu %99 ayni cikti; ters dusen ve iki yerde oynayanlar da yazilir. +STP: oteki mevkisinin ardina eklenir.
veri/dump/en + veri/viki/<dil> (salt okunur) -> depo/araclar/savunma_mevki.txt  (kimlik|mevkiler|ad). hesapla.py bunu tahminden once kullanir."""
import json,gzip,pathlib,re,sys,collections,urllib.parse
A=pathlib.Path(__file__).resolve().parent; H=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else A.parent.parent/'veri'; CIK=A/'savunma_mevki.txt'
ILK,SON=1975,1995
AD={}; YOK={}; GEN=re.compile(r'\|\s*position\s*=([^\n]*)',re.I); SAV=re.compile(r'defender(?! \()|\(association football\)\|defen[cd]',re.I); OBUR=re.compile(r'midf|striker|forward|winger|sweep|back',re.I)
                                                       # adaylar: yalniz savunmaci yazan ve o yillarda oynayan
for f in sorted((A.parent/'veri/oyuncular').glob('*.json.gz')):
    if not SON-70<=int(f.name[:4])<=SON-20: continue
    for p,c in json.load(gzip.open(f,'rt',encoding='utf-8')).items():
        if not c.get('mevki_tahmin') and not {'STP','BEK','KL'}&set(c['mevki']) and any(ILK<=int(y)<=SON+1 for y in c['yil']): YOK[p]=c['ad']     # kutuda 'savunmaci / orta saha' yazanin savunmaciligi dusuyor
        if c.get('mevki_tahmin')!=2 and {'STP','BEK'}&set(c['mevki']) and any(ILK<=int(y)<=SON+1 for y in c['yil']): AD[p]=(c['ad'],None if c.get('mevki_tahmin') else c['mevki'])
print('aday',len(AD),flush=True)
S=r"cent(?:re|er|ral)[ -]?(?:backs?|half|hal(?:f|ves)|defen[cs]\w+)|\bsweepers?\b|\bl[ií]bero\b|\bstoppers?\b|\bstoper\w*|innenverteidig\w+|\bvorstopper|\bausputzer|difensor[ei] central[ei]|central[ei] difensiv\w|marcatore central|defensa central|zaguero central|\bcentral de marca|défenseur central|charnière centrale|\barrière central|\bdefans(?:ın|in)? ortası"
B=r"(?:full|wing|left|right)[ -]?backs?\b|\bterzin[oi]\b|esterno (?:di difesa|difensivo)|difensore esterno|\bfluidificante|lateral (?:derecho|izquierdo|diestro|zurdo)|\blateral\b(?= (?:por|de))|\bcarrilero|(?:rechter|linker|rechte|linke)[rn]? (?:außen)?verteidiger|außenverteidig\w+|(?:rechts|links)verteidig\w+|manndecker\b(?!.)|(?:arrière|latéral|défenseur) (?:droit|gauche|latéral)|\bs[ao][ğl] ?bek\w*|\bbek\b"
S,B=re.compile(S,re.I),re.compile(B,re.I)
ROL=re.compile(r"\b(?:as|play\w*|position\w*|role|deployed|converted|used|operat\w+|versatile|ruolo|gioc\w+|impieg\w+|schierat\w+|als|spielte|eingesetzt|comme|poste|jou\w+|évolu\w+|como|jug\w+|posición|demarcación|mevki\w*|oyna\w*|pozisyon\w*|olarak)\b",re.I)
BASKA=re.compile(r"\b(?:partner\w*|alongside|replac\w+|signing|competition|behind|against|opponent|brother|son|father|accanto|insieme a|fratello|neben|gegen|bruder|junto a|contra|frente a|aux côtés|frère|face à|arrival|departure|goalkeeper)\b",re.I)
YAN=re.compile(r'<!--.*?-->|<ref[^>]*/>|<ref.*?</ref\s*>|\{\|.*?\|\}',re.S|re.I)
def temiz(x):
    x=YAN.sub(' ',x)
    for _ in range(6):
        y=re.sub(r'\{\{[^{}]*\}\}',' ',x)
        if y==x: break
        x=y
    x=re.sub(r'\[\[(?:Category|Categoria|Kategorie|Categoría|Catégorie|Kategori|File|Image|Datei|Fichier|Archivo|Dosya):[^\]]*\]\]',' ',x); x=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',x); return re.sub(r"<[^>]*>|'''?|&nbsp;",' ',x)
def puan(x):
    x=temiz(x); g=re.search(r'\n==',x); g=g.start() if g else len(x); s=b=0.
    for bas,m in ((1,x[:g]),(0,x[g:])):
        for c in re.split(r'(?<=[.;!?])\s+|\n',m):
            i,j=len(S.findall(c)),len(B.findall(c))
            if not i and not j: continue
            if BASKA.search(c): w=.5 if bas else .15
            elif bas: w=4
            elif ROL.search(c): w=1.5
            else: w=.4
            s+=w*min(i,2); b+=w*min(j,2)
    return s,b
T=H/'toplu'; MAK={}
for ek in ('makale.tsv','makale_en_ek.tsv'):
    with open(T/ek,encoding='utf-8') as f:
        next(f)
        for l in f:
            a,b=l.rstrip('\n').split('\t'); q=a.rsplit('/',1)[1][:-1]
            if q in AD or q in YOK: MAK[urllib.parse.unquote(b[1:-1].split('/wiki/',1)[1]).replace('_',' ')]=q
print('en sayfa',len(MAK),flush=True)
P=collections.defaultdict(lambda:[0.,0.]); D=collections.Counter(); DUS={}
for dil,k in [('en','dump/en')]+[(d,'viki/'+d) for d in('en','it','de','es','fr','tr')]:
    for f in sorted((H/k).glob('*.json.gz')):
        for r in json.load(gzip.open(f,'rt',encoding='utf-8')):
            q=r[1] if r[1] in AD or r[1] in YOK else MAK.get(r[0]) if dil=='en' else None
            if not q: continue
            if q in YOK:
                m=GEN.search(r[2]); m=m[1] if m else ''; a,o=SAV.search(m),OBUR.search(re.sub(r'defensive mid','mid',m,flags=re.I))
                if not a: continue
                s,b=puan(r[2]); D['dusen']+=1
                if s+b>=4: DUS[q]=('' if not o or a.start()<=o.start() else '+')+('STP/BEK' if min(s,b)>=.3*(s+b) and s>=b else 'BEK/STP' if min(s,b)>=.3*(s+b) else 'STP' if s>=b else 'BEK')
                continue
            s,b=puan(r[2]); D[dil]+=1; P[q][0]+=s; P[q][1]+=b
    print(k,D[dil],flush=True)
L=[f'{q}|{m}|{YOK[q]}' for q,m in DUS.items()]; C=collections.Counter()
for q,(s,b) in P.items():
    ad,k=AD[q]
    if s+b<1.5: C['yok']+=1; continue
    m=['STP','BEK'] if s>=b else ['BEK','STP']
    if min(s,b)<.3*(s+b): m=m[:1]
    if k:                                                   # kaynakta yeri yazan: yalniz yazi guclu bicimde baska soyluyorsa. Ters dusen basa gecer, ikinci yer sona eklenir
        if s+b<4 or len(k)!=1 or k[0] not in ('STP','BEK') or m==k: continue
        m=[m[0],k[0]] if len(m)==1 else [k[0],*[x for x in m if x!=k[0]]]
    C[('duzelen ' if k else '')+'/'.join(m)]+=1; L.append(f"{q}|{'/'.join(m)}|{ad}")
CIK.write_text('\n'.join(sorted(L,key=lambda x:(int(x[1:x.index('|')]))))+'\n','utf-8',newline='\n'); print(dict(C),'dusen',len(DUS),D['dusen'])
