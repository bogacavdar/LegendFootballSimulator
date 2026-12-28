"""veri/toplu/*.tsv + Vikipedi (birlestir.py) + turnuva.json + elle*.txt -> depo/veri : butun futbolcular, yil yil kartlar."""
import json, math, bisect, pathlib, collections, unicodedata, zlib, gzip, re, urllib.parse, sys
import numpy as np
KOK=pathlib.Path(__file__).resolve().parent.parent; T=KOK/'veri/toplu'; CIK=KOK/'depo/veri'
BU=2026; BAS=1870
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent)); import birlestir
W='<http://www.wikidata.org/entity/'
def tsv(ad):
    for e in ('','_ek'):                                    # _ek: meslegi futbolcu yazilmamis olanlar (ek_cek.sh)
      if e and not (T/(ad+e+'.tsv')).exists(): continue
      with open(T/(ad+e+'.tsv'),encoding='utf-8') as f:
        next(f)
        for l in f: yield [c[len(W):-1] if c.startswith(W) else c for c in l.rstrip('\r\n').split('\t')]
def metin(c):
    m=re.match(r'^"(.*)"(?:@[\w-]+)?$',c); return m[1].replace('\\"','"').replace('\\\\','\\') if m else c
def yl(s): return int(s[:4]) if s[:4].isdigit() else None
def sy(s):
    try: return max(0,int(float(s.strip('"').split('"')[0])))
    except ValueError: return None
def sade(s): return ' '.join(''.join(c for c in unicodedata.normalize('NFKD',s.lower().replace('ı','i').replace('ø','o').replace('ł','l').replace('đ','d')) if not unicodedata.combining(c)).replace('-',' ').split())
print('okunuyor',flush=True)
ad={}; en={}
for d in ('ad_mul','ad_en','ad_tr'):
    for p,x in tsv(d): ad[p]=re.sub(r'\s*\([^)]*(?:futbol|football|soccer|born|doğum)[^)]*\)$','',metin(x)); en.setdefault(p,ad[p])
dogum={}
for p,x in tsv('dogum'):
    y=yl(x)
    if y: dogum[p]=min(y,dogum.get(p,9999))
un={p:int(x) for p,x in tsv('un')}; olum={p:yl(x) for p,x in tsv('olum')}
kadin={p for p,x in tsv('cins') if x in('Q6581072','Q1052281')}
boy={}
for p,x in tsv('boy'):
    try: b=round(float(x)*100)
    except ValueError: continue
    if 150<=b<=215: boy[p]=b
def coklu(f):
    r=collections.defaultdict(list)
    for p,x in tsv(f):
        if x not in r[p]: r[p].append(x)
    return r
VI,VT=birlestir.topla()
mevq=coklu('mevki'); uy=coklu('uyruk'); suy=coklu('sporuyruk')
tad={}
for t,x in tsv('takimad2'): tad[t]=metin(x)
for t,x in tsv('takimad'): tad[t]=metin(x)
for f in('tad2_tr','tad2_mul','tad2_en','tad_tr','tad_mul','tad_en'):
    for t,x in tsv(f):
        if t in VT: tad.setdefault(t,metin(x))
for t,x in VT.items(): tad.setdefault(t,re.sub(r'\s*\(.*?\)$','',x))
tun=collections.defaultdict(int)
for t,u,_ in tsv('takimbilgi'): tun[t]=int(u)
for f in('tun2','tun'):
    for t,x in tsv(f):
        if t in VT: tun[t]=int(x)
tulke={t:x for f in('tulke2','tulke') for t,x in tsv(f) if t in VT}; tulke.update({t:x for t,x in tsv('takimulke')})
ulad={}; ulen={}
for u,x in tsv('ulkead'):
    if x.endswith('@tr'): ulad[u]=metin(x)
    else: ulen[u]=metin(x)
entr={v:ulad.get(k,v) for k,v in ulen.items()}; entr.update({'Turkey':'Türkiye','England':'İngiltere','Scotland':'İskoçya','Wales':'Galler','Northern Ireland':'Kuzey İrlanda','West Germany':'Batı Almanya','Ireland':'İrlanda','Republic of Ireland':'İrlanda','China':'Çin','China PR':'Çin','Netherlands':'Hollanda'})
for a in('Türkiye',): entr.setdefault(a,a)
odad={o:metin(x).lower() for o,x in tsv('odulad')}
LG={'Q485568':'TR','Q9448':'EN','Q324867':'ES','Q15804':'IT','Q82595':'DE','Q13394':'FR'}
tlig={}
for t,l in tsv('lig'): tlig.setdefault(t,LG[l])
# Takim turu: A milli, genc/olimpik milli, kulup alt yapi, kulup
def tur(t):
    a=tad.get(t,'').lower()
    g=bool(re.search(r"under-?\s?\d\d|\bu-?\d\d\b|youth|olympic|junior|schoolboy|student",a))
    if 'national' in a and ('team' in a or 'national u' in a): return 'futsal' if ('futsal' in a or 'beach' in a) else ('G' if g or ' b ' in a or 'amateur' in a else 'A')
    if 'junior' in a and not re.search(r"under-?\s?\d\d|\bu-?\d\d\b|youth|academy",a): return 'k'   # Boca Juniors, Argentinos Juniors, Junior de Barranquilla
    return 'a' if g or 'academy' in a else 'k'
TT={}; DT=set()
donem=collections.defaultdict(dict)
DB,DS,DM,DG=({s:x for s,x in tsv('donem_'+k)} for k in('bas','son','mac','gol'))
for p,s,t in tsv('donem'):
    a,e,mac,gol=(X.get(s,'') for X in(DB,DS,DM,DG))
    if t[0]!='Q' or t not in tad: continue
    if t not in TT: TT[t]=tur(t)
    if TT[t]=='futsal': continue
    donem[p][s]=(t,yl(a),yl(e),sy(mac) if mac else None,sy(gol) if gol else None)
# ---- Vikipedi donemleri: kulup kutusu varsa esas odur, Wikidata'dan yalnizca eksik kalan yillar eklenir
def birles(w,q,genc=()):
    if not any(a[1] for a in w): return q+[a[:5] for a in w if a[0] not in {b[0] for b in q}]
    v=[list(a[:5]) for a in w]; ids={a[0] for a in w}|set(genc)
    for a in v:
        if not a[1]:
            b=next((b for b in q if b[0]==a[0] and b[1]),None)
            if b: a[1],a[2]=b[1],b[2]
    for b in q:
        if b[0] not in ids and b[1] and not any(a[1] and a[1]<=b[1]<=(a[2] or BU) for a in v): v.append(b)
    return [tuple(a) for a in v]
SEZ={}; vk=collections.Counter()
for p,o in VI.items():
    if p not in ad: ad[p]=en[p]=o['ad']; vk['yeni']+=1
    if p not in dogum and o['dog']: dogum[p]=o['dog']; vk['dogum']+=1
    if p not in boy and o['boy']: boy[p]=o['boy']; vk['boy']+=1
    for a in o['kul']+o['mil']+o['gen']:
        if a[0] not in TT: TT[a[0]]=tur(a[0])
    if any('women' in tad[a[0]].lower() for a in o['mil']): kadin.add(p)
    q=list(donem.get(p,{}).values()); K_=[a for a in o['kul'] if TT[a[0]] in 'ka']; M_=[a for a in o['mil'] if TT[a[0]] in 'AG']+[a for a in o['kul'] if TT[a[0]] in 'AG']
    ku=birles(K_,[a for a in q if TT[a[0]]=='k'],[a[0] for a in o['gen']]); mi=birles(M_,[a for a in q if TT[a[0]] in 'AG'])
    if len(ku)+len(mi): donem[p]=dict(enumerate(ku+mi)); vk['donem']+=len(ku)+len(mi)
    if o['sez']: SEZ[p]=o['sez']; vk['sezonlu']+=1
print('vikipediden',dict(vk),flush=True)
for p in ad:                                                # dogum yili hic bilinmiyorsa ilk kulup yilindan tahmin
    if p not in dogum:
        y=[a[1] for a in donem.get(p,{}).values() if a[1] and a[1]>1860]
        if y: dogum[p]=min(y)-20; vk['dt']+=1; boy.pop(p,None); DT.add(p)
from latin import latin
for p in ad: ad[p]=latin(ad[p])
print('dogum tahmini',vk['dt'])
odul=collections.defaultdict(list)
BY=("ballon d'or",'fifa world player','best fifa','onze d','world soccer player','footballer of the year','player of the year','golden shoe','golden boot','golden ball','team of the year','capocannoniere','pichichi','top scorer','golden boy')
for p,o,y in tsv('odul'):
    a=odad.get(o,'')
    if any(b in a for b in BY) and 'coach' not in a and 'manager' not in a: odul[p].append((3 if "ballon d'or" in a or 'fifa world player' in a or 'best fifa' in a else 1,yl(y)))
ligde=collections.defaultdict(set)
for l in LG.values():
    for d in('en','tr'):
        f=KOK/f'veri/ham/kat_{d}_{l}.json'
        if f.exists():
            for p in json.loads(f.read_text('utf-8')): ligde[p].add(l)
# ---- mevki
AM={}; GR={}
for g,t in {'KL':'Q201330 Q172964 Q1317534','STP':'Q268258 Q1489923 Q904289 Q3522468 Q1109563','BEK':'Q90173132 Q5508224 Q107213256 Q124355618 Q65658786 Q124650007 Q2717266','DOS':'Q18691898','OS':'Q6008848','OOS':'Q90326494 Q1201458 Q6037916 Q1642283','KNT':'Q11681748 Q16501245 Q1369558 Q114358158 Q114358150 Q2827965 Q18450005 Q114358125 Q114358123','SF':'Q9731197','d':'Q336286 Q12366105','o':'Q193592 Q8025128','f':'Q280658 Q3446915 Q543457'}.items():
    for q in t.split(): AM[q]=g
GRUP={'KL':'K','STP':'D','BEK':'D','DOS':'O','OS':'O','OOS':'O','KNT':'F','SF':'F','d':'D','o':'O','f':'F'}
def zar(p,k): return zlib.crc32(f'{p}/{k}'.encode())/2**32
# 1975-1995'te oynayan savunmacilar: yeri yazidan okunanlar (savunma_mevki.py) ve elle dogrulananlar. Tahminde boy siniri kusaga gore, yeri kaynakta yazan 3.400 oyuncunun boylarindan (iki yerin dogru pay dengesi)
SMV={a[0]:a[1].split('/') for f in('savunma_mevki.txt','elle_mevki.txt') for a in(l.split('|') for l in (pathlib.Path(__file__).resolve().parent/f).read_text('utf-8').splitlines()) if a[0][:1]=='Q'}
def boysinir(d,son): return 183 if son<1975 or d>1975 else 180 if d<1955 else 181 if d<1965 else 182
def savunma(p,l,mt):
    if p not in SMV: return l,mt
    m=SMV[p]
    if m[0][0]=='+': return l+[x.lstrip('+') for x in m],mt
    i=min((l.index(x) for x in('STP','BEK') if x in l),default=0); k=[x for x in l if x not in('STP','BEK')]; return list(dict.fromkeys(k[:i]+m+k[i:])),0
def mevki(p,go,bo,d,son):
    l,mt=mevki_(p,go,bo,boysinir(d,son)); return savunma(p,l,mt)
def mevki_(p,go,bo,sinir):
    l=[AM[q] for q in mevq.get(p,[]) if q in AM]; w=VI[p]['mev'] if p in VI else []
    if w:                                                   # Vikipedi once; genel yazilmissa (d/o/f) Wikidata'daki ayni bolgenin kesin mevkisi
        l=[y for x in w for y in ([x] if x.isupper() or not any(i.isupper() and GRUP[i]==GRUP[x] for i in l) else [i for i in l if i.isupper() and GRUP[i]==GRUP[x]])]
    if not l: return [('STP','OS','SF','BEK')[int(zar(p,'m')*4)]],2          # kaynakta mevki yok
    a=[x for x in dict.fromkeys(l) if x.isupper()]
    orta=lambda:'OOS' if (go or 0)>.17 else 'DOS' if go is not None and go<.05 else 'OS'
    if a and l[0]=='o' and set(a)<={'STP','BEK','SF'}:      # kaynak once "orta saha", sonra "libero" diyor: asil yeri orta sahadir (Matthaus, Stielike), kesin mevki ikinci kalir
        b=orta(); return ['OS' if b=='OOS' and a[0]!='SF' else b]+a,0
    if a: return a,0
    c=[]
    for x in dict.fromkeys(l):
        if x=='d': c.append(('STP' if bo>=sinir else 'BEK') if bo else ('STP' if zar(p,'d')<.55 else 'BEK'))
        elif x=='o': c.append(orta())
        else: c.append('KNT' if go is not None and go<.2 and (bo or 180)<182 else 'SF')
    return c,1
# ---- turnuva kadrolari
mak={urllib.parse.unquote(x[1:-1].split('/wiki/',1)[1]).replace('_',' '):p for p,x in tsv('makale')}
mak.update({o['bas']:p for p,o in VI.items() if o['dil']=='en'})
isim=collections.defaultdict(list)
for p,a in en.items(): isim[sade(a)].append(p)
def turad(t):
    y=int(re.search(r'\d{4}',t)[0]) if re.search(r'\d{4}',t) else 2016
    for k,v in (('World Cup','Dünya Kupası'),('Euro','Avrupa Şampiyonası'),('Copa Am','Copa América'),('Cup of Nations','Afrika Uluslar Kupası'),('Asian Cup','Asya Kupası'),('Gold Cup','CONCACAF Altın Kupa'),('Confederations','Konfederasyonlar Kupası')):
        if k in t: return y,v
TUR={}; oyt=collections.defaultdict(list); eks=collections.Counter(); topk=0
for t,w in json.loads((T/'turnuva.json').read_text('utf-8')).items():
    y,ta=turad(t); K={}; ulk=None
    for l in w.split('\n'):
        h=re.match(r'^(={2,4})\s*(.*?)\s*\1',l)
        if h:
            b=re.sub(r'\{\{[^|}]*\|([^|}]*)[^}]*\}\}',r'\1',h[2]); b=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',b).strip(" '"); 
            ulk=None if re.match(r'(Group|Player|Notes|Ref|Stat|Age|Coach|Avera|See|External|Repres|By |Club|Pool|Summary)',b) else b; continue
        m=re.match(r"^\s*\{\{\s*nat[^|]*player[^|]*\|(.*)",l,re.I)
        if not m or not ulk: continue
        s=m[1]; n=re.search(r'\bname\s*=\s*(.*?)(?=\|\s*(?:age|caps|goals|club|clubnat|dob|other|sortname|date)\s*=|$)',s)
        if not n: continue
        n=re.sub(r'\{\{\s*(?:ill|interlanguage link)\s*\|\s*([^|{}]*)([^{}]*)\}\}',lambda i:(re.search(r'\|\s*lt\s*=\s*([^|]*)',i[2]) or [0,i[1]])[1],n[1],flags=re.I); lk=re.search(r'\[\[([^|\]]+)(?:\|([^\]]*))?\]\]',n); sn=re.search(r'\{\{\s*sortname\s*\|([^|}]*)\|([^|}]*)(?:\|([^|}=]*))?',n,re.I)
        if lk: hd=lk[1].strip(); gor=(lk[2] or lk[1]).strip()
        elif sn: gor=f'{sn[1].strip()} {sn[2].strip()}'; hd=(sn[3] or '').strip() or gor
        else: gor=re.sub(r"\{\{.*?\}\}|<.*?>|\(.*?\)|'''?",'',n).strip(' |}'); hd=gor
        hd=hd.replace('_',' ').split('#')[0]; hd=hd[:1].upper()+hd[1:]
        q=mak.get(hd)
        if not q:
            ad_=sade(re.sub(r'\s*\(.*\)','',hd)); c=[p for p in isim.get(ad_,[])+isim.get(sade(gor),[]) if 15<=y-dogum.get(p,0)<=46]
            db=re.search(r'\|\s*(19\d\d|20\d\d)\s*\|\s*\d+\s*\|\s*\d+',s.replace(str(y)+'|','',1)); c=list(dict.fromkeys(c))
            if len(c)>1:
                c2=[p for p in c if any(ulk.lower() in tad[d[0]].lower() for d in donem.get(p,{}).values() if TT[d[0]]=='A')]; c=c2 or c
            q=c[0] if len(c)==1 else None
        no=re.search(r'\bno\s*=\s*(\d+)',s); ps=re.search(r'\bpos\s*=\s*(\w\w)',s); cl=re.search(r'\bclub\s*=\s*\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',s)
        topk+=1
        if not q: eks[t]+=1
        K.setdefault(ulk,[]).append([q,gor,int(no[1]) if no else None,ps[1] if ps else None,cl[1] if cl else None])
        if q: oyt[q].append((y,ta,ulk))
    if K: TUR[f'{y} {ta}']={entr.get(u,u):v for u,v in K.items()}
print('turnuva',len(TUR),'kadro',sum(map(len,TUR.values())),'oyuncu satiri',topk,'eslesmeyen',sum(eks.values()),eks.most_common(4),flush=True)
# ---- oyuncu ozeti
# Sezon tablosu -> takvim yili basina (oynama orani, mac basina gol, mac). 2001-02 gibi bolunmus sezonun yarisi 2001'e yarisi 2002'ye
def sezonlar(S,d):
    if not S: return {}
    A=collections.defaultdict(lambda:[0,0,0])
    for y,bol,t,lm,lg,tm,tg,_ in S:
        m=lm if lm is not None else tm
        if m is None or m>90 or not d+14<=y<=BU or TT.get(t,'k')!='k': continue
        for y2,w in(((y,.5),(y+1,.5)) if bol else ((y,1),)):
            a=A[y2]; a[0]+=w*m; a[1]+=w*(lg or 0)
            a[2]+=w
    return {y:(min(1,a[0]/max(a[2],.5)/30) if a[2]<1.2 else min(1,a[0]/30),a[1]/a[0] if a[0]>=8 else None) for y,a in A.items() if a[0] or a[2]}
AYNI={'Q61775442'}   # Wikidata'da iki kez acilmis oyuncu: Ismail Goksel Senyuz = Ismail Senyuz (Q2405236)
O={}
for p,d in dogum.items():
    if not 1850<=d<=BU-15 or p not in ad or p in AYNI: continue
    ds=sorted(donem.get(p,{}).values(),key=lambda x:(x[1] or 9999,x[2] or 9999))
    ku=[x for x in ds if TT[x[0]]=='k']; mi=[x for x in ds if TT[x[0]]in'AG']; ty=[x[0] for x in oyt.get(p,[])]
    if not ds and p not in mevq: continue
    yb=[x[1] for x in ku if x[1] and d+14<=x[1]<=BU]; ye=[x[2] for x in ku if x[2] and x[2]<=BU+1]+ty
    acik=any(x[1] and not x[2] for x in ku)
    ilk=min(yb+ty) if yb or ty else d+19; son=max(ye+yb) if ye or yb else d+33
    if acik and BU-d<=(41 if p in VI else 36): son=BU
    elif not ye and not acik: son=max(son,d+33)
    if olum.get(p): son=min(son,olum[p])
    ilk=max(ilk,d+15); son=min(max(son,ilk),BU,d+45)
    if son<BAS or ilk>BU or son<ilk: continue
    A=[x for x in mi if TT[x[0]]=='A']; caps=max([x[3] or 0 for x in A] or [0])
    ust=sum(x[3] or 0 for x in ku if x[0] in tlig); top=sum(x[3] or 0 for x in ku)
    ag=[(min(x[3] or 15,150),math.log1p(tun[x[0]])) for x in ku]; kg=sum(a*b for a,b in ag)/sum(a for a,_ in ag) if ag else 1.5
    gm=[(x[3],x[4]) for x in ku if x[3] and x[4] is not None]; M=sum(a for a,_ in gm); go=sum(b for _,b in gm)/M if M>=30 else None
    bp=sum(a for a,_ in odul.get(p,[]))
    sk=1.0*math.log1p(un.get(p,0))+.45*math.log1p(caps)+(.25 if A else 0)+.22*math.log1p(ust)+.05*math.log1p(top)+.45*kg+.35*math.log1p(bp)+.12*math.log1p(len(ty))
    mv,mt=mevki(p,go,boy.get(p),d,son)
    O[p]=dict(d=d,ku=ku,mi=mi,ilk=ilk,son=son,sk=sk,kg=kg,go=go,mv=mv,mt=mt,oy=[y for _,y in odul.get(p,[]) if y],ty=ty,tl=oyt.get(p,[]),k=p in kadin,s=sezonlar(SEZ.get(p),d),
              gv=0 if not ku else 1 if not yb else 2 if not M else 3)
print('oyuncu',len(O),flush=True)
# ---- zirve: kendi kusagi (+-6 yil) icindeki sira
kv=collections.defaultdict(list)
for o in O.values(): kv[(o['k'],o['d'])].append(o['sk'])
E_=[(1,96.5),(4,93),(12,90),(40,86.5),(120,82.5),(400,78),(1200,73),(3500,67),(9000,61),(20000,55),(70000,45)]
pn={}
def zirve(o):
    a=(o['k'],o['d'])
    if a not in pn: pn[a]=sorted(-s for y in range(a[1]-6,a[1]+7) for s in kv.get((a[0],y),[]))
    r=bisect.bisect_left(pn[a],-o['sk'])+1
    for (a1,p1),(a2,p2) in zip(E_,E_[1:]):
        if r<=a2: return p1+(p2-p1)*max(0,(math.log(r/a1))/math.log(a2/a1))
    return 45
ZY={'KL':30,'STP':28,'BEK':27}
def yillar(o,z):
    zy=o['d']+ZY.get(o['mv'][0],27)
    if o['oy']: zy=round((zy+sorted(o['oy'])[len(o['oy'])//2])/2)
    if not(o['son']==BU and zy>BU): zy=max(min(zy,o['son']),o['ilk'])
    ha=collections.Counter(o['oy']); P={}; S=o['s']; on=sorted(a for y,(a,_) in S.items() if 20<=y-o['d']<=33); on=on[len(on)//2] if len(on)>3 else None
    for y in range(max(o['ilk'],BAS),o['son']+1):
        v=z-min(.28*(zy-y)**1.75,26) if y<zy else z-min(.55*max(0,y-zy-2)**1.45,30)
        s=S.get(y)
        # o yilin performansi: kulup seviyesi, gol orani, odul, turnuva kadrosu
        c=[x for x in o['ku'] if x[1] and x[1]<=y<=(x[2] or BU)]
        if c:
            v+=max(-2.5,min(2,1.2*(max(math.log1p(tun[x[0]]) for x in c)-o['kg'])))
            g=[x[4]/x[3] for x in c if x[3] and x[3]>=15 and x[4] is not None]
            if s and s[1] is not None and o['go'] is not None and o['mv'][0] in('SF','KNT','OOS'): v+=max(-2.5,min(2.5,7*(s[1]-o['go'])))   # o yilin gercek gol orani
            elif g and o['go'] is not None and o['mv'][0] in('SF','KNT','OOS'): v+=max(-2,min(2,8*(max(g)-o['go'])))
        if s and on is not None and y<BU: v+=max(-1.5,min(1,2.2*(s[0]-on)))       # o yil ne kadar oynadi
        if ha[y]: v+=min(3,1+ha[y])
        if y in o['ty']: v+=1
        P[y]=max(38,min(z+1.5,v))
    return P
# Alti buyuk lig disinda oynayanlarin zirvesi: sk'deki ust yalniz alti ligin macini sayar. Dunya Kupasi kadrosunda yer almis, 20+ milli macli oyuncunun obur kuluplerdeki maclari da
# kulubun taninirligi oraninda (en cok .7) sayilir. Siralama tablosu ayni kalir: kimsenin puani dusmez, 75'in altindaki degismez, 75-80 arasi kademeli artar, artis en cok 6
_l=json.loads((CIK/'ligler.json').read_text('utf-8')); _A=('E2','E3','I2','S2','F2','T2','D2','D3'); _k=lambda f:{q for l,y in _l.items() if f(l) for t in y.values() for q,_ in t}
ALTK=_k(lambda l:l in _A)-_k(lambda l:l not in _A)          # yalniz alt liglerde oynamis kulupler sayilmaz
def dis_ek(o,z):
    if o['k'] or z<=75 or max([x[3] or 0 for x in o['mi'] if TT[x[0]]=='A'] or [0])<20 or not any(t[1]=='Dünya Kupası' for t in o['tl']): return 0
    u=sum(x[3] or 0 for x in o['ku'] if x[0] in tlig); d=sum((x[3] or 0)*max(0,min(.7,(tun[x[0]]-30)/60)) for x in o['ku'] if x[0] not in tlig and x[0] not in ALTK)
    s=o['sk']; a=zirve(o); o['sk']=s+.22*(math.log1p(u+d)-math.log1p(u)); b=zirve(o); o['sk']=s; return min(6,b-a)*min(1,(z-75)/5)
for o in O.values(): o['z']=zirve(o)-min(12,.15*max(0,1925-o['d']))-(min(18,.5*max(0,1957-o['d'])) if o['k'] else 0); o['z']+=dis_ek(o,o['z']); o['p']=yillar(o,o['z'])
# ---- elle ayar
ara=collections.defaultdict(list)
for p,o in O.items():
    for a in {sade(ad[p]),sade(en[p])}: ara[(a,o['d'])].append(p)
bul=lambda a,d:max(ara.get((sade(a),int(d)),[]),key=lambda p:O[p]['sk'],default=None)
yok=[]
def elle(f):
    for s in (KOK/'veri'/f).read_text('utf-8').splitlines():
        if s.strip() and s[0]!='#':
            a,d,x=[i.strip() for i in s.split('|')]; p=bul(a,d)
            if p: yield p,x
            else: yok.append(a)
for p,x in elle('elle.txt'):
    a=[tuple(map(int,i.split(':'))) for i in x.split()]; o=O[p]; o['f']=max(o['p'].values(),default=0); o['p']={y:p1+(p2-p1)*(y-y1)/(y2-y1) for (y1,p1),(y2,p2) in zip(a,a[1:]) for y in range(y1,y2+1)}; o['e']=1
# ---- ozellikler (numpy ile hepsi birden)
AD=['HIZ','SUT','PAS','DRI','DEF','FIZ']; ADK=['UCM','ELT','AYK','REF','CIK','YER']
TIP={'KL':[0,-1,-14,2,-2,0],'STP':[-9,-36,-14,-17,3,3],'BEK':[3,-24,-4,-3,0,-3],'DOS':[-7,-14,0,-4,1,2],'OS':[-4,-7,3,1,-9,-3],'OOS':[0,-1,2,3,-34,-13],'KNT':[5,-3,-3,3,-40,-13],'SF':[0,3,-13,-2,-46,0]}
AGR={'KL':[.22,.18,.05,.25,.1,.2],'STP':[.1,0,.08,.04,.53,.25],'BEK':[.23,.02,.17,.14,.32,.12],'DOS':[.06,.05,.25,.12,.32,.2],'OS':[.1,.12,.35,.23,.1,.1],'OOS':[.13,.22,.27,.32,0,.06],'KNT':[.25,.2,.16,.34,0,.05],'SF':[.18,.44,.08,.18,0,.12]}
BK={'STP':.04,'BEK':.03,'DOS':.05,'OS':.09,'OOS':.17,'KNT':.2,'SF':.36}
ids=[p for p in O if O[p]['p']]; kis=np.zeros((len(ids),6),np.float32); ag=np.zeros((len(ids),6),np.float32)
for i,p in enumerate(ids):
    o=O[p]; m=o['mv'][0]; r=np.random.default_rng(zlib.crc32(p.encode())).standard_normal(6)   # her oyuncuda hep ayni sonuc
    t=np.array(TIP[m])+r*(2.2 if m=='KL' else 3.5)
    if m!='KL':
        if o['go'] is not None: t[1]+=max(-7,min(9,(o['go']-BK[m])*32))
        if p in boy: t[5]+=(boy[p]-181)*.45; t[0]-=(boy[p]-181)*.25
    kis[i]=t; ag[i]=AGR[m]
ix={p:i for i,p in enumerate(ids)}
sabit=np.zeros(len(ids),bool)
for p,x in elle('elle_ozellik.txt'): sabit[ix[p]]=True; kis[ix[p]]=np.array([int(a) for a in x.split()])-max(O[p]['p'].values())
n=[len(O[p]['p']) for p in ids]; ri=np.repeat(np.arange(len(ids)),n)
V=np.fromiter((v for p in ids for v in O[p]['p'].values()),np.float32); V=np.round(V)
yas=np.fromiter((y-O[p]['d'] for p in ids for y in O[p]['p']),np.float32); kl=np.repeat(np.array([O[p]['mv'][0]=='KL' for p in ids]),n)
x=np.maximum(0,yas-29)*~kl; ge=np.maximum(0,22-yas)*~kl
R=V[:,None]+kis[ri]+x[:,None]*np.array([-1.5,.2,.9,-.1,.3,-.6],np.float32)+ge[:,None]*np.array([.5,0,0,0,0,-1.5],np.float32)
ser=~sabit[ri]   # elle girilen ozellikler dengelenmez, oldugu gibi kalir
for _ in range(5): R=np.clip(R+((V-(R*ag[ri]).sum(1))*ser)[:,None],12,99)
R=np.concatenate([V[:,None],R],1).round().astype(int).tolist(); print('kart',len(R),flush=True)
# ---- yaz
for t in tad:
    if re.search('[\u0370-\u06ff]',tad[t]): tad[t]=latin(re.sub(r'\s*\([^)]*(?:клуб|футбол|كرة|قدم)[^)]*\)','',tad[t]))
CIK.mkdir(parents=True,exist_ok=True); (CIK/'oyuncular').mkdir(exist_ok=True)
def uyr(p):
    u=[ulad.get(u) or ulen.get(u,u) for u in dict.fromkeys(suy.get(p,[])+uy.get(p,[]))]
    if not u:                                               # kaynakta uyruk yok: milli takimi
        for x in O[p]['mi']:
            a=re.sub(r"\s*(wom[ae]n's |men's )?national .*",'',tad[x[0]]); a=entr.get(a,a)
            if a not in u and len(u)<2: u.append(a)
    return u
kt=set(); D=collections.defaultdict(dict); k=0; KART={}
for p,m in zip(ids,n):
    o=O[p]; rs=R[k:k+m]; k+=m
    don=lambda l:[[x[0],x[1],x[2],x[3],x[4]] for x in l]
    kt.update(x[0] for x in o['ku']+o['mi'])
    c=dict(ad=ad[p],dog=o['d'],uyruk=uyr(p),mevki=o['mv'],kulup=don(o['ku']),milli=don(o['mi']),yil=dict(zip(o['p'],rs)))
    if p in boy: c['boy']=boy[p]
    if o['k']: c['kadin']=1
    if ligde.get(p): c['lig']=sorted(ligde[p])
    if oyt.get(p): c['turnuva']=[f'{y} {t}' for y,t,_ in sorted(oyt[p])]
    if p in SEZ: c['sezon']=[[*x] for x in SEZ[p] if TT.setdefault(x[2],tur(x[2])) in 'ka']; kt.update(x[2] for x in c['sezon'])
    if p in DT: c['dog_tahmin']=1
    if o['mt']: c['mevki_tahmin']=o['mt']
    c['guven']=4 if 'e' in o else o['gv']; D[o['d']][p]=c; KART[p]=c
js=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
for d,v in D.items():
    with open(CIK/f'oyuncular/{d}.json.gz','wb') as f, gzip.GzipFile('','wb',6,f,mtime=0) as g: g.write(js(v).encode())
(CIK/'takimlar.json').write_text(js({t:dict(ad=tad[t],tur={'A':'milli','G':'genc_milli','k':'kulup','a':'altyapi','futsal':'futsal'}[TT[t]],**({'ulke':ulad.get(tulke[t]) or ulen.get(tulke[t])} if tulke.get(t) in ulad or tulke.get(t) in ulen else {}),**({'lig':tlig[t]} if t in tlig else {})) for t in sorted(kt)}),'utf-8')
(CIK/'turnuvalar.json').write_text(json.dumps({t:{u:[dict(id=q,ad=g,no=no,mevki=ps,kulup=cl) for q,g,no,ps,cl in l] for u,l in K.items()} for t,K in sorted(TUR.items())},ensure_ascii=False,separators=(',',':')).replace('},"','},\n"'),'utf-8')
import csv
with open(CIK/'oyuncu_listesi.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f); w.writerow(['id','ad','dogum','uyruk','mevki','zirve_yili','zirve_overall','ilk_yil','son_yil','lig','kadin','guven'])
    for p in sorted(ids,key=lambda p:(-max(O[p]['p'].values()),ad[p])):
        c=KART[p]; zy=max(c['yil'],key=lambda y:c['yil'][y][0]); w.writerow([p,c['ad'],c['dog'],'/'.join(c['uyruk']),'/'.join(c['mevki']),zy,c['yil'][zy][0],min(c['yil']),max(c['yil']),'/'.join(c.get('lig',[])),c.get('kadin',0),c['guven']])
# ---- kontrol ciktisi
er=[p for p in ids if not O[p]['k']]
print('yok',yok,'| kadin',len(ids)-len(er),'| uyruklu',sum(bool(KART[p]['uyruk']) for p in ids),'| mevkisi kaynakta yok',sum(O[p]['mt']==2 for p in ids),'| guven',collections.Counter(c['guven'] for c in KART.values()))
print('\nFORMUL ILK 60:',' ; '.join(f"{O[p]['z']:.0f} {ad[p]} {O[p]['d']}" for p in sorted(er,key=lambda p:-O[p]['z'])[:60]))
print('\nELLE/FORMUL:',' ; '.join(f"{ad[p]} {max(O[p]['p'].values()):.0f}/{O[p]['f']:.0f}" for p in er if 'f' in O[p]))
print('\nTR ILK 50:',' ; '.join(f"{O[p]['z']:.0f} {ad[p]}" for p in sorted((p for p in er if 'TR' in ligde.get(p,()) and 'e' not in O[p]),key=lambda p:-O[p]['z'])[:50]))
for a,d,y in [('Lionel Messi',1987,2012),('Lionel Messi',1987,2026),('Diego Maradona',1960,1986),('Rüştü Reçber',1973,2002),('Alex de Souza',1977,2011),('Cristiano Ronaldo',1985,2014),('Gheorghe Hagi',1965,1994)]:
    p=bul(a,d); c=KART.get(p) if p else None; print(a,y,c and (c['uyruk'],c['mevki'],c['yil'].get(y)))
h=bul('Gheorghe Hagi',1965); print([(tad[x[0]],*x[1:]) for x in KART[h]['kulup']]); print({l:sum(l in ligde.get(p,()) for p in ids) for l in LG.values()}); yc=collections.Counter(y for p in ids for y in KART[p]['yil']); print({y:yc[y] for y in range(1976,2027,5)}); print({a:len(v) for a,v in list(TUR.items())[-3:]}, [t for t in TUR if 'Dünya' in t and int(t[:4])>=1976]); print('2002 TR eslesen',sum(bool(KART.get(x[0])) for x in TUR['2002 Dünya Kupası']['Türkiye']),'| 1976+ turnuva satiri',sum(1 for t,K in TUR.items() if int(t[:4])>=1976 for l in K.values() for x in l),'kartli',sum(x[0] in KART for t,K in TUR.items() if int(t[:4])>=1976 for l in K.values() for x in l)); D_=[KART[p] for p in ids]; bad=sum(1 for c in D_ for v in c['yil'].values() if not(all(12<=i<=99 for i in v))); print('sinir disi kart',bad); raise SystemExit
print('\n2002 TURKIYE'); 
for q,g,no,ps,cl in TUR.get('2002 Dünya Kupası',{}).get('Türkiye',[]): c=KART.get(q); print(no,ps,g,cl,c and (c['mevki'],c['yil'].get(2002),[(tad[x[0]],*x[1:]) for x in c['milli'] if TT[x[0]]=='A'][:1]))
