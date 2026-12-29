'use strict';
/* Oyuncu şikâyetleri: hakkı olduğu halde oynamayan, az kazanan ya da gitmek isteyen oyuncu odana gelir. Aynı anda tek oyuncu konuşur.
   K.dert: { id, tur: 'sure' | 'maas' | 'git', h: geldiği hafta }. Oyuncuda: yd üst üste oynamadığı hafta, mo oynadığı maç, sz verilen forma sözü { h: son hafta, o: söz anındaki maç }, kir kırgınlık, mz zam sözünün yılı, bv yazın bırakma sözü, iyi mutsuzken oynadığı maç */
(function (g) {
const M = g.MOTOR || require('./motor.js'), S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), kis = KY.kis;
const MRK_H = 8, MRK_M = 6;   // "takımı etrafında kuruyorum" sözü
const SOZ_H = 6, SOZ_M = 3;   // forma sözü: altı lig haftasında en az üç maç
const BEKLE = 5;   // cevap kaç hafta beklenir: bir ilerleme (beş hafta) kendi biter, konuşma onu yarıda kesmez
const guc = K => KY.guc11(K.P.map(p => KY.satir(p, K.y)));
const mor = (K, p, n) => KY.moralOyna(K, p.id, n), hep = (K, n) => KY.hepMoral(K, n);
const kus = (K, p, neden) => { p.mut = 1; p.iyi = 0; p.kir = 0; mor(K, p, 0); KY.haber(K, `${p.ad} mutsuz: ${neden}.`); };
const gonlu = (K, p) => { p.mut = 0; p.kir = 0; p.iyi = 0; };
/* ---- oyuncunun kayıtlı geçmişi ----
   p.iz: [[yıl, tür, ...]] yalnızca gerçekten olan yazılır. s şampiyonluk golü (rakip), f kupa finali golü (kupa), k gol kralı (gol), p kaptan olarak kupa kaldırdı, m şampiyon takımda oynadı (maç), c kazanılan kupada oynadı (maç), o düzenli oynadığı son sezon (maç), + tutulan forma sözü, - tutulmayan forma sözü, z tutulmayan zam sözü, e yazın bırakılmadığı kulüp */
function izYaz(K, p, t, x) { if (!p || p.krl) return; let L = p.iz || []; if (L.some(q => q[0] === K.y && q[1] === t)) return; if (t === 'o') L = L.filter(q => q[1] !== 'o'); L.push([K.y, t, x]); p.iz = L.slice(-8); }
/* Her lig haftasından sonra: şampiyonluğu getiren gol, kupa finalinin golü, sezon bitince gol krallığı ve oynanan maçlar */
function izHafta(K) {
  const c = K.c, bul = id => K.P.find(p => p.id === id), rak = (q, m) => (q.takimlar[m[0] === 0 ? m[1] : m[0]] || {}).ad;
  for (const q of K.kup || []) if (q.bitti && q.sampiyon === 0 && q.son && q.son[0] && q.son[0].kz) izYaz(K, bul(q.son[0].kz), 'f', q.ad);
  if (K.sgY !== K.y && c.i > c.tur.length * .5) { const T = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), pu = S.puanY(c), kal = {}; for (const t of c.tur) for (const m of t.m) if (!m[2]) { kal[m[0]] = (kal[m[0]] || 0) + 1; kal[m[1]] = (kal[m[1]] || 0) + 1; }
    if (c.bitti ? c.sampiyon === 0 : T[0].i === 0 && T.slice(1).every(x => x.p + pu * (kal[x.i] || 0) < T[0].p)) { K.sgY = K.y; const s = c.son && c.son[0], h = c.tur[c.i - 1]; if (s && s.kz && h && h.m.some(m => (m[0] === 0 || m[1] === 0) && m[0] === s.m[0] && m[1] === s.m[1])) izYaz(K, bul(s.kz), 's', rak(c, s.m)); } }
  if (c.bitti && K.izY !== K.y) { K.izY = K.y; const G = S.istatistik(c).gol, t = c.takimlar[0], N = c.tur.length; if (G[0] && G[0].ti === 0 && !(G[1] && G[1].g === G[0].g)) izYaz(K, K.P.find(p => p.ad === G[0].ad), 'k', G[0].g);
    for (const p of K.P) { const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st), o = i < 0 ? 0 : t.d[i].o; if (c.sampiyon === 0 && o >= N * .4) izYaz(K, p, 'm', o); if (o >= N * .6) izYaz(K, p, 'o', o); } }
}
/* Kazanılan kupada maçların en az %40'ında oynayanlar. Yaz istekleri kurulurken bakılır: final ligden sonra oynanmış olabilir */
function izKupa(K) { const t = K.c.takimlar[0]; for (const q of K.kup || []) if (q.bitti && q.sampiyon === 0 && q.kod !== 'sk') { const N = q.tur.reduce((a, x) => a + x.m.filter(m => m[2] && (m[0] === 0 || m[1] === 0)).length, 0); for (const p of K.P) { const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st), x = i >= 0 && (t.d[i].kx || {})[q.ad]; if (x && x.o >= N * .4) izYaz(K, p, 'c', x.o); } } }
/* Konuşmada anılabilecek geçmiş, en önemlisi başta: { k: tür, z: ne zaman, x: ayrıntı }. y: konuşulan sezon */
function gecmis(K, p, y = K.y) {
  const zm = q => q === y ? 'Bu sezon' : q === y - 1 ? 'Geçen sezon' : `${S.sezonAd(q, K.l)} sezonunda`, R = []; for (const [q, t, x] of (p.iz || []).slice().reverse()) if (!R.some(r => r.k === t) && (t !== 'o' && t !== 'e' || q === (t === 'o' ? y - 1 : y))) R.push({ k: t, z: zm(q), x: t === 's' || t === 'e' ? S.kulAd(x, q) : x });
  const gc = (K.gecmis || [])[0]; if (gc && gc.y === y - 1 && gc.klp === K.klp && gc.g === p.ad && gc.gs > 4 && ['SF', 'KNT', 'OOS'].includes(p.mv[0])) R.push({ k: 'g', z: 'Geçen sezon', x: gc.gs }); if (p.pot && !p.esk) R.push({ k: 'a', z: '' }); const n = y - p.gel + (y > K.y ? 0 : 1); if (n > 2) R.push({ k: 'n', z: '', x: n });
  const SR = p.mut ? 'e-zsfkpmca+gno' : '-sfkpmce+zgaon'; return R.sort((a, b) => SR.indexOf(a.k) - SR.indexOf(b.k));
}
/* Bu oyuncuya bu konuda ne söylenecek: önce geçmişi, yoksa genel cümleler; genellerden bu kulüpte en uzun süredir söylenmeyen seçilir (K.dks: son söylenenler), yakında söylenmiş geçmiş türü de genele yer açar. Aynı cümle bir sezonda iki oyuncuya, sonraki sezonlarda aynı oyuncuya çıkmaz. TB: { tür: [cümle, seçenekler], 0: ..., 1: ... } */
/* Avrupa'da oynayan kulüpte söylenmeyen cümleler: büyük maç azlığı Şampiyonlar Ligi'nde, Avrupa isteği iki kupada da */
const AVRS = { g2: K => K.avr === 'cl', g7: K => K.avr };
function sec(K, p, tur, TB, y = K.y) {
  if (!K.dkl || K.dkl.y !== y) K.dkl = { y, L: [] }; const ad = v => tur + v.k, D_ = K.dks ||= [], son = v => D_.lastIndexOf(ad(v)), A = gecmis(K, p, y).filter(v => TB[v.k]), G = Object.keys(TB).filter(k => /^\d+$/.test(k) && !(AVRS[tur + k] || (() => 0))(K)).map(k => ({ k })).sort((a, b) => son(a) - son(b) || KY.zar(p.id, y, ad(a)) - KY.zar(p.id, y, ad(b))), yok = v => !K.dkl.L.includes(ad(v)), dedi = p.kn || [], yeni = v => yok(v) && !dedi.includes(ad(v)), ay = D_.filter(k => k[0] === tur).slice(-5);
  const v = A.find(v => yeni(v) && !ay.includes(ad(v))) || G.find(yeni) || G.find(yok) || A.find(yok) || G[0] || A[0]; K.dkl.L.push(ad(v)); D_.push(ad(v)); if (D_.length > 60) D_.shift(); p.kn = [...dedi, ad(v)].slice(-8); return v;
}
/* Konu cevap beklerken kendiliğinden kapandı mı: mutsuz oyuncunun yüzü güldü, forma isteyen oynadı, zam isteyenin maaşı yükseldi. O zaman kart masadan sessizce kalkar */
const konuTur = (d, p) => d.tb || (d.tur === 'git' && p.mut ? 'mut' : d.tur), gecti = (K, d, p) => { const t = konuTur(d, p); return t === 'mut' ? !p.mut : t === 'sure' ? !p.yd : t === 'maas' ? KY.yeniMaas(K, p) <= p.maas : false; };
/* Mevkisinde kendinden zayıf biri ilk 11'de mi: 2 açıkça hakkı, 1 başa baş, 0 değil */
function hak(K, p) { const t = K.c.takimlar[0]; let e = 0; for (const i of t.ilk) { const o = t.L[i]; if (!o || o[10] === p.id || t.d[i].st || M.uyum(o[2][0], { mv: p.mv }) < .9) continue; const f = p.ov - o[4]; e = Math.max(e, f >= 1 ? 2 : f >= -1 ? 1 : 0); } return e; }
/* Oyuncuya "seni oynatacağım" denebilir mi: sağlam, cezasız ve ligde sözü tutacak kadar maç kalmış. Tutmuyorsa o konuşma açılmaz, ertelenir. o: { sk, cz } */
const oynayabilir = (K, o, n = 1) => !o.sk && !o.cz && K.c.tur.length - K.c.i >= n;
function hafta(K) {
  const c = K.c, t = c.takimlar[0], h = c.i; if (K.kov) { K.dert = null; return; } izHafta(K); const aday = [], b = guc(K);
  for (const p of K.P) {
    const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st); if (i < 0) continue; const d = t.d[i], mo = d.o + (d.ko || 0), oy = mo > (p.mo || 0); p.mo = mo; if (oy) p.yd = 0; else if (!d.sk && !d.cz) p.yd = (p.yd || 0) + 1;
    if (p.sz) { if (mo - p.sz.o >= (p.sz.n || SOZ_M)) { p.sz = null; p.kir = 0; mor(K, p, 12); izYaz(K, p, '+'); KY.haber(K, `${p.ad} sözünü tuttuğun için sana minnettar.`); KY.ani(K, `${p.ad} için verdiğin forma sözünü tuttun.`); } else if (d.sk) p.sz.h++; else if (h >= p.sz.h) { p.sz = null; mor(K, p, -20); hep(K, -3); izYaz(K, p, '-'); kus(K, p, 'forma sözünü tutmadın'); KY.ani(K, `${p.ad} için verdiğin forma sözünü tutamadın.`); } }
    if (p.mut) { mor(K, p, -1.5); if (oy && (p.iyi = (p.iyi || 0) + 1) >= 8 && !p.bv) { gonlu(K, p); mor(K, p, 13); KY.haber(K, `${p.ad} yeniden mutlu, oynadıkça yüzü güldü.`); } }
    if (p.sz || p.krl || p.id < 0 && !p.pot || h - (p.dh ?? -9) < 8) continue; const yas = KY.yasi(p.dog, K.y);
    if (p.mut) { if (!p.lis && !p.bv && h > 3 && oynayabilir(K, d, MRK_M)) aday.push([p, 'git', 3]); continue; }
    if (p.yd >= 4 && yas > 19 && !p.lis && oynayabilir(K, d, SOZ_M)) { const k = hak(K, p); if (k === 2 || k === 1 && p.yd >= 8) { aday.push([p, 'sure', 4]); continue; } }
    if (h > 5 && p.ov >= b && KY.maasN(K, p.ov) > p.maas * 1.4 && p.mz !== K.y && KY.zar(p.id, K.y, 'mz') < .5) aday.push([p, 'maas', 2]);
    else if (h > 7 && p.ov >= b + 5 && b < 82 && !p.bv && !p.lis && p.gs !== K.y && yas < 32 && KY.zar(p.id, K.y, 'gt') < .35 && oynayabilir(K, d, MRK_M)) aday.push([p, 'git', 1]);
  }
  if (K.dert) { const p = K.P.find(x => x.id === K.dert.id); if (p && gecti(K, K.dert, p)) { K.dert = null; return; } if (p && h - K.dert.h < BEKLE) return; if (p) { mor(K, p, -8); KY.haber(K, `${p.ad} onu dinlemediğin için kırıldı.`); p.kir = (p.kir || 0) + 1; if (p.kir > 1) kus(K, p, 'derdini dinlemedin'); } K.dert = null; }
  if (c.bitti || !aday.length || h - (K.dh ?? -9) < 3) return; aday.sort((x, y) => y[2] - x[2] || y[0].ov - x[0].ov); const [p, tur] = aday[0]; const tb = TXT[tur === 'git' && p.mut ? 'mut' : tur]; K.dert = { id: p.id, tur, h, tb: tur === 'git' && p.mut ? 'mut' : tur, v: sec(K, p, tb.k, tb.t) }; K.dh = p.dh = h; if (tur === 'git') { p.gs = K.y; p.dh = h + 4; }
}
/* Aynı konu, oyuncunun geçmişine göre başka cümleyle gelir. Üç seçeneğin anlamı hep aynıdır (yanit). k: kısa ad, n: açıklama, t: { geçmişin türü ya da sıra: [cümle(v, b), seçenekler] }; b: oynamadığı hafta ya da istenen maaş */
const ML = b => `Haklısın, yıllık ${b} olsun`;
const TXT = {
  sure: { k: 's', n: `Söz verirsen ${SOZ_H} hafta içinde ${SOZ_M} maçta oynatmalısın.`, t: {
    s: [(v, h) => `${v.z} ${v.x} maçında şampiyonluk golünü ben attım. Şimdi ${h} haftadır kenarda oturuyorum.`, ['O golü unutmadım, söz veriyorum oynayacaksın', 'O gol geride kaldı, formayı antrenmanda kazan', 'Burada sıran zor gelir, sana kulüp bulalım']],
    f: [(v, h) => `${v.z} kupa finalinde galibiyet golünü ben attım. ${h} haftadır sahada yokum.`, ['Büyük maçların oyuncususun, oynayacaksın', 'Final bitti, formayı antrenmanda kazan', 'Başka kulüpte daha çok oynarsın, bakalım']],
    k: [(v, h) => `${v.z} ${v.x} golle gol kralı oldum. ${h} haftadır neden kenardayım?`, ['Gollerine ihtiyacım var, söz, oynayacaksın', 'Eski goller yetmez, antrenmanda göster', 'İsteyen çok olur, sana kulüp bulalım']],
    p: [(v, h) => `${v.z} kupayı kaptan olarak ben kaldırdım. ${h} haftadır sahaya çıkmadım.`, ['Takımın sana ihtiyacı var, söz, oynayacaksın', 'Kaptan da formayı antrenmanda kazanır', 'Gitmek istersen sana kulüp bulalım']],
    '-': [(v, h) => `${v.z} oynayacağıma söz vermiştin, tutmadın. ${h} haftadır yine bekliyorum.`, ['Bu kez sözümü tutacağım, oynayacaksın', 'Söz vermiyorum, formayı antrenmanda kazan', 'Haklısın, sana oynayacağın bir kulüp bulalım']],
    '+': [(v, h) => `${v.z} bana verdiğin sözü tuttun, o yüzden yine sana geldim. ${h} haftadır oynamıyorum.`, ['Yine söz veriyorum, oynayacaksın', 'Bu kez söz yok, antrenmanda kazan', 'Açık konuşayım, sana kulüp bulsak iyi olur']],
    m: [(v, h) => `${v.z} şampiyon olurken ${v.x} maçta sahadaydım. ${h} haftadır seyirciyim.`, ['O takımın parçasıydın, yine oynayacaksın', 'Yeni sezon, yeni yarış. Antrenmanda kazan', 'Oynamak istiyorsan sana kulüp bulalım']],
    e: [(v, h) => `Yazın ${v.x} beni istedi, bırakmadın. ${h} haftadır da oynatmıyorsun.`, ['Seni oynatmak için tuttum, söz veriyorum', 'Tuttum ama formayı sen kazanacaksın', 'Haklısın, bu kez sana kulüp bulalım']],
    g: [(v, h) => `Geçen sezon ${v.x} golle takımın en golcüsüydüm. ${h} haftadır kenardayım.`, ['Yine gollerini istiyorum, oynayacaksın', 'O goller geçen yıldı, antrenmanda kazan', 'Golcü arayan kulüp çok, birini bulalım']],
    a: [(v, h) => `Bu kulübün altyapısından çıktım. ${h} haftadır arkadaşlarımı kenardan izliyorum.`, ['Sen bu kulübün çocuğusun, oynayacaksın', 'Altyapıdan çıkmak yetmez, antrenmanda kazan', 'Başka yerde oynayıp büyümen daha iyi olur']],
    o: [(v, h) => `Geçen sezon ${v.x} lig maçında oynadım. Şimdi ${h} haftadır sıram gelmiyor.`, ['Sıran gelecek, söz veriyorum', 'Rakiplerin öne geçti, antrenmanda geri kazan', 'Oynamak istiyorsan yeni bir kulüp bakalım']],
    n: [(v, h) => `${v.x} sezondur birlikte çalışıyoruz hocam. ${h} haftadır neden oynamadığımı bilmek istiyorum.`, ['Beni tanırsın, söz verdim mi oynarsın', 'Beni tanırsın, formayı çalışan alır', 'Belki de yeni bir kulübün zamanı geldi']],
    0: [(v, h) => `${h} haftadır oynamıyorum. Sahada benden iyi olduğunu düşünmüyorum.`, ['Söz veriyorum, oynayacaksın', 'Formayı antrenmanda kazanırsın', 'İstersen sana kulüp bulalım']],
    1: [(v, h) => `Hazırım ama adımı tahtada göremiyorum. ${h} hafta oldu.`, ['Yakında göreceksin, söz', 'Adını tahtaya sen yazdıracaksın, çalış', 'Adını başka bir tahtaya yazdıralım']],
    2: [(v, h) => `${h} haftadır yalnızca antrenman yapıyorum. Benim yerimde oynayandan geri değilim.`, ['Haklısın, sana maç vereceğim', 'Bunu bana antrenmanda kanıtla', 'Yerin burası değilse kulüp bakalım']],
    3: [(v, h) => `Oynamadıkça form tutamıyorum. ${h} haftadır bir dakika bile almadım.`, ['O dakikaları alacaksın, söz', 'Önce antrenmanda formunu göster', 'Dakika bulacağın bir kulüp arayalım']],
    4: [(v, h) => `${h} haftadır bekliyorum hocam. Bana ne düşündüğünü açıkça söyle.`, ['Sana güveniyorum, oynayacaksın', 'Daha iyisini görmem gerek', 'Seni düşünmüyorum, kulüp bulalım']],
    5: [(v, h) => `Maç günü forma giymeyi özledim. ${h} hafta uzun bir süre.`, ['Formanı hazırla, sıran geliyor', 'Özlüyorsan antrenmanda göster', 'O formayı başka yerde giyebilirsin']] } },
  maas: { k: 'm', n: 'Yaza bırakırsan sezon bitmeden sözleşmesini yenilemelisin.', t: {
    s: [v => `${v.z} ${v.x} maçında şampiyonluk golünü attım. Maaşım bunun çok altında.`, [b => `O golün karşılığı var, yıllık ${b} olsun`, 'Yazı bekle, o zaman konuşuruz', 'Sözleşmeni golden önce de biliyordun']],
    f: [v => `${v.z} kupa finalini benim golümle kazandık. Bunun karşılığını istiyorum.`, [b => `Hak ettin, yıllık ${b} olsun`, 'Sezon bitsin, masaya otururuz', 'Bir gol sözleşmeyi değiştirmez']],
    k: [v => `${v.z} ${v.x} golle gol kralı oldum. Gol kralı bu paraya oynamaz.`, [b => `Gol kralına yıllık ${b} yakışır`, 'Yazın konuşalım, sen gollerine bak', 'Sözleşmende gol krallığı yazmıyor']],
    p: [v => `${v.z} kupayı kaptan olarak ben kaldırdım. Maaşım bunu göstermiyor.`, [b => `Kaptanın hakkı, yıllık ${b} olsun`, 'Yaza kadar sabret, konuşacağız', 'Kaptan sözleşmesine de örnek olur']],
    m: [v => `${v.z} şampiyon olurken ${v.x} maç oynadım. Şampiyon takımın oyuncusu gibi kazanmak istiyorum.`, [b => `Doğru söylüyorsun, yıllık ${b} olsun`, 'Bu işi yaza bırakalım', 'Sözleşmen sürüyor, ona uy']],
    '+': [v => `${v.z} bana verdiğin sözü tuttun. Şimdi maaşım için de sözünü istiyorum.`, [b => `Söz değil imza: yıllık ${b}`, 'Söz veriyorum, yazın konuşuruz', 'Bu konuda söz veremem, sözleşmen var']],
    g: [v => `Geçen sezon ${v.x} golle takımın en golcüsüydüm. Zam istiyorum.`, [b => `Gollerinin karşılığı, yıllık ${b} olsun`, 'Gollerine devam et, yazın konuşuruz', 'Golcünün de sözleşmesi vardır']],
    a: [() => 'Altyapıdan çıktım ama maaşım hâlâ düşük. Benim gücümdekiler daha çok kazanıyor.', [b => `Artık büyüdün, yıllık ${b} olsun`, 'Acele etme, yazın konuşuruz', 'Kulübün sana verdiklerini unutma, sözleşmen var']],
    o: [v => `Geçen sezon ${v.x} lig maçında oynadım. Bu kadar oynayan biri daha çok kazanmalı.`, [b => `Emeğinin karşılığı, yıllık ${b} olsun`, 'Bu sezonu da oyna, yazın bakarız', 'Oynamak zaten işin, sözleşmen belli']],
    n: [v => `${v.x} sezondur seninleyim. Yeni gelenler benden çok kazanıyor olmasın?`, [b => `Sadakatin karşılığı, yıllık ${b} olsun`, 'Beni tanırsın, yazın çözeriz', 'Herkesin sözleşmesi kendine']],
    0: [() => 'Benim gücümdeki oyuncular çok daha fazla kazanıyor. Zam istiyorum.', [ML, 'Yaza kadar bekle, o zaman konuşuruz', 'Sözleşmen var, ona uy']],
    1: [() => 'Menajerim maaşımın düşük kaldığını söylüyor. Ben de aynı fikirdeyim.', [b => `Menajerine söyle, yıllık ${b} veriyorum`, 'Menajerin yazın gelsin, konuşalım', 'Menajerin sözleşmeyi bir daha okusun']],
    2: [() => 'Sahada verdiğimin karşılığını almıyorum. Yeni bir maaş istiyorum.', [b => `Tamam, yıllık ${b}`, 'Şimdi değil, yazın', 'Hayır, imzan duruyor']],
    3: [() => 'Bu takımın en iyilerindenim ama maaşım öyle değil.', [b => `Seni kırmam, yıllık ${b} olsun`, 'Sezon sonunu bekleyelim', 'Maaş konusu kapalı']],
    4: [() => 'Ailemi düşünmek zorundayım hocam. Sözleşmeme bir daha bakalım.', [b => `Baktım, yıllık ${b} uygun`, 'Yazın birlikte bakarız', 'Baktım, bir eksiği yok']],
    5: [() => 'İmza attığım günkü oyuncu değilim. Maaşım da öyle kalmasın.', [b => `Çok geliştin, yıllık ${b} olsun`, 'Böyle devam et, yazın konuşuruz', 'İmza attıysan sonuna kadar geçerli']],
    6: [() => 'Lafı uzatmayacağım hocam, zam istiyorum.', [b => `Ben de uzatmayayım: yıllık ${b}`, 'Kısa cevap: yazın', 'Kısa cevap: hayır']] } },
  git: { k: 'g', n: `Bırakma sözü verirsen yazın satış listesine girer. Takımı etrafında kuracağım dersen ${MRK_H} haftada ${MRK_M} maç bekler. Hedefin gerisindeyken buna inanması zordur.`, t: {
    s: [v => `${v.z} ${v.x} maçında şampiyonluk golünü attım. Artık daha büyük bir kulüpte oynamak istiyorum.`, ['O golün hatırına, yazın iyi teklif gelirse git', 'Yeni goller için takımı etrafında kuruyorum', 'O golü atan oyuncuyu bırakmam']],
    f: [v => `${v.z} kupa finalinde galibiyet golünü attım. Kendimi daha büyük bir kulüpte denemek istiyorum.`, ['Yazın iyi bir teklif gelirse önünü açarım', 'Sıradaki kupayı senin etrafında kazanacağız', 'Kupayı burada kazandın, burada kalıyorsun']],
    k: [v => `${v.z} ${v.x} golle gol kralı oldum. Daha büyük bir kulüpte oynama zamanım geldi.`, ['Hak ettin, yazın iyi teklife izin veririm', 'Hücumu senin üstüne kuruyorum, kal', 'Gol kralımı kimseye vermem']],
    p: [v => `${v.z} kupayı kaptan olarak kaldırdım. Burada yapacağımı yaptım, daha büyük bir kulüp istiyorum.`, ['Yazın iyi bir teklif gelirse elini sıkarım', 'Takımı kaptanının etrafında kuruyorum', 'Kaptan gemiyi bırakmaz']],
    m: [v => `${v.z} seninle şampiyon oldum. Şimdi daha büyük bir kulüpte denemek istiyorum.`, ['Yazın iyi teklif gelirse yolun açık', 'Yeni şampiyonluğu seninle kuracağım', 'Şampiyon kadroyu dağıtmam']],
    '+': [v => `${v.z} bana verdiğin sözü tuttun. Bir şey daha isteyeceğim: daha büyük bir kulübe gitmeme izin ver.`, ['Bu sözü de veriyorum, yazın iyi teklifle gidersin', 'Bir sözüm daha var: takım senin etrafında', 'Bu kez olmaz, kalıyorsun']],
    g: [v => `Geçen sezon ${v.x} golle takımın en golcüsüydüm. Daha büyük bir kulüpte de atarım.`, ['Yazın iyi bir teklif gelirse dene', 'Bütün toplar sana gelecek, kal', 'O goller bana lazım, gitmiyorsun']],
    a: [() => 'Bu kulübün altyapısından çıktım. Şimdi daha büyük bir kulüpte oynamak istiyorum.', ['Yazın iyi teklif gelirse seni gururla uğurlarım', 'Kendi çocuğumuzun etrafında takım kuruyorum', 'Daha buraya borcun var, kalıyorsun']],
    o: [v => `Geçen sezon ${v.x} lig maçında oynadım. Kendimi daha büyük bir kulübe hazır hissediyorum.`, ['Yazın iyi bir teklif gelirse konuşuruz, gidersin', 'Hazırsın, o yüzden takımı sana kuruyorum', 'Hazır oyuncumu satmam']],
    n: [v => `${v.x} sezondur seninle çalışıyorum. Bir kez de daha büyük bir kulüpte oynamak istiyorum.`, ['Emeğin var, yazın iyi teklife izin veririm', 'Bu işi seninle bitireceğim, takım senin', 'Onca yıldan sonra seni bırakmam']],
    0: [() => 'Daha büyük bir kulüpte oynamak istiyorum. Önümü açar mısın?', ['Yazın iyi bir teklif gelirse bırakırım', 'Bu takımı senin etrafında kuruyorum', 'Hiçbir yere gitmiyorsun']],
    1: [() => 'Kariyerimde bir basamak yukarı çıkmak istiyorum hocam. Burası bana küçük gelmeye başladı.', ['O basamağı yazın çıkarsın, iyi teklif gelirse', 'Kulübü seninle büyüteceğim, kal', 'Sözleşmen burada, sen de buradasın']],
    2: [() => 'Büyük maçlarda oynamak istiyorum. Burada o maçlar az.', ['Yazın büyük bir kulüp gelirse yolunu kesmem', 'O maçlara seninle çıkacağız, takım senin', 'Büyük maç istiyorsan burada kazan']],
    3: [() => 'Menajerimi arayanlar var hocam. Bu tren bir daha geçmeyebilir.', ['Yazın o tren yine gelirse binersin', 'Burada lokomotif sensin, takımı sana kuruyorum', 'O tren bu durakta durmuyor']],
    4: [() => 'Bazen düşünüyorum hocam: daha büyük bir takımda da oynayabilir miyim?', ['Yazın iyi bir teklif gelirse dener, görürsün', 'Oynarsın ama önce bu takımı seninle büyütelim', 'Oynarsın ama şimdi yerin burası']],
    5: [() => 'Burada herkesi çok seviyorum ama ben daha fazlasını istiyorum.', ['Anlıyorum, yazın iyi teklif gelirse gidersin', 'O fazlasını burada, seninle kuracağım', 'Sevdiğin yerde kal, satmıyorum']],
    6: [() => 'Futbolda ömür kısa hocam. En iyi yıllarımı büyük bir takımda geçirmek istiyorum.', ['Haklısın, yazın iyi teklife izin veririm', 'En iyi yıllarında takımı sana veriyorum', 'En iyi yılların bana lazım']],
    7: [() => 'Avrupa kupalarında kalıcı olan bir takımda oynamak istiyorum.', ['Yazın öyle bir takım gelirse konuşuruz', 'Oraya seninle gideceğiz, kadroyu sana göre kuruyorum', 'Avrupa istiyorsan bizi oraya taşı']] } },
  mut: { k: 'u', n: `Bırakma sözü verirsen yazın satış listesine girer. Takımı etrafında kuracağım dersen ${MRK_H} haftada ${MRK_M} maç bekler. Hedefin gerisindeyken buna inanması zordur.`, t: {
    e: [v => `Yazın ${v.x} beni istedi, gitmeme izin vermedin. Aklım hâlâ orada.`, ['Bu yaz iyi bir teklif gelirse bırakırım', 'Seni bırakmadım, takımı senin etrafında kuruyorum', 'O kapı kapandı, burada kalıyorsun']],
    '-': [v => `${v.z} oynayacağıma söz verdin, tutmadın. Artık gitmek istiyorum.`, ['Haklısın, yazın iyi teklif gelirse git', 'Bir şans daha ver, takım senin etrafında', 'Kızgınsın ama kalıyorsun']],
    z: [v => 'Zam için yazı bekle demiştin, yaz geçti. Ayrılmak istiyorum.', ['Yazın iyi bir teklif gelirse bırakırım', 'Yerin sağlam, takımı etrafında kuruyorum', 'Para için kimseyi bırakmam']],
    s: [v => `${v.z} ${v.x} maçında şampiyonluk golünü attım. Şimdi burada mutsuzum, gitmek istiyorum.`, ['O golü unutmam, yazın iyi teklifle gidersin', 'O günlere dönelim, takım senin etrafında', 'Taraftar o golü unutmadı, kalıyorsun']],
    k: [v => `${v.z} ${v.x} golle gol kralı oldum. Burada artık mutlu değilim.`, ['Yazın iyi bir teklif gelirse bırakırım, söz', 'Hücum yine senin üstüne kurulacak', 'Gol kralımı mutsuz da olsa satmam']],
    p: [v => `${v.z} bu takımla kupa kaldırdım, kaptandım. Şimdi ayrılmak istiyorum.`, ['Kaptana yakışır biçimde yazın gidersin', 'Takım yine senin etrafında kurulacak', 'Kaptan zor günde kalır']],
    m: [v => `${v.z} şampiyon olduk ama bugün burada mutlu değilim. Ayrılmak istiyorum.`, ['Yazın iyi teklif gelirse seni tutmam', 'O takımı senin etrafında yeniden kuruyorum', 'Şampiyonlar kaçmaz, kalıyorsun']],
    a: [() => 'Altyapıdan beri bu kulüpteyim ama mutlu değilim. Gitmek istiyorum.', ['Yazın iyi bir teklif gelirse yolun açık olsun', 'Burası senin evin, takım da senin olacak', 'Evden kaçılmaz, kalıyorsun']],
    n: [v => `${v.x} sezondur seninle çalışıyorum hocam. Artık burada mutlu değilim.`, ['Emeğine saygım var, yazın iyi teklifle git', 'Onca yıldan sonra takımı sana kuruyorum', 'Bu da geçer, kalıyorsun']],
    o: [v => `Geçen sezon ${v.x} lig maçında oynadım, bugün burada mutlu değilim. Ayrılmak istiyorum.`, ['Yazın iyi bir teklif gelirse seni bırakırım', 'Yine vazgeçilmezim olacaksın, kal', 'Sana ihtiyacım var, olmaz']],
    0: [() => 'Burada mutlu değilim, ayrılmak istiyorum.', ['Yazın iyi bir teklif gelirse bırakırım', 'Bu takımı senin etrafında kuruyorum', 'Hiçbir yere gitmiyorsun']],
    1: [() => 'Sabahları tesise gelmek istemiyorum hocam. Beni bırak.', ['Yaza kadar dayan, iyi teklif gelirse gidersin', 'Seni bu takımın merkezi yapacağım', 'İstesen de istemesen de buradasın']],
    2: [() => 'Yeni bir başlangıca ihtiyacım var. Burada olmuyor.', ['Yazın iyi bir teklifle yeniden başlarsın', 'Yeni başlangıcı burada, senin etrafında yapalım', 'Başlangıç da son da burada']],
    3: [() => 'Bunu söylemek kolay değil ama gitmek istiyorum.', ['Açık sözlüsün, yazın iyi teklife izin veririm', 'Kal, planımın merkezinde sen varsın', 'Dinledim, cevabım hayır']],
    4: [() => 'Uzun süre düşündüm hocam. Bu takımda yolun sonuna geldim.', ['Yolun açık, yazın iyi teklif gelirse gidersin', 'Bu yol daha yeni başlıyor, takım senin etrafında', 'Yolun sonunu sözleşmen belirler']],
    5: [() => 'Burada yüzüm gülmüyor. Transferime izin vermeni istiyorum.', ['Yazın iyi bir teklif gelirse izin veririm', 'Yüzünü güldüreceğim, takımı etrafında kuruyorum', 'İzin yok, işine bak']],
    6: [() => 'Soyunma odasında kendimi yabancı hissediyorum. Gitmem ikimiz için de iyi olur.', ['Olabilir, yazın iyi teklife bakarız', 'O soyunma odasının lideri sen olacaksın', 'Benim için iyi olmaz, kalıyorsun']],
    7: [() => 'Sana kızgın değilim ama başka bir forma giymek istiyorum.', ['Yazın iyi bir teklif gelirse giyersin', 'Bu formayı takımın yıldızı olarak giyeceksin', 'Bu formayı giymeye devam edeceksin']],
    8: [() => 'Aklım artık burada değil hocam. Ayrılmamın yolunu aç.', ['Yazın iyi teklif gelirse o yol açık', 'Aklını geri alacağım, planım senin üstüne', 'Yol kapalı, aklını maça ver']] } },
};
/* Ekrandaki konuşma: { p, s, c: [cevap], not } */
function oku(K) { const d = K.dert, p = d && K.P.find(x => x.id === d.id); if (!p || gecti(K, d, p)) { K.dert = null; return null; } const T = TXT[konuTur(d, p)], v = d.v || { k: 0 }, [f, c] = T.t[v.k] || T.t[0], b = d.tur === 'maas' ? KY.para(KY.yeniMaas(K, p), K.y) : p.yd; return { p, s: `"${f(v, b)}"`, c: c.map(x => typeof x === 'function' ? x(b) : x), not: T.n }; }
function yanit(K, i) {
  const { id, tur } = K.dert, p = K.P.find(x => x.id === id), c = K.c, son = (t, n) => { K.dert = null; if (n) mor(K, p, n); return { t, e: n ? [`${p.ad}: moral ${n > 0 ? '+' : ''}${n}`] : [] }; }, kir = (t, n, neden) => { p.kir = (p.kir || 0) + 1; if (p.kir > 1) { kus(K, p, neden); return son(`${t} Artık mutsuz.`, n); } return son(t, n); };
  if (tur === 'sure') {
    if (i === 0) { p.sz = { h: c.i + SOZ_H, o: p.mo || 0 }; return son(`${p.ad} sana güveniyor. ${SOZ_H} haftada ${SOZ_M} maç oynatmayı unutma.`, 8); }
    if (i === 1) { if (Math.random() < kis(.3 + K.itibar * .006, .3, .85)) { p.gp = (p.gp || 0) + .4; return son(`${p.ad} hırslandı, antrenmanda herkesten çok çalışıyor.`, 3); } return kir(`${p.ad} bu cevabı beğenmedi.`, -10, 'oynayamıyor'); }
    p.lis = 1; return son(`${p.ad} satış listesine kondu. Transfer dönemi açılınca teklifler gelecek.`, -3);
  }
  if (tur === 'maas') {
    if (i === 0) { p.maas = KY.yeniMaas(K, p); p.kir = 0; return son(`${p.ad} yeni maaşından çok memnun.`, 12); }
    if (i === 1) { p.mz = K.y; return son(`${p.ad} beklemeyi kabul etti. Sezon bitmeden sözleşmesini yenile.`, 2); }
    p.mz = K.y; return kir(`${p.ad} odandan kapıyı çarparak çıktı.`, -12, 'az kazandığını düşünüyor');
  }
  if (i === 0) { p.bv = 1; const m = p.mut; gonlu(K, p); return son(`${p.ad} yaza kadar elinden geleni yapacak.`, m ? 12 : 6); }
  if (i === 1) { const s = S.derece(c, 0); if (Math.random() < kis(.35 + K.itibar * .004 + (s <= K.hedef ? .2 : -.15), .15, .9)) { gonlu(K, p); p.sz = { h: c.i + MRK_H, o: p.mo || 0, n: MRK_M }; return son(`${p.ad} ikna oldu ama gözü sende. ${MRK_H} haftada ${MRK_M} maç oynatmazsan sözünü boş sayacak.`, 14); } /* inanmayan ama mutsuz olmayan oyuncu yalnızca kırılır, ikinci kırgınlıkta küser */ const kz = p.mut ? son : (t, n) => kir(t, n, 'ayrılmak istiyor'); return kz(`${p.ad} sözlerine inanmadı.${s > K.hedef ? ' Ligde hedefin gerisindeyiz.' : K.itibar < 50 ? ' Onu ikna edecek kadar başarın henüz yok.' : ''}`, -4); }
  hep(K, 1); p.kir = Math.random() < .5 ? 1 : p.kir || 0; return kir(`${p.ad} çok bozuldu ama takım kararlılığını gördü.`, -12, 'gitmesine izin vermedin');
}
/* Haftalar hızlı geçerken: takımın ilk sekizinde ve son ilk 11'de olmayan oyuncunun derdiyle yardımcı ilgilenir, ayrılmak isteyen ilk on dörtteyse o da sana kalır. Ne söz verir ne kapıyı çarpar; ne dediğini yazar */
const YRD = {
  sure: ['neden oynamadığını sordu. Yardımcın "formayı antrenmanda kazanırsın" dedi', 'forma istedi. Yardımcın "sıran gelince hazır ol" dedi', 'yedek kalmaktan sıkıldığını söyledi. Yardımcın onunla uzun uzun konuştu', 'kenarda oturmaktan şikâyet etti. Yardımcın ona eksiklerini gösterdi'],
  maas: ['zam istedi. Yardımcın "bunu hocayla yazın konuşursun" dedi, söz vermedi', 'maaşını sordu. Yardımcın konuyu yaza bıraktı', 'maaşının artmasını istiyor. Yardımcın "sezon bitsin, hocayla oturursun" dedi', 'daha çok kazanmak istediğini söyledi. Yardımcın söz vermeden dinledi'],
  git: ['gitmek istediğini söyledi. Yardımcın "bunu hocayla yazın konuşursun" dedi', 'ayrılmayı düşünüyor. Yardımcın yaza kadar beklemesini istedi', 'yeni bir takım istediğini söyledi. Yardımcın "önce sezonu bitirelim" dedi', 'yazın ayrılmak istediğini açıkladı. Yardımcın onu dinledi, söz vermedi'] };
const yrdSoz = (K, t) => { const D_ = K.dyk ||= {}, L = YRD[t].map((_, i) => i).filter(i => i !== D_[t]); return YRD[t][D_[t] = L[Math.floor(Math.random() * L.length)]]; };
function yardimci(K) {
  const d = K.dert, p = d && K.P.find(x => x.id === d.id); if (!p || K.P.filter(x => x.ov > p.ov).length < (d.tur === 'git' ? 14 : 8)) return null; const t = K.c.takimlar[0]; if (t.ilk.some(i => t.L[i] && t.L[i][10] === p.id)) return null;
  const { tur } = K.dert, iyi = Math.random() < kis(.3 + K.itibar * .006, .3, .85); K.dert = null;
  if (tur === 'sure') { mor(K, p, iyi ? 3 : -4); if (iyi) p.gp = (p.gp || 0) + .4; return `${p.ad} ${yrdSoz(K, 'sure')}, ${iyi ? 'hırslandı' : 'biraz bozuldu'}.`; }
  if (tur === 'maas') { p.mz = K.y; p.mzy = 1; return `${p.ad} ${yrdSoz(K, 'maas')}.`; }
  mor(K, p, iyi ? 1 : -3); return `${p.ad} ${yrdSoz(K, 'git')}.`;
}
/* Haftalar hızlı geçerken verilen forma sözleri tutulur: süre daraldıkça söz verilen oyuncu, mevkisindeki en zayıf ismin yerine ilk 11'e girer. geri() dizilişi eski haline getirir */
function sozOynat(K) {
  const t = K.c.takimlar[0], h = K.c.i, N = K.c.tur.length, eski = t.ilk.slice(), ad = [], dolu = new Set(), yk0 = t.yk, gs = KY.gencSoz(K);
  for (const p of K.P) {
    const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st); if (i < 0) continue; const d = t.d[i], dl = (K.dlk || []).find(x => x.id === p.id && x.t === 'forma' && x.c === 0); let ger = 0, kal = 99;
    if (p.sz) { ger = (p.sz.n || SOZ_M) - ((p.mo || 0) - p.sz.o); kal = p.sz.h - h; } if (dl) { const g_ = 6 - d.o, k = Math.floor(N / 2) - h; if (g_ > 0 && k - g_ < kal - ger || ger <= 0) { ger = g_; kal = k; } } if (p.id === gs && ger <= 0) ger = kal = 1;
    if (ger <= 0 || kal > ger * 2 + 1 || d.sk || d.cz) continue; const Y = M.DIZ[t.diz]; if (t.ilk.includes(i)) { dolu.add(t.ilk.indexOf(i)); continue; }
    const s = t.ilk.map((x, k) => ({ k, u: M.uyum(Y[k].m, { mv: p.mv }), ov: t.L[x] ? t.L[x][4] : 0 })).filter(x => !dolu.has(x.k) && x.u >= .8).sort((a, b) => b.u - a.u || ((t.hs || {})[t.ilk[a.k]] === 1) - ((t.hs || {})[t.ilk[b.k]] === 1) || a.ov - b.ov)[0]; if (!s) continue; t.ilk[s.k] = i; dolu.add(s.k); ad.push(p.ad); }
  return ad.length ? { ad, geri: () => { t.ilk = eski; t.yk = yk0; } } : null;
}
/* Süren forma sözleri, süresi yakın olan önce: { p, n: kaç maç daha, h: hangi haftaya kadar }. Sezon içinde verilenler (p.sz) ve yazın verilenler (K.dlk, ilk yarıda altı maç). Oynadığı maç dilekBak gibi kupa maçlarıyla sayılır */
function sozler(K) {
  if (K.kov || !K.c || K.c.bitti) return []; const t = K.c.takimlar[0], L = []; for (const p of K.P) { const dl = (K.dlk || []).some(x => x.id === p.id && x.t === 'forma' && x.c === 0), d = p.sz || dl ? t.d[t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st)] : null; if (!d) continue; const o = d.o + (d.ko || 0);
    if (p.sz) L.push({ p, n: (p.sz.n || SOZ_M) + p.sz.o - o, h: p.sz.h }); if (dl) L.push({ p, n: 6 - o, h: Math.floor(K.c.tur.length / 2) }); }
  return L.filter(x => x.n > 0 && x.h > K.c.i).sort((a, b) => a.h - b.h || b.n - a.n);
}
/* Yeni sezon: sayaçlar sıfırlanır, tutulmayan zam sözü küstürür, bırakma sözü satış listesine koyar */
function yeniSezon(K) { K.dert = null; K.dh = -9; for (const p of K.P) { p.yd = p.mo = 0; p.sz = null; p.dh = -9; if (p.bv) { p.bv = 0; if (p.id > 0) { p.lis = 1; KY.haber(K, `Söz verdiğin gibi ${p.ad} satış listesinde.`); } } if (p.mz && p.mz < K.y) { p.mz = 0; if (p.mzy) p.mzy = 0; else { izYaz(K, p, 'z'); kus(K, p, 'zam sözünü tutmadın'); } } } }
/* Transferde verilen düzenli oynama sözü */
const yeniSoz = K => ({ h: K.c.i + SOZ_H, o: 0 });
/* Cevap süresinin son haftası mı: ilerleme ancak o zaman bunun için durur */
/* Neden buradayız: alınan puan kadronun gücüne göre beklenenden ne kadar geride (g) ve bunun en pahalı nedeni. Neden sayıyla değil puanla seçilir: korner ve penaltı golleri olmasaydı alınacak puan, kırmızı kartlı ve eksik çıkılan maçlarda beklenenle fark.
   Rastlantıyla da olabilecek (olağanın iki standart sapma üstüne çıkmayan) ya da açığın üçte birini açıklamayan neden söylenmez (t boş kalır). Korner ve penaltıda puana yalnız olağandan fazlası yazılır. Maçların hepsinin izi yoksa (eski kayıt) null. { g, t, n: gol ya da maç sayısı, o: olağan gol sayısı, L: puan giden maçlar (c.ned satırları), p: puan } */
const NEDN = { kor: .13, pen: .05 }, NEDS = 1.25;   // yenen gollerin olağan korner ve penaltı payı; bir maçta alınan puanın standart sapması
const neden = K => {
  const c = K.c, P = K.pay, R = c.ned || [], n = P && P.klp === K.klp ? P.s[0] + P.b[0] : 0; if (n < 8 || R.length !== n || R.some(r => r[7] == null)) return null; const w = S.puanY(c), pu = (a, y) => a > y ? w : a === y ? 1 : 0, g = P.s[2] + P.b[2] - P.s[1] - P.b[1], A = [];
  for (const [t, k] of [['kor', 3], ['pen', 4]]) { const top = R.reduce((a, r) => a + r[k], 0); const o = NEDN[t] * R.reduce((a, r) => a + r[2], 0), kay = r => pu(r[1], r[2] - r[k]) - pu(r[1], r[2]); if (top > 2 && top >= o + 2 * Math.sqrt(o)) A.push({ t, n: top, o, L: R.filter(r => kay(r) > 0), p: R.reduce((a, r) => a + kay(r), 0) * (1 - o / top) }); }
  const fark = L => L.reduce((a, r) => a + r[7] - pu(r[1], r[2]), 0); for (const [t, k, az] of [['kir', 5, 1], ['eks', 6, 5]]) { const L = R.filter(r => r[k] >= az), D = R.filter(r => r[k] < az), p = fark(L); if (L.length > 1 && D.length > L.length / 2 && p >= 2 * NEDS * Math.sqrt(L.length) && p / L.length > .3 + Math.max(0, fark(D) / (D.length || 1))) A.push({ t, n: L.length, L: L.filter(r => r[1] <= r[2]), p }); }
  const b = A.sort((x, y) => y.p - x.p)[0]; return { g, ...(b && b.p >= 2 && b.p >= g / 3 ? b : {}) };
};
const son = K => !!K.dert && K.c.i - K.dert.h >= BEKLE - 1, kal = K => K.dert ? Math.min(BEKLE - (K.c.i - K.dert.h), K.c.tur.length - K.c.i) : null;   // kal: cevap için kaç hafta kaldı
const D = { son, kal, neden, oynayabilir, SOZ_H, yeniSoz, izYaz, izKupa, gecmis, sec, hafta, oku, yanit, yardimci, sozOynat, sozler, yeniSezon, SOZ_M };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.DERT = D;
})(typeof window !== 'undefined' ? window : globalThis);
