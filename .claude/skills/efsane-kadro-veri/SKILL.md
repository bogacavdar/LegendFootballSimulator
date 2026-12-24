---
name: efsane-kadro-veri
description: Legend Football Simulator'ın futbolcu verisini, lig kadrolarını ya da yıllık puanlarını yeniden hazırlarken veya yeni lig ve kulüp eklerken kullan.
---

# Veriyi yeniden hazırla

Depo kökünde çalışır. Windows'ta önce `PYTHONIOENCODING=utf-8` ayarla.

| Adım | Betik | Sonuç |
| --- | --- | --- |
| 1 | `araclar/viki_indir.py` ya da `araclar/dump_suz.py` | Ham Vikipedi sayfaları, kaldığı yerden sürer |
| 2 | `araclar/viki_ayikla.py`, `araclar/viki_ayikla2.py` | Ayıklanmış kariyer bilgileri |
| 3 | `araclar/hesapla.py` | `veri/` altındaki yıllık puanlar |
| 4 | `araclar/lig_sezon.py` | `veri/ligler.json`, sezonların takımları ve sıraları |
| 4b | `araclar/mac_kadro.py`, `araclar/ayni_kulup.py` (5. adım kendisi çağırır) | Eski Türkiye maçlarının kadrolarını (`veri/mac_kadro.json`) oyuncu kaydına çevirir, iki kaydı olan kulüpleri birleştirir. Yanlış eşleşen ad `araclar/elle_es.txt` dosyasına yazılır |
| 5 | `araclar/havuz_verisi.py` | `oyun/havuz/`, `oyun/sezon/`, `oyun/kart/`, `oyun/kimlik/` (yaklaşık 2 dakika). Eksik kadroları tamamlama oyuncusuyla 18 kişiye çıkarır; `veri/lig_adlari.json` sezonların gerçek takım listesidir |
| 6 | `araclar/avrupa_verisi.py` | `oyun/avrupa/` (kariyerdeki yabancı kupa rakipleri, yaklaşık 1 dakika) |
| 6b | `node araclar/avrupa_gercek.js`, sonra `node araclar/yildiz_verisi.js` | Avrupa'ya hak kazananlar ve hayal kadrosu dizini |
| 6c | `node araclar/taraf_verisi.js` | `veri/taraf.tsv` ve `araclar/elle_taraf.txt` dosyalarından `oyun/taraf.js` (sol ve sağ bek, kanat). Tarafı bilinmeyene tahmin yazılmaz |
| 6d | `python -I -X utf8 araclar/kulup_verisi.py <veri klasörü> <yanıt klasörü>` | `oyun/kulup/`: kulüp sayfasının hocaları, kupaları, stadı, şehri. Yanıt klasörü boşsa Vikipedi ve Vikiveri'ye 200 kadar küçük istek atar, doluysa yalnızca `kur` adımı yeter. Lige yeni kulüp gelince yeniden çalışır |
| 6 | `araclar/oyun_verisi.py` | `oyun/kadro/`, turnuva kadroları |

Süren sezonun metni `veri/lig_ham` önbelleğinde kalır; sıraları tazelemek için o sezonun kayıtları önbellekten silinir. `oyun_verisi.py` sonrasında `oyun/kadro/2002-dunya-kupasi.js` geri alınır (elle verilmiş puanlar).

5. adımdan sonrasının tamamı tek komuttur: `sh araclar/veri_yenile.sh` (yaklaşık 5 dakika, sonunda denetim yapar). Bozuk adlar `araclar/elle_ad.txt`, elle verilen puanlar `araclar/elle_puan.txt` içindedir.

Yalnızca değişen adımdan sonrasını çalıştır. 1. ve 2. adım büyük ham dosyalara dayanır, bunlar depoda yoktur.

## Kurallar

- Büyük indirmeden önce boyutu söyle ve onay al.
- Vikipedi'ye istekleri 50'lik gruplarla ve aralıklı gönder, 429 gelirse bekle. İsteklere kişisel bilgi koyma.
- Puan düzeltmesi `ayar/` klasörüne elle yazılır, formülü ezer.
- Hazır oyun puanı (EA/FIFA) kullanma. Kaynağı ve lisansı `README.md` içinde tut.

Sonunda: `node araclar/yil_dene.js TR-1999` ve `node araclar/havuz_dene.js`.

## Kulüp ve İngilizce ad ekleri

- Boş hoca ve stadı tamamlar, dolu satıra dokunmaz: `python -I -X utf8 araclar/kulup_verisi.py <veri> <önbellek> yama`. Aracı baştan çalıştırma, elle düzeltilen kulüpler bozulur.
- Yabancı adların İngilizce yazımı `oyun/dil_ad.js`, üreten `araclar/ad_en.py`. Yalnızca İngilizcede yüklenir, veri ve kayıt değişmez.
