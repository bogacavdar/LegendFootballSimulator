# Legend Football Simulator: futbolcu verisi

1976'dan 2026'ya, yıl yıl puanlanmış futbolcular.

| | |
| --- | --- |
| Futbolcu | 253.712 (45.456'sı kadın futbolcu) |
| Oyuncu-yıl kartı | 2.941.857 |
| Turnuva | 97 (Dünya Kupası, Avrupa Şampiyonası, Copa América, Afrika, Asya, CONCACAF, Konfederasyonlar) |

## Dosyalar

- `veri/oyuncu_listesi.csv`: bütün oyuncular, tek satırda özet (Excel ile açılır)
- `veri/oyuncular/<doğum yılı>.json.gz`: tam kartlar
- `veri/turnuvalar.json`: turnuva → ülke → kadro. Örnek: `"2002 Dünya Kupası"` → `"Türkiye"`
- `veri/takimlar.json`: takım kimliği → ad, tür, ülke, lig
- `ayar/`: yıldızların elle girilen puanları. Aynı oyuncu için formülü ezer
- `araclar/`: veriyi indiren ve hesaplayan betikler

## Oyuncu kartı

- `ad`, `dog` (doğum yılı), `uyruk`, `mevki`, varsa `boy`, `lig` ve `turnuva`
- `kulup`, `milli`: `[takım kimliği, başlangıç, bitiş, maç, gol]`. Kaynakta olmayan değer `null`
- `yil`: her yıl için `[OVR, HIZ, SUT, PAS, DRI, DEF, FIZ]`. Kalecide `[OVR, UCM, ELT, AYK, REF, CIK, YER]`
- Mevkiler: `KL` kaleci, `STP` stoper, `BEK`, `DOS` defansif orta saha, `OS` orta saha, `OOS` ofansif orta saha, `KNT` kanat, `SF` santrfor
- `mevki_tahmin`: 1 = kaynakta yalnızca genel mevki var, 2 = kaynakta mevki yok, atandı
- `guven`: 4 = elle ayarlı, 3 = kulüp, yıl ve maç bilgisi var, 2 = maç yok, 1 = yıl yok, 0 = kulüp bilgisi yok

## Puanlar nasıl hesaplanıyor?

Overall ve özellikler **tahmindir, ölçüm değildir**. Zirve puanı; tanınırlık, milli maç, kulüplerin seviyesi, maç sayısı ve ödüllere göre, oyuncunun kendi kuşağı içindeki sırasından gelir. Yıllık puanı yaş, o yılki kulüp, gol oranı, ödüller ve turnuva kadrosunda olması değiştirir. Kaynak maç ve golü sezon sezon değil, kulüp dönemi toplamı olarak verir. Kadın futbolcular kendi aralarında sıralanır.

## Kaynak ve lisans

- Oyuncu, kulüp ve kariyer bilgileri: [Wikidata](https://www.wikidata.org), CC0
- Turnuva kadroları ve lig listeleri: İngilizce ve Türkçe [Vikipedi](https://en.wikipedia.org) katkıcıları, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Hazır oyun puanları (EA/FIFA vb.) kullanılmadı

## Oyun (ilk sürüm)

**[Tarayıcıda oyna](https://bogacavdar.github.io/LegendFootballSimulator/)** ya da `oyun/index.html` dosyasını aç. CM tarzı menajerlik: 1976'dan bugüne 82 turnuvadan gerçek milli takım kadroları. Kadroyu, dizilişi ve taktiği kurar, maçı toplarla izler, maç sırasında müdahale edersin. Yorgunluk, moral ve günün formu oyuncunun etkin gücünü değiştirir.

- `oyun/motor.js`: maç motoru (ekrandan bağımsız) · `oyun/oyun.js`: ekranlar · `araclar/oyun_verisi.py`: kadroları oyuna hazırlar
