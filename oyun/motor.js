/* Maç motoru. Ekrandan bağımsızdır: tarayıcıda da node'da da çalışır.
   Koordinat: takımın kendi gözünden x 0 (kendi kalesi) - 100 (rakip kale), y 0-100. */
(function (g) {
'use strict';
const s = (m, x, y) => ({ m, x, y });
const DIZ = {
  '4-4-2': [s('KL',4,50),s('BEK',25,13),s('STP',19,37),s('STP',19,63),s('BEK',25,87),s('KNT',57,13),s('OS',46,38),s('OS',46,62),s('KNT',57,87),s('SF',75,40),s('SF',75,60)],
  '4-3-3': [s('KL',4,50),s('BEK',25,13),s('STP',19,37),s('STP',19,63),s('BEK',25,87),s('DOS',38,50),s('OS',49,30),s('OS',49,70),s('KNT',65,14),s('SF',75,50),s('KNT',65,86)],
  '4-2-3-1': [s('KL',4,50),s('BEK',25,13),s('STP',19,37),s('STP',19,63),s('BEK',25,87),s('DOS',39,38),s('OS',42,62),s('KNT',61,14),s('OOS',62,50),s('KNT',61,86),s('SF',77,50)],
  '4-1-2-1-2': [s('KL',4,50),s('BEK',26,13),s('STP',19,37),s('STP',19,63),s('BEK',26,87),s('DOS',36,50),s('OS',47,27),s('OS',47,73),s('OOS',61,50),s('SF',75,38),s('SF',75,62)],
  '4-5-1': [s('KL',4,50),s('BEK',23,13),s('STP',18,37),s('STP',18,63),s('BEK',23,87),s('KNT',57,13),s('OS',50,34),s('DOS',37,50),s('OS',50,66),s('KNT',57,87),s('SF',76,50)],
  '3-5-2': [s('KL',4,50),s('STP',20,26),s('STP',17,50),s('STP',20,74),s('BEK',44,9),s('DOS',37,50),s('OS',47,31),s('OS',47,69),s('BEK',44,91),s('SF',74,39),s('SF',74,61)],
  '3-4-3': [s('KL',4,50),s('STP',20,26),s('STP',17,50),s('STP',20,74),s('BEK',46,10),s('OS',43,38),s('OS',43,62),s('BEK',46,90),s('KNT',67,20),s('SF',75,50),s('KNT',67,80)],
  '5-3-2': [s('KL',4,50),s('BEK',37,9),s('STP',18,29),s('STP',16,50),s('STP',18,71),s('BEK',37,91),s('OS',49,30),s('DOS',39,50),s('OS',49,70),s('SF',75,40),s('SF',75,60)]
};
/* Satır: sahadaki görev. Sütun: oyuncunun asıl mevkisi. */
const UY = {
  KL:{KL:1}, STP:{STP:1,BEK:.93,DOS:.93,OS:.85,OOS:.72,KNT:.72,SF:.74}, BEK:{BEK:1,STP:.91,KNT:.91,DOS:.91,OS:.89,OOS:.8,SF:.75},
  DOS:{DOS:1,OS:.97,STP:.92,OOS:.88,BEK:.88,KNT:.8,SF:.72}, OS:{OS:1,DOS:.97,OOS:.97,KNT:.91,BEK:.87,STP:.82,SF:.82},
  OOS:{OOS:1,OS:.96,SF:.94,KNT:.96,DOS:.87,BEK:.8,STP:.7}, KNT:{KNT:1,OOS:.95,OS:.93,SF:.93,BEK:.91,DOS:.83,STP:.7},
  SF:{SF:1,OOS:.94,KNT:.94,OS:.84,DOS:.75,BEK:.74,STP:.76} };
const uyum = (m, o) => { let e = 0; for (const a of o.mv) { const v = m === 'KL' || a === 'KL' ? (m === a ? 1 : .35) : (UY[m][a] || .7); if (v > e) e = v; } return e; };
/* Belli bir yerin uyumu: bekte ve kanatta öbür tarafın adamı biraz düşer (yer.y < 50 sol). Tarafı bilinmeyende, iki tarafta da oynayanda, orta alanda ve stoperde uyum aynı kalır */
const TERS = { BEK: .95, KNT: .98 };
const yerUy = (yer, o) => { const c = TERS[yer.m], t = o.trf; if (!c || !t || t === 'B' || (t === 'L') === (yer.y < 50)) return uyum(yer.m, o); let e = 0; for (const a of o.mv) { const v = a === 'KL' ? .35 : (UY[yer.m][a] || .7) * (a === 'BEK' || a === 'KNT' ? c : 1); if (v > e) e = v; } return e; };
const kis = (v, a, b) => v < a ? a : v > b ? b : v;
const YOR = { KL:.22, STP:.82, BEK:1.12, DOS:1.02, OS:1.1, OOS:1.02, KNT:1.14, SF:1 };

/* Oyuncu uyumu. Bağ: aynı takımda birlikte geçen yıllar (yl). 2+ yıl 1, tek yıl .6, en çok 2 yıl arayla .3.
   Yılları bilinmeyenler gerçek turnuva kadrolarıdır, hepsi eşit ve orta düzeyde uyumludur. */
/* Transferle ya da karma kadroda bir araya gelenler: eskiden gerçekten aynı takımda oynamışlarsa bağları küçük bir pay artar (bir sezon .55, daha çoğu .75). Kimin kiminle oynadığını sayfa söyler (eski.js) */
let ESKI = null; const eskiKur = f => { ESKI = f; }, eskiBag = (a, b) => { const n = ESKI ? ESKI(a.kim, b.kim) : 0; return n > 1 ? .75 : n ? .55 : 0; };
const bag = (a, b) => { if (!a || !b) return 0; if (!a.yl || !b.yl) return Math.max(.3, eskiBag(a, b)); let n = 0, y = 99; for (const p of a.yl) for (const q of b.yl) { const f = Math.abs(p - q); if (!f) n++; if (f < y) y = f; } return n > 1 ? 1 : n ? .6 : y <= 2 ? .3 : 0; };
const KOM = {}; /* dizilişte yan yana oynayanlar: her görev için en yakın üç görev */
const komsu = d => KOM[d] || (KOM[d] = (() => { const S = DIZ[d], P = new Set(); S.forEach((a, i) => S.map((b, j) => [Math.hypot(a.x - b.x, (a.y - b.y) * .65), j]).filter(x => x[1] !== i).sort((x, y) => x[0] - y[0]).slice(0, 3).forEach(([, j]) => P.add(Math.min(i, j) * 11 + Math.max(i, j)))); return [...P].map(v => [Math.floor(v / 11), v % 11]); })());
function kimya(L, ilk, diz) { const t = Array(11).fill(0), n = Array(11).fill(0), B = []; for (const [a, b] of komsu(diz)) { const v = bag(L[ilk[a]], L[ilk[b]]); B.push([a, b, v]); t[a] += v; t[b] += v; n[a]++; n[b]++; }
  /* Eski takım arkadaşları yan yana olmasa da birbirini bilir: bağları, yükseltiyorsa hesaba girer */
  if (ESKI) for (let a = 0; a < 11; a++) for (let b = a + 1; b < 11; b++) { const p = L[ilk[a]], q = L[ilk[b]]; if (!p || !q || p.yl && q.yl || B.some(x => x[0] === a && x[1] === b)) continue; const v = eskiBag(p, q); if (!v) continue; B.push([a, b, v]); for (const i of [a, b]) if (v > t[i] / n[i]) { t[i] += v; n[i]++; } }
  const k = t.map((v, i) => Math.round(v / n[i] * 100)); return { k, B, ort: Math.round(k.reduce((a, v) => a + v, 0) / 11) }; }
/* Gol dağılımı: arkadan koşu yapan mevkiler, son bölgede santrfora giden pasın payı, ortada kime oynanır */
const KOSU = { KNT: .75, OOS: .18, OS: .42, DOS: .14, BEK: .36 }, SF_PAY = .4, /* ortada kim ceza sahasında: akan oyunda stoper geride kalır, duran topta öne çıkar, bek geride bekler */ ORTA = { SF: 9, KNT: 8, OOS: 6, OS: 5, DOS: -4, STP: -14, BEK: -2 }, ORTAD = { SF: 9, KNT: 3, OOS: 3, OS: 4, DOS: 2, STP: 1, BEK: -9 }, MARKAJ = 1.05;   // şut çektikçe daha sıkı tutulur
/* Kanat oyuncusu olmayan dizilişte öne bekler ve orta sahalar koşar, ikili forvet topu daha çok alır. sf: santrfora giden pasın payı */
const KOSD = { '4-3-3': { KNT: .55, OS: .3, sf: .3 }, '3-4-3': { KNT: .4, OS: .28, BEK: .25, sf: .28 }, '4-2-3-1': { KNT: .92, OOS: .6, OS: .5, BEK: .45, sf: .72 }, '3-5-2': { BEK: .72, OS: .72, sf: .74 }, '5-3-2': { BEK: .9, OS: .85, sf: 1 }, '4-4-2': { KNT: .95, OS: .7, BEK: .6, sf: .7 }, '4-1-2-1-2': { OS: .68, OOS: .42, sf: .62 }, '4-5-1': { KNT: .88, OS: .55, sf: .52 } },
  /* Savunurken top kendi yarı alanına girdikçe [ne kadar geri iner, ne kadar içeri kapanır]. Orta sahanın kenarları geri koşar, 4-4-2'de dörtlü hat ortaya daralır. Hücum hattının kanatları önde bekler; 3-4-3'te iki orta saha kenarlara da yardım ettiği için savunmanın önünü geç kapatır */
  INIS = { '4-4-2': { KNT: [.4, .25] }, '4-2-3-1': { KNT: [.25, 0] }, '4-5-1': { KNT: [.25, 0] }, '3-4-3': { OS: [-.2, 0] } }, kosu = (d, m) => (KOSD[d] || KOSU)[m] ?? KOSU[m] ?? 0;
/* Oyun anlayışının getirisi ve bedeli. f: o anlayışı seçen takımın güç üstünlüğü. Üstün takımın hücumu ucuzdur, karşısındaki zaten kapanır; zayıfın hücumu arkasını açar.
   Kapanmak zayıf takımı ayakta tutar, üstün takıma ise az şey katar. az: hücumcunun kendi kazancı, bz: rakibine verdiği, sz: savunmacının rakipten aldığı, kz: kendi kaybı */
const ANL = { az: .17, bz: .2, bf: .02, sz: .41, sf: .028, kz: .13, kf: .012 };
/* Çok hücumda savunmanın arkası iki kat açılmaz: geride kalanlar yerini korur. y: son çeyrekte yenik takım bütün hatlarıyla yüklenir, arkası sonuna kadar açılır */
const acA = (a, y) => a > 1 ? y ? 1.7 : 1.1 : a;
const anlA = (a, f) => a > 0 ? (a > 1 ? 1.9 : a) * ANL.az : a * (ANL.kz + kis(f, 0, 10) * ANL.kf), anlD = (a, f, y) => a > 0 ? (a > 1 ? y ? 1.9 : 1.1 : a) * (ANL.bz - kis(f, -10, 8) * ANL.bf) : a * (ANL.sz - kis(f, 0, 10) * ANL.sf);
/* Değişikliklerin ortalama dakikaları, hak sayısına göre. sap: maçtan maça oynama, geri: geride olanın acelesi, sakla: önde olanın son hakkı bekletmesi, ara: devre arasında değişiklik payı (geride, değilse) */
const DEGK = { 1: [74], 2: [66, 80], 3: [60, 74, 83], 4: [62, 75, 84], 5: [65, 77, 85] }, DEG = { sap: 5.5, geri: -4, sakla: 3, ara: [.14, .05] };
/* Ev sahibi üstünlüğü yıllar içinde eridi, seyircisiz 2020-21'de en aza indi. [bu yıldan başlayarak, EV'in katı]: beş büyük ligde ev galibiyeti eksi deplasman galibiyeti 1993-2002'de 24 puan, 2021'den sonra 12 */
const EVYIL = [[0, 1.33], [2003, 1.12], [2008, 1.08], [2013, .92], [2018, .78], [2020, .29], [2021, .68]], evKat = y => EVYIL.reduce((a, [b, v]) => y >= b ? v : a, 1);
/* Kart: yorgunluk (es: ortalama yorgunluk, k: kırmızıya, s: sarıya etkisi) ve skor */
const KRT = { es: 26, k: .034, s: .012, geri: 1.12, on: .95, dog: .003, cek: { az: .62, sr: .3, sari: .32, yor: .004, gec: .2 } };
/* Sarı kartlı oyuncu müdahalede çekingendir: takımın sertlik ayarı ona daha az işler, daha az girer (az), karşılığında daha kolay geçilir (gec) */
const girer = (d, k) => d && d.sari ? (1 + (k - 1) * KRT.cek.sr) * KRT.cek.az : k;
/* İkinci forvet için göze alınan en çok güç kaybı (takım gücü puanı) */
const IKF = 1.5;
/* Topla oynama. w: pas gücünde mevkilerin ağırlığı, fark: sabrı 1 yapan pas gücü farkı, geri: geriye ve yana pasın payı, ileri: ileri pas isteğinin azalması, tut: kendi sahasında ve ortada pasın tutma payı */
const TOPP = { w: { STP: .6, BEK: .8, DOS: 1.2, OS: 1.4, OOS: 1, KNT: .7 }, fark: 9, kisa: .2, pres: .12, geri: .21, ileri: .004, tut: .034 };
const DUVAR = { es: 3, yok: -.2, yan: -.24, ac: .05 };
const SECIM = { es: 9, k: .09, en: .8, x: .055, o: .22 }, TAC = .7, KIMYA = .001, SAV = { pas: 1.12, ist: .006, on: .34, cs: .43, cal: .046, xg: .762, kt: .23, dr: .019, ara: .43 }, SUT = { yakin: .8, ceza: .4, yay: .68, uzak: .7, azal: .105 }, EV = { sut: .08, pas: .025 }, FARK = { guc: .055, doy: 20, zay: .028, yer: .035, hat: .3, tek: .3, skor: .09 }, YORPRES = .0015, SUTROL = { SF: .93, OOS: .86, KNT: 1.22, OS: .95, DOS: .85, BEK: 1, STP: .8 }; /* uyum 100 iken bütün özelliklere +%10 */
/* Gerçek maçlarda uzaklığa (m) göre gol oranı: StatsBomb açık verisi, 2015/16 beş büyük lig, 1.823 maç. Karşı karşıya kalınan pozisyonlar burada değil, ayrıca hesaplanır. 10 m içi, savunmacı ve açı çarpanlarından sonra gerçek orana (5,5 m içi %36, 11 m içi %18) gelecek kadar yüksek yazılıdır */
const ORAN = { ayak: [[2, .75], [4, .61], [7, .26], [9.6, .152], [12.8, .079], [16.5, .057], [20.5, .045], [25, .038], [30, .027], [36, .0145], [60, .0128]], kafa: [[3, .52], [5.5, .285], [8, .157], [11, .081], [14, .044], [20, .018]] };
const oran = (L, u) => { for (let i = 1; i < L.length; i++) if (u < L[i][0]) { const [a, p] = L[i - 1], [b, q] = L[i], w = Math.max(0, (u - a) / (b - a)); return Math.exp(Math.log(p) * (1 - w) + Math.log(q) * w); } return L[L.length - 1][1]; };
/* Maç başına görülme sıklıkları aynı veriden. blk: kapanan şut payı [ceza içi, dışı, kafa, baraj]; kose: uzaklaştırılan topun kornere gitme payı; iki: uzaklaştırılan topun hücuma dönmesi; rov: röveşataya uygun topta deneme; os: orta sahadan deneme; oli: kornerden doğrudan; kk: kendi kalesine (duran topta, ortada, dışarı giden şutta, kaleciden dönen ve direkten dönen topta; bir: maçta bir kez olmuşsa çarpanı) */
const DURAN = { santra: 1, kale: 1, tac: 1, serbest: 1 };
/* ortaP: çizgiye yakın ortalama payı, ortaE ve ortaY: ceza sahasının gerisinden erken orta, ortaK: önüne çıkan bekten kornere giden pay */
const OLAY = { utac: .24, dt: .5, kisa: .15, blk: [.29, .37, .12, .32], kose: .13, iki: .2, ortaP: .9, ortaE: .5, ortaY: 25, ortaK: [.36, .08], faul: .0197, kan: 1.95, pen: 3.9, frk: [.62, .034], son: .54, rov: .072, uzk: [.14, .5], os: .0002, oli: .0006, kk: { dt: .0018, orta: .0026, sut: .0014, sek: .0115, direk: .0115, bir: .2 }, yor: [20, .034], dok: [.38, .06, .2, .03], bac: .036 };

/* Verilen oyuncuları dizilişe yerleştirir: takım gücü en yüksek olan dağılım, kaç kişinin yer değiştirmesi gerekirse gereksin bulunur (Macar yöntemi). Oyuncu 11'den azsa artan yer -1 kalır. Eşitlikte verilen sıra korunur */
function yerlestir(L, idx, diz) {
  const S = DIZ[diz], P = idx.filter(i => i >= 0), m = Math.max(P.length, 11), C = [], u = Array(12).fill(0), v = Array(m + 1).fill(0), al = Array(m + 1).fill(0), yol = Array(m + 1).fill(0), r = Array(11).fill(-1);
  S.forEach((s, k) => { const e = S.findIndex((q, j) => j < k && q.m === s.m && (!TERS[s.m] || q.y < 50 === s.y < 50)); C.push(e < 0 ? P.map(i => -L[i].ov * yerUy(s, L[i])) : C[e]); });
  for (let i = 1; i < 12; i++) { const en = Array(m + 1).fill(Infinity), gec = Array(m + 1).fill(false); let j = 0; al[0] = i; do { gec[j] = true; const a = al[j], c = C[a - 1]; let d = Infinity, z = 0; for (let q = 1; q <= m; q++) if (!gec[q]) { const f = (q > P.length ? 0 : c[q - 1]) - u[a] - v[q]; if (f < en[q]) { en[q] = f; yol[q] = j; } if (en[q] < d) { d = en[q]; z = q; } } for (let q = 0; q <= m; q++) if (gec[q]) { u[al[q]] += d; v[q] -= d; } else en[q] -= d; j = z; } while (al[j]); while (j) { al[j] = al[yol[j]]; j = yol[j]; } }
  const n = Array(11).fill(-1); for (let q = 1; q <= P.length; q++) if (al[q]) n[al[q] - 1] = q - 1;
  for (let a = 0; a < 11; a++) for (let b = a + 1; b < 11; b++) if (n[a] >= 0 && n[b] >= 0 && n[a] > n[b] && Math.abs(C[a][n[a]] + C[b][n[b]] - C[a][n[b]] - C[b][n[a]]) < 1e-9) [n[a], n[b]] = [n[b], n[a]];
  n.forEach((q, k) => { if (q >= 0) r[k] = P[q]; }); return r;
}
const guc = (L, ilk, diz) => { let t = 0; ilk.forEach((i, k) => { if (i >= 0) t += L[i].ov * yerUy(DIZ[diz][k], L[i]); }); return t / 11; };
/* Dönemin dizilişleri: her on yılın sevdiği oyun küçük bir öncelik alır (takım gücü cinsinden, bir gücü geçmez), yıllar arası doğrusal gider. Kadroya daha iyi uyan diziliş yine öne çıkar.
   Sayılar altı büyük ligin gerçek kadrolarıyla bulundu: her dönemde dizilişlerin payı o yılların futboluna benzer (araclar/dizilis_dene.js donem) */
const YIL_N = [1978, 1983, 1989, 1996, 2002, 2007, 2017, 2024], DIZ_YIL = {
  '4-4-2': [.1, .27, .29, .29, .18, .12, .02, -.1], '4-3-3': [.32, .36, .13, .16, .1, .31, .31, .24], '4-2-3-1': [.03, .08, -.11, -.02, -.01, .21, .21, .11], '4-1-2-1-2': [-.32, -.36, -.29, -.29, -.13, -.75, -.6, -.6],
  '3-5-2': [-.22, -.08, .23, .13, -.13, -.45, -.12, -.12], '3-4-3': [-.16, -.01, .03, .08, -.11, -.2, .17, .28], '4-5-1': [.1, .1, 0, 0, 0, .1, .1, .1], '5-3-2': [-.3, -.2, .1, 0, -.2, -.6, -.3, -.3] };
const yilPay = (d, y) => { let i = 1; while (i < YIL_N.length - 1 && y > YIL_N[i]) i++; const w = kis((y - YIL_N[i - 1]) / (YIL_N[i] - YIL_N[i - 1]), 0, 1); return DIZ_YIL[d][i - 1] * (1 - w) + DIZ_YIL[d][i] * w; };
/* yil: takımın yılı, isteğe bağlı. Yoksa yalnızca dörtlü savunmaya küçük bir öncelik verilir */
function otoDiz(L, yil) { let e = null; const h = L.map((_, i) => i), y = parseInt(yil) || 0; for (const d in DIZ) { const r = yerlestir(L, h, d), v = guc(L, r, d) + (y ? yilPay(d, y) : d === '4-4-2' ? .25 : d[0] === '4' ? .15 : 0); if (!e || v > e.v) e = { diz: d, ilk: r, v }; } return e; }
/* Sahada yazılan ad: soyadı, "van", "de" gibi eklerle birlikte */
/* Türkiye'de ilk adıyla ya da lakabıyla bilinenler */
const TANIN = new Map(('Deivid de Souza;Nihat Kahveci;Emre Belözoğlu;Tugay Kerimoğlu;Okan Buruk;Rüştü Reçber;Rıdvan Dilmen;Oğuz Çetin;Sergen Yalçın;Tanju Çolak;Arda Turan;Arda Güler;Bülent Korkmaz;Alpay Özalan;Fatih Akyel;Ergün Penbe;Abdullah Ercan;Tayfur Havutçu;Arif Erdem;Suat Kaya;Volkan Demirel;Selçuk İnan;Burak Yılmaz;Semih Şentürk;Tuncay Şanlı;Servet Çetin;Gökhan Gönül;Gökhan Zan;Caner Erkin;Sabri Sarıoğlu;Hamit Altıntop;Halil Altıntop;Umut Bulut;Olcay Şahan;Uğurcan Çakır;Cengiz Ünder;Orkun Kökçü;Feyyaz Uçar;Metin Tekin;Ali Gültiken;Rıza Çalımbay;Hami Mandıralı;Ogün Temizkanoğlu;Ünal Karaman;Orhan Çıkırıkçı;Aykut Kocaman;Ertuğrul Sağlam;Selçuk Yula;Cüneyt Tanman;Erdal Keser;Engin Verel;Cemil Turan;Fatih Terim;Raşit Çetiner;Şenol Güneş;Turgay Semercioğlu;Kerem Aktürkoğlu;Yunus Akgün;Abdülkerim Bardakçı;Ferdi Kadıoğlu;Ozan Tufan;Cenk Tosun;Salih Uçan;Semih Kılıçsoy;Oğuzhan Özyakup;Ümit Karan;Necati Ateş;Ayhan Akman;Gökdeniz Karadeniz;Tümer Metin;Uğur Boral;İlhan Mansız;Yıldıray Baştürk'.split(';').map(a => [a, a.split(' ')[0]])).concat([['Barış Alper Yılmaz', 'Barış Alper'], ['İrfan Kahveci', 'İrfan Can'], ['İrfan Can Kahveci', 'İrfan Can'], ['Alexsandro de Souza', 'Alex'], ['Hakan Şükür', 'Hakan Şükür'], ['Hasan Şaş', 'Hasan Şaş'], ['Roberto Carlos', 'Roberto Carlos'], ['Gilberto Silva', 'Gilberto Silva'], ['Bebeto', 'Bebeto'], ['Fábio Tavares', 'Fabinho'], ['Fernando Luiz Roza', 'Fernandinho'], ['Gabriel Fernández Arenas', 'Gabi'], ['Juan Francisco Torres', 'Juanfran'], ['Tiago Mendes', 'Tiago'], ['Isco Suarez', 'Isco'], ['Sávio Bortolini Pimentel', 'Sávio'], ['Carlos Alberto de Oliveira Capone', 'Capone']]).concat([
  ["Raúl González Blanco", "Raúl"], ["Baltazar Maria de Morais Júnior", "Baltazar"], ["Leovegildo Lins da Gama Júnior", "Júnior"], ["Marcos Aoás Corrêa", "Marquinhos"], ["Thiago Emiliano da Silva", "Thiago Silva"], ["Jorge de Amorim Oliveira Campos", "Jorginho"], ["Júlio César Soares Espíndola", "Júlio César"], ["Manuel Sanchís Hontiyuelo", "Sanchís"], ["Aílton Gonçalves da Silva", "Aílton"], ["Andoni Goikoetxea Olaskoaga", "Goikoetxea"], ["Emerson Ferreira da Rosa", "Emerson"], ["Javier Hernández Balcázar", "Chicharito"], ["Koke Resurrección", "Koke"], ["Roque Santa Cruz", "Santa Cruz"], ["Willian Borges da Silva", "Willian"], ["Abelardo Fernández", "Abelardo"], ["Brahim Abdelkader Díaz", "Brahim Díaz"], ["Danilo Luiz da Silva", "Danilo"], ["Francisco José Carrasco", "Lobo Carrasco"], ["Giovani Lo Celso", "Lo Celso"], ["Jonas Gonçalves Oliveira", "Jonas"], ["Juan Silveira dos Santos", "Juan"], ["Julio Alberto Moreno", "Julio Alberto"], ["Luiz Antônio Correia da Costa", "Müller"], ["Maicon Douglas Sisenando", "Maicon"], ["Miguel Ángel González Suárez", "Miguel Ángel"], ["Pedro Rodríguez Ledesma", "Pedro"], ["Rafael Martín Vázquez", "Martín Vázquez"], ["Raí Souza Vieira de Oliveira", "Raí"], ["Ricardo Mendiguren", "Mendiguren"], ["Edinho Nazareth Filho", "Edinho"], ["Fernando Luiz Roza", "Fernandinho"], ["Milton Queiroz da Paixão", "Tita"], ["Adriano Leite Ribeiro", "Adriano"], ["Chancel Mbemba Mangulu", "Mbemba"], ["Eduardo da Silva", "Eduardo"], ["Filipe Luís Kasmirski", "Filipe Luís"], ["Giovani dos Santos", "Dos Santos"], ["John van 't Schip", "van 't Schip"], ["José Eulogio Gárate Ormaechea", "Gárate"], ["José Oscar Bernardi", "Oscar"], ["Juninho Pernambucano", "Juninho"], ["Marcos Alonso Peña", "Marcos Alonso"], ["Randal Kolo Muani", "Kolo Muani"], ["Wissam Ben Yedder", "Ben Yedder"], ["Cristiano Ronaldo", "Cristiano Ronaldo"], ["Lautaro Martínez", "Lautaro"], ["Emiliano Martínez", "Emi Martínez"], ["Lisandro Martínez", "Lisandro"], ["Paulo César Caju", "Paulo César Caju"], ["Antônio Carlos Zago", "Zago"], ["Thiago Alcántara", "Thiago"], ["Philippe Coutinho", "Coutinho"], ["Rafael Alcântara", "Rafinha"], ["Carlos Alberto de Oliveira Capone", "Capone"], ["Élber Giovane", "Élber"], ["Sylvio Mendes Campos Júnior", "Silvinho"], ["Roberto Dinamite", "Roberto Dinamite"], ["Juan Pablo Sorín", "Sorín"], ["Txiki Beguiristain", "Txiki"], ["Ole Gunnar Solskjær", "Solskjær"], ["Paulo Roberto Falcão", "Falcão"]
]));
/* Korelilerde soyadı başta gelir: Son Heung-min, Park Ji-sung kısaltılmaz */
const soy = ad => TANIN.get(ad) || (/^\p{Lu}\p{Ll}{1,5} \p{Lu}\p{Ll}{1,6}-\p{Ll}{1,6}$/u.test(ad) ? ad : soyad(ad)), soyad = ad => { const w = ad.split(' '); let n = w.length - 1; if (n > 0 && /^(jr\.?|junior|júnior|ii|iii)$/i.test(w[n])) n--; while (n > 1 && /^(van|der|den|de|da|do|dos|di|del|della|el|al|von|le|la|ter|ten|mac|bin|ben|lo|santa|'t)$/i.test(w[n - 1])) n--; return n > 0 ? w.slice(n).join(' ') : ad; };
/* Ustalıklar. Beş ayrı beceri altı özellikten çıkar: c çalım, f frikik, k kafa, u uzaktan şut, g oyun görüşü. Kişiye göre küçük, hep aynı kalan bir sapma eklenir.
   Dünyaca bilinen ustaların derecesi (1-3) ayrıca yazılıdır; veri bunu tek başına gösteremez. */
const USTA = {
  c: { 3: 'Ronaldinho;Diego Maradona;Lionel Messi;Neymar;Jay-Jay Okocha;Garrincha;Ronaldo;Eden Hazard;Zinedine Zidane;Denílson;Rıdvan Dilmen', 2: 'Cristiano Ronaldo;Luís Figo;Rivaldo;Romário;Franck Ribéry;Arjen Robben;Riyad Mahrez;Kylian Mbappé;Vinícius Júnior;Jérémy Doku;Khvicha Kvaratskhelia;Lamine Yamal;Kaká;Robinho;Andrés Iniesta;Ricardo Quaresma;Ryan Giggs;Dragan Stojković;Dejan Savićević;Michael Laudrup;Brian Laudrup;Chris Waddle;Robert Prosinečki;Allan Saint-Maximin;Adama Traoré;Ariel Ortega;Pablo Aimar;Juan Román Riquelme;Johan Cruyff;George Best;Enzo Francescoli;Gheorghe Hagi;Sergen Yalçın;Arda Turan;Roberto Baggio;Zico;Ousmane Dembélé', 1: 'Thierry Henry;Marc Overmars;John Barnes;Ángel Di María;Luis Suárez;Hristo Stoichkov;Alessandro Del Piero;Gianfranco Zola;Enzo Scifo;Yıldıray Baştürk;Emre Belözoğlu;Kenan Yıldız;Arda Güler;Gökhan Töre;Marcelo;Dani Alves;Gareth Bale;Álvaro Recoba;Dimitri Payet;Memphis Depay;Michel Platini;Alex' },
  f: { 3: 'Juninho Pernambucano;Zico;Michel Platini;Siniša Mihajlović;David Beckham;Marcelinho Carioca;Pierre van Hooijdonk;Shunsuke Nakamura;Andrea Pirlo;James Ward-Prowse;Rogério Ceni;Hami Mandıralı', 2: 'Diego Maradona;Lionel Messi;Ronald Koeman;Roberto Carlos;Gianfranco Zola;Alessandro Del Piero;Roberto Baggio;Gheorghe Hagi;Hakan Çalhanoğlu;Marcos Assunção;Ronaldinho;Álvaro Recoba;Dejan Petković;José Luis Chilavert;Dimitri Payet;Miralem Pjanić;Alex;Sergen Yalçın;Nelinho;Branco;Éder;Juan Román Riquelme;Wesley Sneijder;Trent Alexander-Arnold', 1: 'Cristiano Ronaldo;Hristo Stoichkov;Christian Eriksen;Aleksandar Kolarov;Gareth Bale;Memphis Depay;Dominik Szoboszlai;Rivaldo;Zinedine Zidane;Thierry Henry;Steven Gerrard;Frank Lampard;Andreas Möller;Lothar Matthäus;Fernando Hierro;Tugay Kerimoğlu;Oğuz Çetin;Mehmet Özdilek;Kevin De Bruyne;Neymar;Dragan Stojković;Luís Figo;Dani Alves;Gabriel Batistuta;Arda Güler' },
  k: { 3: 'Oliver Bierhoff;Jan Koller;Miroslav Klose;Hakan Şükür;Mário Jardel;Mario Jardel;Horst Hrubesch;Iván Zamorano;Cristiano Ronaldo;Santillana;Tim Cahill;Peter Crouch;Jared Borgetti', 2: 'Didier Drogba;Fernando Llorente;Olivier Giroud;Karl-Heinz Riedle;Sergio Ramos;John Terry;Edin Džeko;Robert Lewandowski;Marouane Fellaini;Andy Carroll;Duncan Ferguson;Alan Shearer;Luca Toni;Mario Mandžukić;Aritz Aduriz;Radamel Falcao;Christian Vieri;Mario Gómez;Bafétimbi Gomis;Niall Quinn;Les Ferdinand;Dion Dublin;Kennet Andersson;Tore André Flo;John Carew;Nikola Žigić;Fernando Hierro;Christian Benteke;Wout Weghorst;Luuk de Jong;Youssef En-Nesyri;Virgil van Dijk;Diego Godín;Carsten Jancker;Semih Şentürk;Hugo Sánchez', 1: 'Romelu Lukaku;Burak Yılmaz;Vincent Aboubakar;Erling Haaland;Carles Puyol;Sol Campbell;Gerard Piqué;Raphaël Varane;Mats Hummels;Jürgen Klinsmann;Rudi Völler;Marco van Basten;Ruud Gullit;Patrick Kluivert;Ruud van Nistelrooy;Emile Heskey;Marko Pantelić;Vedad Ibišević;Stefan Kießling;Claudio Pizarro;Ivan Klasnić;Papiss Cissé;Demba Ba;Emmanuel Adebayor;Cenk Tosun;Ümit Karan;Gabriel Batistuta;Paulo Wanchope' },
  r: { 3: 'Hugo Sánchez;Zlatan Ibrahimović;Klaus Fischer;Jean-Pierre Papin', 2: 'Marco van Basten;Rivaldo;Cristiano Ronaldo;Wayne Rooney;Moussa Sow;Jürgen Klinsmann;Trevor Sinclair', 1: 'Gareth Bale;Ronaldinho;Peter Crouch;Luis Suárez;Mario Mandžukić;Cenk Tosun;Dimitar Berbatov;Thierry Henry;Romário;Eric Cantona' },
  h: { 2: 'Sergio Ramos;Pepe;Felipe Melo;Roy Keane;Gennaro Gattuso;Mario Balotelli;Paolo Montero;Emre Belözoğlu;Diego Costa;Vinnie Jones', 1: 'Eric Cantona;Luis Suárez;Zlatan Ibrahimović;Patrick Vieira;Volkan Demirel;Hristo Stoichkov;Wayne Rooney;Cristiano Ronaldo;Neymar;Vinícius Júnior;Arda Turan;Duncan Ferguson' } };
const UD = {}; for (const k in USTA) { UD[k] = new Map(); for (const n in USTA[k]) for (const a of USTA[k][n].split(';')) UD[k].set(a, +n); }
const EK = { c: [0, 4, 8, 12], f: [0, 10, 16, 22], k: [0, 4, 8, 12], r: [0, 6, 10, 15] }, KROL = { KL: -20, STP: 2, BEK: -7, DOS: -2, OS: -5, OOS: -8, KNT: -9, SF: 3 };
function ustalik(a) {
  const [h, s, p, t, d, f] = a[5], ad = a[0]; let q = 7; for (let i = 0; i < ad.length; i++) q = q * 31 + ad.charCodeAt(i) | 0; const r = n => ((q >>> n * 5 & 31) / 31 - .5) * 2, us = k => EK[k][UD[k].get(ad) || 0] * (a[4] < 60 ? .3 : a[4] < 75 ? .7 : 1);
  return { c: t * .72 + h * .28 + r(0) * 3 + us('c'), f: p * .45 + t * .25 + s * .3 - 6 + r(1) * 7 + us('f') + Math.min(8, a[5][6] || 0), k: f * .62 + Math.max(s, d) * .3 + (KROL[a[2][0]] || 0) + r(2) * 5 + us('k'), u: s * .7 + p * .3 + r(3) * 5 + us('f') * .25, g: p * .65 + t * .35, r: t * .4 + h * .2 + s * .4 + r(4) * 6 + us('r'), rd: [.05, .05, .6, 1, 1, 1.3, 2.2][(q >>> 4 & 1023) % 7] + (UD.r.get(ad) || 0), hd: [.3, .5, .75, 1, 1.15, 1.4, 2.1][(q >>> 14 & 1023) % 7] + (UD.h.get(ad) || 0) * .7 };
}
/* Her mevkide gücün altı özelliğe dağılımı (veriyi üreten araclar/hesapla.py ile aynı). Gücü özelliklerinin üstünde yazılı oyuncunun (99'da duran ya da elle yükseltilen yıldız) farkı maçta kaybolmaz: özellikleri o oranda güçlü sayılır. Ötekilerde oran 1'dir */
const AGR = { KL: [.22, .18, .05, .25, .1, .2], STP: [.1, 0, .08, .04, .53, .25], BEK: [.23, .02, .17, .14, .32, .12], DOS: [.06, .05, .25, .12, .32, .2], OS: [.1, .12, .35, .23, .1, .1], OOS: [.13, .22, .27, .32, 0, .06], KNT: [.25, .2, .16, .34, 0, .05], SF: [.18, .44, .08, .18, 0, .12] };
const katsay = (g, z, m) => z && AGR[m] ? kis(g / (AGR[m].reduce((a, w, k) => a + w * z[k], 0) || g), .97, 1.14) : 1;
/* Sahada ve kartlarda yazan kısa ad */
const kisaAd = ad => ad.length <= 15 ? ad : soy(ad);
function oyuncu(a) { return { kat: katsay(a[4], a[5], a[2][0]), ad: a[0], kisa: kisaAd(a[0]), no: a[1], mv: a[2], yas: a[3], ov: a[4], oz: a[5], klp: a[6], tahmin: !!a[7], kim: a[10] || 0, yl: a[9], gy: a[5] ? lojis((egil(a[5]) - KURF.sf[0]) / KURF.sf[1]) : 0, go: a[5] ? lojis((egil(a[5]) - KURF.oos[0]) / KURF.oos[1]) : .5, trf: typeof taraf === 'undefined' ? '' : taraf(a[10]) /* bek ve kanadın tarafı: L, R, B (iki taraf) ya da boş */, yt: a[5] ? ustalik(a) : null }; }

/* Türkçe ekler: ek('Hagi','de') -> Hagi'de */
/* Yazıldığı gibi okunmayan adlar: ek okunuşa göre gelir (Keane'in, Cole'un, Henry'nin) */
const OKU = { keane: 'kin', cole: 'kol', bale: 'beyl', george: 'corc', james: 'ceyms', shaw: 'şo', moore: 'mur', petit: 'pöti', deschamps: 'deşan', giroud: 'jiru', shearer: 'şirır', zidane: 'zidan', griezmann: 'grizman', rice: 'rays', white: 'vayt', stones: 'stons', price: 'prays', hoddle: 'hodıl', defoe: 'difo' };
/* Tek maçta değişiklik hakkı o yılın kuralıdır */
const hakYil = y => !y ? 5 : y < 1995 ? 2 : y < 2020 ? 3 : 5;
/* Sayının okunuşundaki son sözcük: 2002 "iki", 1990 "doksan", 2000 "bin", 100 "yüz" */
const sayiOku = z => { const n = z.replace(/^0+(?=\d)/, ''), k = n.length, b = +n[k - 1], o = +(n[k - 2] || 0); return b ? ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'][b] : o ? ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'][o] : k < 2 ? 'sıfır' : +(n[k - 3] || 0) ? 'yüz' : +n.slice(-6) ? 'bin' : +n.slice(-9) ? 'milyon' : 'milyar'; };
function ek(ad, t) {
  ad = String(ad); const sy = ad.match(/(?:\d{1,3}(?:\.\d{3})+|\d+)$/); if (sy) return ad + ek(sayiOku(sy[0].replace(/\./g, '')), t).replace(/^[^']*/, '');
  const h = (OKU[ad.toLowerCase().split(' ').pop()] || ad.toLowerCase().replace(/ey$/, 'i').replace(/([^aeıioöuü\s])y$/, '$1i')).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300\u0301\u0302\u0303\u030c\u0327\u0328]/g, '').normalize('NFC');
  const u = (h.match(/[aeıioöuüyø]/g) || ['e']).filter((c, i, a) => c !== 'y' || a.length === 1).pop() || 'e', son = h[h.length - 1];
  const kalin = 'aıou'.includes(u), unlu = 'aeıioöuüø'.includes(son), sert = 'fstkhpxq'.includes(son) || /[çş]$/i.test(ad.normalize('NFC')) /* Çatkıç'ta */, A = kalin ? 'a' : 'e';
  const I = 'aı'.includes(u) ? 'ı' : 'ou'.includes(u) ? 'u' : 'öüø'.includes(u) ? 'ü' : 'i';
  return ad + "'" + ({ e: (unlu ? 'y' : '') + A, i: (unlu ? 'y' : '') + I, in: (unlu ? 'n' : '') + I + 'n', de: (sert ? 't' : 'd') + A, den: (sert ? 't' : 'd') + A + 'n' })[t];
}

/* Satır bu oyuncunun adıyla mı başlıyor: başlıyorsa o ad, değilse boş */
const harfYok = (z, n) => !/\p{L}/u.test(z[n] || ' '), basAd = (z, q) => z.startsWith(q.ad) && harfYok(z, q.ad.length) ? q.ad : z.startsWith(q.kisa) && harfYok(z, q.kisa.length) ? q.kisa : '';
/* Kart, gol, iptal, kavga ve duran top satırları adı her zaman yazar */
const ADLI = new Set(['kart', 'gol', 'iptal', 'kavga', 'var', 'penalti', 'korner', 'serbest']);
/* Hücum yönü: -1 sol, 1 sağ, 2 merkez, 0 serbest. Topun gideceği yeri kaydırır; hep aynı yerden gelen takımı savunmak biraz kolaylaşır */
const yonC = (A, x, y) => !A.yon || x < 42 ? 1 : A.yon === 2 ? Math.exp(-(((y - 50) / 21) ** 2)) * 1.15 + .14 : Math.exp(-(((y - 50 - 30 * A.yon) / 42) ** 2)) + .25;
/* Hep aynı taraftan gelen takımın karşısında savunma o tarafa kayar: orası kalabalıklaşır, öbür kanat ile orta boşalır. sig: son atakların payı ne hızla değişir, ol: olağan paylar, w: oraya oynama isteği, p: pasın tutması */
const YIG = { sig: .1, ol: [.36, .28, .36], w: 2.2, p: .12 }, yer3 = y => y < 34 ? 0 : y > 66 ? 2 : 1, yig = (A, y) => (A.yg ? A.yg[yer3(y)] - YIG.ol[yer3(y)] : 0);
/* Taktiğin imzası. Rakipler üst üste oynanan aynı oyunu beşinci maçtan sonra ezberler; dengeli oyunun ezberlenecek yanı yoktur. Hücum yönü sayılmaz: yalnız yönü değiştirmek ezberi bozmaz */
const imza = T => { const s = [T.anlayis ?? 0, T.pas ?? 1, T.pres ?? 1, T.terc ?? 0].join(); return s === '0,1,1,0' ? '' : s; };
/* Kadro oynanan plana ne kadar uygunsa ezber o kadar az işler: hücuma güçlü hücum hattı, geri oyuna güçlü savunma, kısa pasa pas ve teknik, uzun topa güçlü forvet, prese fizik. Ortalama ve yayılım sayıları gerçek kadrolardan ölçüldü. EZB: bir adımın payı, uygunluğun payı, en az, en çok */
const EZB = { ad: .1, uy: .35, az: .4, cok: 1.5 }, planUy = T => {
  const S = T.ilk.map((i, n) => i >= 0 ? [T.L[i], DIZ[T.diz][n].m] : null).filter(x => x && x[1] !== 'KL'), fz = L => L.reduce((a, x) => a + x[0].oz[5], 0) / L.length - T.guc, F = S.filter(x => x[1] === 'SF'), Z = [];
  if (T.anlayis > 0) Z.push((T.huc - T.guc - 1.2) / 1.5); if (T.anlayis < 0) Z.push((T.sav - T.guc + .6) / 1.6); if (T.pas === 0) Z.push((T.pg - T.guc + 2.9) / 1.6); if (T.pas === 2 && F.length) Z.push((fz(F) - 4.3) / 6.6); if (T.pres > 1 && S.length) Z.push((fz(S) + 2.5) / 2.4);
  return Z.length ? kis(1 - EZB.uy * Z.reduce((a, b) => a + b, 0) / Z.length, EZB.az, EZB.cok) : 1; };
/* Devre arası: odanın havasına göre her sözün karşılığı. -1 ters teper, 1 tam yerinde. İkinci yarının gol şansına işler */
/* Mevkilerin özelliklere bağlandığı yer. Sayılar 76'lık sıradan bir birinci lig oyuncusuna göredir: üstü artırır, altı azaltır, hiçbir yerde sert eşik yoktur.
   bit: karşı karşıyada bitiricilik, isb: çerçeveyi bulma, kad: çalımdan sonra kademe, arka: savunmanın arkasını kapatma, blk: şutu zorlaştırma, kur: oyun kurucuya verme, kil: kilit pas, kos: kanatta hızla kaçma */
const ROL = { bit: [.355, .009], tek: [.0028, .0024], isb: .011, kad: [.17, .013], arka: .014, blk: .011, kur: .024, kil: .03, kos: [.026, .0028], adam: { KNT: .52, OOS: .44, OS: .23, DOS: .32, BEK: .75, STP: .8, SF: .9 }, sfc: [.21, .013], su: .012, kl: [.014, .0065], cik: 1, orb: [.15, .007], bire: .68, uzun: [.004, .014, .12], uz: { sure: 1500, oku: .16, iki: .7, tek: .2, yor: .5, arka: .05, tut: .47, don: .5, kon: .22 },
  duv: [.58, .008, 3, 13, .35], ind: .2, gel: { KNT: 13, OOS: 9, OS: 9, SF: 7, BEK: -4, DOS: -8 }, arkd: 12, ark: [1.45, .75], kosk: 2 };
/* Vurmak yerine pas. dis: bu uzaklıktan (m) ötede zeki oyuncu vurmaktan vazgeçip oyunu sürdürür, içerisi gerçek şut yeridir. gor: sürdürürken gördüğü arkadaşını ne kadar çok arar. esik: arkadaşının yerinin kaç kat iyi olması gerektiği, k: üstündeki her katın payı, bit: bitiriciliğin her puanının vurmaktan yana ağırlığı */
const IKRAM = { dis: 21, gor: 4, esik: 1.42, k: 1, bit: .02 };
const HAT = { huc: { SF: 2.6, OOS: 2.3, KNT: 2, OS: 1.5, DOS: .5, BEK: .1 }, sav: { KL: 2.5, STP: 2, BEK: .5, DOS: 1.2, OS: .6 }, ort: { OS: 2.5, DOS: 1.3, OOS: 1.9, KNT: .7, BEK: .15, STP: .3, SF: .3 }, hg: { KL: 1, STP: 1, BEK: .25, DOS: 1, OS: 1, OOS: 1, KNT: 1, SF: 1 } };   /* hg: hatların kıyaslandığı takım ortalaması. Bekin payı küçük: işi zaten şut sayısını değiştirir, dengede bir daha sayılmaz */
const SOZ = {
  gevsek: { ov: -.7, ates: .5, azar: -.3, sakin: 1 }, rahat: { ov: 1, ates: 0, azar: -1, sakin: .5 }, hevesli: { ov: .3, ates: 1, azar: -.8, sakin: -.3 },
  suskun: { ov: .4, ates: .1, azar: -.8, sakin: 1 }, yikik: { ov: .3, ates: -.4, azar: -1, sakin: 1 }, uyusuk: { ov: -1, ates: .3, azar: 1, sakin: -.4 }, kizgin: { ov: -.8, ates: 1, azar: -.2, sakin: .2 },
};
/* Konuşma ters teperse nedeni. Yalnızca sonuçtan sonra yazılır, doğru söz önceden belli olmaz */
const SOZN = {
  gevsek: { ov: 'Zaten rahattılar, övgü iyice gevşetti.', azar: 'Farklı öndeyken azar işitmek ağırlarına gitti.' }, rahat: { azar: 'Öndeyken azar işitmek ağırlarına gitti.' }, hevesli: { azar: 'Zaten istekliydiler, azar heveslerini kırdı.', sakin: 'Bir an önce oynamak istiyorlardı, sakin konuşma hızlarını kesti.' },
  suskun: { azar: 'Zaten suskundular, azar onları iyice içine kapattı.' }, yikik: { ates: 'Moralleri bozuktu, bağırmak onları daha da gerdi.', azar: 'Moralleri bozuktu, azar daha da çökertti.' }, uyusuk: { ov: 'Kötü oynarken övülünce sözünü ciddiye almadılar.', sakin: 'Uyanmaları gerekiyordu, sakin konuşma onları daha da uyuttu.' }, kizgin: { ov: 'Gerideyken övülmek onları daha da kızdırdı.' },
};
/* Konuşma hiçbir şey değiştirmediyse nedeni */
const SOZB = { rahat: { ates: 'Zaten öndeydiler, bağırmak pek bir şey değiştirmedi.' }, suskun: { ates: 'Sessizce dinlediler, bağırmak onları açmadı.' }, kizgin: { azar: 'Zaten kızgınlardı, azar pek bir şey değiştirmedi.', sakin: 'Kızgınlıkları geçmedi, sakin konuşma pek işlemedi.' } };
/* Savunmanın en zayıf yeri, ona karşı oynayanın hücum yönü olarak: -1 sol, 2 orta, 1 sağ */
const zayif = (L, ilk, diz) => { const G = { '-1': [], 2: [], 1: [] }; DIZ[diz].forEach((s, k) => { const o = L[ilk[k]]; if (o && s.m !== 'KL' && s.x < 34) G[s.y > 66 ? -1 : s.y < 34 ? 1 : 2].push(o.ov * yerUy(s, o)); }); return +Object.keys(G).filter(k => G[k].length).map(k => [k, G[k].reduce((a, b) => a + b, 0) / G[k].length]).sort((a, b) => a[1] - b[1]).concat([[2]])[0][0]; };
/* Yorulan savunma son bölgede boşluk bırakır; şut ve gol maçın sonuna doğru azalmaz. es: etkisiz yorgunluk */
/* Oyun kuran forvet: pası ve tekniği fiziğiyle şutunun önünde olan oyuncu topu ceza sahasında beklemez, geri gelip alır. Eğilim yalnızca kendi özelliklerinin birbirine göre durumundan çıkar, güçten değil; eşik yoktur.
   sf, oos: eğilimin yarıya vardığı fark ve genişliği. geri: hücumda ne kadar derinde durur, sav: savunurken, ic: ortaya kayması, oos: on numaranın ileri ya da geri oynaması, kosu: açtığı boşluğa arkadan koşan, takip: stoperin peşinden gitmesi, orta: ceza sahasında bulunmamasının karşılığı, al: orta sahaya göre ne kadar sık top aldığı.
   Hazır bir kazancı yoktur: ceza sahasında bir kişi eksilir, onu izleyen stoper de yerini boşaltır */
const KURF = { sf: [3, 2.8], oos: [12, 3], geri: 15, sav: 7, ic: .35, on: 8, kosu: .15, takip: .5, orta: 15, al: .05 };
const egil = z => z ? z[2] * .55 + z[3] * .45 - z[5] * .6 - z[1] * .4 : -99, lojis = v => 1 / (1 + Math.exp(-v));
/* Topu kazanınca dağınık yakalanan savunmanın arkasına atılan top (kontra) ve kendi kalesinin önünde topu kaptıran savunmacı (hata). p: deneme payı, ok: tutması, son: kaptıran savunmanın toparlanamaması, faul: arkasına kaçılan savunmacının çareyi faulde bulması, goz: çok vuran oyuncunun arkasına daha dikkatli bakılması, perde: savunmanın önündeki orta sahanın, kosan: koşanın, gorus: pasörün payı */
const KONTRA = { p: .0042, ok: .42, son: .035, faul: .022, goz: .32, perde: .015, kosan: .012, gorus: .028 };
/* Kafa golleri: gerçekte gollerin altıda biri kafayla gelir. xg: kafa vuruşu, ayak: ayakla vuruş çarpanı, orta: ortanın adamını bulması, dt: aynısı duran topta, stp: duran topta stoperin payı */
const KAFA = { orta: .32, dt: .33, stp: 0 };
/* Geride beklemek kendinden güçlüye karşı işe yarar (az + 6*k = .13). Denk ya da zayıf rakibe karşı topu ona bırakmak pek bir şey kazandırmaz; kap: kapanmanın o maçlarda kaybettiği pay */
const GERI = { az: -.2, k: .0317, kap: .16 };
const YORS = { es: 22, k: .008 };
/* İkili mücadele: iki oyuncunun fizik farkı. ort: o karşılaşmanın olağan farkı (kanat bekten, forvet stoperden biraz hafiftir), çıkarılınca terimin ortalaması sıfır olur, toplam sayılar değişmez.
   kos: kanatta yan yana koşu, kac: arkaya kaçanı kovalamak, duv: sırtı dönük topu tutmak, cal: topu taşırken ya da çalımda korumak, bas: baskı altında pas. hiz: hız farkı bundan azsa omuz omuza kalınır, yak: bu baskıdan sonra rakip temas edecek kadar yakındır */
const OMUZ = { ort: { kos: -4.2, kac: -4, duv: 6.7, cal: 3.4, bas: 2.3 }, kos: .008, kac: .003, duv: .005, cal: .07, bas: .0012, hiz: 14, yak: [.1, .5] };
/* Maç notu. Herkes 6,4 ile başlar, her mevki kendi işiyle ölçülür. Pas ve top kesme sonuç eksi beklentidir: o pasın o yerde, maçın düzeyindeki sıradan oyuncuyla tutma olasılığına göre.
   Topa çok dokunmak tek başına not yükseltmez, beklenenden iyi oynamak yükseltir. dk: dakika başına mevkinin payı (doksan dakikada görevini yapan herkes 6,7 dolayında bitirir), yen: takımı gol yiyince eksilen, kl: kalecinin çıkardığı ve yediği vuruşun ağırlığı, pas / kes: pasın ve pas kesmenin ağırlığı, ara: tutan ara pası, sut: arkadaşına şut attıran pas, sur: topu sürmek, gec: adam geçmek, kap: topu ayaktan almak */
const NOT = { dk: { KL: .0006, STP: .004, BEK: .005, DOS: .0012, OS: .0006, OOS: .0014, KNT: .0024, SF: .0005 }, yen: { KL: .06, STP: .2, BEK: .17, DOS: .1 }, kl: [.58, .42], pas: .03, kes: .03, ara: .02, sut: .055, gol: 1.2, asist: .8, sur: .003, gec: .035, kap: .04 };
const DERBI = [['Galatasaray', 'Fenerbahçe', 'Beşiktaş'], ['Göztepe', 'Karşıyaka', 'Altay'], ['Real Madrid', 'Barcelona'], ['Real Madrid', 'Atlético Madrid'], ['Barcelona', 'Espanyol'], ['Sevilla', 'Real Betis'], ['Athletic Club', 'Real Sociedad'], ['Manchester United', 'Manchester City'], ['Manchester United', 'Liverpool'], ['Liverpool', 'Everton'], ['Arsenal', 'Tottenham Hotspur'], ['Arsenal', 'Chelsea'], ['Newcastle United', 'Sunderland'], ['Inter', 'Milan'], ['Inter', 'Juventus'], ['Roma', 'Lazio'], ['Sampdoria', 'Genoa CFC'], ['Juventus', 'Torino'], ['Borussia Dortmund', 'Schalke 04'], ['Hamburg', 'Werder Bremen'], ['Lyon', 'Saint-Étienne'], ['Trabzonspor', 'Fenerbahçe'], ['Trabzonspor', 'Galatasaray'], ['Trabzonspor', 'Beşiktaş'], ['Adanaspor', 'Adana Demirspor'], ['Celtic', 'Rangers'], ['Hearts', 'Hibernian'], ['Dundee', 'Dundee United'], ['Ajax', 'Feyenoord'], ['Ajax', 'PSV Eindhoven'], ['Feyenoord', 'PSV Eindhoven'], ['Benfica', 'Sporting Lizbon'], ['Benfica', 'Porto'], ['Porto', 'Sporting Lizbon'], ['Porto', 'Boavista'], ['Olympiakos', 'Panathinaikos'], ['Olympiakos', 'AEK Atina'], ['Panathinaikos', 'AEK Atina'], ['PAOK', 'Aris Thessaloniki'], ['Anderlecht', 'Club Brugge'], ['Anderlecht', 'Standart Liège'], ['Club Brugge', 'KAA Gent'], ['Kızılyıldız', 'Partizan'], ['Dinamo Zagreb', 'Hajduk Split'], ['Rapid Wien', 'Austria Wien'], ['Sturm Graz', 'Grazer AK'], ['Basel', 'Zürich'], ['Grasshoppers', 'Zürich'], ['1. FC Köln', 'Borussia Mönchengladbach'], ['Aston Villa', 'Birmingham City'], ['Real Oviedo', 'Sporting de Gijón'], ['Lens', 'Lille OSC'], ['Roma', 'Napoli'], ['Atalanta BC', 'Brescia'], ['MKE Ankaragücü', 'Gençlerbirliği'], ['Kayserispor', 'Kayseri Erciyesspor'], ['Sheffield United', 'Sheffield Wednesday'], ['Nottingham Forest', 'Notts County'], ['Valencia', 'Levante'], ['Hellas Verona', 'ChievoVerona'], ['Hamburg', 'St. Pauli'], ['Bayern Münih', 'TSV 1860 München'], ['1. FC Köln', 'Fortuna Köln'], ['Ajaccio', 'Gazélec Ajaccio'], ['Feyenoord', 'Sparta Rotterdam'], ['Club Brugge', 'Cercle Brugge'], ['Slavia Prag', 'Sparta Prag'], ['Wisła Kraków', 'Cracovia'], ['Widzew Łódź', 'ŁKS Łódź'], ['Steaua Bükreş', 'Dinamo Bükreş'], ['Spartak Moskova', 'CSKA Moskova'], ['Al Ittihad', 'Al Ahli'], ['Al-Nassr', 'Al Hilal'], ['Norwich City', 'Ipswich Town'], ['Southampton', 'Portsmouth'], ['Brighton & Hove Albion', 'Crystal Palace'], ['Cardiff City', 'Swansea City'], ['Celta de Vigo', 'Deportivo de A Coruña'], ['Las Palmas', 'Tenerife'], ['Palermo', 'Catania'], ['Flamengo', 'Fluminense', 'CR Vasco da Gama', 'Botafogo'], ['Corinthians', 'Palmeiras', 'São Paulo'], ['Corinthians', 'Santos'], ['Grêmio', 'Internacional'], ['Cruzeiro', 'Atlético Mineiro'], ['Bahia', 'Vitória'], ['Coritiba', 'Club Athletico Paranaense'], ['Ceará Sporting Club', 'Fortaleza'], ['Brøndby', 'Kopenhag'], ['AIK', 'Djurgården', 'Hammarby'], ['Göteborg', 'GAIS', 'Örgryte IS'], ['Dinamo Kiev', 'Şahtar Donetsk'], ['Derby County', 'Nottingham Forest'], ['West Bromwich Albion', 'Wolverhampton Wanderers'], ['West Bromwich Albion', 'Aston Villa'], ['Blackburn Rovers', 'Burnley'], ['Fulham', 'Chelsea'], ['Fulham', 'Queens Park Rangers'], ['West Ham United', 'Millwall'], ['West Ham United', 'Tottenham Hotspur'], ['Arsenal', 'West Ham United'], ['Bristol City', 'Bristol Rovers'], ['Stoke City', 'Port Vale'], ['Plymouth Argyle', 'Exeter City'], ['Vitória Guimarães', 'Braga'], ['Groningen', 'Heerenveen'], ['Hertha BSC', '1. FC Union Berlin'], ['1. FC Nürnberg', 'SpVgg Greuther Fürth'], ['VfB Stuttgart', 'Stuttgarter Kickers'], ['Eintracht Frankfurt', 'Kickers Offenbach'], ['Hannover 96', 'Eintracht Braunschweig'], ['Stade Rennais', 'Nantes'], ['Metz', 'Nancy-Lorraine'], ['Le Havre', 'Rouen'], ['Getafe', 'Leganés'], ['Real Murcia', 'Cartagena'], ['Elche', 'Hércules'], ['Pisa', 'Livorno 1915'], ['Modena', 'Bologna'], ['Bari', 'Lecce'], ['Reggina 1914', 'Messina'], ['Perugia', 'Ternana'], ['Avellino 1912', 'Salernitana 1919'], ['Kocaelispor', 'Sakaryaspor'], ['Giresunspor', 'Orduspor'], ['Rapid Bükreş', 'Dinamo Bükreş'], ['Rapid Bükreş', 'Steaua Bükreş'], ['Spartak Moskova', 'Dinamo Moskova'], ['Spartak Moskova', 'Lokomotiv Moskova'], ['CSKA Moskova', 'Dinamo Moskova'], ['CSKA Moskova', 'Lokomotiv Moskova'], ['Arka Gdynia', 'KS Lechia Gdańsk'], ['Antwerp', 'Beerschot'], ['Marítimo', 'Nacional'], ['Inverness Caledonian Thistle', 'Ross County'], ['Slavia Prag', 'Bohemians 1905'], ['Middlesbrough', 'Sunderland'], ['Newcastle United', 'Middlesbrough']];
/* Derbi denmeyen ama herkesin bildiği rekabetler: maça etkisi aynıdır, yazıda derbi değil maç denir (derbi 2 döner) */
const REKABET = [['Borussia Dortmund', 'Bayern Münih'], ['Marsilya', 'Paris Saint-Germain'], ['Bursaspor', 'Beşiktaş'], ['Leeds United', 'Manchester United'], ['Bastia', 'Nice'], ['PAOK', 'Olympiakos'], ['Legia Varşova', 'Lech Poznań'], ['Legia Varşova', 'Widzew Łódź'], ['Sparta Prag', 'Baník Ostrava'], ['Bologna', 'ACF Fiorentina'], ['Sion', 'Servette'], ['VfB Stuttgart', 'Karlsruher'], ['Cardiff City', 'Bristol City']];
const derbi = (a, b) => { const v = L => L.some(d => d.includes(a) && d.includes(b)); return v(DERBI) ? 1 : v(REKABET) ? 2 : 0; };
/* VAR'ın o ligde gerçekten kullanılmaya başladığı sezon (başlangıç yılı). X: milli takımlar ve Avrupa kupaları */
const VARY = { DE: 2017, IT: 2017, PT: 2017, PL: 2017, X: 2018, ES: 2018, FR: 2018, TR: 2018, BE: 2018, NL: 2018, EN: 2019, BR: 2019, CH: 2019, D2: 2019, SA: 2019, RS: 2019, CZ: 2019, HR: 2020, DK: 2020, GR: 2020, RU: 2020, UA: 2020, AT: 2021, SC: 2022, RO: 2022, NO: 2023, SE: 9999, D3: 9999, S2: 2019, I2: 2021, F2: 9999, T2: 2022, E2: 9999, E3: 9999 };
/* Yılı olmayan karışık kadrolar bugünün kurallarıyla oynar */
const yilT = (a, b) => Math.max(parseInt(a.yil) || 0, parseInt(b.yil) || 0), golYaz = o => `${o.o.kisa} ${o.dk}'${o.pen ? ' (p)' : ''}${o.kendi ? ' (kendi kalesine)' : ''}`;
const varMi = (kod, yil) => yil >= (VARY[kod] || 2019);
/* Hakem. of: gol olan pozisyonun ofsayt çıkma payı (arkaya kaçış, orta, pas, dönen top), fa: hücum faulü ya da el (kafada, ayakta), bay: geçerli gole yanlış kalkan bayrak, kor: VAR yokken gözden kaçan,
   var: VAR varken sahada görülmeyip ekranda bulunan, uz: gol geçerli sayılan uzun inceleme, art: VAR'a rağmen kalan hata, pk: verilmeyen penaltı (VAR yok, var), pv: VAR'la verilen, ps: VAR'la silinen penaltı,
   itr: itiraz kartı, kvg: kavga (sarıdan, kırmızıdan sonra, derbi olmayan maçta kalan pay) */
const HAKEM = { of: { arka: .16, orta: .11, pas: .06, sek: .08 }, fa: [.05, .016], bay: .014, kor: .09, var: .5, uz: .055, art: .05, pk: [.22, .07], pv: .2, ps: .08, itr: 1, kvg: [.024, .08, .08], kkr: [.6, .52, .12, .03, .42] };
class Mac {
  constructor(ev, dep, ay = {}) {
    let t = (ay.tohum ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
    this.zar = t;
    this.uzatma = !!ay.uzatma; this.altin = !!ay.altin; this.fark = ay.fark ?? 1; this.ilkMac = ay.ilk || null; this.dis = !!ay.dis; this.gk = ay.gk || 1; this.evN = ay.ev || 0; this.hak = ay.hak || hakYil(yilT(ev, dep)); this.saha = ay.saha ?? -1; this.yl = ay.yl || yilT(ev, dep) || 2026; this.evk = evKat(this.yl); this.vr = ay.vr ?? varMi(ay.lg, this.yl); this.derbi = ay.derbi ?? derbi(ev.ad, dep.ad);   // saha: seyircisi önünde oynayan takım, -1 tarafsız saha
   
    this.tk = [ev, dep].map((T, n) => this.takim(T, n));
    this.faz = 1; this.sn = 0; this.sonDk = 0; this.ekSn = 0; this.olay = []; this.bitti = false; this.penalti = null;
    if (ay.duvar != null) { const A = this.tk[ay.duvar], D = this.tk[1 - ay.duvar], f = A.guc - D.guc; if (f > DUVAR.es) this.dv = { n: ay.duvar, v: kis((f - DUVAR.es) / 4, 0, 1), y: zayif(D.L, D.ilk, D.diz) }; }   // zayıf rakip kapanır, onu açan yönü bulan kazanır
    this.ilkSantra = this.r() < .5 ? 0 : 1; this.bas = { tur: 'santra', t: this.ilkSantra }; if (ay.durum) this.durumKur(ay.durum);
  }
  r() { const t = this.zar = this.zar + 0x6D2B79F5 | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }
  /* Yarım kalan maç: olduğu gibi saklanır, sonra aynı yerden sürer */
  dondur() { return structuredClone({ ...this }); }
  static coz(o) { return Object.assign(Object.create(Mac.prototype), o); }
  /* Maçı ortasından başlatır (kırılma anları): dakika, skor, geçmiş olaylar, çıkanlar, kırmızı kart görenler, yorgunluk */
  durumKur(d) {
    this.durum = d; this.penSon = !!d.pen; const dk = d.dk, bul = (t, ad) => this.tk[t].L.find(p => p.ad === ad); this.faz = dk < 45 ? 1 : dk < 90 ? 2 : dk < 105 ? 3 : 4; this.sn = dk * 60; this.sonDk = Math.floor(dk);
    d.ol.forEach(([t, ad, k, ek], n) => { const y = d.ol.slice(0, n + 1), sk = [0, 1].map(i => y.filter(z => z[0] === i ? !/kendi/.test(z[3] || '') : /kendi/.test(z[3] || '')).length), o = bul(t, ad) || { ad, kisa: soyad(ad), t }, kk = /kendi/.test(ek || ''); if (!kk && o.oz) { o.gol++; this.puan(o, .8); } this.olay.push({ dk: '' + k, tur: 'gol', t: kk ? 1 - t : t, o, metin: `${o.ad}${ek ? `, ${ek}` : ''}.`, asist: null, pen: ek === 'penaltı', skor: sk }); });
    d.ol.forEach(([t, , , ek]) => { if (/kendi/.test(ek || '')) return; const I = this.tk[t].ist; I.sut++; I.isabet++; I.xg += .3; });   // önceki goller şut sayısında da görünür
    this.tk.forEach((T, t) => { T.gol = d.gol[t]; const x = d.tk[t]; for (const [o] of this.sahadakiler(T)) { o.dk = Math.floor(dk); o.kond = kis(100 - dk * .37 + (dk === 45 ? 6 : dk > 90 ? 4 : 0) + this.n() * 3, 45, 100); }
      for (const ad of x.cik) { const o = bul(t, ad); if (o) { o.cikti = true; o.dk = Math.floor(dk * .7); T.deg++; } } for (const ad of x.yok) { const o = bul(t, ad); if (o) o.cikti = true; }
      for (const ad of x.kir) { const o = bul(t, ad); if (o) { o.kirmizi = true; o.sahada = false; T.ist.kirmizi++; T.ilk[T.ilk.indexOf(o.i)] = -1; this.puan(o, -1.4); this.olay.push({ dk: this.dakikaYazi(dk * 60 - 60), tur: 'kirmizi', t, o, metin: `${o.ad} oyundan atıldı.` }); } } this.kimyaKur(T); this.yorul(T); });
    this.olay.sort((a, b) => parseInt(a.dk) - parseInt(b.dk)); this.bas = { tur: 'santra', t: dk === 45 ? 1 - this.ilkSantra : d.gol[0] < d.gol[1] ? 0 : this.ilkSantra };
  }
  n() { return Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(6.28318 * this.r()); }
  sec(a) { return a[Math.floor(this.r() * a.length)]; }
  takim(T, n) {
    const L = T.oyuncular.map((o, i) => ({ ...o, i, t: n, kond: o.kond0 ?? 100, mor: kis((o.mor0 ?? 55) + this.n() * 5, o.mor0 == null ? 40 : 15, o.mor0 == null ? 70 : 92), form: kis(this.n() * .028, -.07, .07), not: 6.4, gol: 0, asist: 0, sari: 0, kirmizi: false, sakat: false, sahada: false, cikti: false, girdi: null, dk: 0 }));
    const o = T.diz && T.ilk ? T : otoDiz(L);
    const R = { ad: T.ad, renk: T.renk, fr: T.fr, L, diz: o.diz, ilk: o.ilk.slice(), anlayis: T.anlayis ?? 0, pas: T.pas ?? 1, pres: T.pres ?? 1, sert: T.sert ?? 1, yon: T.yon ?? 0, terc: T.terc ?? 0, mark: T.mark ?? -1, ezb: 0, tz: T.tz || null, yor: 0, yz: T.yz !== false, huy: T.huy || '', yrU: T.yrU /* uzun topu yardımcı önerdi */, deg: 0, gol: 0,
      ist: { sut: 0, ksut: 0 /* kornerle başlayan hücumdaki şutlar */, isabet: 0, xg: 0, pas: 0, pasOk: 0, korner: 0, faul: 0, sari: 0, kirmizi: 0, ofsayt: 0, top: 0, kurt: 0 }, tac: { h: [0, 0, 0], s: [0, 0, 0], o: [0, 0], ob: {}, a: [0, 0], m: [0, 0, 0], mi: -1 } };
    R.ilk.forEach(i => { if (i >= 0) L[i].sahada = true; }); this.kimyaKur(R); R.guc = guc(L, R.ilk, R.diz); this.yorul(R);
    return R;
  }
  /* Takımın ortalama yorgunluğu: yüksek pres yorgun rakibe daha çok işler */
  yorul(T) { T.ezb = T.tz && T.tz.s === imza(T) && T.tz.n > 4 ? kis(T.tz.n - 4, 0, 3) * EZB.ad * planUy(T) : 0; const S = T.ilk.slice(1).filter(i => i >= 0); T.yor = S.reduce((a, i) => a + 100 - T.L[i].kond, 0) / (S.length || 1); }
  /* Hatlar: hücum gücü rakibin savunma gücüyle karşılaşır, takım ortalamasıyla değil. Forveti güçlü, savunması zayıf takım çok atar, çok yer */
  hatlar(T) { for (const k of ['huc', 'sav', 'ort', 'hg']) { let a = 0, b = 0; T.ilk.forEach((i, n) => { if (i < 0) return; const y = DIZ[T.diz][n], w = HAT[k][y.m] || 0; a += w * T.L[i].ov * yerUy(y, T.L[i]); b += w; }); T[k] = b ? a / b : 50; } { let a = 0, b = 0; T.ilk.forEach((i, n) => { const o = T.L[i], w = o && o.oz && TOPP.w[DIZ[T.diz][n].m] || 0; if (w) { a += w * (o.oz[2] * .6 + o.oz[3] * .4) * yerUy(DIZ[T.diz][n], o); b += w; } }); T.pg = b ? a / b : 70; } }
  kimyaKur(T) { this.hatlar(T); const k = kimya(T.L, T.ilk, T.diz); T.uyum = k.ort; T.ilk.forEach((i, n) => { if (i >= 0) T.L[i].uy = k.k[n]; }); }
  /* fark: bilgisayarın oynadığı turnuva maçlarında zayıfı kollayan payı küçültür, sürpriz şampiyon azalır. ruh: kırılma anının inancı, üç katı geçmez ve öne geçince biter */
  /* Taktik dengesi: şutun gol olma çarpanı. Hücumcu takım daha iyi yer bulur ama arkasında boşluk bırakır, savunmacı takım ikisini de azaltır.
     Güç farkı büyüdükçe taktiğin etkisi azalır, zayıf takım temiz pozisyon bulmakta zorlanır.
     FARK: küçük farkta güç olduğu gibi konuşur. Fark açıldıkça üstün takımın karşısında savunma kalabalıklaşır, her ek gol zorlaşır (guc: varacağı eğim, doy: buna alıştığı fark); zayıf takım kapanıp kontra kolladığı için açığın bir bölümünü geri alır (zay). Eşik yoktur: büyük farkta favori açıkça kazanır ama gol yağmaz. */
  /* Sabır: ayağı rakibinden düzgün takım topu gerisinde ve ortada dolaştırır, acele etmez; önde basan rakip topu dolaştırmayı zorlaştırır, kendisi basan ise topu çabuk geri kazandığı için bu oyunu sürdürür */
  sabir(A, D) { return kis(((A.pg ?? 70) - (D.pg ?? 70)) / TOPP.fark, -1, 1.6) + (A.pas === 0 ? TOPP.kisa : A.pas === 2 ? -TOPP.kisa : 0) + (A.pres - D.pres) * TOPP.pres; }
  /* A'nın hücumunun D'nin savunmasına üstünlüğü, güç cinsinden. Tek hattı takımın geri kalanından zayıfsa bedelini öder, denge bunu örtmez */
  ustun(A, D) { const zh = (T, k) => T[k] < T.hg ? T.hg + (T[k] - T.hg) * FARK.tek : T[k]; return FARK.hat * (zh(A, 'huc') - zh(D, 'sav')) + (1 - FARK.hat) * (zh(A, 'ort') - zh(D, 'ort')); }
  yuk(T) { return this.sn > 4500 && T.gol < this.tk[T === this.tk[0] ? 1 : 0].gol; }
  taktik(A, D) { const f = A.guc - D.guc, e = kis(1 - (Math.abs(f) - 6) * .056, .2, 1); const n = A === this.tk[0] ? 0 : 1, ev = this.saha < 0 ? 0 : this.saha === n ? 1 : -1, h = this.ustun(A, D), dn = this.fark * (h > 0 ? -FARK.guc * h * h / (h + FARK.doy) : -FARK.zay * h); const R0 = this.durum, ruh = R0 && n === 0 && this.onde() !== 0 ? Math.min(R0.ruh * (1 + .3 * (A.gol - R0.gol[0])), Math.max(R0.ruh, Math.log(3))) : 0; const dv = this.dv && this.dv.n === n ? this.dv.v * (A.yon === this.dv.y ? DUVAR.ac : A.yon ? DUVAR.yan : DUVAR.yok) : 0, sz = ((A.soz || 0) * .2 - (D.soz || 0) * .16) * kis(1 - (-f - 6) * .1, .1, 1); return Math.exp(ruh + dv + sz + ev * EV.sut * (this.evk ??= evKat(this.yl)) + dn - (A.ezb || 0) * .1 + (D.ezb || 0) * .09 + (anlD(D.anlayis, -f, this.yuk(D)) + anlA(A.anlayis, f) + (D.pres < 1 ? -(GERI.az + kis(f - 2, 0, 6) * GERI.k) : (D.pres - 1) * -.04) - (D.anlayis < 0 ? (GERI.kap * (1 - kis(f - 2, 0, 6) / 6)) * D.anlayis : 0)) * e + (A.gol < D.gol && A.anlayis > 0 && this.sn > 3300 ? .1 * A.anlayis : 0) - FARK.skor * kis(A.gol - D.gol, -1, 1)); }
  slot(o) { const T = this.tk[o.t]; return DIZ[T.diz][T.ilk.indexOf(o.i)] || DIZ[T.diz][5]; }
  /* Etkin özellik: mevki uyumu x yorgunluk x moral x günün formu */
  ef(o, k, m) { const y = 100 - o.kond; return o.oz[k] * (o.kat || 1) * (m ? uyum(m, o) : yerUy(this.slot(o), o)) * (1 - y * (k === 0 || k === 5 ? .0044 : .0028)) * (1 + (o.mor - 50) * .0014) * (1 + o.form) * (1 + (o.uy || 0) * KIMYA); }
  /* Ustalığın o anki değeri: yorgunluk, moral ve mevki aynı oranda etkiler */
  us(o, k, z) { return (o.yt ? o.yt[k] : o.oz[z]) * this.ef(o, z) / o.oz[z] / (k === 'g' ? 1 : o.kat || 1) /* ustanın farkı becerisine zaten yazılı, güç katsayısı bir daha sayılmaz */; }
  konum(T, k, bx, by, hucum) {
    const S = DIZ[T.diz][k];
    if (S.m === 'KL') return { x: 3 + (hucum ? kis((bx - 35) * .16, 0, 11) : kis((bx - 60) * .1, 0, 5)), y: 50 + (by - 50) * .12 };
    let x = S.x + (bx - 50) * (hucum ? .46 : .46) + T.anlayis * 1.7 + (hucum ? 6 : -3 + (T.pres - 1) * 4), y = 50 + (S.y - 50) * (hucum ? 1.04 : .8) + (by - 50) * (hucum ? .16 : .27);
    if (S.m === 'SF' || S.m === 'OOS') { const o = T.L[T.ilk[k]], g = o && o.gy || 0; if (S.m === 'OOS') x -= ((o && o.go != null ? o.go : .5) - .5) * KURF.on; else if (g > .02) { x -= g * (hucum ? KURF.geri : KURF.sav); y += (50 - y) * g * KURF.ic + (hucum ? (by - 50) * g * .2 : 0); } }
    /* Geri gelen forvetin peşinden giden stoper: hattını bırakır, topla kalesinin arasında durur */
    if (!hucum && S.m === 'STP' && this.cek && this.cek.i === T.ilk[k] && this.cek.t === (T === this.tk[0] ? 0 : 1)) return { x: kis(Math.max(x, bx - 3), 6, 58), y: kis(by + (50 - by) * .06, 4, 96) };
    /* Kendi kanadından gelen topun karşısına bek çıkar, kanat oyuncusunu o karşılar */
    if (!hucum && S.m === 'BEK' && (S.y - 50) * (by - 50) > 0) { const w = kis((Math.abs(by - 50) - 18) / 12, 0, 1) * kis((61 - bx) / 12, 0, 1) * ROL.cik; x += (bx - 2.5 - x) * w; y += (by + (50 - by) * .1 - y) * w; }
    if (!hucum) { const g = (INIS[T.diz] || {})[S.m], w = g && kis(50 - bx, 0, 40); if (w) { x -= w * g[0]; y -= (S.y - 50) * g[1] * Math.min(1, w / 25); } }
    return { x: kis(x, 6, S.m === 'STP' ? 66 : S.m === 'BEK' ? 84 : S.m === 'DOS' ? 80 : 94), y: kis(y, 4, 96) };
  }
  sahadakiler(T) { const r = []; for (let k = 0; k < 11; k++) if (T.ilk[k] >= 0) r.push([T.L[T.ilk[k]], k]); return r; }
  /* Ekrandaki sayılar bununla ilerler: hücumun o adımındaki istatistik, skor ve olay sayısı (yalnızca izlenen maçta, iz = true) */
  anlik() { return { i: this.tk.map(t => ({ ...t.ist })), g: this.tk.map(t => t.gol), o: this.olay.length }; }
  /* Yakın markajı yapan savunmacı */
  tutGuc(o) { return this.ef(o, 4) * .6 + this.ef(o, 0) * .22 + this.ef(o, 5) * .18; }
  /* İki takımın sahadaki savunmacılarının ortalama savunması */
  savOrt() { const L = this.tk.flatMap(T => this.sahadakiler(T).filter(a => ['STP', 'BEK', 'DOS'].includes(DIZ[T.diz][a[1]].m)).map(a => a[0].oz[4] * (a[0].kat || 1))); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 74; }
  markci(T) { return this.enIyi(T, (o, s) => ['STP', 'DOS', 'BEK'].includes(s.m) ? this.tutGuc(o) + (s.m === 'STP' ? 3 : 0) : -99); }
  /* Markajın gücü (0-0,75): tutan ile tutulanın karşılaşması. Yetersiz adam yıldızı tutamaz, iyi adam oyundan siler; hazır bir artısı yoktur */
  tutma(T) { const o = T.mark >= 0 && this.tk[T === this.tk[0] ? 1 : 0].L[T.mark], m = o && o.sahada && this.markci(T); return m ? kis(.5 + (this.tutGuc(m) - (this.us(o, 'c', 3) * .4 + this.ef(o, 0) * .3 + this.ef(o, 5) * .3)) * .026, 0, .85) : 0; }
  mrk(D, n) { const m = D.tac; if (m.mi !== D.mark) { m.mi = D.mark; m.m = [0, 0, 0]; } m.m[n]++; }
  kaleci(T) { return T.ilk[0] >= 0 ? T.L[T.ilk[0]] : null; }
  enIyi(T, f) { let e = null, v = -1e9; for (const [o, k] of this.sahadakiler(T)) if (k > 0) { const a = f(o, DIZ[T.diz][k]); if (a > v) { v = a; e = o; } } return e; }
  dakikaYazi(sn = this.sn) { const b = [0, 45, 90, 105, 120][this.faz], d = Math.floor(sn / 60) + 1; return d > b ? b + '+' + (d - b) : '' + d; }
  kayit(tur, o, metin, x) { const e = { dk: this.dakikaYazi(), tur, t: o.t, o, metin, ...x }; this.olay.push(e); return e; }

  /* ---- her dakika: yorgunluk, moral, rakip teknik direktör ---- */
  dakika() {
    for (const T of this.tk) {
      const R = this.tk[1 - (T === this.tk[1] ? 1 : 0)], fark = T.gol - R.gol; this.yorul(T);
      for (const [o, k] of this.sahadakiler(T)) {
        const m = DIZ[T.diz][k].m; o.dk++; this.puan(o, NOT.dk[m]);
        let d = .5 * YOR[m] * (1.5 - o.oz[5] / 160) * (1 + (T.pres - 1) * .09) * (1 + Math.abs(T.anlayis) * .04) * (1 + kis(o.yas - 30, 0, 9) * .035) * (11 / Math.max(8, this.sahadakiler(T).length)) ** .8;
        if (m === 'KL') d = .06; o.kond = kis(o.kond - d * (.85 + this.r() * .3), 15, 100);
        const hedef = kis(54 + (o.not - 6.4) * 9 + fark * 4, 22, 88); o.mor += (hedef - o.mor) * .018;
        if (o.kond < 50 && m !== 'KL' && this.r() < .0016 + (50 - o.kond) * .00016) this.sakatla(o, 'yorgunluk');
      }
    }
    const dk = Math.floor(this.sn / 60); for (const T of this.tk) if (T.yz) { this.yapayZeka(T, dk); const L = T.anG ||= []; if (!L.length || L[L.length - 1][1] !== T.anlayis) L.push([this.sn, T.anlayis]); } else if (T.oto) this.yorgunDegis(T, dk);
  }
  yapayZeka(T, dk) {
    const n = T === this.tk[0] ? 0 : 1, R = this.tk[1 - n], o_ = this.ilkMac ? this.onde() : -1, f0 = T.gol - R.gol + (this.ilkMac ? this.ilkMac[n] - this.ilkMac[1 - n] : 0), f = f0 || (o_ < 0 ? 0 : o_ === n ? 1 : -1);
    // hocanın huyu: inatçı planını bozmaz, kumarbaz gerideyken erken yüklenir, temkinli öne geçince kapanır. Kendinden çok zayıf takıma karşı huy konuşmaz, güç konuşur
    const hu = T.guc - R.guc > 8 ? '' : T.huy; if (hu === 'inat') return this.yorgunDegis(T, dk); if (hu === 'kumar' && f < 0 && dk >= 35) { T.anlayis = 2; return this.yorgunDegis(T, dk); } if (hu === 'temkin' && f > 0) { T.anlayis = -1; return this.yorgunDegis(T, dk); }
    if (dk >= 55) T.anlayis = f < 0 ? (dk > 78 ? 2 : 1) : f > 0 && dk > 75 ? -1 : f > 1 ? -1 : R.guc - T.guc > 7 ? -1 : 0;
    if (dk > 80 && f < 0) T.pas = 2; this.yorgunDegis(T, dk);
  }
  /* Sakatların ve yorulanların yerine taze oyuncu. T.oto: oyuncu sonuca gitti, değişiklikleri yardımcısı yapıyor, taktiğe dokunmaz */
  yorgunDegis(T, dk) {
    for (const [o] of this.sahadakiler(T)) if (o.sakat) this.yzDegistir(T, o);
    if (this.faz < 2 || T.deg >= this.hak) return;
    /* Değişiklik günü önceden bellidir ama dakikası maçtan maça oynar: DEGK dönemin ortalama dakikaları. Geride olan erken davranır, önde olan son hakkını saklar.
       Bilgisayar beş hakkını en çok üç duraklamada kullanır (devre arası sayılmaz), insanın böyle bir sınırı yoktur */
    const f = T.gol - this.tk[T === this.tk[0] ? 1 : 0].gol, D_ = DEGK[Math.min(5, this.hak)] || DEGK[3], dv = !T.dv0; T.dv0 = 1; T.dn ??= D_.map(() => this.n() * DEG.sap); T.ds ??= 0; const w = Math.min(T.ds, D_.length - 1), son = w === D_.length - 1;
    let ad = 1; if (dv && dk < 47) { if (this.r() > (f < 0 ? DEG.ara[0] : DEG.ara[1])) return; } else { if (T.yz && T.ds >= (this.faz > 2 ? 4 : 3) || dk < D_[w] + T.dn[w] + (f < 0 ? DEG.geri : f > 0 && son ? DEG.sakla : 0) || dk < (T.dsn || 0) + 3) return; if (this.hak > 3) ad = son && T.yz ? this.hak - T.deg : Math.ceil((this.hak - T.deg) / (D_.length - w)); T.ds++; T.dsn = dk; }
    const d0 = T.deg; if (T.yz && f < 0 && dk > 54 && T.huy !== 'inat' && this.ikiForvet(T)) ad--; while (ad-- > 0 && T.deg < this.hak) this.yorgunCik(T); if (T.deg === d0 && T.dsn === dk) { T.ds--; T.dsn = dk - 2; }
  }
  /* Geride kalan rakip tek forvetle oynuyorsa ikinciyi sokar, dizilişi değişir. Yedekte işe yarar bir forvet yoksa, takım bu yüzden çok zayıflayacaksa ya da adam eksikse dokunmaz */
  ikiForvet(T) {
    const sf = d => DIZ[d].filter(s => s.m === 'SF').length, L = T.ilk.filter(i => i >= 0); if (L.length < 11 || sf(T.diz) > 1) return false; const d = DIZ[T.diz].filter(s => s.m === 'STP').length > 2 ? '3-5-2' : '4-4-2';
    const y = T.L.filter(o => !o.sahada && !o.cikti && !o.sakat && !o.kirmizi && o.mv.includes('SF')).sort((a, b) => b.ov - a.ov)[0]; if (!y) return false; let e = null;
    for (const [o, k] of this.sahadakiler(T)) if (k > 0 && !o.girdi && DIZ[T.diz][k].m !== 'SF') { const r = yerlestir(T.L, L.filter(i => i !== o.i).concat(y.i), d), v = guc(T.L, r, d) + o.ov * (100 - o.kond) * .0034 / 11; if (r[0] === T.ilk[0] && (!e || v > e.v)) e = { v, r, o }; }
    if (!e || e.v < guc(T.L, T.ilk, T.diz) - IKF) return false;
    const k = e.r.indexOf(y.i); T.diz = d; T.ilk = e.r; T.ilk[k] = e.o.i; this.degistir(T, k, y.i); return true;
  }
  /* En yorgun, en kötü oynayan önce çıkar; kulübede onun yerini tutacak kimse yoksa sıradakine bakılır */
  yorgunCik(T) { const g = o => (72 - o.kond) + (6.2 - o.not) * 9 + (o.sari ? 5 : 0), n = T.deg; for (const [o] of this.sahadakiler(T).filter(a => a[1] > 0 && !a[0].girdi).sort((a, b) => g(b[0]) - g(a[0])).slice(0, 5)) if (this.yzDegistir(T, o), T.deg > n) return; }
  yzDegistir(T, o) {
    if (T.deg >= this.hak) return; const k = T.ilk.indexOf(o.i), yer = DIZ[T.diz][k]; let e = null, v = -1;
    for (const y of T.L) if (!y.sahada && !y.cikti && !y.sakat && !y.kirmizi) { const a = y.ov * yerUy(yer, y); if (a > v) { v = a; e = y; } }
    if (e && (o.sakat || v * 1.0 > o.ov * yerUy(yer, o) * (1 - (100 - o.kond) * .0034) - 4)) this.degistir(T, k, e.i);
  }
  degistir(T, k, yeni) {
    const c = T.ilk[k] >= 0 ? T.L[T.ilk[k]] : null, g = T.L[yeni], R = this.tk[T === this.tk[0] ? 1 : 0]; if (c && R.mark === c.i) R.mark = -1; if (c) { c.sahada = false; c.cikti = true; }
    T.ilk[k] = yeni; g.sahada = true; g.girdi = this.dakikaYazi(); g.mor = kis(g.mor + 8, 0, 95); T.deg++;
    this.kimyaKur(T); this.ekSn += 25; this.kayit('degisiklik', g, `${T.ad}: ${c ? c.ad + ' çıkıyor, ' : ''}${g.ad} oyunda.`, { cikan: c });
    if (this.tas === c) this.tas = g;
  }
  /* Teknik direktörün kararı. ilk: slot -> oyuncu. Hata varsa metin döner. */
  uygula(n, y) {
    const T = this.tk[n], eski = new Set(T.ilk.filter(i => i >= 0)), yeni = y.ilk.filter(i => i >= 0), giren = yeni.filter(i => !eski.has(i));
    if (yeni.length > eski.size && !this.basmadi) return 'Kırmızı kart gören oyuncunun yerine kimse giremez.';
    if (giren.length && T.deg + giren.length > this.hak) return `En fazla ${this.hak} değişiklik hakkın var.`;
    if (giren.some(i => T.L[i].cikti || T.L[i].kirmizi || T.L[i].sakat)) return 'Oyundan çıkan oyuncu geri giremez.';
    const cikan = [...eski].filter(i => !yeni.includes(i)); T.diz = y.diz; T.ilk = y.ilk.slice();
    giren.forEach((i, a) => { const k = T.ilk.indexOf(i); T.ilk[k] = cikan[a] ?? -1; this.degistir(T, k, i); });
    for (const a of ['anlayis', 'pas', 'pres', 'sert', 'yon', 'terc', 'mark']) if (y[a] != null) T[a] = y[a];
    this.kimyaKur(T); return null;
  }
  /* Devre arası konuşması: etkisi skora ve oyuncunun ruh haline göre değişir */
  konusma(n, tur) {
    const T = this.tk[n], h = this.havaOda(n), e = SOZ[h][tur], L = this.sahadakiler(T);
    for (const [o] of L) o.mor = kis(o.mor + e * 7 * (.7 + this.r() * .6) - (tur === 'azar' && o.mor < 40 ? 5 : 0), 10, 96);
    T.soz = e; const a = e * 7; return a > 5 ? 'Soyunma odası ayağa kalktı. Oyuncular sahaya koşarak çıkıyor.' : a > 1.5 ? 'Sözlerin karşılık buldu, takım toparlandı.' : a > -1.5 ? (SOZB[h] || {})[tur] || 'Oyuncular dinledi ama pek bir şey değişmedi.' : `Konuşma ters tepti. ${(SOZN[h] || {})[tur] || 'Bazı oyuncular başını öne eğdi.'}`;
  }
  /* Soyunma odasının havası: skor ve moral. Yardımcı bunu sözle değil, gördüğüyle anlatır */
  havaOda(n) { const T = this.tk[n], f = T.gol - this.tk[1 - n].gol, L = this.sahadakiler(T).map(q => q[0]), ort = L.reduce((s, o) => s + o.mor, 0) / (L.length || 1), kot = L.filter(o => o.not < 6.1).length; return f > 1 ? 'gevsek' : f > 0 ? 'rahat' : f === 0 ? ort > 56 ? 'hevesli' : 'suskun' : ort < 46 ? 'yikik' : kot > 3 ? 'uyusuk' : 'kizgin'; }
  sakatla(o, neden) { if (o.sakat) return; o.sakat = true; o.sakSn = this.sn; o.kond = Math.min(o.kond, 35); o.mor -= 10; this.ekSn += 50; this.yeniSakat = o; this.kayit('sakat', o, neden === 'yorgunluk' ? `${o.ad} adalesini tutuyor, devam etmekte zorlanıyor.` : `${o.ad} yerde kaldı, sakatlandı.`); }
  /* 7,5'ten sonra yükselmek zorlaşır; 10 ancak efsane bir maçta görülür. iki: artısı da eksisi de aynı oranda küçülür, çok pas yapan iyi oyuncunun notu kendiliğinden erimez */
  puan(o, d, iki) { o.not = kis(o.not + ((d > 0 || iki) && o.not > 7.5 ? d * (10 - o.not) / 2.5 : d), 3, 10); }
  /* Golün maçtaki yeri: hat-trick, eşitlik, son dakika, geri dönüş. Gol sayıldıktan sonra çağrılır */
  golEk(A, D, o) {
    const f = A.gol - D.gol, dk = this.sn / 60, L = [], sonDk = dk >= [0, 99, 87, 999, 117][this.faz]; A.enGeri = Math.max(A.enGeri || 0, -f + 1);
    if (o.gol === 3) L.push(`${o.kisa} hat-trick yaptı!`); else if (o.gol > 3) L.push(`Bu akşam ${o.gol}. golü!`);
    if (f === 0) L.push(sonDk ? 'Son anda beraberlik!' : A.enGeri > 1 ? `${A.enGeri} farktan döndüler, skor eşit!` : 'Skor eşitlendi.'); else if (f === 1) { if (this.altin && this.faz > 2) L.push('Altın gol!'); else if (sonDk) L.push('Son dakikada öne geçtiler!'); else if (A.enGeri > 1) L.push('Geri dönüş tamamlandı, öndeler!'); }
    else if (dk < 3) L.push('Maç daha yeni başlamıştı!'); return L.length ? ' ' + L[0] : '';
  }
  mor(T, d, o, oz) { for (const [a] of this.sahadakiler(T)) a.mor = kis(a.mor + (a === o ? oz : d), 8, 97); }

  /* ---- bir sonraki parça: bir hücum ya da devre sonu ---- */
  ilerle() {
    if (this.bitti) return null; this.basmadi = false; this.yeniSakat = null;
    /* Geçen dakikalar hücumdan önce işlenir: değişiklik, o hücumda oynayan birini sahneden silmesin */
    const n0 = this.olay.length, dk = Math.min(Math.floor(this.sn / 60), [0, 45, 90, 105, 120][this.faz] + 7); while (this.sonDk < dk) { this.sonDk++; this.dakika(); }
    if (this.altin && this.faz > 2 && this.onde() >= 0) { this.penBitir(); return { devre: 'son', metin: 'Altın gol! Maç bitti.' }; }
    const sinir = [0, 45, 90, 105, 120][this.faz] * 60 + kis(this.ekSn * .45, 20, 420);
    if (this.sn >= sinir && !(this.bas && this.bas.tur === 'penalti')) return this.fazBitir();
    const h = this.hucum();
    h.olay = this.olay.slice(n0); h.sakat = this.yeniSakat; return h;
  }
  /* Turu geçen: 0, 1 ya da -1 (eşit). Rövanşta ilkMac = ilk maçın golleri; dis: deplasman golü kuralı, evN: rövanşın ev sahibi */
  onde() {
    const [A, B] = this.tk, I = this.ilkMac || [0, 0], a = A.gol + I[0], b = B.gol + I[1]; if (a !== b) return a > b ? 0 : 1;
    if (this.ilkMac && this.dis) { const h = this.evN, p = I[h], q = this.tk[1 - h].gol; if (p !== q) return p > q ? h : 1 - h; } return -1;
  }
  fazBitir() {
    const es = this.onde() < 0, f = this.faz, penSon = this.penSon && f === 2; this.ekSn = 0; this.tas = null;
    const dinlen = d => { for (const T of this.tk) for (const [o] of this.sahadakiler(T)) o.kond = kis(o.kond + d, 0, 100); };
    if (f === 1 || (f === 2 && es && this.uzatma) || f === 3) {
      this.faz++; this.sn = this.sonDk = [0, 0, 45, 90, 105][this.faz] ; this.sn *= 60; dinlen(f === 1 ? 7 : 3);
      this.bas = { tur: 'santra', t: this.faz % 2 ? this.ilkSantra : 1 - this.ilkSantra };
      return { devre: f, metin: f === 1 ? 'İlk yarı sona erdi.' : f === 2 ? 'Doksan dakika bitti, uzatmalara gidiyoruz.' : 'Uzatmanın ilk yarısı bitti.' };
    }
    if ((f === 4 || penSon) && es) { if (this.elPen) { this.penaltiKur(); return { devre: 'pen', metin: 'Eşitlik bozulmadı, penaltılara gidiyoruz.' }; } this.penaltilar(); }
    this.penBitir(); return { devre: 'son', metin: 'Hakem son düdüğü çaldı.' };
  }
  penBitir() { this.bitti = true; this.kazanan = this.penalti ? this.penalti.kazanan : this.onde(); }
  /* Penaltı serisi. elPen açıksa atışlar ekranda tek tek yapılır (penaltiAt), değilse hepsi bir arada (penaltilar) */
  penaltiKur() {
    const S = this.tk.map(T => this.sahadakiler(T).filter(a => a[1] > 0).map(a => a[0]).sort((a, b) => this.ef(b, 1) + Math.min(8, b.oz[6] || 0) + b.mor * .1 - this.ef(a, 1) - Math.min(8, a.oz[6] || 0) - a.mor * .1));
    this.pen = { S, L: [], g: [0, 0], a: [0, 0] }; this.sn += 120;
  }
  penaltilar() { if (!this.pen) this.penaltiKur(); while (!this.penalti) this.penaltiAt(); }
  penaltiAt() {
    const P = this.pen, i = P.L.length, t = i % 2, o = P.S[t][Math.floor(i / 2) % P.S[t].length], K = this.kaleci(this.tk[1 - t]), k = K ? this.kalGuc(K) : 30, g = P.g, a = P.a;
    const yuk = i > 7 ? -.02 : 0, ok = this.r() < kis(.76 + (this.ef(o, 1) + Math.min(8, o.oz[6] || 0) - 72) * .004 - (k - 76) * .005 + (o.mor - 55) * .001 + yuk, .4, .95); a[t]++; if (ok) g[t]++; P.L.push({ t, o, ok, g: g.slice() }); this.sn += 40;
    if (i < 10 ? (g[0] > g[1] + 5 - a[1] || g[1] > g[0] + 5 - a[0]) : t === 1 && g[0] !== g[1] || i > 58) this.penalti = { L: P.L, g, kazanan: g[0] > g[1] ? 0 : 1 };
    /* Ekrandaki sahne: topun başı, vuruş, sonuç */
    const no = Math.floor(i / 2) + 1, yan = this.r() < .5 ? -1 : 1, ks = K ? K.kisa : 'Kaleci', s = this.r(), ad = (tip, q, px, py, metin, e) => ({ tip, t: q ? q.t : t, h: t, o: q, x: t ? 100 - px : px, y: t ? 100 - py : py, metin, sn: this.sn, ...e });
    const son = ok ? ad('gol', o, 100, 50 + yan * (1.4 + this.r() * 3.2), this.sec([`GOL! ${o.kisa} kaleciyi ters köşeye yatırdı.`, `GOL! ${o.kisa} köşeye bıraktı.`, `GOL! ${o.kisa} soğukkanlı.`]), { gol: true, z: .2 + this.r() * 1.7 })
      : s < .68 ? ad('kurtaris', K || o, 98.5, 50 + yan * (1.6 + this.r() * 2.4), this.sec([`${ks} KURTARDI!`, `${ks} köşeyi bildi, çıkardı!`]), { z: .3 + this.r() * 1.2, celdi: true })
      : s < .82 ? ad('direk', o, 100, 50 + yan * 5.45, `DİREK! ${ek(o.kisa, 'in')} penaltısı direğe çarpıp dışarı çıktı!`, { z: .4 + this.r() * 1.4, don: null }) : ad('aut', o, 100, 50 + yan * this.r() * 5, `${o.kisa} üstten dışarı vurdu!`, { z: 3 + this.r() * 1.4, ust: true });
    return { t, o, no, ok, adim: [ad('penalti', o, 89.5, 50, `${no}. atış. ${this.tk[t].ad} adına ${o.kisa}.`), ad('sut', o, 89.5, 50, `${o.kisa} geriliyor...`, { vurus: true }), son] };
  }
  kalGuc(K) { return uyum('KL', K) < .9 ? 28 : (this.ef(K, 0, 'KL') + this.ef(K, 3, 'KL') * 1.3 + this.ef(K, 5, 'KL') + this.ef(K, 1, 'KL') * .7) / 4; }

  /* ---- hücum: topu kapan takım, kaybedene ya da bitirene kadar ---- */
  hucum() {
    const b0 = this.bas; let t = b0 ? b0.t : this.top; const A = this.tk[t], D = this.tk[1 - t], S = []; let onem = 0, x, y, c, sonPas = null, bire = false, bitti = false, benc = null, sxg = 0, yk = 0; const bsn = this.sn;
    this.top = t; this.bas = null; this.sutB = A.ist.sut;
    /* Anlatım: bir önceki satır aynı oyuncunun adıyla başlıyorsa ya da onun vuruşuysa yeni satır adsız kurulur ("Tekke aldı." "Çok uzaktan vurdu!") */
    let soz = '', vrn = null; const once = this.sonSoz || '', ayni = (z, o, l = soz) => { for (const q of [o, c, sonPas, vrn]) if (q) { const a = basAd(z, q); if (a && (q === vrn || basAd(l, q))) return a; } return ''; };
    const adsiz = (z, o) => { const a = ayni(z, o), k = a && z.slice(a.length).replace(/^['’]\p{L}+/u, '').replace(/^,?\s+/, ''); return k ? (k[0] === 'i' ? 'İ' : k[0].toUpperCase()) + k.slice(1) : z; };
    /* Birkaç anlatımdan birini seçer: bir önceki satırla (önceki hücumunki de olur) aynı adla başlamayanı yeğler. yine: topu iki kez üst üste aynı savunmacı kesti */
    const secA = (L, o) => { const k = L.filter(z => !ayni(z, o, soz || once)); return this.sec(k.length ? k : L); }, yine = q => (this.sonKap === q ? 'Yine ' : '') + q.kisa;
    /* duz: metin ikili mücadeleyi anlatıyorsa, o mücadele sahada hiç oynanmazsa yazılacak sade karşılığı */
    const adim = (tip, o, px, py, metin, e) => { if (e && e.duz && !ADLI.has(tip)) e.duz = adsiz(e.duz, o); if (metin) { if (!ADLI.has(tip)) metin = adsiz(metin, o); soz = this.sonSoz = metin; this.sonKap = tip === 'kap' && basAd(metin.replace(/^Yine /, ''), o) ? o : null; } vrn = e && e.vurus ? o : null; S.push({ tip, t: o ? o.t : t, h: t, o, x: t ? 100 - px : px, y: t ? 100 - py : py, metin: metin || '', sn: this.sn, ...e, ...(this.iz ? { iz: this.anlik() } : null) }); };
    const ver = (o, px, py) => { this.top = 1 - t; this.tas = o; this.b = { x: kis(100 - px, 3, 97), y: kis(100 - py, 3, 97) }; bitti = true; };
    const dur = (tur, tk, e) => { this.bas = { tur, t: tk, ...e }; this.tas = null; bitti = true; };
    /* dz: maçın düzeyi. Şutun isabeti oyuncunun karşısındakilere göre iyi olmasına bağlıdır; alt ligde herkes birden ıska geçmez */
    const dz = kis((A.guc + D.guc) / 2 - 73, -28, 0);
    const eksikA = A.ilk.filter(i => i < 0).length, eksikD = D.ilk.filter(i => i < 0).length, derin = Math.exp(-FARK.yer * Math.max(0, this.ustun(A, D)));   /* kendinden güçlüye karşı savunma geride bekler, arkasında koşulacak yer kalmaz */
    const say = L => L.filter(a => a[1] > 0), sb = this.sabir(A, D);
    let cek = this.cek = null, bek_ = 0;   // cek: geri gelen forvetin peşinden giden stoper, bek_: kaç pas daha yerine dönemez
    let gcn = null;   // az önce geçilen savunmacı: topu alan pas verene kadar arkada kalır
    const yakin = (px, py, haric) => { let e = null, m = 1e9, kl = 0; for (const [o, k] of say(this.sahadakiler(D))) if (o !== haric) { const q = this.konum(D, k, 100 - px, 100 - py, false), d = Math.hypot((100 - q.x - px) * 1.05, (100 - q.y - py) * .68) + this.r() * 5; if (d < 17) kl++; if (d < m) { m = d; e = o; } } return [e, m, kl]; };
    const gol = (o, tip, metin, hy = 50 + (this.r() - .5) * 8, hz = .8, dr = false, ek_ = null) => {
      const H = karar(o, tip, hy, hz, dr, ek_); if (H && H.ip) return;
      A.gol++; o.gol++; const as = tip === 'penalti' || this.r() < .09 /* rakibe çarpıp gelen pas asist yazılmaz */ ? null : sonPas && sonPas !== o ? sonPas : null; if (as) { as.asist++; this.puan(as, NOT.asist); as.mor = kis(as.mor + 6, 0, 97); }
      this.puan(o, tip === 'penalti' ? .75 : NOT.gol); this.mor(A, 5, o, 13); this.mor(D, -5, null, 0);
      for (const [q, k] of this.sahadakiler(D)) { const m = DIZ[D.diz][k].m; this.puan(q, -(NOT.yen[m] || 0) - (m === 'KL' ? NOT.kl[1] * (1 - yk) : 0)); }
      for (const [q] of this.sahadakiler(A)) this.puan(q, .06);
      metin = (H && H.on || metin) + this.golEk(A, D, o) + (H && H.son || '');
      this.kayit('gol', o, metin, { asist: as, kafa: tip === 'kafa', pen: tip === 'penalti', skor: [this.tk[0].gol, this.tk[1].gol], ...(H ? { vr: H.vr, hata: H.hata } : null) });
      adim('gol', o, 100, hy, metin, { gol: true, z: hz, dr, ...ek_, ...(H && H.vr ? { onay: true } : H && H.hata ? { hata: true } : null) }); this.sn += 45; this.ekSn += 40; onem = 3; dur('santra', 1 - t);
    };
    /* Kendi kalesine: gol rakibin hanesine yazılır. Çoğu sert ortada ayağa çarpan toptur; kafayla, dışarı giden şuttan, kaleciden ya da direkten dönen topla da olur. Yeri ve anlatımı topun nasıl geldiği belirler.
       Olasılık savunmacının bu maçın savunmacılarına göre farkına bakar, ligin düzeyi oranı değiştirmez. Aynı maçta ikincisi çok daha seyrektir */
    const tersMi = (d, p) => d && this.r() < p * Math.exp(((this.svo ??= this.savOrt()) - d.oz[4] * (d.kat || 1) * yerUy(this.slot(d), d)) * .03) * (this.olay.some(e => e.kendi) ? OLAY.kk.bir : 1);
    const kendi = (d, nas, v) => { A.gol++; d.kendi = (d.kendi || 0) + 1; this.puan(d, -.9); const dx = 94.5 + this.r() * 3, dy = kis(50 + this.n() * 3.5, 40, 60);
      let metin = nas === 'kafa' ? this.sec([`${d.ad} uzaklaştırmak isterken topu kendi ağlarına gönderdi!`, `${d.ad} kafayı ters vurdu, top kendi kalesinde!`, `${d.ad} topu kalecisine bırakmak istedi, top ağlara gitti!`]) : nas === 'sut' ? this.sec([`${ek(v.kisa, 'in')} dışarı giden şutu ${ek(d.ad, 'e')} çarpıp ağlara gitti!`, `${ek(d.ad, 'den')} seken şut kalecisini ters köşeye yatırdı!`]) : nas === 'sek' ? `${ek(v.kisa, 'in')} çeldiği top ${ek(d.ad, 'e')} çarpıp içeri girdi!` : nas === 'direk' ? `Direkten dönen top ${ek(d.ad, 'e')} çarpıp içeri girdi!` : this.sec([`${ek(v.kisa, 'in')} sert ortası ${ek(d.ad, 'in')} ayağına çarpıp içeri girdi!`, `${d.ad} kayarak araya girmek istedi, top kendi ağlarında!`, `${d.ad} ayağını uzattı, top kalecisini aldattı!`]);
      if (nas === 'kafa') adim('orta', d, dx, dy, '', { kb: nas }); else if (nas === 'ayak') adim('orta', d, dx, kis(dy + (y - 50) * .12, 38, 62), '', { kb: nas }); else if (nas === 'sek' || nas === 'direk') adim('pas', d, dx, dy, '', { kb: nas }); this.mor(A, 5, null, 0); this.mor(D, -5, d, -14); metin = 'GOL! ' + metin + this.golEk(A, D, { gol: 0 }); this.kayit('gol', d, metin, { t, asist: null, kafa: false, pen: false, kendi: true, skor: [this.tk[0].gol, this.tk[1].gol] }); adim('gol', d, 100, 50 + (this.r() - .5) * 8, metin, { gol: true, kendi: true, z: .3 + this.r() * .9 }); this.sn += 45; this.ekSn += 40; onem = 3; dur('santra', 1 - t); };
    /* Golün son sözü hakemindir. Ofsayt ya da faul varsa bayrak kalkar; VAR olan yıllarda gözden kaçanı ekran bulur, VAR yoksa hata tabelada kalır.
       of: pasın çıktığı anda golcünün son savunmacıdan kaç metre önde (artı) ya da geride (eksi) olduğu */
    const karar = (o, tip, hy, hz, dr, ek_) => {
      if (tip === 'penalti' || tip === 'frikik' || ek_ && (ek_.ort || ek_.oli)) return null;
      const H = HAKEM, pi = S.findLastIndex(q => q.o === o && !q.don && (q.tip === 'pas' || q.tip === 'orta')), P = S[pi], Q = S[pi - 1], geri = !P || !Q || (t ? P.x - Q.x : Q.x - P.x) > -.8, kafa = tip === 'kafa', dt = S[0].tip === 'korner' && P === S[1] || S[0].tip === 'tac' && P === S[1], pO = geri || dt ? 0 : P.tip === 'orta' ? H.of.orta : /sekti|Dönen/.test(P.metin) ? H.of.sek : P.bire ? H.of.arka : H.of.pas;
      const r = this.r(), of = r < pO, [rk, rm] = P && P === S[S.length - 2] ? yakin(P.x === undefined ? x : t ? 100 - P.x : P.x, t ? 100 - P.y : P.y) : [null, 99], fa = !of && r < pO + H.fa[kafa || dt ? 0 : 1] && !!rk && rk !== this.kaleci(D) && rm < 11 /* faul, golcü topu almadan yanındaki savunmacıyı itmesidir: görünmeyen ihlal olmaz */, kotu = of || fa, iyi = !kotu && pO > 0 && this.r() < H.bay, ekran = this.vr && (kotu ? this.r() < H.var : iyi || pO > 0 && this.r() < H.uz);   // geçerli golde ekrana yalnızca çizgiye yakın pozisyonda bakılır
      if (kotu && !ekran && this.r() < (this.vr ? H.art : H.kor)) { if (of) P.of = .1 + this.r() * .8; else P.itme = [o, rk]; return { hata: true, son: of ? ` Tekrarda ${o.kisa} ofsaytta görünüyor, hakem görmedi!` : ' Tekrarda golden önce faul var, hakem görmedi!' }; }
      if (!kotu && !iyi && !ekran) return null;
      const nd = fa ? 'faul' : 'ofsayt', mt = ekran || iyi ? .04 + this.r() ** 2 * .5 : .35 + this.r() * 1.7, it = o, gec = !ekran && !iyi && this.r() < (nd !== 'ofsayt' ? .5 : mt < .7 ? .75 : mt < 1.2 ? .3 : .05);   /* açık ofsaytta bayrak hemen kalkar, burun farkında geç */
      if (nd === 'ofsayt' && P) P.of = of ? mt : -mt; if (fa) P.itme = [it, rk]; onem = 3; this.sn += 25; this.ekSn += 25;
      adim('gol0', o, 100, hy, !gec && (!ekran || iyi) ? (nd === 'ofsayt' ? `${o.kisa} topu ağlara yolladı ama bayrak havada!` : 'Top ağlarda ama hakem düdüğünü çaldı!') : `${o.ad} topu ağlara gönderdi!`, { gol0: true, z: hz, dr, ...ek_, byr: !gec && (!ekran || iyi), gec, nd });
      if (ekran) { const s = 50 + this.r() * 60; this.sn += s; this.ekSn += s; adim('var', o, x, y, nd === 'ofsayt' ? 'VAR ofsayt çizgilerini çekiyor...' : nd === 'el' ? 'VAR elle oynama için bakıyor...' : 'VAR golden önceki pozisyonu inceliyor...', { k: 'gol', nd, ok: !kotu });
        if (!kotu) return { vr: true, on: nd !== 'ofsayt' ? `GOL GEÇERLİ! VAR baktı, ihlal yok. ${o.ad}!` : iyi ? `GOL GEÇERLİ! Bayrak kalkmıştı, VAR düzeltti: ${o.ad} çizginin gerisinde!` : `GOL GEÇERLİ! VAR baktı, ${o.ad} çizginin gerisindeydi!` }; }
      A.ist.sut--; A.ist.isabet--; A.ist.xg -= sxg; o.su = Math.max(0, (o.su || 1) - 1); A.ist[nd === 'ofsayt' ? 'ofsayt' : 'faul']++; this.mor(A, -2, o, -5); this.mor(D, 2, null, 0);
      const mt2 = iyi ? `GOL İPTAL! Ofsayt bayrağı kalktı ama tekrarda ${o.kisa} çizginin gerisinde. Hakem hatası!` : nd === 'ofsayt' ? (gec ? `GOL İPTAL! Yardımcı hakemin bayrağı havada, ${o.ad} ofsaytta.` : `GOL İPTAL! ${o.ad} ofsaytta.`) : nd === 'el' ? (gec ? `GOL İPTAL! Yardımcı hakem uyardı: top ${ek(o.kisa, 'in')} eline çarptı.` : `GOL İPTAL! Top ${ek(o.kisa, 'in')} eline çarptı.`) : rk ? (gec ? `GOL İPTAL! Yardımcı hakem faulü gördü: ${it.kisa}, ${ek(rk.kisa, 'i')} itmiş.` : `GOL İPTAL! ${it.kisa}, ${ek(rk.kisa, 'i')} itmiş.`) : 'GOL İPTAL! Hücum faulü.';
      this.kayit('iptal', o, mt2, { nd, vr: ekran, hata: iyi }); adim('iptal', o, x, y, mt2, { nd, vr: ekran, hata: iyi }); itiraz(t, iyi ? 16 : 7, x, y); dur('serbest', 1 - t, { x: kis(100 - x, 5, 50), y: kis(100 - y, 6, 94) }); return { ip: true }; };
    /* Kart: ikinci sarı kırmızıdır. Kaleci atılırsa kulübeden kaleci girer, yoksa saha oyuncusu kaleye geçer */
    const kartVer = (d, kart, px, py, metin, e) => { const T = this.tk[d.t], R = this.tk[1 - d.t]; if (d.kirmizi) return;
      if (kart === 's') { d.sari++; T.ist.sari++; d.mor -= 3; if (d.sari === 2) kart = 'k2'; else { onem = Math.max(onem, e && e.itiraz ? 2 : 1); this.kayit('sari', d, metin || `${d.ad} sarı kart gördü.`, e); adim('kart', d, px, py, metin || `Sarı kart: ${d.kisa}.`, { kart: 's', ...e }); } }
      if (kart[0] === 'k') { d.kirmizi = true; d.sahada = false; T.ist.kirmizi++; T.ilk[T.ilk.indexOf(d.i)] = -1; this.kimyaKur(T); this.puan(d, -1.4); this.mor(T, -4, null, 0); this.mor(R, 3, null, 0); onem = Math.max(onem, 2); this.ekSn += 40;
        const mt = kart === 'k2' ? `${d.ad} ikinci sarıdan oyun dışı!` : metin || `KIRMIZI KART! ${d.ad} oyundan atıldı!`; this.kayit('kirmizi', d, mt, e); adim('kart', d, px, py, mt, { kart: 'k', ...e });
        if (T.ilk[0] < 0) { const y = (T.yz || T.oto /* sonuca gidildi, değişikliği yardımcı yapar */) && T.deg < this.hak ? T.L.filter(q => q.mv[0] === 'KL' && !q.sahada && !q.cikti && !q.kirmizi && !q.sakat).sort((p, q) => q.ov - p.ov)[0] : null; const cik = this.enIyi(T, (q, s) => s.x - q.ov);
          if (y && cik) { const kk = T.ilk.indexOf(cik.i); this.degistir(T, kk, y.i); T.ilk[0] = y.i; T.ilk[kk] = -1; } else if (cik) { T.ilk[T.ilk.indexOf(cik.i)] = -1; T.ilk[0] = cik.i; } } } };
    /* İtiraz: kararı sindiremeyen oyuncu sarı görür. Huyu, morali, skor belirler; 2023'ten beri hakemler iki kat sert */
    const hd = q => q.yt ? q.yt.hd : 1, itiraz = (n, p, px, py) => { const T = this.tk[n]; let e = null, v = 0; for (const [q, k] of this.sahadakiler(T)) { const z = this.konum(T, k, n === t ? px : 100 - px, n === t ? py : 100 - py, n === t), ux = n === t ? z.x : 100 - z.x, uy = n === t ? z.y : 100 - z.y, w = hd(q) / (1 + (Math.hypot((ux - px) * 1.05, (uy - py) * .68) / 18) ** 2) * (k ? 1 : .5) * (q.sari ? .5 : 1) * Math.exp((52 - q.mor) * .02) * (.2 + this.r()); if (w > v) { v = w; e = q; } }
      if (e && this.r() < p * .01 * HAKEM.itr * (this.yl > 2022 ? 2 : 1) * (T.gol < this.tk[1 - n].gol ? 1.35 : .9) * (this.derbi ? 1.3 : 1)) kartVer(e, 's', px, py, this.sec([`${e.ad} hakeme itirazdan sarı kart gördü.`, `${e.ad} hakemin üstüne yürüdü, itirazdan sarı kart!`]), { itiraz: true }); };
    /* Kavga: gerçekte de neredeyse yalnızca derbilerde, sert bir müdahalenin ardından çıkar. Hakem çoğunlukla takım başına en çok bir kişiyi atar (faulün kartı kırmızıysa o sayılır), ikincisi çok nadirdir.
       HAKEM.kkr: faulü yapanın, faule uğrayanın, araya girenin kırmızı görmesi, takımdan biri atılmışken ikincinin de atılması, araya girenin sarı görmesi */
    const kavga = (d, o, px, py) => { onem = Math.max(onem, 2); this.sn += 70; this.ekSn += 110; adim('kavga', d, px, py, this.sec([`${o.kisa} ile ${d.kisa} birbirine girdi, saha karıştı!`, 'Ortalık karıştı! İki takımın oyuncuları birbirini itiyor!']), { karsi: o });
      const kir = [], sari = [], KK = HAKEM.kkr;
      for (const [T, b, p] of [[D, d, KK[0]], [A, o, KK[1]]]) { let e = null, v = 0, at = +b.kirmizi; if (!at && this.r() < p) { kir.push(b); at = 1; } for (const [q, k] of this.sahadakiler(T)) if (k && q !== d && q !== o) { const z = T === A ? this.konum(T, k, px, py, true) : this.konum(T, k, 100 - px, 100 - py, false), ux = T === A ? z.x : 100 - z.x, uy = T === A ? z.y : 100 - z.y, w = hd(q) * (.3 + this.r()) / (1 + (Math.hypot((ux - px) * 1.05, (uy - py) * .68) / 14) ** 2); if (w > v) { v = w; e = q; } } if (e && this.r() < (at ? KK[3] : KK[2])) { kir.push(e); at++; } else if (e && !(at && e.sari) && this.r() < KK[4]) sari.push(e); }
      if (!kir.length && !sari.length) sari.push(...[d, o].filter(q => !q.sari && !q.kirmizi)); for (const q of sari) kartVer(q, 's', px, py, `${q.ad} kavgada sarı kart gördü.`, { kavga: true }); for (const q of kir) if (this.sahadakiler(this.tk[q.t]).length > 8) kartVer(q, 'k', px, py, `KIRMIZI KART! ${q.ad} kavgadan sonra atıldı!`, { kavga: true }); };
    const faul = (d, o, px, py) => { const H = HAKEM, ceza = px > 84.5 && Math.abs(py - 50) < 29, z = ceza ? this.r() : 1, kac = z < H.pk[this.vr ? 1 : 0], ekran = ceza && this.vr && !kac && z < H.pk[1] + H.pv, sil = ceza && this.vr && z > 1 - H.ps;
      if (kac) { this.sn += 3; onem = Math.max(onem, 2); adim('faul', d, px, py, `${o.kisa} ceza sahasında düştü, hakem devam dedi! Tekrarda temas görünüyor.`, { devam: true }); this.kayit('devam', o, `${o.ad} ceza sahasında düştü, hakem penaltı vermedi. Tekrarda temas görünüyor.`, { hata: true }); itiraz(t, 14, px, py); return ver(d, px, py); }
      D.ist.faul++; this.sn += 20; this.ekSn += 12; this.puan(d, -.05); let kart = '';
      const srt = [.7, 1, 1.55][D.sert], sr = (d.sari ? 1 + (srt - 1) * KRT.cek.sr : srt) * (this.derbi ? 1.12 : 1), gr = 100 - d.kond - KRT.es, gd = D.gol < A.gol ? KRT.geri : KRT.on; /* yorulan savunmacı topa geç kalır, geride olan takım daha sert girer */ if (this.r() < Math.min(.9, (KRT.dog * sr + (bire ? ceza ? .12 : .65 : 0)) * Math.exp(gr * KRT.k) * gd)) kart = 'k'; else if (this.r() < Math.exp(gr * KRT.s) * gd * (.145 + (ceza ? .12 : 0) + (px > 65 ? .05 : 0)) * sr * (d.sari ? KRT.cek.sari * Math.exp(gr * KRT.cek.yor) : 1)) kart = 's';
      adim('faul', d, px, py, ekran ? `${o.kisa} ceza sahasında düştü, hakem devam dedi.` : ceza ? `${d.kisa}, ${ek(o.kisa, 'i')} ceza sahasında düşürdü!` : bire ? `${d.kisa}, kaleye giden ${ek(o.kisa, 'i')} düşürdü!` : secA([`${d.kisa} faul yaptı.`, `${o.kisa} yerde, faul.`, `Hakem ${ek(d.kisa, 'in')} müdahalesini faul sayıyor.`], d), ekran ? { devam: true } : undefined);
      if (ekran || sil) { const s = 60 + this.r() * 60; this.sn += s; this.ekSn += s; adim('var', d, px, py, ekran ? 'VAR penaltı için uyardı, hakem ekrana gidiyor...' : 'VAR penaltı kararını inceliyor...', { k: 'pen', ok: ekran }); }
      if (sil) { onem = Math.max(onem, 2); D.ist.faul--; const mt = `PENALTI İPTAL! ${d.kisa} topa oynamış, temas yok.`; this.kayit('iptal', o, mt, { nd: 'pen', vr: true }); adim('iptal', o, px, py, mt, { nd: 'pen', vr: true }); itiraz(t, 7, px, py); return dur('aut', 1 - t); }
      if (kart) { kartVer(d, kart, px, py); if (this.r() < H.kvg[kart === 's' ? 0 : 1] * (this.derbi ? 1 : H.kvg[2])) kavga(d, o, px, py); }
      itiraz(D === this.tk[0] ? 0 : 1, ceza ? 6 : kart ? 1.8 : .45, px, py);
      if (this.r() < .012 * sr) { this.sakatla(o); onem = Math.max(onem, 1); }
      if (ceza) { onem = Math.max(onem, 2); dur('penalti', t); } else dur('serbest', t, { x: px, y: py });
    };
    /* şut: u = kaleye uzaklık (m) */
    /* stil yalnızca anlatım ve görüntü içindir, gol olasılığını değiştirmez */
    /* Rakibi kendi yarısına hapseden takım her topta vuramaz: savunma kalabalıklaşır, şut yolu kapanır. Kapanmayan şut da daha seçilmiş olur, gol sayısı değişmez */
    const bsk = kis((A.ist.sut - 3) / Math.max(12, this.sn / 60) * 90 - SECIM.es, 0, 30);
    const sut = (o, tip, stil) => {
      if ((tip === 'ayak' || tip === 'kafa') && stil !== 'bos' && stil !== 'ortasaha' && !bire) {   // çok vuran golcüye savunma ayrıca kapanır
        const [d, m] = yakin(x, y, gcn), ic = tip === 'ayak' && !stil && x > 84.3 && d && m < 6 ? kis(OLAY.son + (this.ef(d, 4) - this.us(o, 'c', 3)) * .007, .03, .5) : 0; if (d && d !== this.kaleci(D) && this.r() < Math.max(ic, Math.min(SECIM.en, bsk * SECIM.k), kis(((o.su || 0) - 1) * SECIM.o, 0, .75))) { A.tac.kap = (A.tac.kap || 0) + 1; this.puan(d, .03); this.sn += 2; onem = Math.max(onem, 1);
          adim('kap', d, kis(x + (this.r() - .3) * 3, 60, 98), kis(y + this.n() * 2, 4, 96), this.sec(tip === 'kafa' ? [`${d.kisa} herkesten önce yükseldi.`, `${d.kisa} topu uzaklaştırdı.`] : [`${d.kisa} vurdurmadı!`, `${ek(o.kisa, 'in')} önünü ${d.kisa} kapattı.`, `${d.kisa} son anda ayağını koydu!`]));
          /* Baskı arttıkça savunma kalabalıklaşır: kapanan top kornere çıkmaktan çok bir arkadaşında kalır */
          if (this.r() < .32 * kis(1 - bsk * .12, .2, 1)) return dur('korner', t); return ver(d, x, y); } }
      const kafa = tip === 'kafa', dx = (100 - x) * 1.05, dy = (y - 50) * .68, u = Math.hypot(dx, dy), ac_ = (a, b) => kis(Math.atan2(7.3 * a, a * a + b * b - 13), .05, 1.6), aci = ac_(dx, dy), akr = stil === 'rovesata', ort_ = stil === 'ortasaha', oli = stil === 'olimpik';
      const [d, m, kl] = yakin(x, y, gcn); let xg = tip === 'penalti' ? .758 : tip === 'frikik' ? kis(.09 - Math.abs(u - 19) * .003, .025, .09) : oli ? .22 : ort_ ? .015 : oran(kafa ? ORAN.kafa : ORAN.ayak, u) * SAV.xg * kis(.3 + .78 * aci / ac_(u, 0), .3, 1.08) * (akr ? .8 : 1) * (m < 2.5 ? .8 : m < 4.5 ? .92 : 1.06) * (1.12 - kl * .06) * (1 + eksikD * .12); if (tip !== 'penalti' && tip !== 'frikik' && !ort_ && !oli) xg *= this.gk * Math.exp((Math.min(D.yor, 45) - OLAY.yor[0]) * OLAY.yor[1]) * (A.gol - D.gol > 2 ? .72 : A.gol - D.gol > 1 ? .9 : 1) * this.taktik(A, D) * (D.mark === o.i ? .88 : 1); if (tip === 'ayak' || tip === 'kafa') xg *= 1 + bsk * SECIM.x; if (!bire && d && m < 6 && (tip === 'ayak' || tip === 'kafa')) xg *= Math.exp((75 - this.ef(d, 4)) * ROL.blk); if (D.mark === o.i && !bire && (tip === 'ayak' || tip === 'kafa')) xg *= 1 - this.tutma(D) * .4; xg = kis(xg, .004, .8); const bosK = stil === 'bos'; /* Kaleci geçildi, kale boş: iş topu yuvarlamaktır. Kaçırma payı vuruşu iyi olanda yok denecek kadar azdır (yorgunluk az etkiler), açı daraldıkça ve ayak kötüleştikçe artar */ const bosKac = bosK ? kis(.0025 * Math.exp((75 - o.oz[1] * .7 - this.ef(o, 1) * .3) * .2) * kis(.9 / aci, .6, 3), 0, .08) : 0; if (bosK) xg = 1 - bosKac;
      if (tip === 'ayak' && !stil && bire && u > 8 && this.r() < kis(.085 + (this.us(o, 'c', 3) - 75) * .004, .02, .2)) stil = 'asirtma';   /* kaleci açıldı, üstünden aşırtır */
      const K = this.kaleci(D), k = K ? this.kalGuc(K) : 20, v = kafa ? this.us(o, 'k', 5) : tip === 'frikik' || oli ? this.us(o, 'f', 2) : akr ? this.us(o, 'r', 3) : stil === 'vole' && u < 18 ? this.ef(o, 1) * .7 + this.us(o, 'c', 3) * .3 : u > 20 && tip === 'ayak' ? this.us(o, 'u', 1) : this.ef(o, 1) + (tip === 'penalti' ? Math.min(8, o.oz[6] || 0) : 0);
      /* Karşı karşıya: sonucu forvetin bitiriciliği ve kalecinin gücü belirler */
      const kk = bire && tip === 'ayak' && !bosK, bv = kk ? v * .8 + this.us(o, 'c', 3) * .2 : 0; if (kk) xg = kis(.41 - (u - 11) * .014, .13, .52) * kis(Math.sqrt(this.taktik(A, D)), .5, 1.25);
      const pg = kk ? kis(ROL.bit[0] * xg / .38 + (bv - 76 - dz) * ROL.bit[1] - (k - 78 - dz) * ROL.kl[1], .07, .82) : bosK ? 1 - bosKac : tip === 'penalti' ? kis(.72 + (v - 74) * .0045 + (o.mor - 55) * .001 - (k - 74) * .005, .42, .93) : kis(xg * Math.exp((v - 80) * (tip === 'frikik' ? .05 : ort_ || oli ? .045 : akr ? .035 : kafa ? .026 : u > 20 ? .022 : ROL.su) - (k - 80) * ROL.kl[0]), .002, .9);
      A.ist.sut++; A.ist.xg += xg; sxg = xg; if (tip !== 'penalti') { o.su = (o.su || 0) + 1; if (D.mark === o.i) this.mrk(D, 2); } onem = Math.max(onem, xg > .08 || tip === 'penalti' || tip === 'frikik' ? 2 : 1); this.sn += 3; if (sonPas && sonPas !== o) this.puan(sonPas, NOT.sut);
      if (tip !== 'penalti') adim('sut', o, x, y, tip === 'frikik' ? `${o.kisa} frikiği kaleye gönderiyor...` : oli ? `${o.kisa} doğrudan kaleye kesti!` : ort_ ? `${o.kisa} kalecinin önde olduğunu gördü, ORTA SAHADAN vuruyor!` : stil === 'rovesata' ? this.sec([`${o.kisa} röveşata deniyor!`, `${o.kisa} sırtını döndü, RÖVEŞATA!`]) : stil === 'vole' ? this.sec([`${o.kisa} gelişine vurdu, vole!`, `${ek(o.kisa, 'den')} yarım vole!`]) : stil === 'ucankafa' ? `${o.kisa} balıklama daldı, uçan kafa!` : bosK ? `Kale boş! ${o.kisa} vuruyor...` : stil === 'asirtma' ? `${o.kisa} kalecinin üstünden aşırtıyor...` : kafa ? this.sec([`${o.kisa} yükseliyor, kafa vuruşu!`, `${o.kisa} kafayı vurdu!`]) : bire ? `${o.kisa} kaleciyle karşı karşıya...` : u > 22 && (100 - x) * 1.05 > 20 ? this.sec([`${o.kisa} uzaktan deniyor!`, `${o.kisa} çok uzaktan vurdu!`]) : this.sec([`${o.kisa} vuruyor!`, `${o.kisa} şutunu çekti!`, `Şut! ${o.kisa}!`]), { vurus: true, stil });
      else adim('sut', o, 89.5, 50, `${o.kisa} topun başında. Geriliyor ve vuruyor...`, { vurus: true });
      const r = this.r(), ks = K ? K.kisa : 'Kaleci';
      /* Topun kale ağzındaki yeri: çapraz şut çoğunlukla uzak köşeye gider, sapma uzaklıkla artar, iyi vuranda azalır */
      const cap = !kafa && tip === 'ayak' && Math.abs(y - 50) > 9, uzakY = y < 50 ? 1 : -1, yan = this.r() < (cap ? .68 : .5) ? uzakY : -uzakY, sap = kis(Math.exp((76 - v) * .028), .4, 2) * (.8 + u * .06) * (kk ? .6 : 1), hy = 50 + yan * (1 + this.r() * 3.8), hz = bosK ? .1 + this.r() * .4 : stil === 'asirtma' ? 1.2 : .12 + Math.pow(this.r(), 1.5) * 2.1, gl = r < pg, dr = tip !== 'penalti' && !ort_ && !bosK && gl && this.r() < .03, dok = gl && !dr && !kafa && !bosK && !stil && this.r() < OLAY.dok[tip === 'frikik' ? 0 : tip === 'penalti' ? 1 : u > 19 ? 2 : 3], bac = gl && !dr && !dok && !kafa && !bosK && !stil && tip === 'ayak' && u > 4 && u < 15 && !cap && this.r() < OLAY.bac;
      const kurtar = bosK ? 0 : tip === 'penalti' ? .745 : ort_ ? .3 : kk ? kis(.62 + (bv - 76 - dz) * .013, .3, .9) : kis((kafa ? SAV.kt - .03 : tip === 'frikik' ? .22 : SAV.kt) + xg * .35 + (v - 74 - dz * 1.2) * ROL.isb, .12, .72); yk = xg / (xg + (1 - xg) * kurtar);   /* yk: kaleyi bulan böyle bir vuruşu sıradan kaleci ne sıklıkla yer. Kalecinin notu buna göre: zor topu çıkaran çok alır, kolayı yiyen çok kaybeder */
      const pasN = S.filter(q => q.tip === 'pas').length, on2 = S[S.length - 2], nas = on2 && /sekti|Dönen/.test(on2.metin) ? 'sek' : S.slice(-5).filter(q => q.tip === 'calim' && q.o === o).length > 1 ? 'solo' : pasN > 7 ? 'takim' : '';
      if (r < pg) { A.ist.isabet++; return gol(o, tip, oli ? `GOOOL! Kornerden doğrudan! ${o.ad} kimseye değdirmeden ağlara gönderdi!` : ort_ ? `GOOOL! İNANILMAZ! ${ek(o.ad, 'den')} ORTA SAHADAN gol! Kaleci önde yakalandı!` : dok && tip === 'frikik' ? this.sec([`GOOOL! ${ek(o.ad, 'den')} DOKSANA frikik! Kalecinin yapacağı bir şey yoktu!`, `GOOOL! ${o.ad} frikiği tam çatala astı!`]) : dok && u > 19 ? this.sec([`GOOOL! ${o.ad} uzaktan tam DOKSANA!`, `GOOOL! ${ek(o.ad, 'den')} çatala giden bir füze!`]) : bac ? this.sec([`GOOOL! ${o.ad} kalecinin bacak arasından geçirdi!`, `GOOOL! ${o.ad} bacak arasından yuvarladı!`]) : tip === 'penalti' ? `GOOOL! ${o.ad} penaltıdan affetmiyor!` : tip === 'frikik' ? `GOOOL! ${ek(o.ad, 'den')} muhteşem bir frikik!` : stil === 'rovesata' ? `GOOOL! ${ek(o.ad, 'den')} röveşata! Stat yıkılıyor!` : stil === 'vole' ? `GOOOL! ${ek(o.ad, 'den')} müthiş bir vole!` : stil === 'ucankafa' ? `GOOOL! ${ek(o.ad, 'den')} uçan kafa!` : bosK ? `GOOOL! ${o.ad} kaleciyi de geçti, boş kaleye bıraktı!` : stil === 'asirtma' ? `GOOOL! ${o.ad} kalecinin üstünden aşırttı!` : kafa ? S[0].tip === 'korner' && S.length < 5 ? this.sec([`GOOOL! Kornerden kafa! ${o.ad}!`, `GOOOL! ${o.ad} kornerde herkesten yükseğe çıktı!`]) : this.sec([`GOOOL! ${o.ad} kafayla ağları havalandırıyor!`, `GOOOL! ${ek(o.ad, 'in')} kafası içeride!`]) : bire ? this.sec([`GOOOL! ${o.ad} kaleciyi avlıyor!`, `GOOOL! ${o.ad} karşı karşıyada affetmedi!`]) : u > 23 ? `GOOOL! ${ek(o.ad, 'den')} inanılmaz bir uzaktan şut!` : dr ? `GOOOL! ${ek(o.ad, 'in')} şutu direğe çarpıp içeri girdi!` : cap ? (yan === uzakY ? this.sec([`GOOOL! ${o.ad} çaprazdan uzak köşeye bıraktı!`, `GOOOL! ${ek(o.ad, 'den')} çapraz, uzak direğin dibine!`]) : `GOOOL! ${o.ad} yakın köşeden avladı!`) : nas === 'sek' ? this.sec([`GOOOL! ${o.ad} dönen topu tamamladı!`, `GOOOL! ${o.ad} fırsatçı, doğru yerde bekliyordu!`]) : nas === 'solo' ? this.sec([`GOOOL! ${o.ad} önüne geleni geçti ve bitirdi!`, `GOOOL! ${ek(o.ad, 'den')} tek kişilik gösteri!`]) : nas === 'takim' ? this.sec([`GOOOL! ${pasN} pas ve ${o.ad}. Harika takım oyunu!`, `GOOOL! Topu ayaktan ayağa taşıdılar, son dokunuş ${ek(o.ad, 'den')}!`]) : this.sec([`GOOOL! ${o.ad}!`, `GOOOL! ${o.ad} topu köşeye bıraktı!`, `GOOOL! ${o.ad} ağları sarstı!`, `GOOOL! ${o.ad} affetmedi!`, `GOOOL! ${o.ad} kaleciye şans tanımadı!`]), dr ? 50 + yan * 5.1 : dok ? 50 + yan * (4.5 + this.r() * .5) : hy, dok ? 2.02 + this.r() * .25 : bac ? .08 : ort_ ? .5 : hz, dr, { dok, bac, ort: ort_ || undefined }); }
      const z = (r - pg) / (1 - pg), DR = tip === 'penalti' ? .09 : tip === 'frikik' ? .04 : kafa ? .028 : SAV.dr, blk = tip === 'penalti' || kk || bosK || oli ? 0 : ort_ ? .05 : tip === 'frikik' ? OLAY.blk[3] : kafa ? OLAY.blk[2] : u > 17.5 ? OLAY.blk[1] : OLAY.blk[0];
      o.mor = kis(o.mor - (xg > .25 ? 3 : .6), 8, 97); this.puan(o, xg > .3 ? -.12 : .01);
      if (z < kurtar) { A.ist.isabet++; D.ist.kurt++; if (K) { this.puan(K, NOT.kl[0] * yk); K.mor = kis(K.mor + 1.5 + xg * 6, 0, 97); this.mor(D, xg > .3 ? 1.5 : 0, K, 0); }
        const kr = this.r() < .38, sek = !kr && K && this.r() >= .85; adim('kurtaris', K || o, 98.5, kr ? 50 + yan * (2.6 + this.r() * 2.6) : 50 + yan * this.r() * 3.9, xg > .3 ? this.sec([`${ks} inanılmaz çıkardı!`, `${ek(ks, 'den')} müthiş kurtarış!`])   : kr ? `${ks} kornere çeldi.` : sek ? `${ks} çeldi, top ortada!` : this.sec([`${ks} kurtardı.`, `${ks} topa sahip oldu.`, `Top ${ek(ks, 'de')} kalıyor.`]), { z: hz, celdi: kr });
        if (kr) return dur('korner', t); if (!sek) { this.sn += 6; return K ? ver(K, 97, 50) : dur('aut', 1 - t); } if (d !== K && tersMi(d, OLAY.kk.sek)) return kendi(d, 'sek', K);
        const p = this.enIyi(A, (q, s) => (s.x > 55 ? 20 : 0) - (s.m === 'SF' ? (q.gy || 0) * 14 : 0) + this.r() * 30); adim('pas', p, 93, 50 + this.n() * 6, `Top sekti! ${p.kisa} tamamlamaya geliyor!`); x = 93; y = 50 + this.n() * 6; sonPas = null; bire = false; return sut(p, 'ayak'); }
      if (z < kurtar + DR) { const kd = tersMi(K, OLAY.kk.direk), ust = !kd && this.r() < .35, qx = kd ? 97 : 84 + this.r() * 9, qy = 50 + yan * (kd ? 3 : this.r() * 16 - 6), s = kd ? .9 : this.r(); onem = 2; o.mor = kis(o.mor - 1, 8, 97);
        adim('direk', o, 100, ust ? 50 + yan * this.r() * 4.6 : 50 + yan * 5.45, s < .22 ? this.sec(ust ? ['ÜST DİREK! Top dışarı çıktı!', `${o.kisa} üst direğe vurdu, top dışarıda!`] : ['Direğe çarpıp dışarı çıktı!', `DİREK! ${ek(o.kisa, 'in')} şutu direkten dışarı çıktı!`, 'DİREK! Top dışarıda!']) : ust ? this.sec(['ÜST DİREK! Top direkten döndü!', `${o.kisa} üst direği dövdü!`]) : this.sec(['DİREK! Top direkten döndü!', `DİREK! ${o.kisa} ne kadar yaklaştı!`, 'Direk gole izin vermiyor!']), { z: ust ? 2.5 : .3 + this.r() * 1.7, don: s < .22 ? null : t ? [100 - qx, 100 - qy] : [qx, qy] });
        if (kd) return kendi(K, 'direk', K); if (s < .22) { this.sn += 14; return dur('aut', 1 - t); }
        if (s < .4) { const p = this.enIyi(A, (q, w) => (q === o ? tip === 'ayak' || tip === 'kafa' ? -30 : -199 : 0) + (w.x > 60 ? 20 : 0) + this.r() * 30); x = qx; y = qy; adim('pas', p, x, y, `Dönen top ${ek(p.kisa, 'de')}!`); sonPas = null; bire = false; return sut(p, 'ayak'); }
        const [q] = yakin(qx, qy); return ver(q || K || o, qx, qy); }
      if (blk && z < kurtar + DR + blk && d) { this.puan(d, .06); const s = this.r(), brj = tip === 'frikik'; adim('blok', d, Math.min(98, x + (brj ? 8.7 : 4)), brj ? y + (50 - y) * .3 : y, brj ? this.sec(['Barajdan döndü.', 'Frikik baraja çarptı.']) : this.sec([`${d.kisa} araya girdi.`, `${ek(d.kisa, 'den')} döndü.`, `${d.kisa} şutun önüne attı kendini.`]), { brj }); if (s < .35) return dur('korner', t); if (s < .52 && !kafa) return ikinci(kis(x - 4 - this.r() * 6, 68, 88), y + this.n() * 7); return ver(d, x + 3, y); }
      if (d !== K && tip !== 'penalti' && !ort_ && !oli && !bosK && u > 6 && tersMi(d, OLAY.kk.sut)) return kendi(d, 'sut', o);
      const ust = !bosK && this.r() < .42, off = Math.min(bosK ? 1 : 9, Math.abs(this.n()) * sap * 1.25), yakinK = off < 1.1;
      const bcl = benc && benc[0] === o && tip === 'ayak' && this.r() < .3; if (bcl) benc[1].mor = kis(benc[1].mor - 1.5, 8, 97);
      adim('aut', o, 100, ust ? 50 + yan * this.r() * 5.5 : 50 + yan * (5.9 + off), bcl ? this.sec([`Pas vermedi, top dışarıda! ${benc[1].kisa} bomboştu.`, `Top dışarıda. ${benc[1].kisa} pas bekliyordu!`]) : xg > .3 ? this.sec([`${o.kisa} inanılmaz bir gol kaçırdı!`, 'Olacak iş değil! Top dışarıda!']) : yakinK ? (ust ? this.sec(['Az farkla üstten!', 'Üst direği sıyırıp çıktı!']) : this.sec(['Direğin dibinden dışarı!', `${o.kisa} kıl payı kaçırdı!`, cap && yan === uzakY ? 'Uzak direği sıyırıp geçti!' : 'Direği sıyırdı!'])) : ust ? 'Üstten dışarı.' : this.sec(['Top auta gidiyor.', `${ek(o.kisa, 'in')} vuruşu dışarıda.`]), { z: ust ? 2.75 + off * .32 : .15 + this.r() * 1.7, ust, yakin: yakinK }); this.sn += 14; dur('aut', 1 - t);
    };
    /* Kademe: adamını geçen oyuncunun karşısına en yakın ikinci savunmacı çıkar. İyi okuyan yetişir, kötü okuyan seyirci kalır */
    const kademe = (px, py, gec) => { const k = yakin(px, py, gec)[0]; if (!k || k === this.kaleci(D) || this.r() > kis(ROL.kad[0] + (this.ef(k, 4) - 76) * ROL.kad[1] + (this.ef(k, 0) - 74) * .003, .02, .5)) return 0; this.puan(k, .07); adim('kap', k, px, py, this.sec([`${k.kisa} kademeye girdi, topu aldı.`, `Kademede ${k.kisa} var!`, `${k.kisa} açığı kapattı.`]), { kad: true }); ver(k, px, py); return 1; };
    /* Savunmanın arkası ne kadar açık: topa bakan adam ile en iyi stoper birlikte. 1 sıradan, iyi savunma azaltır */
    const arka = d => { const f = q => q ? this.ef(q, 4) * .65 + this.ef(q, 0) * .35 : 60, b = this.enIyi(D, (q, s) => s.m === 'STP' ? f(q) - (cek && cek.i === q.i ? 99 : 0) : -99); return kis(Math.exp((74 - f(d) * .5 - f(b) * .5) * ROL.arka), .3, 2.2) * ROL.bire * derin * perde; };
    /* Savunmanın önündeki orta saha ara pasının yolunu keser, kontrayı başlamadan durdurur */
    const OP = this.sahadakiler(D).filter(a => /^D?OS$/.test(this.slot(a[0]).m)).map(a => this.ef(a[0], 4)), perde = Math.exp((70 - (OP.length ? OP.reduce((a, v) => a + v, 0) / OP.length : 62)) * KONTRA.perde);
    /* Arkaya sarkmayı pasörün görüşü kadar koşanın hızı ve tekniği de belirler */
    const kosan = q => Math.exp((this.ef(q, 0) * .5 + this.ef(q, 3) * .5 - 77) * KONTRA.kosan), gorus = g => kis(1 + (g - 76) * KONTRA.gorus, .4, 1.8);
    /* Arkaya sarkan topu kalenin 8-14 metre önüne taşır, hızlı savunmacı bazen yetişir. 1: top gitti */
    /* Fizik üstünlüğü, o karşılaşmanın olağan farkına göre. sans: zarı ilerletmeyen küçük bir seçim, yalnızca görüntü ve yazı için */
    const guy = (o, r, k) => kis(this.ef(o, 5) - this.ef(r, 5) - OMUZ.ort[k], -25, 25), sans = n => (Math.imul(this.zar ^ n, 2654435761) >>> 0) / 4294967296, omuzMu = r => Math.abs(this.ef(c, 0) - this.ef(r, 0)) < OMUZ.hiz;
    const kacis = rd => { const u0 = Math.hypot((100 - x) * 1.05, (y - 50) * .68), u1 = 8 + this.r() * 6; if (u0 <= u1 + 2) return 0; const k = u1 / u0; if (rd && x < 83.5 && this.r() < KONTRA.faul * girer(rd, [.7, 1, 1.4][D.sert])) { bire = true; onem = 2; faul(rd, c, x, y); return 1; }
      x = 100 - (100 - x) * k; y = 50 + (y - 50) * k; this.sn += 2; onem = 2;
      if (rd && this.r() < kis(.12 + (this.ef(rd, 0) - this.ef(c, 0)) * .006 - guy(c, rd, 'kac') * OMUZ.kac, .03, .3)) { this.puan(rd, .12); adim('kap', rd, x, y, this.sec([`${rd.kisa} son anda yetişti!`, `${rd.kisa} arkadan koştu, topu söktü!`]), { omuz: c }); ver(rd, x, y); return 1; }
      adim('calim', c, x, y, `${c.kisa} kaleye gidiyor!`, { bire: true, ...(rd && omuzMu(rd) && sans(3) < .6 ? { omuz: rd } : null) }); return 0; };
    /* İkinci top: uzaklaştırılan ya da bloktan dönen top ceza yayına düşer. Orada bekleyen gelişine vurur ya da oyunu yeniden kurar. 1: hücum sürüyor */
    const ikinci = (px, py) => {
      const uzakta = S.length < 6 && (S[0].tip === 'korner' || S[0].tip === 'serbest') ? S[0].o : null, p = this.enIyi(A, (q, s) => (q === uzakta ? -99 : 0) + ({ OS: 12, DOS: 10, OOS: 12, KNT: 11, BEK: 9, SF: 4, STP: 0 }[s.m] || 0) - Math.abs(s.y - py) * .12 + this.r() * 16); if (!p) return dur('aut', 1 - t); x = kis(px, 62, 92); y = kis(py, 12, 88); sonPas = null; bire = false; c = p; this.sn += 2; adim('pas', p, x, y, this.sec([`Dönen top ${ek(p.kisa, 'de')}.`, `İkinci topu ${p.kisa} topladı.`]), { don: true });
      const u = Math.hypot((100 - x) * 1.05, (y - 50) * .68); if (u < 29 && this.r() < kis(.4 + (this.us(p, 'u', 1) - 74) * .012, .12, .75)) return sut(p, 'ayak', this.r() < .6 ? rovMu(p, .5) || 'vole' : undefined); return 1; };
    /* Röveşata yalnızca topu arkasında kalan ve bunu yapabilen oyuncunun aklına gelir. Akrobasisi, cesareti yetmeyen hiç denemez */
    const rovMu = (o, c_) => this.r() < kis(OLAY.rov * c_ * (o.yt ? o.yt.rd : 1) * Math.exp((this.us(o, 'r', 3) - 76) * .07), 0, .45) ? 'rovesata' : null;
    const orta = (o, dt) => { const q0t = S.length ? S[S.length - 1].tip : '';
      /* Ortanın önüne çıkan bek: topa ayağını koyar, korner ya da taç olur; kimi zaman da kapar */
      if (!dt) { const [b, bm] = yakin(x, y); if (b && b !== this.kaleci(D) && bm < 9 && this.r() < kis(ROL.orb[0] + (this.ef(b, 4) - 74) * ROL.orb[1] + (this.ef(b, 0) - this.ef(o, 0)) * .002, .02, .42)) { A.ist.pas++; A.tac.o[0]++; this.sn += 2; this.puan(b, .04); const s = this.r();
        if (s < OLAY.ortaK[x > 82 ? 0 : 1]) { adim('kap', b, x, y, this.sec([`${b.kisa} ortayı kesti, korner.`, `${ek(o.kisa, 'in')} ortası ${ek(b.kisa, 'den')} döndü.`]), { ob: true }); return dur('korner', t); }
        if (s < .8) { adim('kap', b, x, y, `${b.kisa} ortayı taca çeldi.`, { ob: true }); this.sn += 4; return dur('tac', t, { x, y }); }
        adim('kap', b, x, y, this.sec([`${b.kisa} ortaya izin vermedi.`, `${b.kisa} ortanın önüne geçti, topu aldı.`]), { ob: true }); return ver(b, x, y); } }
      const g = this.enIyi(A, (q, s) => q === o ? -99 : this.us(q, 'k', 5) * .55 + (dt ? ORTAD : ORTA)[s.m] - (s.m === 'SF' && !dt ? (q.gy || 0) * KURF.orta : 0) + (!dt && s.m === 'KNT' && (s.y - 50) * (y - 50) < 0 ? ROL.arkd : 0) /* öbür kanat arka direğe gelir */ - (q.su || 0) * MARKAJ * 6 - (D.mark === q.i ? this.tutma(D) * 30 : 0) + this.r() * 46), [d] = yakin(91, 50), K = this.kaleci(D), dh = d ? this.ef(d, 5) * .55 + this.ef(d, 4) * .45 : 60, hv = this.us(g, 'k', 5) - dh, metre = (a, b) => { x = 100 - a / 1.05; y = 50 + this.n() * b; };
      this.sn += 3; A.ist.pas++; if (!dt) A.tac.o[0]++; const p = kis((dt ? KAFA.dt : KAFA.orta) + (this.ef(o, 2) + (dt ? Math.min(8, o.oz[6] || 0) : 0) - 74) * .004 + hv * .004 - (K ? (this.ef(K, 4, 'KL') - 74) * .002 : -.1) + (A.terc === 1 && !dt ? .09 + hv * .004 : 0) - (dt > 37 ? (dt - 30) * .005 : 0), .05, .55);
      if (this.r() < p) { A.ist.pasOk++; if (!dt) { A.tac.o[1]++; A.tac.ob[g.i] = (A.tac.ob[g.i] || 0) + 1; } sonPas = o; bire = false;
        const tc = q0t === 'tac', de = () => tc ? this.sec([`${o.kisa} uzun attı, ${g.kisa} bekliyor...`, `${ek(o.kisa, 'den')} ceza sahasına uzun taç!`]) : this.sec([`${o.kisa} ortaladı...`, `${ek(o.kisa, 'den')} orta, ${g.kisa} bekliyor...`]);
        /* Hedef adam her topa kendisi vurmaz: kaleye uzak ya da sırtı dönükse arkadaşının önüne indirir */
        if (this.r() < ROL.ind * (['SF', 'STP'].includes(this.slot(g).m) ? 1 : .4) * kis(1 + (this.us(g, 'g', 2) - 66) * .02, .4, 1.8)) { const h = this.enIyi(A, (q, s) => q === g || q === o ? -99 : (ROL.gel[s.m] ?? (dt && s.m === 'STP' ? 4 : -99)) - (q.su || 0) * 4 + this.r() * 18);
          if (h) { metre(kis(11 + this.n() * 2.6, 6, 18), 8); adim('orta', g, x, y, de()); A.ist.pas++; A.ist.pasOk++; this.puan(g, .04); sonPas = g; metre(kis(10 + this.n() * 3, 4, 17), 6); adim('pas', h, x, y, `${g.kisa} indirdi, ${h.kisa} geliyor!`); return sut(h, 'ayak', this.r() < .4 ? 'vole' : undefined); } }
        if (this.r() < kis((tc ? .93 : dt ? .8 : .66) + (this.us(g, 'k', 5) - 76) * .012, .15, .95)) { const mt = kis(8 + this.n() * 2.7, 2.8, 16); metre(mt, 5.4); adim('orta', g, x, y, de()); return sut(g, 'kafa', mt < 8 && this.r() < .05 ? 'ucankafa' : 'kafa'); }
        const rv = rovMu(g, 1), s = this.r(); if (rv) { metre(kis(11.5 + this.n() * 3, 5, 18), 6); adim('orta', g, x, y, de()); return sut(g, 'ayak', rv); }
        if (s < .52 || tc || dt > 37) { metre(kis(10.5 + this.n() * 3.4, 3.5, 19), 6.5); adim('orta', g, x, y, de()); return sut(g, 'ayak', 'vole'); }
        metre(kis(dt ? 8 + this.n() * 3 : 9.6 + this.n() * 3.2, 2.4, 17), 5); adim('pas', g, x, y, this.sec([`${o.kisa} yerden çevirdi, ${g.kisa} geliyor!`, `${o.kisa} geriye çıkardı, ${ek(g.kisa, 'de')}!`])); return sut(g, 'ayak'); }
      if (K && this.r() < kis(.17 + (this.ef(K, 4, 'KL') - 74) * .006, .06, .34)) { adim('orta', K, 95, 50 + this.n() * 3, `${K.kisa} çıktı, ortayı aldı.`); this.puan(K, .03); return ver(K, 95, 50); }
      if (!d) { adim('orta', g, 90, 50, 'Top uzaklaştırıldı.'); return dur('aut', 1 - t); }
      if (tersMi(d, dt ? OLAY.kk.dt : OLAY.kk.orta)) return kendi(d, this.r() < (dt ? .85 : .35) ? 'kafa' : 'ayak', o);
      this.puan(d, .035); const kose = this.r() < OLAY.kose, h = !kose && this.r() < OLAY.iki, px = h ? 72 + this.r() * 12 : 58 + this.r() * 18, py = kis(50 + this.n() * 15, 8, 92), ax = 90 + this.r() * 4, ay = 50 + this.n() * 5;
      adim('orta', d, ax, ay, kose ? `${d.kisa} kornere attı.` : this.sec([`${d.kisa} kafayla uzaklaştırdı.`, `${d.kisa} uzaklaştırıyor.`]), { uzak: kose ? [100.8, ay < 50 ? 30 - this.r() * 14 : 70 + this.r() * 14] : [px, py] }); if (kose) return dur('korner', t); if (h) return ikinci(px, py);
      const q = this.enIyi(D, (q, s) => (q === d ? -30 : 0) - Math.abs(s.x + 6 - (100 - px)) * .6 - Math.abs(s.y - (100 - py)) * .4 + this.r() * 10) || d; return ver(q, px, py); };
    /* Köşe ve yandan serbest vuruş: iki kenarın ayrı kullananı olur, bütün asistler tek ayakta toplanmaz. Kullananın ceza sahasında bırakacağı boşluk ayağından düşülür: en iyi kafacı ya da golcü, ancak başka yeten ayak yoksa köşeye gider */
    const kosec = y => { const Q = say(this.sahadakiler(A)), teh = (q, s) => this.us(q, 'k', 5) * .55 + ORTAD[s.m] + Math.max(0, this.ef(q, 1) - 74) * .35, ort = Q.reduce((a, [q, k]) => a + teh(q, DIZ[A.diz][k]), 0) / (Q.length || 1), f = (q, s) => this.ef(q, 2) + this.us(q, 'f', 2) * .5 - Math.max(0, teh(q, s) - ort) * 1.1, bir = this.enIyi(A, f), iki = this.enIyi(A, (q, s) => q === bir ? -999 : f(q, s)); return (y > 50) === (A.guc * 10 % 2 < 1) ? bir : iki || bir; };
    // ---- başlangıç
    if (b0) {
      if (b0.tur === 'santra') { x = 50; y = 50; c = this.enIyi(A, (o, s) => s.x + this.r() * 3); adim('santra', c, 50, 50, S.length || this.sn % 2700 ? '' : 'Santra yapıldı.'); }
      else if (b0.tur === 'aut') { x = 6; y = 50; c = this.kaleci(A) || this.enIyi(A, (o, s) => -s.x); this.sn += 8; adim('kale', c, x, y); }
      else if (b0.tur === 'tac') { x = b0.x; y = b0.y < 50 ? 1 : 99; this.sn += 9; c = this.enIyi(A, (o, s) => ({ BEK: 22, KNT: 10, SF: -20, STP: -14 }[s.m] || 0) - Math.abs(s.x + (x - 50) * .5 - x) - Math.abs(s.y - y) * .6); adim('tac', c, x, y); }
      else if (b0.tur === 'korner') { A.ist.korner++; this.sn += 20; y = this.r() < .5 ? .5 : 99.5; const o = kosec(y); adim('korner', o, 99.5, y, `Köşe vuruşunu ${o.kisa} kullanıyor.`); onem = 1; if (this.r() < OLAY.oli * Math.exp((this.us(o, 'f', 2) - 80) * .06)) { x = 99.5; sut(o, 'kose', 'olimpik'); } else if (this.r() < OLAY.kisa) { const p = this.enIyi(A, (q, s) => (q === o ? -99 : { KNT: 14, OOS: 10, BEK: 8, OS: 7 }[s.m] || 0) - Math.abs(s.y - y) * .12 + this.r() * 8); x = 87 + this.r() * 6; y = y < 50 ? 9 + this.r() * 8 : 91 - this.r() * 8; A.ist.pas++; A.ist.pasOk++; sonPas = o; c = p; this.sn += 2; adim('pas', p, x, y, `${o.kisa} kısa kullandı, top ${ek(p.kisa, 'de')}.`, { kisa: true }); } else orta(o, true); }
      else if (b0.tur === 'penalti') { const o = this.enIyi(A, q => this.ef(q, 1) + Math.min(8, q.oz[6] || 0) + q.mor * .12); this.sn += 45; this.ekSn += 45; x = 89.5; y = 50; adim('penalti', o, x, y, `PENALTI! ${A.ad} penaltı kazandı. Topun başında ${o.kisa}.`); sut(o, 'penalti'); }
      else { x = b0.x; y = b0.y; const u = Math.hypot((100 - x) * 1.05, (y - 50) * .68); this.sn += 12;
        if (u < 37) { const fo = this.enIyi(A, q => this.us(q, 'f', 2)), vur = Math.abs(y - 50) < 30 - Math.max(0, u - 22) * .5 && this.r() < kis(.93 + (this.us(fo, 'f', 2) - 80) * .012 - Math.max(0, u - 25) * .05, .08, .97), o = vur ? fo : kosec(y); this.sn += 18; onem = 1; adim('serbest', o, x, y, `Tehlikeli yerden serbest vuruş. ${o.kisa} hazırlanıyor.`); if (vur) sut(o, 'frikik'); else orta(o, true); }
        /* Uzak serbest vuruş da ceza sahasına gönderilebilir. Uzun ve kanattan oynayan takım bunu daha çok yapar, mesafe arttıkça top yerini bulmaz */
        else if (this.r() < kis(OLAY.frk[0] - (u - 37) * OLAY.frk[1], 0, 1) * (A.terc === 1 ? 1.2 : 1) * ([.7, 1, 1.25][A.pas] || 1)) { const o = kosec(y); this.sn += 12; adim('serbest', o, x, y, `Serbest vuruş. ${o.kisa} topu ceza sahasına gönderecek.`); orta(o, u); }
        else { c = this.enIyi(A, (o, s) => -Math.abs(s.x + (x - 50) * .5 - x) - Math.abs(s.y - y) * .6); adim('serbest', c, x, y); } }
    } else { c = this.tas; x = this.b.x; y = this.b.y; if (!c || !c.sahada) c = this.enIyi(A, (o, s) => -Math.abs(s.x - x) - Math.abs(s.y - y) * .6); adim('al', c, x, y); }
    /* Kendi kalesinin önünde topu kaptıran savunmanın toparlanacak zamanı yoktur: kapan hızlıysa kaleciyle baş başa kalır */
    const hatali = !b0 && this.hata; this.hata = null;
    if (hatali && c === hatali) { const [r] = yakin(x, y), n0 = S.length; bire = true; onem = 2; if (kacis(r)) return this.hucumSon(S, A, bsn, onem, t); if (S.length === n0) S[n0 - 1].bire = true; S[S.length - 1].kaptir = true; }
    // ---- akış
    for (let n = 0; !bitti && n < 60; n++) {
      this.sn += 2.2 + this.r() * 2.3 - (A.anlayis > 0 ? .25 : 0) + (A.anlayis < 0 ? .4 : 0);
      const q0 = S[S.length - 1], ilk = q0 && DURAN[q0.tip] ? q0.tip : '';   // duran topu kullanan oyuncu topa ikinci kez dokunamaz: ilk hareketi pastır
      if (cek && !bek_--) cek = this.cek = null;
      if (!cek && !ilk && !bire && x > 46 && x < 80 && c.gy > .05 && this.slot(c).m === 'SF' && this.r() < c.gy * KURF.takip) { const q = this.enIyi(D, (q, s) => s.m === 'STP' ? -Math.abs(100 - s.y - y) + (D.mark === c.i ? this.tutGuc(q) : 0) : -999); if (q && this.slot(q).m === 'STP') { cek = this.cek = { t: 1 - t, i: q.i }; bek_ = 2; S[S.length - 1].cek = q; } }
      const m = this.slot(c).m, u = Math.hypot((100 - x) * 1.05, (y - 50) * .68), [d0, md] = yakin(x, y, gcn), mk = D.mark === c.i && x > 50 && this.r() < .65 && this.markci(D), d = mk && mk !== gcn ? mk : d0, tut = D.mark === c.i, baski = Math.min(1.25, kis(1.15 - md / 9, 0, 1) * (1 + (D.pres - 1) * .22) + (tut ? this.tutma(D) * .6 : 0));
      /* Şut kararı: oyuncu kaleyi görüyor mu, uzaklık kendi şutuna uygun mu, üstünde adam var mı */
      let vaz = null; if (!ilk && m !== 'KL' && u < 34) { const ac = kis(Math.atan2(7.3 * (100 - x) * 1.05, ((100 - x) * 1.05) ** 2 + ((y - 50) * .68) ** 2 - 13), .05, 1.6), us = this.us(c, 'u', 1);
        let p = (u < 12 ? SUT.yakin : u < 17 ? SUT.ceza : u < 21 ? SUT.yay : 0) * kis(.35 + ac * 1.3, .3, 1) * kis(1 + (this.ef(c, 1) - 70 - dz) * .005, .6, 1.18) * (1 - baski * .22); if (u >= 21) p = SUT.uzak * Math.exp((us - 74 - dz) * .045 - (u - 21) * SUT.azal) * (1 - baski * .4) * kis(.4 + ac * 2.2, .4, 1.1); if (ac < .2 && u < 21) p *= .4; if (bire) p = 1; const net = u < 16.5 && ac > .33, acik = !net && u < 21 && ac > .24 && baski < .4; if (net) p = Math.max(p, .98 - baski * .07); if (acik) p = Math.max(p, .8 - baski * .5);   // önü açılan oyuncu bekletmeden vurur
        if (bire || this.r() < (net ? kis(p, 0, .98) : acik ? kis(p, 0, .9) : kis(p * SUTROL[m] * (1 + eksikD * .15), 0, .93))) {
          /* Daha iyi durumda bir arkadaşı var mı: zeki oyuncu görür. Ceza sahasının dışındaysa vurmaz, oyunu kurmayı sürdürür. İçerideyse vurmak esastır: ancak arkadaşının yeri belirgin iyiyse ve pasına şutundan çok güveniyorsa çıkarır; bitirici vurur */
          if (u > 5 && u < 26) {
            const kal = (px, py) => kis(Math.atan2(7.3 * (100 - px) * 1.05, ((100 - px) * 1.05) ** 2 + ((py - 50) * .68) ** 2 - 13), .02, 1.6) * Math.exp(-Math.max(0, Math.hypot((100 - px) * 1.05, (py - 50) * .68) - 8) * .05), RK = say(this.sahadakiler(D)).map(q => { const w = this.konum(D, q[1], 100 - x, 100 - y, false); return [100 - w.x, 100 - w.y]; }); let en = null, ek_ = kal(x, y) * (1.42 + (bire ? .8 : 0));
            for (const [o, k] of this.sahadakiler(A)) if (o !== c && k > 0) { const q = this.konum(A, k, x, y, true); q.x = kis(q.x + this.n() * 4 + (kosu(A.diz, this.slot(o).m) ? 5 : 0), 60, 86 + this.r() * 8); q.y = kis(50 + (q.y - 50) * .7 + this.n() * 4, 20, 80); const l = Math.hypot((q.x - x) * 1.05, (q.y - y) * .68), bos = Math.min(...RK.map(r => Math.hypot((r[0] - q.x) * 1.05, (r[1] - q.y) * .68))); if (l < 5 || l > 24 || bos < 2.2 || q.x < x - (bire ? 1 : 5)) continue; const v = kal(q.x, q.y) * kis(.6 + bos * .1, .7, 1.15); if (v > ek_) { ek_ = v; en = [o, q, l, bos]; } }
            if (en) { const zeka = this.us(c, 'g', 2), bencil = kis(.3 + (this.ef(c, 1) - this.ef(c, 2)) * .012 + (c.mor - 62) * .007 + (m === 'SF' ? .08 : 0), 0, .85), [o, q, l, bos] = en, gor_ = this.r() < kis(.5 + (zeka - 72) * .018, .06, .95) * (1 - bencil);
              if (gor_ && u > IKRAM.dis && !bire) vaz = o;
              else if (gor_ && this.r() < kis((ek_ / kal(x, y) - IKRAM.esik) * IKRAM.k - (this.ef(c, 1) - 74) * IKRAM.bit, 0, 1)) { onem = 2; A.ist.pas++; this.sn += 1;
                if (this.r() < kis(.8 - l * .008 + (this.ef(c, 2) - 72) * .008 + bos * .015 - baski * .12, .35, .95)) { A.ist.pasOk++; this.puan(c, .06); const v = c; sonPas = c; c = o; x = q.x; y = q.y; bire = false; adim('pas', c, x, y, this.sec([`${v.kisa} vurmadı, daha müsait ${ek(c.kisa, 'i')} gördü!`, `${v.kisa} bencil davranmadı, top ${ek(c.kisa, 'de')}!`]), { ikram: true }); sut(c, 'ayak'); break; }
                this.puan(c, -.03); const [rd] = yakin(q.x, q.y); if (rd) { adim('kap', rd, q.x, q.y, `${c.kisa} vurmak yerine pas verdi, ${rd.kisa} araya girdi.`, { ikram: true }); this.puan(rd, .04); ver(rd, q.x, q.y); break; } }
              else benc = [c, o]; } }
          /* Kaleciyle karşı karşıya: çalımı iyi olan kaleciyi geçmeyi de dener */
          const K = this.kaleci(D), cu = this.us(c, 'c', 3); if (!vaz && K && bire && u > 5 && u < 19 && ac > .25 && this.r() < kis(.14 + (cu - 72) * .009, .04, .5)) {
            const z = this.r(), pk = kis(.5 + (cu - 78) * .012 + (this.ef(c, 0) - 76) * .004 - (this.kalGuc(K) - 76) * .012, .15, .85), yo = y < 50 ? -1 : 1, x0 = x; onem = 2; x = kis(x + 4 + this.r() * 3, 90, 96); y = kis(50 + (y - 50) * .75 + yo * (4 + this.r() * 5), 32, 68);
            if (z < pk) { this.puan(c, .15); adim('calim', c, x, y, this.sec([`${c.kisa} KALECİYİ DE GEÇTİ!`, `${c.kisa} kaleciyi çalımladı, kale boş!`]), { kc: true }); this.sn += 2; sut(c, 'ayak', 'bos'); break; }
            if (z > .97 && x0 > 85) { faul(K, c, Math.max(x0, 86), y); break; }
            this.puan(K, .2); D.ist.kurt++; adim('kap', K, x, y, this.sec([`${K.kisa} ayaklara kapandı, topu aldı!`, `${K.kisa} çalımı yemedi!`]), { kk: true }); ver(K, x, y); break; }
          if (!vaz) { if (sut(c, 'ayak')) continue; break; } } }
      if (!ilk && m !== 'KL' && x > 34 && x < 59 && this.r() < OLAY.os * Math.exp((this.us(c, 'u', 1) - 74) * .07) * kis((this.us(c, 'g', 2) - 58) / 18, .2, 1.8) * (1 - baski * .6)) { sut(c, 'ayak', 'ortasaha'); break; }
      /* Kontra: topu kazanan takım, öne çıkmış savunma yerine dönmeden arkasına oynar. Görmek pas ustasının, yetişmek hızlı forvetin, karşılamak geride kalan savunmacının işidir */
      if (!ilk && !b0 && !bire && n < 4 && m !== 'KL' && x > 26 && x < 66) { const L = this.sahadakiler(D).filter(a => this.slot(a[0]).m === 'STP').map(a => this.konum(D, a[1], 100 - this.b.x, 100 - this.b.y, true).x), yer = L.length ? L.reduce((a, v) => a + v, 0) / L.length : 16;
        if (this.r() < KONTRA.p * derin * perde * kis((yer - 14) / 14, .15, 1.5) * Math.exp(-n * .3 + acA(D.anlayis, this.yuk(D)) * .25 + (this.us(c, 'g', 2) - 74) * .035) * (1 - Math.min(1, baski) * .4)) {
          const k = this.enIyi(A, (q, s) => q === c ? -99 : ({ SF: 8, KNT: 11, OOS: 7, OS: 5 }[s.m] ?? -99) + (this.ef(q, 0) - 76) * .3 - (q.gy || 0) * 9 - (q.su || 0) * 2 + this.r() * 14), ky = k ? kis(50 + (this.slot(k).y - 50) * .55 + this.n() * 5, 22, 78) : 50, r = this.enIyi(D, (q, s) => ({ STP: 8, BEK: 2 }[s.m] ?? -99) - Math.abs(100 - s.y - ky) * .25);
          if (k && r) { A.ist.pas++; this.sn += 1.5; const kx = 70 + this.r() * 8;
            if (this.r() < kis(KONTRA.ok + (this.ef(c, 2) - 72) * .014 + (this.ef(k, 0) - this.ef(r, 0)) * .009 - (this.ef(r, 4) - 76) * .005 - (D.mark === k.i ? this.tutma(D) * .3 : 0), .08, .85)) {
              A.ist.pasOk++; this.puan(c, .05); sonPas = c; c = k; x = kx; y = ky; gcn = null; bire = true; adim('pas', c, x, y, secA([`Kontra! ${sonPas.kisa} boşluğa attı, ${c.kisa} savunmanın arkasında!`, `${sonPas.kisa} hızlı çıktı, ${c.kisa} tek başına kaçtı!`], c), { bire, kilit: true, kontra: true }); if (kacis(r)) break; continue; }
            this.puan(c, -.02); if (this.r() < .16) { A.ist.ofsayt++; this.sn += 14; onem = Math.max(onem, this.r() < .5 ? 2 : 1); adim('ofsayt', k, kx, ky, `${k.kisa} ofsaytta.`, { of: .15 + this.r() * 1.9 }); dur('serbest', 1 - t, { x: kis(100 - kx, 5, 50), y: 100 - ky }); break; }
            this.puan(r, .04); adim('kap', r, kx, ky, secA([`${r.kisa} kontrayı kesti.`, `${r.kisa} arkaya atılan topa yetişti.`], r)); ver(r, kx, ky); break; } } }
      /* Uzun taç: yalnızca kolu güçlü olan ceza sahasına kadar atar, ötekiler yakındaki arkadaşına verir */
      if (ilk === 'tac' && x > 74 && this.r() < kis(OLAY.utac + (this.ef(c, 5) - 70) * .014, .03, .6)) { if (orta(c, true)) continue; break; }
      if (ilk !== 'tac' && m !== 'KL' && x > 76 && Math.abs(y - 50) > 24 && this.r() < OLAY.ortaP + (A.pas - 1) * .08 + [0, .28, -.17][A.terc] || ilk !== 'tac' && m !== 'KL' && x > 66 && x <= 76 && Math.abs(y - 50) > OLAY.ortaY && this.r() < OLAY.ortaE * [1, 1.6, .5][A.terc]) { if (orta(c)) continue; break; }
      if (!ilk && d && this.r() < OLAY.faul * (x > 84.3 && Math.abs(y - 50) < 29.6 ? vaz ? 1 : OLAY.pen /* topu hemen çıkaran düşürülmez */ : x > 62 && Math.abs(y - 50) > 20 ? OLAY.kan : 1) * (1 + baski * 2) * girer(d, [.75, 1, 1.4][D.sert])) { faul(d, c, x, y); break; }
      /* Kendi kalesinin önünde sıkışan savunmacı riske girmez, topu uzaklaştırır. Ayağı iyi olan daha çok oynayarak çıkar */
      if (ilk !== 'tac' && x < 19 && m !== 'KL' && this.r() < kis(OLAY.uzk[0] + baski * OLAY.uzk[1] - (this.us(c, 'g', 2) - 70) * .008, .04, .8)) { const px = 38 + this.r() * 26, py = y + this.n() * 18; A.ist.pas++; this.sn += 1.5;
        if (py < 1 || py > 99) { adim('tac', c, px, py < 50 ? 0 : 100, `${c.kisa} uzaklaştırdı.`); dur('tac', 1 - t, { x: 100 - px, y: py < 50 ? 100 : 0 }); break; }
        if (this.r() < .34) { A.ist.pasOk++; c = this.enIyi(A, (o, s) => (o === c ? -60 : 0) - Math.abs(s.x - px) * .7 - Math.abs(s.y - py) * .4 + this.r() * 12); sonPas = null; x = px; y = py; adim('pas', c, x, y, ''); continue; }
        const [k] = yakin(px, py); if (k) { adim('kap', k, px, py, ''); ver(k, px, py); break; } }
      /* Savunmadan uzun top: orta saha atlanır. Topun yerine gitmesi atanın pasına, topu indirmek forvetin fiziğine ve kafasına, arkaya kaçmak hızına, zekâsına ve tecrübesine bağlıdır; karşısındaki stoper aynı özelliklerle direnir */
      if (ilk !== 'tac' && ilk !== 'santra' && x < 46 && (m === 'KL' || m === 'STP' || m === 'BEK' || m === 'DOS') && this.r() < ROL.uzun[A.pas]) {
        const F = this.sahadakiler(A).map(a => a[0]).filter(o => this.slot(o).m === 'SF' && o !== c), R = this.sahadakiler(D).map(a => a[0]).filter(o => this.slot(o).m === 'STP');
        if (F.length && R.length) {
          const f = F.length > 1 && this.r() < F[0].gy - F[1].gy ? F[1] : F.length > 1 && this.r() < F[1].gy - F[0].gy ? F[0] : F[this.r() * F.length | 0], r = R[this.r() * R.length | 0], tec = o => kis((o.yas - 21) * .7, 0, 6), guf = o => this.us(o, 'k', 5) * .45 + this.ef(o, 5) * .55, hf = this.ef(f, 0) - this.ef(r, 0), gf = guf(f) - guf(r) * .75 - this.ef(r, 4) * .25;
          /* Aynı forvete üst üste uzun top gelince savunma onu bekler (bek: son yarım saatte ona atılanlar). Boşta stoper ya da ön libero varsa ikinci adam olarak kademeye girer; iki forvete karşı iki stoperin boşta adamı yoktur. Her ikili mücadele forveti yorar */
          const uz = (A.uzn ??= {})[f.i] || [0, 0], bek = uz[1] * Math.exp((uz[0] - this.sn) / ROL.uz.sure), bos = this.sahadakiler(D).map(a => a[0]).filter(o => o !== r && ['STP', 'DOS'].includes(this.slot(o).m)), iki = bos.length >= F.length ? bos.reduce((e, o) => !e || this.ef(o, 4) > this.ef(e, 4) ? o : e, null) : null, onl = (1 - Math.exp(-bek * ROL.uz.oku)) * (iki ? kis(ROL.uz.iki + (this.ef(iki, 4) * .7 + this.ef(iki, 0) * .3 - 74) * .012, .3, .9) : ROL.uz.tek);
          A.uzn[f.i] = [this.sn, bek + 1]; f.kond = Math.max(15, f.kond - ROL.uz.yor);
          A.ist.pas++; const arkaya = this.r() < 1 / (1 + Math.exp((gf - hf) / 12 + .5 - acA(D.anlayis, this.yuk(D)) * .3)); let tut = this.r() < kis(.74 + (this.ef(c, 2) - 68) * .009 - baski * .12, .35, .94);
          x = arkaya ? 74 + this.r() * 8 : 62 + this.r() * 13; y = kis(50 + this.n() * 11, 22, 78);
          if (tut) tut = this.r() < (1 - onl * (arkaya ? 1 : .7)) * (arkaya ? derin ** 1.5 * kis(ROL.uz.arka * Math.exp(hf * .024 + (this.us(f, 'g', 2) - 70) * .015 + (tec(f) - tec(r)) * .03 + acA(D.anlayis, this.yuk(D)) * .2 - Math.min(0, A.anlayis) * ROL.uz.kon /* kapanan takımın karşısında savunma öne çıkar, arkası boşalır */ - (this.ef(r, 4) - 75) * .022), .01, .35) : kis(ROL.uz.tut + gf * .02 + (tec(f) - tec(r)) * .008, .06, .85));
          if (!tut) { if (arkaya && ilk !== 'kale' && this.r() < .16) { A.ist.ofsayt++; this.sn += 14; onem = Math.max(onem, this.r() < .55 ? 2 : 1); adim('ofsayt', f, x, y, `${f.kisa} ofsaytta.`, { of: .15 + this.r() * 1.9 }); dur('serbest', 1 - t, { x: kis(100 - x, 5, 50), y: 100 - y }); break; }
            /* Karşılanan top çoğunlukla orta alana düşer: ikinci topu fiziği ve top kapması iyi olan orta saha toplar */
            if (!arkaya) { const gc = T => { const Q = this.sahadakiler(T).map(a => a[0]).filter(o => ['DOS', 'OS', 'OOS'].includes(this.slot(o).m)); return Q.length ? Q.reduce((a, o) => a + this.ef(o, 5) * .5 + this.ef(o, 4) * .5, 0) / Q.length : 60; }; if (this.r() < kis(ROL.uz.don + (gc(A) - gc(D)) * .008, .08, .55)) { const p = this.enIyi(A, (q, s) => q === c || q === f ? -99 : ({ OS: 12, DOS: 10, OOS: 12, KNT: 6 }[s.m] ?? -20) + this.r() * 14); if (p) { x = 50 + this.r() * 14; y = kis(y + this.n() * 8, 15, 85); c = p; sonPas = null; adim('pas', p, x, y, this.sec([`Dönen top ${ek(p.kisa, 'de')}.`, `İkinci topu ${p.kisa} topladı.`]), { don: true }); continue; } } }
            const k = iki && this.r() < onl * .7 ? iki : r; this.puan(k, .03); adim('kap', k, x, y, this.sec([`${ek(c.kisa, 'in')} uzun topunu ${k.kisa} karşıladı.`, `Uzun top, ${k.kisa} önde.`])); ver(k, x, y); break; }
          A.ist.pasOk++; this.puan(c, .04); this.puan(f, .04); sonPas = c; c = f; bire = arkaya; onem = Math.max(onem, 1);
          adim('pas', c, x, y, arkaya ? this.sec([`${ek(sonPas.kisa, 'den')} savunmanın arkasına uzun top! ${c.kisa} kaçtı!`, `${c.kisa} uzun topa doğru anda koştu!`]) : this.sec([`${ek(sonPas.kisa, 'den')} uzun top, ${c.kisa} indirdi.`, `${c.kisa} stoperi sırtında tuttu, uzun topu aldı.`]), { bire, uzun: true, kilit: arkaya, sirt: arkaya ? null : r });
          if (arkaya) { const u0 = Math.hypot((100 - x) * 1.05, (y - 50) * .68), k = Math.min(1, (9 + this.r() * 6) / u0); x = 100 - (100 - x) * k; y = 50 + (y - 50) * k; this.sn += 2; onem = 2; adim('calim', c, x, y, `${c.kisa} kaleye gidiyor!`, { bire: true }); }
          continue; } }
      /* Kanatta hız: bekinden hızlı olan topu önüne atıp kaçar, yavaş olan hiç denemez */
      if (!ilk && (m === 'KNT' || m === 'BEK') && d && x > 42 && x < 84 && Math.abs(y - 50) > 22) { const hf = this.ef(c, 0) - this.ef(d, 0);
        const fz = guy(c, d, 'kos'), oz = omuzMu(d); if (this.r() < kis((m === 'KNT' ? ROL.kos[0] : .015) + hf * ROL.kos[1], .004, .2)) {
          if (this.r() < kis(.5 + hf * .018 + (this.us(c, 'c', 3) - this.ef(d, 4)) * .006 + fz * OMUZ.kos, .12, .9)) { x = kis(x + 11 + this.r() * 9, 0, 95); y = kis(y + this.n() * 3, 3, 97); this.puan(c, .05); this.puan(d, -.03); this.sn += 1; adim('calim', c, x, y, this.sec(oz && fz > hf ? [`${c.kisa} omuz omuza mücadeleyi kazandı!`, `${c.kisa} ayakta kaldı, kanattan kaçtı!`] : [`${c.kisa} hızıyla ${ek(d.kisa, 'i')} geride bıraktı!`, `${c.kisa} kanattan kaçtı!`]), { kos: true, karsi: d, omuz: oz ? d : null, ...(oz && fz > hf ? { duz: `${c.kisa} kanattan kaçtı!` } : null) }); gcn = d; if (kademe(x, y, d)) break; continue; }
          this.puan(d, .05); adim('kap', d, x + 3, y, oz && fz < -hf ? `${d.kisa} omuz omuza mücadeleyi kazandı.` : `${d.kisa} kaçırmadı, topu aldı.`, { omuz: oz ? c : null, ...(oz && fz < -hf ? { duz: `${d.kisa} kaçırmadı, topu aldı.` } : null) }); ver(d, x + 3, y); break; } }
      /* Sırtı kaleye dönük forvet, üstünde adam varken her topu zorlamaz: arkadan koşan arkadaşının önüne bırakır ya da verkaç yapar. Görmesi oyun görüşüne, topu saklaması fiziğine ve tekniğine, koşanın arkaya sarkması hızına bağlıdır */
      if (!ilk && m === 'SF' && d && !bire && x > 60 && x < 92 && this.r() < (1 - (c.gy || 0) * .8) * kis(ROL.duv[0] + (this.us(c, 'g', 2) - 70) * ROL.duv[1] + (baski - .5) * .15, .05, .6)) {
        const h = this.enIyi(A, (q, s) => q === c ? -99 : (ROL.gel[s.m] ?? -99) - Math.abs(s.y - y) * .08 - (q.su || 0) * 4 + this.r() * 18);
        if (h) { A.ist.pas++; this.sn += 1; if (D.mark === h.i) this.mrk(D, 0);
          if (this.r() < kis(.8 + (this.ef(c, 2) + this.ef(c, 5) + this.ef(c, 3) - 222) * .002 + guy(c, d, 'duv') * OMUZ.duv - baski * .12 - (this.ef(d, 4) - 74) * .004 - (D.mark === h.i ? this.tutma(D) * .3 : 0), .3, .94)) {
            A.ist.pasOk++; this.puan(c, .04); const v = sonPas = c, sl = this.slot(h); c = h; x = kis(x + ROL.duv[2] + this.r() * ROL.duv[3], 64, 91); y = kis(50 + (y - 50) * .6 + (sl.y - 50) * .22 + this.n() * 5, 16, 84); gcn = null;
            bire = x > 74 && this.r() < SAV.ara * arka(d) * Math.exp(-(c.su || 0) * KONTRA.goz) * gorus(this.us(v, 'g', 2)) * kosan(c) * kis(ROL.duv[4] + (this.ef(c, 0) - this.ef(d, 0)) * .009 + (acA(D.anlayis, this.yuk(D)) + (D.pres - 1)) * .035, .04, .6);
            const sy = `${v.kisa} topu sakladı, ${c.kisa} geliyor!`, mt = bire ? secA([`Verkaç! ${c.kisa} savunmanın arkasında!`, `${v.kisa} topuğuyla bıraktı, ${c.kisa} savunmanın arkasında!`], v) : secA([`${v.kisa} sırtı dönük bıraktı, ${c.kisa} geliyor!`, `${v.kisa} indirdi, ${c.kisa} geliyor!`, sy], v); adim('pas', c, x, y, mt, { bire, kilit: bire, sakla: d, ...(mt === sy ? { duz: `${v.kisa} indirdi, ${c.kisa} geliyor!` } : null) });
            if (bire && kacis(d)) break; continue; }
          this.puan(c, -.02); this.puan(d, .04); if (D.mark === h.i) this.mrk(D, 1); const sy = `${d.kisa} sırtına yapıştı, topu söktü.`, mt = secA([`${d.kisa} araya girdi.`, `${d.kisa} forvetin ayağından aldı.`, sy], d); adim('kap', d, x, y, mt, { sakla: c, ...(mt === sy ? { duz: `${d.kisa} forvetin ayağından aldı.` } : null) }); ver(d, x, y); break; } }
      /* Çalım ya da topu boşluğa taşımak. Orta saha çoğunlukla taşır, adam eksiltmek kanadın ve çalımı iyi forvetin işidir; çalım yeteneği ikisinin payını da belirler */
      if (!ilk && m !== 'KL' && x > (m === 'STP' || m === 'BEK' ? 13 : 30) && this.r() < kis(SAV.cal + (this.us(c, 'c', 3) - 71) * .0036 + (x > 60 ? .03 : 0) - (m === 'STP' ? .03 : 0) - (x < 30 ? .02 : 0), .014, .16) + (m === 'SF' && d && !bire ? kis(ROL.sfc[0] + (this.us(c, 'c', 3) - 78) * ROL.sfc[1], .02, .5) : 0)) { const tas = this.r() > kis(ROL.adam[m] * Math.exp((this.us(c, 'c', 3) - 78) * (m === 'KNT' || m === 'OOS' || m === 'SF' ? -.012 : .03)), .03, 1);
        const p = Math.max(.14, 1 / (1 + Math.exp(-((this.us(c, 'c', 3) * 1.25 + this.ef(c, 0) * .25) - (this.ef(d, 4) + this.ef(d, 0) * .5) + guy(c, d, 'cal') * OMUZ.cal) / 11 - .1 - (d.sari ? KRT.cek.gec : 0)))), yakn_ = baski > OMUZ.yak[0] && d === d0, oz = tas && yakn_ && omuzMu(d);
        if (this.r() < p) { const g = 6 + this.r() * 9, y0 = y; x = kis(x + g, 0, Math.abs(y - 50) > 24 ? 95 : Math.max(x + 1, 88 + this.r() * 3)); y = kis(y + (50 - y) * (x > 75 ? .3 : .05) + this.n() * 5, 3, 97); this.puan(c, tas ? NOT.sur : NOT.gec); if (!tas) this.puan(d, -.03); adim('calim', c, x, y, tas ? x > 66 ? this.sec(oz ? [`${c.kisa} omuz omuza mücadeleden topla çıktı.`, `${c.kisa} ayakta kaldı, ilerliyor.`] : [`${c.kisa} topu sürüyor.`, `${c.kisa} boşluğu gördü, ilerliyor.`]) : '' : x > 66 ? this.sec([`${c.kisa}, ${ek(d.kisa, 'i')} geçti!`, `${c.kisa} çalımı attı, ilerliyor.`]) : `${c.kisa} adamını geçti.`, tas ? { tas, omuz: oz ? d : null, ...(oz && x > 66 ? { duz: `${c.kisa} topu sürüyor.` } : null) } : { karsi: d }); if (!tas) gcn = d; if (m === 'KNT' && Math.abs(y0 - 50) > 20 && this.r() < kis(.55 + (this.ef(c, 0) - this.ef(c, 1)) * .02, .1, .92)) S[S.length - 1].y = t ? 100 - (y = kis(y0 + this.n() * 3, 3, 97)) : (y = kis(y0 + this.n() * 3, 3, 97));   // hızlı kanat çizgiye iner, iyi vuran içeri kateder
          if (x > 56) { const k = kademe(x, y, d); if (k) break; }
          if (x > 80 && Math.abs(y - 50) < 26 && this.r() < .3 * arka(d)) S[S.length - 1].bire = bire = true; continue; }
        if (this.r() < .26 * girer(d, [.8, 1, 1.3][D.sert])) { const n0 = S.length; faul(d, c, x, y); if (oz && S[n0] && S[n0].tip === 'faul') S[n0].omuz = c; break; }
        this.puan(c, -.025); this.puan(d, NOT.kap); if (x > 83 && this.r() < .2) { adim('kap', d, x, y, `${d.kisa} kornere attı.`); dur('korner', t); break; } if (Math.abs(y - 50) > 34 && this.r() < .3) { adim('kap', d, x, y, `${d.kisa} topu dışarı attı.`); this.sn += 4; dur('tac', t, { x, y }); break; } adim('kap', d, x, y, oz && guy(c, d, 'cal') < 0 ? `${d.kisa} omuz omuza mücadeleyi kazandı.` : x > 66 ? `${d.kisa} topu temiz aldı.` : `${d.kisa} topu kaptı.`, oz ? { omuz: c, ...(guy(c, d, 'cal') < 0 ? { duz: x > 66 ? `${d.kisa} topu temiz aldı.` : `${d.kisa} topu kaptı.` } : null) } : yakn_ && !tas ? { sakla: c } : null); ver(d, x, y); break;
      }
      // pas
      const gz = this.us(c, 'g', 2), kil = kis(1 + (gz - 76) * ROL.kil, .3, 1.9), yakn = ilk === 'tac' || ilk === 'santra', tercih = yakn ? 12 : [13, 18, x < 40 ? 18 : 24.5][A.pas] + kis((gz - 76) * .12, -3, 3), ist = (m === 'KL' ? .006 : SAV.ist) + (x < 70 ? -sb * TOPP.ileri : 0) + A.anlayis * .002 + (A.pas - 1) * .0012; let e = null, tw = 0; const C = [], tutK = this.tutma(D), gor = kis((this.us(c, 'g', 2) - 45) / 40, .15, 1.1), dip = x > 82 && Math.abs(y - 50) > 18, RK = say(this.sahadakiler(D)).map(q => { const p = this.konum(D, q[1], 100 - x, 100 - y, false); return [100 - p.x, 100 - p.y]; }), kaleG = u < 19, geriK = (baski > .55 ? 13 : 3.6) * (x > 66 ? .6 : 1) * (1.35 - gor * .4) * (1 - A.anlayis * .14) * (x < 70 ? Math.exp(sb * TOPP.geri) : 1);
      for (const [o, k] of this.sahadakiler(A)) if (o !== c && !(k === 0 && (x > 45 || ilk === 'tac' && x > 24))) {
        const q = this.konum(A, k, x, y, true); q.x = kis(q.x + this.n() * 5, 4, 85.5 + this.r() * 5); q.y = kis(q.y + this.n() * 6, 3, 97); const om = this.slot(o).m; let kos = 0, uzk = 1;
        if (ilk === 'kale' && this.yl < 2019 && q.x < 17.5 && Math.abs(q.y - 50) < 31) q.x = 17.5 + this.r() * 4;
        if (yakn) { if (ilk === 'santra') q.x = Math.min(q.x, 48.5); const l0 = Math.hypot((q.x - x) * 1.05, (q.y - y) * .68) || 1, l1 = 6 + this.r() * 12; uzk = Math.exp(-Math.max(0, l0 - 14) / 8); if (l0 > l1) { q.x = x + (q.x - x) * l1 / l0; q.y = y + (q.y - y) * l1 / l0; } }
        else if (x > 56 && q.x > x - 26 && this.r() < kosu(A.diz, om) * (1 + (cek ? KURF.kosu : 0))) { kos = 1; q.x = kis(q.x + 9 + this.r() * 15, 4, 84.5 + this.r() * 6); q.y = 50 + (q.y - 50) * .55; } const l = Math.hypot((q.x - x) * 1.05, (q.y - y) * .68); if (l < 4) continue; let ac = 9; for (const p of RK) { const d = Math.hypot((p[0] - q.x) * 1.05, (p[1] - q.y) * .68); if (d < ac) ac = d; }
        const w = uzk * Math.exp(-(((l - tercih) / 15) ** 2)) * Math.exp((q.x - x) * ist) * (k === 0 ? .3 : 1) * (q.x > 70 && om === 'SF' ? (KOSD[A.diz] || {}).sf || SF_PAY : kos ? om === 'KNT' ? ROL.kosk : 1.4 : 1) * (om === 'SF' && q.x <= 70 ? 1 - (o.gy || 0) * (1 - KURF.al) : 1) / (q.x > 66 ? 1 + MARKAJ * (o.su || 0) : 1) * (q.x > 74 && q.x - x > 7 && Math.abs(q.y - 50) < 27 ? [.31, .22, .5][A.terc] * kil : 1) * (q.x < 66 && (om === 'OS' || om === 'DOS' || om === 'OOS' || om === 'SF' && o.gy > .3) ? kis(1 + (this.us(o, 'g', 2) - 76) * ROL.kur, .55, 1.6) : 1) * (q.x > 70 && om === 'SF' ? kis(1 + (this.ef(o, 1) - 80) * .005, .8, 1.1) : 1) * (A.terc === 1 && q.x > 70 && Math.abs(q.y - 50) > 24 ? 2.4 : 1) * yonC(A, q.x, q.y) * (q.x > 50 ? Math.exp(-YIG.w * yig(A, q.y)) : 1) * (D.mark === o.i ? 1 - tutK : 1) * (vaz === o ? IKRAM.gor : 1) * (x - q.x > 3 && !(dip && q.x > 80) && !(k === 0 && baski > .8) ? Math.exp(-(x - q.x - 3) / geriK) : 1) * (kaleG && q.x < x - 3 && !(dip && q.x > 83) ? (baski > .75 ? .08 : .01) : 1) * Math.pow(.3 + .7 * Math.min(1, ac / 6.5), .7 + gor) + 1e-7; tw += w; C.push([o, q, l, w, kos]); }
      let z = this.r() * tw; for (const a of C) { e = a; if ((z -= a[3]) <= 0) break; } if (!e) { dur('aut', 1 - t); break; }
      let [o, q, l, , kos_] = e; const ara = q.x > 74 && q.x - x > 7 && Math.abs(q.y - 50) < 27, [rd, rm, rk] = yakin(q.x, q.y); A.ist.pas++; if (ara) A.tac.a[0]++; if (D.mark === o.i && q.x > 55) this.mrk(D, 0);
      /* Teknik: baskı altında topu saklayan pası rahat çıkarır, ilk dokunuşu iyi olan zor topu alır. Maçın düzeyine göre (tk) */
      const pc = this.ef(c, 2), tk_ = 74 + kis((A.guc + D.guc) / 2 - 78, -20, 14), rs = rd ? this.ef(rd, 4) : 0, p = kis(SAV.pas + (ilk === 'tac' ? .1 : 0) - l * .0035 - Math.max(0, l - 20) * .0085 + (A.pas === 0 ? .012 : A.pas === 2 && x > 40 ? -.006 - kis(A.ort * 2 - A.huc - D.ort, 0, 14) * .008 /* orta sahası rakibinden ve kendi forvetinden iyi olan takım uzun oynarsa üstünlüğünü bırakır */ : 0) - baski * kis(.08 - (this.ef(c, 3) - tk_) * ROL.tek[0] - (d ? guy(c, d, 'bas') * OMUZ.bas : 0), .01, .17) - (q.x > 62 ? SAV.on + rk * .038 : rk * .012) + (q.x > 62 ? kis(D.yor - YORS.es, -YORS.es, 30) * YORS.k : 0) - (q.x > 80 ? SAV.cs : 0) - (ara ? kis(.16 - (gz - 76) * .006, .03, .3) : 0) + (A.yon && q.x > 50 && rd && (A.yon === 2 ? Math.abs(q.y - 50) < 20 : (q.y - 50) * A.yon > 16) ? kis((D.guc - rd.ov) * (rd.ov < D.guc ? .026 : .016), -.11, .16) : 0) - (q.x > 50 ? YIG.p * yig(A, q.y) : 0) - (A.terc === 2 && ara ? .11 - (pc - 74) * .005 : 0) + (D.mark >= 0 && D.mark !== o.i && q.x > 55 ? .014 : 0) + anlD(D.anlayis, D.guc - A.guc, this.yuk(D)) * (q.x > 55 ? .071 : .017) + (pc - 74) * .0042 + kis(78 - (A.guc + D.guc) / 2, -8, 20) * .0042 - (rd ? (rs - 70) * (rm < 6 ? .0042 : .0015) : 0) + (this.ef(o, 3) - tk_) * ROL.tek[1] - (D.pres - 1) * .016 - (D.pres > 1 ? kis(A.yor - 12, 0, 30) * YORPRES : 0) + (this.saha < 0 ? 0 : (this.saha === t ? EV.pas : -EV.pas) * (this.evk ??= evKat(this.yl))) + (q.x < 66 ? sb * TOPP.tut : 0) - (A.ezb || 0) * .006 - (eksikA - eksikD) * .045, .22, .985);
      const dz_ = kis((A.guc + D.guc) / 2 - 78, -20, 8), pb = kis(p - (pc - 74 - dz_) * .0042, .05, .99), kb = rd ? kis(p + (rs - 70 - dz_) * (rm < 6 ? .0042 : .0015), .05, .99) : 0;   /* not için beklenti: pası veren (pb) ya da kesen (kb) bu maçın sıradan oyuncusu olsaydı pas ne sıklıkla tutardı */
      const q1 = S[S.length - 1], skl = !ilk && m !== 'KL' && d && (q1.sirt || baski > OMUZ.yak[1] && d === d0 && x > 30 ? d : null) || null, sk = skl ? { sakla: q1.sirt || skl } : null;   // pası vermeden önce topu saklar
      if (ilk === 'santra' || this.r() < p) { A.ist.pasOk++; if (ara) A.tac.a[1]++; this.puan(c, NOT.pas * (1 - pb) + (ara ? NOT.ara : 0), 1); if (rd) this.puan(rd, NOT.kes * (kb - 1), 1); sonPas = c; c = o; x = q.x; y = q.y; gcn = null;
        bire = ara && this.r() < SAV.ara * (kos_ ? ROL.ark[0] : ROL.ark[1]) /* arkadan koşanı tutmak önde bekleyeni tutmaktan zordur */ * arka(rd) * Math.exp(-(c.su || 0) * KONTRA.goz) * gorus(gz) * kosan(c) * kis(.15 + (this.ef(c, 0) - (rd ? this.ef(rd, 0) : 60)) * .009 + (acA(D.anlayis, this.yuk(D)) + (D.pres - 1)) * .035, .04, .5);
        adim('pas', c, x, y, bire ? `${ek(sonPas.kisa, 'den')} harika bir ara pası! ${c.kisa} savunmanın arkasında!` : x > 72 ? secA([`Top ${ek(c.kisa, 'de')}.`, `${c.kisa} aldı.`, `${sonPas.kisa}, ${c.kisa}...`], c) : q1.sirt ? `${sonPas.kisa} topu sakladı, arkadaşını bekledi.` : '', { bire, kilit: ara, ...sk, ...(q1.sirt && !bire && x <= 72 ? { duz: '' } : null) });
        /* Arkaya sarkan oyuncu uzaktan vurmaz: topu kalenin 8-14 metre önüne taşır. Hızlı savunmacı bazen yetişir */
        if (bire && kacis(rd)) break; continue; }
      this.puan(c, -NOT.pas * pb, 1); if (rd) this.puan(rd, NOT.kes * kb, 1); if (D.mark === o.i && q.x > 55) this.mrk(D, 1);
      if (ara && ilk !== 'tac' && ilk !== 'kale' && this.r() < .072) { A.ist.ofsayt++; this.sn += 14; onem = Math.max(onem, this.r() < .5 ? 2 : 1); adim('ofsayt', o, q.x, q.y, `${o.kisa} ofsaytta.`, { of: .15 + this.r() * 1.9 }); dur('serbest', 1 - t, { x: kis(100 - q.x, 5, 50), y: 100 - q.y }); break; }
      if (this.r() < (q.x > 92 ? .3 : Math.abs(q.y - 50) > 36 ? TAC : Math.abs(q.y - 50) > 24 ? TAC * .6 : .015)) { const yy = q.y < 50 ? 0 : 100; if (q.x > 92) { adim('aut', c, 100, q.y); dur('aut', 1 - t); } else if (rd && this.r() < (ilk === 'tac' ? 1 : kis((q.x - 40) * .02, .1, OLAY.dt))) { adim('kap', rd, kis(q.x - 1, 2, 97), kis(q.y, 4, 96), q.x > 66 ? this.sec([`${yine(rd)} araya girdi, top taçta.`, `${yine(rd)} taca attı.`]) : '', { ob: true }); dur('tac', t, { x: kis(q.x, 3, 97), y: yy }); } else { adim('tac', c, q.x, yy); dur('tac', 1 - t, { x: kis(100 - q.x, 3, 97), y: 100 - yy }); } this.sn += 4; break; }
      const kap = rd || this.kaleci(D); if (!kap) { dur('aut', 1 - t); break; } if (q.x > 85 && rd && this.r() < .05) { adim('kap', kap, q.x, q.y, `${kap.kisa} pası kornere çeldi.`); dur('korner', t); break; } { const kotu = this.r() < kis(.5 - (this.ef(c, 2) - 65) * .012, .12, .75); const hx = 102 - q.x, [r] = kotu && x < 34 && hx > 64 && Math.abs(q.y - 50) < 30 && kap !== this.kaleci(D) && this.slot(kap).m !== 'STP' ? [this.enIyi(A, (z, s) => z === c ? -99 : (s.m === 'STP' ? 40 : 0) - Math.abs(s.y - q.y))] : [];
        if (r && this.r() < Math.min(.6, KONTRA.son * (hx > 74 ? 1.3 : 1) * Math.exp((this.ef(kap, 0) - this.ef(r, 0)) * .015 - (this.ef(r, 4) - 76) * .015 - (this.ef(c, 2) - 72) * .02 - (kap.su || 0) * KONTRA.goz * 2))) { this.hata = kap; onem = 2; this.puan(c, -.12); adim('kap', kap, q.x, q.y, this.sec([`${c.kisa} kendi kalesinin önünde hata yaptı, top ${ek(kap.kisa, 'de')}!`, `${c.kisa} topu ${ek(kap.kisa, 'e')} kaptırdı, savunma dağınık!`]), { hatali: true }); ver(kap, q.x - 2, q.y); break; }
        adim('kap', kap, kis(q.x - 2, 2, 97), q.y, x > 62 || kotu && x > 45 ? (kotu ? this.sec([`${ek(c.kisa, 'in')} pası kötü, top ${ek(kap.kisa, 'de')}.`, `${c.kisa} pası ayarlayamadı.`, `${ek(c.kisa, 'den')} hatalı pas.`]) : `${yine(kap)} pası kesti.`) : '', sk); } ver(kap, q.x - 2, q.y); break;
    }
    if (!bitti) dur('aut', 1 - t);
    return this.hucumSon(S, A, bsn, onem, t);
  }
  /* Hücum bitti: yönü ve topla geçen süreyi yazar */
  hucumSon(S, A, bsn, onem, t) { this.cek = null;
    { const L = S.filter(a => a.o && a.o.t === t && (t ? 100 - a.x : a.x) > 66 && a.tip !== 'penalti' && a.tip !== 'gol'), q = L.filter(a => !a.vurus).sort((p, r) => Math.abs(r.y - 50) - Math.abs(p.y - 50))[0] || L[0]; const st = A.ist.sut - this.sutB; /* iptal edilen gol şut sayılmaz */ if (S[0].tip === 'korner') A.ist.ksut = (A.ist.ksut || 0) + st; else if (q) { const y = t ? 100 - q.y : q.y, k = yer3(y); A.tac.h[k]++; A.yg = (A.yg || YIG.ol).map((v, i) => v + ((i === k) - v) * YIG.sig); A.tac.s[k] += st; } }
    A.ist.top += this.sn - bsn; return { adim: S, onem, t };
  }
}
/* Ekransız hızlı maç */
function hizli(ev, dep, ay) { const m = new Mac(ev, dep, ay); let k = 0; while (!m.bitti && k++ < 5000) m.ilerle(); return m; }
const D = { OMUZ, KURF, TOPP, KRT, EV, evKat, DEGK, DEG, KONTRA, YIG, AGR, KOSD, INIS, katsay, HAKEM, NOT, IKRAM, golYaz, varMi, derbi, GERI, KAFA, ORAN, OLAY, ROL, FARK, HAT, SECIM, zayif, DUVAR, SOZ, imza, ustalik, SAV, SUT, soy, soyad, kisaAd, DIZ, UY, uyum, yerUy, TERS, bag, eskiKur, eskiBag, komsu, kimya, KIMYA, yerlestir, otoDiz, guc, oyuncu, ek, Mac, hizli, kis };
if (typeof module !== 'undefined') module.exports = D; else g.MOTOR = D;
})(typeof window !== 'undefined' ? window : globalThis);
