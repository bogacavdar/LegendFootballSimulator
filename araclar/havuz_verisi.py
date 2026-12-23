"""Kadro secme modu: her kulup ve milli takim icin orada oynamis herkes -> oyun/havuz/<id>.js, liste -> oyun/havuz/dizin.js
Satir: [ad, mevkiler, dogum, tahmin(0/1), agirlik, [[yil, ov, 6 ozellik], ...]]  (yalnizca o takimda oldugu yillar)"""
import json,gzip,pathlib,re,collections
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'; C=K/'oyun/havuz'; C.mkdir(parents=True,exist_ok=True)
T=json.loads((V/'takimlar.json').read_text('utf-8')); BU=2026; AC=2027; ILK=1975   # oyunda bu yildan oncesi yok
from importlib import util
DUZ={'Bülent Korkmaz':['STP'],'Ümit Davala':['KNT','BEK'],'Fatih Akyel':['BEK','STP'],'Hasan Şaş':['KNT','OOS'],'Ergün Penbe':['BEK','OS','KNT']}
B2=re.compile(r"(?:^|\s)(B|C|II|III|A2|U-?\d\d|Castilla|Atl[eè]tic|Reserves?|Amateure?|Under|Olympic|[Ww]om[ae]n.*|Youth|Primavera|Promesas|Academy|Futsal)\b\.?\s*(team)?$|\bB national|A2 national|women|[Rr]eserve|Academy|[Uu]nder-|Α2|regional")
MIL={'Ireland':'İrlanda (1882–1950)','England':'İngiltere','Scotland':'İskoçya','Wales':'Galler','Northern Ireland':'Kuzey İrlanda','Republic of Ireland':'İrlanda','Soviet Union':'Sovyetler Birliği','Yugoslavia':'Yugoslavya','Czechoslovakia':'Çekoslovakya','East Germany':'Doğu Almanya','West Germany':'Batı Almanya','Serbia and Montenegro':'Sırbistan-Karadağ','Netherlands':'Hollanda','Basque Country':'Bask Bölgesi','Catalonia':'Katalonya','CIS':'BDT','Faroe Islands':'Faroe Adaları','Gibraltar':'Cebelitarık','Denmark':'Danimarka','Curaçao':'Curaçao'}
AD={'Bayern Munich':'Bayern Münih','FC Bayern Munich':'Bayern Münih','AC Milan':'Milan','A.C. Milan':'Milan','Inter Milan':'Inter','FC Internazionale Milano':'Inter','Olympique de Marseille':'Marsilya','Olympique Lyonnais':'Lyon','Hamburger SV':'Hamburg','SV Werder Bremen':'Werder Bremen','Sporting CP':'Sporting Lizbon','FC Porto':'Porto','Clube de Regatas do Flamengo':'Flamengo','Sport Club Corinthians Paulista':'Corinthians','Club Atlético River Plate':'River Plate','Crvena zvezda':'Kızılyıldız','Bayer 04 Leverkusen':'Bayer Leverkusen','Feyenoord Rotterdam':'Feyenoord','Sociedade Esportiva Palmeiras':'Palmeiras','Girondins de Bordeaux':'Bordeaux','FC Girondins de Bordeaux':'Bordeaux','Real Betis Balompié':'Real Betis','RCD Espanyol de Barcelona':'Espanyol','Santos Futebol Clube':'Santos','Real Madrid Club de Fútbol':'Real Madrid','Fenerbahçe Istanbul':'Fenerbahçe'}
# kupa rakiplerinin Turkce adlari (avrupa_verisi.py'deki liste) her yerde ayni olsun
_m=(pathlib.Path(__file__).resolve().parent/'avrupa_verisi.py').read_text('utf-8'); _m=_m[_m.index("L='''")+5:]; TRAD=dict(x.split('=') for x in re.split(r'[|\n]',_m[:_m.index("'''")]) if '=' in x)
TRAD.update(x.split('=') for x in '''Dinamo Moscow=Dinamo Moskova|Grêmio FBPA=Grêmio|Corinthians Paulista=Corinthians|Clube Atlético Mineiro=Atlético Mineiro|Goiás Esporte Clube=Goiás|Paraná Clube=Paraná|Figueirense Futebol Clube=Figueirense|Criciúma Esporte Clube=Criciúma|Esporte Clube Juventude=Juventude|Esporte Clube Bahia=Bahia|Clube Náutico Capibaribe=Náutico|Avaí Futebol Clube=Avaí|Associação Chapecoense de Futebol=Chapecoense|Joinville Esporte Clube=Joinville|Cuiabá Esporte Clube=Cuiabá|Mirassol Futebol Clube=Mirassol|Hammarby Fotboll=Hammarby|AaB Fodbold=Aalborg|Stabæk Fotball=Stabæk|Lyngby Boldklub=Lyngby|Sogndal Fotball=Sogndal|Al Hilal SFC=Al Hilal'''.split('|'))
def kisa(a): return TRAD.get(a) or TRAD.get(kisa_(a)) or kisa_(a)
def kisa_(a):
    a=re.sub(r'\s*\([^)]*(football|futbol|soccer)[^)]*\)$','',a)
    if a in AD: return AD[a]
    if a[:2]=='1.': return a
    s=re.sub(r'\b(Club de F[úu]tbol|Football Club|Futbol Club|F[úu]tbol Club|Futbol Kulübü|Spor Kulübü|Calcio)\b','',a)
    s=re.sub(r'(^|\s)(?:[A-ZÇŞİ]\.){2,}(?=\s|$)|(^|\s)(FC|CF|SK|AFC|AC|AS|SSC|SS|US|UC|RC|CD|UD|SD|SC|OGC|FK|BK|IF|JK|1907|1899|1909)(?=\s|$)',' ',s)
    s=' '.join(s.split()).strip(' ,-'); return s if len(s)>3 else a
# ayni kulubun ikinci kaydi -> asil kaydi
AYNI={a:b for a,b in {'V18def763':'Q170703','Vb8613ccd':'Q170703','V62e609b0':'Q10467'}.items() if b in T}
for a,b in (('Argentinos Juniors','Asociación Atlética Argentinos Juniors'),('RC Celta Fortuna','Celta de Vigo B'),('Real Zaragoza','Real Saragozza'),('Vanspor','Vanspor'),('Neftochimic','Neftochimic Burgas 1986')):
    q=[t for t in T if t[0]=='Q' and T[t]['tur']=='kulup' and T[t]['ad'].startswith(a)]; v=[t for t in T if t[0]=='V' and b in T[t]['ad']]
    if len(q)==1: AYNI.update({t:q[0] for t in v})
    else: print('cift kayit cozulmedi',a,[(t,T[t]['ad']) for t in q])
# Vikipedi'de baska yazimla acilmis ayni kulup (Real Madrid Club de Fútbol, Watford F.C): noktalama ve sapka disinda ayni ad, tek aday
def duz_(a):
    import unicodedata; a=re.sub(r'\s*\([^)]*\)$','',a); return re.sub(r'[^a-z0-9]','',''.join(c for c in unicodedata.normalize('NFD',a.lower().replace('ı','i')) if not unicodedata.combining(c)))
_a=collections.defaultdict(list)
for t in T:
    if t[0]=='Q' and T[t]['tur']=='kulup': _a[duz_(T[t]['ad'])].append(t)
AYNI.update({t:_a[duz_(T[t]['ad'])][0] for t in T if t[0]=='V' and t not in AYNI and T[t]['tur']=='kulup' and len(_a.get(duz_(T[t]['ad']),()))==1})
def pid(p): return int(p[1:]) if p[0]=='Q' else 10**10+int(p[1:],16)   # Vikidata numarasi olmayan oyuncu: sayfa adinin ozeti
ARA=collections.defaultdict(dict)   # kulup -> oyuncu -> [[bas,son,mac],...]
import sys; sys.path.insert(0,str(K/'araclar')); from performans import macli,golu,yukselt,ad_duzelt
LIGI={(q,int(y)):l for l,ys in json.loads((V/'ligler.json').read_text('utf-8')).items() for y,tk in ys.items() for q,_ in tk}
YER={}   # (oyuncu,sezon) -> gercekte o sezon en cok oynadigi kulup
GG={}; KIM={}   # (oyuncu,kulup,sezon) -> [mac,gol]; oyuncu karti icin ulke ve kulupler
KART={}; ILKK={}   # oyuncu -> yil yil puanlar, ilk kulubu (kariyer modu)
P=collections.defaultdict(dict); sad=collections.defaultdict(lambda:collections.Counter())
def mil_ad(t):
    a=re.sub(r"\s*(men's )?national (association )?(football|soccer) team.*",'',T[t]['ad']); return MIL.get(a) or (T[t].get('ulke') if T[t].get('ulke')!='Birleşik Krallık' else a) or a
MA={t:mil_ad(t) for t in T if T[t]['tur']=='milli' and not B2.search(T[t]['ad'])}
KU={t for t in T if T[t]['tur']=='kulup' and (T[t]['ad']=='Willem II' or not B2.search(T[t]['ad']))}
# Yedek takimlar (Bayern II, Castilla...): alt liglerde gercekten oynarlar. Yalnizca kadro kurmada secilir, kariyer ve sezon kadrolarina karismaz
GENC=re.compile(r"U-?\d\d|Under|Olympic|wom[ae]n|Youth|Primavera|Academy|Futsal|national|regional|Reserve",re.I)
YED={t for t in T if T[t]['tur']=='kulup' and t not in KU and not GENC.search(T[t]['ad'])}
turn=collections.defaultdict(list)
for t,u in json.loads((V/'turnuvalar.json').read_text('utf-8')).items():
    for ul,l in u.items():
            for x in l:
                if x['id']: turn[x['id']].append((ul,int(t[:4])))
AT={}
for t,a in MA.items(): AT.setdefault(a,t)
for f in sorted((V/'oyuncular').glob('*.gz')):
    for p,c in json.loads(gzip.decompress(f.read_bytes())).items():
        if c.get('kadin') or c.get('mevki_tahmin')==2: continue
        G=collections.defaultdict(lambda:[0,set()]); ad_duzelt(p,c); yukselt(c,LIGI); mm=macli(c); acik=max((d[1] for d in c['kulup'] if d[1] and not d[2]),default=0)
        for y,k_ in mm.items():
            k_={AYNI.get(q,q):m for q,m in k_.items() if AYNI.get(q,q) in KU}
            if k_: YER[p,y]=max(k_,key=k_.get)
            for q in k_:
                if (g_:=golu(c,q,y)): GG[p,q,y]=g_
        KIM[p]=['/'.join(c.get('uyruk') or [])[:40],[[d[0],d[1],d[2],d[3],d[4]] for d in c['kulup'] if d[1] and d[0] in KU]]
        sz=collections.defaultdict(lambda:[0,0])
        for q in c.get('sezon',()):
            if isinstance(q[0],int) and q[0]>=ILK-1 and q[2] in KU and q[3] and (q[4] or 0)<=q[3]*1.4: sz[q[0]][0]+=q[3]; sz[q[0]][1]+=q[4] or 0
        KIM[p].append([[y,*v] for y,v in sorted(sz.items())])
        for d in c['kulup']+c['milli']:
            t,b,s,mac,_=d; t=AYNI.get(t,t)
            if t not in KU and t not in YED and t not in MA or not b or mac==0: continue
            if not s:   # bitis yili yazmiyor: gercek maclarinin son sezonu, o da yoksa mac sayisindan tahmin
                q=[y for y in mm if t in mm[y]]
                s=AC if b>=2021 else b+3 if t in MA else min(AC,max(q)+1) if q and max(q)>=b else AC if b==acik and str(BU) in c['yil'] and (mac or 0)>=28*(BU-b)*.5 else min(BU,b+max(1,round((mac or 0)/32)))
            if t not in MA: ARA[t].setdefault(p,[]).append([b,s,25 if mac is None else mac])
            g=G[AT.get(MA[t],t) if t in MA else t]; g[0]+=mac if mac is not None else 25
            # yaz transferi: birden cok yil varsa son yil da sayilir
            g[1]|=set(range(b,s+1))
        for ul,y in turn.get(p,()):
            if ul in AT: g=G[AT[ul]]; g[1].add(y); g[0]=max(g[0],10)
        ks=sorted((d[1],d[0]) for d in c['kulup'] if d[1] and d[0] in KU); ILKK[p]=ks[0][1] if ks else None
        KART[p]=[int(min(c['yil'],key=int)),[c['yil'][y] for y in sorted(c['yil'],key=int)],sorted(map(int,c['yil']))] if c['yil'] else None
        for t,(mac,ys) in G.items():
            v=[[y]+c['yil'][str(y)] for y in sorted(ys) if str(y) in c['yil'] and 16<=y-c['dog']<=42 and y>=ILK]
            if v: P[t][p]=[c['ad'],DUZ.get(c['ad'],c['mevki']),c['dog'],int(bool(c.get('mevki_tahmin'))),round(.3+min(mac,100)/60,1),v]
    print('.',end='',flush=True)
# Mac kaydi olmayan sezonlar: birden cok kulup varsa en son basladigi (kiralik gittigi) yer
BAS_={}
for t in ARA:
    if t in KU:
        for p,L in ARA[t].items():
            for b,s,_ in L:
                for y in range(b,s):
                    if (p,y) not in YER and BAS_.get((p,y),(0,0))<(b,-s): BAS_[p,y]=(b,-s,t)
YER.update({k:v[2] for k,v in BAS_.items()}); del BAS_
print(); D={'k':[],'m':[]}; bayt=0; ad_=collections.Counter()
for f in C.glob('*.js'): f.unlink()
for t,o in P.items():
    h=collections.Counter(m for r in o.values() for m in r[1]); k=t in KU or t in YED; e=3   # her bolgede en az 3 oyuncu: 16 kisilik kadro cikabilsin
    if min(h['KL'],h['STP'],h['BEK'],h['SF'],(h['DOS']+h['OS'])/2,h['OOS']+h['KNT'])<e: continue
    if k and not T[t].get('lig') and len(o)<30: continue
    g=round(sum(sorted((max(a[1] for a in r[5]) for r in o.values()),reverse=True)[:16])/16)
    D['k' if k else 'm'].append([t,kisa(T[t]['ad']) if k else MA[t],T[t].get('ulke') or '' if k else '',T[t].get('lig') or '' if k else '',g,len(o)])
    s=f'HAVUZ("{t}",'+json.dumps(sorted(([*r[:5],[v for v in r[5] if v[0]<=BU]] for r in o.values() if r[5][0][0]<=BU),key=lambda r:r[0]),ensure_ascii=False,separators=(',',':'))+')'; (C/f'{t}.js').write_text(s,'utf-8'); bayt+=len(s.encode())
for a in D.values(): a.sort(key=lambda x:(-x[4],x[1]))
for v in D.values():
    n=collections.Counter((x[1],x[2]) for x in v)
    for x in v:
        if n[(x[1],x[2])]>1: x[1]=T[x[0]]['ad']
(C/'dizin.js').write_text('TAKIM='+json.dumps(D,ensure_ascii=False,separators=(',',':')),'utf-8')
print('kulup',len(D['k']),'milli',len(D['m']),f'{bayt/1e6:.1f} MB')
print('MILLI',[(a[1],a[4],a[5]) for a in D['m']])
print('CIFT',[a for a,n in collections.Counter((x[1],x[2]) for v in D.values() for x in v).items() if n>1][:40])
for l in('TR','EN','ES','IT','DE','FR',''): print(l,len([1 for a in D['k'] if a[3]==l]),[f'{a[1]} {a[4]}' for a in D['k'] if a[3]==l][:42])

# ---------- lig sezonlari: o sezonun takimlari, o sezonki kadrolariyla -> oyun/sezon/<lig>-<yil>.js
LG=json.loads((V/'ligler.json').read_text('utf-8')); S=K/'oyun/sezon'; S.mkdir(exist_ok=True); dz={}; KUL=set(); rap=collections.Counter(); az=[]; yok=collections.Counter()
for f in S.glob('*.js'): f.unlink()
NO={'KL':[1,12,23],'STP':[4,5,6,3],'BEK':[2,3,22],'DOS':[6,14,16],'OS':[8,5,20],'OOS':[10,21,20],'KNT':[7,11,17],'SF':[9,10,18,19]}
seyrek=collections.defaultdict(list)
def kadro(t,y):
    """[ (oyuncu satiri, yakin yil mi) ]: once sezonun iki yilinda da orada olanlar, yetmezse yalniz birinde olanlar, sonra en yakin yillar"""
    def d(p):
        e=99; yr=YER.get((p,y))
        if yr==t and t in KU: return 0
        if yr and t in KU: return 20
        for b,s_,mac in ARA[t].get(p,()):
            if b<=y<s_: e=0
            else: e=min(e,1 if y in(b,s_) or y+1==b or b==s_==y+1 else 2+min(abs(b-y),abs(s_-y-1)))
        return e
    A=[]
    for p,r in P[t].items():
        u=d(p)
        if u>9: continue
        v=min(r[5],key=lambda v:(abs(v[0]-(y+1)),v[0]))
        if abs(v[0]-y)>8 or not 16<=y+1-r[2]<=43: continue
        g=GG.get((p,t,y)); A.append((u,v,r,p,min(60,g[0]*1.8) if g else min(30,sum(m for _,_,m in ARA[t][p]))))
    A.sort(key=lambda a:(a[0],-(a[1][1]+a[4]/10))); L=[a for a in A if a[0]==0]; L.sort(key=lambda a:-(a[1][1]+a[4]/10)); L=L[:26]
    kl=lambda:sum('KL' in a[2][1] for a in L)
    for a in A:
        if a[0]==0 and a not in L and 'KL' in a[2][1] and kl()<2: L.append(a)
    for a in A:
        if a[0]>0 and (a[3],y) not in ALIN and (len(L)<(18 if a[0]<=5 else 15) or 'KL' in a[2][1] and kl()<2): L.append(a); ALIN.add((a[3],y))
    return L
ALIN=set()   # bosluk dolduran oyuncu ayni sezonda ikinci bir kulube yazilmaz
ADL={}   # oyundaki lig takimi adi -> kimlik: ayni ad iki ayri kulube verilmez
def lig_ad(q):
    n=kisa(T[q]['ad'])
    if ADL.setdefault(n,q)==q: return n
    n2=T[q]['ad'] if T[q]['ad']!=n and ADL.get(T[q]['ad'],q)==q else f"{n} ({T[q].get('ulke') or q})"; ADL.setdefault(n2,q); return n2
BUY=('TR','EN','ES','IT','DE','FR')
for l,ys in LG.items():
    dz[l]={}
    for y,tk in ys.items():
        y=int(y); D={}; G={}
        for i,(q,ad) in enumerate(tk):
            if q not in P: yok[ad,q]+=1; continue
            L=kadro(q,y)
            if len(L)<14 or not any('KL' in a[2][1] for a in L): az.append((l,y,ad,len(L))); continue
            dolu=set(); K_=[]
            for u,v,r,p,_ in sorted(L,key=lambda a:-(a[1][1]+a[4]/10)):
                no=next((n for n in NO[r[1][0]] if n not in dolu),None) or next(n for n in range(2,99) if n not in dolu); dolu.add(no)
                K_.append([r[0],no,r[1],y+1-r[2] if v[0]>=y else y-r[2],v[1],v[2:],'' if u<2 else str(v[0]),r[2],pid(p),int(ILKK.get(p)==q),*(GG.get((p,q,y)) or ())]); KUL.add(p); rap['oyuncu']+=1; rap['yakin']+=u>1
            n=lig_ad(q); D[n]=K_; G[n]=[round(sum(sorted((k[4] for k in K_),reverse=True)[:11])/11),i+1]
        if l not in BUY and (len(D)<8 or len(D)<len(tk)*.7): seyrek[l].append(f'{y}:{len(D)}/{len(tk)}'); continue
        rap['takim']+=len(tk); rap['var']+=len(D); dz[l][y]={'n':len(tk),'t':G}
        (S/f'{l}-{y}.js').write_text(f'LIGYIL("{l}-{y}",'+json.dumps(D,ensure_ascii=False,separators=(',',':'))+')','utf-8')
for l in [l for l in dz if l not in BUY]:   # kariyer kesilmesin: 2026'ya kadar kesintisiz giden yillar kalir
    y=2027
    while y-1 in dz[l]: y-=1
    for z in [z for z in dz[l] if z<y]: del dz[l][z]; (S/f'{l}-{z}.js').unlink()
    if len(dz[l])<5:
        for z in dz[l]: (S/f'{l}-{z}.js').unlink()
        del dz[l]
    else: print('LIG',l,min(dz[l]),'2026',len(dz[l]))
(S/'dizin.js').write_text('LIGLER='+json.dumps(dz,ensure_ascii=False,separators=(',',':')),'utf-8')
print('SEYREK',dict(seyrek)); print('SEZON',dict(rap),'MB',round(sum(f.stat().st_size for f in S.glob('*.js'))/1e6,1)); print('az',len(az),az[:40]); print('havuzda yok',yok.most_common(40))
for l in dz: print(l,' '.join(f"{y%100:02}:{len(g)}/{len(LG[l][str(y)])}" for y,g in ((y,g["t"]) for y,g in dz[l].items())))
# ---------- kariyer modu: lig sezonlarinda gecen herkesin butun yillari -> oyun/kart/<kimlik % 1024>.js
KD=K/'oyun/kart'; KD.mkdir(exist_ok=True); B=collections.defaultdict(dict); bosluk=0
for f in KD.glob('*.js'): f.unlink()
for p in KUL:
    b,v,ys=KART[p]; n=[]
    for y in range(b,ys[-1]+1):   # bosluk varsa bir onceki yil tekrarlanir
        if y in ys: son=v[ys.index(y)]
        else: bosluk+=1
        n.append(son)
    a=max(b,ILK-1); B[pid(p)%1024][pid(p)]=[a]+n[a-b:]
for k,o in B.items(): (KD/f'{k}.js').write_text(f'KART({k},'+json.dumps(o,separators=(',',':'))+')','utf-8')
print('KART',len(KUL),'bosluk',bosluk,'MB',round(sum(f.stat().st_size for f in KD.glob('*.js'))/1e6,1))
# ---------- oyuncu karti: ulkesi, kulupleri -> oyun/kimlik/<kimlik % 1024>.js
KD=K/'oyun/kimlik'; KD.mkdir(exist_ok=True); B=collections.defaultdict(dict)
for f in KD.glob('*.js'): f.unlink()
for p in KUL: B[pid(p)%1024][pid(p)]=[KIM[p][0],[[kisa(T[q]['ad']),b,s or 0,m or 0,g or 0] for q,b,s,m,g in KIM[p][1] if s is None or s>=ILK][-14:],KIM[p][2]]
for k,o in B.items(): (KD/f'{k}.js').write_text(f'KIMLIK({k},'+json.dumps(o,ensure_ascii=False,separators=(',',':'))+')','utf-8')
print('KIMLIK MB',round(sum(f.stat().st_size for f in KD.glob('*.js'))/1e6,1))
