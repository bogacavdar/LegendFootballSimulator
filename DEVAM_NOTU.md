# Devam notu

Son güncelleme: 27.12.2026. Yeni oturum önce bu dosyayı okur, iş bitince günceller.

## Şimdi neredeyiz

- Kariyerin 1. adımı bitti ve yüklendi: transfer, sözleşme, sponsor, ödüller, antrenman, gözlemci, taraftar, yönetim hedefi, kovulma ve yeni iş.
- Taktik dengesi ayarlandı: geride hücum, önde savunma işe yarıyor. Ölçüm `araclar/taktik_dene.js`.
- Kadro seçmeden bütçe kaldırıldı, istenen yılın gerçek kadrosuyla oynama eklendi. Eski bütçeli kayıtlar çalışmaya devam eder (`t.btc`).
- Şampiyonlar Ligi, UEFA Kupası ve yerel kupa kariyere eklendi (`oyun/kupalar.js`, `oyun/avrupa/`). Eski kariyer kayıtlarında kupalar bir sonraki sezon başlar.
- Ekransız uzun kariyerler ve telefon genişliğinde tarayıcı denemesi hatasız geçti.
- Maç sahnesi yenilendi (`oyun/saha.js`): donmalar gitti, isteğe bağlı canlı görünüm eklendi.
- Çalışırken iş teklifi, milli takım görevi ve basın toplantıları eklendi (`oyun/milli.js`, `oyun/basin.js`, `oyun/gorev_ekran.js`).
- Mutsuz oyuncular (`oyun/dert.js`) ve sürüm numarası (`oyun/surum.js`, şu an 0.16.0) eklendi.
- 0.12.0: maç sahnesinin yönetmeni `oyun/yonetmen.js` oldu, gol tekrarı ve hakem geldi. Ölçüm: `araclar/sahne_dene.js`. Gerçek eleme grupları `oyun/eleme.js`, üreten `araclar/eleme_verisi.js`.
- 0.11.0: Astra 0.10.0'a 7,4 verdi (KARARLAR.md). Yardımcı antrenör, yeni merkez ve sade maç ekranı bu yüzden geldi.
- 0.10.0: gol, para ve itibar dengesi düzeltildi. Tesisler, altyapı, başarımlar ve rekorlar eklendi. Milli sakatlık kulübe yansıyor. Gol ölçümü: `araclar/gol_dene.js`.
- Gerçek telefonda deneme yapılmadı.

## Dünya verisi

- 21 yeni lig oynanıyor (lig modu ve kariyer). `araclar/lig_sezon.py` 27 ligi okur, `araclar/havuz_verisi.py` kadroları kurar.
- Yeni liglerde takımların en az %70'inin kadrosu olan ve 2026'ya kadar kesintisiz giden yıllar alınır. Yunanistan ve Norveç 1977, İsviçre 1979, Romanya 1980, Danimarka 1986, Suudi Arabistan 2002'den başlar.
- Polonya 2001 ve 2. Bundesliga 1991 sezonlarında bir sonraki yılın takım listesi kullanılır (o yıl iki grup vardı).
- Kalan açık: sınırın altındaki küçük kulüplerin eksik oyuncuları, öbür ülkelerin ve İngiltere, İspanya, İtalya, Fransa, Türkiye'nin alt ligleri.

## Sonraki adım

0.49.0: Dış raporun (0.47.0, 7,9/10) doğrulanan maddeleri yapıldı: 1-8 ve küçük maddeler. 9 (rol, kaptan, penaltıcı) ve 10 (uzaktan canlı maç) bekliyor. Nouma gibi maç kaydı olmayan oyuncuların puanı değişmedi.

0.50.0: 0.49.0 için gelen dış raporun (77/100) doğrulanan maddeleri yapıldı. Üç boyut eleştirisi yedek çizime bakılarak yazılmıştı (raporu yazanın tarayıcısında WebGL yoktu), sakatlık maddesi ölçümle doğrulanmadı. Gerçek telefonda deneme Boğaç'ta.

0.51.0: Yıl yıl gerçek forma renkleri ve açılışta takım sorusu yerine dört maç. Forma verisini yenilemek için: `forma_cek.py liste`, `sezon`, `kulup`, `milli`, sonra `forma_verisi.py yaz`. Vikipedi dakikada birkaç istekten fazlasında bekletir.

0.51.1: Astra 0.51.0'a 8,5 verdi, doğru çıkan dokuz bulgusu düzeltildi. Kalan büyük iş önerisi: maç görüntüsünde oyuncunun topa teması (Boğaç'ın onayı gerekir).

0.52.0: Topa dokunma. `saha.js` ayağın topa değeceği anı `p.dk` (pas alma, top sürme) ve `p.poz.hd` (vuruş, müdahale, taç) ile verir; `sahne3b.js` `dokun` ve `tem` yakın ayağı oraya götürür. Yeni alan eklenirse tekrar kaydına (`bant`, `fot`) ve ikinci yarı aynasına (`cevir`) da eklenmeli. Ölçüm: `node araclar/temas_dene.mjs oyun 4`; ortanca 3 santim, 15 santimden uzak kalan %8 civarında olmalı.

0.52.1: Astra'nın 0.52.0 raporundan doğrulanan on iki madde. Sponsor hesabı `kariyer.js` `sezonBek` içinde (`BEKG`, `EVG` eğrileriyle), eski kayıttaki kupa primli anlaşma ödenmeye devam eder. Sekme `saha.js` `sh.gelis` ve `sh.sekme`, kullanan `yonetmen.js` blok, celdi ve direk dalları. Yapılmayan ve Boğaç'ın kararını bekleyenler: omuz omuza mücadele ile top saklama, Hayal kadrosunda yüksek gol sayısı.

0.53.0: Omuz mücadelesi ve top saklama (`motor.js` `duz` alanı, `yonetmen.js` `omuzla`, `sakla`, `cekil`, `saha.js` `S.mcdBit`, modelde 8 yeni klip, `araclar/futbolcu3b/yap.py` `ikili`). Astra'nın 0.52.1 raporundan doğrulanan 19 madde. Bozuk adlar `araclar/elle_ad.txt` ile düzelir, `araclar/denetim.js` yenisini yakalar. Bekleyen: rol, kaptan ve penaltıcı seçimi, uzaktan canlı maç, hayal kadrosunda maç başına yaklaşık 4 gol.

0.54.0: Astra'nın 0.53.0 raporundan 16 madde (`yardimci.js` neden, etki, izle; `yonetmen.js` ve `saha.js` şut hazırlığı, `S.niyet`, `S.kapat`, dik kamera; `anlar.js` gazeteTur ve manşet; `hoca.js`, `dert.js` sozler). Bekleyen: spikerin her olayı anlatması (`araclar/spiker_uret.ps1` listesi, `spiker_dinle.py` ve `spiker_sec.py` Whisper denetimi).

0.55.0: Astra ve üç Opus'un 0.54.0 raporları. Açılış `oyun/acilis.js`, `menu.js`, `kirilma.js` ve `oyun/gorsel/` (kareler kendi motorumuzdan). Spiker `anlar.js` `SES.SPK` ve `SPIKER`: sayı ile `oyun/ses/spiker` içindeki dosya birebir uymalı. Yeni ses: `spiker_uret.ps1` listesine satır, sonra `spiker_sec.py` (üretir, Whisper'a dinletir, geçerse koyar). Canlı model giysisi `uc/sahne3b.js` `bolla`. Link önizlemesi `oyun/paylas.jpg` değişirse `?v=` artar. `oyun/gorsel/` dosyası değişince de adresindeki `?v=` artar (`index.html`, `acilis.js`, `kirilma.js`, `oyun.js`), yoksa saklanan eskisi görünür.

0.56.0: Astra ve üç Opus'un 0.55.0 raporları, yeni koyu yeşil görünüm (`oyun.css`, `menu.js`, `kariyer_ekran.js`) ve gerçek forma desenleri (`araclar/forma_cek.py`, `forma_verisi.py`, `forma.js`, `saha.js` `desenCiz`, `uc/sahne3b.js`). Kayıt biçimi ile `oyun.js` `giydir` aynı uzunluğu okumalı. İlerlemede yarım kalan haftalar `kupa.js` `surP`. Yerli oyuncu listesi `oyun/yerli.js` (`araclar/yerli_verisi.js`).

0.57.0: Astra ve üç Opus'un 0.56.0 raporları. Maç sonu ekranı `oyun.js` (`srY` ligdeki sıra), dönem statları `uc/sahne3b.js`, kamera `saha.js`, kilit maç durağı `kupa.js` `dDur`, yedek sorusu `kariyer_ekran.js` `gucluYedek`, anların yedekleri `kirilma.js` `yd`. Veri zincirinde `performans.py` `sezon_temiz`, `kulup_temiz`, `ad_kisa.py`; aralıkları `denetim.js` 10. denetim bekler. `VERI` 14. Zincir bütünüyle yeniden koşulmadı, bir sonraki üretimde farka bak.

0.58.0: Astra ve üç Opus'un 0.57.0 raporları. Maçın anlamı `kupa.js` `macAnlam`, kesinlik hesabı `sezon.js` `kesin`, `anlam`, `onceOyna`. Hamlelerin karşılığı `yardimci.js` `hamleler`. Kısa kulüp adları `araclar/kulup_kisa.txt`, üretimi `araclar/kulup_kisa.js`. Anların gerçek numaraları `kirilma.js` `KIRNO`, yıldızlarınki `hayal.js` `HYN`; kariyerdeki numaralar üretilmiştir. `oran_dene.js` tek başına koşulmalı: başka işlerle birlikte koşunca maç sayısı düşüyor ve yanlış 'eskimiş' diyor.

0.59.0: Astra ve üç Opus'un 0.58.0 raporları. Tek iş kutusu `kariyer_ekran.js`, açılan bölümler yerel kayıtta `lfs-acik`. Hoca sayfası `hoca.js`'ten çıktı, Kulüp içindeki Kariyerin bölümünde. Maç ayrıntısı kaydı `c.gm`, anahtarında tur da var. Boy ve yapı `sahne3b.js`. Stadyum dönem adları `araclar/kulup_verisi.py` `DONEM_AD`; Örebro, Prešov ve Cercle Brugge yılları kaynaktan doğrulanmadı. `tirman_dene.js`: hiç oyuncu değiştirmeyen deneme hocası beklenenden az puan alıyor ve dört sezonda çoğu kez kovuluyor, 0.58.0'da da öyleydi.

0.60.0: Astra ve üç Opus'un 0.59.0 raporları; 66 maddenin 45'i doğru, 13'ü kısmen doğruydu. Veri sürümü 16. Veri baştan üretilince depodakiyle bayt bayt aynı çıkmıyor, bu yüzden yalnız kural farkı işlendi. Klasik betikler tek alanı paylaşır: aynı adlı ikinci işlev ilkini sessizce ezer (`uydur` / `adUydur` böyle çakıştı). Kalanlar: kırılma anında hiç dokunmayan yeni oyuncuya ilk dakikalarda düğmeli öneri; `kurgu.js` adları gerçek ad denetiminden geçmiyor; `paylas.jpg` eski açılışı gösteriyor.

0.61.0: Astra ve üç Opus'un 0.60.0 raporları; 61 maddenin 37'si doğru, 19'u kısmen doğruydu. Veri sürümü 17. Bundan sonra yenilik yok (KARARLAR.md, son satır). Kalanlar: yalnız ilerleten hocanın puan kaybı, dik kamerada orta sahanın küçük kalması, gol sevincinden sonra kısa boş plan, `paylas.jpg` eski açılışı gösteriyor.

0.62.0: yeni düzenin ilk turu, beş konu: maç görüntüsü, doğru teşhis, yardımcının ilk 11'i, kariyer masası, güven kıran yanlışlar. Kalanlar: hiç dokunulmayan takımın açığı, dik ekranda pas alıcısının kadraj dışında kalması (kamera denemesi seçilmedi), 'güç 1 puan yüksek' cümlesi, 360x640'ta taktik panosunun kayması, İngilizce paylaşım kartında satır bölününce Türkçe kalan cümleler (`paylas.js`, `bol`). `hesapla.py` değişikliksiz koşulunca 169 veri dosyasının 84'ünü farklı üretiyor; nedeni bulunmadan veri yeniden üretilmez.

0.63.0: 0.62.0 raporlarından doğrulanıp denenmiş düzeltmeler ajansız eklendi. Eklenmeyenler: vuruş satırına hep ad yazmak (aynı ad art arda yineleniyor), normal pencerede arkadan kamera (karar değişikliği ister), açılış videosunun telefonda bulanıklığı (yeniden çekim ister). Kamera gerçek telefonda denenmedi.

0.65.0: Boğaç'ın iki geri dönüşü. Açılış: `gorsel/acilis-pc|tel.mp4` ve ilk karesi `.webp`, Blender 5.3 Cycles ile çekildi (sahne dosyaları depoda değil). İlk kariyer adımları `ilkAdim`/`ilkCiz`, antrenman listesi `karAntrenman`, yaş sınırları `YS`, `yasHiz`, `yasla`.

0.64.0: Boğaç'ın iki geri dönüşü. Açılış: `gorsel/acilis-pc|tel.webp` (koşu), `acilis-vur-*`, `acilis-kal-*`; (üçü 0.65.0'da kalktı) yerel ComfyUI, Z-Image Turbo, 1152x2496 ve 2304x1296 ikinci geçiş, 0,3 gürültü. Videolar kaldırıldı. Kareler duruyor, kamera yaklaşıyor: oyuncunun gerçekten koştuğu video için yerel video modeli gerekir, bilgisayarda yok. Yeni kariyer `karAdim(1..4)`.

0.48.1: Boğaç'ın bulgusu: usta forvet kaleciyi geçip boş kaleyi üstten kaçırıyordu. Boş kale vuruşu yeniden kuruldu.
0.48.0: Boğaç'ın dört bulgusu (kaleci, VAR, kendi kalesine gol, ses) ve Astra'nın 0.47.0 raporunun doğrulanan on maddesi yapıldı. Boğaç başka birinden gelecek raporu bekliyor: önce doğrulanır, sonra yapılır.

0.45.0: 0.44.0 raporunun doğrulanan büyük maddeleri (G2, G5-G9, G15, G17, G20). Boğaç üç maddeyi daha onayladı (25.12): Süper Kupa (G16) ve yabancı sınırı (G11) 0.46.0'da yapıldı, maaşlar (G19) 0.47.0'da, yalnızca yeni kariyerlerde. Astra'nın üç yeni bulgusu doğrulanmadı.

0.44.1: 0.44.0 raporunun doğrulanan küçük maddeleri (H1-H9, yönetim hedefi, ikili averaj, sarı kart sınırı). Sırada: maçın içi (değişiklik dakikaları, ev üstünlüğü, gol zamanı, rakip hoca, sakatlık, oyun tarzı), eski savunmacıların mevkisi, Şampiyon Kulüpler Kupası, İngiltere play-off.

0.43.1: Astra (8,1/10) ve ana oturumun 0.43.0 bulguları düzeltildi. Kalan üç Astra önerisi 0.44.0 ile yapıldı (geçmişe bağlı konuşmalar, taktik özeti, transferde tek şart). Transfer şartlarının uzun kariyere etkisi ölçülmedi. Açık sapma: La Liga gol kralı 32 (gerçek 26), ceza sahası içi şut payı %64,5.

0.43.0: maç motoru (`KONTRA`, `KURF`, `FARK`, `perde`). Kalan sapmalar: Süper Lig şampiyonu 71 puan (gerçek 77), La Liga gol kralı 31 (gerçek 26), forveti 90 savunması 60 takım %46 kaybediyor (hedef 40-44), ceza sahası içi şut payı %65 (gerçek 57-60).

0.42.0: altı alt lig (veri sürümü 5). İndirilen ham sayfalar `veri/altlig_ham/` içinde, `lig_sezon.py` için yeniden indirme gerekmez.

0.41.0: genç defteri, albüm ve rakip hoca (`defter.js`, `defter_ekran.js`), haftanın kulübü (`haftalik.js`), spiker (`ses/spiker/`, `araclar/spiker_uret.ps1`), İngilizce adlar (`dil_ad.js`), ekran denemesi (`araclar/ekran_dene.js`). Sırada: maç motorunun kalan eksikleri, alt ligler, sonra Astra ile puanlama.

0.40.1 - 0.40.3: ofsayt ekranında iki oyuncu her uzaklıkta kadrajda (`saha.js`, `cizgi` kamerası gerçek perspektifle hesaplanır). Yönetimin beklentisi motorun kazanma oranlarına bağlandı (`macBek`, `BEKG`; denetimi `araclar/oran_dene.js`), ilk sezonda yönetim sabırlı, şampiyonluk yarışındaki hoca kovulmaz.

0.40.0: üç raporun bulguları (Boğaç, Astra 7,6/10, Claude 84/100) düzeltildi: kulüp sayfası, oyuncu oyuncu antrenman, gelir-gider sayfası, kendi kalesine gol oranı, dışarı çıkan top, ofsayt ekranı, büyük farkta güç dengesi, uzun oyun, döneme göre diziliş, ligde süreklilik, 26 sezonda eksik takımlar. Ayrıntı ve ölçümler YOL_HARITASI.md sonunda. Yeni dosyalar: `oyun/kulup.js` (kulüp sayfası), `oyun/kulup/` (hoca, kupa, stat, şehir; üreten `araclar/kulup_verisi.py`), `oyun/antrenman.js`. Sırada: topu almaya geri gelen forvet (Messi santrfor oynayınca 38 maçta 45 adam geçiyor, kanattaki Ronaldinho 179), alt ligler (indirme onayı ister), gerçek telefonda deneme.

0.39.0: Claude'un kendi oynadığı kariyerde (Beşiktaş 2003, Basel, Atlético Madrid) bulduğu 28 eksik düzeltildi: yardımcının yerleşim önerisi, bek ve kanat tarafı, maç notları, yedek seçimi, iş teklifi özeti, taraftar hafızası. Ayrıntı ve ölçümler YOL_HARITASI.md sonunda. Sırada: Astra'nın ve Claude'un 0.39.0 raporlarının bulguları, sonra alt ligler (indirme onayı ister) ve gerçek telefonda deneme.

0.38.1: Boğaç'ın 1977-78 kariyerinde gördüğü eksikler: ligler gerçek takım sayısıyla kuruluyor, kadrolar maç kadrolarından tamamlandı, yedeksiz takım kalmadı, uzak serbest vuruşlar ceza sahasına geliyor. Ayrıntı ve ölçümler YOL_HARITASI.md sonunda. Sırada: Claude'un ve Astra'nın oynayıp yazdığı raporların bulguları (Boğaç istedi), sonra alt ligler (indirme onayı ister) ve gerçek telefonda deneme.

0.38.0: maç motoru role ve özelliğe göre yeniden kuruldu, her olay gerçekteki sıklığında çıkıyor, VAR, ofsayt çizgisi, itiraz kartı, derbi kavgası ve kar ertelemesi geldi.

0.37.0: Astra'nın 0.36.0 bulguları (7,4/10) yapıldı, liste ve ölçümler YOL_HARITASI.md sonunda. Astra 0.37.0'ı henüz oynamadı; Boğaç isteyince oynatılır. Açık: alt ligler (indirme onayı ister), gerçek telefonda deneme.

0.36.0: Astra'nın 0.35.0 bulguları (7,6/10) yapıldı, liste ve ayrıntı YOL_HARITASI.md sonunda. Astra 0.36.0'ı oynadı: 7,4/10, liste YOL_HARITASI.md sonunda, 0.37.0'da yapıldı. Yeni özellik eklenmedi. Açık: alt ligler (indirme onayı ister), gerçek telefonda deneme.

0.35.0: dördüncü raporun (0.33.0 için 83/100) maddeleri yapıldı, liste YOL_HARITASI.md sonunda. Astra 0.35.0'ı oynadı: 7,6/10, liste YOL_HARITASI.md sonunda, 0.36.0'da yapıldı. Yeni dosyalar: `oyun/bahis.js`, `araclar/denetim.js` (her yüklemeden önce, 15 saniye), `araclar/veri_yenile.sh` (bütün veriyi doğru sırayla üretir), `araclar/elle_ad.txt`. Açık: alt ligler (indirme onayı ister), gerçek telefonda deneme, karşı karşıya kalma sayısı.

0.34.0: Astra'nın 0.33.0 bulguları (7,8/10; 14 hata, beş iş) yapıldı, liste YOL_HARITASI.md sonunda. Astra 0.34.0'ı henüz oynamadı; Boğaç isteyince oynatılır. Yeni dosyalar: `oyun/menu.js` (ana ekran), `araclar/elle_puan.txt`, `araclar/an_dene.js`. Açık: sayaç ve oylama (Boğaç: "şimdilik kalsın"), alt ligler (indirme onayı ister), gerçek telefonda deneme.

0.32.0: Astra'nın 0.30.0 bulguları bitti (YOL_HARITASI.md sonu). Astra 0.32.0'ı henüz oynamadı. Açık: alt ligler (veri indirme onayı), kaleci hareketi, gerçek telefonda deneme.

0.31.0: 2026-27 sezonu (`SON` 2026, `SONK` 2036). Ligin sırası wiki tablosundan ya da maç sonuçlarından hesaplanır; 2027 puanı `performans.py` `uzat` ile yaştan tahmin edilir. Sezon bitince `veri/lig_ham` önbelleğindeki 2026-27 metinleri silinip `lig_sezon.py`, `havuz_verisi.py`, `avrupa_verisi.py`, `avrupa_gercek.js`, `yildiz_verisi.js` yeniden çalıştırılmalı. `oyun_verisi.py` 2002 kadrosundaki elle verilmiş puanları ezer, sonrasında o dosyayı geri al.

0.30.0: gece ve yağmur, kariyer hikâyeleri, gerçek Avrupa katılımcıları, yaz desteği sınırı. Sıradaki: 2026-27 sezonunu gerçek veriyle eklemek (Boğaç, 23.12), sonra alt ligler, kaleci hareketi.

0.26.0: 6. aşama bitti (kurgu yıllar, küme düşünce kalma, hoca profili, rakip huyu, hayal kadrosu). 0.27.0: İngilizce bitti, yol haritası tamamlandı. Göndermede git'in kendi toparlaması takılırsa: `git -c maintenance.auto=false -c gc.auto=0 commit/push`. Kurgu denemesi: `araclar/kariyer_dene.js TR 2025 <kulüp> 7 pasif`. Liste YOL_HARITASI.md. Yeni veri dosyası `oyun/kimlik/` (oyuncu geçmişi). Sıra: `havuz_verisi.py`, `avrupa_verisi.py`, `oyun_verisi.py`; her biri 1-2 dakika.

0.20.0 yayında: Astra'nın 7,6 verdiği turdaki beş iş yapıldı. Astra yeniden oynadı: 7,3. İlk iş dev takımların aşırı baskınlığı, liste KARARLAR.md sonunda. Kalan adaylar: devre arasında doğru şıkkın belli olması, ceza sahasında üst üste binen toplar, gece ve yağmur, ses.

Astra 0.16.0'a 7,8 verdi, eleştiriler KARARLAR.md'de, Boğaç hepsini onayladı. Yapıldı: şut sayısı, maç süresi, topun görünürlüğü (0.17.0), transfer ekranı, yardımcı öğütleri, sezon içi tarih karşılaştırması (0.18.0). Kalan küçük notlar: açılış ekranında üst üste binen adlar, taktik ekranında kaleci forması. Gerçek telefonda akıcılık denenmedi.

Görsel kimlik (kulüp arması, gazete manşetleri), oyuncu hikâyeleri. Hedef Astra'dan 9/10. Ses sonraya bırakıldı.

### Sayılar, taktik sonucu, taraftar tepkisi (0.20.0)

- `mac.iz` açıkken motorun her adımı o anki istatistiği taşır; ekran yalnızca bunu okur (`ilerlet`, `fot`, `yazi` içinde `yanA`). Sekmeler motorun canlı sayısını doğrudan okumamalı.
- Taktik sayaçları takımın `tac` alanında, cümleleri `YARDIMCI.sonuc` içinde.
- `K.tep = {v, s, kal}`: son maç tepkisi, -3 ile 3 arası. `K.tar` genel havadır.
- `tarihOzet` sattığın, tuttuğun, geliştirdiğin oyuncuları ve kazandığın kupaları gerçek kadrolarla karşılaştırır; sezon sonunda da görünür.

### Maç yazısı, yeni taktikler (0.19.0)

- Ekrandaki skor, şut ve olaylar `fot()` ile hücum gösterildikten sonra güncellenir; motor bir hücum ileridedir. `gecis` yalnızca dakikayı verir, yazı göndermez.
- Taktik alanları: `yon` (-1 sol, 1 sağ, 2 merkez), `terc` (1 orta, 2 ara pası), `mark` (rakip oyuncunun sırası, maça özel, saklanmaz). Etkileri oyuncuların yeteneğine bağlı, `araclar/ogut_dene.js bek|yildiz|tercih 3000 yuksek` ile ölçülür. Ölçüm: en iyi hücumcusu 10 güç önde olan rakibe markaj +0,05 puan, zayıf beke yüklenmek +0,02, güçlü beke yüklenmek -0,08; orta ve ara pası ortalamada başa baş, kafacısı ya da pasörü iyi olana yarar.
- Yardımcı notu `{ m, ad, yap }` olabilir, düğme maçı durdurmadan taktiği değiştirir.
- Kupa cezası `d.kc[kupa adı]` içinde, lig cezası `d.cz`. Okumak için `cezaK(c, d)`.
- Yaz dönemi `YAZH` hafta. Yeni sözleşme `soz = K.y + yıl - 1`, uzatma bu sezonun üstüne eklenir.

### Üç boyutlu canlı görünüm (0.13.0)

- `oyun/uc/sahne3b.js` çizer, hareket hâlâ `oyun/saha.js` ve `oyun/yonetmen.js`'te. Dosyalar yalnızca canlı görünüm açılınca iner (yaklaşık 1,7 MB). Açılamazsa saha.js'teki eski çizim sürer.
- Futbolcu `oyun/uc/futbolcu.glb`, üreten `araclar/futbolcu3b/yap.py` (Blender). Kaydı olmayan hareketler (kafa, vole, röveşata, uçuş, kayma, sevinç) orada açı tablosuyla yazılıdır.
- Vuruş anı `VURUS` tablosunda; `poz.vt` oyunun beklediği an. İkisi üst üste getirilir.
- three.js dosya adları değiştirilmez: `three.module.js` içeriden `three.core.js` ister.
- Yüzler: Rocketbox kafaları gövdeye takılır (`kafa03/07/08/13/20`), dokusu `oyun/uc/kafa.webp`, üreten `araclar/futbolcu3b/kafa_doku.py`. Kafa, ten, saç rengi ve sakal `yuzSec` içinde oyuncunun adından seçilir.
- Sıradaki fikirler: gece maçı, yağmur.

### Yardımcı antrenör (0.18.0)

- `rapor(A, B, bil)` `{ S: [{ m, ad, yap }] }` döndürür, `yap(T)` taktiği değiştirir. `bil` rakibin lig durumudur (kupa.js `ligDurum`).
- Yeni taktik öğüdünü eklemeden önce `araclar/ogut_dene.js` ile ölç. Hava üstünlüğünde uzun pas maç başına +0,26 puan. Hız farkında düşük pres ve zayıf pasöre yüksek pres fark yaratmadı. Sert oyun zararlı.

### Top ve hareket (0.17.0)

- Şut ayarları tek yerde: motor.js `SAV` (`on`, `cs` savunma; `xg`, `kt` kurtarış, `dr` direk, `blk` blok).
- `yonetmen.js` `oynat(h, kip)`: 0 kısa özet (`onem >= 2`, önemsiz hücumların yarısı atlanır), 1 geniş, 2 tüm maç. Seçim `lfs-ozet` kaydında.
- Sahipsiz topa `topla` ile oyuncu koşar. `sh.tasi` uzaktaki topu ayağa çekmez. Duran topta `sh.yeniTop`.
- `sahne_dene.js` "hayali itme", "mıknatıs" ve "kaleyi görünce" satırları bu hataları sayar; ilk ikisi maç başına 1'in altında kalmalı.
- Canlı görünümde gövde yatması, baş izlemesi ve yan adım `sahne3b.js` `Oyuncu.kur` içinde.

### Oyun aklı ve karşı karşıya (0.16.0)

- Motor: `net` kaleyi yakından gören oyuncu (neredeyse hep vurur), `geriK` geriye pasın cezası, `RK` rakiplerin yeri (boştaki arkadaş daha çok pas alır). Hatalı pas yazısı pas özelliğine bağlı.
- `bire` işaretli adım karşı karşıya kalmadır. `kc` kaleci geçildi (ardından `stil: 'bos'` şut), `kk` kaleci topu aldı. Sahnede `kaleciyle` oynatır, `arkada` savunmacıları geride bırakır, `sh.bire` kaleciyi çıkarır.
- Yerden pas düz gider (`top.ux, uy, um`). Alıcı uzaktaysa top yavaşlayıp yuvarlanır, oyuncu koşup alır (`top.al`, `sh.yolda`).
- Ölçüm: `sahne_dene.js` ceza sahasından dönmeyi ve pas kıvrımını, `karar_dene.js` karşı karşıya sayılarını yazar.

### Şut ve kaleci (0.15.0)

- Motor her şutun kale ağzındaki yerini (`y`) ve yüksekliğini (`z`) kendisi belirler: `sut` içinde `cap` çapraz şut, `sap` sapma, `DR` direk payı. Direkten dönen topun gideceği yer `don`.
- Taç payı `TAC`; yalnızca çizgiye yakın oynanan pas taça çıkar.
- Kaleci: `S.uzan` (`oyun/saha.js`) topun yüksekliğine ve uzaklığına göre hareketi seçer (`EL` tablosu: elin uzandığı yer ve topa değdiği an) ve gövdeyi o kadar kaydırır. Klip değişirse yap.py çıktısındaki `TEMAS` satırları `EL` tablosuna yazılır.
- `top.tuttu`: top kalecinin elinde. Üç boyutta top iki el kemiğinin ortasına çizilir (`top.eg` geçiş ağırlığı).
- Kaleci kalesinin 46 m yakınındaki topa yüzünü döner ve açıyı kapatır, yan adımla kayar (`p.kal`, `yan` klibi).
- Elle yazılan hareketler artık duruşlarda durmadan akar (`egim`, yap.py).

### Kale değişimi (0.14.2)

- `S.ters` ve `S.degis` (`oyun/saha.js`). Motor ve yönetmen hep ev sahibini soldan sağa oynatır, ikinci devrede saha yalnızca çizilirken yarım tur döner. Yeni çizim kodu `ciz` içinden çağrılmalı.

### Oyuncu kararları (0.14.0)

- `oyun/motor.js` içinde `ustalik`: altı özellikten beş beceri çıkar (c çalım, f frikik, k kafa, u uzaktan şut, g oyun görüşü). Bilinen ustalar `USTA` listesinde dereceleriyle yazılı, yeni isim oraya eklenir.
- Karar sırası: şut (`SUT`, `SUTROL`), orta, çalım, pas. Geriye pas baskı yoksa cezalıdır. Gol sayısını `SAV.on` ve `SAV.cs` ayarlar: büyüyünce gol azalır.
- Dakika işleri (değişiklik, yorgunluk) hücumdan önce yapılır; yoksa sahnedeki oyuncu görünmez olur.
- Sahne: oyun durunca `yonetmen.js` içindeki `basla` topu kullanacak oyuncuyu yerine götürür. Önemsiz bölümde pası `pasSec` seçer.
- Ölçüm: `karar_dene.js` (geri pas, şut), `usta_dene.js` (tek tek oyuncular), `sahne_dene.js` (sahipsiz vuruş, taç).

### Tuzaklar (0.21.0)

- `TANIN` (`motor.js`): ilk adıyla ya da lakabıyla bilinen oyuncular. Yeni isim oraya eklenir, `soy()` onu döner; `soyad()` her zaman soyadı verir.
- `T.oto`: oyuncu "Sonuca git" dedi, değişiklikleri `yorgunDegis` yapar, taktiğe dokunmaz.
- `durak()` (`kupa.js`): haftaları ilerletmeyi durduran sebep, yazısı ve gidilecek yer.
- Paylaşım resmi `oyun/paylas.jpg`: açılış ekranının 1200x630 görüntüsü.

### Denge (0.22.0)

- Ölçüm: `node araclar/denge_dene.js TR-1999` (ev/beraberlik/deplasman oranı, takımların puanı ve golü), `node araclar/denge_dene.js TR-1999 Vanspor` (yedi taktik planı). İki dakikadan kısa sürer, motorda sayı değişince çalıştır.
- Kendi haline bırakılan kariyer sezonları: Galatasaray 1999 82p +75, Milan 1989 50p (2 puanlı) +53, Barcelona 2011 98p +106, Bayern 2012 74p +52, Vanspor 1999 37p -16.
- `YARDIMCI.yorum`: sayılardan tek cümle ve tek dokunuş. `rapor` öğütlerinde `ad2`/`yap2` ikinci düğmedir.

## Bilinen sınırlar

- Eleme gruplarında kadrosu olmayan çok küçük ülkeler yer almaz. Yedi ve daha çok takımlı gruplar tek maçlı oynanır (Güney Amerika).
- Üç boyutlu görünüm gerçek telefonda ölçülmedi. Yüzler gerçek kişiye benzemez, beş kafadan ada göre seçilir. Ten rengi kulüp takımlarında gerçek kişiyi göstermez.
- Her takım-sezonun kadrosu var. Kaydı bulunamayan yerlerde tamamlama oyuncusu durur (3.273 kişi, çoğu İsviçre, Avusturya, Belçika ve İsveç'in 1980'leri). Arşivden eklenen 1.391 futbolcunun doğum yılı, mevkisi ya da gücü çoğu kez tahmindir.
- Telefonda gözlemci ekibinin ücret yazısı açılır listede kesik görünüyor, listeyi açınca tam okunuyor.
- Gerçekte oynanabilir ligler dışına giden oyuncuda kulüp adı yerine "başka bir lige" yazar.

- Avrupa kupalarında altı büyük lig ve oyuncunun ligi dışındaki katılımcılar gerçek liste değil, güce göre seçiliyor. Kupa Galipleri Kupası ve Konferans Ligi yok.

### Büyük anlar (0.23.0)

- `anlar.js`: SES, penaltı serisi, kupa töreni, turnuva kapanışı, tek kartlık anlar (`anKart`), gazete (`manset`). `merkez()` açılırken `torenBak` her yarışmanın törenini bir kez gösterir (`c.trn`).
- Final turunda iki maç olabilir (`T.uc`). Şampiyon yalnızca `T.m[0]`'dan çıkar, tur adı için `SZ.turAdi(T, m)` kullan.

### Eksik kadrolar ve tam ligler (0.38.1)

- Kaynak: maç kadroları (macanilari.com ve tff.org), yalnızca ad, takım ve maç sayısı alındı. Özet `veri/mac_kadro.json` içindedir. `araclar/mac_kadro.py` bunu oyuncu kaydına çevirir: tanınan oyuncunun sezonunu ekler, tanınmayanı yeni oyuncu yapar. `araclar/ayni_kulup.py` aynı kulübün iki kaydını birleştirir, `araclar/elle_es.txt` elle eşlenen adlardır. Üçünü de `havuz_verisi.py` kullanır.
- `veri/lig_adlari.json`: sezonların gerçek takım listesi. `havuz_verisi.py` listedeki her takımı kurar. Oyuncusu yetmeyen takımı 18 kişiye tamamlama oyuncusuyla çıkarır; gücü aynı ligde o sırada bitiren takımların ortalamasından gelir (`beklenen`).
- Kimlik aralıkları: `Q` sayısı 1e10'dan küçük, maç kadrosundan gelen oyuncu 1e10 + sayı, tamamlama oyuncusu 2e10 + sayı (`KARIYER.dolgu`), kurgu -1e9'dan küçük, altyapı küçük eksi sayı.
- Kariyer: `tamKadro` (en az 20 kişi), `cagir` (oynayabilecek 16 kişi kalmazsa altyapıdan çağırır), `onar` (eski kaydı bir kez tamamlar, `K.kd`).
- Oyuncu dosyalarının adresinde sürüm vardır (`veriYolu`, `VERI`, `oyun.js`). Veri değişince `VERI` artar; servis çalışanı eski sürümü siler, bağlantı yoksa eldekini açar.
- Eski kayıt denemesi: `KAYIT=<kayıt.json> node araclar/kariyer_dene.js ...`.

### Taraf, not, yedek (0.39.0)
- Taraf: `veri/taraf.tsv` ve `araclar/elle_taraf.txt` -> `node araclar/taraf_verisi.js` -> `oyun/taraf.js`. Motorda `o.trf` ('L', 'R', 'B', ''), uyum `M.yerUy(yer, oyuncu)`. Dizilişte `y < 50` sol taraftır. Ekrandaki ad `mevAd`, `mvKod`, `mvTrf` (`secme.js`).
- Taraf kimlikle bulunur. Kimliği olmayan listelerde (hayal kadrosu, tek maç, turnuva) taraf henüz yoktur, oyuncu iki tarafta da cezasız oynar.
- Not: `motor.js` `NOT` ve `puan`. Pas ve kesmede ödül, o yerdeki sıradan oyuncunun başarı olasılığına göredir.
- Yedek: `sezon.js` `eksikDoldur` bütün boşlukları birlikte dağıtır.
- Yardımcının yerleşimi: `yardimci.js` `yer`. Eldeki en iyi dağılımı arar, kazanç küçükse susar.
- İlerlemeyi durduran kart: `kariyer_ekran.js` ve `gorev_ekran.js`; aynı konu bir kez durdurur.

### Sahne kuralları (0.38.0, 0.38.1)
- **0.38.3 (24.12.2026):** Şampiyonlar Ligi grubunu üçüncü bitirip UEFA Kupası'na geçince maç açılmıyor, kariyer kilitleniyordu (0.35.0'dan beri). Neden: `kupalar.js` `ozetle()` elenenlerin kadrosunu kısaltıyor, `ucuncu()` da üçüncüleri o kısa kadroyla taşıyordu. Artık `K.uc3` varken kısaltılmaz, geçen takımlar kopyadır, eski kayıtları `tamla()` onarır. Bu yol yalnızca ekrandan (`merkez`) çağrıldığı için ekransız denemeler görmemişti: `kariyer_dene.js` ve `tirman_dene.js` artık `ucuncu()` yolundan da geçiyor. Ekrandan çağrılan her iş ekransız denemede de olmalı. Beklenmedik hatada oyuncuya pencere çıkar (`rehber.js` `hataKutu`), `sw.js` kod dosyalarını `no-cache` ile alır.

- Pasın alıcısı ofsayt çizgisini pas çıkmadan geçmez: `saha.js` `hT`/`hz`, `yonetmen.js` `arka`, `oyun.js` `hedef` son satırı.
- Dönen top için düşeceği yere koşulur (`duser`), topu ayağında tutan ilerler (`sh.bosta`), topsuz çalım ve şut olmaz (`ver`).
- Engellenen şutta topun yolundaki savunmacı seçilir (`sut`), top ona çarpar.
- Serbest vuruş ortası: `serDiz` (iki takımın çizgisi ve koşusu). Oyuncular uzaktaysa yerleşmeleri gösterilmez, görüntü kesilir. Kullanan, topu karşılayacak oyuncu hazır olmadan koşuya kalkmaz.
- Ofsayt çizgisi `odakYer`, tabela ve `donuk` ile gösterilir. Hareket modeli `futbolcu.glb?v=26`.
- Ölçüm: `TOHUM=11 IZ=1 node araclar/sahne_dene.js 14` (aynı tohum aynı maçı verir; `IZ=2` beklemeden önceki 7 saniyeyi, `YON=` ve `SAHA=` başka sürümün dosyasını kullanır). İyi değerler: ceza sahasından dönme 0-1, alıcının toptan uzaklaşması 0, bayraksız ofsayt pas 1000'de 5'in altında, bekleme maç başına 0,5'in altında, yakınında kimse yokken engellenen şut 0.

## Deneme

`efsane-kadro-dene` skill'inde. Yükleme: `efsane-kadro-yayinla`.
- 0.25.0: `oyun/kirilma.js` (kırılma anları, `ruh` inanç katsayısı; motorda `ay.durum`), `oyun/paylas.js` (resim, kadro kodu, günün kadrosu), `oyun/rehber.js` (nasıl oynanır, ipucu, kurulum), `oyun/sw.js` ve `manifest.webmanifest` (internetsiz oynama).
- Canlı görünüm: `saha.js` içindeki `canlan` topsuz oyuncuyu hareket ettirir (yalnız görüntü, sonucu etkilemez). Yeni hareketler `bekle`, `yanS`, `belde`, `surY/surO/surH` `araclar/futbolcu3b/yap.py` içinde. Model değişince `sahne3b.js` içindeki `futbolcu.glb?v=` sayısı artırılır, yoksa tarayıcı eski modeli açar.

İngilizce: oyun Türkçe yazılır, `oyun/dil.js` ekrana çıkarken çevirir. Yeni metinden sonra `node --expose-internals araclar/ceviri/cikar.js` eksikleri yazar, karşılıkları `araclar/ceviri/en.tsv` (ülke ve kulüp adları `adlar.txt`) içine eklenir, `python araclar/ceviri/kur.py` `oyun/dil_en.js` dosyasını kurar. Tarayıcıda çevrilmeyenler `DIL.eksik` içindedir. `node araclar/ceviri/anlatim_en.js` maç anlatımının tamamını çevirip Türkçe kalan cümleyi yazar (0 olmalı). Yan yana cümleler `kume` ile gruplanır: önce birlikte çevrilen komşular aranır.
- 0.29.0: `mac_kayit.js` (`YARIM`) yarım maçı saklar, `mac.dondur()` / `Mac.coz` durumu verir. `tamEkran`, `HZ` `oyun.js` içinde. Lig ve yıla göre gol: `sezon.js` `GOLK`. Ten rengi: `ten.js`, `araclar/ten_verisi.js` ile üretilir. `araclar/sahne_dene.js` "top savunmacının dibinden geçti, seyretti" ölçer (hedef maçta 5'in altı).
