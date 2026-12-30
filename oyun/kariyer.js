'use strict';
/* Kariyer kuralları: para, sözleşme, transfer, yönetim. Ekrandan bağımsızdır.
   Dünya gerçek tarihe göre akar: her sezonun kadroları veriden gelir, yalnızca oyuncunun dokunduğu futbolcular ayrılır.
   Para "birim" olarak tutulur (2020 kuru, milyon €); ekranda o yılın fiyatlarına çevrilir.
   V: { lig: { kulüp: [satır] } }, satır: [ad, no, mevkiler, yaş, güç, özellikler, not, doğum, kimlik, altyapı mı] */
(function (g) {
const M = g.MOTOR || require('./motor.js'), S = g.SEZON || require('./sezon.js'), kis = M.kis, SON = 2026, SONK = 2036, kurguMu = y => y > SON;   // SON: gerçek verinin son yılı, SONK: kurgu yıllarla birlikte kariyerin sonu
/* Verideki yazımı yanlış kulüp adları: anahtar (kayıt, forma, veri dosyası) aynı kalır, ekranda ve aramada doğrusu geçer (sezon.js, kulAd) */
for (const [u, ad] of [['Standart Liège', 'Standard Liège']]) S.DONEM[u] ??= [[2100, ad]];
const zar = (...a) => { let h = 2166136261; for (const c of a.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };   // aynı girdiye hep aynı sayı
const yuv = v => +v.toFixed(3), ince = v => +v.toFixed(6);   // ince: küçük kulübün sponsor sözleşmesi, kasaya yuv ile girer
/* ---- para ---- */
const KUR = [[1975, .02], [1980, .03], [1985, .05], [1990, .1], [1995, .2], [2000, .5], [2005, .5], [2010, .55], [2015, .8], [2020, 1], [2026, 1.1]];
function kur(y) { for (let i = 1; i < KUR.length; i++) if (y <= KUR[i][0]) { const [a, p] = KUR[i - 1], [b, q] = KUR[i]; return p + (q - p) * (y - a) / (b - a); } return 1.1; }
/* tam: 100 binin üstü de bine kadar yazılır, toplamı alınan satırlarda */
function para(v, y, tam) { const m = v * kur(y), a = Math.abs(m), n = (x, d, e = 0) => x.toLocaleString('tr', { minimumFractionDigits: e, maximumFractionDigits: d }), k = Math.round(m * 100) / 100; return a >= 100 ? n(Math.round(m), 0) + '\u00a0M\u00a0€' : a >= 9.995 ? n(m, 1) + '\u00a0M\u00a0€' : a >= .995 ? n(k, 2, k % 1 ? 2 : 0) + '\u00a0M\u00a0€' : a >= .1 ? n(tam ? Math.round(m * 1000) : Math.round(m * 100) * 10, 0) + '\u00a0bin\u00a0€' : a >= .001 || !m ? n(m * 1000, a < .00995 ? 1 : 0) + '\u00a0bin\u00a0€' : n(Math.round(m * 1e5) * 10, 0) + '\u00a0€'; }
const taban = ov => 18 * Math.exp((ov - 80) * .15);
const yasC = a => a <= 19 ? 1.9 : a <= 22 ? 1.5 : a <= 26 ? 1.2 : a <= 28 ? 1.05 : a === 29 ? .95 : a === 30 ? .88 : a === 31 ? .79 : a === 32 ? .7 : a === 33 ? .5 : a === 34 ? .42 : .25;
const deger = (ov, yas) => taban(ov) * yasC(yas);
const maasT = ov => .02 + .12 * Math.exp((ov - 66) * .155);      // yıllık
/* Gerçek maaşa yaklaştıran katsayı, yalnızca 0.47.0'dan sonra başlayan kariyerlerde (K.mk). MAASY: İngiltere 1. liginde oyuncu başına ortalama temel maaşın (1975, 1985, 2000, 2010: oyuncular birliğinin verdiği rakamlar; 2023: kulüp kulüp maaş listesi) oyundakine oranı.
   MAASL: ligin 2023'teki oranının İngiltere'ninkine bölümü (beş büyük lig aynı listeden, Türkiye UEFA raporundan, İngiltere 2. ve 3. lig 2010'dan; öbür liglerin rakamı bulunamadı, .7 alındı). 2000'e kadar fark yok, sonra yavaş yavaş açılır */
const MAASY = [[1975, 4], [1985, 2.5], [2000, 3.1], [2010, 4.6], [2023, 6.85]], MAASL = { EN: 1, ES: .85, DE: .82, FR: .77, IT: .74, TR: .67, E2: .71, E3: .52 };
const maasK = (l, y) => { let c = MAASY[MAASY.length - 1][1]; for (let i = 1; i < MAASY.length; i++) if (y <= MAASY[i][0]) { const [a, p] = MAASY[i - 1], [b, q] = MAASY[i]; c = p + (q - p) * (y - a) / (b - a); break; } return c * (1 - (1 - (MAASL[l] || .7)) * Math.min(1, Math.max(0, (y - 2000) / 23))); };
const mkat = (K, y = K.y) => K.mk ? maasK(K.l, y) : 1, maasN = (K, ov) => maasT(ov) * mkat(K);
/* Maaşın gerçeğe yaklaşan kısmını yayın geliri karşılar: sezon açılırken kadroya göre bir kez yazılır (K.mek), böylece yıl sonunda kalan para değişmez. Sezon içinde aldığın oyuncunun maaşı bütçenden çıkar, gönderdiğininki sana kalır */
const maasEk = K => K.mk ? yuv(maasTop(K) * (1 - 1 / mkat(K))) : 0;
/* Ligin o dönemki zenginliği */
const ZENGIN = { EN: [[1975, 1], [1990, 1], [2000, 1.35], [2010, 1.45], [2020, 1.9]], ES: [[1975, 1.1], [2000, 1.15], [2020, 1.05]], IT: [[1975, 1.1], [1985, 1.4], [2002, 1.4], [2012, .9], [2020, .85]], DE: [[1975, 1], [2000, .95], [2020, 1]], FR: [[1975, .75], [2020, .75]], TR: [[1975, .25], [1990, .35], [2000, .5], [2015, .5], [2020, .35]],
  D2: [[1981, .4], [2000, .35], [2020, .4]], D3: [[2008, .15], [2020, .15]], E2: [[1975, .45], [1992, .4], [2000, .5], [2020, .8]], E3: [[1975, .2], [2000, .18], [2020, .22]], S2: [[1975, .3], [2000, .3], [2020, .35]], I2: [[1975, .4], [1990, .5], [2005, .35], [2020, .3]], F2: [[1993, .3], [2020, .3]], T2: [[2001, .15], [2020, .15]], NL: [[1975, .6], [2000, .5], [2020, .5]], PT: [[1975, .5], [2020, .55]], BE: [[1975, .45], [2020, .35]], SC: [[1975, .4], [2000, .45], [2012, .25], [2020, .3]], GR: [[1975, .25], [2000, .45], [2012, .2], [2020, .25]], CH: [[1975, .35], [2020, .3]], AT: [[1975, .3], [2020, .3]],
  SE: [[1975, .3], [2020, .2]], NO: [[1975, .2], [2020, .2]], DK: [[1975, .2], [2020, .25]], PL: [[1975, .2], [2020, .2]], CZ: [[1975, .2], [2020, .22]], RO: [[1975, .2], [2020, .18]], RS: [[1975, .3], [1992, .15], [2020, .15]], HR: [[1992, .2], [2020, .18]], RU: [[1975, .3], [1992, .15], [2008, .8], [2020, .5]], UA: [[1992, .15], [2008, .6], [2015, .3], [2020, .2]], BR: [[2003, .5], [2020, .55]], SA: [[1975, .15], [2010, .35], [2022, .5], [2023, 2.5], [2026, 2.5]] };
const zengin = (l, y) => { const A = ZENGIN[l]; for (let i = 1; i < A.length; i++) if (y <= A[i][0]) return A[i - 1][1] + (A[i][1] - A[i - 1][1]) * (y - A[i - 1][0]) / (A[i][0] - A[i - 1][0]); return A[A.length - 1][1]; };
/* Kulübün büyüklüğü: o günkü kadrosu ve son 10 yılı (ligde olmadığı yıl 58 sayılır) */
function boyBul(l, u, y, sv) { const G = g.LIGLER; let t = 0, n = 0; for (let i = y - 9; i <= y; i++) if (G && G[l][i]) { t += (G[l][i].t[u] || [58])[0]; n++; } return n ? sv * .55 + t / n * .45 : sv; }
/* Parası büyüklüğünden fazla olan dönemler: [ilk yıl, son yıl, çarpan] */
const SAHIP = {"Manchester City":[2008,2026,3.2],"Chelsea":[2003,2026,2.6],"Paris Saint-Germain":[2011,2026,5],"Napoli":[1984,1990,3],"Milan":[1986,2006,1.6],"Inter":[1995,2010,1.6],"Real Madrid":[2000,2026,1.6],"Barcelona":[2003,2020,1.4],"Manchester United":[1992,2026,1.8],"Liverpool":[2017,2026,1.4],"Arsenal":[2018,2026,1.5],"RB Leipzig":[2016,2026,2],"Monaco":[2013,2018,2],"Juventus":[1980,2022,1.3],"Bayern Münih":[2000,2026,1.3],"Newcastle United":[2021,2026,2.6],"Blackburn Rovers":[1991,1996,4],"Lazio":[1997,2001,2.2],"Parma 1913":[1992,2002,2],"TSG Hoffenheim":[2007,2012,2],"Galatasaray":[2010,2026,1.6],"Fenerbahçe":[2003,2026,1.6],"Beşiktaş":[2010,2026,1.3],"Marsilya":[1986,1993,2.5]};
/* Yönetimin her yaz verdiği transfer bütçesi. Büyüklükteki her 3,5 puan bütçeyi ikiye katlar */
const butce = (boy, l, y, u) => { const s = SAHIP[u]; return yuv(58 * Math.exp((boy - 85) * .2) * zengin(l, y) * (s && y >= s[0] && (y <= s[1] || s[1] === 2026) ? s[2] : 1)); };
/* Alt ligde kulübün işine yarayan bir oyuncunun bedeli. Bütçe bunun altında kalırsa hiç transfer yapılamaz: aradaki farkı yönetim yazın verir, karşılığında lig ödülü küçülür, yıllık toplam değişmez.
   Ligin ortalamasından güçlü kulübe ortalamanın biraz üstü kadar verilir, büyük kulübe avantaj olmaz. Üst ligde fark sıfırdır */
const altOrt = {}, altPay = (boy, l, y) => { if (!S.ligOz(l).ust) return 0; const T = ((g.LIGLER || {})[l] || {})[Math.min(y, SON)]; if (!T) return 0; const o = altOrt[l + y] ??= (L => L.reduce((a, x) => a + x[0], 0) / Math.max(1, L.length))(Object.values(T.t)); return ALTB * taban(Math.min(boy, o + 2)) * 1.2; }, ALTB = .65;
const butceK = (boy, l, y, u) => { const b = butce(boy, l, y, u); return Math.max(b, yuv(altPay(boy, l, y))); }, odulK = (K, o) => { const f = butceK(K.boy, K.l, K.y, K.klp) - butce(K.boy, K.l, K.y, K.klp); return f <= 0 ? o : yuv(o * Math.max(.45, 1 - f * 1.15 / (.9 * butce(72, K.l, K.y)))); };
/* İtibar: yükseldikçe kazanması zorlaşır, kaybetmesi kolaylaşır. Zirve ancak üst üste büyük kupalarla görülür */
const itb = (K, n) => { K.itibar = kis(Math.round((K.itibar + (n > 0 ? n * kis((100 - K.itibar) / 55, .05, 1) : n * kis(K.itibar / 60, .6, 1.5))) * 10) / 10, 5, 99); };
/* ---- oyuncu ---- */
const guc11 = L => { const a = L.map(o => o[4]).sort((x, y) => y - x).slice(0, 11); return a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); };
const yasi = (dog, y) => y + 1 - dog;
/* y sezonunda (y - y+1) geçerli puan satırı; kart: [ilk yıl, satır, satır...] */
/* Gerçek kadrosu eksik bulunan kulüplerin tamamlama oyuncuları (havuz_verisi.py): oynar, alınır, satılır; gözlemci önermez, kartında ne olduğu yazar */
const dolgu = id => id >= 2e10;
const kartP = (k, y) => k[1 + kis(y + 1 - k[0], 0, k.length - 2)], kartSon = k => k[0] + k.length - 2;
const emekli = (k, dog, y) => kartSon(k) <= y && kartSon(k) < SON && yasi(dog, y) >= 30 || yasi(dog, y) > 42;
/* Yaşa göre en uzun sözleşme (yıl) */
const enCokYil = yas => yas >= 34 ? 1 : yas >= 32 ? 2 : 5;
/* Rakip kulüpteki oyuncunun sözleşmesi: kimliğinden hesaplanır, 1-4 yıl kalır */
const sozKalan = (id, y) => 1 + (Math.floor(zar(id, 'soz') * 4) + 4e4 - y) % 4;
const satir = (p, y) => [p.ad, p.no, p.mv, yasi(p.dog, y), p.ov, p.oz, '', p.dog, p.id, 0];
const lg = o => [...o.slice(0, 6), '', 0, '', null, o[8], o[7]];   // lig nesnesindeki satır; kimlik 10. sırada
function yeniP(K, o, x) { return { id: o[8], ad: o[0], mv: o[2], dog: o[7], ov: o[4], oz: o[5], no: bosNo(K, o[1], o[2]), maas: yuv(maasN(K, o[4])), soz: K.y + Math.min(enCokYil(yasi(o[7], K.y)) - 1, 1 + Math.floor(zar(o[8], K.y) * 3)), ger: 1, gel: K.y, ...x }; }
/* Boştaki forma numarası. 1 yalnızca kalecinindir; 1'i dolu bulan kaleci 12, 13 gibi alışılmış kaleci numaralarından birini alır. Numarası dolu olan saha oyuncusu önce mevkisinin numaralarına (araclar/havuz_verisi.py ile aynı), sonra 12'den yukarıya bakar: santrfor 5 giymez */
const NOLAR = { KL: [1, 12, 13, 22, 23, 25, 30, 31, 33], STP: [4, 5, 6, 3], BEK: [2, 3, 22], DOS: [6, 14, 16], OS: [8, 5, 20], OOS: [10, 21, 20], KNT: [7, 11, 17], SF: [9, 10, 18, 19] };
function bosNo(K, no, mv) { const d = new Set((K.P || []).map(p => p.no)), kl = !!mv && mv.includes('KL'); if (no && !d.has(no) && (kl || no !== 1)) return no; const k = (NOLAR[kl ? 'KL' : mv && mv[0]] || []).find(x => !d.has(x)); if (k) return k; let n = 12; while (d.has(n)) n++; return n; }

/* ---- ligin yeni sezonu ----
   Oyuncunun ligi yazı kendi tablosuyla geçer: sonda kalanlar düşer, ötekiler kalır, boşalan yere önce gerçekte yükselenler gelir. Öbür ülkeler gerçek tarihte kalır.
   Takım sayısı, düşen ve üst lige çıkan sayısı o yıl gerçekte neyse odur. Almanya'nın üç ligi birlikte dizilir */
const LIG_ = l => (g.LIGLER || {})[l] || {}, gerL = (l, y) => LIG_(l)[y] ? Object.entries(LIG_(l)[y].t).sort((a, b) => a[1][1] - b[1][1]).map(x => x[0]) : [];
const ulkeLig = (l, y) => Object.keys(S.LIGA).filter(x => S.LIGA[x][1] === S.LIGA[l][1] && LIG_(x)[y]), altLig = l => Object.keys(S.LIGA).find(x => S.ligOz(x).ust === l) || null;
/* y sezonunun yazında gerçekte olan. d: ligden düşen, c: üst lige çıkan kulüp sayısı. sf: ülke bölündü ya da ligin üçte birinden çoğu değişti, o yaz lig baştan kuruldu */
const cikN = l => l[0] === 'D' ? 2 : 3;   // gerçeği bilinmeyen yazda üst lige çıkan kulüp sayısı, kurgu.js de böyle sayar
function yazOz(l, y) {
  const A = gerL(l, y), B = new Set(gerL(l, y + 1)), ust = S.ligOz(l).ust, U = new Set(ust ? gerL(ust, y + 1) : []), es = S.ligOz(l).eski, n = A.length; if (y >= SON || !n || !B.size) return { d: dusen(n), c: ust ? cikN(l) : 0 };
  const git = A.filter(u => !B.has(u)), c = git.filter(u => U.has(u)).length, d = git.length - c, r = { d, c: ust ? c || cikN(l) : 0 }; return es && y + 1 === es[0] || d > n * .36 ? { ...r, d: dusen(n), sf: 1 } : r;
}
/* Bu sezon ligimizden kaç takım düşecek, kaçı üst lige çıkacak */
const duser = K => K.c.dus ?? dusen(K.c.takimlar.length), cikar_ = K => S.ligOz(K.l).ust ? K.c.cks ?? 2 : 0;
/* Güç farkından beklenen sonuç, -1 ile 1 arası: motorda kazanma oranı eksi kaybetme oranı. Yönetim, taraftar ve basın maçı buna göre tartar */
const macBek = (f, ev) => { const d = f + (ev ? 4 : -4); return Math.sign(d) * .87 * (1 - Math.exp(-Math.abs(d) / 13)); };
/* Oynanmayan maçın hızlı sonucu: güç farkından beklenen gol, aynı kariyerde hep aynı sayı */
const EVG = 4 /* evin güç puanı karşılığı */, BEKG = f => f > 0 ? 2.55 - 1.35 * Math.exp(-f / 13) : 1.2 * Math.exp(f * .04) /* maç motorunun maçlarından (araclar/oran_dene.js), büyük farkta gol artık fazla artmaz */, hizli = (f, ...z) => [f, -f].map((x, i) => { const l = BEKG(x), r = zar(...z, i); let n = 0, q = Math.exp(-l), t = q; while (r > t && n < 9) { n++; q *= l / n; t += q; } return n; });
/* Bu sezonun play-off kuralı ve sonucu: son bileti alan kulüp, kazanan üst ligdense null, play-off yoksa undefined. Maçları oynanmadıysa (kovulma, eski kayıt) hızlı sonuç */
const playof = K => S.ligOz(K.l).ust && K.c ? S.playof(K.l, K.y, cikar_(K)) : null;
function playofSon(K, T) {
  const r = playof(K), o = K.po && K.po.y === K.y && K.po.l === K.l && K.po.klp === K.klp ? K.po : null; if (!r) return undefined; if (o && !o.bitti && !K.kov) return null;   // daha oynanıyor
  if (o && o.bitti) { const x = o.tk[o.sampiyon]; return typeof x === 'number' ? K.c.takimlar[x].ad : null; }
  const gc = u => (K.c.takimlar.find(t => t.ad === u) || { guc: 0 }).guc, Q = T.filter(u => !S.yedekMi(u)).slice(r.oto, r.oto + r.n); return Q.map(u => [u, gc(u) + (zar(u, K.y, 'po') - .5) * 24]).sort((a, b) => b[1] - a[1])[0][0];
}
const cikSay = K => { const r = playof(K); return r ? r.oto + 1 : cikar_(K); };
/* Ligin son sırası. Yarım kalan sezonda (kovulma) kalan maçlar hızlı oynanır. alt: kulübümüz alt ligdeyken onsuz geçen birinci lig */
function sonTablo(K, alt) {
  const T = K.c.takimlar, N = T.map((_, i) => i).filter(i => i || !alt), H = K.c.tur.flatMap(t => t.m).filter(m => !alt || m[0] && m[1]).map(([x, y, s], i) => [x, y, s || [...hizli(T[x].guc - T[y].guc + EVG, K.kg || 1, K.y, i), null, null, 0, 0, ...S.sonEk(K.c)]]); return S.tablo(N, H).map(x => T[x.i].ad);
}
const sonYaz = (K, alt) => { const u = sonTablo(K, alt), p = playofSon(K, u); K.sonSira = { l: K.l, y: K.y, u, d: duser(K), ...(cikar_(K) ? { c: cikSay(K) } : {}), ...(p === undefined ? {} : { p }) }; };
/* Bir alttaki ligin gelecek sezon oynanabilen kodu, verisi yoksa null */
const altVar = K => Object.keys(S.LIGA).find(x => S.ligOz(x).ust === K.l && (g.LIGLER || {})[x] && g.LIGLER[x][kurguMu(K.y) && (K.lg || {}).esk ? K.y : Math.min(K.y + 1, SON)]) || null;
/* Kadronun ligdeki güç sırası */
const kadroSira = K => K.c.takimlar.filter(t => t.guc > K.c.takimlar[0].guc).length + 1;
/* Kulübümüz sezonu alt ligde bitirdi ve çıkamadı. gecmis[0].al: gelecek sezon maç maç oynanacak alt lig */
const altta = K => { const x = (K.gecmis || [])[0]; return !!K.altG || !!x && !!x.alt && x.y === K.y && x.klp === K.klp && x.son !== 'Yükseldi'; };
/* Gelecek sezonun listeleri { y, l0, dus: tablomuzdan düşenler, A: { lig: [kulüp] } }. Kurgu yıllarında listeyi kurgu.js kurar */
function listele(K) {
  const y = K.y + 1, s = K.sonSira && K.sonSira.y === K.y ? K.sonSira : null, l0 = s ? s.l : K.l, L = ulkeLig(l0, y); if (kurguMu(y) || !L.length) return null;
  const z = yazOz(l0, K.y), ust = S.ligOz(l0).ust, al = altLig(l0), alt = L.includes(al) ? al : null, yer = new Map(), A = {}, dus = [], bos = [];
  /* 0.39 kayıtlarında alt ligde geçen sezonun sırasına kulübümüz de yazılıydı */
  if (s) { const x = (K.gecmis || [])[0], T = x && x.alt && x.y === K.y ? s.u.filter(u => u !== K.klp) : s.u, n = T.length, d = s.d ?? dusen(n), c = new Set(ust ? S.cikan(T, s.c ?? 2, s.p) : []); T.forEach((u, i) => { const q = c.has(u) ? ust : i >= n - d ? alt : l0; if (i >= n - d && !z.sf) dus.push(u); if (!z.sf || u === K.klp) yer.set(u, q); }); }
  if (!yer.has(K.klp)) yer.set(K.klp, altta(K) ? K.gecmis[0].al || null : K.sat && K.sat.cik || K.l);
  for (const x of L) bos.push(...gerL(x, y).filter(u => !yer.has(u) && !bos.includes(u)).map((u, i) => [u, LIG_(x)[K.y] && !LIG_(x)[K.y].t[u] ? 0 : 1, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(a => a[0]));   // önce gerçekte yeni gelenler, sonra bizde daha önce düşmüş olanlar
  for (const x of L) { const n = gerL(x, y).length, H = [...yer].filter(a => a[1] === x).map(a => a[0]);
    /* kulübümüz alt ligden döndü ama gerçekte o yaz yer açılmadıysa sonuncu da düşer */
    while (H.length > n) { const i = H.length - (H[H.length - 1] === K.klp ? 2 : 1); if (x === l0) dus.push(H[i]); yer.set(H[i], L[L.indexOf(x) + 1] || null); H.splice(i, 1); }
    while (H.length < n && bos.length) H.push(bos.shift());
    /* hâlâ eksikse o yıllarda bu ligde olmuş bir kulüp yükselir */
    const v = new Set([...yer.keys(), ...bos, ...H, ...Object.values(A).flat(), ...L.flatMap(q => gerL(q, y))]); for (let k = 1; H.length < n && k < 40; k++) for (const u of [...gerL(x, y + k), ...gerL(x, y - k)]) if (H.length < n && !v.has(u)) { v.add(u); if (havKod(x, u)) H.push(u); }
    A[x] = H; }
  return { y, l0, dus, A };
}
/* V'nin liglerini listelere göre dizer. Kadro o yılın dosyalarından gelir, orada olmayan kulübünkini bul(kulüp, lig) verir. Dışarıda kalan kulüpler V.dus_ içindedir, oyuncuları transfer edilebilir */
function kadroDiz(V, A, bul) {
  const E = Object.assign({}, ...Object.keys(A).map(l => V[l])), T = new Set(Object.values(A).flat()), D_ = {}; for (const l in A) for (const u in V[l]) if (!T.has(u)) D_[u] = [l, V[l][u]];
  for (const l in A) { const Y = {}; for (const u of A[l]) { const L = V[l] && V[l][u] || E[u] || bul(u, l); if (L) Y[u] = L; } V[l] = Y; }
  Object.defineProperty(V, 'dus_', { value: D_, enumerable: false, configurable: true, writable: true }); return V;
}
/* Havuzdaki adı ligdekinden başka olan kulüpler */
const HKOD = { 'EN:Wimbledon': 'Q19482', 'ES:Burgos': 'Q4998669', 'ES:Málaga': 'Q124518', 'ES:Logroñés': 'Q657865', 'ES:Extremadura': 'Q732742', 'BE:Lommel': 'Q1669847', 'BE:Verbroedering Geel': 'Q1033045', 'SC:Airdrieonians': 'Q1345161', 'GR:Kerkyra': 'Q21200167', 'AT:Wacker Innsbruck': 'Q2291116', 'AT:FC Wacker Innsbruck': 'Q261813', 'CZ:FK Dukla Prague': 'Q2757426', 'RO:Bihor Oradea': 'Q1386940', 'RO:Gloria Buzău': 'Q944169', 'RU:Torpedo-ZIL Moscow': 'Q5425199', 'RU:Nizhny Novgorod': 'Q20740338', 'UA:Lviv': 'Q1388961', 'UA:Poltava': 'Q107653964', 'BR:América Futebol Clube (Brezilya)': 'Q338285', 'BR:América Futebol Clube': 'Q482262' };
function havKod(l, u) {
  const b = S.birinci(l); if (HKOD[b + ':' + u]) return HKOD[b + ':' + u]; const A = ((g.TAKIM || {}).k || []).filter(t => t[1] === u), uk = 'EN E2 E3 SC'.includes(l) ? 'Birleşik Krallık' : S.LIGA[l][1], es = S.ligOz(l).eski, t = A.find(t => t[3] === l) || A.find(t => t[3] === b) || A.find(t => t[2] === uk || es && t[2] === es[1]); return t ? t[0] : null;
}
const havuzu = k => { const H = typeof HV !== 'undefined' ? HV : g.HV; return k && H && H[k] || null; };
/* Kulübün havuz dosyasından y sezonunun kadrosu: o yazdan önce de sonra da kulüpte görünen oyuncular. Havuzda y+1 satırı, y sezonundaki değerdir */
const havuzKadro = (l, u, y) => (havuzu(havKod(l, u)) || []).flatMap(p => { const a = p[5].find(r => r[0] === y + 1) || y >= SON && p[5].find(r => r[0] === y); return a && (y >= SON || p[5].some(r => r[0] === y)) ? [[p[0], 0, p[1], yasi(p[2], y), a[1], a.slice(2), '', p[2], 0, 0]] : []; });
/* Gerçekte ligden düşmüş ama bizde kalan kulüplerin kadrosu: havuzdaki oyuncuları, sonra geçen yılki kadrosundan başka kulübe gitmemiş olanlar. En iyi KALN kişi yazılır, eksiği dunya() gençlerle tamamlar.
   U: [[kulüp, lig]]. ayril: hoca gidiyor, kendi kadrosu da kulübe kalır. Dosyalarda kimliği olmayana -1001 ile -9999 arası bir kimlik verilir: oynar ama transfer listesinde görünmez */
const KALN = 24;
function kalanlar(K, V, U, y, ayril) {
  const T = new Set(), an = o => o[0] + '|' + o[7], kat = (ad, dog, id) => { T.add(ad + '|' + dog); if (id) T.add(+id); }, R = {}, eski = {}, kim = new Set([...K.P.map(p => p.id), ...Object.keys(K.dis).map(Number)]);
  for (const l in V) for (const u in V[l]) for (const o of V[l][u]) kat(o[0], o[7], o[8]); for (const u in V.dus_ || {}) for (const o of V.dus_[u][1]) kat(o[0], o[7], o[8]); if (!ayril) for (const p of K.P) kat(p.ad, p.dog, p.id); for (const id in K.dis) kat(K.dis[id].ad, K.dis[id].dog, id);
  for (const [u, l] of U) { const t = u !== K.klp && K.c && K.c.takimlar.find(t => t.ad === u), L = eski[u] = t ? t.L.filter((o, i) => !t.d[i] || !t.d[i].st).map(satirL) : u === K.klp ? K.P.filter(p => p.ger).map(p => satir(p, K.y)) : [], E = new Map(L.map(o => [an(o), o[8]])); R[u] = [];
    for (const o of havuzKadro(l, u, y)) { const id = E.get(an(o)) || 0; if (T.has(an(o)) || id && T.has(id)) continue; o[8] = id; kat(o[0], o[7], id); R[u].push(o); } }
  for (const [u] of U) for (const o of eski[u]) { const yas = yasi(o[7], y), kl = o[2][0] === 'KL'; if (!(o[8] > 0 || o[8] <= -1e3 && o[8] > -1e4) || T.has(an(o)) || T.has(o[8]) || yas > (kl ? 37 : 34)) continue; kat(o[0], o[7], o[8]); const v = kis(o[4] + (g.KURGU ? g.KURGU.deg(K.kg || 1, o[8], yas, y, o[4], kl) : 0), 40, 98); R[u].push([o[0], 0, o[2], yas, v, o[5].map(x => kis(x + v - o[4], 12, 99)), '', o[7], o[8], 0]); }
  /* kimlik en sonda verilir ki geçen yıldan kalanlarınkiyle çakışmasın */
  const kimlik = o => { let i = -(1001 + Math.floor(zar(o[0], o[7]) * 8990)); while (kim.has(i) || T.has(i)) i = i < -9990 ? -1001 : i - 1; kim.add(i); return i; };
  /* önce her bölgeye yetecek kadar, sonra en iyiler */
  for (const [u] of U) { const S_ = R[u].sort((a, b) => b[4] - a[4]), say = {}, al = new Set(S_.filter(o => { const m = BOLG[o[2][0]] || o[2][0]; return (say[m] = (say[m] || 0) + 1) <= ENAZ[m]; })); for (const o of S_) if (al.size < KALN) al.add(o); R[u] = S_.filter(o => al.has(o)).map(o => [...o.slice(0, 8), o[8] || kimlik(o), 0]); }
  return R;
}
/* V gelecek sezonun kadroları: ülkemizin liglerini listelere göre dizer. Aynı V'de bir kez hesaplanır */
const ILERI = new WeakMap();
function gelecek(K, V, ayril) {
  const an = [K.klp, K.y, K.l, K.altG ? 1 : 0].join('|'); let x = ILERI.get(V); if (!x || x.an !== an) { geriAl(V); const q = listele(K); if (!q || !V[q.l0]) return null; x = { ...q, an, asil: Object.fromEntries(Object.keys(q.A).map(l => [l, V[l]])) }; ILERI.set(V, x);
    const v = new Set(Object.keys(q.A).flatMap(l => Object.keys(V[l]))), U = Object.keys(q.A).flatMap(l => q.A[l].filter(u => !v.has(u) && u !== K.klp).map(u => [u, l])), R = U.length ? kalanlar(K, V, U, q.y) : {}; kadroDiz(V, q.A, u => R[u]); }
  if (ayril) for (const l in x.A) if (x.A[l].includes(K.klp) && !V[l][K.klp]) V[l][K.klp] = kalanlar(K, V, [[K.klp, l]], x.y, 1)[K.klp];
  return x;
}
/* Hoca başka ülkeye gidiyor: bıraktığı ligin tarihi gerçeğe döner */
const geriAl = V => { const x = ILERI.get(V); if (x) { Object.assign(V, x.asil); V.dus_ = {}; ILERI.delete(V); } };
/* Kadrosu dosyada olmayacak kulüplerin havuzu, sezon biterken arkadan iner; yaz ekranına kadar gelmiş olur. İnmezse kadro geçen yılkinden kurulur */
function yazHazir(K) {
  const yuk = typeof havuzYukle === 'function' ? havuzYukle : g.havuzYukle, q = yuk && listele(K); if (!q) return Promise.resolve(); const L = Object.keys(q.A), v = new Set(L.flatMap(l => gerL(l, q.y)));
  return Promise.all(L.flatMap(l => q.A[l].filter(u => !v.has(u)).map(u => havKod(l, u))).filter(Boolean).map(k => { try { return Promise.resolve(yuk(k)).catch(() => {}); } catch { return 0; } }));
}
/* Lig nesnesindeki satırdan (lg) kadro satırı */
const satirL = o => [...o.slice(0, 6), '', o[11], o[10], 0];
/* Kadro satırının kayda giren küçük hâli ve geri açılışı */
const kucuk = o => [o[0], o[2], o[4], o[5], o[7], o[8]], buyut = (o, y) => [o[0], 0, o[1], yasi(o[4], y), o[2], o[3], '', o[4], o[5], 0];
/* Süren sezon: dosyadan gelen gerçek kadroları kayıttaki lige göre dizer. V zaten uygunsa ya da başka yılınsa dokunmaz. c.oy: ülkenin tarihten ayrılan öbür ligleri, c.ok: orada kalmış ama dosyada olmayan kulüplerin kadrosu */
function uydur(K, V) {
  const c = K.c, l = K.l; if (!c || c.lg !== l || c.yl !== K.y || kurguMu(K.y) || !V || !V[l]) return V; const A = { [l]: c.takimlar.map(t => t.ad).filter(u => !K.altG || u !== K.klp), ...(c.oy || {}) }; if (Object.keys(A).every(x => { const Y = V[x] || {}, v = new Set(A[x]); return Object.keys(Y).every(u => v.has(u)) && A[x].every(u => Y[u] || u === K.klp); }) || !gerL(l, K.y).every(u => V[l][u])) return V;
  return kadroDiz(V, A, u => { const t = c.takimlar.find(t => t.ad === u); return u === K.klp ? null : t ? t.L.map(satirL) : c.ok && c.ok[u] ? c.ok[u].map(o => buyut(o, K.y)) : null; });
}
/* Son gerçek yıl, kurgu dünyasının tabanıdır (kurgu.js): sıramız ve o yılın dosyasında olmayan kulüplerin kadrosu kayda küçük biçimde girer */
const tabanYaz = K => { const { u, p } = K.sonSira, v = new Set(ulkeLig(K.l, SON).flatMap(x => gerL(x, SON))), ek = {}; if (K.y === SON) for (const t of K.c.takimlar) if (u.includes(t.ad) && !v.has(t.ad)) ek[t.ad] = (t.ad === K.klp ? K.P.map(p => satir(p, SON)) : t.L.map(satirL)).sort((a, b) => b[4] - a[4]).slice(0, 26).map(kucuk); if (K.y === SON) Object.assign(ek, K.c.ok); (K.lg ??= {})[K.y] = { l: K.l, u, k: K.klp, ...(p === undefined ? {} : { p }), ...(K.y === SON ? { ek, ...(K.c.oy ? { oy: K.c.oy } : {}) } : {}) }; };
/* Bu yaz tarihten ayrılan kulüpler, en çok iki satır: gerçekte gidip bizde kalanlar, gerçekte kalıp bizde düşenler. yeni: hoca kulübe bu yaz geldi */
function tarihFark(K, q, yeni) {
  const l = K.l, G0 = new Set(gerL(l, K.y - 1)), G1 = new Set(gerL(l, K.y)), ust = S.ligOz(l).ust, U = new Set(ust ? gerL(ust, K.y) : []), guc = u => ((LIG_(l)[K.y] || { t: {} }).t[u] || (LIG_(l)[K.y - 1] || { t: {} }).t[u] || [0])[0], sec = L => L.sort((a, b) => guc(b) - guc(a)).slice(0, 2), R = [];
  const dus = q.l0 === l ? sec(q.dus.filter(u => G1.has(u))) : [], kal = sec(q.A[l].filter(u => u !== K.klp && G0.has(u) && !G1.has(u) && !U.has(u)));
  if (dus.length) R.push(dus[1] ? `${dus[0]} ve ${dus[1]} düştü, gerçekte ligde kalmışlardı.` : `${dus[0]} düştü, gerçekte ligde kalmıştı.`);
  if (kal.length) R.push(kal[1] ? `${kal[0]} ve ${kal[1]} ligde kaldı, gerçekte düşmüşlerdi.` : `${kal[0]} ligde kaldı, gerçekte düşmüştü.`);
  if (!yeni && K.sonSira && K.sonSira.u.includes(K.klp) && G0.has(K.klp) && !G1.has(K.klp) && !U.has(K.klp)) R.push('Gerçekte bu yaz küme düşmüştük. Senin sayende ligdeyiz.'); return R.slice(-2);
}

/* ---- dünya: gerçek kadrolar + senin yaptığın değişiklikler ---- */
function dunya(K, V) {
  uydur(K, V); const ben = new Set(K.P.map(p => p.id)), W = {}, yer = {}; for (const l in V) for (const u in V[l]) yer[u] = l;
  for (const l in V) { W[l] = {}; for (const u in V[l]) W[l][u] = V[l][u].filter(o => !ben.has(o[8]) && !(K.dis[o[8]] && yer[K.dis[o[8]].klp] && K.dis[o[8]].klp !== u)); }
  for (const id in K.dis) { const d = K.dis[id], l = yer[d.klp]; if (!l || W[l][d.klp].some(o => o[8] === +id)) continue; let o = null; for (const a in V) for (const u in V[a]) o = o || V[a][u].find(x => x[8] === +id);
    if (!o) { const k = d.kart ? kartP(d.kart, K.y) : [d.ov, ...d.oz]; o = [d.ad, 0, d.mv, yasi(d.dog, K.y), k[0], k.slice(1), '', d.dog, +id, 0]; } W[l][d.klp].push(o); }
  for (const l in W) for (const u in W[l]) { const L = W[l][u], no = new Set(); if (K.klp === u) continue; const kl = () => L.some(o => o[2].includes('KL'));
    if (L.length < 18 || !kl()) { const H = Object.values(V[l]).flat(), var_ = new Set(H.map(o => o[0])), sv = guc11(L) || 60; let n = 0; const ek = mv => { n++; let a = 0; const x = gencYap(l, K.y, sv, 1, mv, H, var_, () => zar(u, K.y, n, a++)); L.push([x.ad, 0, x.mv, x.yas, x.ov, x.oz, '', K.y + 1 - x.yas, -n, 0]); }; if (!kl()) ek('KL'); while (L.length < 18) ek(eksikMv(L.map(o => o[2]))); }
    L.forEach((o, i) => { let a = o[1]; if (!a || no.has(a)) { a = 2; while (no.has(a)) a++; } no.add(a); if (a !== o[1]) L[i] = [o[0], a, ...o.slice(2)]; }); }
  return W;
}
/* Transfer listesi: rakip kulüplerin oyuncuları ve boştakiler */
/* Takımının asıl oyuncusu: asıl mevkisinde ilk sıralarda ya da o yıl lig maçlarının en az beşte üçünde oynamış. "Oynayamıyor" denmez, kiraya da verilmez. L: güce göre sıralı kadro, n: ligdeki takım sayısı */
const asilMi = (L, n) => { const S_ = {}, mc = (n - 1) * S.tekrar(n) * .6; return L.map(o => { const m = o[2][0]; S_[m] = (S_[m] || 0) + 1; return S_[m] <= YERI[m] || (o[10] || 0) >= mc ? 1 : 0; }); };
function pazar(K, V) {
  const W = dunya(K, V), R = [], son = K.c && K.c.i > 0;
  for (const l in W) for (const u in W[l]) { const benim = K.klp === u, kr = new Set((K.kira || []).map(x => x.p.id)), L = W[l][u].filter(o => !kr.has(o[8])).sort((a, b) => b[4] - a[4]), sv = guc11(L), as = asilMi(L, Object.keys(W[l]).length);
    L.forEach((o, i) => { if ((o[8] > 0 || o[8] < -1e4) && !K.alinmaz[o[8]] && !(benim && K.dis[o[8]])) R.push({ id: o[8], o, ad: o[0], mv: o[2], yas: o[3], ov: o[4], klp: benim ? null : u, l: benim ? null : l, sira: i, as: as[i], sv: benim ? 0 : sv, kal: benim ? 0 : Math.min(enCokYil(o[3]), sozKalan(o[8], K.y)), dg: deger(o[4], o[3]) }); }); }
  /* bizim ligden düşmüş kulüplerin oyuncuları ortadan kaybolmaz, oradan da alınır */
  const ben = new Set(K.P.map(p => p.id)); for (const u in V.dus_ || {}) { if (u === K.klp) continue; const [l, H] = V.dus_[u], L = H.filter(o => !ben.has(o[8]) && !K.dis[o[8]]).sort((a, b) => b[4] - a[4]), sv = guc11(L), as = asilMi(L, 20); L.forEach((o, i) => { if (o[8] > 0 && !K.alinmaz[o[8]]) R.push({ id: o[8], o, ad: o[0], mv: o[2], yas: o[3], ov: o[4], klp: u, l, dl: 1, sira: i, as: as[i], sv, kal: Math.min(enCokYil(o[3]), sozKalan(o[8], K.y)), dg: deger(o[4], o[3]) }); }); }
  return R;
}
/* Senin sattığın ve hâlâ o kulüpte olan oyuncu: son satışın kaydı. Bir yıldan eskisi sayılmaz */
const sattin = (K, p) => p.klp ? (K.islem || []).filter(s => s.t === 'sat' && s.ad === p.ad && s.klp === p.klp && s.y >= K.y - 1).pop() || null : null;
/* Kulüp yeni aldığı oyuncuyu ödediğinin altına bırakmaz: aynı sezon üstüne kâr ister, ertesi sezon zararına satmaz */
function istenen(K, p) { if (!p.klp) return 0; const s = sattin(K, p), al = s ? s.b * (s.y === K.y ? 1.35 : 1) : 0; return Math.max(yuv(al), istenenT(K, p)); }
function istenenT(K, p) { return yuv(p.dg * (p.sira < 3 ? 1.5 : p.sira < 11 ? 1.25 : p.sira < 17 ? 1.05 : .85) * (p.kal === 1 ? .65 : 1) * (p.l === K.l && !p.dl ? 1.15 : 1) * (derbi(K.klp, p.klp) ? 1.35 : 1) * (.94 + zar(p.id, K.y, 'f') * .16)); }
const maasIste = (K, p) => yuv(maasN(K, p.ov) * (p.klp ? 1.12 : 1.3) * (.95 + zar(p.id, K.y, 'm') * .15) * (p.sv > guc11(K.P.map(x => satir(x, K.y))) + 3 ? 1.2 : 1));
/* Önü dolu mu: oynadığı her mevkide, dizilişteki yer sayısı kadar daha güçlü oyuncu varsa. Yalnızca asıl işi o mevki olanlar sayılır, dizilişte olmayan mevkide YERI geçer */
const onuDolu = (K, p) => { const t = K.c && K.c.takimlar && K.c.takimlar[0], S_ = t && M.DIZ[t.diz] || []; return p.mv.every(m => { let n = 0; for (const x of K.P) if (x.mv[0] === m && x.ov > p.ov) n++; return n >= (S_.filter(y => y.m === m).length || YERI[m]); }); };
/* Bu sezon kendi yaptığın alımların cezası: dördüncüden başlar, en çok 30. Gerçekte gelenler, altyapıdan çıkanlar ve kiralıklar sayılmaz */
const cokAlim = K => Math.min(30, Math.max(0, (K.islem || []).filter(x => x.y === K.y && x.t === 'al').length - 3) * 3);
/* Gelmek ister mi? 50 ve üstü: evet. Nedeni de döner */
function istek(K, p) {
  const L = K.P.map(x => satir(x, K.y)), b = guc11(L), u = p.ov - b;
  let s = 62 + (K.itibar - 50) * .35; const N = [];
  if (u > 3) { s -= (u - 3) * 4.2; N.push([-(u - 3) * 4.2, 'Kulübünü kendi seviyesinin altında görüyor']); }
  if (p.klp) { const f = b - p.sv; s += kis(f * 2.2, -38, 22); if (f < -2) N.push([f * 2.2, `${p.klp} daha güçlü bir takım`]); else if (f > 2) N.push([f * 2.2, 'Daha büyük bir takıma gelmek istiyor']); if (p.sira > 13 && !p.as) { s += 14; N.push([14, 'Şimdiki takımında oynayamıyor']); } }
  else { s += 16; N.push([16, 'Kulübü yok']); }
  if (p.klp && derbi(K.klp, p.klp)) { s -= 24; N.push([-24, `${p.klp} formasından sonra ezeli rakibe gelmek istemiyor`]); }
  /* Büyük kulübün gelecek vaat eden genci belirgin zayıf takıma inmek istemez */
  if (p.klp && p.yas <= 21 && b - p.sv < -6 && p.ov >= p.sv - 4) { s -= 20; N.push([-20, 'Burada büyümek istiyor']); }
  if (onuDolu(K, p)) { s -= 14; N.push([-14, 'Sende ilk 11\'e giremeyeceğini düşünüyor']); }
  if (p.l && p.l !== K.l && b < 74) { s -= 6; }
  const ca = cokAlim(K); if (ca) { s -= ca; N.push([-ca, 'Bu yıl çok oyuncu aldın, yerinden emin değil']); }
  s += (zar(p.id, K.y, 'i') - .5) * 22; N.sort((a, c) => s >= 50 ? c[0] - a[0] : a[0] - c[0]);
  return { s: Math.round(s), neden: N[0] && (s >= 50) === (N[0][0] > 0) ? N[0][1] : s >= 50 ? 'Teklifini dinlemeye hazır' : 'Şimdiki yerinden memnun' };
}

/* Transfer listesinin kulübe göre sırası: { kimlik: puan }. Önce alınabilen ve ilk 11'i güçlendirenler, sonra kiralık güçlendirenler, alınabilen yedekler, kiralık yedekler, bütçeyi aşanlar, gelmeyecekler; en sonda görüşmeyi kesenler */
const YERI = { KL: 1, STP: 2, BEK: 2, DOS: 1, OS: 2, OOS: 1, KNT: 2, SF: 1 };
/* Yabancı hakkı dolu olan kulüpte yabancı, güç sırasıyla gelmeyeceklerin de altına iner */
/* Mevki süzülüyken o mevkiye göre ölçülür. Süzgeç ekranındır (karSuz), her mevkinin sırası ilk istendiğinde bir kez çıkarılır */
function uygunluk(K, A) { const B = {}, f = () => { const m = typeof karSuz === 'object' && karSuz && karSuz.b || ''; return B[m] ??= uygunlukM(K, A, m); }; return { get: i => f().get(i), kat: { get: i => f().kat.get(i) } }; }
/* İkinci mevkisinde oyuncunun değeri o yerin istediği özelliklerdir, genel gücünü aşmaz: savunması zayıf kanat oyuncusu bek listesinde öne çıkmaz */
const yerGuc = M.yerGuc;
function uygunlukM(K, A, m_) {
  const yb = yabDurum(K);
  const b = guc11(K.P.map(x => satir(x, K.y))), c = Math.max(K.para, 0) + 1e-6, kr = kirAcik(K), ref = {}, R = new Map(), kat = R.kat = new Map() /* 5-2: alınabilen ya da kiralanabilen, 1: gelir ama para yetmez */; for (const m in YERI) { const L = K.P.filter(x => x.mv.includes(m)).map(x => x.ov).sort((x, y) => y - x); ref[m] = L[YERI[m] - 1] ?? b - 12; }
  for (const p of A) { if (p.ov < b - 9) { R.set(p.id, p.ov - 2000); continue; } if (yb.dolu && yabMi(K, p.id)) { R.set(p.id, p.ov - 500); continue; } const s = p.ov > b + 16 ? 0 : istek(K, p).s, f = istenenSimdi(K, p), al = f <= c && s >= 50, ki = !al && kr && s >= 42 && kiraBed(p) <= c && kiraOlur(K, p), my = m_ && p.mv.includes(m_), gy = my ? yerGuc(p, m_) : p.ov, kf = (my ? gy - ref[m_] : Math.max(...p.mv.map(m => p.ov - (ref[m] ?? b)))) - Math.max(0, p.yas - 29) * 1.5, kz = kf + (p.yas <= 22 ? 2 : 0);   /* ekranda 28 yazan yaştan sonra her yıl listeyi aşağı iter */
    if ((K.dene[p.id] || {}).n >= 3) { R.set(p.id, p.ov - 1000); continue; }
    const g = kf >= 1 /* o yerdeki oyuncudan güçlü mü; gençlik yalnız sırayı etkiler */, t = al ? g ? 5 : 3 : ki ? g ? 4 : 2 : s >= 50 ? 1 : 0; kat.set(p.id, t); R.set(p.id, t ? t * 1000 + (t === 1 && g ? 500 : 0) + kz * 3 + gy * .5 + (al ? 8 : ki && s < 50 ? -8 : 0) - (al || ki ? 0 : Math.log(f / (c + .02)) * 3) : p.ov); }
  return R;
}
/* ---- transfer dönemi ---- */
const orta = K => Math.floor(K.c.tur.length / 2);
/* Yaz dönemi ligin ilk haftalarında da açıktır. Ara dönem bir ay sürer: 34-38 haftalık ligde dört lig haftası, kısa ligde orantılı */
const YAZH = 5, yazSon = K => Math.min(YAZH, orta(K) - 1), kisSon = K => Math.min(orta(K) + kis(Math.round(K.c.tur.length / 9), 1, 4), K.c.tur.length - 1);
const donem = K => { const i = K.c.i; return K.c.bitti || K.kov ? null : i < yazSon(K) ? 'yaz' : i >= orta(K) && i < kisSon(K) ? 'kis' : null; }, donemKal = K => { const d = donem(K); return d ? (d === 'yaz' ? yazSon(K) : kisSon(K)) - K.c.i : 0; };
/* Kulübe para teklifi. { ok } | { ist: yeni istenen } | { red } */
/* İlk geri çevrilen makul teklife karşı kulüp bir fiyat söyler (n.kr). Kabul edersen iş biter, başka teklif denersen o fiyat masadan kalkar: karşılıklı pazarlık beklenen bedeli düşürmez (pazarlik.js ile sayıldı) */
function bonservis(K, p, oran) {
  const n = K.dene[p.id] = K.dene[p.id] || { n: 0, i: istenen(K, p) }; if (n.n >= 3) return { red: 1 }; if (oran === 'kr') return n.kr ? { ok: 1, bedel: n.kr } : { red: 1 }; delete n.kr;
  /* Aynı hafta geri çevrilen oran (ya da daha azı) yeniden denenirse cevap değişmez, zar atılmaz */
  const ayni = oran < 1 && n.rh === K.c.i && oran <= n.ro + 1e-6; if (oran < 1) { n.ro = ayni ? n.ro : oran; n.rh = K.c.i; }
  if (oran < 1 && derbi(K.klp, p.klp)) { n.n++; return n.n >= 3 ? { red: 1 } : { ist: n.i, kal: 3 - n.n, der: 1 }; }   // ezeli rakip pazarlık etmez
  if (oran >= 1 || !ayni && Math.random() < kis((oran - .74) * 3.2, 0, .8)) return { ok: 1, bedel: yuv(n.i * oran) };
  n.n++; if (n.n >= 3) return { red: 1 }; const eski = n.i; if (oran < .75) n.i = yuv(n.i * 1.05); else if (n.n === 1) n.kr = yuv(n.i * (oran + (1 - oran) * (.76 + zar(p.id, K.y, 'krs') * .22))); return { ist: n.i, kal: 3 - n.n, zam: n.i > eski, kr: n.kr };
}
const istenenSimdi = (K, p) => K.dene[p.id] ? K.dene[p.id].i : istenen(K, p);
/* Oyuncuyla anlaşma: maaş oranı (istediğine göre) ve süre */
const anlasRed = (K, p, bedel, oran, yil) => { const i = istek(K, p), s = i.s + (oran - 1) * 60 + (p.yas >= 31 && yil >= 3 ? 8 : 0) - (p.yas < 24 && yil >= 5 ? 5 : 0); return s < 50 ? { red: 1, neden: i.s < 50 ? i.neden : oran < 1 ? 'Önerdiğin maaşı az buldu' : 'Bu kadar uzun sözleşme istemiyor' } : bedel > K.para + 1e-6 ? { red: 1, neden: 'Kasada bu para yok' } : K.P.length >= 32 ? { red: 1, neden: 'Kadron dolu. En çok 32 oyuncun olabilir' } : null; };
/* Yabancı sınırı: kulübün en çok kaç yabancısı olabilir, [o yıldan başlayarak, sayı]; 99 sınır yok. Yalnızca yeni alımı durdurur, eldeki kadroya ve gerçekte gelenlere dokunmaz. Türkiye: TFF'nin basına verdiği tablo (2011'de transfer sınırı kalktı). İtalya: 1980'e kadar yasak, 1992'den beri sınır yalnızca maç kadrosunda. Yılları kaynaktan kesinleşmeyen ligler yazılmadı */
const YAB = { TR: [[1977, 2], [1989, 3], [1996, 4], [1998, 5], [2001, 6], [2002, 8], [2004, 6], [2007, 8], [2010, 10], [2011, 99], [2013, 10], [2014, 8], [2015, 14], [2024, 12]], IT: [[1975, 0], [1980, 1], [1982, 2], [1988, 3], [1992, 99]] }, YERLI = { TR: ['Türkiye'], IT: ['İtalya', 'San Marino'] };
const yabSinir = (l, y) => { const x = (YAB[l] || []).filter(x => x[0] <= y).pop(); return x && x[1] < 99 ? x[1] : null; };
/* u: "Uruguay/İtalya" gibi, ikisinden biri yerliyse yerli sayılır */
const yabanciMi = (u, l) => !!u && !!YERLI[l] && !u.split('/').some(x => YERLI[l].includes(x));
/* Yerli sayılan oyuncular (yerli.js, araclar/yerli_verisi.js üretir): { lig: kimlikler, artan sırada, farklar 36 tabanında }. Uyruğu bilinmeyen de yerli sayılır */
const YRL = {}, yerliSet = l => YRL[l] ||= g.YERLI_ID && g.YERLI_ID[l] ? new Set(['', l].flatMap(a => { let t = 0; return (g.YERLI_ID[a] || '').split(' ').map(x => t += parseInt(x, 36)); })) : null;
/* Dosyayı yalnızca sınırı olan ligde ister, bir kez indirir. Transfer listesi çizilmeden beklenir */
let yrS = null; const yerliYukle = K => yabSinir(K.l, K.y) == null || g.YERLI_ID || typeof document === 'undefined' ? Promise.resolve() : yrS ||= new Promise(ok => { const x = document.createElement('script'); x.src = typeof veriYolu === 'function' ? veriYolu('yerli.js') : 'yerli.js'; x.onload = () => ok(); x.onerror = () => { yrS = null; x.remove(); ok(); }; document.head.append(x); });
/* true yabancı, false yerli ya da sınır yok, null bilgi daha gelmedi. Altyapı ve kurgu oyuncusu yerlidir */
const yabMi = (K, id) => { if (!(id > 0) || yabSinir(K.l, K.y) == null) return false; const s = yerliSet(K.l); return s ? !s.has(id) : null; };
/* { n: sınır ya da null, var: eldeki yabancı, dolu: yenisi alınamaz, hazir: bilgi geldi mi } */
function yabDurum(K) { const n = yabSinir(K.l, K.y); if (n == null) return { n, var: 0, dolu: false, hazir: true }; const hazir = !!yerliSet(K.l), v = hazir ? K.P.filter(p => p.id > 0 && !p.yon && yabMi(K, p.id)).length : 0; return { n, var: v, dolu: !n || hazir && v >= n, hazir }; }
/* Bu oyuncu yabancı hakkına takılıyor mu: '' takılmaz, 'dolu', 'yasak', 'bekle' bilgi yolda */
const yabEngel = (K, p, d = yabDurum(K)) => { if (d.n == null || !(p.id > 0)) return ''; const y = yabMi(K, p.id); return y == null ? 'bekle' : y && d.dolu ? d.n ? 'dolu' : 'yasak' : ''; };
/* Bugün alabilir misin: bonservise ya da kiraya paran yetiyor, oyuncu geliyor, kulübü görüşmeyi kesmedi, yabancı hakkın var, kadronda yer var */
const alabilir = (K, p, d = yabDurum(K)) => { if ((K.dene[p.id] || {}).n >= 3 || K.P.length >= 32 || yabEngel(K, p, d)) return false; const c = Math.max(K.para, 0) + 1e-6, s = istek(K, p).s; return istenenSimdi(K, p) <= c && s >= 50 || s >= 42 && kirAcik(K) && kiraBed(p) <= c && kiraOlur(K, p); };
/* Oyuncunun imza atacağı en düşük maaş oranı (istediği 1). 1'in altında çıkarsa 1, artırmak da yetmezse null */
const maasGerek = (K, p, yil = 1) => { const s = istek(K, p).s, ek = (p.yas >= 31 && yil >= 3 ? 8 : 0) - (p.yas < 24 && yil >= 5 ? 5 : 0), o = Math.max(1, Math.ceil((1 + (50 - s - ek) / 60) * 100) / 100); return o > 1.3 ? null : o; };
/* Bazı oyuncular maaşta anlaştıktan sonra tek bir şart koyar: { t: 'oyna' düzenli oynama sözü | 'yil' bir yıllık sözleşme | 'ilgi' başka kulüp de istiyor, n: neden, u: kulüp, gel: şart reddedilse de gelir mi }. Oyuncunun yaşı, gücü ve takımındaki yeri belirler; aynı sezon hep aynı şartı koyar */
const SARTP = .4;
function sart(K, p, bedel, oran, yil) {
  yil = Math.min(yil, enCokYil(p.yas)); if (zar(p.id, K.y, 'sart') >= SARTP || anlasRed(K, p, bedel, oran, yil)) return null;
  const b = guc11(K.P.map(x => satir(x, K.y))), L = [], kal = K.c.tur.length - K.c.i; if (kal >= 8 && p.yas <= 32 && p.ov >= b - 4) { const n = p.klp && p.sira > 13 && !p.as ? 'yedek' : p.yas <= 22 ? 'genc' : p.ov >= b + 3 ? 'guclu' : null; if (n) L.push({ t: 'oyna', n }); }
  if (yil > 1 && p.yas >= 31) L.push({ t: 'yil', n: 'yas' }); else if (yil > 1 && p.yas >= 24 && p.ov >= b + 4) L.push({ t: 'yil', n: 'guclu' });
  if (p.klp && oran < 1.2 && p.yas < 31 && p.ov >= b) { const R = K.c.takimlar.slice(1).filter(t => t.ad !== p.klp && Math.abs(t.guc - p.ov) <= 5); if (R.length) L.push({ t: 'ilgi', u: R[Math.floor(zar(p.id, K.y, 'ilgi') * R.length)].ad }); }
  return L.length ? { ...L[Math.floor(zar(p.id, K.y, 'sart2') * L.length)], gel: istek(K, p).s + (oran - 1) * 60 >= 64 } : null;
}
/* soz: oyuncunun düzenli oynama şartı kabul edildi, forma sözüne dönüşür (dert.js) */
function anlas(K, p, bedel, oran, yil, soz, y0) {
  yil = Math.min(yil, enCokYil(p.yas)); const red = anlasRed(K, p, bedel, oran, y0 || yil); if (red) return red;
  isle(K, 'alis', -bedel); K.har = yuv(K.har + bedel); const P = yeniP(K, p.o, { ger: 0, maas: yuv(maasIste(K, p) * oran), soz: K.y + yil - 1, bed: bedel, esk: p.klp, dnm: donem(K) || 'kis' }); if (K.c && p.klp && derbi(K.klp, p.klp)) tarOyna(K, 8, `${p.ad} transferi şehri karıştırdı. ${p.klp} taraftarı öfkeli, seninkiler bayram ediyor.`); else if (K.c && yildiz(K, p.ov)) tarOyna(K, 6, `${p.ad} transferine bayıldılar.`); const ds = K.dis[p.id]; if (ds && ds.pot) { P.pot = ds.pot; P.th = ds.th; } if (soz && K.c) { P.mo = 0; P.sz = globalThis.DERT.yeniSoz(K); } K.P.push(P); delete K.dis[p.id];
  takimaKat(K, P, p.klp); haber(K, `${p.ad} ${p.klp ? `${p.klp} takımından` : 'bonservissiz'} geldi${bedel ? `, ${para(bedel, K.y)}` : ''}.`); K.islem.push({ y: K.y, h: K.c.i, t: 'al', ad: p.ad, klp: p.klp, b: bedel, ov: p.ov }); return { ok: 1 };
}
/* Ligdeki ve kupalardaki rakip takım */
const takimBul = (K, ad) => [K.c, ...(K.kup || [])].flatMap(c => c.takimlar.slice(1)).find(t => t.ad === ad);
/* Lig nesnesindeki takımlara işle */
function takimaKat(K, P, eski) { if (!K.c) return; const t = K.c.takimlar[0]; t.L.push(lg(satir(P, K.y))); t.d.push(S.durum()); const e = eski && takimBul(K, eski); if (e) { const i = e.L.findIndex((o, j) => o[10] === P.id && !e.d[j].st); if (i >= 0) e.d[i].st = 1; } }
function cikar(K, id, yeni) {
  const n = K.P.findIndex(p => p.id === id), P = K.P[n]; K.P.splice(n, 1); if (!K.c) return P; const t = K.c.takimlar[0], i = t.L.findIndex((o, j) => o[10] === id && !t.d[j].st); if (i >= 0) { t.d[i].st = 1; if (Array.isArray(t.ilk)) t.ilk = t.ilk.map(x => x === i ? -1 : x); }   // giden oyuncu kayıtlı ilk 11'den de çıkar, yeri maça kadar boş kalır
  const y = yeni && takimBul(K, yeni); if (y) { const no = new Set(y.L.map(o => o[1])); let a = P.no; while (no.has(a)) a++; y.L.push(lg([P.ad, a, P.mv, yasi(P.dog, K.y), P.ov, P.oz, '', P.dog, P.id])); y.d.push(S.durum()); } cagir(K); return P;
}
const satabilir = (K, id) => { const k = K.P.filter(p => p.id !== id); return k.length >= 15 && k.filter(p => p.mv.includes('KL')).length >= 1; };

/* Yeni gelen oyuncu bir sonraki transfer dönemine kadar satılmaz: yazın gelen ara dönemde, ara dönemde gelen yazın satılabilir */
const yeniGel = (K, p) => !!p && p.gel === K.y && !!K.c && !!p.dnm && (p.dnm === 'kis' || K.c.i < orta(K));
/* Satıştan kasaya giren. Bedelini yönetimin ödediği oyuncuda ilk sezon bizim ödediğimiz kadarı, ikinci sezon artanın yarısı kulüpte kalır */
const satPay = (K, p, b) => p.yon && K.y - p.gel < 2 ? yuv(Math.min(b, (p.bed || 0) + Math.max(0, b - (p.bed || 0)) * (K.y > p.gel ? .5 : 0))) : b;
/* Oyuncularına gelen teklifler. tek: satış listesine koyduğun oyuncu, suz: bu hafta sırası gelenler. Aynı sezon alınan oyuncuya kimse ödediğinden çok fazlasını vermez */
function teklifUret(K, V, tek, suz) {
  const W = dunya(K, V), A = []; for (const l in W) for (const u in W[l]) if (u !== K.klp) A.push([u, l, guc11(W[l][u]), W[l][u].map(o => o[4]).sort((a, b) => b - a)[13] || 50]);
  const sr = K.P.slice().sort((a, b) => b.ov - a.ov);
  for (const p of tek ? [tek] : suz ? sr.filter(suz) : sr) { if (p.krl || yeniGel(K, p) || K.teklif.some(t => t.id === p.id)) continue; const yas = yasi(p.dog, K.y), dg = deger(p.ov, yas), n = sr.indexOf(p); let ol = p.lis ? .85 : n < 4 ? .22 : n < 12 ? .1 : .05; if (p.mut) ol = Math.max(ol, .6); if (yas > 36 && !p.lis) continue; if (yas > 33) ol *= .25; else if (yas > 31) ol *= .5; if (!tek && Math.random() > ol) continue;
    const U = A.filter(a => p.ov >= a[3] - 1 && p.ov <= a[2] + 7 && (yas < 32 || a[2] <= p.ov + (yas > 33 ? 0 : 3)) /* yaşlı oyuncuyu, onu ilk 11'de oynatacak kulüp ister */ && a[2] >= (p.lis ? 0 : guc11(K.P.map(x => satir(x, K.y))) - 4)); if (!U.length) continue; const k = tek ? 1 + Math.floor(Math.random() * 2) : 1;
    for (let i = 0; i < k; i++) { const a = U[Math.floor(Math.random() * U.length)]; if (K.teklif.some(t => t.id === p.id && t.klp === a[0])) continue; let b = dg * (p.lis ? .7 + Math.random() * .3 : .95 + Math.random() * .4) * (p.soz <= K.y + 1 ? .7 : 1); if (p.dnm && p.gel === K.y && !p.yon) b = Math.min(b, Math.max((p.bed || 0) * 1.1, dg * .3)); if (b > butce(boyBul(a[1], a[0], K.y, a[2]), a[1], K.y, a[0]) * .9) continue;   // parası olmayan kulüp istemez
      K.teklif.push({ id: p.id, klp: a[0], l: a[1], b: yuv(b), sv: a[2] }); } }
}
/* Başka kulüpteki eski oyuncun. Kendi yetiştirdiğin genç orada büyümeyi sürdürür */
const disari = (K, P, klp) => ({ klp, son: K.y + (P.pot ? 12 : 3), ad: P.ad, mv: P.mv, dog: P.dog, ov: P.ov, oz: P.oz, ...(P.pot ? { pot: P.pot, th: P.th } : {}) });
function teklifYanit(K, t, ne) {   // ne: 'kabul' | 'artir' | 'red'
  const p = K.P.find(x => x.id === t.id), sil = () => K.teklif.splice(K.teklif.indexOf(t), 1);
  if (ne === 'artir') { if (t.art) return { red: 1 }; t.art = 1; const z = Math.random(); if (z < .45) { t.b = yuv(t.b * 1.2); return { ist: t.b }; } if (z < .75) return { son: 1 }; sil(); return { cekildi: 1 }; }
  if (ne === 'red') { sil(); if (t.sv > guc11(K.P.map(x => satir(x, K.y))) + 3 && !p.lis) { p.mut = 1; moralOyna(K, p.id, -14); return { mutsuz: 1 }; } return {}; }
  if (!satabilir(K, t.id)) return { olmaz: 1 }; const net = satPay(K, p, t.b); sil(); K.teklif = K.teklif.filter(x => x.id !== t.id); isle(K, 'satis', net); K.gir = yuv(K.gir + net); if (derbi(K.klp, t.klp)) tarOyna(K, -14, `${p.ad} ezeli rakibe satıldı, bunu affetmiyorlar.`); else if (yildiz(K, p.ov)) tarOyna(K, -8, `${p.ad} satıldığı için sana kızgınlar.`); const P = cikar(K, t.id, t.klp);
  K.dis[P.id] = disari(K, P, t.klp); haber(K, `${P.ad}, ${t.klp} takımına satıldı, ${para(t.b, K.y)}.${net < t.b ? ` ${para(t.b - net, K.y)} yönetime döndü.` : ''}`); K.islem.push({ y: K.y, h: K.c.i, t: 'sat', ad: P.ad, klp: t.klp, b: t.b, ov: P.ov }); return { ok: 1, net };
}
/* Gitmek isteyen oyuncunun morali, gönlü alınana kadar düşüktür: her hafta MUTM'ye iner. Güzel bir söz onu o haftalığına kaldırır */
const MUTM = 42, mutsuz = K => new Set(K.P.filter(p => p.mut).map(p => p.id));
function mutMoral(K) { const M_ = mutsuz(K), t = K.c && K.c.takimlar[0]; if (t && M_.size) t.L.forEach((o, i) => { if (M_.has(o[10]) && !t.d[i].st && t.d[i].m > MUTM) t.d[i].m = MUTM; }); }
function moralOyna(K, id, n) { const t = K.c.takimlar[0], i = t.L.findIndex((o, j) => o[10] === id && !t.d[j].st); if (i >= 0) t.d[i].m = kis(t.d[i].m + n, 15, 92); if (n <= 0) mutMoral(K); }
/* Bütün takımın morali */
const hepMoral = (K, n) => { K.c.takimlar[0].d.forEach(d => { if (!d.st) d.m = kis(d.m + n, 15, 92); }); if (n <= 0) mutMoral(K); };
function birak(K, id) { const p = K.P.find(x => x.id === id), b = tazminat(K, p); if (!satabilir(K, id)) return { olmaz: 1 }; isle(K, 'tazminat', -b); cikar(K, id); K.alinmaz[id] = K.y; haber(K, `${p.ad} ile yollar ayrıldı${b ? `, tazminat ${para(b, K.y)}` : ''}.`); return { ok: 1 }; }
/* Gönderilen oyuncunun kalan yıllarının yarısı. Gerçeğe yakın maaşlı kariyerde bu sezonun kalan maaşı da ödenir, yoksa kadroyu boşaltmak kasayı doldururdu */
const tazminat = (K, p) => yuv(p.maas * (Math.max(0, p.soz - K.y) * .5 + (K.mk && K.c ? Math.max(0, 1 - K.c.i / K.c.tur.length) : 0)));
/* Sözleşme yenileme. yeniMaas: oyuncunun istediği maaş, verilince her zaman imzalar. Gitmek isteyen ve takımın çok üstündeki oyuncu daha çok ister. Azı risktir */
const yenIst = (K, p) => 70 - Math.max(0, p.ov - guc11(K.P.map(x => satir(x, K.y))) - 6) * 5 - (p.mut ? 25 : 0) + (K.itibar - 50) * .2;
const yeniMaas = (K, p) => yuv(Math.max(p.maas * .9, maasN(K, p.ov) * (p.mut ? 1.35 : 1.08)) * Math.max(1, 1 + (50 - yenIst(K, p)) / 80));
function yenile(K, p, oran, yil) { if (oran < 1 && yenIst(K, p) + (oran - 1) * 80 < 50) { p.yred = (p.yred || 0) + 1; return { red: 1 }; } p.maas = yuv(yeniMaas(K, p) * oran); p.soz = K.y + yil; p.mz = 0; p.kir = 0; if (p.mut) { p.mut = 0; if (K.c) moralOyna(K, p.id, 13); } p.yred = 0; if (p.ger) p.ger = 1; return { ok: 1 }; }

/* ---- kiralık ---- */
/* Kiraladığın oyuncu K.P içindedir (krl: asıl kulübü), sezon sonunda döner, maaşının yarısını ödersin. Kiraya verdiğin K.kira içinde bekler, yazın gelişmiş döner */
const kiraBed = p => yuv(p.dg * .08), KIRA_N = 3;
const kiraOlur = (K, p) => !!p.klp && !p.as && !sattin(K, p) && !derbi(K.klp, p.klp) && (p.sira >= 11 && p.yas <= 31 || p.sira >= 6 && p.yas <= 21) && p.ov <= guc11(K.P.map(x => satir(x, K.y))) + 1;   // yıldızını kimse kiralamaz: takımının seviyesinden iyisi yalnızca satılık
function kirala(K, p) {
  const i = istek(K, p), b = kiraBed(p); if (!donem(K) || !kiraOlur(K, p)) return { red: 1, neden: 'Kulübü kiralık vermiyor' }; if (K.P.filter(x => x.krl).length >= KIRA_N) return { red: 1, neden: `En çok ${KIRA_N} kiralık oyuncun olabilir` }; if (i.s < 42) return { red: 1, neden: i.neden }; if (b > K.para + 1e-6) return { red: 1, neden: 'Kasada bu para yok' }; if (K.P.length >= 32) return { red: 1, neden: 'Kadron dolu. En çok 32 oyuncun olabilir' };
  isle(K, 'alis', -b); K.har = yuv(K.har + b); const P = yeniP(K, p.o, { ger: 0, soz: K.y, krl: p.klp, esk: p.klp }); K.P.push(P); takimaKat(K, P, p.klp); haber(K, `${p.ad}, ${p.klp} takımından sezon sonuna kadar kiralandı.`); K.islem.push({ y: K.y, t: 'kir', ad: p.ad, klp: p.klp, b, ov: p.ov }); return { ok: 1 };
}
/* Oyuncunu oynatacak kulüpler: gücü ona yakın ya da biraz altında olanlar */
function kiraTalip(K, V, p) {
  if (p.krl || !(p.id > 0 || p.pot)) return []; const W = dunya(K, V), A = [], ulk = l => (S.LIGA[l] || [])[1], yk = l => l === K.l ? 0 : ulk(l) === ulk(K.l) ? 1 : 4;
  for (const l in W) for (const u in W[l]) { if (u === K.klp || derbi(K.klp, u)) continue; const f = guc11(W[l][u]) - p.ov; if (f < 5 && f > -9) A.push({ u, l, s: Math.round(guc11(W[l][u])), p: Math.abs(f + 1) + yk(l) + zar(u, p.id, K.y) * 3 }); }
  return A.sort((a, b) => a.p - b.p).slice(0, 3);
}
function kiraVer(K, id, t) { if (!donem(K) || !satabilir(K, id)) return { olmaz: 1 }; const P = cikar(K, id, t.u); K.teklif = K.teklif.filter(x => x.id !== id); K.kira.push({ p: P, u: t.u }); K.dis[id] = { ...disari(K, P, t.u), son: K.y }; haber(K, `${P.ad} sezon sonuna kadar ${t.u} takımına kiralandı.`); K.islem.push({ y: K.y, t: 'kve', ad: P.ad, klp: t.u, b: 0, ov: P.ov }); return { ok: 1 }; }

/* ---- gelirler ---- */
/* Kasaya giren çıkan her şey deftere yazılır */
const isle = (K, a, v) => { K.para = yuv(K.para + v); K.mali[a] = yuv((K.mali[a] || 0) + v); if (v > 0 && PAYLI.has(a)) isle(K, 'gider', -yuv(v * giderPay(K))); };
/* Büyük kulübün stadı, personeli ve vergisi de büyüktür: ek gelirlerin bir kısmı bunlara gider */
/* Yönetimin sabrı: son üç sezonda tutturduğun her hedef, kötü gidişte sana zaman kazandırır */
/* Yönetimin sabrı: son yılların başarısı ve kulüpteki ilk sezon, kaçan hedefin bedelini azaltır. yaris: hedefin üstte kalan kısmı, ilk üçte ve hedefe en çok iki sıra uzak */
const ilkYil = K => !(K.gecmis || []).some(x => x.klp === K.klp), yaris = (K, s) => s <= 3 && s - K.hedef <= 2, sabir = K => (ilkYil(K) ? .6 : 1) * (1 - .16 * basari(K)), basari = K => (K.gecmis || []).filter(x => x.klp === K.klp && x.y < K.y && x.y >= K.y - 3 && /Şampiyon|tuttu/.test(x.son)).length;
/* Yönetimin ekranda görünen havası: güven, ligdeki sıranın, hedefin ve son beş maçın izin verdiğinden iyi görünmez. Kovma kararı K.guven ile verilir, buradan etkilenmez. Dönen: { v: 0-100, s: kısa gerekçe } */
function yonetim(K, g = 0) {
  const c = K.c, G = K.guven; if (!c || !c.takimlar) return { v: G, s: '' }; const O_ = c.tur.filter(t => t.m.some(m => m[2] && (m[0] === 0 || m[1] === 0))), T = S.tablo(c.takimlar.map((_, i) => i), (g ? O_.slice(0, -g) : c.tur).flatMap(t => t.m)), i = T.findIndex(x => x.i === 0), x = T[i], s = i + 1, f = x ? [...x.f].slice(-5) : [], w = f.filter(q => q === 'G').length, n = c.takimlar.length;
  if (!x || x.o < 3) return { v: G, s: '' }; let v = G; const tav = t => { v = Math.min(v, t); }, a = s - K.hedef, d = s > n - duser(K), gec = x.o >= 5, az = c.bitti && a <= 0 && s > K.bekl && !d && !(K.sat && K.sat.cik) /* hedef tuttu ama kadronun beklenen sırası daha iyiydi: K.guven aynı kalır, ekrandaki hava 'Çok memnun' olmaz */; if (az) tav(70);
  if (gec) { if (d) tav(x.o > c.tur.length * .6 ? 26 : 36); else if (a > 0) tav(yaris(K, s) ? 70 : a < 3 ? 54 : a < 6 ? 46 : 36); if (!w && !c.bitti) tav(50); else if (w === 1 && !c.bitti) tav(70); } else if (f.filter(q => q === 'M').length >= 3) tav(50);
  if (g) return { v, s: '' }; if (!c.bitti && O_.length > 7) v = [v, yonetim(K, 1).v, yonetim(K, 2).v].sort((p, q) => p - q)[1];
  const L = []; if (gec || c.bitti) L.push(c.bitti ? a > 0 ? `Ligi ${s}. sırada bitirdin, hedef tutmadı.` : az ? 'Hedef tuttu ama bu kadrodan daha iyisi bekleniyordu.' : 'Hedefi tutturdun.' : d ? `${s}. sıradasın, düşme hattının içinde.` : a > 0 ? `${s}. sıradasın, hedefin gerisinde.` : `${s}. sıradasın, hedefin içinde.`);
  if (!c.bitti && f.length > 4 && w !== 2 && w !== 3) L.push(w > 3 ? `Ligde son beş maçta ${w} galibiyet aldın.` : w ? 'Ligde son beş maçta tek galibiyetin var.' : 'Ligde son beş maçın hiçbirini kazanamadın.');
  if (G < 22) L.push('Birkaç kötü sonuç daha seni işinden edebilir.'); else if (v < 55 && !c.bitti) L.push(K.bekl >= n - 3 && G >= 38 ? 'Sabırlılar, kadron ligin en zayıflarından.' : ilkYil(K) ? G >= 50 ? 'İlk sezonun, sana zaman tanıyorlar.' : `İlk sezonun diye bekliyorlar ama sabır azalıyor.${a > 0 ? K.hedef > 1 ? ` En az ${K.hedef}. sıraya çık.` : ' 1. sıraya çık.' : ''}` : G < 38 ? 'Sabırları azalıyor, kazanman gerek.' : basari(K) ? 'Tutturduğun eski hedefler sana zaman kazandırıyor.' : 'Şimdilik seninle sürdürüyorlar.');
  return { v: Math.round(v), s: L.join(' ') };
}
/* Lig bitti, sezon daha kapanmadı: çıktık mı, düştük mü. { cik: yeni lig } | { dus: 1 } | {} */
function sonDurum(K) { const c = K.c; if (!c || !c.bitti || K.kov) return {}; const T = sonTablo(K), u = S.ligOz(K.l).ust; return T.indexOf(K.klp) >= T.length - duser(K) ? { dus: 1 } : u && S.cikan(T, cikSay(K), playofSon(K, T)).includes(K.klp) ? { cik: u } : {}; }
/* Yazın kasada kalan paradan yönetimin aldığı pay: küçük kulüp kazandığıyla büyür, devlerde çoğu borca, stada ve vergiye gider */
const kasaPay = K => kis(.25 + (K.boy - 62) * .03, .25, .88);
const PAYLI = new Set(['sponsor', 'avrupa', 'kupa', 'odul']), giderPay = K => kis((K.boy - 66) * .024, 0, .55);
/* Kadronun bu sezon beklenen galibiyeti (gal) ve ilk h içinde bitirme olasılığı p(h). Bütün lig maçları maç motorunun gol eğrisinden (BEKG) geçer, sıra 600 puan çekilişinden sayılır. SPS: kadroların sezon içinde değişen gücünün payı, SPK: baştan sona oynanan sezonda güç farkının kalan etkisi (üç ligde maç motoruyla sayıldı). Kadro değişmedikçe bir kez hesaplanır */
const SPB = new WeakMap(), SPS = 1.6, SPK = .9;
function sezonBek(K) {
  const c = K.c, an = K.P.map(p => p.id + ':' + p.ov).join(), x = SPB.get(c); if (x && x.an === an) return x;
  const G = c.takimlar.map((t, i) => i ? t.guc : S.takim({ ad: t.ad, yl: K.y, L: K.P.map(p => lg(satir(p, K.y))) }).guc), N = G.length, w = S.puanY(c), mu = Array(N).fill(0), vr = Array(N).fill(0), O = {}, D_ = []; let gal = 0, t = 7;
  const po = l => { let q = Math.exp(-l); return Array.from({ length: 10 }, (_, i) => i ? q *= l / i : q); }, ol = f => O[f = Math.round(f * 2) / 2] ??= ((A, B) => { let g = 0, b = 0; A.forEach((p, i) => B.forEach((q, j) => { if (i > j) g += p * q; else if (i === j) b += p * q; })); return [g, b]; })(po(BEKG(f)), po(BEKG(-f)));
  const yz = (i, f) => { const [g, b] = ol(f), m = g * w + b; mu[i] += m; vr[i] += g * w * w + b - m * m; if (!i) gal += g; }; for (const [a, b] of c.tur.flatMap(t => t.m)) { const f = (G[a] - G[b]) * SPK + EVG; yz(a, f); yz(b, -f); }
  const r = () => { t = t + 0x6D2B79F5 | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }, sp = mu.map((_, i) => Math.sqrt(vr[i] + (SPS * .025 * w * c.tur.length) ** 2)); for (let n = 0; n < 600; n++) { const P = mu.map((m, i) => m + sp[i] * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())); D_.push(P.filter(p => p > P[0]).length + 1); }
  D_.sort((a, b) => a - b); const y = { an, gal, p: h => D_.filter(s => s <= h).length / 600, ara: [D_[60], D_[539]] }; SPB.set(c, y); return y;
}
/* Her yaz üç sponsor teklifi: { ad, sabit, gal: galibiyet başına, h, hp: ligi ilk h içinde bitirince }. Primler kadronun beklentisinden çıkar: beklenen sezonda üçü de aynı parayı verir, risk alana SPR kadar fazlası düşer. Hedef, olasılığı üçte biri geçen en zorudur; küme düşülmeyen sezonda (K.c.dus 0) ligde kalmak hedef olmaz, en kolayı basamakların en genişidir (üst yarı ya da ilk 6).
   Eski kayıtta imzalı olanda h yoktur: sam şampiyonluk, uc ilk üç primi */
const SPR = 1.03, spOran = K => .42 + K.itibar * .0016;
/* Alt lig desteği (altPay) sponsorun değil yönetimin parasıdır: sponsora katılmaz, karşılığını sezon açılırken yönetim verir, yıllık toplam değişmez */
function altDestek(K) { if (K.spd === K.y) return; K.spd = K.y; const f = yuv((butceK(K.boy, K.l, K.y) - butce(K.boy, K.l, K.y)) * spOran(K) * (1 - giderPay(K))); if (f > 0) isle(K, 'yonetim', f); }
function sponsorlar(K) { const b = butce(K.boy, K.l, K.y) * spOran(K) * (K.avr === 'cl' ? 1.2 : K.avr === 'uefa' ? 1.08 : 1), B = sezonBek(K), n = K.c.takimlar.length;
  const ds = K.c.dus ?? dusen(n), H = [1, 3, 6, Math.ceil(n / 2)], kal = ds ? n - ds : Math.max(...H.filter(x => x < n)), h = H.find(x => x < kal && B.p(x) > 1 / 3) || kal, p = Math.max(.02, B.p(h)), hp = b * Math.min(.5 / p, 1.4), gal = Math.max(1, B.gal);
  return [{ ad: 'Garantili anlaşma', sabit: ince(b), gal: 0 }, { ad: 'Galibiyet primli', sabit: ince(b * .5), gal: ince(b * (SPR - .5) / gal), bg: Math.round(B.gal) }, { ad: 'Hedef primli', sabit: ince(b * SPR - hp * p), gal: 0, h, hp: ince(hp) }]; }
/* İlk h haftanın sonunda sponsordan hak edilen: sabit payın o güne düşeni ve lig galibiyetlerinin primi. Kasaya her hafta bunun yuvarlanmış artışı girer, küçük tutarlar kaybolmaz ve sezon toplamı sözleşmeyi tutar */
const spHak = (K, h) => { const c = K.c, f = m => m[2] ? (m[2][0] - m[2][1]) * (m[0] === 0 ? 1 : m[1] === 0 ? -1 : 0) : 0; return K.sp.sabit * h / c.tur.length + (K.sp.gal || 0) * c.tur.slice(0, h).flatMap(t => t.m).filter(m => f(m) > 0).length; };
const sponsorSec = (K, i) => { altDestek(K); K.sp = sponsorlar(K)[i]; haber(K, `Yeni sponsorla imzalandı: ${K.sp.ad.toLocaleLowerCase('tr')}.`); };

/* ---- antrenman ---- */
/* Haftanın yükü. k: kondisyon, m: moral, g: gelişme hızı, gen: 21 yaş ve altının hızı. Kimin neye çalıştığı ve gelişim antrenman.js içindedir */
const ANT = { den: { ad: 'Dengeli', a: 'Herkes yavaş yavaş gelişir.', k: 0, m: 0, g: .006, gen: .012 }, din: { ad: 'Dinlenme', a: 'Yorgunluk atılır, moral yükselir. Gelişme durur.', k: .5, m: 2, g: 0, gen: 0 }, yog: { ad: 'Yoğun', a: 'Hızlı gelişirler ama maça yorgun çıkarlar.', k: -6, m: -1, g: .018, gen: .03 }, gen: { ad: 'Gençlere özel', a: '21 yaş ve altı hızla gelişir, diğerleri yerinde sayar.', k: 0, m: 0, g: 0, gen: .055 } };
const AN = () => g.ANTRENMAN || require('./antrenman.js'), antrenman = K => AN().hafta(K);

/* ---- tesisler ---- */
/* K.ts: { stat, alt, ant: 0-5 seviye, b0: göreve başlarken stat seviyesi, yap: bu sezon yapılan iş }. Sezonda tek iş yapılır, yazın açılır */
const TESIS = { alt: { ad: 'Altyapı', a: 'Yazın daha yetenekli gençler çıkar.' }, stat: { ad: 'Stat', a: 'Bilet geliri artar.' }, ant: { ad: 'Antrenman tesisi', a: 'Oyuncular daha hızlı gelişir.' } };
const tesisBas = K => { const n = kis(Math.floor((K.boy - 60) / 7), 0, 3); return { stat: n, alt: n, ant: n, b0: n, yap: null }; };
const tesisBed = (K, a) => yuv(butce(Math.max(K.boy, 68), K.l, K.y) * (.22 + .16 * K.ts[a]));
const statC = K => 1 + .1 * (K.ts.stat - K.ts.b0);
function tesisYap(K, a) { const b = tesisBed(K, a); if (K.ts.yap) return { hata: 'Bu sezon bir iş sürüyor. Yenisi gelecek sezon başlayabilir.' }; if (K.ts[a] >= 5) return { hata: 'Daha iyisi yok.' }; if (b > K.para) return { hata: 'Kasada bu para yok.' }; isle(K, 'tesis', -b); K.ts.yap = a; haber(K, `${TESIS[a].ad} yenileniyor, yazın açılacak.`); tarOyna(K, 3, 'Kulübe yatırım yapılmasından memnunlar.'); return { ok: 1 }; }

/* ---- altyapı ---- */
/* Gerçekte olmayan gençler. Adları ülkenin ad ve soyadlarından, özellik dağılımları aynı mevkideki gerçek bir oyuncudan gelir. pot: gizli tavan, th: altyapı hocasının tahmini */
const MVS = ['KL', 'STP', 'STP', 'BEK', 'BEK', 'DOS', 'OS', 'OS', 'OOS', 'KNT', 'KNT', 'SF', 'SF'];
function gencler(K, V, y) {
  const A = adlar(ulkesi(K.l, y), y); if (!A) return []; const [ad, sy] = A, R = Math.random, tut = a => a[Math.floor(R() * a.length)], L = Object.values(V[K.l]).flat(), var_ = new Set([...L.map(o => o[0]), ...K.P.map(p => p.ad)]), S_ = [], a = K.ts.alt;
  for (let i = 0, d = 0; i < 2 + (a >= 3) && d < 60; d++) { const n = adUydur(ad, sy, A[2], R), mv = tut(MVS); if (var_.has(n)) continue; const o = tut(L.filter(x => x[2][0] === mv)); if (!o) continue; var_.add(n); const yas = 16 + Math.floor(R() * 3), ov = Math.round(kis(45 + a * 1.5 + (yas - 16) * 2 + (K.boy - 64) * .15 + R() * 6, 45, 68)), pot = Math.round(kis(ov + 6 + a + Math.pow(R(), 4.5) * 24, ov + 4, 93)), s = Math.round((R() - .5) * 6);
    S_.push({ id: -(y * 100 + 50 + i), ad: n, mv: o[2], yas, dog: y + 1 - yas, ov, oz: o[5].map(x => kis(x - o[4] + ov, 20, 99)), pot, th: [kis(pot + s - 4, ov, 99), kis(pot + s + 4, ov, 99)], al: 0 }); i++; }
  S_.sort((x, y_) => y_.th[1] - x.th[1]); if (S_[0]) S_[0].al = 1; return S_;
}
/* Ülkenin o yıla uyan ad ve soyadları (ad.js): yalnızca oyundaki kayıtlarda en geç y + 5 yılında görülenler, yetmezse eski yılların ek soyadları. A[2], A[3]: adların ve soyadların ilk yılı (1970'ten beri, iki basamak, 36 tabanında), A[4]: 1985'ten önce görülmüş ek soyadlar */
function adlar(u, y) {
  const A = (g.ADLAR || {})[u]; if (!A) return null; const suz = (s, yl) => { const L = s.split(','); if (!yl) return L; const R = L.filter((_, i) => 1970 + parseInt(yl.slice(i * 2, i * 2 + 2), 36) <= y + 5); return R; }, ek = A[4] && y < 2000 ? A[4].split(',') : [];
  const ad = suz(A[0], A[2]), sy = [...suz(A[1], A[3]), ...ek]; return [ad.length < 15 ? A[0].split(',') : ad, sy.length < 20 ? A[1].split(',') : sy, gercekAd(u, A)];
}
/* A[5]: gerçek bir futbolcunun ya da hocanın adı olan birleşimler (ad sırası x soyad sayısı + soyad sırası, farklarıyla, 36 tabanında; ad_verisi.js yazar) */
const GERC = {};
function gercekAd(u, A) { if (GERC[u]) return GERC[u]; const a = A[0].split(','), s = [...A[1].split(','), ...A[4] ? A[4].split(',') : []], R = GERC[u] = new Set(); let t = 0; for (const f of A[5] ? A[5].split(' ') : []) { t += parseInt(f, 36); R.add(`${a[Math.floor(t / s.length)]} ${s[t % s.length]}`); } return R; }
/* Uydurma ad ve soyad: birleşim gerçek birinin adıysa sıradaki soyada kayar. r iki kez çağrılır, rastgele sayı sırası çakışmada da değişmez */
function adUydur(ad, sy, yok, r) { const a = ad[Math.floor(r() * ad.length)], j = Math.floor(r() * sy.length); let k = 0; while (k < sy.length - 1 && yok && yok.has(`${a} ${sy[(j + k) % sy.length]}`)) k++; return `${a} ${sy[(j + k) % sy.length]}`; }
const ulkesi = (l, y) => { const e = S.ligOz(l).eski; return e && y < e[0] ? e[1] : S.LIGA[l][1]; };
/* Yedeksiz takım kalmaz: kadroda en az KADRO kişi, sıradaki maça hazır en az HAZIR kişi olur, eksik altyapıdan tamamlanır */
const KADRO = 20, HAZIR = 16, BOLG = { DOS: 'OS', OOS: 'OS' }, ENAZ = { KL: 2, STP: 3, BEK: 3, OS: 5, KNT: 3, SF: 3 };
/* Eldekilere göre eksiği en büyük olan mevki. M: oyuncuların mevki listeleri */
const eksikMv = M => { const s = {}; for (const m of M) { const b = BOLG[m[0]] || m[0]; s[b] = (s[b] || 0) + 1; } return Object.keys(ENAZ).map(k => [k, (s[k] || 0) / ENAZ[k]]).sort((a, b) => a[1] - b[1])[0][0]; };
/* Sıradan bir altyapı oyuncusu. boy: kulübün gücü, alt: tesis basamağı, H: özellik dağılımı için aynı ligin oyuncuları, var_: kullanılmış adlar, r: 0-1 arası sayı üreten */
function gencYap(l, y, boy, alt, mv, H, var_, r) {
  const [ad, sy, yok] = adlar(ulkesi(l, y), y) || adlar(Object.keys(g.ADLAR || {})[0], y) || [['Genç'], ['Oyuncu']]; let n = ''; for (let i = 0; i < 40; i++) { n = adUydur(ad, sy, yok, r); if (!var_.has(n)) break; } var_.add(n);
  const h = H.filter(o => o[2][0] === mv), o = h[Math.floor(r() * h.length)], yas = 17 + Math.floor(r() * 3), ov = Math.round(kis(43 + alt + (yas - 17) * 1.5 + (boy - 62) * .35 + r() * 5, 43, 64)), pot = Math.round(kis(ov + 5 + alt + Math.pow(r(), 4) * 18, ov + 4, 86));
  return { ad: n, mv: o ? o[2] : [mv], yas, ov, oz: o ? o[5].map(x => kis(x - o[4] + ov, 20, 99)) : Array(6).fill(ov), pot };
}
/* Senin takımına altyapıdan oyuncu: kadroya yazılır, büyüyebilir */
function gencAl(K, mv, H) {
  const D_ = new Set([...K.P.map(p => p.id), ...Object.keys(K.dis || {}).map(Number), ...(K.kira || []).map(x => x.p.id), ...(K.c ? K.c.takimlar[0].L.map(o => o[10]) : [])]); let n = 1; while (D_.has(-(K.y * 100 + n))) n = n === 49 ? 60 : n + 1;
  const x = gencYap(K.l, K.y, K.boy, K.ts ? K.ts.alt : 1, mv, H, new Set([...K.P.map(p => p.ad), ...H.map(o => o[0])]), Math.random), s = Math.round((Math.random() - .5) * 6), P = { id: -(K.y * 100 + n), ad: x.ad, mv: x.mv, dog: K.y + 1 - x.yas, ov: x.ov, oz: x.oz, no: bosNo(K, 0, x.mv), maas: yuv(maasN(K, x.ov)), soz: K.y + 2, ger: 0, gel: K.y, pot: x.pot, th: [kis(x.pot + s - 4, x.ov, 99), kis(x.pot + s + 4, x.ov, 99)] };
  K.P.push(P); return P;
}
/* Sezon kurulurken kadroyu tamamlar. Kadro dolu ama kaleci eksikse en zayıf saha oyuncusu yerini bırakır */
const kalN = K => K.P.filter(p => p.mv.includes('KL')).length, zayif = K => K.P.filter(p => !p.mv.includes('KL') || kalN(K) > 2).sort((a, b) => Math.max(a.ov, (a.pot || 0) - 14) - Math.max(b.ov, (b.pot || 0) - 14))[0];
function tamKadro(K, H) { const Y = []; while (kalN(K) < 2) { if (K.P.length > 31) K.P.splice(K.P.indexOf(zayif(K)), 1); Y.push(gencAl(K, 'KL', H)); } while (K.P.length < KADRO) Y.push(gencAl(K, eksikMv(K.P.map(p => p.mv)), H)); return Y; }
/* Sezon içinde ceza ve sakatlıktan sonra bakılır: sıradaki maça çıkacak adam azaldıysa altyapıdan çağrılır */
function cagir(K) {
  const c = K.c; mutMoral(K); if (!c || c.bitti || K.kov) return []; const t = c.takimlar[0], C = [c, ...(K.kup || []).filter(x => !x.bitti && x.takimlar && x.takimlar[0] === t && x.tur[x.i] && x.tur[x.i].m.some(m => m[0] === 0 || m[1] === 0))], Y = [], saglam = x => t.L.filter((_, i) => !t.d[i].st && !t.d[i].sk && !S.cezaK(x, t.d[i]).cz);
  for (let i = 0; i < 9; i++) { const A = C.map(saglam).sort((a, b) => a.length - b.length), kl = A.some(L => !L.some(o => o[2].includes('KL'))); if (!kl && (A[0].length >= HAZIR || K.P.length > 31)) break; const P = gencAl(K, kl ? 'KL' : eksikMv(A[0].map(o => o[2])), c.takimlar.slice(1).flatMap(x => x.L)); takimaKat(K, P); Y.push(P); }
  if (Y.length) haber(K, `Eksikler çoğaldı. Altyapıdan çağrılanlar: ${Y.map(p => p.ad).join(', ')}.`); return Y;
}
/* 0.38.1'den önceki kayıtlar: o yılın sonradan bulunan gerçek oyuncuları takıma eklenir, kadro tamamlanır. Bir kez çalışır */
function onar(K, V) {
  if (K && K.c) { uydur(K, V); if (K.kov && !K.c.bitti && !(K.sonSira && K.sonSira.y === K.y)) sonYaz(K); if (K.c.bitti || K.kov) yazHazir(K); } if (!K || K.kd === 2) return false; K.kd = 2; if (!K.c || K.c.bitti || K.kov || K.asama || kurguMu(K.y)) return true; const yeni = K.gecmis.every(x => x.klp !== K.klp), sat = new Set((K.islem || []).filter(x => x.t === 'sat').map(x => x.ad)), kd = new Set((K.kira || []).map(x => x.p.id)), Y = [];
  for (const o of evi(K, V) || []) if (K.P.length < 26 && o[8] > 0 && (yeni || o[8] >= 1e10 && !dolgu(o[8])) && !K.P.some(p => p.id === o[8] || p.ad === o[0]) && !K.dis[o[8]] && !K.alinmaz[o[8]] && !kd.has(o[8]) && !sat.has(o[0])) { const P = yeniP(K, o); K.P.push(P); takimaKat(K, P); Y.push(P); }
  for (const P of tamKadro(K, Object.values(V[K.l] || {}).flat())) { takimaKat(K, P); Y.push(P); }
  /* yeni gelenlerin maaşını gelir karşılar, kulübün büyüklüğü tam kadroya göre yenilenir */
  K.gelir = yuv(K.gelir + Y.reduce((a, p) => a + p.maas, 0) * 1.06); K.boy = Math.max(K.boy, boyBul(K.l, K.klp, K.y, (((g.LIGLER || {})[K.l] || {})[K.y] || { t: {} }).t[K.klp]?.[0] || 0));
  if (Y.length) haber(K, `Kadro kayıtları tamamlandı. Takımına katılanlar: ${Y.map(p => p.ad).join(', ')}. İlk 11'ini yeniden kurabilirsin.`); cagir(K); return true;
}
/* Kendi yetiştirdiğin oyuncu tavanına doğru büyür, düzenli oynayan daha hızlı. 31'den sonra geriler */
const buyu = (ov, pot, yas, mac) => yas >= 34 ? ov - 3 : yas >= 31 ? ov - 1 : yas > 28 || ov >= pot ? ov : Math.min(pot, ov + Math.max(1, Math.round((pot - ov) * (mac >= 14 ? .36 : mac >= 5 ? .28 : .2) * (.8 + Math.random() * .4))));

/* ---- gözlemci ekibi ---- */
/* s: raporun kaç haftada bir geldiği, n: izlediği oyuncu, h: tahmin hatası, u: ücret çarpanı */
const GOZ = [null, { ad: 'Tek gözlemci', s: 8, n: 12, h: 4, u: 0 }, { ad: 'Küçük ekip', s: 5, n: 22, h: 2, u: .12 }, { ad: 'Dünya ağı', s: 3, n: 40, h: 0, u: .35 }], GOZT = { genc: 'Genç yetenek', hazir: 'Hemen oynayacak', ucuz: 'Ucuz fırsat' };
const gozUcret = (K, sv) => yuv(butce(72, K.l, K.y) * GOZ[sv].u);
/* İzlenecek adaylar; kartları yüklendikten sonra gozRapor en iyi üçünü seçer */
function gozAday(K, V) {
  const G = K.gz, b = guc11(K.P.map(x => satir(x, K.y))), var_ = new Set(G.gor), A = pazar(K, V).filter(p => (p.id > 0 && !dolgu(p.id) || p.id < -1e9) && (!G.mv || p.mv.includes(G.mv)) && !var_.has(p.id) && (G.tip === 'genc' ? p.yas <= 21 && p.ov >= b - 14 : G.tip === 'hazir' ? p.ov >= b - 3 && p.yas < 33 : p.ov >= b - 9 && p.yas < 31 && (p.kal <= 1 || p.sira > 12)));
  const yb = yabDurum(K), T = A.filter(p => alir(K, p)), P = yb.dolu ? T.filter(p => !yabMi(K, p.id)) : T, R = P.filter(p => istek(K, p).s >= 45); G.ist = R.length ? 0 : P.length ? 1 : T.length ? 2 : 0; if (R.length) return S.karistir(R).slice(0, GOZ[G.sv].n); /* Kimse çıkmadıysa boş rapor yerine en yakın olanlar: bütçeyi biraz aşan ve gelmek isteyen, yabancı hakkı doluysa birini gönderince alınabilecek olan. Ekran engeli adın yanında yazar */ const Y = A.filter(p => istek(K, p).s >= 45 && istenenSimdi(K, p) <= Math.max(K.para, 0) * 1.4 + .05), Z = Y.filter(p => !yb.dolu || !yabMi(K, p.id)); return S.karistir(Z.length || !yb.n ? Z : Y).slice(0, GOZ[G.sv].n);   // G.ist: parası yeten var ama 1 gelmek isteyen yok, 2 hepsi yabancı ve hak dolu
}
/* Bu oyuncuya paran yetiyor mu: bonservisi ya da kirası */
const kirAcik = K => K.P.filter(x => x.krl).length < KIRA_N, alir = (K, p) => { const c = Math.max(K.para, 0) + 1e-6; return istenenSimdi(K, p) <= c || kiraBed(p) <= c && kirAcik(K) && kiraOlur(K, p); };
/* Önündeki 6 yılın en iyi hali */
const tavan = (k, y, ov) => { let m = ov; if (k) for (let i = 0; i <= 6; i++) m = Math.max(m, kartP(k, y + i)[0]); return m; };
function gozRapor(K, A, C) {
  const G = K.gz, b = guc11(K.P.map(x => satir(x, K.y))), h = GOZ[G.sv].h, puan = x => G.tip === 'genc' ? x.t + x.p.ov * .15 : G.tip === 'hazir' ? x.p.ov + x.t * .1 : x.p.ov * 1.2 - Math.log(istenenSimdi(K, x.p) + .05) * 5;
  const T_ = A.map(p => ({ p, t: kurguMu(K.y) ? g.KURGU.tavan(K.kg, p.id, p.yas, K.y, p.ov, p.mv[0] === 'KL') : tavan(C[p.id], K.y, p.ov) })), U_ = T_.filter(x => G.tip !== 'genc' || x.t > b), R = (U_.length ? U_ : T_.filter(x => x.t > x.p.ov + 1).sort((a, b) => b.t - a.t).slice(0, 1) /* takımın gücünü geçecek genç yoksa en çok gelişecek olan */).sort((a, b) => puan(b) - puan(a)).slice(0, 3).map(x => { const s = Math.round((zar(x.p.id, K.y, 'g') - .5) * 2 * h); return { id: x.p.id, ad: x.p.ad, en: kis(x.t + s - h, x.p.ov, 99), cok: kis(x.t + s + h, x.p.ov, 99) }; });
  G.hz = 0; G.kal = GOZ[G.sv].s; G.bos = R.length ? 0 : 1; if (!R.length) G.kal = Math.min(G.kal, 2); G.L = [...R, ...G.L].slice(0, 9); G.gor.push(...R.map(x => x.id)); return R;
}

/* ---- taraftar ---- */
const BILET = [{ ad: 'Ucuz', c: .72, t: .5, d: 8 }, { ad: 'Normal', c: 1, t: 0, d: 0 }, { ad: 'Pahalı', c: 1.32, t: -.7, d: -8 }];
const derbi = M.derbi;
/* Son büyük maçın tepkisi: genel havadan ayrı tutulur, bir iki hafta sürer. v: -3 öfke, 3 bayram */
const tepki = (K, v, s, kal = 2, zor) => { if (!zor && K.tep && Math.abs(K.tep.v) > Math.abs(v) && !(v > 0 && K.tep.v < 0)) return; K.tep = { v, s, kal }; tolYaz(K, s, v, 2); tarOyna(K, 0, s); };
/* Tepki birden silinmez: süresi dolunca her maçta bir kademe söner */
const tepSon = K => { const t = K.tep; if (!t || --t.kal > 1) return; t.v -= Math.sign(t.v); if (t.v) return; if (K.tsoz === t.s) K.tsoz = ''; K.tep = null; };
/* Tribünü en son etkileyen üç olay: K.tol: [{ h: hafta, s: cümle, e: -2, -1, 1, 2 }]. n: etkinin büyüklüğü, b: çok sayılan sınır. Eski kayıtta liste boş başlar */
function tolYaz(K, s, n, b = 4) { if (!s || !(Math.abs(n) >= .5)) return; const L = K.tol ||= [], h = K.c ? K.c.i : 0, e = Math.sign(n) * (Math.abs(n) >= b ? 2 : 1), x = L.find(x => x.h === h && x.s === s); if (x) { if (Math.abs(e) > Math.abs(x.e)) x.e = e; return; } L.push({ h, s, e }); if (L.length > 3) L.shift(); }
/* Tribünün görünen havası. Bir maçta iki yönde de en çok bir basamak değişir. Son beş lig maçının dördünü kaybeden takımın tribünü, sonuncusunu kazanmadıkça Kırgın'dan iyi olmaz. K.tarB: son maçtan önceki basamak. Dönen: { b: basamak, ad, v: çubuk, k: kırmızı yazılır mı } */
const TARB = [['Öfkeli', 24], ['Huzursuz', 41], ['Kırgın', 50], ['Sakin', 59], ['Mutlu', 79], ['Coşkulu', 100]];
const kotuGidis = (K, on = 0) => { if (!K.c || !K.c.tur) return false; const L = []; for (let i = Math.min(K.c.i, K.c.tur.length) - 1 - on; i >= 0 && L.length < 5; i--) for (const m of K.c.tur[i].m) if (m[2] && (!m[0] || !m[1])) L.push(Math.sign(m[2][0] - m[2][1]) * (m[0] ? -1 : 1)); return L.length > 4 && L[0] < 1 && L.slice(0, 5).filter(x => x < 0).length > 3; };
function tarHava(K, on) {   // on: 1, az önce işlenen haftanın sonucu daha sayılmaz
  const t = K.tar, v = K.tep ? K.tep.v : 0, hh = v < 0 ? (t >= 60 ? 2 : t >= 42 ? 1 : 0) : v > 0 ? (t >= 60 ? 5 : t >= 42 ? 4 : 3) : t >= 80 ? 5 : t >= 60 ? 4 : t >= 42 ? 3 : t >= 25 ? 1 : 0, h = kotuGidis(K, on) ? Math.min(hh, 2) : hh, b = K.tarB == null ? h : kis(h, K.tarB - 1, K.tarB + 1);
  const c = v < 0 ? Math.max(4, Math.min(t, 59) + v * 6) : v > 0 ? Math.min(100, Math.max(t, 42) + v * 5) : t; return { b, ad: TARB[b][0], v: kis(c, b ? TARB[b - 1][1] + 1 : 4, TARB[b][1]), k: b < 3 ? 1 : 0 };
}
const tarOyna = (K, n, soz) => { K.tar = kis(yuv(K.tar + n), 0, 100); if (soz) { K.tsoz = soz; tolYaz(K, soz, n); } if (K.c) K.c.takimlar[0].sey = Math.round((K.tar + (K.tep ? K.tep.v * 5 : 0) - 50) * .16); };
const doluluk = (K, fark) => Math.round(kis(38 + K.tar * .55 + (K.tep ? K.tep.v * 3 : 0) + BILET[K.bilet].d + (fark || 0) * .8, 15, 100));
/* Yıldız sayılır mı: kadronun en iyi üçünden biri */
const yildiz = (K, ov) => K.P.filter(p => p.ov > ov).length < 3;

/* ---- kulüp ---- */
/* Sezonun hikâyesi: verdiğin kararların karşılığı. Sezon sonunda tek listede okunur */
/* Anılardan seçim: maç sayısı sayan cümle (kararSonuc) ve kural haberi anı değildir. Önce emeklilikten dönüş, sonra tutulan söz, kupa ve veda, sonra kendi yönettiğin maçı çeviren oyuncu (hmL), sonra gerisi; eşitse yenisi */
const aniOlur = m => !!m && !/\d+ maçta \d+ gol (attık|yedik)|^(İkinci takımlar|Bu sezon küme)/.test(m), aniSira = m => /bırakmaktan vazgeçti/.test(m) ? 0 : /söz\S* tuttu|kupayı kaldırırken|bir kupa kaldırdı|son maçını?/.test(m) ? 1 : 3;
const aniSec = K => [...(K.hmL || []).filter(x => x.y === K.y && x.klp === K.klp && / girdi\. /.test(x.m)).map(x => [2, `${x.r} ${x.s}. ${x.m}`]), ...(K.ani || []).filter(x => aniOlur(x.m)).map(x => [aniSira(x.m), x.m])].reverse().sort((a, b) => a[0] - b[0]).map(x => x[1]);
const ani = (K, m) => { const L = K.ani ||= []; if (!L.some(x => x.m === m)) L.push({ h: K.c ? K.c.i : 0, m }); if (L.length > 14) L.shift(); };
const haber = (K, m) => { K.haber.unshift({ h: K.c ? K.c.i + 1 : 0, m }); K.haber.length = Math.min(K.haber.length, 40); };
const maasTop = K => K.P.reduce((a, p) => a + p.maas * (p.krl ? .5 : 1), 0);
function hedefBul(sira, n, fark, d) { return sira === 1 && fark > 1.5 ? 1 : sira <= 3 ? 3 : sira <= 6 ? 6 : sira <= Math.ceil(n / 2) ? Math.ceil(n / 2) : n - (d || dusen(n)); }
const dusen = n => n >= 18 ? 3 : 2;
/* d: ligden düşen kulüp sayısı. Küme düşülmeyen sezonda (0) eşik aynı kalır, ligde kalmak yerine son sıralardan uzak durmak istenir */
const hedefAd = (h, n, d) => h === 1 ? 'Şampiyon ol' : h === Math.ceil(n / 2) && h > 6 ? 'Ligi üst yarıda bitir' : h > n / 2 && h > 6 ? d === 0 ? `Son ${n - h} sıradan uzak dur` : 'Ligde kal' : `İlk ${h} içinde bitir`;
/* Yönetimin beklentisi: yalnızca bugünkü kadroya değil kulübün büyüklüğüne de bakar, büyüyen küçük kulüpten hemen kupa istenmez. gucler[0] senin takımın */
/* gs: kulübün aynı ligde geçen sezonki sırası. Güç sırasından iyiyse hedefe yarıdan az payla (GSP) girer; ilk altılık kadroda yukarı, daha zayıfta aşağı yuvarlanır (son şampiyon Napoli'den ilk 3, Leicester'dan yine ligde kalmak istenir) ve hedefi en çok bir basamak yükseltir; beklenen sıra (sr) değişmez.
   tt: geçen sezon aynı ligde tutturduğun hedef { h, n: takım sayısı, sr: o günkü beklenen sıra }. Yeni hedef ondan kolay olmaz; kadron en az dört sıra gerilediyse bir basamak iner */
const GSP = .42;
/* Geçen sezonun sırası: bizim tablomuz varsa oradan, yoksa gerçek tablodan. O ligde değilse 0 */
const gecSira = (ss, y, l, u) => { if (ss && ss.y === y - 1 && ss.l === l) return ss.u.indexOf(u) + 1; const r = y - 1 < SON && LIG_(l)[y - 1] && LIG_(l)[y - 1].t[u]; return r && r[1] || 0; };
function beklenti(gucler, boy, d, gs, tt) { const g = gucler.slice(); g[0] = Math.min(g[0], g[0] * .4 + (boy + 1.5) * .6); const sr = g.filter(x => x > g[0]).length + 1, n = g.length, sira2 = g.slice(1).sort((a, b) => b - a)[0]; const f = g[0] - sira2; let hedef = hedefBul(sr, n, f, d); if (gs && gs < sr) { const y = hedefBul(Math[sr > 6 ? 'ceil' : 'floor'](sr * (1 - GSP) + gs * GSP), n, f, d); if (y < hedef) hedef = Math.max(y, [...(n > 12 ? [Math.ceil(n / 2)] : []), 6, 3, 1].find(x => x < hedef)); }
  if (tt) { const kl = n - (d || dusen(n)), oy = Math.ceil(n / 2), e = tt.h <= 6 ? tt.h : tt.h === Math.ceil(tt.n / 2) ? oy : kl; if (hedef > e) hedef = sr < tt.sr + 4 ? e : Math.min(hedef, [1, 3, 6, oy, kl].find(x => x > e) || hedef); }
  return { sr, n, hedef, dus: d }; }
/* Kulübün biten sezonda bizim ligdeki yeri { l, s }, bizim ligde değilse null */
const bizSira = (K, u) => { const s = K && K.sonSira && K.sonSira.y === K.y ? K.sonSira : null, i = s ? s.u.indexOf(u) : -1; return i < 0 ? null : { l: s.l, s: i + 1 }; };
/* İş teklifine imzadan önce bakış (y: başlayacağın sezon): bütçe, beklenti, geçen sezon gerçekte nerede bitirdiği (son) ve bizim tabloda nerede bitirdiği (bz) */
function teklifBak(V, l, u, y, yeni) {   // yeni: kariyer yeni kuruluyor, bellekteki eski kariyere bakılmaz
  const q = !yeni && SU && SU.y + 1 === y ? gelecek(SU, V) : null, G = g.LIGLER || {}, T = ((G[l] || {})[y] || { t: {} }).t, L_ = x => V[l][x] || ((V.dus_ || {})[x] || [])[1] || (q && x === SU.klp ? SU.P.map(p => satir(p, y)) : []), boy = boyBul(l, u, y, T[u] ? T[u][0] : guc11(L_(u))), gucler = [u, ...(q && q.A[l] || Object.keys(V[l])).filter(x => x !== u)].map(x => S.takim({ ad: x, yl: y, L: L_(x).map(lg) }).guc);
  let son = null; if (y - 1 < SON) for (const a in G) { const r = G[a][y - 1] && G[a][y - 1].t[u]; if (r && r[1]) son = { l: a, s: r[1] }; }
  return { butce: butce(boy, l, y, u), ks: gucler.filter(x => x > gucler[0]).length + 1 /* kadroSira ile aynı ölçü: ilk 11'in gücü */, son, bz: !yeni && SU && SU.y + 1 === y ? bizSira(SU, u) : null, ...beklenti(gucler, boy, kurguMu(y) ? null : yazOz(l, y).d, gecSira(SU && SU.sonSira, y, l, u)) };
}
/* Tribünün sezona getirdiği hava (100 üstünden): biten sezonun karşılığı. Yeni kulüpte sıfırdan başlar */
function tarHavasi(K) {
  const s = K.sat; if (!s) return 55; if (s.alt) return s.cik ? 68 : 40;
  const d = s.hedef - s.s, kup = ((K.gecmis[0] || {}).kup || []).reduce((a, [, x, sk]) => a + (sk ? 0 : x === 'Şampiyon' ? 4 : /final/i.test(x) ? 2 : 0), 0);
  return kis((s.dustu ? 30 : s.s === 1 ? 79 : d > 0 ? 66 + Math.min(d, 4) * 3 : d === 0 ? 64 : d >= -2 ? 47 : d >= -5 ? 38 : 30) + Math.min(kup, 8), 28, 84);
}
/* Hafta içinde tribünün döndüğü yer: geçen sezonun izi yarı yarıya kalır, sezon ilerledikçe ligdeki yer öne geçer */
function tarHedefi(K) {
  const i = K.c.i, taban = 55 + ((K.tarM ?? 55) - 55) * .5; if (i < 6) return 55 + ((K.tarM ?? 55) - 55) * .75;
  const s = S.derece(K.c, 0); return kis(taban + kis((K.hedef - s) * 1.5, -18, 12) + (s === 1 ? 5 : 0), 30, 74);
}
/* Her maçtan sonra hedefe doğru çekilir. Uzaklaştıkça daha sert çekilir, hava hiçbir uçta takılı kalmaz */
const tarCek = K => { const f = K.tar - tarHedefi(K); return f * .06 + Math.sign(f) * Math.max(0, Math.abs(f) - 12) * .1; };
function ligBasla(K, V, forma) {
  /* gerçek yıllarda liste yazın kuruldu (gelecek). Kurgu yılında kulübümüz o dünyada bu ligde değilse en zayıf yeni gelenin yerini alır. Alt ligde geçen yıl kulübümüz birinci ligin dışındadır, fazladan yazılır */
  const th = tarHavasi(K), ner = ILERI.get(V), W = dunya(K, V); let A = Object.keys(W[K.l]).filter(u => u !== K.klp); K.yerine = null; delete K.onceki;
  if (kurguMu(K.y) && !V[K.l][K.klp] && !K.altG) { const yeni = A.filter(u => !((K.sonSira || {}).u || []).includes(u)), s = (yeni.length ? yeni : A).sort((a, b) => guc11(W[K.l][a]) - guc11(W[K.l][b]))[0]; A = A.filter(u => u !== s); K.yerine = s; }
  const yo = kurguMu(K.y) ? { d: dusen(A.length + 1), c: cikN(K.l) } : yazOz(K.l, K.y), eski = K.takt || {}, L = K.P.map(p => lg(satir(p, K.y))), t0 = S.takim({ ad: K.klp, yl: K.y, alt: 'Sen', renk: forma(K.klp, K.y), L, insan: 'Senin takımın', ...(eski.dzE && M.DIZ[eski.diz] ? { diz: eski.diz, dzE: 1 } : {}) }); for (const a of ['anlayis', 'pas', 'pres', 'sert', 'yon', 'terc']) if (eski[a] != null) t0[a] = eski[a];
  const ad = S.ligAd(K.l, K.y) + ' ' + sezonAd(K.y, K.l) + (kurguMu(K.y) ? ', kurgu' : ''), G = (K.gercek || {})[K.l] || {}; t0.ger = K.y === SON ? 0 : G[K.klp];   // süren sezonun sırası gerçek sonuç sayılmaz
  K.c = S.ligKur(ad, [t0, ...A.map(u => S.takim({ ad: u, yl: K.y, alt: G[u] ? `${K.y === SON ? 'Şu an' : 'Gerçekte'} ${G[u]}.` : kurguMu(K.y) ? '' : K.y === SON ? 'Şu an ligde değil' : 'Gerçekte ligde değildi', ger: K.y === SON ? 0 : G[u], renk: forma(u, K.y), L: W[K.l][u].map(lg) }))], S.tekrar(A.length + 1)); const hg = K.c.takimlar.map(huyOlc); for (const [i, t] of K.c.takimlar.entries()) if (i) { t.huy = huy(t.ad, K.y, hg[i], hg); Object.assign(t, HUY[t.huy][2]); } K.c.kar = 1; K.c.yl = K.y; K.c.lg = K.l; K.c.dus = yo.d; if (S.ligOz(K.l).ust) K.c.cks = yo.c;
  if (ner) { const oy = {}, ok = {}, v = new Set(ulkeLig(K.l, K.y).flatMap(l => gerL(l, K.y))); for (const l in ner.A) if (l !== K.l && ner.A[l].slice().sort().join() !== gerL(l, K.y).sort().join()) { oy[l] = ner.A[l]; for (const u of oy[l]) if (!v.has(u) && V[l][u]) ok[u] = V[l][u].map(kucuk); } if (Object.keys(oy).length) K.c.oy = oy; if (Object.keys(ok).length) K.c.ok = ok; }
  const bk = beklenti(K.c.takimlar.map(t => t.guc), K.boy, yo.d, gecSira(K.sonSira, K.y, K.l, K.klp), K.sat && K.sat.tut && !K.sat.cik && !K.sat.dustu && !K.sat.alt && K.sonSira && K.sonSira.l === K.l ? { h: K.sat.hedef, n: K.sat.n, sr: K.bekl } : null); K.bekl = bk.sr; K.hedef = bk.hedef; K.guven = kis(Math.round(60 + (K.guven - 60) * .55), 42, 80);
  tamamla(K); mutMoral(K); K.sp = null; K.spd = 0; altDestek(K); K.tarB = null; K.gc0 = yuv(guc11(L)); K.kup = []; K.avr = null; K.dene = {}; K.teklif = []; K.tep = null; K.tol = []; K.tarB = null; K.pay = null; K.elle = null; K.har = K.gir = 0; K.haber = []; K.ani = []; K.sat = null; K.tarM = th; tarOyna(K, (th - K.tar) * .75, th >= 66 ? 'Geçen sezonun keyfi sürüyor, yeni sezonu iple çekiyorlar.' : th < 45 ? 'Geçen sezonu unutmadılar, yeni sezona huzursuz giriyorlar.' : 'Yeni sezonu merakla bekliyorlar.'); K.gz.L = []; K.gz.gor = []; K.gz.hz = 1; K.isT = []; K.soz = null; K.sadik = 0; K.vaat = 0; K.iddia = 0; K.koz = 0; K.bs = []; K.bh = 0; K.bson = null; K.bq = { k: 'acilis' }; if (globalThis.DERT) globalThis.DERT.yeniSezon(K); if (globalThis.HIKAYE) globalThis.HIKAYE.yeniSezon(K); if (globalThis.DEFTER) globalThis.DEFTER.yeniSezon(K, V); if (K.milSk) { for (const p of K.P) if (K.milSk[p.id] > 0) { const t = K.c.takimlar[0], i = t.L.findIndex(o => o[10] === p.id); t.d[i].sk = K.milSk[p.id]; haber(K, `${p.ad} yazın milli takımda sakatlandı, ${K.milSk[p.id]} maç yok.`); } K.milSk = null; } if (K.y !== K.bas) teklifUret(K, V);
}
/* 0.31'den önceki kayıtlarda kurgu 2026'da başlıyordu: uydurma oyuncuların kimliği yeni dünyanınkilerle çakışmasın diye başka aralığa taşınır */
/* Adı düzelen kulüpler: eski kayıttaki ad yeni verideki adla eşleşsin */
const YENIAD = { 'Sportkring Beveren': 'Waasland-Beveren', 'Boldklubben af 1893': 'B 1893', 'SpVgg Blau-Weiß 1890 Berlin': 'Blau-Weiß 90 Berlin', Hallescher: 'Hallescher FC', Chemnitzer: 'Chemnitzer FC', 'Asmaral Moscow': 'Asmaral Moskova', 'Polonia Warsaw': 'Polonia Varşova' };
const goc = K => { if (!K || !K.P) return K; if (!K.k31) { if (K.y >= 2025) K = JSON.parse(JSON.stringify(K).replace(/-10(\d{8})(?!\d)/g, '-20$1')); K.k31 = 1; }
  if (!K.k40) { const s = JSON.stringify(K), z = Object.keys(YENIAD).reduce((t, a) => t.replaceAll(`"${a}"`, `"${YENIAD[a]}"`), s); if (z !== s) K = JSON.parse(z); K.k40 = 1; }
  if (!K.k41) { K.k41 = 1; if (kurguMu(K.y)) (K.lg ??= {}).esk = 1; else ligEkle(K); } return K; };
/* Alt ligler geldiğinde süren sezon: bizim ligde olan kulüp alt ligin listesinden çıkar, yerine gerçekte bizim ligde olup burada olmayan girer */
function ligEkle(K) {
  const c = K.c; if (!c || !c.takimlar || c.oy || c.lg !== K.l || c.yl !== K.y) return; const T = new Set(c.takimlar.map(t => t.ad)), bos = gerL(K.l, K.y).filter(u => !T.has(u)), oy = {};
  for (const x of ulkeLig(K.l, K.y)) if (x !== K.l) { const G = gerL(x, K.y), A = G.filter(u => !T.has(u)); while (A.length < G.length && bos.length) A.push(bos.shift()); if (A.length < G.length || A.some(u => !G.includes(u))) oy[x] = A; }
  if (Object.keys(oy).length) c.oy = oy;
}
let SU = null;   // açık kariyer: teklif kutusu yalnızca kadroları bilir
/* Yardımcının dinlendirmeyeceği oyuncular (sezon.js, dinlendir): oynama sözü verilen, son dört haftada menajerin elle ya da soruya cevap vererek ilk 11'e koyduğu. ikili: 'kalsın' denen oyuncunun yerine o yedek girmez */
/* Altyapı hocasına 'ilk fırsatta oynatacağım' dediğin genç, sözden beri oynamadıysa (hikaye.js, genc) */
const gencSoz = K => { const x = K.hik; if (!x || x.t !== 'genc' || !(x.s || []).length || x.s[x.s.length - 1] !== 0) return 0; const t = K.c.takimlar[0], d = t.d[t.L.findIndex((o, j) => o[10] === x.id && !t.d[j].st)]; return d && d.o + (d.ko || 0) <= x.o ? x.id : 0; };
const ELH = 4; S.hocaKor = t => {
  const K = SU, c = K && !K.kov && K.c; if (!c || !c.takimlar || c.takimlar[0] !== t) return null; const h = c.i, no = i => t.L[i][10], x = K.krr && K.krr.klp === K.klp && K.krr.sy === K.y && K.krr.v != null && h - K.krr.h < ELH ? K.krr : null, sec = x && x.a ? x.t === 'ye' || x.t === 'at' ? x.v === 2 ? x.b : null : x.v ? x.b : x.a : null, es = K.krS && K.krS.sy === K.y ? K.krS.m : {}, soz = new Set([...K.P.filter(p => p.sz).map(p => p.id), ...(K.dlk || []).filter(d => d.t === 'forma').map(d => d.id), ...(x => x ? [x] : [])(gencSoz(K))]);
  return { h, soz, kesik: i => (t.hs || {})[i] === 0, kalir: i => (t.hs || {})[i] === 1 || soz.has(no(i)) || no(i) === sec || h - ((t.el || {})[no(i)] ?? -9) < ELH, ikili: (i, j) => es[`${no(i)}|${no(j)}`] === 1 };
};
/* c içindeki bu maçtan sonra takımın ligde de kupada da maçı kalmıyor mu (sezon.js, isle) */
S.sonMac = (c, t) => { const K = SU, l = K && K.c; if (!l || !l.takimlar || l.takimlar[0] !== t || (c === l ? l.i < l.tur.length - 1 : !l.bitti || c.tur[c.i].eleme !== 2 || c.tur[c.i].ayak === 1)) return false; return !(K.kup || []).some(x => x !== c && !x.bitti && x.tur && x.tur.length && !S.elendi(x, 0)); };
/* Yeni gelen oyuncu, kayıtlı ilk 11'de yerinde oynayabildiği birinden en az beş güçlüyse: { s: yer, j: gelenin sırası, ad: yerini alacağı oyuncu }. Ölçü masadaki 'yedekte bekliyor' sorusuyla aynıdır (gucluYedek). Forma sözü verilen oyuncu yerinden olmaz */
function ilkAday(K, id) {
  const t = K.c && K.c.takimlar[0], j = t ? t.L.findIndex((o, i) => o[10] === id && !t.d[i].st) : -1; if (j < 0 || !Array.isArray(t.ilk) || t.ilk.includes(j)) return null; const O = i => M.oyuncu(t.L[i]), y = O(j), H = S.hocaKor(t), Z = M.DIZ[t.diz]; let r = null;
  t.ilk.forEach((i, s) => { if (i < 0 || H && H.soz.has(t.L[i][10])) return; const u = M.yerUy(Z[s], y), f = Math.min(M.yerV(y, Z[s]) - M.yerV(O(i), Z[s]), y.ov - t.L[i][4]); if (u >= .95 && f >= 5 && (!r || f > r.f)) r = { s, j, f, ad: t.L[i][0] }; }); return r;
}
/* Menajerin kararı: oyuncu kayıtlı ilk 11'e geçer, yardımcı onu bir süre dinlendirmez */
function ilkKoy(K, id) { const r = ilkAday(K, id); if (!r) return false; const t = K.c.takimlar[0]; t.ilk[r.s] = r.j; (t.el ??= {})[id] = K.c.i; return true; }
const tamamla = K => { SU = K; yerliYukle(K); K.k31 ??= 1; K.k41 ??= 1; K.kg ??= 1 + Math.floor(Math.random() * 1e6); K.ts ??= tesisBas(K); K.ant ??= 'den'; K.gz ??= { sv: 1, tip: 'genc', mv: '', L: [], gor: [], hz: 1, kal: 0 }; K.tar ??= 55; K.bilet ??= 1; K.tsoz ??= ''; K.kup ??= []; K.isT ??= []; K.bs ??= []; K.kira ??= []; if (K.y === SON && K.c && K.c.takimlar && K.c.takimlar[0].ger) K.c.takimlar[0].ger = 0; for (const x of K.gecmis || []) if (x.y === SON) x.ger = x.gsam = null; return K; };
const sezonAd = S.sezonAd;
/* Kulübün o yılki gerçek kadrosu; gerçekte başka ligde olabilir (yükseldin ama tarihte yükselmemişti gibi) */
const evi = (K, V) => { if (V[K.l] && V[K.l][K.klp]) return V[K.l][K.klp]; for (const l in V) if (V[l][K.klp]) return V[l][K.klp]; const d = (V.dus_ || {})[K.klp]; return d ? d[1] : null; };
function kulupKur(K, V, l, u) {   // yeni işe başlarken
  Object.assign(K, { l, klp: u, P: [], teklif: [], dene: {}, kov: null, takt: null, c: null, guven: 60, ant: 'den', gz: null, tar: 55, bilet: 1, ts: null }); const W = dunya(K, V); K.P = []; for (const o of V[l][u].filter(o => W[l][u].includes(o) || !K.dis[o[8]])) K.P.push(yeniP(K, o));
  for (const id in K.dis) if (K.dis[id].klp === u) { const d = K.dis[id]; if (!K.P.some(p => p.id === +id)) K.P.push(yeniP(K, [d.ad, 0, d.mv, 0, d.ov, d.oz, '', d.dog, +id])); delete K.dis[id]; }
  K.boy = boyBul(l, u, K.y, (((g.LIGLER || {})[l] || {})[K.y] || { t: {} }).t[u]?.[0] || guc11(V[l][u])); K.kira = []; K.ts = tesisBas(K); tamKadro(K, Object.values(V[l]).flat()); K.gelir = yuv(maasTop(K) / mkat(K) * 1.06); K.mek = maasEk(K); K.para = 0; K.mali = {}; isle(K, 'yonetim', butceK(K.boy, l, K.y, u));
}
function baslat(V, y, l, u, gercek, forma) { const K = { v: 1, kd: 2, k41: 1, mk: D.MK, y, bas: y, itibar: 0, dis: {}, alinmaz: {}, islem: [], gecmis: [], gercek }; K.P = []; K.itibar = Math.round(kis((guc11(V[l][u]) - 60) * 2.2 + 25, 20, 80)); kulupKur(K, V, l, u); ligBasla(K, V, forma); return K; }

/* Her tur bitince: para, güven, dönem ortası teklifleri. V yalnızca ara transferde gerekir */
function rekor(K, r, f, ne) { K.rek ??= {}; { const a = f > 0 ? 'g' : f ? 'm' : 'b'; K.rek[a] = (K.rek[a] || 0) + 1; const t = K.c && K.c.takimlar[0]; if (t) { K.rek.st ??= {}; const k = `${Math.sign(t.anlayis || 0)}${t.pres === 2 ? 'p' : ''}`; K.rek.st[k] = (K.rek.st[k] || 0) + 1; } } if (f > 0) { K.rek.seri = (K.rek.seri || 0) + 1; if (f > (K.rek.fark ? K.rek.fark.f : 0)) { if (f > 3 && K.rek.fark) K.yeniRek = { b: `${f} farklı galibiyet`, no: f, m: `${r} karşısında dönemindeki en farklı galibiyetini aldın.` }; K.rek.fark = { f, y: K.y, r, klp: K.klp, ne }; } } else if (f < 0) { K.rek.seri = 0; if (K.yeniRek && K.yeniRek.sr) delete K.yeniRek; } else K.rek.seri = (K.rek.seri || 0) + 1; if (K.rek.seri > (K.rek.enSeri || 0)) { K.rek.enSeri = K.rek.seri; if (K.rek.seri % 10 === 0) K.yeniRek = { b: `${K.rek.seri} maçtır yenilmiyorsun`, no: K.rek.seri, sr: 1, m: 'Bu, menajerliğinin en uzun yenilmezlik serisi. Rakipler artık senden çekiniyor.' }; } }
/* Senin payın: lig maçlarında kendi yönettiklerinle yardımcıya bıraktıklarının puanı. K.pay: { klp, s: [maç, puan, güce göre beklenen puan], b: [...] }. Ekran, elle yönetilen lig maçı bitip tur kapanmadan elleYaz çağırır; çağrılmayan maç yardımcınındır */
const elleYaz = (K, m) => { if (K && K.c) (K.elle ||= []).push(`${K.c.i}:${m[0]}-${m[1]}`); };
const OLS = {}, olas = f => OLS[f = Math.round(f * 2) / 2] ??= (() => { const po = l => { let q = Math.exp(-l); return Array.from({ length: 11 }, (_, i) => i ? q *= l / i : q); }, A = po(BEKG(f)), B = po(BEKG(-f)); let g_ = 0, b = 0; A.forEach((p, i) => B.forEach((q, j) => { if (i > j) g_ += p * q; else if (i === j) b += p * q; })); return [g_, b]; })();
function payYaz(K, m, h, al, guc, ev) { const c = K.c, w = S.puanY(c), P = K.pay ||= { klp: K.klp, s: [0, 0, 0], b: [0, 0, 0] }, x = P[(K.elle || []).includes(`${h}:${m[0]}-${m[1]}`) ? 's' : 'b'], [g_, b] = olas((c.takimlar[0].guc - guc) * SPK + (ev ? EVG : -EVG)); x[0]++; x[1] += al > 0 ? w : al ? 0 : 1; x[2] = yuv(x[2] + g_ * w + b); const q = (c.ned || []).find(r => r[7] == null && r[0] === (m[0] || m[1])); if (q) q[7] = yuv(g_ * w + b); }
/* Sezon sonu için: iki tarafta da en az on beş maç yoksa null, azı şanstan ayrılmaz. { s, b }: { n: maç, o: maç başına puan, f: beklenenden toplam fark } */
const payOku = K => { const P = K.pay; if (!P || P.klp !== K.klp || P.s[0] < 15 || P.b[0] < 15) return null; const z = ([n, p, e]) => ({ n, o: Math.round(p / n * 10) / 10, f: Math.round(p - e) }); return { s: z(P.s), b: z(P.b) }; };
function hafta(K, V) {
  const c = K.c, n = c.tur.length, h = c.i - 1, tb0 = tarHava(K, 1).b, /* ilerleme sürerken durdurmayan teklif: bk haftasına kadar cevabını bekler (kupa.js, acil) */ tkKal = t => t.bk >= c.i && !!donem(K); if (!K.sp) sponsorSec(K, 0); isle(K, 'yayin', (K.gelir * .7 + (K.mek || 0)) / n); isle(K, 'maas', -maasTop(K) / n); isle(K, 'sponsor', yuv(yuv(spHak(K, h + 1)) - yuv(spHak(K, h)))); isle(K, 'gozlem', -gozUcret(K, K.gz.sv) / n); antrenman(K); if (donem(K) === 'yaz') K.gz.kal = Math.min(K.gz.kal, 2); if (!K.gz.hz && --K.gz.kal <= 0) { /* gösterecek kimse yoksa boş rapor gelmez, iki hafta sonra yeniden bakılır */ if (V && !gozAday(K, V).length) K.gz.kal = 2; else { K.gz.hz = 1; haber(K, 'Gözlemcinden yeni rapor geldi.'); } } { /* cevapsız kalan teklifler iz bırakmadan kaybolmaz */ for (const t of K.teklif.filter(t => !tkKal(t)).sort((a, b) => b.b - a.b).slice(0, 2)) { const p = K.P.find(x => x.id === t.id); if (p) haber(K, `${t.klp}, ${p.ad} için ${para(t.b, K.y)} teklif etmişti. ${donem(K) ? 'Cevap gelmeyince vazgeçti.' : 'Dönem kapandığı için sona erdi.'}`); } } K.teklif = K.teklif.filter(tkKal); const tkHab = () => { for (const t of K.teklif.filter(t => !t.gor).slice(0, 2)) { const p = K.P.find(x => x.id === t.id); if (p) haber(K, `${t.klp}, ${p.ad} için ${para(t.b, K.y)} teklif etti.`); } };
  /* erteleme haftasında iki maç, bay haftasında hiç */
  for (const m of c.tur[h].m.filter(x => x[0] === 0 || x[1] === 0)) { const ev = m[0] === 0, f = (m[2][0] - m[2][1]) * (ev ? 1 : -1), r = c.takimlar[ev ? m[1] : m[0]], bek = macBek(c.takimlar[0].guc - r.guc, ev), al = f > 0 ? 1 : f ? -1 : 0; payYaz(K, m, h, al, r.guc, ev); rekor(K, r.ad, f, 'lig'); K.guven = kis(yuv(K.guven + (al - bek) * 2.1), 0, 100); if (ev) { K.dolu = doluluk(K, r.guc - c.takimlar[0].guc); isle(K, 'bilet', K.gelir * .36 / (n / 2) * K.dolu / 72 * BILET[K.bilet].c * statC(K)); } if (f > 0 && K.tep && K.tep.v < 0) K.tep = null; else tepSon(K); const by = Math.abs(f) > 2, db = derbi(K.klp, r.ad), tv = al * ((by ? 2 : 0) + (db ? 1 : 0) + (Math.abs(f) > 4 ? 1 : 0)); if (db && f) { K.guven = kis(yuv(K.guven + al * (by ? 3 : 1)), 0, 100); } tarOyna(K, (db ? al * (by ? 5 : 3) : 0) + (al - bek) * 2.4 + (by ? al * 2 : 0) + BILET[K.bilet].t - tarCek(K), db && f ? null : by ? (f > 0 ? `${r.ad} maçındaki farkı günlerce konuşacaklar.` : `${r.ad} maçındaki farklı yenilgiyi affetmiyorlar.`) : f > 0 && bek < -.1 ? `${r.ad} galibiyetinin tadını çıkarıyorlar.` : f < 0 && bek > .3 ? `${r.ad} yenilgisini hazmedemediler.` : null); if (tv) tepki(K, kis(tv, -3, 3), db ? (f > 0 ? db > 1 ? `${r.ad} galibiyetinden sonra sokaklardalar.` : `${r.ad} derbisini kazandığın için sokaklardalar.` : db > 1 ? by ? `${r.ad} maçındaki farklı yenilgiyi affetmiyorlar.` : `${r.ad} maçını kaybettiğin için sana kızgınlar.` : by ? `Derbide ${r.ad} karşısındaki farklı yenilgiyi affetmiyorlar.` : `${r.ad} derbisini kaybettiğin için sana kızgınlar.`) : by ? K.tsoz : `${r.ad} maçını konuşuyorlar.`, by ? 2 : 1, db); }
  if (c.i >= 8 && c.i % 4 === 0 && !c.bitti) { const s = S.derece(c, 0), a = s - K.hedef; K.guven = kis(yuv(K.guven + (a <= 0 ? 3 : yaris(K, s) ? 1 : -Math.min(5, a * .65) * sabir(K)) + (K.tar < 28 ? -2 : K.tar > 75 ? 1 : 0)), 0, 100); }
  if (K.guven <= 12 && c.i >= 10 && !c.bitti && !yaris(K, S.derece(c, 0))) kovul(K, 'Kötü sonuçlardan sonra yönetim görevine son verdi.');
  if (V && c.i === yazSon(K)) haber(K, 'Yaz transfer dönemi kapandı.'); if (V && c.i === kisSon(K) && !c.bitti) haber(K, 'Ara transfer dönemi kapandı.'); if (V && donem(K) === 'yaz') { const lis = K.P.filter(p => p.lis || p.mut); for (const p of lis) if (Math.random() < .35) teklifUret(K, V, p); if (Math.random() < .3) { const p = K.P[Math.floor(Math.random() * K.P.length)]; teklifUret(K, V, p); } tkHab(); }
  /* ara dönem: her oyuncunun sırası dört haftadan birine düşer, teklif sayısı artmaz */
  if (V && donem(K) === 'kis') { const o = orta(K), ac = c.i === o; if (ac) K.dene = {}; teklifUret(K, V, null, p => Math.floor(zar(p.id, K.y, 'ara') * (kisSon(K) - o)) === c.i - o); if (!ac) tkHab(); else if (K.teklif.length) haber(K, 'Ara transfer dönemi açıldı, oyuncuların için teklif var.'); else haber(K, 'Ara transfer dönemi açıldı.'); if (ac && S.derece(c, 0) <= K.hedef && zar(K.klp, K.y, 'is') < .55) { K.isT = isIlan(K, 1); if (K.isT[0]) haber(K, `${K.isT[0].u} yazın seni takımının başında görmek istiyor.`); } }
  K.tarB = tb0; K.elle = null; cagir(K);
}
function kovul(K, neden) { K.kov = { neden, h: K.c.i }; itb(K, -7); kaydaGec(K, 'Görevden alındı'); if (K.c.bitti) return; sonYaz(K); if (K.y >= SON) tabanYaz(K); yazHazir(K); }
function kaydaGec(K, son) { const s = S.derece(K.c, 0), an = aniSec(K)[0]; K.gecmis.unshift({ ...(an ? { an } : {}), y: K.y, l: K.l, klp: K.klp, s, n: K.c.takimlar.length, ger: K.c.takimlar[0].ger || null, son, kup: (K.kup || []).filter(c => c.kod !== 'sk' || c.bitti && c.sampiyon === 0).map(c => [c.ad, S.derece(c, 0), ...(c.kod === 'sk' ? [1] : [])]), g: K.c.bitti ? S.istatistik(K.c).enGol(0)?.ad : null, gs: K.c.bitti ? S.istatistik(K.c).enGol(0)?.g : null, sam: K.c.bitti ? (K.c.takimlar.find((_, i) => S.derece(K.c, i) === 1) || {}).ad : null, gsam: K.y === SON ? null : S.sampiyonu(K.l, K.y), bek: K.bekl, boy: Math.round(K.boy), yen: K.c.tur.every(t => t.m.every(m => !m[2] || (m[0] !== 0 && m[1] !== 0) || (m[0] === 0 ? m[2][0] >= m[2][1] : m[2][1] >= m[2][0]))) ? 1 : 0 }); }
/* Sezon bitti: ödül, itibar, güven. Bir kez çağrılır */
function sezonSonu(K) {
  if (K.sat || !K.c.bitti) return K.sat; const vt = K.vaat, ilk = ilkYil(K); sonYaz(K); if (K.y >= SON) tabanYaz(K); yazHazir(K); const s = S.derece(K.c, 0), n = K.c.takimlar.length, d = s > n - duser(K), fark = K.hedef - s, odul = odulK(K, yuv(butce(72, K.l, K.y) * (.3 + 2.2 * Math.pow((n - s) / (n - 1), 2) + (s === 1 ? 1.2 : 0))));
  isle(K, 'odul', odul); const sb = K.sp ? K.sp.h ? s <= K.sp.h ? K.sp.hp : 0 : s === 1 ? K.sp.sam : s <= 3 ? K.sp.uc : 0 : 0; if (sb) { const a = spHak(K, K.c.i); isle(K, 'sponsor', yuv(yuv(a + sb) - yuv(a))); } const ck = d ? null : S.cikan(K.sonSira.u, cikSay(K), K.sonSira.p).includes(K.klp) && S.ligOz(K.l).ust || null, tut = s <= K.hedef || !!ck /* üst lige çıkan hedefini aşmıştır */; K.guven = kis(K.guven + (tut ? 18 : (-3 - (s - K.hedef) * 2) * sabir(K)), 0, 100); itb(K, (s === 1 ? (K.bekl === 1 ? 5 : 10) : 0) + (tut ? 3 + Math.min(5, fark) : -Math.min(7, s - K.hedef)) + Math.max(0, K.bekl - s) * .8); if (K.itibar > 72) K.itibar = Math.round((K.itibar - (K.itibar - 72) * .09) * 10) / 10;
  K.gelir = yuv(K.gelir * kis(1 + (K.bekl - s) * .012 + (s === 1 ? .05 : 0), .85, 1.18)); K.sat = { s, n, odul, sb, tut, dustu: d, hedef: K.hedef, cik: ck, ...(S.ligOz(K.l).ust ? { ck: ck ? 1 : 0 } : {}) }; if (s <= cikar_(K) && S.yedekMi(K.klp)) ani(K, 'İkinci takımlar üst lige çıkamaz, yerimize alttaki takım yükseldi.'); if (!d && K.c.dus === 0 && s > n - dusen(n)) ani(K, 'Bu sezon küme düşme kaldırıldı, ligde kaldık.'); sozBak(K); kaydaGec(K, s === 1 ? 'Şampiyon' : d ? 'Küme düştü' : tut ? 'Hedef tuttu' : 'Hedef tutmadı');
  if (vt) { const tm = vt === 1 ? s === 1 : !d; tarOyna(K, tm ? 10 : vt === 1 && s <= 3 ? -5 : -12, tm ? 'Sözünü tuttuğun için seni omuzlarda taşıdılar.' : 'Verdiğin sözü tutmadın, unutmuyorlar.'); if (tm) itb(K, 2); K.sat.vt = tm ? 1 : -1; }
  if (s === 1) tepki(K, 3, 'Şampiyonluğu sokaklarda kutluyorlar.', 3, 1);
  const alt = d ? altVar(K) : null; if (d && K.y < SONK && (K.guven >= 30 || K.tar >= 60)) { K.sat.kal = alt || '*'; itb(K, -3); K.isT = isIlan(K, 1); return K.sat; }
  if (d) K.kov = { neden: `${K.klp} küme düştü, yönetim seninle devam etmek istemedi.`, h: 99 }; else if (K.guven < 25 && !tut) { if (yaris(K, s) && basari(K)) haber(K, 'Hedef kaçtı ama son ana kadar yarışta kaldığın için yönetim seninle devam ediyor.'); else K.kov = { neden: 'Yönetim hedefi tutturamadığın için sözleşmeni yenilemedi.', h: 99 }; } if (K.kov) itb(K, -3); else { if (ilk && !tut && K.guven < 45) haber(K, 'Hedefi kaçırdın ama ilk sezonun olduğu için yönetim sana bir yıl daha verdi.'); const e = K.soz, A = isIlan(K, s === 1 ? 3 : tut ? 1 + (zar(K.klp, K.y, 'yz') < .5) : zar(K.klp, K.y, 'yz') < .15 ? 1 : 0); K.isT = e ? [{ ...e, soz: 1 }, ...A.filter(a => a.u !== e.u)].slice(0, 3) : A; } return K.sat;
}
/* Alt ligin verisi olmayan ülkelerde o sezon tek ekranda geçer. Rakipler ligin en zayıflarının bir basamak altıdır */
const ALTN = 18;
function altKur(K) {
  const T = K.c.takimlar.slice(1).map(t => t.guc).sort((a, b) => a - b), v = new Set(K.c.takimlar.map(t => t.ad)), h = new Map(), G = (g.LIGLER || {})[K.l] || {}; for (let y = 1975; y < K.y; y++) if (G[y]) for (const u in G[y].t) if (!v.has(u)) h.set(u, y);
  const A = [...h].sort((a, b) => b[1] - a[1]).slice(0, 34).map(x => x[0]); let i = 0; const L = S.karistir(A).slice(0, ALTN - 1); while (L.length < ALTN - 1) L.push(`${++i}. rakip`); const taban = T.slice(0, 3).reduce((a, x) => a + x, 0) / 3 - 4;
  K.kup = []; K.avr = null; K.alt = { y: K.y, R: L.map(u => [u, Math.round((taban + (Math.random() - .5) * 7) * 10) / 10]), son: null }; return K.alt;
}
/* secim: 'don' hemen çıkmaya oyna, 'genc' gençlerle kur */
function altOyna(K, secim) {
  const A = K.alt, puan = q => { const o = A.R.reduce((a, x) => a + x[1], 0) / A.R.length; return Math.round(kis(46 + (q - o) * 2.7 + (Math.random() + Math.random() - 1) * 13, 14, 96)); }, ben = K.c.takimlar[0].guc + (secim === 'don' ? 1.5 : -1.5);
  const TB = [[K.klp, puan(ben), 1], ...A.R.map(x => [x[0], puan(x[1])])].sort((a, b) => b[1] - a[1] || (a[2] ? -1 : 1)), s = TB.findIndex(x => x[2]) + 1, cik = s <= 3;
  isle(K, 'yonetim', -yuv(K.ek * .5)); isle(K, 'maas', -maasTop(K)); isle(K, 'yayin', yuv(K.gelir * .62 + (K.mek || 0))); if (secim === 'don') isle(K, 'gider', -yuv(K.ek * .2)); else for (const p of K.P) if (yasi(p.dog, K.y) <= 22 && !p.krl) { if (p.pot) p.mo = Math.max(p.mo || 0, 30); const n = p.pot ? 1 : 2; p.ek = Math.min(4, (p.ek || 0) + n); p.ov = Math.min(p.ov + n, 90); p.oz = p.oz.map(x => Math.min(99, x + n)); }
  K.gelir = yuv(K.gelir * (cik ? .95 : .8)); if (cik) { K.guven = Math.max(K.guven, 62); itb(K, s === 1 ? 5 : 4); tarOyna(K, 14, S.ligOz(K.l).ust ? 'Üst lige döndünüz, şehir bayram yeri.' : 'Birinci lige döndünüz, şehir bayram yeri.'); } else { K.guven = kis(K.guven - 13, 0, 100); itb(K, -3); tarOyna(K, -8, 'Bir yıl daha alt ligde kalmak kimseyi mutlu etmedi.'); }
  K.gecmis.unshift({ y: K.y, l: K.l, klp: K.klp, s: 0, as: s, n: ALTN, ger: null, son: cik ? 'Yükseldi' : 'Alt ligde kaldı', kup: [], boy: Math.round(K.boy), alt: 1 });
  if (kurguMu(K.y)) { const u = gerL(K.l, K.y).filter(u => u !== K.klp); K.sonSira = { l: K.l, y: K.y, u: [...u, K.klp] }; (K.lg ??= {})[K.y] = { l: K.l, u, k: K.klp }; } else { sonYaz(K, 1); if (K.y === SON) tabanYaz(K); } K.sonKupa = null;
  K.altG = cik ? 0 : 1; if (!cik && K.guven < 25) { K.kov = { neden: S.ligOz(K.l).ust ? 'Takımı üst lige döndüremediğin için yönetim yollarını ayırdı.' : 'Takımı birinci lige döndüremediğin için yönetim yollarını ayırdı.', h: 99 }; K.altG = 0; } A.son = { TB: TB.slice(0, 6), s, p: TB[s - 1][1], cik, sc: secim }; const al = cik || K.kov || K.y >= SONK ? null : altVar(K); if (al) { K.altG = 0; K.gecmis[0].al = al; } K.sat = { s: 0, n: ALTN, alt: 1, cik: al }; yazHazir(K); return A.son;
}
/* Rakip hocaların huyu: kulüpte üç sezon kalır. Maça nasıl çıkacağını ve gerideyken ne yapacağını belirler (motor.js, yapayZeka) */
const HUY = { denge: ['dengeli', 'Maçın gidişine göre karar verir.', {}], hucum: ['hücumcu', 'Kim gelirse gelsin öne çıkar, arkasında boşluk bırakır.', { anlayis: 1 }], temkin: ['temkinli', 'Geride bekler, öne geçerse maçı kapatır.', { anlayis: -1, pas: 2 }], pres: ['presçi', 'Topu kaybettiği yerde geri almak ister, takımı maç sonuna doğru yorulur.', { pres: 2, pas: 0 }], kumar: ['kumarbaz', 'Gol yerse beklemez, bütün takımla saldırır.', {}], inat: ['inatçı', 'Skor ne olursa olsun planını değiştirmez.', {}] };
/* Huy kadrodan çıkar, lige göre ölçülür. g: güç, t: orta sahanın ve savunmanın pas ile tekniği, o: hücumcuların savunmacılardan üstünlüğü, y: yaş. Ayağı düzgün güçlü takım önde basar, zayıf takım geride bekler, yaşlı kadro planından şaşmaz. Hocadan hocaya değişen küçük pay kuradır, üç yıl sürer */
const huyOlc = t => { const L = t.ilk.map((i, k) => [t.L[i], M.DIZ[t.diz][k].m]).filter(a => a[0] && a[1] !== 'KL').map(a => [M.oyuncu(a[0]), a[1]]), or = (A, f) => A.length ? A.reduce((s, a) => s + f(a[0]), 0) / A.length : 70, on = L.filter(a => ['SF', 'KNT', 'OOS'].includes(a[1])), ar = L.filter(a => ['STP', 'BEK', 'DOS'].includes(a[1])); return { g: t.guc, t: or(L.filter(a => a[1] !== 'SF' && a[0].oz), o => (o.oz[2] + o.oz[3]) / 2), o: or(on, o => o.ov) - or(ar, o => o.ov), y: or(L, o => o.yas || 26) }; };
const huy = (u, y, b, H) => {
  const z = k => { if (!b || !H || H.length < 2) return 0; const m = H.reduce((s, h) => s + h[k], 0) / H.length, d = Math.sqrt(H.reduce((s, h) => s + (h[k] - m) ** 2, 0) / H.length) || 1; return kis((b[k] - m) / d, -2.5, 2.5); }, g = z('g'), t = z('t'), o = z('o'), ya = z('y');
  const P = { denge: .62, hucum: .3 * g + .5 * o, temkin: -.6 * g - .2 * o - .2 * t, pres: .3 * g + .5 * t - .25 * ya, kumar: .5 * o - .4 * g + .1, inat: .55 * ya + .1 };
  let e = 'denge', v = -9; for (const h in P) { const p = P[h] + zar(u, Math.floor(y / 3), 'huy' + h) * .9; if (p > v) { v = p; e = h; } } return e;
};
/* Yeni sezona geçiş. V: yeni sezonun kadroları, C: { kimlik: kart }. Plan: gerçekte gelen, giden; sözleşmesi biten; bırakan */
const lazimKart = K => [...K.P.map(p => p.id), ...Object.keys(K.dis).map(Number)].filter(id => id > 0);
function yazPlan(K, V, C, V0) {
  /* Oyuncuların bu yaza kadarki kulübü: gelişi iptal edilen oyuncu orada kalır */ const onc = {}; for (const l in V0 || {}) for (const u in V0[l]) for (const o of V0[l][u]) onc[o[8]] = u;
  const c = K.c; if (c) { const t = c.takimlar[0]; K.takt = { anlayis: t.anlayis, pas: t.pas, pres: t.pres, sert: t.sert, yon: t.yon || 0, terc: t.terc || 0, diz: t.diz, dzE: t.dzE }; } if (K.sat && K.sat.cik) { K.l = K.sat.cik; K.sat.cik = null; } const y = K.y + 1, ev = evi(K, V), ger = new Map(), yer = {}; for (const l in V) for (const u in V[l]) for (const o of V[l][u]) { ger.set(o[8], o); yer[o[8]] = u; }
  /* ligde kaldığı için kimliksiz oynattığımız kulübü devralan hoca: aynı adam bu yıl dosyada varsa gerçek kimliğini alır */ if (K.P.some(p => p.id <= -1e3 && p.id > -1e4)) { const B = new Map([...ger.values()].map(o => [o[0] + '|' + o[7], o[8]])); for (const p of K.P) if (p.id <= -1e3 && p.id > -1e4) { const i = B.get(p.ad + '|' + p.dog); if (i && !K.P.some(q => q.id === i)) p.id = i; } }
  const pl = { y, gelen: [], giden: [], biten: [], birakan: [], gelisim: [], kbit: [], kdon: [], genc: gencler(K, V, y) };
  for (const { p, u } of K.kira || []) { delete K.dis[p.id]; if (p.pot) p.mo = Math.max(p.mo || 0, 28); else if (yasi(p.dog, K.y) <= 23) { p.ek = Math.min(4, (p.ek || 0) + 1); if (kurguMu(y)) p.ov++; } K.P.push(p); pl.kdon.push({ id: p.id, ad: p.ad, klp: u }); } K.kira = [];
  for (const p of K.P) { if (p.krl) { pl.kbit.push({ id: p.id, ad: p.ad, klp: p.krl }); continue; } const kg = kurguMu(y), k = kg ? null : C[p.id], o = kg ? null : ger.get(p.id), yas = yasi(p.dog, y); if (kg) p.ger = 0; let v = k ? kartP(k, y) : o ? [o[4], ...o[5]] : [p.ov, ...p.oz]; if (p.pot && !k && !o) { const n = buyu(p.ov, p.pot, yas, p.mo || 0), f = n - p.ov; v = [n, ...AN().yasla(p.oz, f, p.mv, yas)]; } if (kg && !p.pot) { const d = g.KURGU.uyar(y, p.ov + g.KURGU.deg(K.kg, p.id, yas, y, p.ov, p.mv[0] === 'KL')) - p.ov; v = [kis(p.ov + d, 40, 98), ...AN().yasla(p.oz, d, p.mv, yas)]; } v = AN().yaz(p, v, yas, k || o); if (kg && !p.pot ? g.KURGU.birak(K.kg, p.id, yas, y, p.ov) : !o && (k ? emekli(k, p.dog, y) : yas > 36)) if (p.kal1 !== K.y) { pl.birakan.push({ id: p.id, ad: p.ad, yas }); continue; }
    pl.gelisim.push({ id: p.id, ad: p.ad, e: p.ov, ov: v[0], oz: v.slice(1), k: k || o ? 1 : 0 }); const evde = ev && ev.some(x => x[8] === p.id);
    if (p.kal1 === K.y && !evde) continue;   // bırakmaktan vazgeçti: bir yıl daha bizde, ne eski kulübü ne de sözleşmesi ayırır (yazUygula)
    if (p.ger && !evde && ev) pl.giden.push({ id: p.id, ad: p.ad, ov: v[0], yas, klp: yer[p.id] || null, b: yer[p.id] && p.soz > y - 1 ? yuv(deger(v[0], yas) * .5) : 0, git: 1 }); else if (p.soz < y && !(p.ger && evde)) pl.biten.push({ id: p.id, ad: p.ad, ov: v[0], yas, maas: yuv(maasT(v[0]) * mkat(K, y) * (p.mut ? 1.35 : 1.1)), kal: 0 }); }
  if (ev && !kurguMu(y)) for (const o of ev) if (!K.P.some(p => p.id === o[8] && !p.krl) && !(K.dis[o[8]] && K.dis[o[8]].son >= y) && !K.alinmaz[o[8]]) pl.gelen.push({ id: o[8], onc: (K.dis[o[8]] || {}).klp || (onc[o[8]] !== K.klp && onc[o[8]]) || '', ad: o[0], mv: o[2], ov: o[4], yas: o[3], alt: o[9] && o[3] <= 21 ? 1 : 0, b: o[9] && o[3] <= 21 ? 0 : yuv(deger(o[4], o[3]) * .5), gel: 1 });
  if (kurguMu(y)) kurguYaz(K, V, y, pl);
  // gerçek transferleri yönetim karşılar: net bedel yaz bütçesinin üçte birini geçmez
  const top = pl.gelen.reduce((a, x) => a + x.b, 0), sin = pl.giden.reduce((a, x) => a + x.b, 0) + butce(K.boy, K.l, y, K.klp) * .33; if (top > sin) for (const x of pl.gelen) x.b = yuv(x.b * sin / top);
  for (const x of pl.gelen) x.t = x.alt ? 0 : Math.max(x.b, yuv(deger(x.ov, x.yas))); pl.tav = yuv(butce(K.boy, K.l, y, K.klp) * .05); if (kurguMu(y)) pl.gelen.forEach((x, i) => { x.gel = i < DESTEK ? 1 : 0; });
  pl.gelen.sort((a, b) => b.gel - a.gel || b.ov - a.ov); pl.giden.sort((a, b) => b.ov - a.ov); K.plan = pl; return pl;
}
/* Yaz desteği: gerçek transferlerin çoğunu yönetim öder. Kurgu yazında en çok DESTEK isim desteklenir, ötekilerin tamamı bütçeden çıkar. Kullanılmayan destekten küçük bir pay bütçeye kalır */
const DESTEK = 5;
function yazPay(pl) { let n = 0, geri = 0; const b = pl.gelen.map(x => { if (x.gel) return !kurguMu(pl.y) || x.alt || ++n <= DESTEK ? x.b : x.t ?? x.b; geri += x.b * .3; return n < DESTEK || !kurguMu(pl.y) ? x.b : x.t ?? x.b; }); return { b, n, geri: kurguMu(pl.y) && n >= DESTEK ? 0 : yuv(Math.min(geri, pl.tav || 0)) }; }
/* Kurgu yazında gerçekte olan bir transfer yoktur: yönetim takımın gücünü koruyacak bir liste getirir, bitmesi iyi olmayan sözleşmeleri uzatmayı önerir */
function kurguYaz(K, V, y, pl) {
  const G = new Map(pl.gelisim.map(x => [x.id, x.ov])), git = new Set([...pl.birakan, ...pl.kbit].map(x => x.id)), P = K.P.filter(p => !git.has(p.id)), q = Math.max(guc11(P.map(p => [0, 0, 0, 0, G.get(p.id) ?? p.ov])), Math.min(K.boy, 84) - 2);
  for (const x of pl.biten) if (x.ov >= q - 7 && x.yas < 35) x.kal = 1;
  const kal = P.filter(p => { const b = pl.biten.find(x => x.id === p.id); return !b || b.kal; }), IS = { KL: 2, STP: 4, BEK: 4, DOS: 2, OS: 3, OOS: 1, KNT: 4, SF: 3 }, var_ = {}, L = []; for (const p of kal) if ((G.get(p.id) ?? p.ov) >= q - 9) var_[p.mv[0]] = (var_[p.mv[0]] || 0) + 1;
  const eks = Object.entries(IS).flatMap(([m, n]) => Array(Math.max(0, n - (var_[m] || 0))).fill(m)), bos = Math.max(1, Math.min(9, eks.length)), top = Object.keys(V).flatMap(l => Object.keys(V[l]).filter(u => u !== K.klp).flatMap(u => { const s = guc11(V[l][u]); return s > q + 2 ? [] : V[l][u].map(o => [o, u, s]); })).filter(([o]) => o[4] >= q - 5 && o[4] <= q + 1 && o[3] < 31 && !K.dis[o[8]] && !K.alinmaz[o[8]] && !K.P.some(p => p.id === o[8]));
  for (const m of S.karistir([...eks, 'SF', 'OS', 'STP']).slice(0, bos)) { const a = top.filter(([o]) => o[2][0] === m && !L.includes(o[8])).map(t => [t, t[0][4] + zar(K.kg, y, t[0][8]) * 5 - Math.max(0, t[0][3] - 26)]).sort((x, z) => z[1] - x[1])[0]; if (!a) continue; const [o, u] = a[0]; L.push(o[8]); pl.gelen.push({ id: o[8], ad: o[0], mv: o[2], ov: o[4], yas: o[3], alt: 0, klp: u, b: yuv(deger(o[4], o[3]) * .5), gel: 1 }); }
}
/* Planı uygula ve yeni sezonu aç */
/* Yazın kadro ve para bölümü. yazUygula ile yaz ekranındaki tahmin (yazKasa) aynı hesabı kullanır; sezon açılırken gelen alt lig desteğini yazKasa ayrıca ekler */
function yazKadro(K, V, C, gercek) {
  if (K.soz) sozBoz(K); const pl = K.plan, ev = evi(K, V) || []; K.y = pl.y; K.mali = {}; K.gercek = gercek; K.c = null; for (const p of K.P) if (p.kal1 === K.y - 1 && !p.krl && !ev.some(o => o[8] === p.id)) { p.ger = 0; p.soz = Math.max(p.soz, K.y); } for (const g of pl.gelisim) { const p = K.P.find(x => x.id === g.id); if (p) { p.eov = p.ov; p.ov = g.ov; p.oz = g.oz; if (p.pot) AN().sifirla(p); if (p.ger && p.soz < K.y) { p.soz = K.y + Math.min(enCokYil(yasi(p.dog, K.y)) - 1, 1 + Math.floor(zar(p.id, K.y) * 3)); p.maas = yuv(maasN(K, p.ov)); } } }
  const git = new Set([...pl.birakan, ...(pl.kbit || [])].map(x => x.id)); for (const x of pl.giden) if (x.git) { git.add(x.id); isle(K, 'satis', x.b); } else { const p = K.P.find(q => q.id === x.id); p.ger = 0; p.mut = x.klp ? 1 : 0; if (x.klp && globalThis.DERT) globalThis.DERT.izYaz(K, p, 'e', x.klp); if (p.soz < K.y) p.soz = K.y; p.soz = Math.max(p.soz, K.y); }
  for (const x of pl.biten) if (x.kal) { const p = K.P.find(q => q.id === x.id); p.maas = x.maas; p.soz = K.y + Math.min(2, enCokYil(x.yas) - 1); p.mut = 0; } else git.add(x.id); K.P = K.P.filter(p => !git.has(p.id));
  for (const id in K.dis) { if (K.dis[id].son < K.y) delete K.dis[id]; else if (C[id] && !kurguMu(K.y)) K.dis[id].kart = C[id]; else if (K.dis[id].pot) { const d = K.dis[id], n = buyu(d.ov, d.pot, yasi(d.dog, K.y), 10), f = n - d.ov; d.ov = n; d.oz = AN().yasla(d.oz, f, d.mv, yasi(d.dog, K.y)); } } for (const id in K.alinmaz) if (K.alinmaz[id] < K.y) delete K.alinmaz[id];
  const herk = kurguMu(K.y) && new Map(Object.values(V).flatMap(l => Object.values(l)).flat().map(o => [o[8], o])); const pay = yazPay(pl); if (pay.geri > 0) isle(K, 'yonetim', pay.geri); pl.gelen.forEach((x, i) => { /* İşareti kaldırılan gerçek transfer boşta kalmaz: bu sezon eski kulübündedir. Eski kulübü bilinmiyorsa ('?') bu sezon pazarda görünmez */ if (!x.gel) { const o = !herk && ev.find(o => o[8] === x.id); if (o) K.dis[x.id] = { ...disari(K, { ad: o[0], mv: o[2], dog: o[7], ov: o[4], oz: o[5] }, x.onc || '?'), son: K.y }; return; } K.P.push(yeniP(K, herk ? herk.get(x.id) : ev.find(o => o[8] === x.id), { bed: pay.b[i], dnm: 'yaz', ...(x.alt ? {} : { yon: 1 }) })); isle(K, 'alis', -pay.b[i]); const a = (K.rek ??= {}).alis; if (!x.alt && pay.b[i] > 0 && (!a || pay.b[i] * kur(K.y) > a.b * kur(a.y))) K.rek.alis = { ad: x.ad, b: pay.b[i], y: K.y }; });
  for (const x of pl.genc || []) if (x.al) K.P.push({ id: x.id, ad: x.ad, mv: x.mv, dog: x.dog, ov: x.ov, oz: x.oz, no: bosNo(K, 0, x.mv), maas: yuv(maasN(K, x.ov)), soz: K.y + 3, ger: 0, gel: K.y, pot: x.pot, th: x.th });
  if (K.ts && K.ts.yap) { K.ts[K.ts.yap]++; K.ts.yap = null; }
  tamKadro(K, Object.values(V[K.l] || Object.values(V)[0]).flat());
  while (K.P.length > 32) K.P.splice(K.P.indexOf(zayif(K)), 1);
  K.boy = K.boy * .85 + guc11(K.P.map(p => satir(p, K.y))) * .15 + (K.sat ? (K.sat.s === 1 ? .4 : 0) + kis((K.bekl - K.sat.s) * .08, -.3, .8) : 0); K.boy = Math.min(K.boy, 91); const w = maasTop(K) / mkat(K); K.mek = maasEk(K); K.ek = yuv(butceK(K.boy, K.l, K.y, K.klp) * .65 * kis(K.guven / 60, .5, 1.25)); if (K.para > 0) { const kal = Math.min(K.para, K.ek * .5); K.geri = yuv((K.para - kal) * kasaPay(K)); K.para = yuv(K.para - K.geri); } else K.geri = 0; isle(K, 'yonetim', K.ek); K.gelir = yuv(K.gelir * .4 + Math.min(w * 1.04, K.gelir * 1.35) * .6); }
function yazUygula(K, V, C, gercek, forma) {
  yazKadro(K, V, C, gercek); K.plan = null; ligBasla(K, V, forma); if (K.geri > K.ek * .05) haber(K, `Yönetim kasada biriken ${para(K.geri, K.y)} tutarını borçlara ve kulüp giderlerine ayırdı.`); if (K.yerine) haber(K, `${K.klp} bu sezon ${K.yerine} yerine bu ligde oynuyor.`); ligHab(K, ILERI.get(V));
}
/* Bu planla sezon açılınca kasada ne olur: { kalan, geri: yönetimin payı, ek: yeni bütçe, son }. Kariyerin kopyasında hesaplanır, hiçbir şeyi değiştirmez */
function yazKasa(K, V) { gelecek(K, V); const { c, kup, haber: _, ...r } = K, k = { ...JSON.parse(JSON.stringify(r)), haber: [] }; yazKadro(k, V, {}, K.gercek); const kalan = k.para + k.geri - k.ek; k.spd = 0; altDestek(k); /* ligBasla'nın ilk ödemesi: alt lig desteği yeni bütçeye katılır */ return { kalan, geri: k.geri, ek: k.para + k.geri - kalan, son: k.para }; }
/* Sezon açılırken ligin haberleri */
const ligHab = (K, ner, yeni) => { if (K.altG) return; if (K.c.dus > dusen(K.c.takimlar.length)) haber(K, `Bu sezon ligden ${K.c.dus} takım düşecek.`); if (ner) for (const m of tarihFark(K, ner, yeni)) haber(K, m); };
/* İtibarın yettiği en güçlü kulüp: tanınmayan hocayı üst lig takımı istemez */
const itbUst = K => Math.min(62 + K.itibar * .27, 52 + K.itibar * .41);
/* Çalışırken gelen iş teklifleri: gelecek sezonun kulüplerinden, şimdikinden zengin ve itibarının yettiği olanlar */
function isIlan(K, n) {
  const y = K.y + 1, kg = kurguMu(y), yl = kg ? K.y : y, l0 = K.sat && K.sat.cik || K.l, ben = butce(K.boy, l0, y, K.klp), A = []; if (y > SONK || !g.LIGLER) return A;
  /* sıçrama kademelidir: şimdiki kulübünün gücüne son sezonun kadar eklenir, büyük adı olan hoca küçük kulüpten de istenir */ const sr = S.derece(K.c, 0), dus = K.sat && K.sat.dustu, adm = dus ? -1 : kis(3 + (K.bekl - sr) * .35 + (sr === 1 ? 2 : 0) + (K.itibar - 50) * .06, 1, 9), ust = Math.min(itbUst(K), Math.max(gucu(K, l0, yl, K.klp) + adm, 48 + K.itibar * .35));
  /* bizim ülkede tablomuz geçer: sezon bittiyse gelecek yılın listesi, sürüyorsa düşme hattının üstündekiler. Kurgu yılının listesi yaza kadar kurulmaz: bu sezonun kulüplerinden düşme tehlikesi olmayanlar sayılır */
  const biz = kg ? { [K.l]: anTablo(K).slice(0, K.c.takimlar.length - duser(K)) } : isListe(K), var_ = l => { const t = (LIG_(l)[yl] || { t: {} }).t, L = Object.keys(t); return kg ? L.filter(u => t[u][1] <= L.length - 4) : L; };
  for (const l in g.LIGLER) for (const u of biz && biz[l] || var_(l)) { const gc = gucu(K, l, yl, u); if (u === K.klp || gc > ust) continue; const b = butce(boyBul(l, u, y, gc), l, y, u); if (b >= ben * (dus ? .4 : .8)) A.push({ l, u, s: Math.round(gc), b, p: gc + (b > ben * 1.15 ? 6 : 0) + (l === K.l ? 3 : 0) + zar(u, K.y, K.c.i) * 9 }); }
  A.sort((a, b) => b.p - a.p); const R = []; for (const a of A) { if (R.length === n) break; if (R.filter(x => x.l === a.l).length < 2) R.push({ l: a.l, u: a.u, s: a.s, b: a.b, ...isOzet(K, a, biz) }); } return R;
}
const anTablo = K => S.tablo(K.c.takimlar.map((_, i) => i), K.c.tur.flatMap(t => t.m)).map(x => K.c.takimlar[x.i].ad);
function isListe(K) {
  const y = K.y + 1; if (K.c.bitti) { const q = listele(K); return q && q.A; }
  const v = new Set(K.c.takimlar.map(t => t.ad)); return Object.fromEntries(ulkeLig(K.l, y).map(l => [l, l === K.l ? anTablo(K).slice(0, K.c.takimlar.length - duser(K)) : gerL(l, y).filter(u => !v.has(u))]));
}
/* Kulübün y yılındaki gücü: o yılın dizininden, orada yoksa bu sezonki kadrosundan */
const gucu = (K, l, y, u) => { for (const x of [l, ...ulkeLig(l, y)]) { const t = LIG_(x)[y] && LIG_(x)[y].t[u]; if (t) return t[0]; } const t = K.c && K.c.takimlar.find(t => t.ad === u); return t ? Math.round(guc11(t.L)) : 60; };
/* İş teklifinin özeti, kadrolar yüklenmeden: { butce, hedef, n, dus, sr, son, bz }. hedefAd(hedef, n, dus) ile yazılır. son: { l, s, an }, an varsa ligimizdeki şimdiki sırası, yoksa en son biten sezonda gerçekte bitirdiği yer. bz: { l, s }, biten sezonda bizim tablodaki yeri ya da null */
function isOzet(K, t, biz = kurguMu(K.y + 1) ? null : isListe(K)) {
  const y = K.y + 1, yl = kurguMu(y) ? K.y : y, U = K.c.bitti && biz && biz[t.l] || gerL(t.l, yl), gc = gucu(K, t.l, yl, t.u), boy = boyBul(t.l, t.u, y, gc), z = kurguMu(y) ? null : yazOz(t.l, y).d, bt = K.c.bitti || K.kov, son0 = bt ? K.y : K.y - 1;
  let son = null; const i = K.c.takimlar.findIndex(x => x.ad === t.u); if (i > 0 && !bt) son = { l: K.l, s: anTablo(K).indexOf(t.u) + 1, an: 1 }; else if (son0 < SON) for (const a in g.LIGLER) { const r = LIG_(a)[son0] && LIG_(a)[son0].t[t.u]; if (r && r[1]) son = { l: a, s: r[1] }; }
  const G = U.filter(u => u !== t.u).slice(0, U.length - 1).map(u => gucu(K, t.l, yl, u)); return { butce: butceK(boy, t.l, y, t.u), son, bz: bizSira(K, t.u), ...beklenti([gc, ...G], boy, z, bt ? gecSira(K.sonSira, y, t.l, t.u) : 0) };
}
/* Sezon içindeki teklife cevap. ne: 'red' | 'koz' (yönetimden bütçe iste) | 'soz' (yazın geleceğim) */
function isYanit(K, ne) {
  const t = K.isT[0]; K.isT = []; if (ne === 'soz') { K.soz = { l: t.l, u: t.u, s: t.s, b: t.b }; K.guven = kis(K.guven - 8, 0, 100); tarOyna(K, -12, `${t.u} ile anlaştığını duydular, sana kızgınlar.`); haber(K, `Sezon sonunda ${t.u} takımına geçmek için söz verdin.`); return { m: `${t.u} yazın seni bekliyor. Taraftar ve yönetim bunu hoş karşılamadı.` }; }
  if (ne === 'red') { K.guven = kis(K.guven + 5, 0, 100); tarOyna(K, 6, `${t.u} teklifini reddettiğin için seni alkışladılar.`); haber(K, `${t.u} teklifini reddettin.`); return { m: 'Yönetim ve taraftar bağlılığını unutmayacak.' }; }
  if (K.guven >= 58) { const b = yuv(butceK(K.boy, K.l, K.y, K.klp) * .18); isle(K, 'yonetim', b); K.guven = kis(K.guven - 7, 0, 100); haber(K, `Yönetim kalman için transfer bütçeni ${para(b, K.y)} artırdı.`); return { m: `Yönetim seni kaybetmek istemedi, bütçene ${para(b, K.y)} ekledi.` }; }
  K.guven = kis(K.guven - 10, 0, 100); return { m: 'Yönetim blöfünü gördü. "İstersen git" dediler, güvenleri azaldı.' };
}
/* İşsizken gelen teklifler (y sezonunun kadrolarıyla). Ayrılan hocayı bir kademe aşağıdan isterler: daha zayıf kulüp ya da daha küçük lig, sezon ne kadar kötüyse o kadar aşağıdan.
   Kademe, bütçenin ölçeğidir: kulübün büyüklüğüyle liginin parası birlikte sayılır */
const kademe = (l, u, y, boy) => 5 * Math.log(butce(boy, l, y, u) + .001);
function isTeklif(K, V) {
  gelecek(K, V); const y = K.y + 1, T_ = l => (((g.LIGLER || {})[l] || {})[y] || { t: {} }).t, eskiG = Math.min(guc11(K.P.map(x => satir(x, K.y))), V[K.l] && V[K.l][K.klp] ? guc11(V[K.l][K.klp]) : 99);
  const son = K.gecmis[0] && K.gecmis[0].y === K.y ? K.gecmis[0] : null, kotu = !son ? .3 : son.alt ? .7 : Math.max(kis((son.s - K.hedef) / (son.n * .4), 0, 1), son.s > son.n - (K.sonSira && K.sonSira.y === K.y && K.sonSira.d || dusen(son.n)) ? .8 : 0);
  const eskiK = kademe(K.l, K.klp, y, K.boy), tavan_ = eskiK - 1 - 3 * kotu, ust = Math.min(itbUst(K) - 1, eskiG - .5 - 1.5 * kotu), A = [];
  for (const l in V) for (const u in V[l]) if (u !== K.klp && V[l][u].length >= 15) { const s = guc11(V[l][u]), k = kademe(l, u, y, boyBul(l, u, y, T_(l)[u] ? T_(l)[u][0] : s)); A.push({ l, u, s: Math.round(s), k, uy: s <= ust && k <= tavan_, p: k + (l === K.l ? 4 : 0) + zar(u, K.y, K.gecmis.length) * 6 }); }
  const n = kotu > .75 ? 2 : kotu > .4 ? 3 : 4, R = [], ekle = (L, en) => { for (const a of L) { if (R.length >= en) break; if (!R.includes(a) && R.filter(x => x.l === a.l).length < 2) R.push(a); } };
  ekle(A.filter(a => a.uy).sort((a, b) => b.p - a.p), n);
  /* yer kalmadıysa kariyer yolu kapanmasın: eski kulüpten küçük olanların en büyükleri, o da yoksa en küçükler */
  if (R.length < 2) ekle(A.filter(a => a.k < eskiK).sort((a, b) => b.p - a.p).sort((a, b) => (a.s <= eskiG ? 0 : 1) - (b.s <= eskiG ? 0 : 1)), 2); if (R.length < 2) ekle(A.sort((a, b) => a.k - b.k), 2);
  return R.map(a => ({ l: a.l, u: a.u, s: a.s })).sort((a, b) => b.s - a.s);
}
/* Söz verdiği kulübe gitmemek itibar kaybettirir */
const sozBoz = K => { if (!K.kov) itb(K, -6); K.soz = null; };
/* Söz verdiğin kulüp bizim tabloda düştüyse anlaşma kendiliğinden biter; başka lige geçtiyse teklif oradan sürer */
function sozBak(K) { const t = K.soz, q = t && listele(K); if (!q) return; const L = Object.keys(q.A), l = L.find(l => q.A[l].includes(t.u)); if (l) t.l = l; else if (L.includes(t.l)) { K.soz = null; ani(K, `${t.u} küme düştü, yaz için verdiğin söz kendiliğinden bitti.`); } }
/* Yeni kulübe geçiş: eski kadro gerçek hayatına döner, senin aldıkların eski kulüpte kalır */
function isAl(K, V, l, u, gercek, forma) {
  for (const p of K.P) if (!p.ger && (p.id > 0 || p.pot)) K.dis[p.id] = disari(K, p, K.klp);
  /* aynı ülkede kalırsa ligi kendi tablosuyla sürer, başka ülkeye giderse iki lig de gerçek tarihle açılır */
  let ner = null; if (S.LIGA[l][1] === S.LIGA[K.l][1]) { ner = gelecek(K, V, 1); if (!V[l][u] && (V.dus_ || {})[u]) { const Y = { ...V[l] }; delete Y[Object.keys(Y).filter(x => x !== K.klp).pop()]; V[l] = { ...Y, [u]: V.dus_[u][1] }; } } else geriAl(V); K.altG = 0; K.alt = null;
  if (K.soz && K.soz.u !== u) sozBoz(K); if (!K.kov && K.sadik) itb(K, -5); K.y++; K.sat = null; K.plan = null; K.gercek = gercek; kulupKur(K, V, l, u); ligBasla(K, V, forma); ligHab(K, ner, 1);
}
const D = { gencSoz, kur, yabMi, yabDurum, yabEngel, alabilir, maasGerek, yerliYukle, tarHava, elleYaz, payOku, adlar, adUydur, MK: 1, kadroSira, mkat, maasN, yabSinir, yabanciMi, sezonBek, yerGuc, ilkAday, ilkKoy, huyOlc, sart, yonetim, sonDurum, playof, uygunluk, butceK, alir, kirAcik, macBek, BEKG, EVG, SPK, ani, sattin, emekli, kiraBed, kiraOlur, kirala, kiraTalip, kiraVer, tepki, derbi, itb, rekor, TESIS, tesisBed, tesisYap, statC, gencler, giderPay, isIlan, isYanit, moralOyna, isle, tarOyna, lg, satir, yuv, kis, ANT, GOZ, GOZT, BILET, SONK, kurguMu, altKur, altOyna, HUY, huy, gozUcret, gozAday, gozRapor, doluluk, tamamla, goc, sponsorlar, sponsorSec, boyBul, butce, SON, zar, kur, para, deger, maasT, guc11, yasi, kartP, dunya, pazar, istenen, istenenSimdi, maasIste, istek, donemKal, donem, orta, bonservis, anlas, satabilir, yeniGel, satPay, teklifUret, teklifYanit, birak, tazminat, yeniMaas, yenile, haber, maasTop, dusen, hedefAd, baslat, hafta, cagir, gencYap, eksikMv, onar, dolgu, sezonSonu, lazimKart, yazPay, DESTEK, yazPlan, yazUygula, isTeklif, isAl, teklifBak, enCokYil, sezonAd };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.KARIYER = D;
/* ligin tarihten ayrılması, ara dönem, derbi ve moral için dışarı açılanlar. yazUygula: ligimizin yeni listesi K daha değişmeden kurulur */
Object.assign(D, { yazOz, yazKasa, aniOlur, aniSec, yazUygula: (K, V, ...x) => { gelecek(K, V); yazUygula(K, V, ...x); }, kisSon, hepMoral, yazHazir, listele, isOzet, duser, uydur, kadroDiz, buyut, gerL, yazOz, havKod, tabanYaz });
})(typeof window !== 'undefined' ? window : globalThis);
