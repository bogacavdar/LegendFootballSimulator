'use strict';
/* Kariyerdeki kupalar: katılım, kura, takvim, ödül. Ekrandan bağımsızdır.
   Kupa nesnesi sezon.js'teki kupa ile aynıdır; farkı c.kar ve takımların c.tk içinde tutulması: sayı ise ligdeki takımın sırası (durumu ortak), değilse takımın kendisi.
   Oyuncunun takımı her kupada 0. sıradadır. AV: { kulüp: [ülke, güç, [satır]] }, altı lig dışındaki kulüpler (avrupa/<yıl>.js) */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), kis = KY.kis, R = Math.random, kar = S.karistir;
const YK = Object.fromEntries(Object.entries(S.LIGA).map(([l, x]) => [l, x[2]])), ULKE = Object.fromEntries(Object.entries(S.LIGA).map(([l, x]) => [l, x[1]])), avrVar = l => S.ligOz(l).avr !== 0;
const avrAd = (kod, y) => kod === 'cl' ? (y < 1992 ? 'Şampiyon Kulüpler Kupası' : 'Şampiyonlar Ligi') : y < 2009 ? 'UEFA Kupası' : 'Avrupa Ligi';
/* Ligden kaç takım gider */
const clN = (l, y) => y < 1997 ? 1 : !S.BUYUK.includes(l) ? (y >= 1999 && ['NL', 'PT', 'GR', 'RU', 'UA', 'BE', 'SC'].includes(l) ? 2 : 1) : l === 'TR' ? (y < 1999 ? 1 : 2) : y < 1999 ? 2 : l === 'FR' ? 3 : l === 'DE' && y < 2012 || l === 'IT' && y >= 2012 && y < 2018 ? 3 : 4;
const uefaN = (l, y) => !S.BUYUK.includes(l) || l === 'TR' || l === 'FR' || y >= 1997 ? 2 : 3;
const yasak = (l, y) => l === 'EN' && y >= 1985 && y < 1990;   // Heysel sonrası İngiliz kulüpleri
/* 1975'ten 2026'ya Şampiyonlar Ligi sahipleri (o yılın finali). Ertesi sezon sırası ne olursa olsun katılırlar */
const SAHIP_ = 'DE:Bayern Münih,DE:Bayern Münih,EN:Liverpool,EN:Liverpool,EN:Nottingham Forest,EN:Nottingham Forest,EN:Liverpool,EN:Aston Villa,DE:Hamburg,EN:Liverpool,IT:Juventus,,,,IT:Milan,IT:Milan,,ES:Barcelona,,IT:Milan,,IT:Juventus,DE:Borussia Dortmund,ES:Real Madrid,EN:Manchester United,ES:Real Madrid,DE:Bayern Münih,ES:Real Madrid,IT:Milan,,EN:Liverpool,ES:Barcelona,IT:Milan,EN:Manchester United,ES:Barcelona,IT:Inter,ES:Barcelona,EN:Chelsea,DE:Bayern Münih,ES:Real Madrid,ES:Barcelona,ES:Real Madrid,ES:Real Madrid,ES:Real Madrid,EN:Liverpool,DE:Bayern Münih,EN:Chelsea,ES:Real Madrid,EN:Manchester City,ES:Real Madrid,FR:Paris Saint-Germain,FR:Paris Saint-Germain'.split(',');
/* Takımlar JSON'a girmeyen bir alandan okunur, ligdekiler iki kez kaydedilmez */
function bagla(K) { for (const c of K.kup || []) Object.defineProperty(c, 'takimlar', { configurable: true, enumerable: false, get: () => c.tk.map(t => typeof t === 'number' ? K.c.takimlar[t] : t) }); return K; }

/* ---------- katılım ---------- */
/* Geçen sezonun sırası: oyuncunun liginde oynanan sezon, ötekilerde gerçek. Verinin ilk yılında o yılın sırası */
function siraBul(K, l) { const s = K.sonSira; if (s && s.l === l && s.y === K.y - 1) return s.u; const G = g.LIGLER[l][K.y - 1] || g.LIGLER[l][K.y]; return Object.entries(G.t).sort((a, b) => a[1][1] - b[1][1]).map(x => x[0]); }
function katilim(K, V) {
  const cl = [], uefa = [], y = K.y;
  for (const l in V) { if (yasak(l, y) || !(S.BUYUK.includes(l) || l === K.l && avrVar(l))) continue;   // öteki ülkelerin temsilcileri AV'den gelir
    const var_ = u => V[l][u] && V[l][u].length >= 15 || l === K.l && u === K.klp, L = siraBul(K, l).filter(var_), a = clN(l, y), k = K.sonKupa && K.sonKupa.l === l && K.sonKupa.y === y - 1 ? K.sonKupa.u : null, s = K.avrSam && K.avrSam.y === y - 1 && K.avrSam.l === l && var_(K.avrSam.u) ? K.avrSam.u : null;
    const C = L.slice(0, a); const sh = !(K.avrSam && K.avrSam.y === y - 1) && (SAHIP_[y - 1975] || '').split(':'); if (sh && sh[0] === l && var_(sh[1]) && !C.includes(sh[1])) C.push(sh[1]); if (s && !C.includes(s)) C.push(s); const U = L.filter(u => !C.includes(u)).slice(0, uefaN(l, y)); if (k && var_(k) && !C.includes(k) && !U.includes(k)) U.push(k); C.forEach(u => cl.push([l, u])); U.forEach(u => uefa.push([l, u])); }
  return { cl, uefa };
}
const avrupasi = (K, V) => { const k = katilim(K, V), v = L => L.some(([l, u]) => l === K.l && u === K.klp); return v(k.cl) ? 'cl' : v(k.uefa) ? 'uefa' : null; };

/* ---------- kuruluş ---------- */
const kirp = L => { const a = L.slice().sort((x, y) => y[4] - x[4]), kl = a.filter(o => o[2].includes('KL')).slice(0, 2); return [...kl, ...a.filter(o => !kl.includes(o)).slice(0, 18)]; };
const bos = (kod, ad, tk, ek) => ({ v: 1, tip: 'kupa', kar: 1, kod, ad, tk, gruplar: [], K: 0, tur: [], i: 0, odul: {}, son: {}, bitti: false, h: [], ...ek });
/* n kupa gününü lig haftalarına yayar: o haftanın lig maçından önce oynanır */
const yay = (oran, N, dolu) => { let son = 0; return oran.map(o => { let h = Math.max(son + 1, Math.round(o * N)); while (dolu.has(h) && h < N - 1) h++; h = Math.min(h, N - 1); son = h; dolu.add(h); return h; }); };
/* AV yüklenmemişse yalnızca yerel kupa kurulur */
function kur(K, V, AV, forma) {
  const T = K.c.takimlar, N = K.c.tur.length, n = T.length, dolu = new Set(), W = KY.dunya(K, V); K.kup = []; K.avr = AV ? avrupasi(K, V) : null; K.avrNot = yasak(K.l, K.y) ? 'yasak' : null;
  if (K.avr) K.kup.push(avrupa(K, W, V, AV, forma, N, dolu));
  // yerel kupa: tek maçlı, her turda yeni kura. Geçen sezonun iyileri ilk turu bay geçer
  let k = 4; while (k * 2 <= n) k *= 2; const s = siraBul(K, K.l), sr = T.map((t, i) => [i, s.indexOf(t.ad) < 0 ? 99 : s.indexOf(t.ad)]).sort((a, b) => a[1] - b[1]).map(x => x[0]), es = S.ligOz(K.l).eski, c = bos('yk', es && K.y < es[0] ? `${es[1]} Kupası` : YK[K.l], T.map((_, i) => i), { kura: 1 });
  const ust = S.ligOz(K.l).ust && W.DE;   // alt lig kupasında birinci lig takımları da var
  if (ust) { const D = Object.keys(ust).filter(u => u !== K.klp).slice(0, 18), b = Math.min(n - 1, 31 - D.length), T2 = [0, ...kar(T.map((_, i) => i).slice(1)).slice(0, b)], ben = new Set(K.P.map(p => p.id)); for (const u of D) T2.push(S.takim({ ad: u, alt: 'Bundesliga', renk: forma(u), L: kirp(ust[u].filter(o => !ben.has(o[8]))).map(KY.lg) })); k = T2.length >= 32 ? 32 : 16; c.tk = T2.slice(0, k); S.elemeEkle(c, kar(c.tk.map((_, i) => i))); }
  else if (n > k) { const e = n - k, m = kar(sr.slice(-2 * e)), M_ = []; for (let i = 0; i < m.length; i += 2) M_.push([m[i], m[i + 1], null]); c.tur.push({ ad: 'Ön eleme', tad: 'Ön eleme', eleme: n, m: M_, bay: sr.slice(0, n - 2 * e) }); } else S.elemeEkle(c, kar(sr));
  const gun = Math.log2(k) + (n > k && !ust ? 1 : 0); c.h = yay([.14, .34, .55, .74, .92].slice(5 - gun), N, dolu); K.kup.push(c); return bagla(K);
}
function avrupa(K, W, V, AV, forma, N, dolu) {
  const y = K.y, k = katilim(K, V), cl = K.avr === 'cl', ben = new Set(K.P.map(p => p.id)), adet = cl ? (y < 1992 ? 32 : y < 1997 ? 16 : y < 1999 ? 24 : 32) : 32, tk = [0], ul = [ULKE[K.l]];
  const kat = (ad, u, L) => { tk.push(S.takim({ ad, alt: u, ulke: u, renk: forma(ad), L: kirp(L.filter(o => !ben.has(o[8]))).map(KY.lg) })); ul.push(u); };
  const lig = ([l, u]) => { if (l === K.l && u === K.klp || tk.length >= adet) return; if (l === K.l) { const i = K.c.takimlar.findIndex(t => t.ad === u); if (i > 0) { tk.push(i); ul.push(ULKE[l]); } } else if (W[l][u]) kat(u, ULKE[l], W[l][u]); };
  k[K.avr].forEach(lig);
  for (const a in AV) if (K.c.takimlar.some(t => t.ad === a)) (AV = { ...AV }, delete AV[a]);   // kendi ligindekiler sıralamayla girer
  // altı lig dışı: güce göre, biraz rastlantıyla. Şampiyonların kupasına önce her ülkenin en iyisi girer
  // hak: o yıl gerçekten katılma hakkı kazananlar öne geçer (araclar/avrupa_gercek.js); kazanmayan ancak yer kalırsa gelir
  const hk = h => h == null ? 0 : h === 0 ? -25 : h === (cl ? 1 : 2) ? 9 : cl ? -12 : h === 1 ? 0 : 9, say = {}, D = Object.entries(AV).map(([a, v]) => [a, v[0], v[1] + hk(v[3]) + R() * 5, v[2]]).sort((a, b) => b[2] - a[2]), C = [], ust = y < 1997 ? 1 : 2, yer = L => L.length;
  for (const d of D) { say[d[1]] = (say[d[1]] || 0) + 1; if (say[d[1]] <= ust) C.push(d); } const clAl = new Set(C.slice(0, Math.max(0, (y < 1992 ? 32 : y < 1997 ? 16 : y < 1999 ? 24 : 32) - yer(k.cl))));
  const A = cl ? [...clAl] : D.filter(d => !clAl.has(d)); for (const d of A) if (tk.length < adet) kat(d[0], d[1], d[3]); for (const d of D) if (tk.length < adet && !tk.some(t => t.ad === d[0]) && (cl || !clAl.has(d))) kat(d[0], d[1], d[3]);
  for (const l in V) if (tk.length < adet && !yasak(l, y) && S.BUYUK.includes(l)) for (const u of siraBul(K, l).slice(0, 12)) if (V[l][u] && ![...k.cl, ...k.uefa].some(x => x[1] === u)) lig([l, u]);
  const c = bos(K.avr, avrAd(K.avr, y), tk, { cift: true, dis: y < 2021 ? 1 : 0 }), guc = i => (typeof tk[i] === 'number' ? K.c.takimlar[tk[i]] : tk[i]).guc, s = tk.map((_, i) => i).sort((a, b) => guc(b) - guc(a));
  if (cl && y >= 1992) {
    const G = tk.length >> 2; c.K = G === 8 ? 16 : G >= 4 ? 8 : 4; let en = null, ec = 1e9;   // torbadan kura: aynı ülke aynı gruba düşmesin
    for (let d = 0; d < 200 && ec; d++) { const g_ = Array.from({ length: G }, () => []); for (let p = 0; p < 4; p++) kar(s.slice(p * G, p * G + G)).forEach((t, n) => g_[n].push(t)); const cak = g_.reduce((a, x) => a + 4 - new Set(x.map(i => ul[i])).size, 0); if (cak < ec) { ec = cak; en = g_; } }
    c.gruplar = en; const F = en.map(x => S.fikstur(kar(x), true)); for (let i = 0; i < 6; i++) c.tur.push({ ad: `Grup maçları, ${i + 1}. hafta`, grup: 1, m: F.flatMap(f => f[i]) });
    c.h = yay([.08, .16, .23, .3, .37, .44, ...(c.K === 16 ? [.58, .63, .7, .76, .84, .89] : c.K === 8 ? [.62, .68, .8, .86] : [.7, .78]), 1], N, dolu);
  } else {
    const kk = tk.length >= 32 ? 32 : tk.length >= 16 ? 16 : 8, q = s.slice(0, kk); if (!q.includes(0)) q[kk - 1] = 0; let en = null, ec = 1e9; for (let d = 0; d < 200 && ec; d++) { const a = kar(q.slice(0, kk / 2)), b = kar(q.slice(kk / 2)), cak = a.filter((x, i) => ul[x] === ul[b[i]]).length; if (cak < ec) { ec = cak; en = a.flatMap((x, i) => R() < .5 ? [x, b[i]] : [b[i], x]); } }
    c.tk = tk; const es = []; for (let i = 0; i < en.length; i += 2) es.push([en[i], en[i + 1]]); S.elemeEkle({ ...c, tur: c.tur, takimlar: [] }, kar(es).flat()); c.h = yay([.08, .15, .27, .36, .6, .67, .78, .85, 1].slice(kk === 32 ? 0 : kk === 16 ? 2 : 4), N, dolu);
  } return c;
}

/* Şampiyonlar Ligi grubunda üçüncü olan, yolculuğuna UEFA Kupası'nda (sonra Avrupa Ligi) devam eder: sekiz üçüncü ve o kupadan sekiz takım */
function ucuncu(K, V, forma) {
  K.uc3 = 0; const cl = K.kup.find(c => c.kod === 'cl'), W = KY.dunya(K, V), M_ = S.grupMac(cl), U3 = cl.gruplar.map(x => S.tablo(x, M_)[2].i).filter(i => i !== 0), ad = new Set(cl.takimlar.map(t => t.ad)), ben = new Set(K.P.map(p => p.id));
  const tk = [0, ...U3.map(i => typeof cl.tk[i] === 'number' ? cl.tk[i] : JSON.parse(JSON.stringify(cl.tk[i])))], A = [...katilim(K, V).uefa, ...Object.keys(W).filter(l => S.BUYUK.includes(l)).flatMap(l => siraBul(K, l).slice(3, 9).map(u => [l, u]))].filter(([l, u]) => W[l][u] && u !== K.klp && !ad.has(u));
  const gc = {}; for (const [l, u] of A) gc[u] ??= [l, u, KY.guc11(W[l][u])]; for (const [l, u] of Object.values(gc).sort((a, b) => b[2] - a[2])) { if (tk.length >= 16) break; const i = l === K.l ? K.c.takimlar.findIndex(t => t.ad === u) : -1; if (l === K.l && i < 1) continue; tk.push(i > 0 ? i : S.takim({ ad: u, alt: ULKE[l], ulke: ULKE[l], renk: forma(u), L: kirp(W[l][u].filter(o => !ben.has(o[8]))).map(KY.lg) })); }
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
    const y = S.takim({ ad: t.ad, alt: t.alt, ulke: t.ulke, renk: t.renk, L: L.map(KY.lg) }), eski = new Map(t.L.map((o, j) => [o[10], t.d[j]])); y.L.forEach((o, j) => { const d = eski.get(o[10]); if (d && d.kx) y.d[j].kx = d.kx; }); c.tk[i] = y; }
  return true;
}

/* ---------- sezon içinde ---------- */
const benim = (c, T) => T && T.m.find(m => m[0] === 0 || m[1] === 0);
/* Oynanma günü gelen kupa maçı. Oyuncunun olmadığı turları kendisi oynatır */
function sira(K) {
  for (const c of tumu(K)) { c.yl ??= c.kod === 'mt' && c.notr ? K.mt.tr.y : K.y; c.lg = 'X'; }
  const mc = K.mt && K.mt.c; if (K.kov) return mc && !mc.bitti && !mc.eleme ? siraMil(K, mc) : null; if (mc) { const m = siraMil(K, mc); if (m) return m; } for (const c of K.kup || []) while (!c.bitti && c.h[Math.min(c.i, c.h.length - 1)] <= K.c.i) { if (S.insanMac(c).length) return c; kapat(K, c); } return null;
}
const siraMil = (K, c) => { while (!c.bitti && c.h[Math.min(c.i, c.h.length - 1)] <= K.c.i) { if (S.insanMac(c).length) { g.MILLI.esitle(K, c); return c; } g.MILLI.kapat(K, c); } return null; };
/* Kulübün kupaları ve milli takımın yarışı */
const tumu = K => [...(K.kup || []), ...(K.mt && K.mt.c ? [K.mt.c] : [])];
/* Ödül birimi: kupanın o dönemki parası */
const donemC = y => y < 1992 ? .12 : y < 1999 ? .35 : y < 2010 ? .5 : y < 2018 ? .8 : 1;
const ODUL = { cl: { gir: 15, gal: 2.8, ber: .9, 16: 9.5, 8: 10.5, 4: 12, 2: 15, sam: 6 }, uefa: { gir: 3, gal: .5, ber: .15, 16: 1.5, 8: 2, 4: 3, 2: 5, sam: 5 }, yk: { gir: 0, gal: 0, ber: 0, 16: 0, 8: .05, 4: .1, 2: .2, sam: .5 } };
const odul = (K, kod, ne) => KY.yuv((ODUL[kod][ne] || 0) * (kod === 'yk' ? KY.butce(72, K.l, K.y) : donemC(K.y)));
/* Elenen ve kupası biten yabancı takımların kadrosundan yalnızca gol, asist ve not listesinde görünebilecekler kalır; kayıt küçülür */
function ozetle(K, c) {
  const T = c.tur[c.i], TK = c.tk || c.takimlar, kalan = c.bitti ? [c.sampiyon ?? 0] : T.grup ? null : [...T.m.flatMap(m => [m[0], m[1]]), ...(T.bay || [])]; if (!kalan) return;
  const enc = c.bitti ? Math.max(1, ...TK.filter(t => typeof t !== 'number').flatMap(t => t.d.map(d => ((d.kx || {})[c.ad] || { o: 0 }).o))) : 0;
  TK.forEach((t, i) => { if (typeof t === 'number' || t.oz || kalan.includes(i) || t.insan != null) return; t.oz = 1;
    const al = t.L.map((_, j) => j).filter(j => { const x = (t.d[j].kx || {})[c.ad]; return x && (x.g || x.a > 1 || x.n / x.o > 7.3 && x.o >= Math.max(2, enc * .5)); }); t.L = al.map(j => t.L[j].slice(0, 11)); t.d = al.map(j => ({ kx: { [c.ad]: t.d[j].kx[c.ad] } })); t.ilk = []; });
}
/* Turu bitirir; oyuncunun maçı varsa para, taraftar, güven işlenir */
function kapat(K, c) {
  if (c.kod === 'mt') return g.MILLI.kapat(K, c); const T = c.tur[c.i], m = benim(c, T), key = c.kod === 'yk' ? 'kupa' : 'avrupa'; if (!c.gir) { c.gir = 1; const o = odul(K, c.kod, 'gir'); if (o) KY.isle(K, key, o); }
  S.turBitir(c); const Y = c.tur[c.i], ic = m && benim(c, Y) && !c.bitti;
  if (m) { K.bq = null; K.bson = null; K.dlkS = null;   // basın sorusu o haftaya aittir, kupa maçından sonra kapanır
    const ev = m[0] === 0, r = c.takimlar[ev ? m[1] : m[0]], f = (m[2][0] - m[2][1]) * (ev ? 1 : -1), o = odul(K, c.kod, f > 0 ? 'gal' : f ? '' : 'ber'), b = K.c.takimlar[0]; KY.rekor(K, r.ad, f, c.ad); if (o) KY.isle(K, key, o);
    if (ev && !T.notr) { K.dolu = kis(KY.doluluk(K, r.guc - b.guc) + (c.kod === 'cl' ? 12 : 0), 15, 100); KY.isle(K, 'bilet', K.gelir * .36 / (K.c.tur.length / 2) * K.dolu / 72 * KY.BILET[K.bilet].c * (c.kod === 'cl' ? 1.4 : c.kod === 'uefa' ? 1.1 : .7) * KY.statC(K)); }
    KY.tarOyna(K, f > 0 ? 1.5 : f ? -1 : 0);
    if (T.eleme && T.ayak !== 1) { const gec = m[m[2][4]] === 0, bek = r.guc > b.guc + 2;
      if (!gec) { K.guven = kis(KY.yuv(K.guven - (bek ? 1 : 4)), 0, 100); KY.tarOyna(K, bek ? -2 : -5); KY.tepki(K, bek ? -1 : -2, `${c.ad} vedasına ${bek ? 'üzülüyorlar' : 'kızgınlar'}.`); KY.haber(K, `${c.ad}: ${r.ad} karşısında elendik (${T.tad.toLocaleLowerCase('tr')}).`); }
      else if (T.eleme === 2) { KY.isle(K, key, odul(K, c.kod, 'sam')); const p = { cl: [18, 9, 20], uefa: [12, 6, 15], yk: [7, 3, 8] }[c.kod]; K.guven = kis(K.guven + p[0], 0, 100); KY.itb(K, p[1]); KY.tarOyna(K, p[2]); KY.tepki(K, 3, `${c.ad} zaferini sokaklarda kutluyorlar.`, 3); KY.haber(K, `${c.ad} bizim! Finalde ${r.ad} yenildi.`); if (c.kod === 'cl') K.boy = Math.min(91, K.boy + .5); }
      else { K.guven = kis(K.guven + (c.kod === 'yk' ? 2 : 4), 0, 100); if (c.kod !== 'yk') { KY.itb(K, 1); K.boy = Math.min(91, K.boy + (c.kod === 'cl' ? .2 : .12)); } KY.tarOyna(K, 4); KY.tepki(K, bek ? 2 : 1, `${r.ad} elendi, bayram ediyorlar.`); } }
  }
  if (Y && Y.eleme && Y.ayak !== 2 && !c.bitti && [...Y.m.flat(), ...(Y.bay || [])].includes(0)) { const o = odul(K, c.kod, Y.eleme); if (o && c.tur.length > 1) KY.isle(K, key, o); if (T.grup) { K.guven = kis(K.guven + 5, 0, 100); KY.itb(K, 1); K.boy = Math.min(91, K.boy + (c.kod === 'cl' ? .25 : .12)); KY.haber(K, `${c.ad} grubundan çıktık. Rakip ${rakip(c, Y)}.`); } }
  else if (T.grup && !c.bitti && c.tur[c.i].eleme && !ic) { const uc = K.y >= 1999 && c.kod === 'cl' && !K.kov && c.gruplar.some(x => x.includes(0) && S.tablo(x, S.grupMac(c))[2]?.i === 0); if (uc) K.uc3 = 1; KY.haber(K, uc ? `${c.ad} grubunu üçüncü bitirdik, yolumuza ${avrAd('uefa', K.y)} ile devam ediyoruz.` : `${c.ad} grubundan çıkamadık.`); KY.tarOyna(K, uc ? -1 : -4, uc ? `Şimdi gözler ${avrAd('uefa', K.y)} kupasında.` : `${c.ad} vedasına üzülüyorlar.`); }
  if (c.bitti) { const s = c.takimlar[c.sampiyon]; if (c.kod === 'yk') K.sonKupa = { l: K.l, y: K.y, u: s.ad }; else if (c.sampiyon === 0) K.avrSam = { l: K.l, y: K.y, u: K.klp }; if (c.sampiyon) KY.haber(K, `${c.ad} şampiyonu ${s.ad} oldu.`); }
  if (!K.uc3) ozetle(K, c); KY.cagir(K);   // üçüncü bittiysek kadrolar ucuncu() içinde taşınınca kısaltılır
}
const rakip = (c, T) => { const m = benim(c, T); return m ? c.takimlar[m[0] === 0 ? m[1] : m[0]].ad : ''; };
/* Takım kupada mı: 'var' | 'yok' | 'samp' */
function durumu(c) { if (c.bitti) return c.sampiyon === 0 ? 'samp' : 'yok'; const T = c.tur[c.i]; if (T.grup) return 'var'; return [...T.m.flatMap(m => [m[0], m[1]]), ...(T.bay || [])].includes(0) ? 'var' : 'yok'; }
/* Avrupa'ya gitmek için gereken sıra (gelecek sezon) */
const hedefler = K => ({ yok: !avrVar(K.l), ust: S.ligOz(K.l).ust, cl: clN(K.l, K.y + 1), uefa: clN(K.l, K.y + 1) + uefaN(K.l, K.y + 1), yasak: yasak(K.l, K.y + 1), clAd: avrAd('cl', K.y + 1), uefaAd: avrAd('uefa', K.y + 1) });
const D = { ozetle, ucuncu, kisalan, tamla, yay, tumu, bagla, katilim, avrupasi, kur, sira, kapat, durumu, hedefler, odul, avrAd, YK, benim };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.KUPALAR = D;
})(typeof window !== 'undefined' ? window : globalThis);
