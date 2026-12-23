'use strict';
/* Basın toplantısı: maçtan sonra duruma uyan bir soru gelir, cevap takımın moralini, taraftarı ve yönetimi etkiler. Cevap vermek zorunlu değildir.
   Etkiler: m takım morali, o adı geçen oyuncunun morali, t taraftar, g yönetim güveni, i itibar, v sezon sonunda bakılan söz, id sıradaki maçta sınanan iddia */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js');
/* kos: sorunun koşulu (x: durum). on: önemli, araya daha az hafta girer. ad: oyuncu adı döndürür */
const SORU = {
  acilis: { s: 'Yeni sezon başlıyor. Hedefiniz ne?', c: [['Şampiyonluktan başka bir şey düşünmüyoruz.', { t: 6, m: 3, v: 1 }, 'Manşetler senin. Bu sözü sezon sonunda hatırlayacaklar.'], ['Yönetimin koyduğu hedefi tutturacağız.', { g: 4 }, 'Yönetim sözlerini beğendi.'], ['Maç maç bakacağız, önce çalışmamız gerek.', { m: 3 }, 'Oyuncuların üstünde baskı hissetmedi.']] },
  farkyen: { on: 1, kos: x => x.f <= -3, s: x => `${x.r} karşısında ağır bir yenilgi aldınız. Taraftara ne diyeceksiniz?`, c: [['Sorumluluk bende, oyuncularıma dokunmayın.', { m: 7, g: -3 }, 'Soyunma odası arkanda durdu.'], ['Bazı oyuncular formanın hakkını vermedi.', { m: -7, t: 5 }, 'Taraftar hak verdi ama oyuncuların kırıldı.'], ['Hakem kararları maçı bizden aldı.', { t: 2, g: -3 }, 'Yönetim bahane bulduğunu düşünüyor.']] },
  sasirt: { on: 1, kos: x => x.f < 0 && x.bek > .4, s: x => `Herkes sizi favori görüyordu. ${x.r} takımına nasıl yenildiniz?`, c: [['Rakibi hafife aldık, bir daha olmayacak.', { t: 3, m: -2 }, 'Dürüst cevabın takdir gördü, oyuncular mesajı aldı.'], ['Yanlış plan yaptım, hata benim.', { m: 5, g: -3 }, 'Oyuncuların onları koruduğunu gördü.'], ['Futbolda böyle günler olur.', { t: -4, m: 1 }, 'Taraftar bu rahatlığı sevmedi.']] },
  seriyen: { on: 1, kos: x => x.seri.slice(-3) === 'MMM', s: 'Üç maçtır kaybediyorsunuz. Koltuğunuz sallanıyor mu?', c: [['Toparlanacağız, bunun planı hazır.', { g: 4, m: 2 }, 'Yönetim biraz daha sabredecek.'], ['Baskıyı ben taşırım, oyuncular rahat olsun.', { m: 7 }, 'Takım rahatladı.'], ['Transferde yeterince desteklenmedim.', { g: -9, t: 4 }, 'Taraftar hak verdi, yönetim çok kızdı.']] },
  farkgal: { kos: x => x.f >= 3, s: x => `${x.r} karşısında gol yağdırdınız. Bu bir gözdağı mı?`, c: [['Bu takımı kimse durduramaz.', { t: 5, m: 4, id: 1 }, 'Taraftar coştu. Sıradaki maçta puan kaybedersen yüzüne vururlar.'], ['Övgü oyuncularımın.', { m: 5 }, 'Oyuncuların gururlandı.'], ['Ayaklarımız yere basacak.', { g: 3 }, 'Yönetim ağırbaşlılığını beğendi.']] },
  surpriz: { kos: x => x.f > 0 && x.bek < -.3, s: x => `${x.r} sizden güçlü görülüyordu. Nasıl kazandınız?`, c: [['Maç planımız kusursuz işledi.', { i: 1, m: 1 }, 'Adın taktik ustası olarak geçiyor.'], ['Oyuncularım yüreğini koydu.', { m: 6 }, 'Takımın özgüveni yükseldi.'], ['Taraftarımız on ikinci oyuncuydu.', { t: 6 }, 'Tribünler seni bağrına bastı.']] },
  serigal: { kos: x => x.seri.slice(-4) === 'GGGG' && x.s <= 4, s: 'Dört maçtır kazanıyorsunuz. Şampiyonluktan söz edebilir miyiz?', c: [['Neden olmasın? Bu takım başarır.', { t: 5, m: 4, id: 1 }, 'Şehirde hava değişti. Sıradaki maçta puan kaybedersen hatırlatırlar.'], ['Daha çok erken.', { g: 3 }, 'Yönetim soğukkanlılığını beğendi.'], ['Biz yalnızca sıradaki maça bakıyoruz.', { m: 3 }, 'Takım işine odaklandı.']] },
  mutsuz: { on: 1, ad: x => x.K.P.find(p => p.mut), s: x => `${x.p.ad} takımdan ayrılmak istiyor deniyor. Doğru mu?`, c: [['Onsuz bir takım düşünmüyorum.', { o: 14 }, 'Sözlerin hoşuna gitti.'], ['Gitmek isteyeni tutmam.', { o: -15, m: 3 }, 'Takım arkadaşları seni haklı buldu, o ise kırıldı.'], ['Bu konuyu aramızda konuşuruz.', { o: 4, g: 1 }, 'Konu fazla büyümedi.']] },
  golcu: { ad: x => x.gol, s: x => `${x.p.ad} gollerini sıralıyor. Onu nasıl anlatırsınız?`, c: [['Şu an ligin en iyisi.', { o: 12, m: -1 }, 'Göklere uçtu.'], ['Takım arkadaşları olmadan bu goller gelmezdi.', { m: 4 }, 'Bütün takım kendini değerli hissetti.'], ['Daha iyisini yapabilir, çalışması gerek.', { o: -4, gp: .5 }, 'Biraz bozuldu ama antrenmanlara asıldı.']] },
  ara: { kos: x => KY.donem(x.K) === 'kis', s: 'Ara transfer dönemi açıldı. Takviye yapacak mısınız?', c: [['Kadroma güveniyorum.', { m: 6 }, 'Oyuncuların güvenini hissetti.'], ['Takviye şart, eksiklerimiz ortada.', { t: 4, m: -4 }, 'Taraftar heyecanlandı, bazı oyuncular alındı.'], ['Fırsat çıkarsa değerlendiririz.', { g: 2 }, 'Yönetim temkinli davranmanı beğendi.']] },
  soylenti: { on: 1, kos: x => x.K.isT.length > 0, s: x => `Adınız ${x.K.isT[0].u} ile anılıyor. Gidiyor musunuz?`, c: [['Ben bu kulübün hocasıyım, buradayım.', { t: 7, g: 4, sd: 1 }, 'Taraftar adını haykırdı. Yazın gidersen itibarın zedelenir.'], ['Futbolda geleceği kimse bilemez.', { t: -6, g: -3, i: 1 }, 'Başka kulüpler dikkat kesildi, taraftar soğudu.'], ['Bu konuda yorum yapmayacağım.', {}, 'Söylenti bir süre daha konuşuldu.']] },
  lider: { kos: x => x.s === 1 && x.or > .6, s: 'Zirvedesiniz. Baskı hissediyor musunuz?', c: [['Baskı değil, keyif bu.', { m: 4, t: 2 }, 'Takım gülümseyerek sahaya çıkıyor.'], ['Kupayı şimdiden müzeye koyabilirsiniz.', { t: 7, id: 1 }, 'Taraftar bayıldı. Sıradaki maçta puan kaybedersen çok konuşulur.'], ['Daha hiçbir şey kazanmadık.', { g: 3, m: 1 }, 'Yönetim ciddiyetini beğendi.']] },
  dusme: { on: 1, kos: x => x.s > x.n - KY.dusen(x.n) && x.or > .4, s: 'Küme düşme hattındasınız. Bu takım kurtulur mu?', c: [['Kurtulacağız, söz veriyorum.', { t: 6, m: 3, v: 2 }, 'Taraftar sözüne tutundu.'], ['Her maç bizim için final.', { m: 6 }, 'Takım kenetlendi.'], ['Bu kadroyla işimiz zor.', { m: -7, g: -3 }, 'Oyuncuların bunu unutmayacak.']] },
  tepki: { kos: x => x.K.tar < 32, s: 'Tribünler sizi protesto ediyor. Ne söylemek istersiniz?', c: [['Haklılar. Onları gururlandıracağız.', { t: 8, m: -1 }, 'Öfke biraz yatıştı.'], ['Destek olmayacaksa gelmesinler.', { t: -10, m: 5 }, 'Oyuncular sevindi, tribünler çıldırdı.'], ['Ben işime bakarım.', { t: -2, g: 2 }, 'Kimse tatmin olmadı.']] },
  ustun: { kos: x => x.or > .45 && x.or < .8 && x.s <= x.K.hedef - 3, s: 'Kimsenin beklemediği bir yerdesiniz. Hedef büyüdü mü?', c: [['Evet, artık daha yukarıya bakıyoruz.', { t: 6, m: 2, id: 1 }, 'Taraftar hayal kurmaya başladı.'], ['Hedefimiz aynı, gerisi bonus.', { g: 3, m: 2 }, 'Herkes rahat.'], ['Bu, oyuncularımın başarısı.', { m: 5 }, 'Oyuncuların gururlandı.']] },
};
const kis = KY.kis;
/* Son lig maçından sonraki durum */
function durum(K) {
  const c = K.c, h = c.i - 1, m = h >= 0 && c.tur[h].m.filter(x => x[0] === 0 || x[1] === 0).pop(), T = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), s = T.findIndex(x => x.i === 0), x = { K, n: c.takimlar.length, s: s + 1, seri: T[s].f.join(''), or: c.i / c.tur.length, f: 0, bek: 0, r: '' };
  if (m && m[2]) { const ev = m[0] === 0, r = c.takimlar[ev ? m[1] : m[0]]; x.f = (m[2][0] - m[2][1]) * (ev ? 1 : -1); x.r = r.ad; x.bek = kis((c.takimlar[0].guc - r.guc) * .035 + (ev ? .12 : -.12), -.9, .9); }
  const t = c.takimlar[0], b = t.L.map((o, i) => ({ id: o[10], g: t.d[i].st ? 0 : t.d[i].g })).sort((p, q) => q.g - p.g)[0]; const og = K.bgol; x.gol = b && b.g >= 7 && !(og && og.id === b.id && og.g >= b.g) ? K.P.find(p => p.id === b.id) : null; K.bgol = b ? { id: b.id, g: b.g } : null; return x;   // gol atmadığı hafta golcülüğü sorulmaz
}
/* Her haftadan sonra: önceki iddia sınanır, zamanı geldiyse yeni soru seçilir */
function sor(K) {
  const c = K.c, x = durum(K); K.bq = null; K.bson = null; K.bs ??= []; if (K.iddia) { K.iddia = 0; if (x.f <= 0) { KY.tarOyna(K, x.f ? -7 : -4, 'Büyük konuştuğun için seninle dalga geçiyorlar.'); K.bson = { t: 'Geçen haftaki iddian boşa çıktı.', e: ['taraftar kızdı'] }; } }
  if (K.y === K.bas && c.i === 1 && !K.kov) { K.bh = 1; return K.bq = { k: 'acilis' }; }   // ilk hafta yalnızca sponsor sorulur, basın bir hafta bekler
  if (c.bitti || K.kov) return null; const ara = c.i - (K.bh ?? -9);
  for (const k in SORU) { const q = SORU[k]; if (k === 'acilis' || K.bs.includes(k) || ara < (q.on ? 3 : 5)) continue; x.p = q.ad ? q.ad(x) : null; if (q.ad ? !x.p : !q.kos(x)) continue; K.bq = { k, r: x.r, p: x.p ? x.p.id : 0 }; K.bs.push(k); K.bh = c.i; return K.bq; } return null;
}
/* Ekrandaki soru: { s, c: [cevap] } */
function oku(K) { const b = K.bq, q = b && SORU[b.k]; if (!q) return null; const p = b.p ? K.P.find(x => x.id === b.p) : null; if (b.p && !p || b.k === 'soylenti' && !K.isT.length) return K.bq = null; return { s: typeof q.s === 'function' ? q.s({ r: b.r, p, K }) : q.s, c: q.c.map(x => x[0]) }; }
const YAZ = [['m', 'takım morali'], ['o', 'oyuncunun morali'], ['t', 'taraftar'], ['g', 'yönetim'], ['i', 'itibarın']];
function yanit(K, i) {
  const b = K.bq, [, f, son] = SORU[b.k].c[i], t = K.c.takimlar[0], e = YAZ.filter(([a]) => f[a]).map(([a, y]) => `${y} ${f[a] > 0 ? '+' : ''}${f[a]}`); if (e[0]) e[0] = e[0][0].toLocaleUpperCase('tr') + e[0].slice(1);
  if (f.m) t.d.forEach(d => { if (!d.st) d.m = kis(d.m + f.m, 15, 92); }); if (f.o) KY.moralOyna(K, b.p, f.o); if (f.t) KY.tarOyna(K, f.t); if (f.g) K.guven = kis(K.guven + f.g, 0, 100); if (f.i) KY.itb(K, f.i);
  if (f.gp) { const p = K.P.find(x => x.id === b.p); p.gp = (p.gp || 0) + f.gp; } if (f.v) K.vaat = f.v; if (f.id) K.iddia = 1; if (f.sd) K.sadik = 1; K.bq = null; K.bson = { t: son, e }; return K.bson;
}
const D = { SORU, sor, oku, yanit };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.BASIN = D;
})(typeof window !== 'undefined' ? window : globalThis);
