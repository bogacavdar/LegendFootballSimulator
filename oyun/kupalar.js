'use strict';
/* Kariyerdeki kupalar: katılım, kura, takvim, ödül. Ekrandan bağımsızdır.
   Kupa nesnesi sezon.js'teki kupa ile aynıdır; farkı c.kar ve takımların c.tk içinde tutulması: sayı ise ligdeki takımın sırası (durumu ortak), değilse takımın kendisi.
   Oyuncunun takımı her kupada 0. sıradadır. AV: { kulüp: [ülke, güç, [satır]] }, altı lig dışındaki kulüpler (avrupa/<yıl>.js) */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), kis = KY.kis, R = Math.random, kar = S.karistir;
const YK = Object.fromEntries(Object.entries(S.LIGA).map(([l, x]) => [l, x[2]])), ULKE = Object.fromEntries(Object.entries(S.LIGA).map(([l, x]) => [l, x[1]])), avrVar = l => S.ligOz(l).avr !== 0;
const avrAd = (kod, y) => kod === 'cl' ? (y < 1992 ? 'Şampiyon Kulüpler Kupası' : 'Şampiyonlar Ligi') : y < 2009 ? 'UEFA Kupası' : 'Avrupa Ligi';
/* Ligden kaç takım gider. CLN: büyük liglerin Şampiyonlar Ligi kontenjanı, [o yıldan başlayarak, sayı]; 1997'den önce yalnızca şampiyon gider */
const CLN = { TR: [[1997, 2], [1998, 1], [1999, 2], [2023, 1], [2024, 2]], EN: [[1997, 2], [1999, 3], [2002, 4], [2025, 5]], ES: [[1997, 2], [1999, 4], [2025, 5]], IT: [[1997, 2], [1999, 4], [2012, 3], [2018, 4], [2024, 5], [2025, 4]], DE: [[1997, 2], [1999, 4], [2002, 3], [2012, 4], [2024, 5], [2025, 4]], FR: [[1997, 2], [1999, 3], [2024, 4]] };
const clN = (l, y) => y < 1997 ? 1 : CLN[l] ? CLN[l].filter(x => x[0] <= y).pop()[1] : y >= 1999 && ['NL', 'PT', 'GR', 'RU', 'UA', 'BE', 'SC'].includes(l) || ['NL', 'PT'].includes(l) || l === 'GR' && y === 1998 ? 2 : 1;
const uefaN = (l, y) => !S.BUYUK.includes(l) || l === 'TR' || l === 'FR' || y >= 1997 ? 2 : 3;
const yasak = (l, y) => S.birinci(l) === 'EN' && y >= 1985 && y < 1990;   // Heysel sonrası İngiliz kulüpleri
/* 1975'ten 2026'ya Şampiyonlar Ligi sahipleri (o yılın finali). Ertesi sezon sırası ne olursa olsun katılırlar. 1993 boş: Marsilya o yıl kupaya alınmadı */
const SAHIP_ = 'DE:Bayern Münih,DE:Bayern Münih,EN:Liverpool,EN:Liverpool,EN:Nottingham Forest,EN:Nottingham Forest,EN:Liverpool,EN:Aston Villa,DE:Hamburg,EN:Liverpool,IT:Juventus,RO:Steaua Bükreş,PT:Porto,NL:PSV Eindhoven,IT:Milan,IT:Milan,RS:Kızılyıldız,ES:Barcelona,,IT:Milan,NL:Ajax,IT:Juventus,DE:Borussia Dortmund,ES:Real Madrid,EN:Manchester United,ES:Real Madrid,DE:Bayern Münih,ES:Real Madrid,IT:Milan,PT:Porto,EN:Liverpool,ES:Barcelona,IT:Milan,EN:Manchester United,ES:Barcelona,IT:Inter,ES:Barcelona,EN:Chelsea,DE:Bayern Münih,ES:Real Madrid,ES:Barcelona,ES:Real Madrid,ES:Real Madrid,ES:Real Madrid,EN:Liverpool,DE:Bayern Münih,EN:Chelsea,ES:Real Madrid,EN:Manchester City,ES:Real Madrid,FR:Paris Saint-Germain,FR:Paris Saint-Germain'.split(',');
/* Şampiyon Kulüpler Kupası yıllarında (1992'ye kadar) her ülkeden tek takım: bugünkü adıyla yazılan ülke o günkü devletine sayılır */
const DEVLET = Object.fromEntries([['Sovyetler Birliği', 'Rusya,Ukrayna,Belarus,Gürcistan,Ermenistan,Azerbaycan,Litvanya,Letonya,Estonya,Moldova,Kazakistan,Özbekistan'], ['Yugoslavya', 'Sırbistan,Hırvatistan,Slovenya,Bosna Hersek,Kuzey Makedonya,Karadağ,Kosova'], ['Çekoslovakya', 'Çekya,Slovakya']].flatMap(([d, L]) => L.split(',').map(u => [u, d]))), devlet = (u, y) => y < 1992 && DEVLET[u] || u;
/* Bu sezonun play-off'u ayrı durur: kupa sayılmaz, müzeye girmez */
const poVar = K => K.po && K.po.y === K.y && K.po.l === K.l && K.po.klp === K.klp ? [K.po] : [];
/* Takımlar JSON'a girmeyen bir alandan okunur, ligdekiler iki kez kaydedilmez */
function bagla(K) { for (const c of [...(K.kup || []), ...poVar(K)]) Object.defineProperty(c, 'takimlar', { configurable: true, enumerable: false, get: () => c.tk.map(t => typeof t === 'number' ? K.c.takimlar[t] : t) }); return K; }

/* ---------- katılım ---------- */
/* Geçen sezonun sırası: oyuncunun liginde oynanan sezon, ötekilerde gerçek. Verinin ilk yılında o yılın sırası */
function siraBul(K, l) { const s = K.sonSira; if (s && s.l === l && s.y === K.y - 1) return s.u; const G = g.LIGLER[l][K.y - 1] || g.LIGLER[l][K.y]; return Object.entries(G.t).sort((a, b) => a[1][1] - b[1][1]).map(x => x[0]); }
/* Bir ligin biletleri. L: hakkı olabilecek kulüpler sırayla, kupa: yerel kupayı alan, sam: Şampiyonlar Ligi'nin son sahibi. biz: kendi ligimiz; orada UEFA'ya giden sayısı değişmez, kupayı alan zaten gidiyorsa ya da ligden düştüyse yeri sıradaki takımındır */
function biletler(l, y, L, kupa, sam, biz, ue) {
  const C = L.slice(0, clN(l, y)); if (sam && L.includes(sam) && !C.includes(sam)) C.push(sam); if (ue && y >= 2015 && L.includes(ue) && !C.includes(ue)) C.push(ue); const kz = kupa && L.includes(kupa) && !C.includes(kupa), sr = L.filter(u => !C.includes(u) && !(kz && u === kupa)); const U = kz ? [...sr.slice(0, uefaN(l, y)), kupa] : sr.slice(0, uefaN(l, y) + (biz ? 1 : 0)); if (ue && y < 2015 && L.includes(ue) && !C.includes(ue) && !U.includes(ue)) U.push(ue); return { cl: C, uefa: U };
}
/* Şampiyonlar Ligi'nin l ligindeki son sahibi: bu kariyerde biz kazandıysak o, yoksa gerçekteki */
const sahip = (K, l, y) => { if (K.avrSam && K.avrSam.y === y - 1) return K.avrSam.l === l ? K.avrSam.u : null; const s = (SAHIP_[y - 1975] || '').split(':'); return s[0] === l ? s[1] : null; };
/* UEFA Kupası'nı (Avrupa Ligi'ni) biz aldıysak: 2015'ten beri Şampiyonlar Ligi'ne, önceki yıllarda yeniden UEFA Kupası'na gidilir */
const ueSahip = (K, l, y) => K.ueSam && K.ueSam.y === y - 1 && K.ueSam.l === l ? K.ueSam.u : null;
/* Kendi ligimizin gelecek sezonki biletleri: { cl, uefa, ben: 'cl' | 'uefa' | null, kay }. kay: bilet, kupayı alan zaten ligdeki sırasıyla (ya da Şampiyonlar Ligi sahibi olarak) Avrupa'da olduğu için geldi. Sezon bitince çağrılır */
function bilet(K) {
  const s = K.sonSira, y = K.y + 1; if (!s || s.y !== K.y || !avrVar(s.l) || yasak(s.l, y)) return { cl: [], uefa: [], ben: null };
  /* O yaz lig baştan kurulduysa (Sovyet liginden Rusya ligine) bilet yeni ligde olanlarındır */ const N = y <= KY.SON && KY.yazOz(s.l, K.y).sf ? g.LIGLER[s.l][y] : null, hak = N ? s.u.filter(u => N.t[u] || u === K.klp) : s.u.slice(0, s.u.length - (s.d || 0));
  const kp = K.sonKupa && K.sonKupa.l === s.l && K.sonKupa.y === K.y ? K.sonKupa.u : null, b = biletler(s.l, y, hak, kp, sahip(K, s.l, y), 1, ueSahip(K, s.l, y)), k0 = biletler(s.l, y, hak, null, sahip(K, s.l, y), 0, ueSahip(K, s.l, y)), v0 = u => k0.cl.includes(u) || k0.uefa.includes(u);
  return { ...b, ben: b.cl.includes(K.klp) ? 'cl' : b.uefa.includes(K.klp) ? 'uefa' : null, kay: !!kp && kp !== K.klp && v0(kp) && !v0(K.klp) && b.uefa.includes(K.klp) };
}
/* Kendi ligimizin biletleri geçen sezonun bizim tablomuza ve kupamıza göre dağılır, öteki ülkelerinki gerçek sıraya göre */
function katilim(K, V) {
  KY.uydur(K, V); const cl = [], uefa = [], y = K.y, L0 = new Set(K.c ? K.c.takimlar.map(t => t.ad) : []);
  for (const l in V) { if (yasak(l, y) || !(S.BUYUK.includes(l) || l === K.l && avrVar(l))) continue;   // öteki ülkelerin temsilcileri AV'den gelir
    const biz = l === K.l && !!K.sonSira && K.sonSira.l === l && K.sonSira.y === y - 1, var_ = u => l === K.l && L0.size ? L0.has(u) && !(K.altG && u === K.klp) : V[l][u] && V[l][u].length >= 15 || l === K.l && u === K.klp;
    const b = biletler(l, y, siraBul(K, l).filter(var_), K.sonKupa && K.sonKupa.l === l && K.sonKupa.y === y - 1 ? K.sonKupa.u : null, sahip(K, l, y), biz, ueSahip(K, l, y)); b.cl.forEach(u => cl.push([l, u])); b.uefa.forEach(u => uefa.push([l, u])); }
  return { cl, uefa };
}
const avrupasi = (K, V) => { const k = katilim(K, V), v = L => L.some(([l, u]) => l === K.l && u === K.klp); return v(k.cl) ? 'cl' : v(k.uefa) ? 'uefa' : null; };

/* Süper Kupa: geçen sezonun şampiyonu ile kupayı alan, sezonu tarafsız sahada tek maçla açar. İkisi aynı takımsa rakip lig ikincisidir. [ilk yıl, son yıl, ad]: yıllar Vikipedi sayfalarından, oynanmayan yıllar boş (Türkiye 1999-2005 ve 2011, Almanya 1997-2009) */
const SUPER = { TR: [[1975, 1980, 'Cumhurbaşkanlığı Kupası'], [1981, 1982, 'Devlet Başkanlığı Kupası'], [1983, 1998, 'Cumhurbaşkanlığı Kupası'], [2006, 2010, 'Türkiye Süper Kupası'], [2012, 9999, 'Türkiye Süper Kupası']], EN: [[1975, 2001, 'Charity Shield'], [2002, 9999, 'Community Shield']], ES: [[1982, 1985, 'İspanya Süper Kupası'], [1988, 9999, 'İspanya Süper Kupası']], IT: [[1988, 9999, 'İtalya Süper Kupası']], DE: [[1987, 1996, 'Almanya Süper Kupası'], [2010, 9999, 'Almanya Süper Kupası']], FR: [[1985, 1986, 'Fransa Süper Kupası'], [1995, 9999, 'Fransa Süper Kupası']], NL: [[1991, 9999, 'Hollanda Süper Kupası']], PT: [[1979, 9999, 'Portekiz Süper Kupası']], BE: [[1979, 1988, 'Belçika Süper Kupası'], [1990, 2019, 'Belçika Süper Kupası'], [2021, 9999, 'Belçika Süper Kupası']] };
/* Yalnızca bizim takım oynayacaksa kurulur */
function superKupa(K) {
  const y = K.y, l = K.l, s = K.sonSira, x = (SUPER[l] || []).find(x => x[0] <= y && y <= x[1]), T = K.c.takimlar, biz = s && s.l === l && s.y === y - 1; if (!x || !biz && !g.LIGLER[l][y - 1]) return null;
  const L = siraBul(K, l), k = K.sonKupa && K.sonKupa.l === l && K.sonKupa.y === y - 1 ? K.sonKupa.u : biz ? null : (SAHIP_K()[l] || '').split('|')[y - 1975], var_ = u => u === K.klp ? !K.altG : T.some((t, i) => i && t.ad === u), a = L[0];
  if (!var_(a)) return null; const b = k && k !== a && var_(k) ? k : L.slice(1).find(var_), r = a === K.klp ? b : b === K.klp ? a : null; if (!r) return null;
  const c = bos('sk', x[2], [0, T.findIndex((t, i) => i && t.ad === r)], { h: [0] }); S.elemeEkle({ ...c, tur: c.tur, takimlar: [] }, [0, 1]); return c;
}
const SAHIP_K = () => typeof KUPA_SAHIP !== 'undefined' ? KUPA_SAHIP : typeof require !== 'undefined' ? require('./kupa_sahip.js') : {};

/* ---------- kuruluş ---------- */
const kirp = L => { const a = L.slice().sort((x, y) => y[4] - x[4]), kl = a.filter(o => o[2].includes('KL')).slice(0, 2); return [...kl, ...a.filter(o => !kl.includes(o)).slice(0, 18)]; };
const bos = (kod, ad, tk, ek) => ({ v: 1, tip: 'kupa', kar: 1, kod, ad, tk, gruplar: [], K: 0, tur: [], i: 0, odul: {}, son: {}, bitti: false, h: [], ...ek });
/* n kupa gününü lig haftalarına yayar: o haftanın lig maçından önce oynanır */
const yay = (oran, N, dolu) => { let son = 0; return oran.map(o => { let h = Math.max(son + 1, Math.round(o * N)); while (dolu.has(h) && h < N - 1) h++; h = Math.min(h, N - 1); son = h; dolu.add(h); return h; }); };
/* AV yüklenmemişse yalnızca yerel kupa kurulur */
function kur(K, V, AV, forma) {
  const T = K.c.takimlar, N = K.c.tur.length, n = T.length, dolu = new Set(), W = KY.dunya(K, V); K.kup = []; delete K.po; K.avr = AV ? avrupasi(K, V) : null; K.avrNot = yasak(K.l, K.y) ? 'yasak' : null;
  if (K.avr) K.kup.push(avrupa(K, W, V, AV, forma, N, dolu));
  // yerel kupa: tek maçlı, her turda yeni kura. Geçen sezonun iyileri ilk turu bay geçer
  let k = 4; while (k * 2 <= n) k *= 2; const s = siraBul(K, K.l), sr = T.map((t, i) => [i, s.indexOf(t.ad) < 0 ? 99 : s.indexOf(t.ad)]).sort((a, b) => a[1] - b[1]).map(x => x[0]), es = S.ligOz(K.l).eski, c = bos('yk', es && K.y < es[0] ? `${es[1]} Kupası` : YK[K.l], T.map((_, i) => i), { kura: 1 });
  const ust = S.ligOz(K.l).ust && W[S.birinci(K.l)];   // alt lig kupasında birinci lig takımları da var
  if (ust) { const D = Object.keys(ust).filter(u => u !== K.klp).slice(0, 18), b = Math.min(n - 1, 31 - D.length), T2 = [0, ...kar(T.map((_, i) => i).slice(1)).slice(0, b)], ben = new Set(K.P.map(p => p.id)); for (const u of D) T2.push(S.takim({ ad: u, yl: K.y, alt: S.birinci(K.l) === 'DE' ? 'Bundesliga' : S.ligAd(S.birinci(K.l), K.y), renk: forma(u, K.y), L: kirp(ust[u].filter(o => !ben.has(o[8]))).map(KY.lg) })); k = T2.length >= 32 ? 32 : 16; c.tk = T2.slice(0, k); S.elemeEkle(c, kar(c.tk.map((_, i) => i))); }
  else if (n > k) { const e = n - k, m = kar(sr.slice(-2 * e)), M_ = []; for (let i = 0; i < m.length; i += 2) M_.push([m[i], m[i + 1], null]); c.tur.push({ ad: '1. tur', tad: '1. tur', eleme: n, m: M_, bay: sr.slice(0, n - 2 * e) }); } else S.elemeEkle(c, kar(sr));
  const gun = Math.log2(k) + (n > k && !ust ? 1 : 0); c.h = yay([.14, .34, .55, .74, .92].slice(5 - gun), N, dolu); K.kup.push(c); const sk = superKupa(K); if (sk) K.kup.push(sk); return bagla(K);
}
function avrupa(K, W, V, AV, forma, N, dolu) {
  const y = K.y, k = katilim(K, V), cl = K.avr === 'cl', tekU = cl && y < 1992, ben = new Set(K.P.map(p => p.id)), adet = cl ? (y < 1992 ? 32 : y < 1997 ? 16 : y < 1999 ? 24 : 32) : 32, tk = [0], ul = [devlet(ULKE[K.l], y)], sam = K.avrSam && K.avrSam.y === y - 1 ? null : (SAHIP_[y - 1975] || '').split(':')[1];
  const kat = (ad, u, L) => { tk.push(S.takim({ ad, yl: K.y, alt: u, ulke: u, renk: forma(ad, K.y), L: kirp(L.filter(o => !ben.has(o[8]))).map(KY.lg) })); ul.push(u); };
  const yerVar = u => tk.length < adet && !(tekU && ul.includes(u));   // tekU: ülkesinden biri zaten kupada
  const lig = ([l, u]) => { if (l === K.l && u === K.klp || tk.length >= adet) return; if (l === K.l) { const i = K.c.takimlar.findIndex(t => t.ad === u); if (i > 0) { tk.push(i); ul.push(ULKE[l]); } } else if (W[l][u]) kat(u, ULKE[l], W[l][u]); };
  k[K.avr].forEach(lig);
  { const biz = new Set([...K.c.takimlar.map(t => t.ad), ...KY.gerL(K.l, y), ...KY.gerL(K.l, y - 1)]); AV = Object.fromEntries(Object.entries(AV).filter(([a]) => !biz.has(a))); }   // kendi ligimizden yalnızca tablomuzla hak kazananlar girer
  AV = Object.fromEntries(Object.entries(AV).map(([a, v]) => [a, [devlet(v[0], y), ...v.slice(1)]]));
  // altı lig dışı: güce göre, biraz rastlantıyla. Şampiyonların kupasına önce her ülkenin en iyisi girer
  // hak: o yıl gerçekten katılma hakkı kazananlar öne geçer (araclar/avrupa_gercek.js); kazanmayan ancak yer kalırsa gelir
  const hk = h => h == null ? 0 : h === 0 ? -25 : h === (cl ? 1 : 2) ? 9 : cl ? -12 : h === 1 ? 0 : 9, say = {}, D = Object.entries(AV).map(([a, v]) => [a, v[0], v[1] + hk(v[3]) + R() * 5, v[2]]).sort((a, b) => b[2] - a[2]), son = cl && D.find(d => d[0] === sam), C = [], ust = y < 1997 ? 1 : 2, yer = L => L.length;
  for (const d of D) { say[d[1]] = (say[d[1]] || 0) + 1; if (say[d[1]] <= ust) C.push(d); } const clAl = new Set(C.slice(0, Math.max(0, (y < 1992 ? 32 : y < 1997 ? 16 : y < 1999 ? 24 : 32) - yer(k.cl))));
  /* kupanın son sahibi ülkesinin temsilcisine ek olarak girer */
  if (!cl) for (const d of D) if (d[0] === sam) clAl.add(d); if (son) { kat(son[0], son[1], son[3]); ul[ul.length - 1] = son[1] + '*'; }
  const A = cl ? [...clAl].filter(d => d !== son) : D.filter(d => !clAl.has(d)); for (const d of A) if (yerVar(d[1])) kat(d[0], d[1], d[3]); for (const d of D) if (yerVar(d[1]) && !tk.some(t => t.ad === d[0]) && (cl || !clAl.has(d))) kat(d[0], d[1], d[3]);
  if (!tekU) for (const l in V) if (tk.length < adet && !yasak(l, y) && S.BUYUK.includes(l)) for (const u of siraBul(K, l).slice(0, 12)) if (V[l][u] && ![...k.cl, ...k.uefa].some(x => x[1] === u)) lig([l, u]);
  const c = bos(K.avr, avrAd(K.avr, y), tk, { cift: true, dis: y < 2021 ? 1 : 0 }), guc = i => (typeof tk[i] === 'number' ? K.c.takimlar[tk[i]] : tk[i]).guc, s = tk.map((_, i) => i).sort((a, b) => guc(b) - guc(a));
  if (cl && y >= 1992) {
    const G = tk.length >> 2; c.K = G === 8 ? 16 : G >= 4 ? 8 : 4; let en = null, ec = 1e9;   // torbadan kura: aynı ülke aynı gruba düşmesin
    for (let d = 0; d < 200 && ec; d++) { const g_ = Array.from({ length: G }, () => []); for (let p = 0; p < 4; p++) kar(s.slice(p * G, p * G + G)).forEach((t, n) => g_[n].push(t)); const cak = g_.reduce((a, x) => a + 4 - new Set(x.map(i => ul[i])).size, 0); if (cak < ec) { ec = cak; en = g_; } }
    c.gruplar = en; const F = en.map(x => S.fikstur(kar(x), true)); for (let i = 0; i < 6; i++) c.tur.push({ ad: `Grup maçları, ${i + 1}. hafta`, grup: 1, m: F.flatMap(f => f[i]) });
    c.h = yay([.08, .16, .23, .3, .37, .44, ...(c.K === 16 ? [.58, .63, .7, .76, .84, .89] : c.K === 8 ? [.62, .68, .8, .86] : [.7, .78]), 1], N, dolu);
  } else if (tekU && tk.length > 16 && tk.length < 32) {
    /* 32 takım çıkmadı: en güçlüler ilk turu maçsız geçer */
    const n = tk.length, m = kar(s.slice(32 - n)), T1 = { ...c, takimlar: [] }; S.elemeEkle(T1, m); Object.assign(c.tur[0], { ad: 'Son 32, ilk maç', tad: 'Son 32', eleme: 32, ayak: 1, bay: s.slice(0, 32 - n) }); delete c.tur[0].notr; c.h = yay([.08, .15, .27, .36, .6, .67, .78, .85, 1], N, dolu);
  } else {
    const kk = tk.length >= 32 ? 32 : tk.length >= 16 ? 16 : 8, q = s.slice(0, kk); if (!q.includes(0)) q[kk - 1] = 0; let en = null, ec = 1e9; for (let d = 0; d < 200 && ec; d++) { const a = kar(q.slice(0, kk / 2)), b = kar(q.slice(kk / 2)), cak = a.filter((x, i) => ul[x] === ul[b[i]]).length; if (cak < ec) { ec = cak; en = a.flatMap((x, i) => R() < .5 ? [x, b[i]] : [b[i], x]); } }
    c.tk = tk; const es = []; for (let i = 0; i < en.length; i += 2) es.push([en[i], en[i + 1]]); S.elemeEkle({ ...c, tur: c.tur, takimlar: [] }, kar(es).flat()); c.h = yay([.08, .15, .27, .36, .6, .67, .78, .85, 1].slice(kk === 32 ? 0 : kk === 16 ? 2 : 4), N, dolu);
  }
  /* Sezonun ilk yarısında oynanan 32'li tur o yıllarda birinci turdu. Takvim aynıdır, yalnız adı değişir */
  if (c.tur[0] && c.tur[0].eleme === 32 && c.h[0] < N / 2) { c.tur[0].tad = 'Birinci tur'; c.tur[0].ad = c.tur[0].ad.replace('Son 32', 'Birinci tur'); }
  return c;
}

/* Şampiyonlar Ligi grubunda üçüncü olan, yolculuğuna UEFA Kupası'nda (sonra Avrupa Ligi) devam eder: sekiz üçüncü ve o kupadan sekiz takım */
function ucuncu(K, V, forma) {
  K.uc3 = 0; const cl = K.kup.find(c => c.kod === 'cl'), W = KY.dunya(K, V), M_ = S.grupMac(cl), U3 = cl.gruplar.map(x => S.tablo(x, M_)[2].i).filter(i => i !== 0), ad = new Set(cl.takimlar.map(t => t.ad)), ben = new Set(K.P.map(p => p.id));
  const tk = [0, ...U3.map(i => typeof cl.tk[i] === 'number' ? cl.tk[i] : JSON.parse(JSON.stringify(cl.tk[i])))], A = [...katilim(K, V).uefa, ...Object.keys(W).filter(l => S.BUYUK.includes(l)).flatMap(l => siraBul(K, l).slice(3, 9).map(u => [l, u]))].filter(([l, u]) => W[l][u] && u !== K.klp && !ad.has(u));
  const gc = {}; for (const [l, u] of A) gc[u] ??= [l, u, KY.guc11(W[l][u])]; for (const [l, u] of Object.values(gc).sort((a, b) => b[2] - a[2])) { if (tk.length >= 16) break; const i = l === K.l ? K.c.takimlar.findIndex(t => t.ad === u) : -1; if (l === K.l && i < 1) continue; tk.push(i > 0 ? i : S.takim({ ad: u, yl: K.y, alt: ULKE[l], ulke: ULKE[l], renk: forma(u, K.y), L: kirp(W[l][u].filter(o => !ben.has(o[8]))).map(KY.lg) })); }
  const c = bos('uefa', avrAd('uefa', K.y), tk.slice(0, tk.length >= 16 ? 16 : 8), { cift: true, dis: K.y < 2021 ? 1 : 0, gir: 1 }), n = K.c.tur.length, dolu = new Set(K.kup.flatMap(x => x.bitti ? [] : x.h)), o = [.6, .65, .72, .78, .86, .91, 1].slice(c.tk.length === 16 ? 0 : 2);
  S.elemeEkle({ ...c, tur: c.tur, takimlar: [] }, kar(c.tk.map((_, i) => i))); c.h = yay(o, n, dolu).map((h, i) => Math.max(h, Math.min(n - 1, K.c.i + i))); K.kup.splice(K.kup.indexOf(cl) + 1, 0, c); bagla(K); ozetle(K, cl); tamla(K, V); return c;
}
/* Maça çıkacak ama kadrosu kısaltılmış takımlar. 0.38.2 ve öncesi, gruptan üçüncü çıkanları UEFA Kupası'na kısaltılmış kadroyla taşıyordu ve o maç açılmıyordu */
const kisalan = K => (K.kup || []).flatMap(c => { const T = c.bitti || !c.tk ? null : c.tur[c.i]; return T ? [...new Set([...T.m.flatMap(m => [m[0], m[1]]), ...(T.bay || [])])].filter(i => typeof c.tk[i] !== 'number' && c.tk[i].insan == null && c.tk[i].L.length < 14).map(i => [c, i]) : []; });
/* Kadroları o yılın verisinden geri yazar, bulamazsa altyapı oyuncularıyla tamamlar */
function tamla(K, V, AV) {
  const E = kisalan(K); if (!E.length) return false; const W = KY.dunya(K, V), ben = new Set(K.P.map(p => p.id)), H = Object.values(V[K.l]).flat();
  for (const [c, i] of E) { const t = c.tk[i], l = Object.keys(W).find(l => W[l][t.ad]), L = kirp((l ? W[l][t.ad] : AV && AV[t.ad] ? AV[t.ad][2] : t.L.map(o => [...o.slice(0, 6), '', o[11] || 0, o[10], 0])).filter(o => !ben.has(o[8]))), ad = new Set(L.map(o => o[0]));
    for (let n = 0; L.length < 16 || !L.some(o => o[2].includes('KL')); n++) { const x = KY.gencYap(l || K.l, K.y, 72, 5, L.some(o => o[2].includes('KL')) ? KY.eksikMv(L.map(o => o[2])) : 'KL', H, ad, R); L.push([x.ad, 40 + n, x.mv, x.yas, x.ov, x.oz, '', K.y + 1 - x.yas, -n - 1, 0]); }
    const y = S.takim({ ad: t.ad, yl: K.y, alt: t.alt, ulke: t.ulke, renk: t.renk, L: L.map(KY.lg) }), eski = new Map(t.L.map((o, j) => [o[10], t.d[j]])); y.L.forEach((o, j) => { const d = eski.get(o[10]); if (d && d.kx) y.d[j].kx = d.kx; }); c.tk[i] = y; }
  return true;
}

/* Lig bitince alt ligin play-off'u kurulur: önce altı takımlıda tek maçlık eleme, sonra iki maçlı yarı final (ilk maç alttakinin sahasında) ve final. 1989'a kadar final de iki maçtı, deplasman golü 1999'a kadar sayıldı */
function playofKur(K, V, forma) {
  const r = KY.playof(K), c = K.c; if (!r || !c.bitti || K.kov || K.sat || poVar(K).length) return null; const y = K.y, U = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)).map(x => x.i).filter(i => !S.yedekMi(c.takimlar[i].ad)), Q = U.slice(r.oto, r.oto + r.n), tk = [0, ...Q.filter(i => i)], ust = S.ligOz(K.l).ust;
  if (r.ust) { /* üst ligin doğrudan düşenlerin hemen üstündeki takımı */ const W = KY.dunya(K, V)[ust] || {}, L = Object.entries((g.LIGLER[ust][y] || { t: {} }).t).sort((a, b) => a[1][1] - b[1][1]).map(x => x[0]), n = L.length - (ust === 'EN' ? 3 : 2), u = L.slice(0, n).reverse().find(u => W[u] && u !== K.klp && !c.takimlar.some(t => t.ad === u)), ben = new Set(K.P.map(p => p.id)); if (u) { tk.push(S.takim({ ad: u, yl: y, alt: S.ligAd(ust, y), renk: forma(u, y), L: kirp(W[u].filter(o => !ben.has(o[8]))).map(KY.lg) })); Q.push(-1); } else Q.push(U[r.oto + r.n]), Q[Q.length - 1] && tk.push(Q[Q.length - 1]); }
  const q = Q.map(i => i < 0 ? tk.length - 1 : i ? tk.indexOf(i) : 0), o = bos('po', 'Play-off', tk, { cift: true, dis: y < 1999 ? 1 : 0, y, l: K.l, klp: K.klp, h: [c.i] }), T = { ...o, tur: o.tur, takimlar: [] };
  if (q.length === 6) { o.tur.push({ ad: 'Play-off elemesi', tad: 'Play-off elemesi', eleme: 6, m: [[q[2], q[5], null], [q[3], q[4], null]], bay: [q[0], q[1]], sb: q }); } else S.elemeEkle(T, [q[3], q[0], q[2], q[1]]);
  if (y < 1989) o.cf = 1; K.po = o; bagla(K); return o;
}
/* ---------- sezon içinde ---------- */
const benim = (c, T) => T && T.m.find(m => m[0] === 0 || m[1] === 0);
/* Oynanma günü gelen kupa maçı. Oyuncunun olmadığı turları kendisi oynatır */
function sira(K) {
  for (const c of tumu(K)) { c.yl ??= c.kod === 'mt' && c.notr ? K.mt.tr.y : K.y; c.lg = 'X'; }
  const mc = K.mt && K.mt.c; if (K.kov) return mc && !mc.bitti && !mc.eleme ? siraMil(K, mc) : null; if (mc) { const m = siraMil(K, mc); if (m) return m; } for (const c of [...(K.kup || []), ...poVar(K)]) while (!c.bitti && c.h[Math.min(c.i, c.h.length - 1)] <= K.c.i) { if (S.insanMac(c).length) return c; kapat(K, c); } return null;
}
const siraMil = (K, c) => { while (!c.bitti && c.h[Math.min(c.i, c.h.length - 1)] <= K.c.i) { if (S.insanMac(c).length) { g.MILLI.esitle(K, c); return c; } g.MILLI.kapat(K, c); } return null; };
/* Kulübün kupaları ve milli takımın yarışı */
const tumu = K => [...(K.kup || []), ...poVar(K), ...(K.mt && K.mt.c ? [K.mt.c] : [])];
/* Ödül birimi: kupanın o dönemki parası */
const donemC = y => y < 1992 ? .12 : y < 1999 ? .35 : y < 2010 ? .5 : y < 2018 ? .8 : 1;
const ODUL = { cl: { gir: 15, gal: 2.8, ber: .9, 16: 9.5, 8: 10.5, 4: 12, 2: 15, sam: 6 }, uefa: { gir: 3, gal: .5, ber: .15, 16: 1.5, 8: 2, 4: 3, 2: 5, sam: 5 }, yk: { gir: 0, gal: 0, ber: 0, 16: 0, 8: .05, 4: .1, 2: .2, sam: .5 }, sk: { gir: 0, gal: 0, ber: 0, sam: .12 }, po: { gir: 0, gal: 0, ber: 0 } };
const odul = (K, kod, ne) => KY.yuv((ODUL[kod][ne] || 0) * (kod === 'yk' || kod === 'sk' ? KY.butce(72, K.l, K.y) : donemC(K.y)));
/* Elenen ve kupası biten yabancı takımların kadrosundan yalnızca gol, asist ve not listesinde görünebilecekler kalır; kayıt küçülür */
function ozetle(K, c) {
  const T = c.tur[c.i], TK = c.tk || c.takimlar, kalan = c.bitti ? [c.sampiyon ?? 0] : T.grup ? null : [...T.m.flatMap(m => [m[0], m[1]]), ...(T.bay || [])]; if (!kalan) return;
  const enc = c.bitti ? Math.max(1, ...TK.filter(t => typeof t !== 'number').flatMap(t => t.d.map(d => ((d.kx || {})[c.ad] || { o: 0 }).o))) : 0;
  TK.forEach((t, i) => { if (typeof t === 'number' || t.oz || kalan.includes(i) || t.insan != null) return; t.oz = 1;
    const al = t.L.map((_, j) => j).filter(j => { const x = (t.d[j].kx || {})[c.ad]; return x && (x.g || x.a > 1 || x.n / x.o > 7.3 && x.o >= Math.max(2, enc * .5)); }); t.L = al.map(j => t.L[j].slice(0, 11)); t.d = al.map(j => ({ kx: { [c.ad]: t.d[j].kx[c.ad] } })); t.ilk = []; });
}
/* İki kupa maçı arasında haftalar geçer: kupadaki yabancı takımlar da kendi liginde oynar. Sakatları o haftalar kadar iyileşir, yenileri çıkar, maç temposundan gelirler.
   Senin takımın bunu ligde zaten yaşıyor; olmasaydı rakiplerin sakatı bütün kupa boyunca dönmez, büyük takımlar tur tur zayıflardı */
const HSAK = .022;
function arada(c) {
  if (c.bitti || !c.h) return; const n = kis((c.h[Math.min(c.i, c.h.length - 1)] ?? 0) - (c.h[Math.min(c.i - 1, c.h.length - 1)] ?? 0), 0, 16); if (!n) return;
  for (const t of c.tk || []) if (typeof t !== 'number' && t.insan == null && !t.oz) for (const d of t.d) { for (let i = 0; i < n; i++) if (d.sk) d.sk--; else if (R() < HSAK) d.sk = S.sakSure(); d.k = 91 + Math.floor(R() * 8); }
}
/* Turu bitirir; oyuncunun maçı varsa para, taraftar, güven işlenir */
/* Kupadaki kartın cezası yalnızca yol sürüyorsa yazılır, elenen takımın o kupada maçı kalmaz */
function cezaYaz(c) { const s = c.son && c.son[0]; if (s && s.haber && !c.bitti && durumu(c) === 'var') s.haber = s.haber.map(h => /, \d+ maç cezalı\.$/.test(h) ? `${h} Cezasını ${c.ad} maçlarında çekecek.` : h); }
const TURC = { 16: 'son 16 turundayız', 8: 'çeyrek finaldeyiz', 4: 'yarı finaldeyiz', 2: 'finaldeyiz' };
function kapat(K, c) {
  if (c.kod === 'mt') { const r = g.MILLI.kapat(K, c); cezaYaz(c); return r; } const T = c.tur[c.i], m = benim(c, T), sk = c.kod === 'sk', yrl = c.kod === 'yk' || c.kod === 'po' || sk, key = yrl ? 'kupa' : 'avrupa'; if (!c.gir) { c.gir = 1; const o = odul(K, c.kod, 'gir'); if (o) KY.isle(K, key, o); }
  S.turBitir(c); arada(c); if (m) cezaYaz(c); const Y = c.tur[c.i], ic = m && benim(c, Y) && !c.bitti;
  if (m) { const tb0 = KY.tarHava(K).b; if (m[2][0] !== m[2][1] && (m[2][0] > m[2][1]) === (m[0] === 0) && K.tep && K.tep.v < 0) K.tep = null; /* galibiyet eski öfkeyi siler */ K.bq = null; K.bson = null; K.dlkS = null;   // basın sorusu o haftaya aittir, kupa maçından sonra kapanır
    const ev = m[0] === 0, r = c.takimlar[ev ? m[1] : m[0]], f = (m[2][0] - m[2][1]) * (ev ? 1 : -1), o = odul(K, c.kod, f > 0 ? 'gal' : f ? '' : 'ber'), b = K.c.takimlar[0]; KY.rekor(K, r.ad, f, c.ad); if (o) KY.isle(K, key, o);
    if (ev && !T.notr) { K.dolu = kis(KY.doluluk(K, r.guc - b.guc) + (c.kod === 'cl' ? 12 : 0), 15, 100); KY.isle(K, 'bilet', K.gelir * .36 / (K.c.tur.length / 2) * K.dolu / 72 * KY.BILET[K.bilet].c * (c.kod === 'cl' ? 1.4 : c.kod === 'uefa' ? 1.1 : .7) * KY.statC(K)); }
    KY.tarOyna(K, f > 0 ? 1.5 : f ? -1 : 0);
    if (T.eleme && T.ayak !== 1) { const gec = m[m[2][4]] === 0, bek = r.guc > b.guc + 2;
      if (!gec && sk) { K.guven = kis(K.guven - 1, 0, 100); KY.haber(K, `${c.ad}: ${r.ad} karşısında kaybettik.`); }
      else if (!gec) { K.guven = kis(KY.yuv(K.guven - (bek ? 1 : 4)), 0, 100); KY.tarOyna(K, bek ? -2 : -5); KY.tepki(K, bek ? -1 : -2, `${c.ad} vedasına ${bek ? 'üzülüyorlar' : 'kızgınlar'}.`); KY.haber(K, `${c.ad}: ${r.ad} karşısında elendik (${T.tad.toLocaleLowerCase('tr')}).`); }
      else if (T.eleme === 2) { KY.isle(K, key, odul(K, c.kod, 'sam')); const p = { cl: [18, 9, 20], uefa: [12, 6, 15], yk: [7, 3, 8], sk: [3, 1, 4], po: [10, 4, 14] }[c.kod]; K.guven = kis(K.guven + p[0], 0, 100); KY.itb(K, p[1]); KY.tarOyna(K, p[2]); KY.tepki(K, 3, `${c.ad} zaferini sokaklarda kutluyorlar.`, 3); KY.haber(K, c.kod === 'po' ? `Play-off'u kazandık! Finalde ${r.ad} yenildi, ${S.ligAd(S.ligOz(K.l).ust, K.y + 1)}'ne çıkıyoruz.` : `${c.ad} bizim! Finalde ${r.ad} yenildi.`); if (c.kod === 'cl') K.boy = Math.min(91, K.boy + .5); }
      else { K.guven = kis(K.guven + (yrl ? 2 : 4), 0, 100); if (!yrl) { KY.itb(K, 1); K.boy = Math.min(91, K.boy + (c.kod === 'cl' ? .2 : .12)); } KY.tarOyna(K, 4); KY.tepki(K, bek ? 2 : 1, `${r.ad} elendi, bayram ediyorlar.`); KY.haber(K, `${c.ad}: ${r.ad} elendi, ${TURC[Y && Y.eleme] || 'tur atladık'}.`); } }
    K.tarB = tb0;   // hava bir maçta en çok bir basamak değişir
  }
  if (Y && Y.eleme && Y.ayak !== 2 && !c.bitti && [...Y.m.flat(), ...(Y.bay || [])].includes(0)) { const o = odul(K, c.kod, Y.eleme); if (o && c.tur.length > 1) KY.isle(K, key, o); if (T.grup) { K.guven = kis(K.guven + 5, 0, 100); KY.itb(K, 1); K.boy = Math.min(91, K.boy + (c.kod === 'cl' ? .25 : .12)); KY.haber(K, `${c.ad} grubundan çıktık. Rakip ${rakip(c, Y)}.`); } }
  else if (T.grup && !c.bitti && c.tur[c.i].eleme && !ic) { const uc = K.y >= 1999 && c.kod === 'cl' && !K.kov && c.gruplar.some(x => x.includes(0) && S.tablo(x, S.grupMac(c))[2]?.i === 0); if (uc) K.uc3 = 1; KY.haber(K, uc ? `${c.ad} grubunu üçüncü bitirdik, yolumuza ${avrAd('uefa', K.y)} ile devam ediyoruz.` : `${c.ad} grubundan çıkamadık.`); KY.tarOyna(K, uc ? -1 : -4, uc ? `Şimdi gözler ${avrAd('uefa', K.y)} kupasında.` : `${c.ad} vedasına üzülüyorlar.`); }
  if (c.bitti && c.kod === 'po') { const s = c.takimlar[c.sampiyon], u = S.ligAd(S.ligOz(K.l).ust, K.y + 1); if (c.sampiyon) KY.haber(K, typeof c.tk[c.sampiyon] === 'number' ? `Play-off'u ${s.ad} kazandı ve ${u}'ne çıktı.` : `Play-off'u ${s.ad} kazandı ve ${u}'nde kaldı.`); }
  else if (c.bitti) { const s = c.takimlar[c.sampiyon]; if (c.kod === 'yk') K.sonKupa = { l: K.l, y: K.y, u: s.ad }; else if (c.sampiyon === 0 && !sk) K[c.kod === 'cl' ? 'avrSam' : 'ueSam'] = { l: K.l, y: K.y, u: K.klp }; if (c.sampiyon && !sk) KY.haber(K, `${c.ad} şampiyonu ${s.ad} oldu.`); }
  if (!K.uc3) ozetle(K, c); KY.cagir(K);   // üçüncü bittiysek kadrolar ucuncu() içinde taşınınca kısaltılır
}
const rakip = (c, T) => { const m = benim(c, T); return m ? c.takimlar[m[0] === 0 ? m[1] : m[0]].ad : ''; };
/* Takım kupada mı: 'var' | 'yok' | 'samp' */
function durumu(c) { if (c.bitti) return c.sampiyon === 0 ? 'samp' : 'yok'; const T = c.tur[c.i]; if (T.grup) return 'var'; return [...T.m.flatMap(m => [m[0], m[1]]), ...(T.bay || [])].includes(0) ? 'var' : 'yok'; }
/* Avrupa'ya gitmek için gereken sıra (gelecek sezon) */
const hedefler = K => ({ yok: !avrVar(K.l), ust: S.ligOz(K.l).ust, cks: K.c && K.c.cks || 2, po: KY.playof(K), cl: clN(K.l, K.y + 1), uefa: clN(K.l, K.y + 1) + uefaN(K.l, K.y + 1), yasak: yasak(K.l, K.y + 1), clAd: avrAd('cl', K.y + 1), uefaAd: avrAd('uefa', K.y + 1) });
/* ---------- gazeteye çıkacak büyük olaylar ----------
   Bu sezonunkiler, oluş sırasıyla. Kayıttan okunur, kayda bir şey yazmaz: ekran gösterdiklerinin id'sini saklar. Ortak alanlar: id, t (tür), y, klp, l, h (o ana kadar oynanan lig haftası). Türler:
   yeni { eski, bek: kadronun lig sırası, n, hedef, para } | avrupa: bu kulüple ilk Avrupa bileti, sezon bitince { ad, kod: 'cl' ya da 'uefa', ilk: 'kariyer' (hiç Avrupa görmemiştin) ya da 'kulup', s, n, bek }
   kupa { ad, kod, kac: bu kariyerde kaçıncı, r: finaldeki rakip, sk: [biz, onlar], ilk: iki ayaklı finalin ilk maçı ya da null, pen: [biz, onlar] ya da null, mac, a: attığımız, ye: yediğimiz } | milli: milli takımla alınan kupa { ad, u }
   sampiyon { p, g, b, m, a, ye, fark: ikinciyle puan farkı, iki: ikinci, kac } | cik { ust: lig kodu, s, n, p } | dus { s, n, p, eksik: kurtulmak için gereken puan } | kov { s, n, neden, sez: kulüpte geçen sezon } */
function olaylar(K) {
  const c = K.c, R = [], G = K.gecmis || [], once = G.filter(x => x.y < K.y), gc = once[0], ek = (t, h, o) => R.push({ id: [K.y, K.klp, t, o.kod || ''].join('|'), t, y: K.y, klp: K.klp, l: K.l, h, ...o }), avrVar_ = x => (x.kup || []).some(([a]) => a === avrAd('cl', x.y) || a === avrAd('uefa', x.y)); if (!c) return R;
  if (gc && gc.klp !== K.klp) ek('yeni', 0, { eski: gc.klp, bek: K.bekl, n: c.takimlar.length, hedef: K.hedef, para: K.para });
  for (const q of K.kup || []) if (q.bitti && q.sampiyon === 0) { let mac = 0, a = 0, ye = 0, f = null; for (const t of q.tur) { const m = benim(q, t); if (m && m[2]) { const n = m[0] ? 1 : 0; mac++; a += m[2][n]; ye += m[2][1 - n]; f = { r: q.takimlar[m[1 - n]].ad, sk: [m[2][n], m[2][1 - n]], ilk: m[3] ? [m[3][n], m[3][1 - n]] : null, pen: m[2][2] != null ? [m[2][2 + n], m[2][3 - n]] : null }; } } ek('kupa', q.h[Math.min(q.i, q.h.length - 1)], { ad: q.ad, kod: q.kod, kac: 1 + once.filter(x => (x.kup || []).some(k => k[0] === q.ad && k[1] === 'Şampiyon')).length, mac, a, ye, ...f }); }
  const T = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), s = T.findIndex(x => !x.i) + 1, b = T[s - 1], n = T.length, d = n - KY.duser(K), son = K.sat && !K.sat.alt;
  if (c.bitti && s === 1) ek('sampiyon', c.i, { p: b.p, g: b.g, b: b.b, m: b.m, a: b.a, ye: b.y, fark: b.p - T[1].p, iki: c.takimlar[T[1].i].ad, kac: 1 + once.filter(x => x.s === 1 && !x.alt).length });
  if (son && G[0] && G[0].y === K.y && (K.sat.ck ?? (s <= (c.cks || 2))) && S.ligOz(G[0].l).ust) ek('cik', c.i, { ust: S.ligOz(G[0].l).ust, s, n, p: b.p }); else if (son && K.sat.dustu) ek('dus', c.i, { s, n, p: b.p, eksik: Math.max(0, T[d - 1].p - b.p) + 1 });
  const bl = son && !K.avr && !K.sat.dustu && !once.some(x => x.klp === K.klp && avrVar_(x)) && bilet(K).ben; if (bl) ek('avrupa', c.i, { kod: bl, ad: avrAd(bl, K.y + 1), ilk: once.some(avrVar_) ? 'kulup' : 'kariyer', s, n, bek: K.bekl });
  if (K.sat && K.sat.alt && G[0] && G[0].son === 'Yükseldi') ek('cik', c.i, { ust: K.l, s: G[0].as, n: G[0].n, p: K.alt && K.alt.son ? K.alt.son.p : null });
  if (K.kov) { let sez = 0; for (const x of G) { if (x.klp !== K.klp) break; sez++; } ek('kov', K.kov.h > c.tur.length ? c.tur.length : K.kov.h, { s, n, neden: K.kov.neden, sez }); }
  const ml = (K.mil || [])[0]; if (ml && ml.s === 'Şampiyon' && ml.y === K.y + 1) ek('milli', c.tur.length, { ad: ml.ad, u: ml.u });
  return R;
}
const D = { superKupa, olaylar, bilet, ozetle, ucuncu, kisalan, tamla, yay, tumu, bagla, poVar, playofKur, katilim, avrupasi, kur, sira, kapat, durumu, hedefler, odul, avrAd, YK, benim };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.KUPALAR = D;
})(typeof window !== 'undefined' ? window : globalThis);
