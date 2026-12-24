"""Ayni kulubun iki ayri kaydi (Vikidata'da iki madde ya da Vikipedi'de baska yazim): oyuncunun kaydindaki kulup kimligi lig listesindeki kulube cevrilir.
esle(c): oyuncu kaydini yerinde duzeltir. asil(q): lig listesindeki kimligin oyuncularin yazili oldugu karsiligi."""
import json,re,unicodedata,collections,pathlib
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'
# lig listesindeki kimlik -> oyuncularin yazili oldugu kimlik
LISTE={'Q56542463':'Q8643','Q108749828':'Q289029','Q20706646':'Q289029','Q108457563':'Q838134','Q33501180':'Q572526','Q1269117':'Q17497','Q584426':'Q212819','Q7554540':'Q571158','Q1118263':'Q837205','Q16848949':'Q6664'}
# oteki kayit > asil kayit [ilk yil-son yil: yalniz o donem]
CIFT='''Q20472580>Q492826|Q20473364>Q641373|Q28214543>Q192641|Q12808521>Q43710|Q6096484>Q203573|Q6086608>Q792916|Q43134>Q495299|Q118462724>Q176795|Q4086096>Q172567|Q19648>Q6601875
Q240438>Q65973164|Q85785974>Q1415807|Vf99a50a6>Q212819|Veb1d8be8>Q175687
Q3541043>Q501693|V09d46eaa>Q501693|Q852079>Q4998669 1975-1983|Q10407>Q290781 1975-1988|Q1933334>Q866884 2000-2027|Q3223478>Q328658|Q16848949>Q6664 1975-2027
Q1668203>Q1669847 1975-2003|Q509170>Q849139 1975-2009|Q994811>Q22866 1975-1988|Q2387559>Q697473 1986-1991|Q874665>Q699686|V39033309>Q699686|V17e178b6>Q699686
Q18334983>Q597992|Q108001798>Q329607|Q11903335>Q297906|Q6573779>Q1471336|Q638288>Q7482049|Vc2970961>Q1415807|Q10681855>Q2696366|Q132775409>Q750097|Q17165601>Q841152
Q16584067>Q2019858|Q279818>Q24074158|Q734785>Q11753564 1995-1995|Q3593958>Q345142|Q11821042>Q836991|Q1681867>Q836991|Q9385950>Q140487|Q24735886>Q1142711|Q1812607>Q193749
Q11985917>Q1441523|V67dce4c3>Q1809162|Q13433834>Q1881407|Q522772>Q4650834 1990-1999|Q107724768>Q593270|Q4112976>Q65973164|Q104841018>Q750434|Q16737374>Q619215|Q21200167>Q296046 2014-2017|Q296046>Q21200167 2004-2012
Q15851663>Q160532|Vb5f8222a>Q160532|Q15809115>Q694464|Q1592180>Q533609|V2c8e109a>Q401326|Ve7dea747>Q812713'''
LIGLER=('TR','NL','PT','BE','SC','GR','CH','AT','SE','NO','DK','PL','CZ','RO','RS','HR','RU','UA','D2')   # adi baska yazilmis kayitlar bu liglerde aranir
DEGIL={'AFC Malmö',':sv:AFC Malmö','RC Mechelen','Gorica','Dukla Prague','CF Benfica','P.S.V. Eindhoven','PSV/FC Eindhoven','KFC Lommel SK','Bohemians','FK Örebro'}   # adi benzer, kulubu baska
B2=re.compile(r"\b(B|C|II|III|A2|2|U-?\d\d|Castilla|Reserves?|Amateure?|Am|Under|Olympic|[Ww]om[ae]n.*|Dam\w*|Kvinn\w*|Youth|Junior\w*|Primavera|Academy|[Ff]utsal|beach|Ladies|Frauen)\b")
_E=re.compile(r'^(fc|cf|ac|as|sc|sk|if|fk|nk|hnk|us|ud|sv|bk|ik|ff|afc|ssc|kv|ks|gks|ts|mks|rks|sd|cd|ca|rc|rcd|vfl|vfb|tsv|fsv|spvgg|krc|k|kfc|rfc|sport club|football club|calcio|club|[a-z])$')
def oz(a):
    a=re.sub(r'\(.*?\)','',a).lower().replace('ı','i').replace('ø','o').replace('ł','l').replace('đ','d').replace('æ','ae'); a=''.join(c for c in unicodedata.normalize('NFD',a) if not unicodedata.combining(c))
    return ''.join(x for x in re.sub(r'[^a-z0-9 ]',' ',a).split() if not _E.match(x) and not re.fullmatch(r'\d{2,4}',x))
def kur():
    T=json.loads((V/'takimlar.json').read_text('utf-8')); LG=json.loads((V/'ligler.json').read_text('utf-8')); M=collections.defaultdict(list)
    for x in re.split(r'[|\n]',CIFT):
        a,b=x.split('>'); b,*y=b.split(); y=tuple(map(int,y[0].split('-'))) if y else (0,9999)
        if a in T: M[a].append((b,*y))
    IX=collections.defaultdict(set)
    for l in LIGLER:
        for y in LG.get(l,{}):
            if int(y)>=1975:
                for q,_ in LG[l][y]:
                    q=LISTE.get(q,q)
                    if q in T and not B2.search(T[q]['ad']): IX[oz(T[q]['ad'])].add(q)
    oto=[]
    for t,c in T.items():
        if t[0]=='V' and t not in M and c['tur']=='kulup' and not c.get('ulke') and not B2.search(c['ad']) and not re.search(r'[- ][DdMA]$|-[dDM] ',c['ad']) and c['ad'] not in DEGIL:
            Q=IX.get(oz(c['ad']),())
            if len(Q)==1: q=next(iter(Q)); M[t].append((q,0,9999)); oto.append((t,c['ad'],q,T[q]['ad']))
    return M,oto
M,OTO=kur()
def asil(q): return LISTE.get(q,q)
def _bul(q,y):
    for b,a,s in M.get(q,()):
        if a<=y<=s: return b
    return q
def esle(c):
    for k in list(c['kulup']):
        k[0]=LISTE.get(k[0],k[0]); q=k[0]
        if q not in M: continue
        k[0]=_bul(q,k[1] or k[2] or (0 if len(M[q])==1 and M[q][0][1]==0 else -1)); son=next((s for b,a,s in M[q] if b==k[0]),9999)
        if k[0]!=q and k[1] and k[2] and k[2]>son+1:   # donemi asan kayit ikiye bolunur
            o=(son+1-k[1])/(k[2]-k[1]); m,g=k[3],k[4]; ek=[q,son+1,k[2],None if m is None else round(m*(1-o)),None if g is None else round(g*(1-o))]
            k[2]=son+1; k[3]=None if m is None else m-ek[3]; k[4]=None if g is None else g-ek[4]; c['kulup'].append(ek)
    for s in c.get('sezon',()):
        if len(s)>2 and s[2]:
            s[2]=LISTE.get(s[2],s[2])
            if s[2] in M and isinstance(s[0],int): s[2]=_bul(s[2],s[0])
    return c
if __name__=='__main__': print(len(M),'kayit;',len(OTO),'ad eslesmesi'); print('; '.join(f'{a} > {b}' for _,a,_,b in OTO))
