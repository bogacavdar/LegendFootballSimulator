"""Vikipedi'nin resmi arsivini (dumps.wikimedia.org) diske yazmadan akitir, yalnizca futbolcu sayfalarini saklar.
dump_suz.py <dil> [en cok MB]  -> veri/dump/<dil>/<bas bayt>.json.gz ; kesilirse kaldigi bayttan surer"""
import sys,bz2,re,json,gzip,html,pathlib,time,urllib.request,urllib.parse,collections
from multiprocessing import Pool
KOK=pathlib.Path(__file__).resolve().parent.parent; T=KOK/'veri/toplu'
UA='FootballDataCheck/0.1 (generic client)'; PARCA=64<<20
KUTU=re.compile(r'\{\{\s*infobox[ _]+(football|soccer)[ _]*(biography|player)',re.I)
IST=set()
def basla(dil):
    global IST,EN; EN=dil=='en'
    f=T/('makale.tsv' if EN else f'makale_{dil}.tsv')
    with open(f,encoding='utf-8') as g: next(g); IST={urllib.parse.unquote(l.split('/wiki/',1)[1].rstrip('>\n')).replace('_',' ') for l in g}
def coz(b):
    try: x=bz2.decompress(b).decode('utf-8','replace')
    except (OSError,ValueError): return None
    r=[]; n=0
    for p in re.findall(r'<page>(.*?)</page>',x,re.S):
        if '<ns>0</ns>' not in p: continue
        n+=1; t=html.unescape(re.search('<title>(.*?)</title>',p)[1]); y=re.search(r'<redirect title="(.*?)"',p)
        if y: continue
        m=re.search(r'<text[^>]*>(.*)</text>',p,re.S)
        if m and (t in IST or EN and KUTU.search(m[1])): r.append([t,None,html.unescape(m[1])])
    return n,r
if __name__=='__main__':
    dil=sys.argv[1]; sinir=int(sys.argv[2])<<20 if len(sys.argv)>2 else None
    U=f'https://dumps.wikimedia.org/{dil}wiki/latest/{dil}wiki-latest-pages-articles-multistream.xml.bz2'
    D=KOK/'veri/dump'/dil; D.mkdir(parents=True,exist_ok=True); dur=D/'durum.json'
    with urllib.request.urlopen(urllib.request.Request(U,method='HEAD',headers={'User-Agent':UA}),timeout=60) as r: BOY=int(r.headers['Content-Length']); SUR=r.headers['Last-Modified']
    s=json.loads(dur.read_text()) if dur.exists() else dict(bas=0,surum=SUR,sayfa=0,futbolcu=0,bozuk=0)
    assert s['surum']==SUR,'arsiv degismis'
    t0=time.time(); b0=s['bas']; IM=b'BZh91AY&SY'
    with Pool(4,basla,(dil,)) as P:
        art=b''; bas=s['bas']; ist=bas                       # art = bas'tan sonraki islenmemis baytlar
        while bas<BOY and not(sinir and bas-b0>=sinir):
            son=min(ist+PARCA,BOY)-1
            for n in range(20):
                try:
                    with urllib.request.urlopen(urllib.request.Request(U,headers={'User-Agent':UA,'Range':f'bytes={ist}-{son}'}),timeout=60) as r: v=r.read()
                    if len(v)==son-ist+1: break
                except OSError as e: print('tekrar',repr(e)[:100],flush=True)
                time.sleep(5+5*n)
            else: raise SystemExit('sunucu yanit vermiyor')
            art+=v; ist=son+1
            k=[m.start() for m in re.finditer(re.escape(IM),art)]
            if ist<BOY:
                if len(k)<2: continue
                uc=k[-1]
            else: uc=len(art); 
            k=[i for i in k if i<uc]+[uc]; R=[]
            for o in P.imap(coz,[art[a:b] for a,b in zip(k,k[1:])],4):
                if o is None: s['bozuk']+=1; continue
                s['sayfa']+=o[0]; R+=o[1]
            (D/f'{bas:012}.json.gz').write_bytes(gzip.compress(json.dumps(R,ensure_ascii=False).encode('utf-8','replace'),5))
            art=art[uc:]; bas+=uc; s['bas']=bas; s['futbolcu']+=len(R); dur.write_text(json.dumps(s))
            h=(ist-b0)/(time.time()-t0); print(f"{dil} %{100*bas/BOY:.1f} futbolcu {s['futbolcu']} sayfa {s['sayfa']} bozuk {s['bozuk']} {h/1e6:.1f} MB/sn kalan {(BOY-bas)/h/60:.0f} dk",flush=True)
    print('BITTI' if bas>=BOY else 'SINIR',s)
