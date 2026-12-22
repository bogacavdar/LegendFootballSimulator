# Devam notu

Son güncelleme: 22.12.2026. Yeni oturum önce bu dosyayı okur, iş bitince günceller.

## Şimdi neredeyiz

- Kariyerin 1. adımı bitti ve yüklendi: transfer, sözleşme, sponsor, ödüller, antrenman, gözlemci, taraftar, yönetim hedefi, kovulma ve yeni iş.
- Taktik dengesi ayarlandı: geride hücum, önde savunma işe yarıyor. Ölçüm `araclar/taktik_dene.js`.
- Kadro seçmeden bütçe kaldırıldı, istenen yılın gerçek kadrosuyla oynama eklendi. Eski bütçeli kayıtlar çalışmaya devam eder (`t.btc`).
- Ekransız uzun kariyerler ve telefon genişliğinde tarayıcı denemesi hatasız geçti.
- Gerçek telefonda deneme yapılmadı.

## Sıradaki iş: Avrupa kupaları ve yerel kupa

1. Bir önceki sezonun sırasına göre Şampiyonlar Ligi ve UEFA Kupası'na katılım
2. Altı lig dışından rakipler (örnek: Ajax, Porto, Benfica). Kadroları için veri gerekir
3. Lig haftalarının arasına kupa maçları. `oyun/sezon.js` içindeki kupa kodu temel alınabilir
4. Yerel kupa
5. Kupa ödülleri kasaya işlenir (`isle` fonksiyonu), itibarı, taraftarı ve sponsoru etkiler

## Sonraki adım

Çalışırken gelen iş teklifleri, milli takım, mutsuz oyuncular, basın.

## Bilinen sınırlar

- Büyük kulüpte harcamadan oynanırsa kasada çok para birikiyor.
- Büyük kulüple oynamak kolay, küçük kulüple zor.
- Bazı takım-sezonların kadrosu eksik (5.823'ün 35'i), onlar listelenmez.
- Golcüler gerçekten biraz fazla atıyor (sezonda 40 gol civarı).
- Telefonda gözlemci ekibinin ücret yazısı açılır listede kesik görünüyor, listeyi açınca tam okunuyor.
- Gerçekte altı lig dışına giden oyuncuda kulüp adı yerine "başka bir lige" yazar.

## Deneme

`efsane-kadro-dene` skill'inde. Yükleme: `efsane-kadro-yayinla`.
