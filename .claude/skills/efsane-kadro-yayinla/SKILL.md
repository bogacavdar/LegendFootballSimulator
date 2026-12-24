---
name: efsane-kadro-yayinla
description: Legend Football Simulator'da biten bir geliştirmeyi GitHub'a yüklemek ve canlı siteyi kontrol etmek için kullan. Belgeleri de aynı yüklemede günceller.
---

# Yayınla

1. `efsane-kadro-dene` skill'indeki ilgili denemeleri yap. Hata varsa yükleme.
   `node araclar/denetim.js` her yüklemeden önce çalışır, "Denetim temiz." demeden yükleme.
   Oyuncu dosyaları (`oyun/sezon`, `kart`, `kimlik`, `havuz`, `avrupa`, `kadro`, `kulup`) değiştiyse `oyun/oyun.js` içindeki `VERI` sayısını artır. Yoksa oyunu daha önce açmış cihazlar sakladığı eski dosyayı kullanır; denetim bunu söyler.
   Sonra `oyun/surum.js` listesinin başına yeni sürümü ekle: yeni bölümde ortadaki, küçük düzeltmede sondaki sayı artar.
2. Belgeleri güncelle:
   - `DEVAM_NOTU.md`: nerede kaldık, sıradaki iş, bilinen sınırlar
   - `KARARLAR.md`: yeni karar varsa tarihiyle
   - `OYUN_TASARIMI.md`: oyunun çalışması değiştiyse
   - `README.md`: dosya ya da mod eklendiyse
3. `git status` ile değişenlere bak. Beklenmeyen dosya, kişisel bilgi, anahtar ya da yerel yol olmasın. Depo herkese açık.
4. Türkçe, kısa bir mesajla commit et ve `main` dalına gönder. Büyük veri değiştiyse gönderme birkaç dakika sürer, arka planda çalıştır. Zorla gönderme yapma.
5. Site birkaç dakika içinde güncellenir. https://bogacavdar.github.io/LegendFootballSimulator/ adresini aç, yeni özelliği gör ve konsolda hata olmadığını kontrol et.
6. Site güncellenince kullanıcıya her seferinde haber ver ve sitenin linkini mesaja yaz.
7. Neyin yüklendiğini ve neyin denenmediğini söyle.
