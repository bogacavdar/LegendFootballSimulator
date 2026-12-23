---
name: efsane-kadro-ozellik
description: Legend Football Simulator'a yeni bir özellik eklerken ya da var olanı değiştirirken kullan. Basitlik ilkesini, kural ve ekran ayrımını ve kayıt uyumunu anlatır.
---

# Özellik ekle

1. `KARARLAR.md` ve `DEVAM_NOTU.md` dosyalarını oku. Onaylanmamış öneriyi onaysız yapma.
2. Özelliği tek dokunuşa indir. Sor: oyuncu bunu açıklama okumadan anlar mı? Var olan bir sekmeye sığar mı?
3. Kuralı `oyun/kariyer.js` ya da `oyun/sezon.js` içine yaz. Buralarda ekran kodu olmaz.
4. Ekranı `oyun/kariyer_ekran.js` ya da `oyun/kupa.js` içine yaz. Hazır parçalar: `secenek` (yan yana düğmeler), `kutu` (pencere), `mesaj`, `cubuk`.

## Dikkat

- **Para:** kasaya giren çıkan her şey `isle(K, 'başlık', tutar)` ile geçer. Yeni başlığı `karKulup` içindeki listeye de ekle. Tutarlar 2020 fiyatıyladır, ekranda `kp` ile yazılır.
- **Kayıt:** kariyer nesnesine yeni alan eklenirse varsayılanını `tamamla` içine yaz, yoksa eski kayıtlar bozulur.
- **Oyuncu satırı:** lig satırında 8 ve 9. sıralar motora aittir, kimlik 10, doğum yılı 11. sıradadır. Ham kadro satırını motora verirken ilk 6 alanı al.
- **Gerçek tarih:** oyuncunun dokunmadığı futbolcu gerçek kulübünde kalır. Dokunduğu futbolcu `K.dis` içinde tutulur.
- **Yazı:** kısa ve açık Türkçe. Oyuncuya teknik terim gösterme. Her yeni metnin İngilizcesini `araclar/ceviri/en.tsv` içine ekle, `kur.py` çalıştır.
