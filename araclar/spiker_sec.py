# Spiker cümlesini birkaç kez üretir, Whisper'a dinletir, en doğru okunanı seçer. Metin ve ton listesi spiker_uret.ps1 içindedir, anahtar yalnızca ELEVENLABS_API_KEY ortam değişkeninden okunur.
# Kullanım: python araclar/spiker_sec.py <whisper klasörü> <ham klasör> [ad,ad2 | yeni] [deneme sayısı] [karakter sınırı]
# "yeni": oyunda dosyası olmayan bütün cümleler. Sonuç <ham>/sonuc.json; .93 altı kalan cümle oyuna konmaz, dinlenip karar verilir.
import sys, os, re, json, subprocess, time, urllib.request, winreg
W, HAM, SEC, N, SINIR = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'yeni', int(sys.argv[4]) if len(sys.argv) > 4 else 2, int(sys.argv[5]) if len(sys.argv) > 5 else 9000
sys.argv = ['spiker_dinle', W, '-']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import spiker_dinle as D
os.makedirs(HAM, exist_ok=True); TON = dict(re.findall(r'(\w+) = "(\[[^"]+\])"', open(D.K + '/araclar/spiker_uret.ps1', encoding='utf-8-sig').read())); SES = 'onwK4e9ZLuTAKqWW03F9'
AN = winreg.QueryValueEx(winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment'), 'ELEVENLABS_API_KEY')[0]; gitti = 0; R = {}; SJ = HAM + '/sonuc.json'
if os.path.exists(SJ): R = json.load(open(SJ, encoding='utf8'))
KES = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02'
for ad, ton, c in D.I:
    y = f'{D.K}/oyun/ses/spiker/{ad}.mp3'
    if (os.path.exists(y) if SEC == 'yeni' else ad not in SEC.split(',')): continue
    eniyi = None
    for n in range(1, N + 1):
        h, k = f'{HAM}/{ad}__{n}.mp3', f'{HAM}/{ad}__{n}_oyun.mp3'
        if not os.path.exists(h):
            m = TON[ton] + ' ' + c
            if gitti + len(m) > SINIR: print('Karakter sınırı doldu', gitti); break
            try:
                q = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{SES}?output_format=mp3_44100_128', json.dumps(dict(text=m, model_id='eleven_v4_turbo', language_code='tr', voice_settings=dict(stability=.5, similarity_boost=.75))).encode(), {'xi-api-key': AN, 'Content-Type': 'application/json'})
                b = urllib.request.urlopen(q, timeout=60).read(); open(h, 'wb').write(b); gitti += len(m)
            except Exception as e: print(ad, 'HATA', e, getattr(e, 'read', lambda: b'')()[:200]); time.sleep(3); continue
        if not os.path.exists(k): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', h, '-af', f'{KES},areverse,{KES},areverse,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-15:TP=-1.5:LRA=7', '-ar', '44100', '-ac', '1', '-b:a', '64k', '-map_metadata', '-1', k], check=True)
        p, sn, z = D.puan(k, c); print(f'{p:.2f} {ad}__{n} {sn:.1f}sn | {c} | {z}', flush=True)
        if not eniyi or (round(p, 2), -sn) > (round(eniyi[0], 2), -eniyi[1]): eniyi = (p, sn, z, k)
        if p >= .97: break   # tertemiz okundu, yenisine gerek yok
    if eniyi:
        R[ad] = dict(puan=round(eniyi[0], 2), sn=round(eniyi[1], 1), metin=c, duyulan=eniyi[2], dosya=eniyi[3], kondu=eniyi[0] >= .93); json.dump(R, open(SJ, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        if eniyi[0] >= .93: open(y, 'wb').write(open(eniyi[3], 'rb').read())
print('gönderilen karakter', gitti, '| şüpheli:', [a for a in R if not R[a]['kondu']])
