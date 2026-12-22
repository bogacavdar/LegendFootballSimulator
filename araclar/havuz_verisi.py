"""Kadro secme modu: her kulup ve milli takim icin orada oynamis herkes -> oyun/havuz/<id>.js, liste -> oyun/havuz/dizin.js
Satir: [ad, mevkiler, dogum, tahmin(0/1), agirlik, [[yil, ov, 6 ozellik], ...]]  (yalnizca o takimda oldugu yillar)"""
import json,gzip,pathlib,re,collections
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'; C=K/'oyun/havuz'; C.mkdir(parents=True,exist_ok=True)
T=json.loads((V/'takimlar.json').read_text('utf-8')); BU=2026
from importlib import util
DUZ={'Bülent Korkmaz':['STP'],'Ümit Davala':['KNT','BEK'],'Fatih Akyel':['BEK','STP'],'Hasan Şaş':['KNT','OOS'],'Ergün Penbe':['BEK','OS','KNT']}
B2=re.compile(r"(?:^|\s)(B|C|II|III|A2|U-?\d\d|Castilla|Atl[eè]tic|Reserves?|Amateure?|Under|Olympic|[Ww]om[ae]n.*|Youth|Primavera|Promesas|Academy|Futsal)\b\.?\s*(team)?$|\bB national|A2 national|women|[Rr]eserve|Academy|[Uu]nder-|Α2|regional")
MIL={'Ireland':'İrlanda (1882–1950)','England':'İngiltere','Scotland':'İskoçya','Wales':'Galler','Northern Ireland':'Kuzey İrlanda','Republic of Ireland':'İrlanda','Soviet Union':'Sovyetler Birliği','Yugoslavia':'Yugoslavya','Czechoslovakia':'Çekoslovakya','East Germany':'Doğu Almanya','West Germany':'Batı Almanya','Serbia and Montenegro':'Sırbistan-Karadağ','Netherlands':'Hollanda','Basque Country':'Bask Bölgesi','Catalonia':'Katalonya','CIS':'BDT','Faroe Islands':'Faroe Adaları','Gibraltar':'Cebelitarık','Denmark':'Danimarka','Curaçao':'Curaçao'}
AD={'Bayern Munich':'Bayern Münih','FC Bayern Munich':'Bayern Münih','AC Milan':'Milan','A.C. Milan':'Milan','Inter Milan':'Inter','FC Internazionale Milano':'Inter','Olympique de Marseille':'Marsilya','Olympique Lyonnais':'Lyon','Hamburger SV':'Hamburg','SV Werder Bremen':'Werder Bremen','Sporting CP':'Sporting Lizbon','FC Porto':'Porto','Clube de Regatas do Flamengo':'Flamengo','Sport Club Corinthians Paulista':'Corinthians','Club Atlético River Plate':'River Plate','Crvena zvezda':'Kızılyıldız','Bayer 04 Leverkusen':'Bayer Leverkusen','Feyenoord Rotterdam':'Feyenoord','Sociedade Esportiva Palmeiras':'Palmeiras','Girondins de Bordeaux':'Bordeaux','FC Girondins de Bordeaux':'Bordeaux','Real Betis Balompié':'Real Betis','RCD Espanyol de Barcelona':'Espanyol','Santos Futebol Clube':'Santos','Real Madrid Club de Fútbol':'Real Madrid','Fenerbahçe Istanbul':'Fenerbahçe'}
def kisa(a):
    a=re.sub(r'\s*\([^)]*(football|futbol|soccer)[^)]*\)$','',a)
    if a in AD: return AD[a]
    if a[:2]=='1.': return a
    s=re.sub(r'\b(Club de F[úu]tbol|Football Club|Futbol Club|F[úu]tbol Club|Futbol Kulübü|Spor Kulübü|Calcio)\b','',a)
    s=re.sub(r'(^|\s)(?:[A-ZÇŞİ]\.){2,}(?=\s|$)|(^|\s)(FC|CF|SK|AFC|AC|AS|SSC|SS|US|UC|RC|CD|UD|SD|SC|OGC|FK|BK|IF|JK|1907|1899|1909)(?=\s|$)',' ',s)
    s=' '.join(s.split()).strip(' ,-'); return s if len(s)>3 else a
P=collections.defaultdict(dict); sad=collections.defaultdict(lambda:collections.Counter())
def mil_ad(t):
    a=re.sub(r"\s*(men's )?national (association )?(football|soccer) team.*",'',T[t]['ad']); return MIL.get(a) or (T[t].get('ulke') if T[t].get('ulke')!='Birleşik Krallık' else a) or a
MA={t:mil_ad(t) for t in T if T[t]['tur']=='milli' and not B2.search(T[t]['ad'])}
KU={t for t in T if T[t]['tur']=='kulup' and not B2.search(T[t]['ad'])}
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
        G=collections.defaultdict(lambda:[0,set()])
        for d in c['kulup']+c['milli']:
            t,b,s,mac,_=d
            if t not in KU and t not in MA or not b or mac==0: continue
            if not s: s=BU if b>=2021 else b+(1 if t in KU else 3)
            g=G[AT.get(MA[t],t) if t in MA else t]; g[0]+=mac if mac is not None else 25
            # yaz transferi: birden cok yil varsa son yil da sayilir
            g[1]|=set(range(b,s+1))
        for ul,y in turn.get(p,()):
            if ul in AT: g=G[AT[ul]]; g[1].add(y); g[0]=max(g[0],10)
        for t,(mac,ys) in G.items():
            v=[[y]+c['yil'][str(y)] for y in sorted(ys) if str(y) in c['yil'] and 16<=y-c['dog']<=42]
            if v: P[t][p]=[c['ad'],DUZ.get(c['ad'],c['mevki']),c['dog'],int(bool(c.get('mevki_tahmin'))),round(.3+min(mac,100)/60,1),v]
    print('.',end='',flush=True)
print(); D={'k':[],'m':[]}; bayt=0; ad_=collections.Counter()
for f in C.glob('*.js'): f.unlink()
for t,o in P.items():
    h=collections.Counter(m for r in o.values() for m in r[1]); k=t in KU; e=(5 if T[t].get('lig') else 8) if k else 5
    if min(h['KL'],h['STP'],h['BEK'],h['SF'],(h['DOS']+h['OS'])/2,h['OOS']+h['KNT'])<e: continue
    if k and not T[t].get('lig') and len(o)<110: continue
    g=round(sum(sorted((max(a[1] for a in r[5]) for r in o.values()),reverse=True)[:16])/16)
    D['k' if k else 'm'].append([t,kisa(T[t]['ad']) if k else MA[t],T[t].get('ulke') or '' if k else '',T[t].get('lig') or '' if k else '',g,len(o)])
    s=f'HAVUZ("{t}",'+json.dumps(sorted(o.values(),key=lambda r:r[0]),ensure_ascii=False,separators=(',',':'))+')'; (C/f'{t}.js').write_text(s,'utf-8'); bayt+=len(s.encode())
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
