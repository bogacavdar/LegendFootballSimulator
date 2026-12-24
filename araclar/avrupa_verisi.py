"""Kariyer modunun Avrupa kupalari: alti lig disindaki kuluplerin yil yil kadrolari -> oyun/avrupa/<yil>.js
Kadro kurali lig sezonlariyla ayni: havuz_verisi.py'nin okuma ve kadro bolumlerini kullanir, havuz dosyalarina dokunmaz.
AVRUPA(yil, { kulup: [ulke, guc, [satir]] }), satir: [ad, no, mevkiler, yas, guc, ozellikler, not, dogum, kimlik, 0]"""
import pathlib,json,sys
B=pathlib.Path(__file__).resolve().parent; __file__=str(B/'havuz_verisi.py'); M=(B/'havuz_verisi.py').read_text('utf-8')
exec(M[:M.index("print(); D={'k':[],'m':[]}")])                      # oyuncular okunur: P, ARA, T
exec(M[M.index("NO={'KL'"):M.index("f_=V/'lig_adlari.json'")])       # NO, kadro() ve ALIN
# havuzdaki ad: oyundaki ad (ulke havuzdan gelir)
L='''Ajax|PSV Eindhoven|Feyenoord|AZ Alkmaar|Twente|Utrecht|Vitesse|Groningen|Heerenveen
Porto|Benfica|Sporting Lizbon|Braga|Vitória S.C.=Vitória Guimarães|Vitória F.C.=Vitória Setúbal|Boavista
Rangers|Celtic|Aberdeen|Dundee United|Heart of Midlothian=Hearts|Hibernian
Anderlecht|Club Brugge|Standard Liège=Standart Liège|Genk|Gent|Royal Antwerp=Antwerp|KV Mechelen=Mechelen|Royale Union Saint-Gilloise=Union Saint-Gilloise
Brøndby|Copenhagen=Kopenhag|Aarhus Gymnastikforening=Aarhus|Odense Boldklub=Odense|Aalborg=Aalborg|Midtjylland
IFK Göteborg=Göteborg|Malmö FF=Malmö|AIK Fotboll=AIK|Helsingborgs=Helsingborg|Djurgårdens Fotboll=Djurgården
Rosenborg|Lillestrøm|Molde|Brann|Bodø/Glimt|Vålerenga Fotball=Vålerenga
Crvena zvezda=Kızılyıldız|Kızılyıldız|Partizan|Vojvodina
GNK Dinamo Zagreb=Dinamo Zagreb|HNK Hajduk Split=Hajduk Split|HNK Rijeka=Rijeka
NK Olimpija Ljubljana=Olimpija Ljubljana|NK Maribor=Maribor|Željezničar Sarajevo=Željezničar|Sarajevo|Vardar
Dynamo Kyiv=Dinamo Kiev|Shakhtar Donetsk=Şahtar Donetsk|Dnipro
Olympiacos=Olympiakos|Panathinaikos|AEK Athens=AEK Atina|PAOK|Aris
Spartak Moscow=Spartak Moskova|Zenit Saint Petersburg=Zenit|Lokomotiv Moscow=Lokomotiv Moskova|PFC CSKA Moscow=CSKA Moskova|Dynamo Moscow=Dinamo Moskova|Torpedo Moscow=Torpedo Moskova|Rubin Kazan|Krasnodar
Austria Wien|Red Bull Salzburg=Salzburg|Rapid Wien|Sturm Graz|LASK Linz=LASK
Basel|Servette|Grasshopper Club Zürich=Grasshoppers|Neuchâtel Xamax FCS=Neuchâtel Xamax|BSC Young Boys=Young Boys|Zürich
FCSB=Steaua Bükreş|Dinamo Bucharest=Dinamo Bükreş|CS Universitatea Craiova=Universitatea Craiova|Rapid București=Rapid Bükreş|CFR Cluj
PFC CSKA Sofia=CSKA Sofya|PFC Levski Sofia=Levski Sofya|PFC Ludogorets 1945=Ludogorets
Sparta Prague=Sparta Prag|Slavia Prague=Slavia Prag|Baník Ostrava|Dukla Prague=Dukla Prag|Viktoria Plzeň=Viktoria Plzeň
ŠK Slovan Bratislava=Slovan Bratislava|MŠK Žilina=Žilina|Spartak Trnava
Legia Warsaw=Legia Varşova|Górnik Zabrze|RTS Widzew Łódź=Widzew Łódź|Wisła Kraków|Lech Poznań
Ferencvárosi TC=Ferencváros|Kispest-Honvéd=Honvéd|Újpest|Videoton|Fehérvár=Videoton
BFC Dynamo|Carl Zeiss Jena|1. FC Magdeburg=Magdeburg|1. FC Lokomotive Leipzig=Lokomotive Leipzig|Dynamo Dresden
APOEL|Anorthosis Famagusta=Anorthosis|Omonia
Maccabi Tel Aviv|Maccabi Haifa|Hapoel Tel Aviv
Dinamo Tbilisi=Dinamo Tiflis|BATE Borisov|Dinamo Minsk|Qarabağ=Karabağ|Sheriff Tiraspol|Astana
Helsingin Jalkapalloklubi=HJK Helsinki|Shamrock Rovers|Skonto|Žalgiris'''
import re
IST={}
for x in re.split(r'[|\n]',L): a,_,b=x.partition('='); IST[a]=IST[b or a]=b or a
hv=collections.defaultdict(list)
for q in P:
    if q in KU and (kisa(T[q]['ad']) in IST or T[q]['ad'] in IST): hv[IST.get(T[q]['ad']) or IST[kisa(T[q]['ad'])]].append(q)
S={a:max(q,key=lambda t:len(P[t])) for a,q in hv.items()}; print('\nyok',sorted(set(IST.values())-set(S)))
DOGU={'BFC Dynamo','Carl Zeiss Jena','Magdeburg','Lokomotive Leipzig','Dynamo Dresden'}; UL={'Birleşik Krallık':'İskoçya'}
C=B.parent/'oyun/avrupa'; C.mkdir(exist_ok=True); bayt=0
for y in range(1975,2027):
    D=[]
    for ad,q in S.items():
        if ad in DOGU and y>1989: continue
        A=kadro(q,y)
        if len(A)<15 or not any('KL' in a[2][1] for a in A): continue
        A.sort(key=lambda a:-(a[1][1]+a[4]/10)); kl=[a for a in A if 'KL' in a[2][1]][:2]; A=[a for a in A if a not in kl][:18]+kl; A.sort(key=lambda a:-(a[1][1]+a[4]/10)); dolu=set(); K_=[]
        if min(sum(m in a[2][1] for a in A) for m in ('STP','SF'))<1: continue
        for u,v,r,p,_ in A:
            no=next((n for n in NO[r[1][0]] if n not in dolu),None) or next(n for n in range(2,99) if n not in dolu); dolu.add(no)
            K_.append([r[0],no,r[1],y+1-r[2] if v[0]>=y else y-r[2],v[1],v[2:],'',r[2],pid(p),0])
        ul='Doğu Almanya' if ad in DOGU else UL.get(T[q].get('ulke'),T[q].get('ulke') or ''); D.append((ad,ul,round(sum(sorted((k[4] for k in K_),reverse=True)[:11])/11),K_))
    D.sort(key=lambda d:-d[2]); n=collections.Counter(); R={}
    for ad,ul,g,k in D:
        n[ul]+=1
        if n[ul]<=3 and len(R)<48: R[ad]=[ul,g,k]
    s=f'AVRUPA({y},'+json.dumps(R,ensure_ascii=False,separators=(',',':'))+')'; (C/f'{y}.js').write_text(s,'utf-8'); bayt+=len(s.encode())
    if y%5==0 or y in(1999,2003): print(y,len(D),len(R),' '.join(f'{a} {v[1]}' for a,v in list(R.items())[:14]),'... en zayıf',list(R.values())[-1][1])
print('MB',round(bayt/1e6,1))
