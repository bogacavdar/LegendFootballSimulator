#!/bin/sh
# Oyunun bütün verisini doğru sırayla yeniden üretir (5 dakika kadar, internet gerekmez): sh araclar/veri_yenile.sh
set -e; cd "$(dirname "$0")/.."
for a in form havuz_verisi avrupa_verisi; do   # form: o sezonki performans, atlanirsa puanlar eski sezon farkiyla kalir
  echo "$a"; python -B -X utf8 araclar/$a.py > /dev/null; done
node araclar/kadro_sira.js                         # atlanırsa kulüp listesi ile sözleşme ayrı kadro sırası yazar
node araclar/avrupa_gercek.js                      # atlanırsa Avrupa kupalarından takımlar eksilir
python -B -X utf8 araclar/oyun_verisi.py > /dev/null
git checkout -- oyun/kadro/2002-dunya-kupasi.js    # elle verilmiş puanlar
node araclar/yildiz_verisi.js > /dev/null          # atlanırsa hayal kadrosu eski puanda kalır
node araclar/eski_verisi.js > /dev/null            # hayal kadrosunun kulüp geçmişi
node araclar/yerli_verisi.js > /dev/null           # yabancı sınırı için yerli listesi
node araclar/denetim.js
