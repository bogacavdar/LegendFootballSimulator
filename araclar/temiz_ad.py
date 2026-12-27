# Kulup adlarindaki Vikipedi kalintisi: dil oneki (:hr:NK Cres), dis baglanti ([http://... Ad]), kapanmamis kose ayrac, ok, %XX, kiralik eki. Yalnizca ciktida calisir: veri/ icindeki adlar kulup kimligi urettigi icin degismez.
# havuz_verisi.py kimlik dosyalarini yazarken kullanir. Tek basina: python -X utf8 araclar/temiz_ad.py -> eldeki oyun/kimlik/*.js dosyalarini temizler
import re, json, pathlib
from urllib.parse import unquote
def temiz(a):
    """Temiz ad; ad anlamsizsa '' (satir yazilmaz)"""
    m = re.match(r'^\[https?://\S+\s+(.+?)\]?$', a)
    if m: a = m[1]
    m = re.match(r'^Category:(.+?) players$', a)
    if m: a = m[1]
    a = re.sub(r'^:(?:[a-z-]{2,3}:)?\s*', '', a)
    if '[[' in a or a.endswith(']') and '[' not in a: a = re.sub(r'[\[\]]', '', re.sub(r'^(?:.*\||\[\[[^\]]*\](?=\w))', '', a))
    if re.search(r'%[0-9A-F]{2}', a): a = unquote(a)
    a = re.sub(r'^(?:[←/]|\d{4}\?)\s*', '', a); a = re.sub(r'(?:\s+-\s+[Ll]oan|\s+Loan|:\s*\d{4})$', '', a)
    return a.strip() if re.search(r'\w', a) else ''
if __name__ == '__main__':
    n = sil = dosya = 0
    for f in (pathlib.Path(__file__).resolve().parent.parent/'oyun/kimlik').glob('*.js'):
        s = f.read_bytes().decode('utf-8'); i = s.index(',') + 1; o = json.loads(s[i:-1])
        for p in o.values():
            L = []
            for x in p[1]:
                t = temiz(x[0])
                if t != x[0]: n += 1; sil += not t
                if t: L.append([t, *x[1:]])
            p[1] = L
        y = s[:i] + json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ')'
        if y != s: f.write_bytes(y.encode('utf-8')); dosya += 1
    print('degisen satir', n, 'silinen', sil, 'dosya', dosya)
