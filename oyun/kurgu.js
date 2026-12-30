'use strict';
/* 2026-27'den sonrası: gerçek veri biter, dünya yaşlanarak kendi yoluna gider. Bu yıllar oyunda "kurgu" diye yazılır.
   Her kariyerin bir tohumu vardır (K.kg). Aynı tohum aynı dünyayı verir, bu yüzden dünya kayda yazılmaz, her açılışta 2025 kadrolarından yeniden kurulur.
   Satır: [ad, no, mevkiler, yaş, güç, 6 özellik, '', doğum, kimlik, 0]. Uydurma oyuncunun kimliği -1e9'dan küçüktür */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), kis = KY.kis, zar = KY.zar, BAS = KY.SON, SONK = KY.SONK;
const MVS = [['KL'], ['KL'], ['KL'], ['STP'], ['STP'], ['STP'], ['STP'], ['BEK'], ['BEK'], ['BEK'], ['BEK'], ['DOS', 'OS'], ['DOS'], ['OS'], ['OS', 'DOS'], ['OS', 'OOS'], ['OOS'], ['KNT'], ['KNT', 'OOS'], ['KNT', 'SF'], ['KNT'], ['SF'], ['SF'], ['SF', 'KNT']];
/* Bir yazda güç değişimi: genç yükselir, 30'dan sonra düşer. Yetenek oyuncuya bağlıdır, hep aynı kalır */
function deg(sd, id, yas, y, ov, kl) {
  const a = kl ? yas - 3 : yas, b = a <= 18 ? 3.2 : a <= 20 ? 2.6 : a <= 22 ? 1.9 : a <= 24 ? 1 : a <= 26 ? .4 : a <= 29 ? 0 : a <= 31 ? -.9 : a <= 33 ? -1.9 : a <= 35 ? -2.8 : -4, yt = .2 + Math.pow(zar(sd, id, 'yt'), 1.6) * 1.9;
  return Math.round(b > 0 ? b * yt * kis((97 - ov) / 24, .12, 1.15) + (zar(sd, id, y) - .5) * 1.6 : b * (1.35 - zar(sd, id, 'yt') * .6) + (zar(sd, id, y) - .5) * 1.8);
}
const birak = (sd, id, yas, y, ov) => yas >= 41 || yas >= 33 && zar(sd, id, y, 'b') < (yas - 32) * .11 - (ov > 78 ? .12 : 0);
const tavan = (sd, id, yas, y, ov, kl) => { let m = ov, o = ov; for (let i = 1; i <= 6; i++) { o += deg(sd, id, yas + i, y + i, o, kl); m = Math.max(m, o); } return Math.min(99, m); };
const YL = () => (g.ANTRENMAN || require('./antrenman.js')).yasla, oyna = (oz, d) => oz.map(x => kis(x + d, 12, 99)), ort = L => KY.guc11(L), ULKE = {};
const adlar = u => (ULKE[u] ||= ((g.ADLAR || {})[u] || (g.ADLAR || {})['İngiltere'] || Object.values(g.ADLAR || { x: ['Oyuncu', 'Genç'] })[0]).map(x => x.split(',')));
/* Uydurma oyuncu: özellikleri aynı mevkideki gerçek bir oyuncudan ölçeklenir */
function yeni(sd, y, n, ulke, mv, yas, ov, kal) {
  const id = -(1e9 + (y - BAS) * 1e6 + n), U = Object.keys(g.ADLAR || {}), r = k => zar(sd, id, k), u = r('u') < .7 || !U.length ? ulke : U[Math.floor(r('u2') * U.length)], [A, B] = adlar(u), k = kal.length ? kal[Math.floor(r('k') * kal.length)] : null; ov = Math.round(kis(ov, 45, 92));
  return [`${A[Math.floor(r('a') * A.length)]} ${B[Math.floor(r('s') * B.length)]}`, 0, mv, yas, ov, k ? oyna(k[5], ov - k[4]) : Array(6).fill(ov), '', y + 1 - yas, id, 0];
}
function nolar(L) { const d = new Set(); for (const o of L) if (o[1] && !d.has(o[1])) d.add(o[1]); else { let n = o[2][0] === 'KL' ? 1 : 2; while (d.has(n)) n++; o[1] = n; d.add(n); } return L; }
const YENILIG = ['E2', 'E3', 'S2', 'I2', 'F2', 'T2'];
let ON = {};   // { sd, V: { yıl: kadrolar }, A: { yıl: Avrupa }, H: { yıl: haberler } }
const dizine = (l, y, V, sira) => { const t = {}; sira.forEach((u, i) => t[u] = [Math.round(ort(V[l][u])), i + 1]); Object.defineProperty(g.LIGLER[l], y, { value: { n: sira.length, t, kurgu: 1 }, enumerable: false, configurable: true, writable: true }); };
/* Kulübün gerçek tarihteki ağırlığı: altyapısı ve çektiği oyuncu buna bağlıdır, dünya yıllar geçse de tanınır kalır */
const capa = (l, u) => { let e = 0, n = 0; for (let y = BAS - 9; y <= BAS; y++) for (const x of (!ON.esk || l[0] === 'D') && S.ZINCIR.find(z => z.includes(l)) || [l]) { const v = ((g.LIGLER[x] || {})[y] || { t: {} }).t[u]; if (v) { e += v[0]; n++; } } return n ? e / n - (10 - Math.min(10, n)) * .8 : 60; };
/* Güç dağılımı 2025'teki gibi kalır: herkes sırasına denk gelen güce çekilir, yıldız sayısı yıldan yıla şişmez */
function ayarla(V, HD) { const A = Object.values(V).flatMap(x => Object.values(x)).flat().sort((a, b) => b[4] - a[4] || a[8] - b[8]), N = A.length, M = HD.length, T = {}; A.forEach((o, i) => { const h = HD[Math.min(M - 1, Math.floor(i / N * M))], v = Math.round(o[4] * .35 + h * .65), d = v - o[4]; (T[o[4]] ||= [0, 0])[0] += d; T[o[4]][1]++; if (d) { o[4] = v; o[5] = oyna(o[5], d); } }); return T; }
/* Oyuncunun kadrosu da aynı ölçekten geçer, yoksa kendi takımı dünyadan hızlı büyür */
const uyar = (y, ov) => { const T = ON.T && ON.T[y], t = T && T[ov]; return t && t[1] > 3 ? Math.round(ov + t[0] / t[1]) : ov; };
/* Bir sonraki yılın dünyası */
function ilerlet(sd, V0, y) {
  const V = {}, H = { b: [], t: [], g: [], d: [] }; let n = 0; const HP = {}; for (const l in V0) for (const u in V0[l]) for (const o of V0[l][u]) (HP[o[2][0]] ||= []).push(o);
  const kalip = (mv, ov) => { const L = HP[mv] || []; const R = []; for (let i = 0; i < 40 && R.length < 4 && L.length; i++) { const o = L[Math.floor(zar(sd, y, n, i) * L.length)]; if (Math.abs(o[4] - ov) < 9) R.push(o); } return R.length ? R : L.slice(0, 1); };
  const uret = (l, mv, yas, ov) => yeni(sd, y, ++n, S.LIGA[l][1], mv, yas, ov, kalip(mv[0], ov));
  for (const l in V0) { V[l] = {};
    for (const u in V0[l]) { const L = [], q = ort(V0[l][u]) * .2 + capa(l, u) * .8;
      for (const o of V0[l][u]) { const yas = y + 1 - o[7], kl = o[2][0] === 'KL'; if (birak(sd, o[8], yas, y, o[4])) { if (o[4] >= 80 && o[8] > 0) H.b.push([o[0], u, yas, o[4], o[8]]); continue; } const d = deg(sd, o[8], yas, y, o[4], kl), ov = kis(o[4] + d, 40, 98); L.push([o[0], o[1], o[2], yas, ov, YL()(o[5], ov - o[4], o[2], yas), '', o[7], o[8], 0]); }
      L.sort((a, b) => b[4] - a[4]); while (L.length > 27) { const i = L.map((o, i) => [i, o[4] - (o[3] < 22 ? -8 : 0)]).sort((a, b) => a[1] - b[1])[0][0]; L.splice(i, 1); }
      // altyapı: boşalan mevkilere gençler
      const say = m => L.filter(o => o[2][0] === m).length, IS = { KL: 3, STP: 4, BEK: 4, DOS: 2, OS: 3, OOS: 1, KNT: 3, SF: 3 }; let ek = 0;
      const genc = m => { const c = MVS.filter(x => x[0] === m), mv = c[Math.floor(zar(sd, y, n, 'm') * c.length)] || [m], yas = 17 + Math.floor(zar(sd, y, n, 'y') * 4), o = uret(l, mv, yas, Math.min(71, q - 17 + (yas - 17) * 1.7 + Math.pow(zar(sd, y, n, 'o'), 3) * 10)); L.push(o); ek++; if (tavan(sd, o[8], yas, y, o[4], m === 'KL') >= 87) H.g.push([o[0], u, yas, o[4], o[8]]); };
      for (const m in IS) while (say(m) < IS[m] && ek < 9) genc(m); while (L.length < 22 || ek < 2) genc(['OS', 'KNT', 'STP', 'SF', 'BEK', 'DOS'][n % 6]); V[l][u] = L; } }
  // transfer: kulübüne büyük gelen oyuncu daha güçlü bir kulübe gider, yerine o kulübün yedeği gelir
  const K_ = []; for (const l in V) for (const u in V[l]) K_.push([l, u, ort(V[l][u])]); const buyuk = K_.slice().sort((a, b) => b[2] - a[2]); let sy = 0;
  for (const [l, u, q] of K_) { const A = V[l][u].filter(o => o[4] >= q + 4 && o[3] < 32 && zar(sd, y, o[8], 't') < .42).sort((a, b) => b[4] - a[4]).slice(0, 2);
    for (const o of A) { const ad = buyuk.filter(k => k[2] > q + 1.5 && k[2] > o[4] - 6 && k[2] < o[4] + 3); if (!ad.length) continue; const h = ad[Math.floor(zar(sd, y, o[8], 'h') * Math.min(ad.length, 14))], H_ = V[h[0]][h[1]], y_ = H_.filter(x => x[2][0] === o[2][0]).sort((a, b) => a[4] - b[4])[0]; if (!y_ || y_[4] >= o[4]) continue;
      V[l][u].splice(V[l][u].indexOf(o), 1); H_.splice(H_.indexOf(y_), 1); o[1] = 0; y_[1] = 0; H_.push(o); V[l][u].push(y_); sy++; if (o[4] >= 82) H.t.push([o[0], u, h[1], o[4], o[8]]); } }
  // lig sırası, düşen ve çıkanlar
  const SIRA = {}; for (const l in V) SIRA[l] = Object.keys(V[l]).map(u => [u, ort(V[l][u]) + (zar(sd, y, u, 's') - .5) * 9]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return { V, H, SIRA, uret, sy };
}
/* Sezon bitince ligler arası yer değişimi bir sonraki yılın kadrolarına işlenir */
/* LG: oyuncunun ligi biten sezonda nasıl bittiyse { l, u: sıra, k: kulübü }. Düşen ve çıkanlar o ligde bu tablodan belli olur */
function degis(sd, V, SIRA, y, uret, H, LG) {
  const tasi = (a, b, L) => { for (const u of L) { V[b][u] = V[a][u]; delete V[a][u]; } };
  if (LG && V[LG.l]) { const l = LG.l, u = LG.k, T = LG.u;
    // kulübün bu dünyada başka yerdeyse, onun yerine ligde görünmeyen takımla yer değişir
    if (!V[l][u]) { const y_ = Object.keys(V[l]).find(x => !T.includes(x)), es = Object.keys(V).find(x => V[x][u]); if (y_) { const a = V[l][y_]; delete V[l][y_]; if (es) { V[l][u] = V[es][u]; delete V[es][u]; V[es][y_] = a; SIRA = { ...SIRA, [es]: SIRA[es].map(x => x === u ? y_ : x) }; } else V[l][u] = a; } }
    SIRA = { ...SIRA, [l]: [...T.filter(x => V[l][x]), ...Object.keys(V[l]).filter(x => !T.includes(x))] }; }
  const say = l => LG && LG.l === l ? KY.dusen(LG.u.length) : l[0] === 'D' ? 2 : 3, zin = S.ZINCIR.map(z => z.filter(l => V[l])).filter(z => z.length > 1), ara = new Set(zin.flatMap(z => z.slice(0, -1))), son = new Set(zin.map(z => z[z.length - 1]));
  /* Aynı ülkenin ligleri: alttan çıkan yukarı, sona kalan aşağı. İkinci takımlar yükselmez (alt liglerden önce başlamış kurguda eskisi gibi). Önce hepsi seçilir, sonra taşınır */
  for (const z of zin) { const T = []; for (let i = 0; i + 1 < z.length; i++) { const c = LG && LG.l === z[i + 1] && LG.p ? S.cikan(SIRA[z[i + 1]], say(z[i]), LG.p) : SIRA[z[i + 1]].filter(u => !V.E2 || !S.yedekMi(u)).slice(0, say(z[i])); T.push([z[i], z[i + 1], SIRA[z[i]].slice(-c.length), c]); } T.forEach(([a, b, d, c], i) => { tasi(a, b, d); tasi(b, a, c); if (!i) H.d.push([a, d, c]); }); }
  for (const l in V) { if (ara.has(l)) continue; const k = son.has(l) ? 3 : KY.dusen(SIRA[l].length) - (SIRA[l].length < 14 && !(LG && LG.l === l) ? 1 : 0), G = g.LIGLER[l], top = new Set(Object.values(V).flatMap(x => Object.keys(x))), hv = new Map(); for (const yy of Object.keys(G)) if (+yy > 2004) for (const u in G[yy].t) if (!top.has(u)) hv.set(u, (hv.get(u) || 0) + 1); if (LG && LG.l === l && !LG.u.includes(LG.k)) hv.delete(LG.k);   // kulübümüz o sezonu alt ligde oynadıysa kendi sonucuyla döner (ligBasla), kurayla değil
    const A = [...hv].map(([u, n]) => [u, n + zar(sd, y, u, 'c') * 12]).sort((a, b) => b[1] - a[1]).slice(0, k).map(x => x[0]), D_ = SIRA[l].filter(u => V[l][u]).slice(-A.length); if (!A.length) continue; const tb = SIRA[l].filter(u => V[l][u]).slice(-6).reduce((a, u, i, L) => a + ort(V[l][u]) / L.length, 0);
    A.forEach((u, i) => { const eski = V[l][D_[i]]; delete V[l][D_[i]]; const f = MVS.map(mv => { const yas = 18 + Math.floor(zar(sd, y, u, mv[0], n_++) * 16); return uret(l, mv, yas, Math.max(tb, capa(l, u) - 2) - 4 - Math.max(0, 24 - yas) * 1.4 + (zar(sd, y, u, n_) - .5) * 10); }); eski.sort((a, b) => b[4] - a[4]).slice(0, 3).forEach(o => { const j = f.findIndex(x => x[2][0] === o[2][0] && x[4] < o[4]); if (j >= 0) f[j] = o; }); V[l][u] = f; }); H.d.push([l, D_, A]); }
}
let n_ = 0;
/* Taban: son gerçek yılın kadroları. Oyuncunun o yılki liginde gerçektekinden başka kulüpler varsa onun listesi geçer, dosyada olmayan kulübün kadrosu kayıttadır (LG[BAS].ek) */
const tabanKur = (V, x) => !x || !x.ek || !V[x.l] ? V : KY.kadroDiz({ ...V }, { [x.l]: x.u, ...(x.oy || {}) }, u => x.ek[u] && x.ek[u].map(o => KY.buyut(o, BAS)));
/* y yılının kadroları. V25: gerçek son yıl */
function yil(y, sd, V25, LG) {
  LG ||= {}; const esk = LG.esk ? 1 : 0; if (esk !== (ON.esk || 0)) ON = {};
  /* Alt ligler gelmeden kurgu yıllarına girmiş kayıt: dünya bozulmasın diye yalnızca o günkü ligler yaşar */
  if (esk) { const Y = {}; for (const l in V25) if (!YENILIG.includes(l)) Y[l] = V25[l]; V25 = Y; for (const l of YENILIG) for (let k = BAS + 1; k <= SONK; k++) if (g.LIGLER[l]) delete g.LIGLER[l][k]; }
  if (ON.sd === sd) for (let k = BAS + 1; k <= y; k++) if (ON.V[k] && (ON.I || {})[k] !== JSON.stringify(LG[k - 1] || 0)) { for (let j = k; j <= SONK; j++) delete ON.V[j]; break; }
  const x = LG[BAS], tb = x && x.ek ? JSON.stringify([x.l, x.u, Object.keys(x.ek), x.oy]) : '';
  if (ON.sd !== sd || ON.tb !== tb) { const V0 = tabanKur(V25, x); ON = { sd, tb, esk, V: { [BAS]: V0 }, S: {}, H: {} }; ON.S[BAS] = Object.fromEntries(Object.keys(V0).map(l => { const sr = u => (g.LIGLER[l][BAS].t[u] || [0, 99])[1]; return [l, Object.keys(V0[l]).sort((a, b) => sr(a) - sr(b))]; })); }
  for (let k = BAS + 1; k <= y; k++) if (!ON.V[k]) { n_ = 0; const r = ilerlet(sd, ON.V[k - 1], k); degis(sd, r.V, ON.S[k - 1], k, r.uret, r.H, LG[k - 1]); (ON.I ||= {})[k] = JSON.stringify(LG[k - 1] || 0); for (const l in r.V) for (const u in r.V[l]) nolar(r.V[l][u]); ON.D ||= Object.values(V25).flatMap(x => Object.values(x)).flat().map(o => o[4]).sort((a, b) => b - a); (ON.T ||= {})[k] = ayarla(r.V, ON.D); ON.V[k] = r.V; ON.H[k] = r.H; ON.S[k] = Object.fromEntries(Object.keys(r.V).map(l => [l, Object.keys(r.V[l]).map(u => [u, ort(r.V[l][u]) + (zar(sd, k, u, 's') - .5) * 9]).sort((a, b) => b[1] - a[1]).map(x => x[0])])); }
  for (let k = BAS + 1; k <= y; k++) for (const l in ON.V[k]) dizine(l, k, ON.V[k], ON.S[k][l]); return ON.V[y];
}
/* Avrupa kupalarının öteki kulüpleri: ligi olanlar o yılın kadrosuyla, olmayanlar yaşlanarak gelir */
function avrupa(y, sd, A25) {
  const V = ON.V[y], yer = {}; for (const l in V) for (const u in V[l]) yer[u] = V[l][u]; const R = {};
  for (const u in A25) { if (yer[u]) { R[u] = [A25[u][0], Math.round(ort(yer[u])), yer[u]]; continue; } let L = A25[u][2]; for (let k = BAS + 1; k <= y; k++) L = L.map((o, i) => { const yas = k + 1 - o[7], mv = o[2]; if (birak(sd, o[8], yas, k, o[4])) return yeni(sd, k, 9e5 + Math.floor(zar(u, i) * 99999), A25[u][0], mv, 18, o[4] - 7, [o]); const ov = kis(o[4] + deg(sd, o[8], yas, k, o[4], mv[0] === 'KL'), 40, 98); return [o[0], o[1], mv, yas, ov, YL()(o[5], ov - o[4], o[2], yas), '', o[7], o[8], 0]; }); R[u] = [A25[u][0], Math.round(ort(L)), nolar(L.map(o => o.slice()))]; }
  return R;
}
const haber = y => ON.H && ON.H[y];
const D = { uyar, yil, avrupa, haber, deg, birak, tavan, BAS, SONK };
if (typeof module === 'object' && module.exports) module.exports = D; g.KURGU = D;
})(typeof window === 'object' ? window : globalThis);
