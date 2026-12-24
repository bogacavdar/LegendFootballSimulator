---
name: efsane-kadro-dene
description: Legend Football Simulator'da bir değişiklikten sonra oyunu denemek için kullan. Ekransız kariyer, lig, kupa ve denge denemeleri ile tarayıcı kontrolünü anlatır.
---

# Oyunu dene

Komutlar depo kökünde çalışır. Birbirinden bağımsız olanları aynı anda çalıştır.

| Ne değişti | Komut |
| --- | --- |
| Karşı karşıya, oyun kuran forvet | `node araclar/kk_dene.js` | Karşı karşıya sayısı 2,0-2,6, golü %35-40. Kullanımı dosyanın başında |
| Bütün ekranlar (her yüklemeden önce) | `node araclar/ekran_dene.js` | 1,5-2 dk, 1 GB. Bütün modları görünmez tarayıcıda iki dilde oynatır. "Ekranlar temiz." yazmalı. Yeni düğme ekleyince "Basılmayan düğmeler" satırına bak |
| Kariyer kuralları | `node araclar/kariyer_dene.js TR 2000 Galatasaray 5 aktif` ve küçük bir kulüple `TR 2010 Eskişehirspor 5 pasif` |
| Bütçe | `node araclar/kariyer_dene.js` (kulüpleri karşılaştırır) |
| Kupa, lig | `node araclar/sezon_dene.js 5` |
| Gerçek sezon kadroları | `node araclar/yil_dene.js TR-1999` |
| Kadro seçme | `node araclar/havuz_dene.js` |
| Taktiklerin etkisi | `node araclar/taktik_dene.js durum 500` |
| Büyük, küçük takım farkı | `node araclar/taktik_dene.js fark 2000 2013 "Eskişehirspor-Real Madrid"` ve `node araclar/guc_dene.js 45` (oranlar kademeli değişmeli, eşik olmamalı) |
| Hatlar, orta saha, uzun top, ön libero | `node araclar/hat_dene.js 150` |
| Mevkiler özelliklerine göre mi oynuyor | `node araclar/bitirici_dene.js 130` |
| Menajer hamlesi | `node araclar/hamle_dene.js 400 degis`, `mark` ve `kontra` (küçük takımın kapanıp kontra araması) |
| Olaylar gerçekteki sıklıkta mı | `node araclar/gercek_dene.js 1100` üç kez, ortalaması alınır; `DERBI=1` derbi, `gercek_dene.js 370 EN-2022` VAR yılları |
| Her mevki takıma katkı veriyor mu | `node araclar/mevki_dene.js 400` |
| Lig başına gol sayısı | `node araclar/gol_ayari.js 200 TR,EN,...` çıktısı `sezon.js` içindeki `GOLK` tablosuna işlenir. Motorda gol sayısı değişince yenilenir |
| Lig tabloları gerçeğe benziyor mu | `node araclar/lig_dene.js ES-2011 45` |
| Şampiyonlar Ligi'nde kim nereye kadar gidiyor | `node araclar/sl_dene.js 60` |
| Küçük kulüple uzun kariyer | `node araclar/tirman_dene.js TR 2003 Konyaspor 20 usta 280` ve `pasif` |
| Kariyerin beklentileri motoru tutuyor mu | `node araclar/oran_dene.js 60` (sonda "uygun" yazmalı; motorun dengesi değişince ilk bu çalışır) |
| Eski kayıt açılıyor mu | `KAYIT=<kayıt.json> node araclar/kariyer_dene.js TR 1977 Eskişehirspor 3 pasif` |
| Gol dağılımı ve gol krallığı | `node araclar/gol_dene.js TR-1999 EN-2017` (maç başına 2,5-2,9 gol, kral çoğunlukla 25-40) |
| Maç dengesi | `node araclar/denge.js Galatasaray 6` |
| Maç notları mevkiye göre dengeli mi | `node araclar/not_dene.js` (her mevkinin ortalaması 6,6-6,9, güçle bağıntı artı) |
| Bek ve kanat tarafı | `node araclar/taraf_dene.js` (ters tarafta kalan %10'un altında) |
| Kendi kalesine gol | `node araclar/kendi_dene.js 700 TR-2015,ES-2008` (gollerin yaklaşık %3'ü) |
| Dizilişler dengeli mi, döneme uyuyor mu | `node araclar/dizilis_dene.js esit` ve `donem` |
| Kariyerdeki lig gerçeğe benziyor mu | `node araclar/kariyer_lig_dene.js ES-2008,TR-1999 3` (şampiyonun averajı, gol kralı) |
| Gol ve asistin oyunculara dağılımı | `node araclar/pay_dene.js ES-2008 "Atlético Madrid" 1000 pas` |
| Motor ayarını denemek | `AYAR='{"FARK":{"guc":0.12}}' node araclar/guc_dene.js 40` (dosyaya dokunmaz) |
| Anlatımda ad tekrarı | `node araclar/anlatim_dene.js 200` |

`aktif` alım satım yapan, `pasif` hiç dokunmayan menajerdir. Kulüp o yıl ligde yoksa betik hata verir, bu oyun hatası değildir.

## Neye bakılır

- Kasa sürekli büyümemeli ya da eksiye düşmemeli.
- Güven, itibar ve taraftar hep 0 ya da 100'de kalmamalı.
- Büyük kulüp üstte, küçük kulüp altta olmalı ama sürpriz de çıkmalı.
- Kariyer kaydı yaklaşık 100 KB'ı geçmemeli.

## Tarayıcı

1. `oyun` klasörünü yerel sunucuyla aç, arka planda bir sekme kullan.
2. Önce `lfs-kar`, `lfs-lig`, `lfs-kupa`, `lfs-muze` ve `lfs-bas` kayıtlarını yedekle. **Bunlar oyuncunun gerçek kayıtlarıdır.** Sonunda geri koy ve aynı olduğunu doğrula.
3. Değişen dosyaları önbelleği atlayarak yükle.
4. Telefon genişliğinde (375 px) bak: yana taşma olmamalı, konsolda hata çıkmamalı.
5. Değişen özelliği baştan sona oyna. Kariyerde bir sezonu bitirip sonraki yaza geç.
6. Maç görüntüsü değiştiyse önce `TOHUM=11 IZ=1 node araclar/sahne_dene.js 14` (toplar için sonuna `toplar`; iyi değerler DEVAM_NOTU.md "Sahne kuralları"), sonra tarayıcıda kafa, gol tekrarı ve görünüm değiştirmeyi izle.
   Motorda karar değiştiyse `node araclar/karar_dene.js 300` (gol 2,5-2,9, son bölgede geri pas %20'nin altında) ve `node araclar/usta_dene.js 300` (Ronaldinho, Juninho, Bierhoff sıradan oyuncudan belirgin iyi olmalı).
   Futbolcu ya da hareket değiştiyse `araclar/futbolcu3b/yap.py` ile modeli yeniden üret; sonuna bir png yolu yazınca bütün hareketlerin resmini de çizer.
7. Eski modlardan birini de aç, bozulmadığını gör. Sekmeyi kapat.
