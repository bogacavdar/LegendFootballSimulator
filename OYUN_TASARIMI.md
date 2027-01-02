# Oyun tasarımı

Oyunun bugün nasıl çalıştığı. Kararların nedeni `KARARLAR.md`, sıradaki iş `DEVAM_NOTU.md` dosyasında.

**Tek cümle:** 1975'ten bugüne gerçek futbolcularla, basit ama menajer olduğunu hissettiren bir teknik direktörlük oyunu.

**İlkeler**

1. Oyuncu teknik direktördür, topa dokunmaz.
2. Basit kalır: tek dokunuşluk seçim, açık Türkçe, az sekme.
3. Gerçek tarih işler, yalnızca oyuncunun dokunduğu değişir.
4. Telefonda da rahat oynanır.


## Açılış ekranı

Açılışta tarihten altı maç gerçekçi karelerle sırayla döner: Meksiko 1986, İstanbul 2005, Osaka 2002, Barselona 1999, Kopenhag 2000, Lusail 2022. Yer, takımlar, skor ve dakika kareyle birlikte değişir; her girişte sıradaki maç başlar. Üstte logo, altta "TARİHİ DEĞİŞTİR." durur. Kare yavaşça yaklaşır. Telefonda kare ekranın üst üçte ikisindedir, yazının altında zemine karışır; yatayda bütün ekranı kaplar. Kariyer kaydı varsa "Kariyerine devam et" öne geçer. Maç seçiminde ve maç önünde her maçın kendi sahnesi vardır, maç ekranı da aynı koyu yeşil dünyadadır. Görseller `oyun/gorsel/` içindedir: açılışın kareleri yapay zekâ ile kendi bilgisayarımızda üretildi, maç sahneleri kendi motorumuzdan çıktı. Kod `oyun/acilis.js`, `menu.js`, `kirilma.js`.


## Yeni kariyer

Dört adımda kurulur: ülke, o ülkenin ligi (birinci, ikinci, üçüncü kademe), sezon, takım. Hiçbir adım önceden seçili gelmez; üstteki seçime dokununca oraya dönülür.

## Ana ekran ve ilk maç

Açılış ekranında yalnızca Başla vardır, ana menüyü açar. Takım sorulmaz (Boğaç, 26.12.2026: oyunu globalden uzaklaştırıyor). Kırılma anları 22 gerçek maçın listesidir, başındaki düğme sıradaki maçı tek dokunuşla açar. Takım tutmak yalnızca ana ekranın rengidir, sağ üstteki formadan seçilir. Ana ekranda dört kutu vardır: Kariyer (en geniş), Tek maç, Kupa ve lig, Kırılma anları. Tek maçta önce rakip (bilgisayar ya da yanındaki arkadaş), sonra kadronun kaynağı seçilir: gerçek kulüp, milli takım, kendin kur, hayal kadrosu. Hazır açılır, isteyen hiçbir şey seçmeden oynar. Gerçek takımla oynamak maçı izleyip hocaya kızan taraftar içindir: kendi 11'ini ve taktiğini kurar, sonucu görür, düzeni değiştirip aynı maçı yeniden oynar. İlk maçta üç kısa ipucu çıkar.

Kırılma anı bitince "Tekrar dene" ve "Sıradaki an" gelir. Takvimin sonuna varan ya da son sezonunda kovulan menajer veda kartını paylaşır.

## İş teklifi, milli takım, basın

- İş teklifi: `isIlan` ve `isYanit` (`oyun/kariyer.js`). Gelecek sezonun kulüplerinden, bütçesi seninkine yakın ya da büyük ve itibarının yettiği olanlar.
- Milli takım: `oyun/milli.js`, durum `K.mt`. Sırası: bos, eleme, hazir, turnuva, bitti. Yarışlar `kod: 'mt'` olan bir kupadır, `KUPALAR.sira` takvime koyar. Oyuncular `oyun/havuz/`, turnuva rakipleri `oyun/kadro/` dosyalarından gelir. Eleme grubu 4 takımdır, ilk iki geçer (turnuva 8 takım ya da azsa birinci). Copa América elemesizdir.
- Basın: `oyun/basin.js`, bütün sorular `SORU` tablosunda. Koşul, üç cevap ve etkileri aynı satırda durur, yeni soru eklemek için tabloya satır eklemek yeter.
- Ekranlar `oyun/gorev_ekran.js`.

## Mutsuz oyuncular ve sürüm

- `oyun/dert.js`, durum `K.dert`. Üç konu var: `sure` (oynamıyor), `maas` (az kazanıyor), `git` (ayrılmak istiyor). Her lig haftasından sonra `DERT.hafta` çalışır. Oyuncudaki alanlar dosyanın başında yazılı.
- İki kez kırılan oyuncu mutsuz olur (`p.mut`): morali her hafta düşer, yazın kulüplerden daha kolay teklif alır.
- Sürüm `oyun/surum.js` içindeki `SURUM` listesinin ilk satırıdır.

## Dil

`oyun/dil.js` ekrandaki Türkçe yazıyı görünmeden önce İngilizceye çevirir, sözlük `oyun/dil_en.js` (kaynağı `araclar/ceviri/`). Türkçe seçiliyken hiçbir şey yapmaz.

## Maç görünümü

`oyun/saha.js` tek döngüyle hareketi ve çizimi yapar. Canlı görünümü üç boyutlu olarak `oyun/uc/sahne3b.js` çizer: tek gövde, beş gerçekçi yüz, 35 kadar hareket, ayrı kaleci hareketleri, yayın kamerası, golde yakın plan ve tekrar. `oyun/yonetmen.js` motorun hücum adımlarını kesintisiz sahneye çevirir: ileride topu alacak oyuncular önceden koşar, topu süren oyuncu alıcı yetişene kadar ilerler, şut ile sonucu tek harekettir. `sh.topaUzak` ve `sh.uzaklik` yerinde olmayan oyuncunun kafa vurmasını engeller. Toplar varsayılandır, iki görünüm aynı hareketi kullanır. Canlıda yayın kamerası topu izler, gol tekrar oynar (`S.tekrar`, son kareler `bant` içinde). Kamera geçişi `S.kes`. Dışarı çıkan top çizgiden sonra kendi hızıyla yuvarlanır (`sh.disarida`), ofsayt ve VAR kararı `sh.karar` süresince ekranda kalır. Değişiklikten sonra `araclar/sahne_dene.js` çalıştırılır: kafa vuruşları x 88'in gerisine düşmemeli, vuruş anında topa uzaklık 1 metreyi geçmemeli. Ten ve saç rengi verimizde olmadığı için bütün oyuncularda aynıdır.

## Modlar

- **Kariyer:** yıl ve kulüp seç, sezonlar boyunca yönet.
- **Kupa:** gruplar ve eleme turları.
- **Lig:** gerçek bir sezonun takımlarıyla ya da seçilmiş kadrolarla.
- **Tek maç:** gerçek kulüp ya da milli takım kadroları, kendi takımın ya da hayal kadrosu. Takımları sen ve bilgisayar, sen ve arkadaşın ya da yalnız bilgisayar yönetir. Son seçenekte iki on bir yan yana kurulur, maç izlenir ya da 1.000 kez oynatılır.

### Hayal kadrosu (tek maç)
Her futbolcu en iyi yılıyla gelir, bütün dönemler karışır. Yalnızca tek maçtadır, kariyere karışmaz (`oyun/hayal.js`, veri `oyun/yildiz.js`, üreten `araclar/yildiz_verisi.js`).

### Takım kurma (tek maç, kupa, lig)

Kulüp ya da milli takım seçilir, sonra iki yol vardır:

- **Şansına çıkanlardan seç:** her bölge için 5 futbolcu çıkar, biri alınır (11 + 5 yedek). Bütçe ve fiyat yoktur.
- **Bir yılın kadrosuyla oyna:** o takımın seçilen sezonunun (kulüp) ya da turnuvasının (milli takım) gerçek kadrosu gelir.

Yılın kadrosuyla oynanınca bilgisayar da bir yılın gerçek kadrosunu alır: tek maçta yakın güçte bir rakip, kupa ve ligde her takımın rastgele bir yılı. Yıl seçimi oynanabilir liglerde sezonu olan 300 kadar kulüpte ve turnuva kadrosu olan 127 milli takımda vardır, ötekilerde yalnızca şans yolu çıkar. Kural: `oyun/secme.js`.

## Maç

- Maç toplarla izlenir. Diziliş, anlayış, pas, pres ve sertlik ayarlanır, maç içinde değişiklik yapılır.
- Kalıcı düzen kadro sekmesindedir (`kdPano`): seçilen diziliş, ilk on bir ve taktik takıma yazılır, bütün maçlar onunla açılır. Aynı pano (`taktikPano`) maç öncesinde ve maç içinde de kullanılır, sürükleme `surukle`.
- Etkin güç = özellik × mevki uyumu × kondisyon × moral × günün formu × oyuncu uyumu.
- Taktik riski dengeler: hücum daha çok gol attırır ama arkada boşluk bırakır, savunma iki tarafın da golünü azaltır. Geriye düşünce hücuma dönmek, öne geçince savunmaya çekilmek kazandırır.
- Güç farkı büyüdükçe taktiğin etkisi azalır. Rakip takımların hocaları da aynı kurallarla oynar, çok güçlü rakibe karşı baştan savunmacı çıkar.
- Kondisyon, moral, kart cezası ve sakatlık maçtan maça taşınır. Kadro boşalırsa altyapıdan oyuncu çağrılır (`cagir`).
- Kural: `oyun/motor.js` (maç), `oyun/sezon.js` (kupa, lig, maçlar arası durum).

### Büyük anlar

Penaltı serisinde ilk beş atıcıyı oyuncu sıralar, atışlar tek tek izlenir. Kupa kazanınca kaptan kupayı kaldırır. Dünya Kupası bitince ilk dört ve turnuvanın enleri görünür. Sezon sonunda gazete manşeti o sezonu anlatır. Transfer, satış, rekor ve efsane vedası tek kartla kutlanır. Tribün sesi heyecana göre yükselir.

### Denge

Ev sahibi avantajı, ezberlenen taktik, yorgun rakibe pres ve dev takımın azalan getirisi motordadır. Kadro farkı sonuca eşiksiz, kademeli yansır; hatlar birbirine karşı değerlendirilir. Bilgisayarın yönettiği takımlar döneminin dizilişine yakın oynar (`yilPay`). Her mevki kendi özelliğiyle oynar: savunmacı kademeye girer, orta saha kilit pas atar, kanat hızla kaçar, forvet bitirir. Savunmadan uzun top orta sahayı atlayan ayrı bir yoldur.

## Kariyer

### Zaman
Altı büyük lig (Türkiye, İngiltere, İspanya, İtalya, Almanya, Fransa) 1975-76'dan 2026-27'ye, 21 lig daha kadro verisinin yettiği ilk yıldan 2026'ya kadar oynanır (liste `oyun/sezon.js` içindeki `LIGA`). Takvim yılında oynanan liglerde (İsveç, Norveç, Brezilya...) sezon tek yılla yazılır. Ligler o sezonun gerçek takım sayısıyla kurulur; kaydı bulunamayan yerleri tamamlama oyuncuları doldurur. Küçük liglerde takımlar 3-4 kez karşılaşır. Almanya'da 3. Lig ve 2. Lig'in ilk ikisi yükselir. Her yaz gerçek kadrolar yüklenir. Kendi kulübünün gerçek geliş ve gidişleri listelenir, işareti kaldırılan transfer olmaz.

Kendi liginin tablosu senin kariyerinden sürer: düşen düşer, kalan kalır, gerçekte ne olduğuna bakılmaz. Takım sayısı gerçekteki gibi kalsın diye yukarıdan ya da aşağıdan yalnızca gereken kadar kulüp oynatılır (`K.lg`). Öteki liglerde gerçek tarih akar.

### Kupalar
- Geçen sezonun lig sırası Avrupa biletini belirler. Oyuncunun liginde oynanan sezon, öteki liglerde gerçek sıra geçerlidir. Yerel kupayı kazanan da Avrupa'ya gider. UEFA Kupası'nı kazanan 2015'ten önce yeniden UEFA Kupası'na, sonrasında Şampiyonlar Ligi'ne gider (`ueSahip`). Büyük liglerin yıl yıl kontenjanı `CLN` içindedir.
- Şampiyonlar Ligi: 1992'ye kadar 32 takımlı eleme, sonra gruplar (16, 24, 32 takım). UEFA Kupası (2009'dan sonra Avrupa Ligi): 32 takımlı eleme. Finaller tek maç, öteki eleme turları iki maçlı.
- Yerel kupa: ligdeki takımlar, tek maçlı, her turda yeni kura.
- Kupa maçı lig haftasının arasına girer. Yorgunluk, sakatlık ve ceza ligle ortaktır, bu yüzden kadro derinliği önemlidir.
- Ödül: katılım, galibiyet, tur, kupa. Tutar döneme göre büyür. Altı lig dışındaki rakipler güçlerine göre biraz rastlantıyla seçilir, gerçek katılımcı listesi değildir.
- Oyuncunun olmadığı Avrupa kupası oynanmaz. Kural: `oyun/kupalar.js`, rakip kadrolar `oyun/avrupa/<yıl>.js`.

### Para
Tutarlar içeride 2020 fiyatıyla tutulur, ekranda o yılın fiyatına çevrilir.

| Gelir | Neye bağlı |
| --- | --- |
| Yönetim bütçesi | Kulübün son 10 yılı, ligin o dönemki zenginliği, zengin sahip dönemleri, yönetimin güveni |
| Sponsor | Her yaz üç tekliften biri: garantili, galibiyet primli, hedef primli. Primliler takımın beklentisine göre hesaplanır, beklenenden iyi giden takıma daha çok kazandırır |
| Yayın ve ürün | Kulübün yıllık geliri |
| Bilet | Doluluk ve bilet fiyatı |
| Lig ödülü | Sıra, şampiyonlukta ek prim |
| Oyuncu satışı | Pazarlık |

Giderler: maaşlar, transfer, gözlemci ekibi, tazminat, tesis yatırımı, stat ve personel (`giderPay`, kulüp büyüdükçe artar). Yaz başında kasada kalan paranın bir bölümünü yönetim alır: küçük kulüpte dörtte bir, devlerde çoğu (`kasaPay`).

Gelir ve gider sayfası (`kasaSayfa`, `kariyer_ekran.js`): masadaki "Transfer bütçesi" kutusuna basınca açılır. Solda gelir, sağda gider kalemleri aynı ölçekte çubuklarla, altında son hafta, sezon sonu tahmini ve bilet fiyatının etkisi. İç sahadaki maçtan sonra tribünün doluluğu ve gişe geliri de yazar. Tahmin formülleri (`biletTah`, `kasaTahmin`) `kariyer.js` `hafta()` ile aynıdır, birlikte değişir.

### Tesisler ve altyapı
- `K.ts`: stat (bilet geliri), altyapı (gençlerin kalitesi), antrenman tesisi (gelişme hızı). Her biri 0-5 seviye, başlangıç kulübün büyüklüğüne bağlı.
- Her yaz `gencler` 2-3 genç üretir. Adlar `oyun/ad.js` (üreten: `araclar/ad_verisi.js`), kimlik eksi sayıdır. `pot` gizli tavandır, ekranda hocanın tahmini `th` görünür. `buyu` ile büyürler, oynayan daha hızlı.

### Yardımcı antrenör
`oyun/yardimci.js`. `rapor` maç öncesi cümleleri ve tek dokunuşla uygulanan planı verir, `izle` maçta gerçekten olanlardan not çıkarır (kanat, yorgunluk, rakibin anlayışı, değişikliğin etkisi). Motorda taktik etkisi değişirse `araclar/plan_dene.js` ile yeniden ölç, öğüt yalan söylemesin.

### Tarihi nasıl değiştirdin?
Kulüp sekmesinin başındaki özet: bu sezonki sıra ile gerçek sıra, en büyük iş, değişen şampiyonlar, sana gelen oyuncuların katkısı, ligdeki sürprizler. Verisi olmayan karşılaştırma yazılmaz. Kazandığın kupalar, gerçekte kalmışken sattığın ya da gerçekte gitmişken tuttuğun oyuncular, senin elinde güçlenenler ve altyapıdan çıkan yıldız da yazılır. Aynı özet sezon sonunda da çıkar.

### Başarımlar ve rekorlar
`oyun/basari.js`. Başarımlar kariyerler arasında kalır (`lfs-bas`), yenisi için `B` tablosuna satır eklemek yeter. Rekorlar kariyere aittir.

### Transfer
- Yaz dönemi ligin ilk 5 haftasında da sürer, ara dönem sezon ortasında dört haftadır (kısa liglerde orantılı). "5 hafta ilerle" dönemin yalnızca son haftasında durur.
- Önce kulüple bedel, sonra oyuncuyla maaş ve süre. Üç ret görüşmeyi bitirir.
- Maaşlar lige ve yıla göre gerçeğe yakındır (0.47.0'dan sonra başlayan kariyerler). Sezon içinde alınan oyuncunun maaşı bütçeden çıkar, gönderilenin bu sezonki kalan maaşı ödenir.
- Türkiye ve İtalya'da yabancı hakkı doluysa yeni yabancı alınamaz, uyarı nedenini söyler.
- Oyuncunun isteği: menajer itibarı, takımın gücü, ilk 11 şansı.
- Kadro 15 ile 32 kişi arasındadır, en az bir kaleci bulunur.

### Kiralık
Transfer döneminde yedekte kalan ya da genç oyuncular kiralanabilir: küçük bir bedel ve maaşının yarısı. Sezon bitince döner. Kendi oyuncunu da kiraya verebilirsin; gençler gelişmiş döner. Ezeli rakiple kiralık olmaz.

### Antrenman
İki karar var: haftanın yükü bütün takıma, program tek tek oyuncuya verilir (`oyun/antrenman.js`, ekranda Antrenman sekmesi).

| Haftanın yükü | Etki |
| --- | --- |
| Dengeli | Yavaş gelişme |
| Dinlenme | Kondisyon ve moral yükselir, gelişme durur |
| Yoğun | Hızlı gelişme, yorgunluk |
| Gençlere özel | 21 yaş ve altı hızla gelişir |

| Oyuncunun programı | Etki |
| --- | --- |
| Genel | Bütün özellikler birlikte, yavaş |
| Tek özellik | Yalnızca o özellik, daha hızlı. Mevkisinin ana özelliği daha zor yükselir |
| Duran top | Frikik, korner ve penaltı; özellikler bekler |
| Yeni mevki | Yakın bir mevkiyi 10-20 haftada öğrenir |
| Dinlensin | Çabuk toparlanır, gelişmez |

- Hazır güç artısı yoktur: çalışılan özellik artar, güç mevkinin ağırlıklarıyla ondan çıkar. Maça çıkan oyuncu daha hızlı gelişir.
- Oyuncu gerçek gücünün en çok 4, tek özellikte en çok 8 üstüne çıkar. Her özelliğin kendi yaşı var (`antrenman.js` YS): hız 29, fizik 31, dripling 33, şut ve savunma 35 yaşına kadar artar, sonra kazanılan her yaz geriler; pas ve duran top bırakana kadar artar. Öğrenme 27'den sonra yavaşlar ama durmaz.
- Yardımcı her oyuncuya bir program önerir ve nedenini söyler, hepsi tek düğmeyle uygulanır.

### Gözlemci ekibi
Geleceğin yıldızını, hemen oynayacak birini ya da ucuz fırsatı arar. Tahmin, oyuncunun gerçek kariyerindeki sonraki 6 yıla dayanır. Büyük ekip daha sık rapor verir ve daha az yanılır.

### Taraftar
Ruh hali sonuçlara, yıldız alım satımına ve bilet fiyatına göre değişir. Doluluğu, iç saha moralini ve yönetimin güvenini etkiler. Genel hava ile son maça tepki ayrı gösterilir: derbi, farklı skor ve kupa vedası tepkiyi belirler.

### Kurgu yıllar
2026-27'den sonra gerçek veri yoktur (2026-27'nin kendisi sürüyor, sıralar 23 Aralık 2026 günündendir, bu yüzden "gerçekte" yerine "şu an" yazar). `oyun/kurgu.js` kariyerin tohumundan 2036'ya kadar aynı sonucu veren bir dünya üretir: yaşlanma, bırakma, gençler, transferler, düşme ve çıkma. Ekranda her yerde "kurgu" yazar. Dünyanın gücü 2025 dağılımına sabitlenir, kulüpler son on yıldaki ağırlığını korur. Yazın yönetim kadronun gücünü koruyacak bir liste önerir.

### Küme düşmek
Yönetimin güveni en az 30 ya da taraftarınki en az 60 ise takımda kalabilirsin. Alt ligin verisi varsa orada oynanır, yoksa sezon tek ekranda geçer: "Hemen dönelim" ya da "Gençlerle yeniden kur". İlk üç yükselir.

### Kulüp profili
Puan tablosunda, fikstürde ya da maç kartında bir takıma basınca açılır (`oyun/kulup.js`, veri `oyun/kulup/<LİG>.js`). Kimlik (şehir, kuruluş, stat), teknik direktör ve öncekiler, bu sezon, kadro, başarılar, son on sezon. Sayfa oyunun o gününü gösterir, ileride olacakları bilmez: kariyerin başladığı yıla kadar gerçek tarih, sonrası kariyerde olanlardır (`KR.ksm`). Bilinmeyen bilgi yazılmaz, bölüm görünmez.

### Hoca profili ve rakip hocalar
`oyun/hoca.js` kariyerin özetidir, oyunu etkilemez. Rakip hocaların huyu (denge, hücum, inat, kumar, temkin) kadronun lige göre gücünden, pasından, hücum ve savunma farkından ve yaşından çıkar, küçük bir kura payı vardır. Kulüp adına kural yoktur, yardımcı maçtan önce söyler. Kendinden çok zayıf rakibe karşı huy etki etmez.

### Yönetim
Hedef, kadronun ligdeki sırasına göre belirlenir. Güven çok düşerse ya da takım küme düşerse görevden alınırsın ve başka kulüplerden teklif gelir. İtibar, gelecek teklifleri ve oyuncuların isteğini belirler.

Lig erken koparsa yönetim sezonda bir kez iddia önerir: ligi yenilgisiz ya da belli bir puan farkıyla bitir, bütçen artsın. Tutmazsa güven biraz düşer.

## Yayılma

- Kırılma anları: gerçek bir maçı gerçek dakikası, skoru ve kadrosuyla devralırsın. Başarırsan kayda geçer.
- Kadro kodu: takım kısa bir koda ya da bağlantıya sığar, açan ona karşı oynar.
- Paylaşım resmi: sezon sonu, kulüp geçmişi, maç ve günün kadrosu tek dokunuşla resme dönüşür.

## Dosyalar

| Dosya | İş |
| --- | --- |
| `oyun/motor.js` | Maç motoru, ekrandan bağımsız |
| `oyun/sezon.js` | Fikstür, puan durumu, eleme, maçlar arası durum |
| `oyun/yonetmen.js` | Maç sahnesinin akışı |
| `oyun/eleme.js` | Gerçek eleme grupları (üretilen dosya) |
| `oyun/kariyer.js` | Kariyer kuralları, ekrandan bağımsız |
| `oyun/kurgu.js` | 2027-2036 kurgu dünyası, ekrandan bağımsız |
| `oyun/hayal.js`, `hoca.js` | Hayal kadrosu, hoca profili |
| `oyun/antrenman.js` | Çalışma programları ve gelişme, ekrandan bağımsız |
| `oyun/kulup.js`, `oyun/kulup/<LİG>.js` | Kulüp sayfası ve verisi: hocalar, kupalar, stat, kuruluş |
| `oyun/kariyer_ekran.js` | Kariyer ekranları |
| `oyun/kupa.js` | Kupa ve lig ekranları, ortak merkez ekranı, kayıt |
| `oyun/ayar.js` | Ayarlar: ses, dil, grafik, maç seçenekleri |
| `oyun/secme.js` | Ana ekran ve kadro seçme |
| `oyun/oyun.js` | Maç ekranı ve ortak yardımcılar |
| `oyun/kadro/`, `havuz/`, `sezon/`, `kart/` | Hazırlanmış oyuncu verisi |

Kayıtlar tarayıcıda durur: `lfs-kar` kariyer, `lfs-bas` başarımlar, `lfs-lig` lig, `lfs-kupa` kupa, `lfs-muze` müze.

## Kariyerin günleri
- `oyun/gun.js`, durum `K.gm` (`b` önceki maç, `d` sıradaki maç, `g` bugün) ve `K.tkB` (günü gelmemiş teklifler). `GUN.kur` masaya her dönüşte çağrılır, maç değişince yeni aralık kurar. Maça gitmeden hafta geçiren her düğme önce `GUN.son` çağırır.
- Lig haftaları ağustos ile mayıs (tek takvim yılında oynanan liglerde mart ile aralık) arasına yayılır, kupa maçı lig maçından önceki çarşambadır.
- Masa: takvim şeridi (`gunSerit`), sıradaki maç, kutular (`gunKutular`: kadro, antrenman, transfer, fikstür, puan durumu, kulüp).

## Futbolcu kariyeri
- Seçim: adıyla arama (`oyun/isim/`, `araclar/isim_uret.js` üretir) ya da ülke, lig, sezon, takım, futbolcu. Her takımda oynamış gerçek futbolcular seçilebilir.
- Hafta: gündüzü kulüp belirler, yedi akşamı oyuncu planlar (erken yat, özel çalışma, maç analizi, fizyoterapi, aile, gece hayatı, sponsor çekimi, yurt dışında dil dersi). Her akşamın enerjiye etkisi görünür.
- Masa: sıradaki maç ve kadrodaki yeri, haftalık plan, durum çubukları, gelişim eğrisi, haberler. Karar bekleyen olay, röportaj ya da sponsor teklifi maçtan önce cevaplanır. Cevapların sonucu o anki duruma göre değişir.
- Sekmeler: Gelişim (özellikler, krampon, özel ekip), Hayat (yaşam düzeyi, harcamalar, hocayla konuşma), Para (yıllık hesap, sözleşme, menajer, sponsor, yatırım), Takım, Kariyer.
- Sezon sonu: özet ve ödüller, varsa milli takımla turnuva, sonra yaz. Yazın teklif, pazarlık, kiralık ve kulüpte kalma seçenekleri vardır. Veri bitince kurgu yıllar sürer.
- Bitiş: yaş ilerleyip güç düşünce ya da 30 yaşından sonra isteyince. Veda ekranı kariyeri gerçeğiyle karşılaştırır.
