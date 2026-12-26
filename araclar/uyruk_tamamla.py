"""Uyrugu 40 harfte kesilmis oyuncularin uyrugunu kaynaktan (veri/oyuncular) tamamlar: python -I -X utf8 araclar/uyruk_tamamla.py
Kaynakta bulunmayan oyuncuda yarim kalan son ad silinir. Yalnizca oyun/kimlik icindeki uyruk alani degisir"""
import json,gzip,pathlib
K=pathlib.Path(__file__).resolve().parent.parent; TAM={}; AD=set()
for f in (K/'veri/oyuncular').glob('*.gz'):
    for p,c in json.loads(gzip.decompress(f.read_bytes())).items():
        u=c.get('uyruk') or []; AD.update(u)
        if len('/'.join(u))>40 and p[0]=='Q': TAM[p[1:]]='/'.join(u)
n=k=0
for f in (K/'oyun/kimlik').glob('*.js'):
    t=f.read_text('utf-8'); i=t.index(',')+1; o=json.loads(t[i:-1]); d=0
    for p,v in o.items():
        if len(v[0])!=40: continue
        y=TAM.get(p,'')
        if not y.startswith(v[0]):
            L=v[0].split('/'); y=v[0] if L[-1] in AD else '/'.join(L[:-1]); k+=y!=v[0]
        if y and y!=v[0]: v[0]=y; d=1; n+=1
    if d: f.write_text(t[:i]+json.dumps(o,ensure_ascii=False,separators=(',',':'))+')','utf-8',newline='')
print('tamamlanan',n,'sondaki yarim adi silinen',k)
