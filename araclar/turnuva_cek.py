"""Ingilizce Vikipedi'nin turnuva kadrosu sayfalarini indirir."""
import json,time,urllib.request,urllib.parse,urllib.error,pathlib
KOK=pathlib.Path(__file__).resolve().parent.parent; C=KOK/'veri/toplu/turnuva.json'
R=range(1930,2027)
T=[f'{y} FIFA World Cup squads' for y in R if y%4==2]+[f'UEFA Euro {y} squads' for y in range(1960,2025,4)]+[f'European Championship {y} squads' for y in (1960,1964,1968,1972,1976)]
T+=[f'{y} Copa América squads' for y in (1975,1979,1983,1987,1989,1991,1993,1995,1997,1999,2001,2004,2007,2011,2015,2019,2021,2024)]+['Copa América Centenario squads']
T+=[f'{y} {a} Cup of Nations squads' for y in range(1976,2027) for a in ('African','Africa')]+[f'{y} AFC Asian Cup squads' for y in (1976,1980,1984,1988,1992,1996,2000,2004,2007,2011,2015,2019,2023)]
T+=[f'{y} CONCACAF Gold Cup squads' for y in (1991,1993,1996,1998,2000,2002,2003,2005,2007,2009,2011,2013,2015,2017,2019,2021,2023,2025)]+[f'{y} FIFA Confederations Cup squads' for y in (1997,1999,2001,2003,2005,2009,2013,2017)]
S=json.loads(C.read_text('utf-8')) if C.exists() else {}
yok=[]
def al(t):
    q=urllib.parse.urlencode(dict(action='query',prop='revisions',rvprop='content',rvslots='main',titles='|'.join(t),redirects=1,format='json',formatversion=2))
    for d in range(12):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request('https://en.wikipedia.org/w/api.php?'+q,headers={'User-Agent':'FootballDataCheck/0.1 (generic client)'}),timeout=60).read())
        except urllib.error.HTTPError as e: b=max(10,int(e.headers.get('Retry-After') or 0)+2); print('bekle',b,flush=True); time.sleep(b)
    raise SystemExit('alinamadi')
kalan=[t for t in dict.fromkeys(T) if t not in S]
while kalan:
    g,kalan=kalan[:12],kalan[12:]; j=al(g)['query']; ad={x['to']:x['from'] for k in ('redirects','normalized') for x in j.get(k,[])}
    for p in j['pages']:
        t=ad.get(p['title'],p['title'])
        if 'revisions' in p: S[t]=p['revisions'][0]['slots']['main']['content']
        elif 'missing' in p: yok.append(t)
        else: kalan.append(t)   # yanit boyutu siniri: icerik sonraki istekte
    C.write_text(json.dumps(S,ensure_ascii=False),'utf-8'); time.sleep(1.5)
print('sayfa',len(S),'yok',len(yok))
i=S['2002 FIFA World Cup squads']; k=i.index('===Turkey') if '===Turkey' in i else i.index('Turkey'); print(i[k:k+1500])
