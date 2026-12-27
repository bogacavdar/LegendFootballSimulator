# Spiker cümlelerini Whisper ile yazıya döker ve spiker_uret.ps1 içindeki metinle karşılaştırır. Yalnızca bilgisayarda çalışır, dışarıya bir şey göndermez.
# Kullanım: python araclar/spiker_dinle.py <faster-whisper model klasörü ya da adı> [ad,ad2]   (faster-whisper kurulu bir Python ile)
import sys, re, os, difflib, subprocess, numpy as np
sys.stdout.reconfigure(encoding='utf-8')
from faster_whisper import WhisperModel
K = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I = re.findall(r'@\("(\w+)", "([a-z]+)", "([^"]+)"\)', open(K + '/araclar/spiker_uret.ps1', encoding='utf-8-sig').read())
sec = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
if os.path.exists(sys.argv[1] + '/encoder_model_q4.onnx'):   # onnx biçimindeki büyük model (large-v3-turbo): açgözlü çözüm, daha yavaş ama daha keskin kulak
    import onnxruntime as rt
    from tokenizers import Tokenizer
    from faster_whisper.feature_extractor import FeatureExtractor
    o = rt.SessionOptions(); o.intra_op_num_threads = 6; o.enable_cpu_mem_arena = False
    en, de = (rt.InferenceSession(f'{sys.argv[1]}/{x}_model_q4.onnx', o, providers=['CPUExecutionProvider']) for x in ('encoder', 'decoder'))
    tk = Tokenizer.from_file(sys.argv[1] + '/tokenizer.json'); fe = FeatureExtractor(feature_size=128); bas = [tk.token_to_id(x) for x in ('<|startoftranscript|>', '<|tr|>', '<|transcribe|>', '<|notimestamps|>')]; son = tk.token_to_id('<|endoftext|>')
    def yaz(a):
        h = en.run(None, {en.get_inputs()[0].name: fe(np.pad(a, (0, max(0, 480000 - len(a)))))[None, :, :3000].astype(np.float32)})[0]; t = list(bas)
        for _ in range(60):
            n = int(de.run(['logits'], {'input_ids': np.array([t], np.int64), 'encoder_hidden_states': h})[0][0, -1, :son + 1].argmax())
            if n == son: break
            t.append(n)
        return tk.decode(t[4:]).strip()
else:
    m = WhisperModel(sys.argv[1], device='cpu', compute_type='int8', cpu_threads=6)
    def yaz(a): return ' '.join(g.text.strip() for g in m.transcribe(a, language='tr', beam_size=5, condition_on_previous_text=False)[0])
def sade(s):   # yazım farkı hata sayılmaz: 45 / kırk beş, offside / ofsayt, uzatılan ünlü
    s = re.sub(r'[^\w ]', ' ', s.replace('İ', 'i').replace('I', 'ı').lower().replace('â', 'a').replace("'", ''))
    for a, b in (('45', 'kırk beş'), ('90', 'doksan'), ('10', 'on'), ('offsite', 'ofsayt'), ('offside', 'ofsayt'), ('ofsayd', 'ofsayt'), ('goal', 'gol'), ('outa', 'auta'), ('köl', 'gol')): s = s.replace(a, b)
    return re.sub(r'\s+', '', re.sub(r'(.)\1+', r'\1', s))
def puan(f, c):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'adelay=400,apad=pad_dur=0.6', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout, '<i2').astype(np.float32) / 32768
    y = yaz(a); return difflib.SequenceMatcher(None, sade(c), sade(y)).ratio(), len(a) / 16000 - 1, y
kotu = 0
for ad, ton, c in I:
    f = f'{K}/oyun/ses/spiker/{ad}.mp3'
    if sec and ad not in sec or not os.path.exists(f): continue
    p, sn, y = puan(f, c)
    if p < .9: kotu += 1
    print(f"{'  ' if p >= .9 else '??'} {p:.2f} {ad} {sn:.1f}sn | {c} | {y}", flush=True)
print('şüpheli', kotu)
