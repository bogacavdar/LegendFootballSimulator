# Legend Football Simulator: futbolcu verisi

Futbolun ilk günlerinden 2026'ya, yıl yıl puanlanmış futbolcular.

| | |
| --- | --- |
| Futbolcu | 354.017 (49.619'u kadın futbolcu) |
| Oyuncu-yıl kartı | 4.361.189 |
| Turnuva | 97 (Dünya Kupası, Avrupa Şampiyonası, Copa América, Afrika, Asya, CONCACAF, Konfederasyonlar) |

## Dosyalar

- `veri/oyuncu_listesi.csv`: bütün oyuncular, tek satırda özet (Excel ile açılır)
- `veri/oyuncular/<doğum yılı>.json.gz`: tam kartlar
- `veri/turnuvalar.json`: turnuva → ülke → kadro. Örnek: `"2002 Dünya Kupası"` → `"Türkiye"`
- `veri/takimlar.json`: takım kimliği → ad, tür, ülke, lig
- `ayar/`: yıldızların elle girilen puanları. Aynı oyuncu için formülü ezer
- `araclar/`: veriyi indiren ve hesaplayan betikler

## Belgeler

- [KARARLAR.md](KARARLAR.md): alınan kararlar
- [OYUN_TASARIMI.md](OYUN_TASARIMI.md): oyun nasıl çalışıyor
- [DEVAM_NOTU.md](DEVAM_NOTU.md): nerede kaldık, sırada ne var
- [CLAUDE.md](CLAUDE.md) ve `.claude/skills/`: Claude Code için çalışma notları

## Oyuncu kartı

- `ad`, `dog` (doğum yılı), `uyruk`, `mevki`, varsa `boy`, `lig` ve `turnuva`
- `kulup`, `milli`: `[takım kimliği, başlangıç, bitiş, maç, gol]`. Kaynakta olmayan değer `null`
- `yil`: her yıl için `[OVR, HIZ, SUT, PAS, DRI, DEF, FIZ]`. Kalecide `[OVR, UCM, ELT, AYK, REF, CIK, YER]`
- Mevkiler: `KL` kaleci, `STP` stoper, `BEK`, `DOS` defansif orta saha, `OS` orta saha, `OOS` ofansif orta saha, `KNT` kanat, `SF` santrfor
- `sezon`: varsa sezon sezon `[başlangıç yılı, bölünmüş sezon mu (2001-02 gibi), takım, lig maçı, lig golü, toplam maç, toplam gol, asist]`
- `dog_tahmin`: 1 = doğum yılı kaynakta yok, ilk kulüp yılından tahmin edildi
- `mevki_tahmin`: 1 = kaynakta yalnızca genel mevki var, 2 = kaynakta mevki yok, atandı
- `guven`: 4 = elle ayarlı, 3 = kulüp, yıl ve maç bilgisi var, 2 = maç yok, 1 = yıl yok, 0 = kulüp bilgisi yok

## Puanlar nasıl hesaplanıyor?

Overall ve özellikler **tahmindir, ölçüm değildir**. Zirve puanı; tanınırlık, milli maç, kulüplerin seviyesi, maç sayısı ve ödüllere göre, oyuncunun kendi kuşağı içindeki sırasından gelir. Yıllık puanı yaş, o yılki kulüp, gol oranı, ödüller ve turnuva kadrosunda olması değiştirir. Sezon tablosu olan yaklaşık 56 bin oyuncuda o yıl gerçekten oynadığı maç ve attığı gol, ötekilerde kulüp dönemi toplamları kullanılır. Son adımda her sezon ayrıca ölçülür (`araclar/form.py`, sonucu `veri/form.json.gz`): oyuncunun golü, oynadığı maç ve takımının ligdeki sırası, gücüne göre beklenenle karşılaştırılır ve puanı iki yöne de değiştirir. 1925'ten önce doğanların puanı biraz düşürülür. Kadın futbolcular kendi aralarında sıralanır.

## Kaynak ve lisans

- Milli takım eleme grupları: [international_results](https://github.com/martj42/international_results), CC0
- Üç boyutlu maç: [three.js](https://threejs.org) (MIT), [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) hareketleri (MIT), [CMU hareket kayıtları](http://mocap.cs.cmu.edu), MakeHuman gövdesi (CC0). Ayrıntı `oyun/uc/LISANSLAR.txt`
- Kimlik, kulüp ve kariyer bilgileri: [Wikidata](https://www.wikidata.org), CC0
- Mevki, boy, kulüp ve milli takım dönemleri, sezon tabloları, turnuva kadroları: İngilizce, Türkçe ve öteki dillerdeki [Vikipedi](https://www.wikipedia.org) katkıcıları, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Bilgiler sayfalardan ayıklandı ve değiştirildi. Bu yüzden `veri/`, `oyun/kadro/`, `oyun/havuz/`, `oyun/sezon/` ve `oyun/kart/` klasörleri de CC BY-SA 4.0 ile paylaşılır
- Eski Türkiye Ligi maçlarında kimin oynadığı: [Maç Anıları](https://www.macanilari.com) ve [TFF](https://www.tff.org) maç kadroları. Yalnızca ad, takım, maç sayısı ve gol bilgisi alındı (`veri/mac_kadro.json`)
- 2026-27 kadroları ve forma numaraları: İngilizce [Vikipedi](https://www.wikipedia.org) kulüp sayfalarındaki güncel kadrolar (CC BY-SA 4.0), özeti `veri/guncel_kadro.json`. Yenilemek için: `python araclar/guncel_cek.py kulup`, `kisi`, `takim`, sonra `python araclar/guncel_kadro.py` ve `sh araclar/veri_yenile.sh`; denetim `node araclar/guncel_dene.js`
- Kulüp sayfaları (teknik direktörler, kupalar, stat, şehir, kuruluş): İngilizce [Vikipedi](https://www.wikipedia.org) (CC BY-SA 4.0) ve [Wikidata](https://www.wikidata.org) (CC0). `oyun/kulup/` da CC BY-SA 4.0 ile paylaşılır
- Kulüplerin ve milli takımların yıl yıl forma renkleri: İngilizce [Vikipedi](https://www.wikipedia.org) sezon, kulüp ve turnuva sayfaları (CC BY-SA 4.0). Yalnızca renkler kullanıldı, arma ve sponsor yok.
- Kaydı bulunamayan yerlerdeki "tamamlama oyuncuları" gerçek kişi değildir, kartlarında yazar
- Hazır oyun puanları (EA/FIFA vb.) kullanılmadı
- Maç spikeri: [ElevenLabs](https://elevenlabs.io) konuşma modeli (eleven_v4_turbo), hazır ses "Daniel", ücretli abonelikle üretildi. Cümleler ve üretim: araclar/spiker_uret.ps1

## Oyun

**[Tarayıcıda oyna](https://bogacavdar.github.io/LegendFootballSimulator/)** ya da `oyun/index.html` dosyasını aç. CM tarzı menajerlik: 1975'ten bugüne 83 turnuvadan gerçek milli takım kadroları. Kadroyu, dizilişi ve taktiği kurar, maçı toplarla izler, maç sırasında müdahale edersin. 

Kupa ve lig: gruplar + eleme turları ya da tam / yarım sezon. Rakiplerin maçları da aynı motorla oynanır; yorgunluk, moral, kart cezası ve sakatlık maçtan maça taşınır, ilerleme tarayıcıda saklanır. Kurallar `oyun/sezon.js`, ekranlar `oyun/kupa.js`, ekransız deneme `node araclar/sezon_dene.js`.

Takım kurma: kulüp ya da milli takım seçilir. Ya her bölge için şansına çıkan 5 futbolcudan biri seçilir (bütçe yok) ya da o takımın istenen bir yılının gerçek kadrosuyla oynanır. Birlikte oynanmış yıllar uyum verir: o takımda birlikte oynamış futbolcular sahada yan yana gelince özellikleri artar (en çok %10). Denge ölçümü: `node araclar/denge.js Galatasaray 6`.

Kariyer kupaları: Şampiyonlar Ligi, UEFA Kupası ve yerel kupa `oyun/kupalar.js` içinde. Altı lig dışındaki 110 kadar Avrupa kulübünün yıl yıl kadrosu `araclar/avrupa_verisi.py` ile üretilir (`oyun/avrupa/`).

Kariyer: yıl ve kulüp seçilir, sezonlar arka arkaya oynanır. Oyuncunun dokunmadığı her şey gerçek tarihe göre akar. Transfer, sözleşme, sponsor, antrenman, gözlemci ekibi, taraftar, yönetim hedefi ve kovulma vardır; bütçe kulübün son 10 yılına, ligin o dönemki zenginliğine ve yılın fiyatlarına bağlıdır. Kurallar `oyun/kariyer.js`, ekranlar `oyun/kariyer_ekran.js`, yıl yıl oyuncu puanları `oyun/kart/`. Ekransız deneme: `node araclar/kariyer_dene.js TR 1999 Galatasaray 5 aktif`.

Gerçek sezon: Türkiye, İngiltere, İspanya, İtalya, Almanya ve Fransa ligleri 1975-76'dan 2026-27'ye, ayrıca 21 lig daha (Hollanda, Portekiz, İsviçre, İsveç, Yunanistan, Brezilya, Almanya 2. ve 3. Lig...), o sezonun takımları ve kadrolarıyla. Sezon listeleri `araclar/lig_sezon.py` ile `veri/ligler.json` dosyasına alınır, kadroları `araclar/havuz_verisi.py` hazırlar. Kontrol: `node araclar/yil_dene.js TR-1999`. Oyunda 1975 öncesi yoktur; `veri/` klasöründe eski yıllar durur.

Kadro seçme modu: kulüp ya da milli takım, sonra diziliş seçilir; her bölge için o takımda o bölgede oynamış 5 futbolcudan biri alınır (11 + 5 yedek). Bilgisayara ya da aynı ekranda arkadaşına karşı. Havuzlar: `araclar/havuz_verisi.py`. 

Yorgunluk, moral ve günün formu oyuncunun etkin gücünü değiştirir.

- `oyun/motor.js`: maç motoru (ekrandan bağımsız) · `oyun/oyun.js`: ekranlar · `araclar/oyun_verisi.py`: kadroları oyuna hazırlar
