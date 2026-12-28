"""Vikipedi sayfalarindan ayiklanan bilgiler (veri/viki/<dil>_ayik.jsonl.gz) + kimlik tablolari -> oyuncu basina tek kayit.
topla() -> (V, TK): V[oyuncu]={ad,dog,boy,mev,kul,mil,gen,sez}; donem satiri (takim,bas,son|None,mac,gol,kiralik); TK[takim]=ad"""
import json,gzip,pathlib,urllib.parse,collections,re,zlib
KOK=pathlib.Path(__file__).resolve().parent.parent
if KOK.name=='depo': KOK=KOK.parent
T=KOK/'veri/toplu'; VK=KOK/'veri/viki'; DIL='en tr de it es fr pt nl pl ru uk ar sv cs da no hu'.split()
YED=re.compile(r"\b(B|C|II|III|2|U-?\d\d|Reserves?|Castilla|Amateure?|Youth|Academy|Primavera)\b\s*(team)?\)?$|\bB team|[Rr]eserve|[Aa]cademy|[Uu]nder-|youth|[Uu]\d\d")
DN=TAD=None
EV={'it':'Q38'}; UL={}
def donemler():                                             # Wikidata: oyuncu -> {(takim, baslangic yili)}; TAD: takim adi
    global DN,TAD
    if DN is not None: return
    TAD={}; DN=collections.defaultdict(set); k=lambda x:x.rsplit('/',1)[-1][:-1]
    for f_ in('takimad2','takimad'):
        for l in open(T/(f_+'.tsv'),encoding='utf-8'): a,b=l.rstrip('\n').split('\t'); TAD[k(a)]=b
    Y={}
    for l in open(T/'donem_bas.tsv',encoding='utf-8'):
        a,b=l.rstrip('\n').split('\t')
        if b[:4].isdigit(): Y[a.rsplit('/',1)[-1]]=int(b[:4])
    for l in open(T/'donem.tsv',encoding='utf-8'): a,i,b=l.rstrip('\n').split('\t'); DN[k(a)].add((k(b),Y.get(i.rsplit('/',1)[-1])))
def esle(L,oy,tb,bs):                                       # yonlendirme basliklari: ayni oyuncunun ayni yil basladigi Wikidata donemiyle oylama
    donemler(); c=collections.defaultdict(collections.Counter)
    for t,q0,o in L:
        D=DN.get(oy.get(t) or q0)
        if not D: continue
        bil={tb.get(a[2]) or (bs.get(a[2]) or [None])[0] for a in o['kul']+o['mil'] if a[2]}; bos=[x for x in D if x[0] not in bil and x[0] in TAD]
        for a in o['kul']+o['mil']:
            if a[2] and a[2] not in tb and a[2] not in bs and a[0]:
                for x in bos:
                    if x[1]==a[0]: c[a[2]][x[0]]+=1
    r={}
    for a,v in c.items():
        q,n=v.most_common(1)[0]
        if n>=3 and n>=.6*sum(v.values()) and bool(YED.search(a))==bool(YED.search(TAD[q].split('"')[1] if '"' in TAD[q] else '')): r[a]=q
    return r
def harita(ad):
    r={}; f=T/(ad+'.tsv')
    if f.exists():
        with open(f,encoding='utf-8') as g:
            next(g)
            for l in g: a,b=l.rstrip('\n').split('\t'); r[urllib.parse.unquote(b[1:-1].split('/wiki/',1)[1]).replace('_',' ')]=a.rsplit('/',1)[1][:-1]
    return r
# Mevki yazisi -> bizim kod; buyuk harf kesin, kucuk harf genel (d/o/f). Sira onemli
MV=[('KL',r'goal|keeper|kaleci|torwart|torh|portier|portero|guardameta|gardien|goleiro|guarda-redes|doelman|keeper|bramkarz|вратар|воротар|حارس|målvakt|brank|målmand|keeper|kapus|^tor$|arquer|porter[ao]|goleira|doelvrouw|målvogter|målmann'),
 ('BEK',r'full.?back|wing.?back|left.?back|right.?back|rechtsback|linksback|\bbek\b|außenverteidiger|terzino|esterno di difesa|lateral|latéral|carrilero|vleugelverdediger|боковой защитник|ظهير|ytterback|boční|szélsőhátvéd|arrière (?:droit|gauche)|(?:links|rechts)achter|defesa (?:esq|dir)\w*|zaguero lateral'),
 ('STP',r'cent(re|er).?(back|half|def)|central def|sweeper|(?<!ön )libero|stoper|innenverteidiger|difensore centrale|defensa central|zagueiro|défenseur central|centrale verdediger|central defen|stopper|центральн\w+ защитник|قلب دفاع|mittback|zaguero|střední obránce|középhátvéd|^central$|قلب الدفاع|zagueira|centerhalv|senterhalf|középfedezet|mittelläufer'),
 ('DOS',r'defensive mid|holding|wing.?half|half.?back|left.?half|right.?half|ön libero|defansif orta|defensives mittelfeld|mediano|pivote|volante defensivo|volante|milieu défensif|defensieve midden|опорн|وسط مدافع|defensiv mittf|ارتكاز|محور|läufer|(?:höger|vänster)halv|(?:bal|jobb)fedezet|(?:bal|jobb)half|^demi$|primeiro volante|mediocentro defensivo'),
 ('OOS',r'attacking mid|second striker|inside|playmaker|shadow|ofansif orta|10 numara|offensives mittelfeld|hängende|trequartista|mezzapunta|mediapunta|meia.?atacante|médio ofensivo|meneur|milieu offensif|aanvallende midden|атакующ\w+ полузащ|мِهاجم ثان|offensiv mittf|seconda punta|on numara|oyun kurucu|sol iç|sağ iç|enganche|صانع|^inner$|(?:höger|vänster)inner|(?:bal|jobb)összekötő|(?:links|rechts)binnen|инсайд|rozgrywając|halbstürmer|mezzala|interior'),
 ('KNT',r'winger|wide mid|left.?mid|right.?mid|outside|kanat|\baçık\b|flügel|außenst|\bala\b|esterno|extremo|ailier|ponta|vleugelspeler|buitenspeler|skrzydł|вингер|край|جناح|ytter|křídel|szélső|puntero|allier|(?:links|rechts)buiten|вінгер|вінґер|kantspiller|\bkant\b|fløj|(?:venstre|høyre)ving|flanke|linksaußen|rechtsaußen'),
 ('OS',r'central mid|box.to.box|merkez orta|zentrales mittelfeld|centrale midden|mediocentro|milieu central|центральн\w+ полузащ'),
 ('SF',r'striker|cent(re|er).?forward|santrfor|santrafor|forvet|mittelst|centravanti|prima punta|delantero centro|centroavante|avant-centre|spits|napastnik|центральн\w+ нападающ|centerforward|hrotov|\bpunta\b|středopř|avant centre|^spiss$|^center$'),
 ('d',r'defen|defan|savunma|back|abwehr|verteidig|difens|zaguero|défens|verdedig|obrońc|защитник|захисник|مدافع|försvar|obránc|forsvar|hátvéd|védő|защитниц|захисниц|دفاع|defas|defesa|arrière|obranc'),
 ('o',r'mid[iv]?f|orta saha|mittelfeld|centrocamp|mediocamp|centrocampista|medio|meio|meia|médio|milieu|middenveld|pomocnik|полузащит|півзахис|وسط|mittfält|zálož|midtbane|középpály|ortasaha|pomocnicz|хавбек|fedezet|^interno$|středopol|záloha'),
 ('f',r'forward|attack|hücum|sturm|stürmer|angreif|attacc|delanter|attaquant|avançado|atacante|aanvall|нападающ|нападник|مهاجم|anfall|forvard|útočn|angri|csatár|támadó|napastnicz|нападниц|هجوم|angre[pb]|aanval')]
MV=[(k,re.compile(r,re.I)) for k,r in MV]
def mev(l):
    r=[]
    for a in l:
        a=a.split('#')[-1] if '#' in a else a
        for b in re.split(r'[,/;]| and | or | ve | und | e | y | et ',re.sub(r'\(.*?\)','',a)):
            k=next((k for k,x in MV if x.search(b)),None)
            if k and k not in r: r.append(k)
    return r[:4]
def topla(diller=DIL):
    for f_ in('tulke2','tulke','takimulke'):
        for l in open(T/(f_+'.tsv'),encoding='utf-8'): a,b=l.rstrip('\n').split('\t'); UL[a.rsplit('/',1)[-1][:-1]]=b.rsplit('/',1)[-1][:-1]
    V={}; TK={}; say=collections.Counter(); GA=collections.defaultdict(collections.Counter)      # GA: yazilan ad -> kimlik (butun diller)
    sd=lambda a:re.sub(r'[^\w@/]+',' ',a.lower()).strip()
    for dil in diller:
        f=VK/f'{dil}_ayik.jsonl.gz'
        if not f.exists(): continue
        m='makale'+('' if dil=='en' else '_'+dil); oy={**harita(f'makale_{dil}_ek'),**harita(m)}
        tb={**harita('tsayfa2_'+dil),**harita('tsayfa_'+dil)}; g=VK/f'baslik_{dil}.json'; bs=json.loads(g.read_text('utf-8')) if g.exists() else {}
        COP=re.compile(r'^(archivo|total|serie [abcd]\b|categor|primera |segunda |liga |torneo|\{|\|)',re.I); L=[json.loads(l) for l in gzip.open(f,'rt',encoding='utf-8')]
        for _,_,o in L: o['kul']=[a for a in o['kul'] if not COP.search(a[3]) and not COP.search(a[2] or '')]
        es=esle(L,oy,tb,{}); tb.update(es); say['oylamayla_'+dil]=len(es)
        ad=collections.defaultdict(collections.Counter)                                   # baglantisiz yazilmis kulup adi -> en cok hangi sayfa
        for _,_,o in L:
            for a in o['kul']+o['mil']:
                if a[2]: ad[a[3].lower()][a[2]]+=1
        adb={}
        for a,c in ad.items():
            b,n=c.most_common(1)[0]
            if n>=2 and n>=.7*sum(c.values()): adb[a]=b
        # it/tr/es: {{fb|TUR}} gibi ulke kodlari -> ayni oyuncularin bilinen milli takimlarindan oylamayla
        kod=collections.defaultdict(collections.Counter); var={a[3] for _,_,o in L for a in o['mil'] if a[3][:1]=='@' and a[3][:2]!='@@'}
        if var:
            donemler()
            for t,q0,o in L:
                q=oy.get(t) or q0
                for a in o['mil']:
                    if a[3][:1]=='@' and a[3][:2]!='@@':
                        u=a[3].split('/U')[1] if '/U' in a[3] else None
                        for b in {x[0] for x in DN.get(q,()) if 'national' in TAD.get(x[0],'')}:
                            n=TAD[b]; m=re.search(r'under-?\s?(\d\d)|\bU-?(\d\d)',n)
                            if (m and (m[1] or m[2]))==u and not re.search(r'women|Olympic|amateur|futsal| B ',n): kod[a[3]][b]+=1
        KD={k:c.most_common(1)[0][0] for k,c in kod.items()}
        bel={}
        def kim(bas,yaz):
            k=(bas,yaz)
            if k in bel: return bel[k]
            b=bas or adb.get(yaz.lower()); q=None
            if yaz[:1]=='@' and yaz[:2]!='@@':
                if yaz in KD: bel[k]=KD[yaz]; TK.setdefault(KD[yaz],yaz); return KD[yaz]
                return None
            if b:
                q=tb.get(b); u=b
                if not q and b in bs:
                    q,u=bs[b]
                    if q and (YED.search(b) or YED.search(yaz)) and not YED.search(u): q=None; u=b   # yedek takim ana kulube baglanmasin
            else: u=yaz.lstrip('@')
            if not q and dil!='en':                         # baska dilden bilinen ayni ad
                c=GA.get(sd(yaz.lstrip('@')))
                if c: 
                    q1,n=c.most_common(1)[0]; q=q1 if n>=2 and n>=.7*sum(c.values()) else None
                    if not q and not bas and not b: q=next((x for x,n in c.most_common(4) if n>=2 and UL.get(x)==EV.get(dil)),None)   # it: baglantisiz ad -> once o ulkenin takimi
            if not q: q='V%08x'%zlib.crc32((u if dil=='en' else dil+':'+u).encode()); say['kimliksiz_takim']+=1
            TK.setdefault(q,u); bel[k]=q; return q
        def oyla(l):
            for a in l:
                q=kim(a[2],a[3])
                if q and q[0]=='Q': GA[sd(a[3])][q]+=1
        for _,_,o in L: oyla(o['kul']); oyla(o['mil'])
        for t,q0,o in L:
            q=oy.get(t) or q0 or (bs.get(t) or [None])[0]
            if not q:
                if not o['kul']: continue
                q='V%08x'%zlib.crc32((dil+':'+t).encode())
            d=lambda l:[(kim(a[2],a[3]),a[0] or None,a[1] or None,a[5],a[6],a[4]) for a in l if kim(a[2],a[3])]
            n=dict(ad=o['ad'] or re.sub(r'\s*\(.*','',t),bas=t,dog=o['dog'],boy=o['boy'] if o['boy'] and 150<=o['boy']<=215 else None,mev=mev(o['mev']),kul=d(o['kul']),mil=d(o['mil']),gen=d(o['gen']),sez=[(a[0],a[1],kim(a[2],a[3]),*a[5:10]) for a in o['sez']],dil=dil)
            say[dil]+=1; e=V.get(q)
            if not e: V[q]=n; continue
            for k in('dog','boy'): e[k]=e[k] or n[k]                                      # ikinci dil yalnizca bosluklari doldurur
            if not any(x.isupper() for x in e['mev']) and any(x.isupper() for x in n['mev']) or not e['mev']: e['mev']=n['mev'] or e['mev']
            for k in('kul','mil','gen','sez'):
                puan=lambda l:sum((a[1] is not None)+(a[3] is not None) for a in l) if k!='sez' else len(l)
                if puan(n[k])>puan(e[k])*1.3: e[k]=n[k]
    print('viki',dict(say),'oyuncu',len(V),'takim',len(TK),flush=True); return V,TK
if __name__=='__main__':
    V,TK=topla(); c=collections.Counter(tuple(o['mev'][:1]) for o in V.values()); print(c)
    for q in('Q615','Q17515'): print(V[q]['ad'],V[q]['mev'],V[q]['kul'],V[q]['mil'],V[q]['sez'][:4])
