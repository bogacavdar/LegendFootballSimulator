"""Kadro secme modu: her kulup ve milli takim icin orada oynamis herkes -> oyun/havuz/<id>.js, liste -> oyun/havuz/dizin.js
Satir: [ad, mevkiler, dogum, tahmin(0/1), agirlik, [[yil, ov, 6 ozellik], ...]]  (yalnizca o takimda oldugu yillar)"""
import json,gzip,pathlib,re,collections,gc
gc.disable()   # dongu yok; bellek darken tam tarama sanal bellegi diskten geri okutuyor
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
# oyunda elle duzeltilmis adlar (kariyer.js YENIAD)
TRAD.update({'Sportkring Beveren':'Waasland-Beveren','Boldklubben af 1893':'B 1893','SpVgg Blau-Weiß 1890 Berlin':'Blau-Weiß 90 Berlin','Hallescher':'Hallescher FC','Chemnitzer':'Chemnitzer FC','Asmaral Moscow':'Asmaral Moskova','Polonia Warsaw':'Polonia Varşova'})
# alt liglere yeni gelen kuluplerin sade adlari
TRAD.update(x.split('=') for x in '''AFC Wimbledon=AFC Wimbledon|Taranto Sport=Taranto|F.B. Brindisi 1912=Brindisi|Nocerina 1910=Nocerina|Cavese 1919=Cavese|US Triestina Calcio 1918=Triestina|A.S.D. Barletta 1922=Barletta|S.S.D. Licata 1931=Licata|Lucchese 1905=Lucchese|Fidelis Andria 2018=Fidelis Andria|S.C. Ravenna Sport=Ravenna|Savoia 1908 FC=Savoia|Associazione Sportiva Cittadella=Cittadella|Mantova 1911=Mantova|U.S. Grosseto 1912=Grosseto|Calcio Portogruaro Summaga=Portogruaro|A.S. Gubbio 1910=Gubbio|Lanciano Calcio 1920=Virtus Lanciano|F.C. Pro Vercelli 1892=Pro Vercelli|Latina Calcio 1932=Latina|F.C. Trapani 1905=Trapani|US Alessandria Calcio 1912=Alessandria|Calcio Lecco 1912=Lecco|UE Sant Andreu=Sant Andreu|Racing Club de Ferrol=Racing Ferrol|Athletic Bilbao B=Bilbao Athletic|Deportivo Aragón=Real Zaragoza B|UE Figueres=Figueres|CFJ Mollerussa=Mollerussa|CA Marbella=Marbella|Club Deportivo Badajoz=Badajoz|Club Deportivo Lugo=Lugo|Sociedad Deportiva Ponferradina=Ponferradina|AD Alcorcón=Alcorcón|Club Deportivo Guadalajara=Guadalajara|CF Badalona Futur=Llagostera|FC Andorra=Andorra|USL Dunkerque=Dunkerque|OFC Charleville=Charleville|ASOA Valence=Valence|AS Beauvais Oise=Beauvais|Bourges 18=Bourges|Canet Roussillon Football Club=Perpignan|CS Louhans-Cuiseaux=Louhans-Cuiseaux|Poitiers FC=Poitiers|US Créteil-Lusitanos=Créteil|Vannes OC=Vannes|Football Bourg-en-Bresse Péronnas 01=Bourg-en-Bresse|US Quevilly=Quevilly-Rouen|Rodez AF=Rodez|Foot club de Pau=Pau|Türk Telekom GSK=Türk Telekomspor|Kartal S.K.=Kartalspor|Beykoz Anadoluspor=Tuzlaspor|Van Büyükşehir Belediyespor=Vanspor FK|Serik Belediyespor=Serikspor|Manisa FK=Manisa FK|Mardin 1969 S.K.=Mardin 1969|CF Lorca Deportiva=Lorca Deportiva 1969|Lorca Fútbol Club=Lorca FC|FC Cartagena=Cartagena|Cartagena FC=Cartagena FC|Atlético Malagueño=Málaga B|RC Celta Fortuna=Celta B'''.split('|'))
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
def pid(p): return int(p[1:]) if p[0]=='Q' else (2 if p[0]=='D' else 1)*10**10+int(p[1:],16)   # Vikidata numarasi olmayan oyuncu: adinin ozeti. D: tamamlama oyuncusu (2e10 ve ustu)
ARA=collections.defaultdict(dict)   # kulup -> oyuncu -> [[bas,son,mac],...]
import sys; sys.path.insert(0,str(K/'araclar')); from performans import macli,golu,yukselt,ad_duzelt,sezon_temiz,kulup_temiz; from ayni_kulup import esle,asil; from temiz_ad import temiz; from mac_kadro import ek_kadro,ozellik,yasE,zar,kis; import hashlib
LG={l:{y:[(asil(q) if q else 'N:'+a,a) for q,a in tk] for y,tk in sorted(ys.items(),key=lambda x:int(x[0]))} for l,ys in json.loads((V/'ligler.json').read_text('utf-8')).items()}
ALT=('E2','E3','I2','S2','F2','T2')   # alt ligler: ust liglerin kadrosunu ve oyuncu puanlarini degistirmez, sonra kurulur
LIGI={(q,int(y)):l for l,ys in LG.items() if l not in ALT for y,tk in ys.items() for q,_ in tk}
for l,ys in LG.items():   # kimligi olmayan ya da ayni sezonda iki kez yazilmis kulup: adiyla ayri kulup sayilir
    for y,tk in ys.items():
        g=set()
        for i,(q,a) in enumerate(tk):
            if q in g: q='N:'+a; tk[i]=(q,a)
            g.add(q)
            if q[:2]=='N:': T.setdefault(q,{'ad':a,'tur':'kulup'})
EK,YENI=ek_kadro(); print('mac kayitlarindan: eklenen',len(EK),'yeni',len(YENI))
# ---- suren sezonun gercek kadrolari (araclar/guncel_kadro.py): listesi olan kulupte yalniz listedekiler oynar
_g=V/'guncel_kadro.json'; GUN=json.loads(_g.read_text('utf-8')) if _g.exists() else {'yil':0,'kulup':{},'yeni':{}}; GY=GUN['yil']; GK_={q:{x[0]:i for i,x in enumerate(k['L'])} for q,k in GUN['kulup'].items()}; GNO={(x[0],q):x[1] for q,k in GUN['kulup'].items() for x in k['L'] if x[1]}; GDUZ={x[0]:x[3:] for k in GUN['kulup'].values() for x in k['L'] if len(x)>3}; GYER={x[0]:(q,x[2]) for q,k in GUN['kulup'].items() for x in k['L']}
def guncelle(p,c):   # oyuncunun bu sezonki kulubu listedeki kulup olur; kiralik degilse eski kulubundeki acik donem biter
    if p not in GYER: return c
    mv,*yl=GDUZ.get(p,(0,))
    if yl: c['yil']=yl[0]
    if mv:
        if c['mevki'][:1]!=[mv]: c['mevki']=[mv]; c['yil']={y:[v[0]]+ozellik(p,mv,v[0]) for y,v in c['yil'].items()}
        c['mevki_tahmin']=1
    q,kira=GYER[p]; v=next((k for k in c['kulup'] if k[0]==q and k[1] and k[1]<=GY and (not k[2] or k[2]>=GY)),None)
    if v:
        v[2]=max(v[2] or 0,GY+1)
        if v[3]==0: v[3]=None   # yeni transfer: 0 mac oynamis olmasi kadroda olmadigi anlamina gelmez
    else: c['kulup'].append([q,GY,GY+1,None,None])
    for k in c['kulup']:
        if k is not v and k[0]!=q and k[1] and k[1]<=GY and (not k[2] or k[2]>GY) and not kira: k[2]=max(k[1],GY)
    if c['yil']:
        z=max(map(int,c['yil'])); kl=c['mevki'][:1]==['KL']; s=c['yil'][str(z)]
        for y in range(z+1,GY+2): d=round(yasE(y-c['dog'],kl)-yasE(z-c['dog'],kl)); c['yil'][str(y)]=[kis(s[0]+d,40,95)]+[kis(a+d,12,98) for a in s[1:]]
    return c
ADH=collections.defaultdict(list); TUM=set()   # ulke -> [(dogum,ad)]: tamamlama oyuncularinin adlari icin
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
def oyuncular():
    for f in sorted((V/'oyuncular').glob('*.gz')):
        for p,c in json.loads(gzip.decompress(f.read_bytes())).items(): yield p,guncelle(p,EK.get(p) or esle(c))
        print('.',end='',flush=True)
    yield from ((p,guncelle(p,c)) for p,c in YENI.items())
    yield from ((p,guncelle(p,c)) for p,c in GUN['yeni'].items())
if 1:
    for p,c in oyuncular():
        if c.get('kadin') or c.get('mevki_tahmin')==2: continue
        if c['ad'].count(' ') in(1,2) and c['dog']>1935:
            TUM.add(c['ad'])
            for u_ in (c.get('uyruk') or ())[:3]: ADH[u_].append((c['dog'],c['ad']))
        G=collections.defaultdict(lambda:[0,set()]); ad_duzelt(p,c); sezon_temiz(c); yukselt(c,LIGI); mm=macli(c); acik=max((d[1] for d in c['kulup'] if d[1] and not d[2]),default=0)
        for y,k_ in mm.items():
            k_={AYNI.get(q,q):m for q,m in k_.items() if AYNI.get(q,q) in KU}
            if k_: YER[p,y]=max(k_,key=k_.get)
            for q in k_:
                if (g_:=golu(c,q,y)): GG[p,q,y]=g_
        KIM[p]=['/'.join(c.get('uyruk') or []),[x for x in (kulup_temiz(d,c['dog']) for d in c['kulup'] if d[1] and d[0] in KU) if x]]
        sz=collections.defaultdict(lambda:[0,0]); sk=collections.defaultdict(lambda:collections.defaultdict(lambda:[0,0]))
        for q in c.get('sezon',()):
            if isinstance(q[0],int) and q[0]>=ILK-1 and q[2] in KU and q[3] and (q[4] or 0)<=q[3]*1.4: k_=sk[q[0]][q[2]]; k_[0]+=q[3]; k_[1]+=q[4] or 0
        for y,k_ in sk.items(): t=[sum(v[i] for v in k_.values()) for i in (0,1)]; sz[y]=t if t[0]<=64 else max(k_.values())   # kuluplerin toplami bir sezona sigmiyorsa yalniz en cok oynadigi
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
# Mac kaydi olmayan sezonlar: birden cok kulup varsa en son basladigi (kiralik gittigi) yer
BAS_={}
for t in ARA:
    if t in KU:
        for p,L in ARA[t].items():
            for b,s,_ in L:
                for y in range(b,s):
                    if (p,y) not in YER and BAS_.get((p,y),(0,0))<(b,-s): BAS_[p,y]=(b,-s,t)
YER.update({k:v[2] for k,v in BAS_.items()}); del BAS_
YER.update({(p,GY):q for p,(q,_) in GYER.items()})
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
S=K/'oyun/sezon'; S.mkdir(exist_ok=True); dz={}; KUL=set(); rap=collections.Counter(); az=[]; yok=collections.Counter()
for f in S.glob('*.js'): f.unlink()
# mevkinin numaralari doluysa 12'den yukarisi verilir: santrfor 5 giymez (kariyer.js NOLAR ile ayni)
NO={'KL':[1,12,23],'STP':[4,5,6,3],'BEK':[2,3,22],'DOS':[6,14,16],'OS':[8,5,20],'OOS':[10,21,20],'KNT':[7,11,17],'SF':[9,10,18,19]}
seyrek=collections.defaultdict(list)
def kadro(t,y,alt=0):
    """[ (oyuncu satiri, yakin yil mi) ]: once sezonun iki yilinda da orada olanlar, yetmezse yalniz birinde olanlar, sonra en yakin yillar"""
    def d(p):
        if y==GY and (t in GK_ or p in GYER): return 0 if p in GK_.get(t,()) else 20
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
        if u>9 or alt and (p,y) in VAR: continue
        v=min(r[5],key=lambda v:(abs(v[0]-(y+1)),v[0]))
        if abs(v[0]-y)>8 or not 16<=y+1-r[2]<=43: continue
        g=GG.get((p,t,y)); A.append((u,v,r,p,min(60,g[0]*1.8) if g else min(30,sum(m for _,_,m in ARA[t][p]))))
    A.sort(key=lambda a:(a[0],-(a[1][1]+a[4]/10))); L=[a for a in A if a[0]==0]; L.sort(key=lambda a:-(a[1][1]+a[4]/10)); L=L[:30 if y==GY and t in GK_ else 26]
    kl=lambda:sum('KL' in a[2][1] for a in L)
    for a in A:
        if a[0]==0 and a not in L and 'KL' in a[2][1] and kl()<2: L.append(a)
    for a in A:
        if a[0]>0 and (a[3],y) not in ALIN and (len(L)<(18 if a[0]<=5 else 15) or 'KL' in a[2][1] and kl()<2): L.append(a); ALIN.add((a[3],y))
    return L
VAR=set()   # (oyuncu,yil): o sezon bir lig takiminin kadrosunda. Alt ligler ve ikinci takimlar ayni oyuncuyu bir daha almaz
ALIN=set()   # bosluk dolduran oyuncu ayni sezonda ikinci bir kulube yazilmaz
f_=V/'lig_adlari.json'; ADL=json.loads(f_.read_text('utf-8')) if f_.exists() else {}   # oyundaki lig takimi adi -> kimlik: ayni ad iki ayri kulube verilmez, eski kayitlardaki ad degismez
def lig_ad(q):
    n=kisa(T[q]['ad'])
    if ADL.setdefault(n,q)==q: return n
    for n2 in (T[q]['ad'],f"{n} ({T[q].get('ulke') or q})"):
        if ADL.get(n2)==q: return n2
    n2=T[q]['ad'] if T[q]['ad']!=n and ADL.get(T[q]['ad'],q)==q else f"{n} ({T[q].get('ulke') or q})"; ADL.setdefault(n2,q); return n2
BUY=('TR','EN','ES','IT','DE','FR')
# ---- once gercek kadrolar, sonra eksik yerlere tamamlama oyunculari
HAM={}
# Ikinci takimlar (Bayern II) en son kurulur: o yil baska bir kadroda olan oyuncu asil kulubunde kalir, ikinci takimda bir daha gorunmez
for ikinci in (0,1):
    for l,ys in sorted(LG.items(),key=lambda x:x[0] in ALT):
        for y,tk in ys.items():
            if int(y)<ILK: continue
            X=HAM.setdefault((l,int(y)),[])
            for i,(q,ad) in enumerate(tk):
                if (q in YED and l not in ALT)!=bool(ikinci): continue
                L=kadro(q,int(y),l in ALT or ikinci) if q in P else []; X.append((i,q,ad,L)); VAR.update((a[3],int(y)) for a in L)
            X.sort(key=lambda a:a[0])
def ort11(v): v=sorted(v,reverse=True)[:11]; return sum(v)/len(v)
gercek=lambda L: len(L)>=14 and any('KL' in a[2][1] for a in L)
NOKTA=collections.defaultdict(list)   # lig -> [(yil, siradaki yeri 0-1, ilk 11 gucu)]
for (l,y),X in HAM.items():
    for i,q,ad,L in X:
        if len(L)>=16 and gercek(L): NOKTA[l].append((y,i/max(1,len(X)-1),ort11([a[1][1] for a in L])))
def beklenen(l,y,o):   # o ligde o yillarda bu siradaki takimin beklenen gucu
    for f in (3,6,99):
        N=[(b,g) for z,b,g in NOKTA[l] if abs(z-y)<=f]
        if len(N)>=12: break
    n=len(N); mx=sum(a for a,_ in N)/n; my=sum(b for _,b in N)/n; sx=sum((a-mx)**2 for a,_ in N) or 1; e=min(0,sum((a-mx)*(b-my) for a,b in N)/sx); return my+e*(o-mx)
UL_={'SC':'İskoçya','EN':'İngiltere','E2':'İngiltere','E3':'İngiltere'}; BOL={'DOS':'OS','OOS':'OS'}; ENAZ={'KL':2,'STP':3,'BEK':3,'OS':4,'KNT':2,'SF':2}; TAM={'KL':2,'STP':4,'BEK':4,'OS':5,'KNT':3,'SF':3}; ILK11={'KL':1,'STP':2,'BEK':2,'OS':2,'KNT':2,'SF':2}
MVL={'KL':[['KL']],'STP':[['STP'],['STP','BEK'],['STP','DOS']],'BEK':[['BEK'],['BEK','STP'],['BEK','KNT']],'OS':[['OS','DOS'],['DOS','OS'],['OS','OOS'],['OOS','OS']],'KNT':[['KNT','OOS'],['KNT'],['KNT','SF']],'SF':[['SF'],['SF','KNT'],['SF','OOS']]}
LULKE={l:collections.Counter(T[q].get('ulke') for tk in ys.values() for q,_ in tk if q in T and T[q].get('ulke')).most_common(1)[0][0] for l,ys in LG.items()}
AKT=collections.defaultdict(list); ADS={}; DOLGU=collections.Counter()
def yeni_ad(u,dog,*t):   # o ulkede o yillarda dogmus oyuncularin adlarindan; gercek bir oyuncunun tam adi cikmaz
    k=(u,dog//6)
    if k not in ADS:
        A=ADH.get(u) or ADH['Türkiye']; Y=[a for d,a in A if abs(d-dog)<=9] or [a for _,a in A]; o=collections.Counter(a.split()[0] for a in Y); s=collections.Counter(a.split()[-1] for d,a in A if abs(d-dog)<=30)
        ILKA=[w for w,n in o.most_common(45) if len(w)>2 and '.' not in w]; SOY=sorted(w for w,n in s.items() if n>=2 and len(w)>2 and w[:1].isupper() and '.' not in w); ADS[k]=(ILKA,[o[w] for w in ILKA],SOY if len(SOY)>=40 else sorted(w for w in s if len(w)>2 and w[:1].isupper() and '.' not in w))
    I,W,Y=ADS[k]
    for z in range(60):
        r=zar(*t,'ad',z)*sum(W); a=I[-1]
        for w,n in zip(I,W):
            r-=n
            if r<0: a=w; break
        ad=a+' '+Y[int(zar(*t,'soy',z)*len(Y))]
        if ad not in TUM and ad.split()[0]!=ad.split()[1]: TUM.add(ad); return ad
    return ad
def tamamla(l,y,q,i,n,L,ak):
    """Gercek kadrosu eksik bulunan takima oyuncu: en az 18 kisi, iki kaleci, her mevkide yedek. Takimin gucu o sezonki sirasina yakin olur"""
    say=collections.Counter(BOL.get(a[2][1][0],a[2][1][0]) for a in L); E=[]; oy=[[BOL.get(m,m) for m in a[2][1]] for a in L]
    def ek(k): E.append(k); say[k]+=1
    if len(L)<18:
        for k in ENAZ:
            while say[k]<ENAZ[k]:
                o=next((o for o in oy if o[0]!=k and k in o and say[o[0]]>ENAZ[o[0]]),None)   # iki mevkili oyuncu acigi kapatir
                if o: say[o[0]]-=1; say[k]+=1; o[0]=k
                else: ek(k)
        while len(L)+len(E)<18: ek(max(TAM,key=lambda k:(TAM[k]-say[k])/TAM[k]))
    elif say['KL']<2 and sum('KL' in a[2][1] for a in L)<2: ek('KL')
    if not E: return []
    hedef=beklenen(l,y,i/max(1,n-1)); G=[a[1][1] for a in L]; bas=collections.Counter(); IS=[]
    for k in E:   # once ilk 11'e girecekler
        t=sum(1 for o in oy if o[0]==k)+bas[k]; bas[k]+=1; IS.append((k,t<ILK11[k]))
    IS.sort(key=lambda x:not x[1]); nf=sum(x[1] for x in IS); x=min((h/2 for h in range(int(hedef*2)-14,int(hedef*2)+4)),key=lambda h:abs(ort11(G+[h]*nf+[hedef-5]*(len(E)-nf)+[hedef-6]*max(0,11-len(G)-len(E)))-hedef)) if nf else hedef
    R=[]; kul=set()
    for s,(k,b) in enumerate(IS):
        z=(x if b else min(x,hedef)-4.5)+(zar(q,y,s,'g')-.5)*3.4; C=[d for d in AKT[ak] if d['k']==k and id(d) not in kul and y-2<=d['sy']<y<=d['son']]
        if C: d=min(C,key=lambda d:abs(d['p'][d['sy']]-z)); e=d['p'][d['sy']]+yasE(y+1-d['dog'],k=='KL')-yasE(d['sy']+1-d['dog'],k=='KL'); v=e+(z-e)*.45
        else:
            ka=k=='KL'; yas=round((26 if ka else 24.5)+(zar(q,y,s,'y1')+zar(q,y,s,'y2')+zar(q,y,s,'y3')-1.5)*7); u=UL_.get(l) or T[q].get('ulke') or LULKE[l]; dog=y+1-yas; ad=yeni_ad(u,dog,q,y,s); M=MVL[k]
            d=dict(id='D'+hashlib.md5(f'{q}|{ad}|{dog}|{y}'.encode()).hexdigest()[:8],k=k,mv=M[int(zar(q,y,s,'m')*len(M))],ad=ad,dog=dog,u=u,b=y,son=min(y+1+int(zar(q,y,s,'s')*6),dog+(37 if ka else 34)),p={}); AKT[ak].append(d); v=z; DOLGU['kisi']+=1
        kul.add(id(d)); d['sy']=y; d['p'][y]=round(kis(v,40,86)); o=ozellik(d['id'],d['mv'][0],d['p'][y]); DOLGU['satir']+=1
        R.append((0,[y+1,d['p'][y],*o],[d['ad'],d['mv'],d['dog'],0,1,[]],d['id'],10))
    return R
ORAN={}   # (lig,yil) -> (gercek kadrolu takim, takim, gercek oyuncu yuzdesi)
for l,ys in LG.items():
    dz[l]={}
    for y,tk in ys.items():
        y=int(y); D={}; G={}
        if y<ILK: continue
        X=HAM[l,y]; ng=sum(gercek(a[3]) for a in X)
        gp=sum(len(a[3]) for a in X)/sum(max(18,len(a[3])) for a in X); ORAN[l,y]=(ng,len(tk),round(gp*100))
        if l not in BUY and (ng<8 or ng<len(tk)*.7 or l in ALT and gp<.7): seyrek[l].append(f'{y}:{ng}/{len(tk)}'); continue
        for i,q,ad,L in X:
            if not gercek(L): az.append((l,y,ad,len(L)))
            L=L+tamamla(l,y,q,i,len(tk),L,(q,'alt') if l in ALT else q); dolu=set(); K_=[]; gn={}
            if y==GY:   # gercek forma numaralari
                for a in L:
                    if (n:=GNO.get((a[3],q))) and n<100 and n not in dolu: gn[a[3]]=n; dolu.add(n)
            for u,v,r,p,_ in sorted(L,key=lambda a:-(a[1][1]+a[4]/10)):
                no=gn.get(p) or next((n for n in NO[r[1][0]] if n not in dolu),None) or next(n for n in range(12,99) if n not in dolu); dolu.add(no)
                K_.append([r[0],no,r[1],y+1-r[2],v[1],v[2:],'' if u<2 else str(v[0]),r[2],pid(p),int(ILKK.get(p)==q),*(GG.get((p,q,y)) or ())]); KUL.add(p); rap['oyuncu']+=1; rap['yakin']+=u>1
            n=lig_ad(q); D[n]=K_; G[n]=[round(ort11([k[4] for k in K_])),i+1]
        rap['takim']+=len(tk); rap['var']+=len(D); dz[l][y]={'n':len(tk),'t':G}
        (S/f'{l}-{y}.js').write_text(f'LIGYIL("{l}-{y}",'+json.dumps(D,ensure_ascii=False,separators=(',',':'))+')','utf-8')
for q,A in ((q if q.__class__ is str else q[0],A) for q,A in AKT.items()):   # tamamlama oyuncularinin karti: oynadigi yillar ve sonrasi
    for d in A:
        ys=sorted(d['p']); ka=d['k']=='KL'; v=[]; son=max(ys[-1]+1,min(d['dog']+(36 if ka else 33),ys[-1]+5))
        for y in range(ys[0],son+1):
            z=max(x for x in ys if x<=y); o=d['p'][z] if z==y else round(kis(d['p'][z]+min(0,yasE(y+1-d['dog'],ka)-yasE(z+1-d['dog'],ka))-(y-z)*.5,40,86)); v.append([o,*ozellik(d['id'],d['mv'][0],o)])
        KART[d['id']]=[ys[0]+1,v,list(range(ys[0]+1,son+2))]; KIM[d['id']]=[d['u'],[[q,d['b'],ys[-1]+1,None,None]],[]]
print('tamamlama',dict(DOLGU))
for l in [l for l in dz if l not in BUY]:   # kariyer kesilmesin: 2026'ya kadar kesintisiz giden yillar kalir
    y=2027
    while y-1 in dz[l]: y-=1
    for z in [z for z in dz[l] if z<y]: del dz[l][z]; (S/f'{l}-{z}.js').unlink()
    if len(dz[l])<5:
        for z in dz[l]: (S/f'{l}-{z}.js').unlink()
        del dz[l]
    else: print('LIG',l,min(dz[l]),'2026',len(dz[l]))
(S/'dizin.js').write_text('LIGLER='+json.dumps(dz,ensure_ascii=False,separators=(',',':')),'utf-8')
print('ORAN',' '.join(f'{l}{y}:{a}/{b}/{c}' for (l,y),(a,b,c) in ORAN.items() if l in ALT)); print('SEYREK',dict(seyrek)); print('SEZON',dict(rap),'MB',round(sum(f.stat().st_size for f in S.glob('*.js'))/1e6,1)); print('az',len(az),az[:40]); print('havuzda yok',yok.most_common(40))
for l in dz: print(l,' '.join(f"{y%100:02}:{len(g)}/{len(LG[l][str(y)])}" for y,g in ((y,g["t"]) for y,g in dz[l].items())))
# ---------- kariyer modu: lig sezonlarinda gecen herkesin butun yillari -> oyun/kart/<kimlik % 1024>.js
def eskiler(KD): return {int(i):o for f in KD.glob('*.js') for i,o in json.loads(f.read_text('utf-8').split(',',1)[1][:-1]).items()}   # artik kadroda olmayan kimlik eski kariyer kayitlarinda durabilir, karti kalir
KD=K/'oyun/kart'; KD.mkdir(exist_ok=True); B=collections.defaultdict(dict); bosluk=0; EK_=eskiler(KD)
for f in KD.glob('*.js'): f.unlink()
for p in KUL:
    b,v,ys=KART[p]; n=[]
    for y in range(b,ys[-1]+1):   # bosluk varsa bir onceki yil tekrarlanir
        if y in ys: son=v[ys.index(y)]
        else: bosluk+=1
        n.append(son)
    a=max(b,ILK-1); B[pid(p)%1024][pid(p)]=[a]+n[a-b:]
for i,o in EK_.items(): B[i%1024].setdefault(i,o)
for k,o in ((k,dict(sorted(o.items()))) for k,o in B.items()): (KD/f'{k}.js').write_text(f'KART({k},'+json.dumps(o,separators=(',',':'))+')','utf-8')
print('KART',len(KUL),'bosluk',bosluk,'MB',round(sum(f.stat().st_size for f in KD.glob('*.js'))/1e6,1))
# ---------- oyuncu karti: ulkesi, kulupleri -> oyun/kimlik/<kimlik % 1024>.js
KD=K/'oyun/kimlik'; KD.mkdir(exist_ok=True); B=collections.defaultdict(dict); EK_=eskiler(KD)
for f in KD.glob('*.js'): f.unlink()
for p in KUL: B[pid(p)%1024][pid(p)]=[KIM[p][0],[x for x in ([temiz(kisa(T[q]['ad'])),b,s or 0,m or 0,g or 0] for q,b,s,m,g in KIM[p][1] if s is None or s>=ILK) if x[0]][-14:],KIM[p][2]]   # Vikipedi kalintisi yalnizca burada temizlenir, kulup kimlikleri degismez
for i,o in EK_.items(): B[i%1024].setdefault(i,[*o[:2],[x for x in o[2] if (x[1] or 0)<=64]] if len(o)>2 else o)
for k,o in ((k,dict(sorted(o.items()))) for k,o in B.items()): (KD/f'{k}.js').write_text(f'KIMLIK({k},'+json.dumps(o,ensure_ascii=False,separators=(',',':'))+')','utf-8')
print('KIMLIK MB',round(sum(f.stat().st_size for f in KD.glob('*.js'))/1e6,1))
