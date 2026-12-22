# Devam notu

Son güncelleme: 22.12.2026. Yeni oturum önce bu dosyayı okur, iş bitince günceller.

## Şimdi neredeyiz

- Kariyerin 1. adımı bitti ve yüklendi: transfer, sözleşme, sponsor, ödüller, antrenman, gözlemci, taraftar, yönetim hedefi, kovulma ve yeni iş.
- Taktik dengesi ayarlandı: geride hücum, önde savunma işe yarıyor. Ölçüm `araclar/taktik_dene.js`.
- Kadro seçmeden bütçe kaldırıldı, istenen yılın gerçek kadrosuyla oynama eklendi. Eski bütçeli kayıtlar çalışmaya devam eder (`t.btc`).
- Şampiyonlar Ligi, UEFA Kupası ve yerel kupa kariyere eklendi (`oyun/kupalar.js`, `oyun/avrupa/`). Eski kariyer kayıtlarında kupalar bir sonraki sezon başlar.
- Ekransız uzun kariyerler ve telefon genişliğinde tarayıcı denemesi hatasız geçti.
- Gerçek telefonda deneme yapılmadı.

## Sıradaki iş: dünya verisinin kalan açığı

Oyundaki kulüp sayısı 2.771'den 5.409'a çıktı (147 ek ülke; Almanya 3. Ligi ve altı, İsviçre, İsveç, Yunanistan dahil). Sınır: her bölgede en az 3, toplam en az 30 futbolcu (`araclar/havuz_verisi.py`).

1. Bu ülkelerin sezon tabloları yok, bu yüzden ligleri oynanamıyor. `araclar/lig_sezon.py` yalnızca altı ligi okuyor
2. Sınırın altındaki küçük kulüplerin eksik oyuncuları

## Sonraki adım

Çalışırken gelen iş teklifleri, milli takım, mutsuz oyuncular, basın.

## Bilinen sınırlar

- Büyük kulüpte harcamadan oynanırsa kasada çok para birikiyor.
- Büyük kulüple oynamak kolay, küçük kulüple zor.
- Bazı takım-sezonların kadrosu eksik (5.823'ün 35'i), onlar listelenmez.
- Golcüler gerçekten biraz fazla atıyor (sezonda 40 gol civarı).
- Telefonda gözlemci ekibinin ücret yazısı açılır listede kesik görünüyor, listeyi açınca tam okunuyor.
- Gerçekte altı lig dışına giden oyuncuda kulüp adı yerine "başka bir lige" yazar.

- Avrupa kupalarında altı lig dışındaki katılımcılar gerçek liste değil, güce göre seçiliyor. Kupa Galipleri Kupası ve Konferans Ligi yok.

## Deneme

`efsane-kadro-dene` skill'inde. Yükleme: `efsane-kadro-yayinla`.
