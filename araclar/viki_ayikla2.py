"""Ingilizce disindaki dillerin futbolcu kutulari -> ayni kayit bicimi (viki_ayikla.sayfa gibi).
viki_ayikla2.py [dil ...]  veri/viki/<dil>/*.json.gz -> veri/viki/<dil>_ayik.jsonl.gz"""
import re,json,gzip,sys,pathlib,collections
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from viki_ayikla import TEM,kapan,alanlar,duz,bag,sayi,yillar,BAG,YY,KOK,izgara
KIRA=re.compile(r'emp fut|seta fut|фарм|kiral|loan|leih|prestito|préstamo|cesión|\bprêt|empr|huur|wypoż|аренд|оренд|إعارة|lån|hosto|leje|kölcsön|→',re.I)
MG=re.compile(r'(\d{1,4})\s*\+?\s*(?:\(\s*[-–—−]?\s*(\d{1,3}|\?)?)?')
def macgol(s):
    s=duz(re.sub(r'\{\{\s*0+\s*\}\}|\{\{0\|\d+\}\}','',s)).replace('.','').strip(); m=MG.match(s.lstrip('(').strip())
    if not m: return None,None
    if re.search(r'\(\s*[-–—−]\s*[\d?]',s): return int(m[1]),0                     # kaleci: yedigi gol eksiyle yazilir
    return int(m[1]),int(m[2]) if m[2] and m[2]!='?' else None
DOS=re.compile(r'\[\[\s*(?:file|image|fichier|plik|datei|bild|fil|файл|зображення|ملف|soubor|fájl|bestand|imagem|ficheiro|archivo|dosya|immagine)\s*:[^\[\]]*\]\]',re.I)
def takim_ad(s):                                            # it: {{Calcio Lazio|G}} , {{Naz|CA|ARM|M}}
    s=DOS.sub('',s); b=bag(s)
    if b: return b,duz(s) or b
    m=re.search(r'\{\{\s*(?:Futebol|Fk\s*\||Fkb?\s*\|)\s*([^|{}]+)',s)
    if m: return None,m[1].strip()                                                  # pt: {{Futebol Bahia}} , no: {{Fk|Malvik}}
    m=re.search(r'\{\{\s*reprezentacja\s*\|([^{}]*)\}\}',s,re.I)                      # pl: pn = futbol; pr hentbol, fs salon, pnp plaj
    if m:
        p=[x.strip() for x in m[1].split('|')]; u=re.search(r'1[5-9]|2[0-3]',' '.join(p[1:]))
        if len(p)>1 and p[1].lower() not in('pn','pnk'): return None,''
        return None,('@'+p[0]+('/U'+u[0] if u else '') if re.fullmatch('[A-Z]{3}',p[0]) else '@@'+p[0])
    m=re.search(r'\{\{\s*([A-Z]{3})(?:f| football)\s*(?:\|([^{}]*))?\}\}',s)
    if m: u=re.search(r'1[5-9]|2[0-3]',m[2] or s[m.end():]); return None,'@'+m[1]+('/U'+u[0] if u else '')
    m=re.search(r'\{\{\s*Calcio ([^|}]+)',s)
    if m: return None,m[1].strip()
    m=re.search(r'\{\{\s*(?:Naz\w*|fbu?|fb|bayraksimge\w*|hff|hffd|ك ق|nft|n?fu?)\s*\|([^{}]*)\}\}',s,re.I)
    if m:
        p=[x.strip() for x in m[1].split('|')]; k=next((x for x in p if re.fullmatch(r'[A-Z]{3}(?: .*)?',x)),None); g=next((x for x in p if re.fullmatch(r'(?:U-?|under-?|u=)?\s?(1[5-9]|2[0-3])',x,re.I)),None)
        if k: return None,'@'+k[:3]+('/U'+re.sub(r'\D','',g) if g else '')      # ulke kodu; birlestirme asamasinda milli takima cevrilir
        n=next((x[5:] for x in p if x.startswith('name=')),None) or (p[0] if re.fullmatch(r'[^\W\d_ ][^\d=]{2,25}',p[0]) else None)
        if n: return None,'@@'+n
    return None,duz(s)
def satir(y,t,mg,g=None):
    y1,y2=yillar(y); b,n=takim_ad(t); m,go=macgol(mg)
    if g is not None: go=(macgol(g)[0])
    n=re.sub(r'\((?:kiral|loan|leih|prest|prést|ced).*?\)|→|^[-–—*\s]+','',n,flags=re.I).strip()
    if re.match(r'^\W*(?:\{\{|!|всего|total|totalt|celkem|összesen|razem|łącznie)',n,re.I) or n[:1]!='@' and not re.search(r'[^\W_]{2}',re.sub(r'\(.*?\)','',n)): return None
    return [y1,y2,b,n[:80],int(bool(KIRA.search(t))),m,go] if n and not re.fullmatch(r'[\d\s()?–-]*',n) else None
def tablolu(s,ad):                                          # {{ad|yil|takim|mac (gol)}} satirlari
    r=[]
    for m in re.finditer(r'\{\{\s*(?:'+ad+r')\s*\|',s,re.I):
        k=s[m.start():kapan(s,m.start())]; p=parca(k)
        p=[x for x in p[1:] if not re.match(r'^\s*[a-zA-Z_]+\s*=',x)]
        if len(p)>=2:
            a=satir(p[0],p[1],p[2] if len(p)>2 else '',p[3] if len(p)>3 and re.match(r'^\W*\d',p[3]) else None)
            if a: r.append(a)
    return r
def parca(k):
    d=b=i=0; p=[]; k=k[2:-2]
    while i<len(k):
        c=k[i:i+2]
        if c in('{{','[['): d+=1; i+=2; continue
        if c in('}}',']]'): d-=1; i+=2; continue
        if k[i]=='|' and d==0: p.append(k[b:i]); b=i+1
        i+=1
    return p+[k[b:]]
def numarali(k,yil,kul,mac,gol):                            # kulüpyıl1 / kulüp1 / maç1 / gol1
    r=[]
    for i in range(1,41):
        c=next((k[a+str(i)] for a in kul if k.get(a+str(i))),None)
        if not c: continue
        al=lambda l:next((k[a+str(i)] for a in l if k.get(a+str(i))),'')
        a=satir(al(yil),c,al(mac),re.sub(r'^\s*\(','',al(gol)))
        if a: r.append(a)
    return r
def satirli(y,t,m='',g=''):                                 # <br> ya da satir sonu ile alt alta yazilmis sutunlar
    def b(s):
        l=re.split(r'<br\s*/?\s*>\s*\n?|\n',s or ''); return l
    dolu=lambda l:[x for x in l if x.strip()]
    Y,Tk,M,Gg=b(y),b(t),b(m),b(g)
    if len(Y)!=len(Tk) or not all(x.strip() for x in Tk): Y,Tk=dolu(Y),dolu(Tk)
    if Tk and not Y: Y=['']*len(Tk)
    if len(Y)==len(Tk)+1 and re.search(r'tota|celk|összes',Y[-1],re.I): Y=Y[:-1]
    if not Tk: return []
    if len(Y)!=len(Tk): Y=['']*len(Tk)                     # yil sayisi tutmuyor: takim bilinir, yili bilinmez
    def esit(M):
        if len(M)==len(Tk): return M
        D=dolu(M)
        if len(D)==len(Tk): return D
        return M+['']*(len(Tk)-len(M)) if '<br' in (m or '')and len(M)<len(Tk) else ['']*len(Tk)
    M=esit(M); Gg=esit(Gg) if dolu(Gg) else None; r=[]
    for i,(u,v) in enumerate(zip(Y,Tk)):
        a=satir(u,v,M[i],Gg[i] if Gg else None)
        if a: r.append(a)
    return r
def uclu(v):                                                # {{trois colonnes|yil|takim|mac (gol)|yil|...}} , {{футбольная карьера|...}}
    r=[]
    for m in re.finditer(r'\{\{\s*(?:спортивная карьера|спортивна кар.єра|футбольная карьера|футбольна кар.єра|(?:deux|trois|quatre) colonnes|parcours[^|{}\n]*|carrière[^|{}\n]*)\s*\|',v,re.I):
        p=[q for q in parca(v[m.start():kapan(v,m.start())])[1:] if not re.match(r'^\s*[\w-]+\s*=',q)]
        ilk=[i for i,q in enumerate(p[:-1]) if re.match(r'^\W*(?:avant|dès|depuis|до|с|по)?\W*(?:1[89]|20)\d[\d?]',duz(q)) and re.search(r'[^\W\d_]{2}|\[\[|\{\{',p[i+1]) and not re.search(r'[^\W\d_]{5}',duz(q))]
        for a,i in enumerate(ilk):
            s=ilk[a+1] if a+1<len(ilk) else len(p); z=satir(p[i],p[i+1],re.sub(r'[↑↓*†‡]','',p[i+2]) if i+2<s else '')
            if z: r.append(z)
    return r
def unlem(v):                                               # pl: ! yil ! takim ! mac ! gol
    r=[]
    for l in v.split('\n'):
        if not l.strip().startswith('!'): continue
        c=[x.strip() for x in l.strip()[1:].split('!')]
        if len(c)<2: continue
        tt=lambda x:re.sub(r'\{\{\s*tooltip\s*\|([^|}]*)[^}]*\}\}',r'\1',x,flags=re.I); a=satir(c[0],c[1],tt(c[2]) if len(c)>2 else '',tt(c[3]) if len(c)>3 and c[3] else None)
        if a: r.append(a)
    return r
def rjadok(v):                                              # uk: {{Футболіст рядок 1|yil|bayrak|takim|mac|gol}}
    r=[]
    for m in re.finditer(r'\{\{\s*Футболіст рядок\s*\d?\s*\|',v,re.I):
        p=parca(v[m.start():kapan(v,m.start())])[1:]
        if len(p)<3: continue
        a=satir(p[0],p[2] if re.search(r'[^\W\d_]{2}',duz(p[2])) else p[1]+p[2],p[3] if len(p)>3 else '',p[4] if len(p)>4 else None)
        if a: r.append(a)
    return r
def wtablo(s):                                              # kutu alanindaki ya da bolumdeki wiki tablosu: yil | takim | mac (gol)
    r=[]
    for w in re.findall(r'\{\|(.*?)\n\s*\|\}',s+'\n|}' if '{|' in s and '|}' not in s else s,re.S):
        G=izgara(w); 
        for g in G:
            h=[c for c,_ in g]; j=next((i for i,c in enumerate(h) if YY.search(duz(c))),None)
            if j is None: continue
            ta=[i for i,c in enumerate(h) if i!=j and (bag(c) or '{{' in c or re.search(r'[^\W\d_]{3}',duz(c)))]
            if not ta: continue
            t=next((i for i in ta if bag(h[i])),ta[0]); sn=[i for i in range(max(t,j)+1,len(h)) if re.match(r'^\W*\d',duz(h[i]))]
            a=satir(h[j],h[t],h[sn[0]] if sn else '',h[sn[1]] if len(sn)>1 and '(' not in h[sn[0]] else None)
            if a: r.append(a)
    return r
def sirala(*l):
    return max(l,key=lambda r:sum((a[0] is not None)+(a[5] is not None)+1 for a in r),default=[])
KUTU={'tr':r'futbolcu bilgi kutusu|futbolcu','de':r'infobox fu(?:ß|ss)ballspieler(?:in)?','it':'sportivo','es':r'ficha de (?:deportista|futbolista|entrenador(?: de fútbol)?)','fr':r'infobox (?:footballeur|joueur de football)','pt':r'info/futebolista|info/treinador(?: de futebol)?|futebolista infobox|info futebolista','nl':r'infobox (?:voetballer|voetbalspeler|sportpersoon|sporter)','pl':r'piłkarz infobox|sportowiec infobox|piłkarz','ru':r'футболист','uk':r'футболіст','ar':r'(?:صندوق )?معلومات (?:سيرة لاعب كرة قدم|سيرة كرة قدم|لاعب كرة قدم|سيرة كرة القدم)|معلومات سيرة كرة قدم','sv':r'(?:infobox )?fotbollsspelare|fotbollsspelare','cs':r'infobox[ -]+fotbalista','da':r'infoboks fodboldbiografi|infobox fodbold\w*|fodboldspiller infobox|infobox fodbold biografi','no':r'infoboks lagspiller|infoboks fotballspiller|infoboks fotball\w*|fotballspiller','hu':r'labdarúgó infobox'}
AL={'mev':'pozisyon position ruolo posición posicion poste posição posicao positie pozycja позиция позиція المركز مركز position1 rolle pozice position posisjon poszt spelposition amplua амплуа','boy':'boyu boy größe groesse altezza altura taille lengte wzrost рост зріст  الطول طول height längd výška højde høyde magasság','dog':'doğumtarihi дата-народження fødselsdato datadenascimento fechadenacimiento doğum_tarihi geburtstag annonascita fecha_nacimiento fecha_de_nacimiento fechadenacimiento date_de_naissance data_nascimento datadenascimento nascimento_data geboortedatum data_urodzenia дата_рождения датарождения дата_народження تاريخ_الولادة تاريخ_الميلاد birth_date födelsedatum datum_narození fødselsdato fødselsdag født születési_dátum születésidátum születési_adatok geboren'}
SUT={                                                       # dil: (kulup, milli, genc) x (yil, takim, mac(gol), gol) alan adlari
'fr':[('','parcours_pro parcours_senior parcours_amateur','',''),('','sélection_nationale','',''),('','parcours_junior','','')],
'pl':[('','kariera_seniorska','',''),('','kariera_reprezentacyjna','',''),('','kariera_juniorska','','')],
'ru':[('','клубы','',''),('','национальная_сборная','',''),('','молодёжные_клубы','','')],
'uk':[('роки','клубний_гравець клуби','ігри(голи)',''),('збірна-роки','гравець_збірної збірна-команда','збірна-ігри(голи)',''),('юнацькі-роки','юнацькі-клуби','','')],
'pt':[('ano','clubes','jogos(golos) jogos(gols)',''),('anoselecao','selecaonacional','partidasselecao',''),('jovemanos','jovemclubes','','')],
'nl':[('seizoen','club','wedstr(goals) wedstrijden(goals)',''),('interlandjaren','interlandteam land','interlandwedstrijden(goals) interlands(goals)',''),('jeugdjaren','jeugdteams','','')],
'sv':[('seniorår proffsår år','seniorklubbar proffsklubbar klubb','antalseniormatcher(mål) antalproffsmatcher(mål)',''),('landslagsår','landslag','antallandskamper(mål)',''),('juniorår','juniorklubbar','','')],
'cs':[('roky','kluby','zápasy_(góly)',''),('reprezentace_roky','reprezentace_jméno','reprezentace_zápasy_(góly)',''),('mládežnické_roky','mládežnické_kluby','','')],
'da':[('years','clubs','caps caps(goals)','goals'),('nationalyears','nationalteam','nationalcaps nationalcaps(goals)','nationalgoals'),('youthyears','youthclubs','','')],
'no':[('år','klubb klubber','kamper kamper(mål)','mål'),('landslagår','landslag','landslagkamper landskamper(mål)','landslagmål'),('ungdomsår','ungdomsklubb','','')],
'hu':[('évek','klub','meccsek','gólok'),('válogatott_évek','válogatott_csapat','válogatott_meccsek','válogatott_gólok'),('junior_évek','junior_klub','','')],
'ar':[('سنوات الأعوام','أندية الأندية','مباريات','أهداف'),('سنوات_وطنية','منتخب_وطني المنتخب','مباريات_وطنية','أهداف_وطنية'),('سنوات_الشباب أعوام_الشباب','أندية_الشباب','','')]}
def genel(k,x,dil):
    al=lambda *l:next((k[a] for a in l if k.get(a)),'')
    if dil=='tr': return numarali(k,['kulüpyıl','kulüpyılı','kulup_yil'],['kulüp'],['maç','kulüpmaç'],['gol','kulüpgol']),numarali(k,['milliyıl'],['millitakım'],['millimaç'],['milligol']),numarali(k,['altyapıyıl'],['altyapıkulübü','altyapıkulüp'],[''],[''])
    if dil=='de': return tablolu(al('vereine_tabelle','vereine'),'team-station'),tablolu(al('nationalmannschaft_tabelle','nationalmannschaft'),'team-station'),tablolu(al('jugendvereine_tabelle'),'team-station')
    if dil=='it':
        def c(s):
            r=[]
            for m in re.finditer(r'\{\{\s*Carriera sportivo',s):
                p=[q for q in parca(s[m.start():kapan(s,m.start())])[1:] if not re.match(r'^\s*\w+\s*=',q)]
                for i in range(0,len(p)-1,3):
                    a=satir(p[i],p[i+1],p[i+2] if i+2<len(p) else '')
                    if a: r.append(a)
            return r
        return c(al('squadre')),c(al('squadrenazionali')),c(al('squadregiovanili'))
    if dil in SUT:
        r=[]
        for y,t,m,g in SUT[dil]:
            A=lambda l:next((k[a] for a in l.split() if k.get(a)),'')
            q=[]
            for ta in t.split():
                if k.get(ta): q=sirala(q,uclu(k[ta]),rjadok(k[ta]),unlem(k[ta]) if dil=='pl' else [],satirli(A(y),k[ta],A(m),A(g)) if dil!='pl' and '{|' not in k[ta] and not re.search(r'colonnes|\{\{\s*(?:parcours|carrière)|карьера|кар.єра|рядок',k[ta]) else [])
            n=numarali(k,[a+e for a in y.split() for e in('','_')],[a+e for a in t.split() for e in('','_')],[a+e for a in m.split() for e in('','_')] or [''],[a+e for a in g.split() for e in('','_')] or [''])
            r.append(sirala(q,n))
        ku,mi,ge=r
        if dil=='hu':
            for i in range(1,41):
                if k.get(f'kölcsönben_{i}'):
                    for z in ku:
                        if z[3]==duz(k.get(f'klub_{i}','')): z[4]=1
        if ku: return ku,mi,ge
        a=genel(k,x,'*'); return a[0],sirala(mi,a[1]) if mi else [],ge
    # oteki diller: numarali alan (Ing. sablonunun aynisi ya da cevirisi), satir satir <br>, sablonlu satir, tablo
    Y,KU,MA,GO={'pl':(['seniorska'],[],[],[])}.get(dil,(['years','clubyears','år','år_','ano','anos','seniorår','sezóna','roky','années','évek','السنوات','سنوات'],['clubs','club','klubb','klub','clube','klubby','kluby','النادي','نادي','equipo'],['caps','apps','مباريات','المباريات','zápasy','kamper','kampe','matcher','jogos'],['goals','أهداف','الأهداف','góly','mål','gols']))
    ku=numarali(k,Y,KU,MA,GO)
    mi=numarali(k,['nationalyears','national_years','landslagsår','lår','reprezentaceroky','سنوات_وطنية','منتخبسنوات'],['nationalteam','national_team','landslag','lnd','reprezentace','المنتخب','منتخب'],['nationalcaps','national_caps','landslagskamper','مباريات_وطنية'],['nationalgoals','national_goals','landslagsmål','أهداف_وطنية'])
    ge=numarali(k,['youthyears','juniorår','سنوات_ناشئة','سنوات_شباب'],['youthclubs','juniorklubb','نادي_ناشئين','نادي_شباب'],[''],[''])
    mil_a=re.compile(r'nation|sel[eé][cç]|equipe_nat|équipe|interland|repre|сборн|збірн|landshold|landslag|landsholds|válogat|منتخب|cavalry|landskamp',re.I); gen_a=re.compile(r'youth|jeune|formation|jeugd|junior|juvenil|base|молод|юн|молоді|ifjúsági|ungdom|młodz',re.I); tek_a=re.compile(r'train|coach|entra|entré|тренер|manager|treń|edző|tréner|carrière_entr|technic|técnic|مدرب',re.I)
    for a,v in k.items():
        if dil=='*': break
        if tek_a.search(a) or len(v)<12: continue
        r=sirala(tablolu(v,r'spielerstation|футбольная карьера|спортивная карьера|пфк|pff|parcours(?: \w+)*|trois colonnes|équipe|team-station|футбольна кар.єра|sportowiec\w*|кар.єра|карьера') if '{{' in v else [],wtablo(v) if '{|' in v else [])
        if not r and '{{' in v:                             # {{спортивная карьера |2001—2004|[[..]]|10 (2) |2004—...}} : ucluler tek sablonda
            for m in re.finditer(r'\{\{\s*(спортивная карьера|спортивна кар.єра|футбольная карьера|футбольна кар.єра|trois colonnes|parcours\w*|carrière\w*)',v,re.I):
                p=[q for q in parca(v[m.start():kapan(v,m.start())])[1:] if not re.match(r'^\s*[\w-]+\s*=',q)]
                for i in range(0,len(p)-1,3):
                    z=satir(p[i],p[i+1],p[i+2] if i+2<len(p) else '')
                    if z: r.append(z)
        if not r: continue
        if mil_a.search(a): mi=sirala(mi,r)
        elif gen_a.search(a): ge=sirala(ge,r)
        else: ku=sirala(ku,r)
    if dil=='es' and not mi and al('selección'):
        z=satir('',al('selección').split('<br')[0],al('veces_internacional'),al('goles_internacional') or None); mi=[z] if z else []
    ik=[(a,v) for a,v in k.items() if re.search(r'<br|\n',v) and not tek_a.search(a)]
    if ik:                                                  # yil / takim / mac sutunlari ayri alanlarda
        ys=[(a,v) for a,v in ik if len(YY.findall(v))>=2 and not BAG.search(re.sub(r'\[\[[^\]]*\d{4}[^\]]*\]\]','',v))]
        for a,v in ys:
            tk=[(b,w) for b,w in ik if b!=a and len(BAG.findall(w))>=2 and bool(mil_a.search(a))==bool(mil_a.search(b)) and bool(gen_a.search(a))==bool(gen_a.search(b))]
            mc=[w for b,w in ik if b!=a and re.search(r'\d+\s*\(',duz(w)) and bool(mil_a.search(a))==bool(mil_a.search(b))]
            for b,w in tk:
                r=satirli(v,w,mc[0] if mc else '')
                if mil_a.search(a): mi=sirala(mi,r)
                elif gen_a.search(a): ge=sirala(ge,r)
                else: ku=sirala(ku,r)
    if not ku:                                              # kutuda yok: govdedeki "Clubes / Carriera / Trayectoria" bolumu
        for m in re.finditer(r'\n(==+)\s*([^=\n]*)\1[^\n]*\n(.*?)(?=\n==[^=]|\Z)',x,re.S):
            if not re.search(r'club|trayect|carrera|equip|clubes|statist|estad|carreira|clubs|карьер|кар.єр|clubstat|kluby|klubb|karri',m[2],re.I): continue
            r=wtablo(m[3])
            if not r:
                for l in re.findall(r'\n\*+([^\n]*)','\n'+m[3]):
                    if BAG.search(l) and YY.search(duz(l)):
                        y=re.search(r'(1[89]\d\d|20\d\d)(\s*[-–—/]\s*((?:1[89]|20)?\d\d|act\w*|pres\w*|hoy)?)?',duz(l)); z=satir(y[0],BAG.search(l)[0],'')
                        if z: r.append(z)
            if len(r)<=40: ku=sirala(ku,r)
    return ku,mi,ge
def sayfa(x,dil):
    x=TEM.sub('',x); m=re.search(r'\{\{\s*(?:'+KUTU[dil]+r')\s*(?=[\n|])',x,re.I)
    if not m: return None
    k=alanlar(x[m.start():kapan(x,m.start())]); o={}
    sp=duz(k.get('deporte') or k.get('dyscyplina') or k.get('disciplina') or '')
    if sp and not re.search(r'f[uú]tbol|piłka nożna|calcio|soccer|football',sp,re.I): return None                    # hentbolcu, salon futbolcusu...
    if dil=='it':
        b=re.search(r'\{\{\s*Bio\s*[\n|]',x)
        if b: k={**{a:v for a,v in alanlar(x[b.start():kapan(x,b.start())]).items() if a in('annonascita','sesso')},**k}
    al=lambda ne:next((k[a] for a in AL[ne].split() if k.get(a)),'')
    p=al('mev'); o['mev']=[(duz(a[2]) if a[2] else a[1]) for a in BAG.finditer(p)] or ([duz(p)[:80]] if duz(p) else [])
    b=al('boy'); h=re.search(r'(?<!\d)([12])[.,](\d\d)(?!\d)',b); c=re.search(r'(?<![\d.])(1[5-9]\d|2[01]\d)(?!\d)',b); o['boy']=int(h[1]+h[2]) if h else int(c[1]) if c else None
    m=YY.search(re.sub(r'\[\[|\]\]','',al('dog'))); o['dog']=int(m[1]) if m else None
    if not o['dog'] and dil=='es': m=re.search(r'\{\{NF\|(\d{4})',x); o['dog']=int(m[1]) if m else None
    if not o['dog']:
        m=re.search(r"'''[^\n]{0,90}?\([^\n)]{0,70}?(1[89]\d\d|200\d|201[01])(?!\d)",x); o['dog']=int(m[1]) if m else None
    o['ad']=duz(next((k[a] for a in('ad','kurzname','name','nome','nombre','nom','naam','imię_i_nazwisko','имя','ім’я',"ім'я",'اسم_اللاعب','اسم','spelernaam','spelarnamn','spillernavn','namn','jméno','navn','név') if k.get(a)),''))[:80]
    o['kul'],o['mil'],o['gen']=genel(k,x,dil); o['sez']=[]
    if len(o['kul'])>40: o['kul']=[]
    return o if o['mev'] or o['kul'] or o['mil'] else None
def dosya(a):
    f,dil=a; r=[]; n=0
    with gzip.open(f,'rt',encoding='utf-8') as g:
        for t,q,x in json.load(g):
            if not x: continue
            n+=1
            try: o=sayfa(x,dil)
            except Exception as e: r.append([t,q,{'hata':repr(e)}]); continue
            if o: r.append([t,q,o])
    return n,r
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(6) as P:
        for dil in sys.argv[1:] or KUTU:
            fs=sorted((KOK/'veri/viki'/dil).glob('*.json.gz'))
            if not fs: continue
            c=collections.Counter(); hs=[]
            with gzip.open(KOK/f'veri/viki/{dil}_ayik.jsonl.gz','wt',encoding='utf-8',compresslevel=5) as g:
                for n,r in P.imap(dosya,[(f,dil) for f in fs],2):
                    c['sayfa']+=n
                    for t,q,o in r:
                        if 'hata' in o: c['hata']+=1; hs.append((t,o['hata'])); continue
                        c['kutu']+=1
                        for a in('mev','boy','dog','kul','mil'): c[a]+=bool(o[a])
                        c['donem']+=len(o['kul']); c['mac']+=sum(a[5] is not None for a in o['kul']); c['bagli']+=sum(a[2] is not None for a in o['kul']); g.write(json.dumps([t,q,o],ensure_ascii=False)+'\n')
            print(dil,dict(c),hs[:2],flush=True)
