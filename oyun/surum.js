'use strict';
/* Oyunun sürümü ve yenilikleri, en yenisi başta. Siteye her yüklemede buraya bir satır eklenir: yeni bölümde ortadaki, küçük düzeltmede sondaki sayı artar. */
const SURUM = [
  ['0.17.0', '23.12.2026', ['Top artık kimse dokunmadan hareket etmiyor: sahipsiz topa oyuncu koşuyor, bloklanan şut savunmacıya çarpıyor, kale vuruşu ve korner için yeni top geliyor', 'Kaleyi karşısında gören oyuncu vuruyor, geri dönmüyor', 'Koşular doğallaştı: oyuncu hızlanırken ve dönerken yatıyor, topa bakıyor, geri geri ve yan adımla yer tutuyor', 'Canlı görünümde kamera daha yakın, ışık ve gölgeler yenilendi, top iki görünümde de daha belirgin', 'Şut, isabet ve direk sayısı gerçek maça yaklaştı', 'Maç özeti 3-4 dakikaya indi; geniş özet ve tüm maç üç noktanın altında']],
  ['0.16.0', '22.12.2026', ['Kaleyi gören oyuncu vuruyor, ceza sahasına girip geri dönmüyor; geriye pas ancak sıkışınca', 'Pas boştaki arkadaşa gidiyor, toplar düz yol alıyor, falso yalnızca bazı şutlarda ve frikiklerde', 'Zayıf pasörler pas hatası yapıyor', 'Forvet kaleciyi çalımlayıp boş kaleye atabiliyor, kaleci de çıkıp ayaklara kapanabiliyor', 'Kaleci golü daha doğal yiyor: geç kalıyor, yetişemiyor, üzülüyor']],
  ['0.15.0', '22.12.2026', ['Kaleci baştan yapıldı: yan adım atıyor, topun geldiği yere uçuyor, yakalıyor, çeliyor, topu elinde tutup elle oyuna sokuyor', 'Uzaktan ve çapraz şutlar daha isabetli ve falsolu, çapraz şut uzak köşeyi arıyor, sapma oyuncunun yeteneğine bağlı', 'Direkten ve üst direkten dönen toplar arttı, dönen topu tamamlamak mümkün', 'Taç sayısı yarıya indi, ortadaki pas artık taça gitmiyor']],
  ['0.14.2', '22.12.2026', ['Takımlar devre arasında ve uzatmalarda kale değiştiriyor']],
  ['0.14.1', '22.12.2026', ['Stoper ve bekler de arada adam geçebiliyor, çalımı zayıf oyuncu nadiren başarıyor']],
  ['0.14.0', '22.12.2026', ['Her futbolcu kendi yeteneğine göre karar veriyor: çalımcı adam geçiyor, frikik ustası frikikte tehlikeli, iyi kafacı daha çok kafa golü atıyor', 'Kaleyi gören oyuncu şut çekiyor, boş yere geriye pas azaldı', 'Taç elden atılıyor, topu kullanacak oyuncu her zaman topun başında, frikikte baraj kuruluyor', 'Canlı görünümde gerçekçi yüzler, saç kesimleri ve sakal']],
  ['0.13.0', '22.12.2026', ['Canlı izle artık üç boyutlu: gerçek insan modeli, tribünler, kaleler ve gölgeler', 'Koşu, pas ve şut gerçek insanlardan kaydedilmiş hareketler', 'Televizyon yayını gibi kamera, golde yakın plan ve tekrar', 'Yeni gol sevinçleri, kaleci uçuşu, kayarak müdahale']],
  ['0.12.0', '22.12.2026', ['Maç görüntüsü baştan yazıldı: oyuncular topu sürüyor, pas ve şut kesintisiz akıyor', 'Kafa, vole ve röveşata yalnızca ceza sahasına yetişen oyuncudan geliyor', 'Canlı görünümde gol tekrarı, hakem, dalgalanan file, yeni ışık ve çim', 'Önemli anlara kesmeden bağlanıyor, gerekince yayın geçişi var', 'Milli takım elemeleri o yılın gerçek grubuyla oynanıyor']],
  ['0.11.0', '22.12.2026', ['Yardımcı antrenör: maçtan önce rapor ve plan önerir, maç içinde olanları anlatır', 'Kariyer merkezi yenilendi, sıradaki maç ve ligdeki yerin en üstte', 'Maç ekranı sadeleşti, şut ve topla oynama hep görünüyor', 'Sahada oyuncuların soyadı yazıyor', 'Sezon sonunda gerçek tarih ile senin tarihin yan yana']],
  ['0.10.0', '22.12.2026', ['Altyapı: her yaz kulübünden yeni gençler çıkar, oynattıkça büyürler', 'Tesisler: stat, altyapı ve antrenman tesisi geliştirilir', '22 başarım ve kariyer rekorları', 'Gol krallığı gerçeğe yaklaştı, orta saha ve kanatlar daha çok gol atıyor', 'Büyük kulüplerde para birikmesi ve itibarın hemen tavana çıkması düzeltildi', 'Milli maçtaki sakatlık ve yorgunluk kulübe de yansır']],
  ['0.9.0', '22.12.2026', ['Mutsuz oyuncular: oynamayan, az kazanan ya da gitmek isteyen oyuncu seninle konuşur', 'Verdiğin forma ve zam sözleri takip edilir', 'Sürüm numarası ve yenilikler listesi']],
  ['0.8.0', '22.12.2026', ['Çalışırken gelen iş teklifleri', 'Milli takım görevi: elemeler ve turnuvalar', 'Basın toplantıları']],
  ['0.7.0', '22.12.2026', ['Maç sırasındaki donmalar giderildi', 'Canlı izle: koşan futbolcular, röveşata, vole, kafa']],
  ['0.6.0', '22.12.2026', ['21 yeni lig', 'Almanya alt liglerinden yükselme', 'Açılış ekranı']],
  ['0.5.0', '22.12.2026', ['Kariyerde Şampiyonlar Ligi, UEFA Kupası ve yerel kupa', '5540 kulüp']],
  ['0.4.0', '22.12.2026', ['Kariyer modu: transfer, sözleşme, sponsor, antrenman, gözlemci, taraftar', 'Taktik dengesi']],
  ['0.3.0', '22.12.2026', ['Kupa ve lig modu', "1975'ten bugüne gerçek sezon seçimi"]],
  ['0.2.0', '22.12.2026', ['Kadro seçme: her bölge için 5 futbolcudan biri']],
  ['0.1.0', '22.12.2026', ['İlk oynanabilir sürüm: tek maç']],
];
const surumDugme = () => `<button class="srm" id="srm">Sürüm ${SURUM[0][0]}<span> Yenilikler</span></button>`;
function surumBagla(geri) {
  $('#srm').onclick = () => { kok.innerHTML = `<div class="sar gir"><div class="ust"><h1>Yenilikler</h1><button id="g">Geri</button></div>${SURUM.map(([n, t, L], i) => `<div class="pn"><h2>Sürüm ${n}${i ? '' : ' <span class="soluk">şu anki</span>'}</h2><p class="kck soluk">${t}</p><ul class="srl">${L.map(x => `<li>${e(x)}</li>`).join('')}</ul></div>`).join('')}</div>`; $('#g').onclick = geri; scrollTo(0, 0); };
}
