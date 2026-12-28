"""veri/turnuvalar.json + oyuncu kartlari -> oyun/kadro/*.js (dosyaya cift tiklayinca da acilsin diye .js)"""
import json,gzip,pathlib,re,unicodedata,collections,zlib,random
K=pathlib.Path(__file__).resolve().parent.parent; V=K/'veri'; C=K/'oyun/kadro'; C.mkdir(parents=True,exist_ok=True)
O={}
for f in (V/'oyuncular').glob('*.gz'): O.update(json.loads(gzip.decompress(f.read_bytes())))
T=json.loads((V/'turnuvalar.json').read_text('utf-8'))
import sys; sys.path.insert(0,str(K/'araclar')); from performans import yukselt,ad_duzelt,sezon_temiz
LIGI={(q,int(y)):l for l,ys in json.loads((V/'ligler.json').read_text('utf-8')).items() if l not in ('E2','E3','I2','S2','F2','T2') for y,tk in ys.items() for q,_ in tk}
for i in {x['id'] for u in T.values() for l in u.values() for x in l}:
    if i in O: ad_duzelt(i,O[i]); sezon_temiz(O[i]); yukselt(O[i],LIGI)   # kulup kadrolariyla ayni puan
TIP={'KL':[0,-1,-14,2,-2,0],'STP':[-9,-36,-14,-17,3,3],'BEK':[3,-24,-4,-3,0,-3],'OS':[-4,-7,3,1,-9,-3],'SF':[0,3,-13,-2,-46,0]}
PM={'GK':'KL','DF':'STP','MF':'OS','FW':'SF'}
slug=lambda s:re.sub(r'[^a-z0-9]+','-',''.join(c for c in unicodedata.normalize('NFKD',s.lower().replace('ı','i')) if not unicodedata.combining(c))).strip('-')
# Kaynakta yanlis ya da eksik mevkiler
DUZ={'Bülent Korkmaz':['STP'],'Ümit Davala':['KNT','BEK'],'Fatih Akyel':['BEK','STP'],'Hasan Şaş':['KNT','OOS'],'Ergün Penbe':['BEK','OS','KNT']}
dizin=[]; atlanan=0
for f in C.glob('*.js'): f.unlink()
for t,u in sorted(T.items(),reverse=True):
    y=int(t[:4])
    if y<1975: continue
    D={}
    for ul,l in u.items():
        kart=[]
        for x in l:
            c=O.get(x['id']); x['ad']=x['ad'].strip()
            if not x['ad']: continue
            if c and not 14<=y-c['dog']<=50: c=None   # adasi ya da dogum yili kaynakta yanlis
            if c and c.get('kadin'): c=None
            if c: yy=min(c['yil'],key=lambda a:abs(int(a)-y)); kart.append((x,c,c['yil'][yy]))
            else: kart.append((x,None,None))
        var=sorted((k[2][0] for k in kart if k[1]),reverse=True)
        if len(kart)<13 or len(var)<.6*len(kart): atlanan+=1; continue
        ort=var[len(var)*2//3]; L=[]
        for i,(x,c,v) in enumerate(kart):
            ps=x['mevki']; b=PM.get(ps,'OS')
            if c:
                mv=list(c['mevki'])
                if ul=='Türkiye' and x['ad'] in DUZ: mv=DUZ[x['ad']]
                if ps=='GK': mv=['KL']
                elif ps=='FW' and not set(mv)&{'SF','KNT','OOS'}: mv.append('KNT')
                elif ps=='MF' and not set(mv)&{'OS','DOS','OOS','KNT'}: mv.append('OS')
                elif ps=='DF' and not set(mv)&{'STP','BEK'}: mv.append('STP')
                L.append([x['ad'],x['no'] or i+1,mv,y-c['dog'],v[0],v[1:],x['kulup'] or ''])
            else:
                r=random.Random(zlib.crc32((t+ul+x['ad']).encode())); o=max(45,ort-2+r.randint(-2,2))
                L.append([x['ad'],x['no'] or i+1,[b],26,o,[max(12,min(99,o+d+r.randint(-3,3))) for d in TIP[b]],x['kulup'] or '',1])
        if not any('KL' in p[2] for p in L): atlanan+=1; continue
        D[ul]=L
    if D:
        s=slug(t); (C/f'{s}.js').write_text('KADRO('+json.dumps(s)+','+json.dumps(D,ensure_ascii=False,separators=(',',':'))+')','utf-8')
        dizin.append([s,t,{u:round(sum(sorted((p[4] for p in l),reverse=True)[:11])/11) for u,l in D.items()}])
sira=['Dünya','Avrupa','Copa','Afrika','Asya','CONCACAF','Konfed']
dizin.sort(key=lambda d:(next(i for i,s in enumerate(sira) if s in d[1]),-int(d[1][:4])))
(C/'dizin.js').write_text('DIZIN='+json.dumps(dizin,ensure_ascii=False,separators=(',',':')),'utf-8')
print('turnuva',len(dizin),'takim',sum(len(d[2]) for d in dizin),'atlanan takim',atlanan)
print([d[1] for d in dizin if 'Avrupa' in d[1]]); print([ (d[1],sorted(d[2].items(),key=lambda a:-a[1])[:6]) for d in dizin if d[1] in('2002 Dünya Kupası','1986 Dünya Kupası')])
c=collections.Counter(u for d in dizin for u in d[2]); print(len(c),c.most_common(60))
