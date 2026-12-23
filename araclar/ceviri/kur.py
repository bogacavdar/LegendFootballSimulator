# Çeviri tablosunu kurar. python -I -X utf8 araclar/ceviri/kur.py  -> oyun/dil_en.js
# en.tsv: Türkçe parça <TAB> İngilizcesi ({0} yer tutucu, {0o} sıra sayısı). adlar.txt: ülke, turnuva ve kulüp adları.
import json, os
K = os.path.dirname(os.path.abspath(__file__)); L = [x.rstrip('\n').split('\t') for x in open(K + '/en.tsv', encoding='utf8') if '\t' in x]; A = [x.rstrip('\n').split('|') for x in open(K + '/adlar.txt', encoding='utf8') if '|' in x]
open(K + '/../../oyun/dil_en.js', 'w', encoding='utf8', newline='').write('/* Üretilen dosya: araclar/ceviri/kur.py */\nDIL_EN=' + json.dumps(L, ensure_ascii=False, separators=(',', ':')) + ';\nDIL_AD=' + json.dumps(A, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(len(L), len(A))
