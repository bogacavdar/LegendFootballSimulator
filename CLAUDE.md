# Legend Football Simulator: Claude Code notu

Başlamadan önce oku: `DEVAM_NOTU.md` (nerede kaldık), `KARARLAR.md` (alınan kararlar), `OYUN_TASARIMI.md` (oyun nasıl çalışıyor).

- Her zaman Türkçe yaz. Oyun metinleri de Türkçedir.
- Oyun basit kalır: yeni özellik mümkünse yeni sekme açmadan, tek dokunuşluk seçimle eklenir.
- Gerçek tarih, oyuncu müdahale etmedikçe aynen işler.
- Düz HTML, CSS ve JavaScript. Derleme adımı ve dış kütüphane yok. Bütün betikler tek global alanı paylaşır, üst düzey adlar çakışmamalı.
- Kurallar ekrandan ayrı durur (`motor.js`, `sezon.js`, `kariyer.js`), böylece Node ile denenir.
- Hazır oyun puanı (EA/FIFA) kullanılmaz.
- Bu depo herkese açıktır. Kişisel bilgi, anahtar ya da yerel klasör yolu yazılmaz.
- Biten geliştirme denenir, belgeler güncellenir ve GitHub'a yüklenir. `main` dalına giden her şey siteyi de günceller.

Skill'ler `.claude/skills/` altında: `efsane-kadro-ozellik`, `efsane-kadro-dene`, `efsane-kadro-yayinla`, `efsane-kadro-veri`.
