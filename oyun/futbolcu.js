'use strict';
/* Futbolcu kariyeri (Boğaç, 01.01.2027): tek bir futbolcunun hayatı. Ligler, kupalar, kadrolar ve maçlar kariyerle aynı motordan gelir; takımı yapay zekâ hoca yönetir, oyuncu yalnızca kendi hayatını yönetir.
   Gelişim: oyuncunun gerçek yıllık değişimi tabandır. Kararlar o değişimi büyütür ya da küçültür, tavana yaklaşınca yavaşlar. Gerçeğinin üstüne de altına da çıkılabilir.
   F: { id, ad, dog, mv, uy, y, l, klp, ovx (küsuratlı güç), oz (küsuratlı özellikler), pot (gizli tavan), en, mor, ht, tar, un, sos, tak, uyu, pln, od, soz, mnj, krp, spn, ekp, yas_, mal, yat, pr, bek, hab, s (bu sezon), gec, K (o sezonun dünyası) } */
(function (g) {
const M = g.MOTOR || require('./motor.js'), S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), KP = g.KUPALAR || require('./kupalar.js'), AN = g.ANTRENMAN || require('./antrenman.js'), KG = () => g.KURGU || require('./kurgu.js'), ML = () => g.MILLI || require('./milli.js');
const kis = M.kis, R = () => Math.random(), gaus = () => R() + R() + R() + R() + R() + R() - 3, sec = L => L[Math.floor(R() * L.length)], yuv = v => Math.round(v * 1e5) / 1e5;
const kl = F => F.mv[0] === 'KL', ov = F => Math.round(F.ovx), yas = (F, y = F.y) => KY.yasi(F.dog, y), mk = F => Math.max(.12, KY.mkat({ mk: 1, l: F.l, y: F.y }));

/* ---------- seçenekler ---------- */
/* Haftanın boş akşamları. en: enerji, öteki etkiler haftaSonu içinde */
const AKT = {
  din: { ad: 'Erken yat', ac: 'Maça dinç çıkarsın.', en: 4 },
  oz: { ad: 'Özel çalışma', ac: 'Seçtiğin özelliği geliştirir, yorar.', en: -3.5 },
  vid: { ad: 'Maç analizi', ac: 'Hocanın sistemini öğrenirsin, güveni artar.', en: -1 },
  mas: { ad: 'Fizyoterapi', ac: 'Yorgunluğu atar, sakatlık riskini düşürür.', en: 5.5 },
  ail: { ad: 'Aile ve arkadaşlar', ac: 'Moralini ayakta tutar.', en: .5 },
  gec: { ad: 'Gece hayatı', ac: 'Keyiflidir ve tanınırsın ama yorar, gazeteye de düşebilirsin.', en: -7 },
  med: { ad: 'Sponsor çekimi', ac: 'Anlaşmaların bunu ister. Yapmazsan para kesilir.', en: -2 },
  dil: { ad: 'Dil dersi', ac: 'Yabancı ülkede uyumu hızlandırır.', en: -.5 }
};
const GUNL = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'], GUNI = ['Hafif koşu', 'Takım antrenmanı', 'Takım antrenmanı', 'Takım antrenmanı', 'Son idman', 'Maç günü', 'İzin'];
const PLAN0 = ['din', 'oz', 'ail', 'oz', 'din', 'ail', 'vid'];
/* Krampon: a artan, e eksilen özellik (saha oyuncusu / kaleci). r: rahatlık */
const KRP = {
  ok: { ad: 'Volta Ok', mr: 'Volta', a: 0, e: 5, r: 55, f: .0003 }, balyoz: { ad: 'Ferro Balyoz', mr: 'Ferro', a: 1, e: 3, r: 65, f: .00028 }, usta: { ad: 'Poyraz Usta', mr: 'Poyraz', a: 2, e: 0, r: 75, f: .00026 }, firca: { ad: 'Poyraz Fırça', mr: 'Poyraz', a: 3, e: 4, r: 65, f: .0003 }, kalkan: { ad: 'Ferro Kalkan', mr: 'Ferro', a: 4, e: 2, r: 70, f: .00025 }, klasik: { ad: 'Volta Klasik', mr: 'Volta', a: null, e: null, r: 95, f: .0002 }
};
const KRPK = {
  ok: { ad: 'Volta Kanat', mr: 'Volta', a: 0, e: 1, r: 60, f: .0003 }, balyoz: { ad: 'Ferro Mıknatıs', mr: 'Ferro', a: 1, e: 3, r: 70, f: .00028 }, usta: { ad: 'Poyraz Pusula', mr: 'Poyraz', a: 2, e: 0, r: 75, f: .00026 }, firca: { ad: 'Poyraz Yay', mr: 'Poyraz', a: 3, e: 1, r: 60, f: .0003 }, kalkan: { ad: 'Ferro Kule', mr: 'Ferro', a: 4, e: 3, r: 70, f: .00025 }, klasik: { ad: 'Volta Klasik', mr: 'Volta', a: null, e: null, r: 95, f: .0002 }
};
const krpL = F => kl(F) ? KRPK : KRP, KRO = 14;   // bir çift kaç maç dayanır
/* Menajer: p maaştan aldığı pay, m pazarlık, y yurt içi ve d yurt dışı çevresi, s sponsor */
const MNJ = {
  aile: { ad: 'Babanın arkadaşı', ac: 'Neredeyse bedava çalışır, seni korur. Çevresi dar, pazarlığı zayıf.', p: .02, m: .92, y: 1, d: .4, s: .7, un: 0 },
  yerel: { ad: 'Yerel menajer', ac: 'Ülkedeki her başkanı tanır. Yurt dışından az teklif getirir.', p: .05, m: 1, y: 1.8, d: .7, s: 1, un: 0 },
  kurt: { ad: 'Sert pazarlıkçı', ac: 'Maaşını yükseltir. Kulüpler ondan hoşlanmaz, hocanla aran bozulabilir.', p: .08, m: 1.16, y: 1.2, d: 1, s: 1.1, un: 35 },
  dev: { ad: 'Uluslararası ajans', ac: 'Her ülkeden teklif ve reklam getirir. Payı büyüktür, tanınmayanla çalışmaz.', p: .1, m: 1.08, y: 1.2, d: 2, s: 1.6, un: 55 }
};
/* Yaşam: net maaşın ne kadarı gider */
const YSM = { sade: { ad: 'Sade', ac: 'Paran birikir.', o: .22, m: -2 }, rahat: { ad: 'Rahat', ac: 'İyi bir ev, ara sıra tatil.', o: .42, m: 1 }, luks: { ad: 'Lüks', ac: 'Keyfin yerinde ama elinde az para kalır.', o: .72, m: 4 } };
/* Kendi ekibin: y yıllık ücret */
const EKP = { ant: { ad: 'Özel antrenör', ac: 'Özel çalışman daha verimli olur.', y: .07 }, fiz: { ad: 'Fizyoterapist', ac: 'Sakatlık ihtimalin düşer, çabuk dönersin.', y: .05 }, bes: { ad: 'Aşçı ve beslenme uzmanı', ac: 'Her hafta daha çabuk toparlanırsın.', y: .035 } };
const MAL = { araba: { ad: 'Spor araba', ac: 'Keyif verir, göze batar. Değeri çabuk düşer.', f: .09, d: .8 }, aile: { ad: 'Ailene ev', ac: 'Ailenin gözü arkada kalmaz, moralin yükselir.', f: .3, d: 1 }, ev: { ad: 'Kendi evin', ac: 'Kira ödemezsin, yaşam giderin azalır.', f: .8, d: 1.02 }, salon: { ad: 'Evde spor salonu', ac: 'Özel çalışma daha az yorar.', f: .16, d: .7 }, tatil: { ad: 'Yazlık', ac: 'Yazın dinlenmiş dönersin.', f: .6, d: 1.01 }, vakif: { ad: 'Kendi vakfın', ac: 'Çocuklara futbol okulu. Geri satılmaz, taraftar unutmaz.', f: .5, d: 0 } };
/* Yatırım: o yıllık ortalama, s oynaklık */
const YAT = { mev: { ad: 'Banka mevduatı', ac: 'Az kazandırır, kaybettirmez.', o: .02, s: 0 }, gay: { ad: 'Gayrimenkul', ac: 'Yavaş ve çoğu yıl kazançlı.', o: .045, s: .05 }, bor: { ad: 'Borsa', ac: 'İyi yılda çok kazandırır, kötü yılda çok kaybettirir.', o: .075, s: .2 }, res: { ad: 'Restoran ortaklığı', ac: 'Tutarsa büyür, tutmazsa paran gider.', o: .06, s: .38 } };
const SPN = { icecek: 'Spor içeceği', saat: 'Saat markası', tel: 'Telefon operatörü', oyun: 'Bilgisayar oyunu', giyim: 'Giyim markası', bahis: 'Bahis sitesi' };
const SLOT = { KL: 1, STP: 2, BEK: 2, DOS: 2, OS: 2, OOS: 1, KNT: 2, SF: 2 };

/* ---------- başlangıç ---------- */
const haber = (F, m) => { F.hab.unshift({ y: F.y, h: F.K && F.K.c ? Math.min(F.K.c.i + 1, F.K.c.tur.length) : 0, m }); F.hab.length = Math.min(F.hab.length, 40); };
/* Gerçekte bu yıldan sonrakine ne kadar değişti. Kartı biten ya da gelecekte oynayan için oyunun kurgu eğrisi */
const gerOv = (F, y) => { const k = F.kart, i = k ? y + 1 - k[0] : -1; return i >= 0 && i < k.length - 1 ? k[1 + i][0] : null; };
const gerDeg = (F, y = F.y) => { const a = gerOv(F, y), b = gerOv(F, y + 1); return a != null && b != null ? b - a : KG().deg(F.sd, F.id, yas(F, y), y, ov(F), kl(F)); };
/* Görünen potansiyel: gözlemcinin tahmini, yaş ilerledikçe daralır */
const potGor = F => { const a = yas(F), w = a <= 18 ? 6 : a <= 20 ? 5 : a <= 23 ? 3 : a <= 26 ? 2 : 1, m = F.pot + F.ph * w / 6; return [Math.round(Math.max(ov(F), m - w)), Math.round(kis(Math.max(ov(F), m + w), 0, 99))]; };
function yeni(V, kart, y, l, u, id, uy) {
  const o = V[l][u].find(x => x[8] === id); if (!o) return null; const sd = 1 + Math.floor(R() * 1e6), a = KY.yasi(o[7], y), tp = kart ? Math.max(...kart.slice(1).filter((_, i) => kart[0] + i >= y + 1).map(x => x[0]), o[4]) : o[4];
  const F = { v: 1, sd, id, ad: o[0], dog: o[7], mv: o[2].slice(), no: o[1] || 20, uy: uy || '', kart: kart || null, bas: y, y, l, klp: u, ovx: o[4], oz: o[5].slice(0, 6), en: 92, mor: 60, ht: 50, tar: 50, un: Math.round(kis((o[4] - 56) * 1.7, 2, 90)), sos: 60, tak: 55, uyu: 100, pln: PLAN0.slice(), od: null, mnj: 'aile', krp: { k: 'klasik', n: 0 }, spn: [], ekp: {}, yas_: 'rahat', mal: {}, yat: {}, pr: 0, top: { maas: 0, spn: 0, prim: 0, gid: 0, yat: 0 }, bek: [], hab: [], son: [], gec: [], od_: [], cap: 0, mg: 0, lg: {} };
  F.pot = kis(Math.max(tp, a <= 23 ? KG().tavan(sd, id, a, y, o[4], kl(F)) - 3 : o[4]) + 2.5 + gaus() * 2.6, o[4] + (a < 24 ? 2 : 0), 98); F.ph = (R() - .5) * 8; F.uyu = yurt(F, l) ? 100 : 45;
  F.soz = { m: yuv(KY.maasT(ov(F)) * mk(F)), b: y + (a < 21 ? 3 : 2), g: 0 }; F.pr = yuv(F.soz.m * .25); F.soz.g = yuv(F.soz.m * .004); return F;
}
const yurt = (F, l) => !F.uy || F.uy.split('/').some(u => u === S.LIGA[l][1] || (u === 'Batı Almanya' || u === 'Doğu Almanya') && S.LIGA[l][1] === 'Almanya' || u === 'Birleşik Krallık' && ['İngiltere', 'İskoçya', 'Galler'].includes(S.LIGA[l][1]));
const satir = F => [F.ad, F.no, F.mv, yas(F), ov(F), F.oz.map(Math.round), '', F.dog, F.id, 0, 0, 0];

/* ---------- sezonun dünyası ---------- */
/* Gerçek kadrolar, yalnızca bizim oyuncu kendi kulübünde. Kulüp oyunda başka ligdeyse oraya taşınır, yerine en zayıf takım gider */
function dunya(F, V, eski) {
  const W = {}, u = F.klp; let yer = null; for (const l in V) { W[l] = { ...V[l] }; for (const k in W[l]) { if (W[l][k].some(o => o[8] === F.id)) W[l][k] = W[l][k].filter(o => o[8] !== F.id); if (k === u) yer = l; } }
  if (!W[F.l]) F.l = yer || Object.keys(W)[0]; let H = yer ? W[yer][u] : null; if (!H) { const v = new Set(Object.values(W).flatMap(x => Object.values(x)).flat().map(o => o[8]).filter(i => i > 0)); H = (eski || []).filter(o => o[8] !== F.id && !(o[8] > 0 && v.has(o[8]))); }
  if (yer !== F.l) { if (yer) delete W[yer][u]; const G = ((g.LIGLER[F.l] || {})[F.y - 1] || { t: {} }).t, A = Object.keys(W[F.l]), N = A.filter(k => !G[k]), z = (N.length ? N : A).sort((a, b) => KY.guc11(W[F.l][a]) - KY.guc11(W[F.l][b]))[0]; if (z) { if (yer) W[yer][z] = W[F.l][z]; delete W[F.l][z]; } }
  const no = new Set(H.map(o => o[1])); if (no.has(F.no)) { let n = F.mv[0] === 'KL' ? 12 : 7; while (no.has(n)) n++; F.no = n; }
  W[F.l][u] = [...H, satir(F)].sort((a, b) => b[4] - a[4]); return W;
}
function sezonAc(F, V, av, ger, forma) {
  const es = F.K && F.K.c ? F.K.c.takimlar[0].L.filter((_, i) => !F.K.c.takimlar[0].d[i].st).map(o => [...o.slice(0, 6), '', o[11] || 0, o[10], 0]) : null, W = dunya(F, V, F.esKlp === F.klp ? es : null), K = KY.baslat(W, F.y, F.l, F.klp, ger, forma);
  if (F.sonSira && F.sonSira.y === F.y - 1) K.sonSira = F.sonSira; if (F.sonKupa) K.sonKupa = F.sonKupa; K.P = K.P.filter(p => p.id === F.id); KP.kur(K, W, av, forma); K.c.takimlar[0].alt = ''; F.K = K; F.s = { o: 0, ilk: 0, dk: 0, g: 0, a: 0, n: 0, tm: 0, sak: 0, bas: ov(F), mb: F.top.maas, hg: 0, gor: 0 }; F.mil = null; F.son = F.son.slice(-3); F.asama = null; F.ayr = 0; delete F.ozet; delete F.tkl; return K;
}
const bagla = F => { if (F.K) KP.bagla(F.K); return F; };
/* Gerçek kadrolardan oyuncuyu çıkarır: kendine rakip olmasın */
const suz = (F, V) => Object.fromEntries(Object.entries(V).map(([l, T]) => [l, Object.fromEntries(Object.entries(T).map(([u, L]) => [u, L.some(o => o[8] === F.id) ? L.filter(o => o[8] !== F.id) : L]))]));
const ind = (F, t) => t.L.findIndex((o, i) => o[10] === F.id && !t.d[i].st), ben = F => { const t = F.K.c.takimlar[0], i = ind(F, t); return i < 0 ? null : t.d[i]; };

/* ---------- maç ---------- */
/* Sıradaki iş: { c, m } maç, { c, bay } maçsız hafta, null sezon bitti. Oyuncunun olmadığı kupa turlarını sira kendisi oynatır */
function siradaki(F, W, forma) {
  const K = F.K; if (K.uc3) KP.ucuncu(K, W, forma); const k = KP.sira(K); if (k) return { c: k, m: S.insanMac(k)[0] };
  const c = K.c; if (c.bitti) return null; const m = S.insanMac(c)[0]; return m ? { c, m } : { c, bay: 1 };
}
/* Kramponun o maçtaki etkisi: ilk iki maç ayağa alışma, ömrünün sonunda etkisi biter */
const krpGuc = F => { const k = F.krp, d = krpL(F)[k.k]; return !d || d.a == null ? 0 : k.n < 2 ? .5 : k.n < KRO - 3 ? 1 : k.n < KRO ? .5 : 0; };
const krpOz = F => { const d = krpL(F)[F.krp.k], g_ = krpGuc(F), z = F.oz.map(Math.round); if (g_) { z[d.a] = Math.min(99, z[d.a] + Math.round(2.4 * g_)); z[d.e] -= 1; } if (F.krp.n >= KRO) z[kl(F) ? 1 : 2] -= 2; return z; };
/* Hocanın gözündeki güç: antrenmanda gördüğü, güveni ve son maçların notu */
const form = F => { const L = F.son.filter(x => x.n).slice(-5); return L.length ? L.reduce((a, x) => a + x.n, 0) / L.length : 6.6; };
const gozde = F => ov(F) + kis((F.ht - 50) * .07, -3.5, 3.5) + kis((form(F) - 6.7) * 1.8, -2, 2);
function macKur(F, c, m) {
  const t = c.takimlar[0], j = ind(F, t), ev = m[0] === 0, r = t.L[j], ins = t.insan, es = j < 0 ? null : r[4];
  if (j >= 0) { const d = t.d[j]; d.k = Math.round(F.en); d.m = Math.round(F.mor); t.L[j] = r.slice(); t.L[j][4] = Math.round(gozde(F)); t.L[j][5] = F.oz.map(Math.round); } t.insan = null; let KS;
  try { KS = [S.kadro(c, 0, ev, true), S.kadro(c, m[ev ? 1 : 0], !ev, true)]; } finally { t.insan = ins; if (j >= 0) { t.L[j] = r; r[4] = ov(F); r[5] = F.oz.map(Math.round); } }
  const i = KS[0].oyuncular.findIndex(o => o.asil === j); if (i >= 0) { const o = KS[0].oyuncular[i], z = r.slice(); z[5] = krpOz(F); KS[0].oyuncular[i] = { ...M.oyuncu(z), yil: o.yil, asil: j, kond0: o.kond0, mor0: o.mor0 }; } KS[0].tur = 'Senin takımın';
  const sk = j < 0 ? 0 : t.d[j].sk, cz = j < 0 ? 0 : S.cezaK(c, t.d[j]).cz; return { c, m, ev, KS, j, i, ilk: KS[0].ilk.includes(i) && i >= 0 ? 1 : 0, sk, cz, el: !!c.tur[c.i].eleme, ku: S.kural(c, m, ev ? 0 : 1), es };
}
const hizli = x => M.hizli(x.KS[0], x.KS[1], { ...x.ku, fark: x.ku.saha < 0 || S.evSah(x.c, x.m) >= 0 ? .5 : 1 });
const dLim = (F, a, v) => { const e = F[a]; F[a] = Math.round(kis(F[a] + v, 0, 100) * 10) / 10; return Math.round(F[a] - e); };
/* Maç işlenir, oyuncunun payına düşen yazılır. ml: milli maç, kulüp takvimine dokunmaz */
function macBitir(F, x, mac, ml) {
  const { c, m, KS, j } = x, t = c.takimlar[0], o = mac.tk[0].L.find(q => q.asil === j), oy = !!o && o.dk > 0, [a, b] = mac.tk.map(q => q.gol), z = mac.kazanan === 0 ? 1 : mac.kazanan === 1 ? -1 : a > b ? 1 : a < b ? -1 : 0, tur = S.turAdi(c.tur[c.i], m); S.isle(c, mac, KS, m, x.el);
  const d = j >= 0 ? t.d[j] : {}, not = oy ? Math.round(o.not * 10) / 10 : 0, r = { r: c.takimlar[m[x.ev ? 1 : 0]].ad, ev: x.ev ? 1 : 0, s: [a, b], z, dk: oy ? Math.round(o.dk) : 0, ilk: x.ilk, g: oy ? o.gol : 0, a: oy ? o.asist : 0, n: not, tur, kp: c === (F.K && F.K.c) ? '' : c.ad, ne: x.sk ? 'sk' : x.cz ? 'cz' : '', kir: oy && o.kirmizi ? 1 : 0, ...(ml ? { ml: 1 } : {}), ...(mac.penalti ? { pn: mac.penalti.g.slice() } : {}) };
  if (oy) { F.en = o.kond; F.mor = kis(F.mor * .5 + o.mor * .5, 15, 95); F.krp.n++; r.en = Math.round(o.kond); } if (ml) { if (oy) { F.cap++; F.mg += r.g; F.s.mc = (F.s.mc || 0) + 1; } return r; }
  const s = F.s, u0 = F.un; s.tm++; if (oy) { s.o++; s.ilk += x.ilk; s.dk += r.dk; s.g += r.g; s.a += r.a; s.n += not; } F.son.push(r); if (F.son.length > 30) F.son.shift();
  const by = KY.derbi(F.klp, r.r) ? 1.6 : 1, ks = c !== F.K.c ? 1.4 : 1; r.e = [];
  if (oy) { const p = r.dk >= 30 ? 1 : .5; r.e.push(['Hocanın güveni', dLim(F, 'ht', kis((not - 6.55) * 2.6, -5, 6) * p - (r.kir ? 6 : 0))], ['Taraftar', dLim(F, 'tar', (kis((not - 6.7) * 2.2, -4, 5) + r.g * 1.2 + z * .5) * p * by - (r.kir ? 3 : 0))]); dLim(F, 'tak', z * .5 + (r.a ? .6 : 0)); dLim(F, 'un', (Math.max(0, not - 7) * .5 + r.g * .35 + r.a * .15) * ks * by * (1 - F.un / 115)); if (r.g || r.a) { const pr = yuv(F.soz.g * (r.g + r.a * .5)); F.pr = yuv(F.pr + pr); F.top.prim = yuv(F.top.prim + pr); r.pr = pr; } }
  else if (!r.ne) { dLim(F, 'mor', -3.5); r.e.push(['Moral', -4]); } dLim(F, 'mor', z * 1.5); if (d.sk && !x.sk) { s.sak++; r.sak = d.sk; if (F.ekp.fiz) d.sk = Math.max(1, Math.round(d.sk * .8)); haber(F, `Sakatlandın. Yaklaşık ${d.sk} maç yoksun.`); F.bek.unshift({ t: 'olay', k: 'sakat', v: d.sk }); }
  return r;
}
/* Tur kapanır. Lig haftasıysa oyuncunun haftası da geçer, haftanın özeti döner */
function turKapat(F, c, V) { const K = F.K; if (c !== K.c) { KP.kapat(K, c); F.en = kis(F.en + (100 - F.en) * .35, 20, 100); return null; } S.turBitir(c); return haftaSonu(F, V); }

/* ---------- hafta ---------- */
const say = (F, a) => F.pln.filter(x => x === a).length, medGer = F => Math.min(3, Math.ceil(F.spn.length * .7));
/* Sakatken ağır iş yapılmaz, o akşam tedaviye gider */
const akt = (F, a) => { const d = F.K && F.K.c && ben(F); return d && d.sk && (a === 'oz' || a === 'gec') ? 'mas' : a; };
const oynama = F => { const L = F.son.filter(x => !x.ml).slice(-6); return L.length ? L.reduce((a, x) => a + Math.min(1, x.dk / 90), 0) / L.length : .6; };
/* Yaşıtlarının aldığı süre: 18 yaşında yedek beklemek gelişimi durdurmaz, 24 yaşında durdurur */
const yasSure = a => a <= 18 ? .12 : a === 19 ? .22 : a === 20 ? .32 : a === 21 ? .42 : a === 22 ? .5 : .56;
const OZV = [-.2, -.08, .06, .17, .22, .2, .14, .06];
/* Bu haftanın gelişim hızı ve nedenleri: 1 gerçek hayattaki hızı. Ekranda da bu liste görünür */
/* Haftaya kaç enerjiyle girdiği: maçın ardındaki yorgunluk değil, toparlandıktan sonraki hâli */
const din = F => F.eh ?? 90;
function hizi(F) {
  const d = ben(F), P = F.pln.map(a => akt(F, a)), n = P.filter(a => a === 'oz').length, gc = P.filter(a => a === 'gec').length, kg = KY.guc11(F.K.c.takimlar[0].L.map(o => [0, 0, 0, 0, o[4]]));
  if (d && d.sk) return { q: .55, L: [['Sakatlık', -.45]] };
  const L = [['Aldığın süre', kis((oynama(F) - yasSure(yas(F))) * .7, -.38, .3)], ['Özel çalışma', OZV[n] + (F.ekp.ant && n ? .07 : 0)], ['Yorgunluk', din(F) < 80 ? Math.max(-.45, (din(F) - 80) * .012) : .03], ['Moral', kis((F.mor - 55) * .0042, -.15, .13)], ['Takımın seviyesi', kis((kg - ov(F)) * .014 - .04, -.15, .12)], ['Yaşam düzeni', gc > 0 ? -.03 - .06 * (gc - 1) : .02]]; if (F.uyu < 60) L.push(['Yeni ülkeye uyum', (F.uyu - 60) * .004]);
  return { q: kis(1 + L.reduce((a, x) => a + x[1], 0), .35, 1.6), L };
}
const YE = [-1.5, .2, .9, -.1, .3, -.6], YEK = [-.8, .1, .5, -.7, .1, .6];
function gelis(F, q, N) {
  const a = yas(F), gd = gerDeg(F), ek = (q - 1) * (a <= 20 ? 3.4 : a <= 23 ? 2.6 : a <= 26 ? 1.9 : a <= 29 ? 1.1 : .6), w = AN.AGR[F.mv[0]], o0 = ov(F), z0 = F.oz.map(Math.round); let t = ((gd > 0 ? gd * (1 + (q - 1) * 1.3) : gd * (1 - (q - 1) * .9)) + ek) / N; const b = F.pot - F.ovx; if (t > 0) t *= b >= 3 ? 1 : b > 0 ? .3 + .23 * b : .08;
  F.ovx = kis(F.ovx + t, 35, 98.4); const f = F.od, c = f != null && a <= AN.sonYas(F, f) ? Math.min(4, 1 + .7 * F.pln.filter(x => akt(F, x) === 'oz').length) : 1, pay = f == null || w[f] > .9 ? 1 : (1 - w[f] * c) / (1 - w[f]), E = a > (kl(F) ? 32 : 29) ? kl(F) ? YEK : YE : null, eo = E ? w.reduce((s, x, i) => s + x * E[i], 0) : 0;
  F.oz = F.oz.map((x, i) => kis(x + (t > 0 ? t * (f == null ? 1 : i === f ? c : pay) : t) + (f === i && t <= 0 && c > 1 ? .9 / N : 0) + (E ? (E[i] - eo) / N : 0), 10, 99));
  const t0 = F.K.c.takimlar[0], j = ind(F, t0); if (j >= 0) { t0.L[j][4] = ov(F); t0.L[j][5] = F.oz.map(Math.round); } return { o: ov(F) - o0, z: F.oz.map((x, i) => Math.round(x) - z0[i]) };
}
const gider = F => { const n = F.soz.m * .55, y = YSM[F.yas_]; return { ysm: yuv(n * Math.max(.1, y.o - (F.mal.ev ? .12 : 0))), ekp: yuv(Object.keys(F.ekp).reduce((a, k) => a + EKP[k].y * ekc(F), 0)), mnj: yuv(F.soz.m * MNJ[F.mnj].p), ver: yuv(F.soz.m * .45) }; };
/* Ekip ve eşya fiyatı ligin o yılki para düzeyine göre */
const ekc = F => .35 + mk(F) * .65, fiyat = (F, k) => yuv(MAL[k].f * ekc(F));
const ulkeAd = F => S.LIGA[F.l][1];
function haftaSonu(F, V) {
  const K = F.K, c = K.c, N = c.tur.length, h = c.i, Q = hizi(F), P = F.pln.map(a => akt(F, a)), n = a => P.filter(x => x === a).length, d = ben(F), G = gelis(F, Q.q, N), E = [], oz = { h, q: Q.q, L: Q.L, G }; F.qo = yuv((F.qo || 1) * .85 + Q.q * .15);
  /* para */
  const gd = gider(F), net = (F.soz.m - gd.ver - gd.mnj) / N; F.top.maas = yuv(F.top.maas + F.soz.m * .55 / N); const med = n('med'), ger = medGer(F); let sp = F.spn.reduce((a, x) => a + x.p, 0) / N * .7; if (ger > med) { sp *= med / ger; F.s.ek = (F.s.ek || 0) + 1; if (F.s.ek === 3) { const x = F.spn.length && sec(F.spn); if (x) haber(F, `${SPN[x.k] || x.mr} çekimlere gelmediğin için ödemeni kesiyor.`); } } F.top.spn = yuv(F.top.spn + sp);
  const gi = (gd.ysm + gd.ekp) / N; F.top.gid = yuv(F.top.gid + gi); F.pr = yuv(F.pr + net + sp - gi); oz.para = yuv(net + sp - gi);
  if (F.pr < 0 && Object.keys(F.ekp).length) { F.ekp = {}; haber(F, 'Paran bitti. Özel ekibin ayrıldı.'); } if (F.pr < 0) dLim(F, 'mor', -2);
  /* enerji, moral, çevre */
  F.en = kis(F.en + (100 - F.en) * (.58 + (F.ekp.bes ? .08 : 0) - Math.max(0, yas(F) - 30) * .01) + P.reduce((a, x) => a + (x === 'oz' && F.mal.salon ? -2.6 : AKT[x].en), 0), 25, 100); F.eh = Math.round(F.en);
  F.sos = kis(F.sos + n('ail') * 4.5 + n('gec') * 1.5 - 7, 0, 100); F.un = kis(F.un + n('gec') * .15 + n('med') * .2 - (F.un - kis((ov(F) - 54) * 2, 0, 90)) * .012, 0, 100); F.ht = kis(F.ht + n('vid') * .9 - (F.ht - 50) * .025 - (F.mnj === 'kurt' ? .15 : 0), 0, 100); F.tar = kis(F.tar - (F.tar - 50) * .015 + (F.mal.vakif ? .25 : 0), 0, 100); F.tak = kis(F.tak - (F.tak - 52) * .02, 0, 100); if (!yurt(F, F.l)) F.uyu = kis(F.uyu + 1 + n('dil') * 2.2, 0, 100);
  const hm = 52 + YSM[F.yas_].m + (F.mal.aile ? 3 : 0) + (F.sos - 50) * .16 + (oynama(F) - .5) * 14 + (F.tak - 50) * .1 + (F.uyu < 60 ? (F.uyu - 60) * .2 : 0) + n('gec') * 1.5 - Math.max(0, n('oz') - 3) * 2 + (F.ask ? 2 : 0); F.mor = kis(F.mor + (hm - F.mor) * .22, 15, 92);
  /* gece hayatı gazeteye düşer */
  if (n('gec') && R() < n('gec') * .05 * (.5 + F.un / 100)) { dLim(F, 'ht', -5); dLim(F, 'tar', -4); dLim(F, 'un', 2); haber(F, 'Gece kulübünden çıkarken fotoğrafın çekildi. Hoca da taraftar da hoşlanmadı.'); }
  /* yorgunken ve eski kramponla sakatlık */
  if (d && !d.sk && c.i < N) { const p = (Math.max(0, 68 - F.en) * .0011 + (F.krp.n >= KRO ? .006 : 0) + (krpL(F)[F.krp.k].r < 60 ? .0015 : 0)) * (n('mas') ? .6 : 1) * (F.ekp.fiz ? .7 : 1); if (R() < p) { d.sk = S.sakSure(); F.s.sak++; haber(F, `Antrenmanda sakatlandın. Yaklaşık ${d.sk} maç yoksun.`); F.bek.unshift({ t: 'olay', k: 'sakat', v: d.sk }); } }
  if (G.o > 0) haber(F, `Gücün ${ov(F)} oldu.`); else if (G.o < 0) haber(F, `Gücün ${ov(F)} seviyesine indi.`);
  /* yatırım her on haftada bir işler */
  if (h % 10 === 0) { let kz = 0; for (const k in F.yat) { const y = YAT[k], x = F.yat[k] * (y.o + gaus() * y.s * .7) * 10 / N; F.yat[k] = yuv(Math.max(0, F.yat[k] + x)); kz += x; if (k === 'res' && R() < .035) { haber(F, 'Ortak olduğun restoran battı. Koyduğun para gitti.'); kz -= F.yat[k]; delete F.yat[k]; } } F.top.yat = yuv(F.top.yat + kz); if (Math.abs(kz) > .0005) haber(F, kz > 0 ? `Yatırımların ${KY.para(kz, F.y)} kazandırdı.` : `Yatırımların ${KY.para(-kz, F.y)} kaybettirdi.`); }
  for (const k in F.mal) if (k === 'araba') F.mal[k] = yuv(F.mal[k] * .996);
  /* yeni işler */
  if (!F.bek.length) { const bt = c.bitti; if (!bt && R() < .05 + F.un * .0012 * MNJ[F.mnj].s && F.spn.length < 4) sponsorGel(F); if (!F.bek.length && !bt && R() < .34) { const k = OLAY_SEC(F); if (k) F.bek.push({ t: 'olay', k }); } }
  return oz;
}

/* ---------- sponsor ---------- */
function sponsorGel(F) {
  const kr = !F.spn.some(x => x.mr) && R() < .6, c = ekc(F) * MNJ[F.mnj].s * (.8 + R() * .5), ta = Math.pow(F.un / 50, 2.3);
  if (kr && F.un > 12) { const mr = sec(['Volta', 'Ferro', 'Poyraz']); F.bek.push({ t: 'spn', x: { mr, p: yuv(.045 * ta * c + .002), b: F.y + 2 } }); return; }
  const L = Object.keys(SPN).filter(k => !F.spn.some(x => x.k === k)); if (F.un < 25 || !L.length) return; const k = sec(L); F.bek.push({ t: 'spn', x: { k, p: yuv(.05 * ta * c * (k === 'bahis' ? 1.7 : 1)), b: F.y + 1 + Math.floor(R() * 2) } });
}
function sponsorYanit(F, ok) { const x = F.bek.shift().x; if (!ok) return; F.spn.push(x); if (x.mr && krpL(F)[F.krp.k].mr !== x.mr) { const k = Object.keys(krpL(F)).find(k => krpL(F)[k].mr === x.mr); F.krp = { k, n: 0 }; } if (x.k === 'bahis') { dLim(F, 'tar', -5); } }
const krpSp = F => F.spn.find(x => x.mr), krpAl = (F, k) => { const d = krpL(F)[k], s = krpSp(F); if (s && s.mr !== d.mr) return 'Krampon sponsorun başka marka giymene izin vermiyor.'; const f = s ? 0 : yuv(d.f * ekc(F)); if (f > F.pr) return 'Buna paran yetmiyor.'; F.pr = yuv(F.pr - f); F.krp = { k, n: 0 }; return ''; };

/* ---------- olaylar ve röportajlar ---------- */
/* Her seçenek: [yazı, sonuç(F)]. Sonuç: { t: ne oldu, e: [[ad, değişim]] }. Etki duruma bağlıdır, hazır doğru cevap yoktur */
const ET = { mor: 'Moral', ht: 'Hocanın güveni', tar: 'Taraftar', un: 'Tanınırlık', sos: 'Aile ve arkadaşlar', tak: 'Takım arkadaşların', en: 'Enerji', uyu: 'Uyum' }, et = (F, t, o) => ({ t, e: Object.entries(o).map(([k, v]) => [ET[k], dLim(F, k, v)]).filter(x => x[1]) });
const sonN = F => (F.son.filter(x => x.n).slice(-1)[0] || { n: 6.5 }).n, OLAY = {
  sakat: { el: 1, s: F => 'Doktor tam iyileşmeden sahaya dönmemeni istiyor. Hoca ise seni bir an önce geri istiyor.', c: [['Doktoru dinle', F => et(F, 'Acele etmedin. Hoca sabırsız ama sağlam döneceksin.', { ht: -2 })], ['Erken dönmeyi dene', F => { const d = ben(F); if (!d || !d.sk) return et(F, 'Zaten hazırdın.', {}); if (R() < .55) { d.sk = Math.max(1, Math.ceil(d.sk * .6)); return et(F, `Vücudun cevap verdi, ${d.sk} maç sonra dönüyorsun.`, { ht: 4, en: -6 }); } d.sk += 2 + Math.floor(R() * 3); return et(F, `Ağrı geri geldi. Artık ${d.sk} maç yoksun.`, { mor: -8 }); }], ['Yurt dışında tedavi ol', F => { const f = .02 * ekc(F), d = ben(F); if (F.pr < f) return et(F, 'Buna paran yetmedi, kulübün doktorunda kaldın.', { mor: -2 }); F.pr = yuv(F.pr - f); if (d && d.sk) d.sk = Math.max(1, Math.round(d.sk * .75)); return et(F, `Tedavi ${KY.para(f, F.y)} tuttu, toparlanman hızlandı.`, { mor: 2 }); }]] },
  parti: { s: F => 'Takım arkadaşların maçtan iki gün önce doğum gününe çağırıyor.', c: [['Git, geç saate kadar kal', F => et(F, 'Güzel geceydi, sabah idmanda bacakların ağırdı.', { tak: 6, mor: 4, en: -9, ht: R() < .4 ? -5 : 0 })], ['Uğra, erken kalk', F => et(F, 'Yüzünü gösterdin, kimse kırılmadı.', { tak: 2, en: -2 })], ['Gitme', F => et(F, 'Dinlendin. Bazıları seni soğuk buldu.', { tak: -4, en: 3 })]] },
  genc: { o: F => yas(F) > 25, s: F => 'Altyapıdan gelen bir genç, idmandan sonra seninle çalışmak istiyor.', c: [['Her hafta vakit ayır', F => et(F, 'Genç oyuncu senden çok şey öğrendi, hoca da gördü.', { ht: 3, tak: 4, en: -4 })], ['Kendi işine bak', F => et(F, 'Kendi programını bozmadın.', { tak: -2, en: 2 })]] },
  kavga: { s: F => 'İdmanda bir takım arkadaşın sana sert girdi. Herkes sana bakıyor.', c: [['Üstüne yürü', F => et(F, F.tak > 60 ? 'Takım araya girdi, konu orada kapandı.' : 'İş büyüdü, hoca ikinizi de soyunma odasına yolladı.', F.tak > 60 ? { mor: 2, ht: -2 } : { ht: -6, tak: -5 })], ['Elini uzat, oyuna dön', F => et(F, 'Olgun davrandın.', { tak: 4, ht: 2, mor: -1 })]] },
  mevki: { o: F => !kl(F) && AN.yakin(F).length && !F.s.mvk, s: F => `Hoca seni ${AN.MVA[AN.yakin(F)[0][0]].toLocaleLowerCase('tr')} olarak da denemek istiyor.`, c: [['Kabul et', F => { const m = AN.yakin(F)[0][0]; F.s.mvk = 1; F.mv = [...F.mv, m]; const t = F.K.c.takimlar[0], j = ind(F, t); if (j >= 0) t.L[j][2] = F.mv.slice(); return et(F, `Artık iki yerde oynayabiliyorsun. Alışana kadar zorlanacaksın.`, { ht: 5, mor: -3, en: -4 }); }], ['Kendi yerimde oynamak istiyorum', F => { F.s.mvk = 1; return et(F, ov(F) >= KY.guc11(F.K.c.takimlar[0].L.map(o => [0, 0, 0, 0, o[4]])) ? 'Hoca sana hak verdi.' : 'Hoca bunu unutmadı.', ov(F) >= KY.guc11(F.K.c.takimlar[0].L.map(o => [0, 0, 0, 0, o[4]])) ? { mor: 2 } : { ht: -5 }); }]] },
  ozlem: { o: F => !yurt(F, F.l), s: F => 'Ailen uzakta. Annen telefonda ne zaman geleceğini soruyor.', c: [['İzin iste, üç günlüğüne git', F => et(F, F.ht > 45 ? 'Hoca izin verdi, yenilenmiş döndün.' : 'Hoca izni zor verdi.', { sos: 12, mor: 5, en: -3, ht: F.ht > 45 ? 0 : -4 })], ['Ailemi yanıma aldırayım', F => { const f = .012 * ekc(F); if (F.pr < f) return et(F, 'Buna paran yetmedi.', { mor: -3 }); F.pr = yuv(F.pr - f); return et(F, `Masrafı ${KY.para(f, F.y)} oldu, evin şenlendi.`, { sos: 14, uyu: 6 }); }], ['Sezon sonunu beklesinler', F => et(F, 'İşine odaklandın ama için buruk.', { sos: -8, mor: -4 })]] },
  ask: { o: F => !F.ask && yas(F) > 18, s: F => 'Bir süredir görüştüğün biri var. Artık ciddi düşünüyor.', c: [['Ben de ciddiyim', F => { F.ask = 1; return et(F, 'Hayatın düzene girdi.', { sos: 12, mor: 6 }); }], ['Önce kariyerim', F => et(F, 'Ayrıldınız. Birkaç hafta aklın orada kaldı.', { mor: -7, sos: -6 })]] },
  cocuk: { o: F => F.ask && F.ask < 3 && yas(F) > 22, s: F => 'Eşin hamile. Doğum maç gününe denk gelebilir.', c: [['Doğumda yanında olacağım', F => { F.ask++; return et(F, 'Hayatının en güzel günüydü. Hoca anlayışla karşıladı.', { sos: 20, mor: 10, en: -6 }); }], ['Maçı oynarım, sonra koşarım', F => { F.ask++; return et(F, 'Haberi soyunma odasında aldın. Evde biraz kırgınlık var.', { ht: 3, sos: -4, mor: 5 }); }]] },
  sosyal: { s: F => `Sosyal medyada bir taraftar sana ağır sözler yazdı, binlerce kişi beğendi.`, o: F => F.y > 2008 && F.un > 20, c: [['Cevap ver', F => R() < .4 ? et(F, 'Cevabın esprili bulundu, herkes onu paylaştı.', { tar: 5, un: 4 }) : et(F, 'Tartışma büyüdü, kulüp seni uyardı.', { tar: -6, ht: -3, un: 3 })], ['Görmezden gel', F => et(F, 'İki gün sonra unutuldu.', { mor: -2 })], ['Hesabını bir süre kapat', F => et(F, 'Kafan rahatladı.', { mor: 3, un: -3 })]] },
  hayir: { s: F => 'Bir çocuk hastanesi seni ziyarete çağırıyor. Yarın sabah idmanın var.', c: [['Git, bütün gün kal', F => et(F, 'Çocukların yüzü güldü, seninki de.', { tar: 4, mor: 4, en: -4 })], ['İmzalı forma gönder', F => et(F, 'Hediyen yerine ulaştı.', { tar: 1 })]] },
  kuzen: { o: F => F.pr > .05 * ekc(F), s: F => 'Kuzenin sana kesin kazandıracak bir iş anlatıyor. Yarın cevap istiyor.', c: [['Parayı ver', F => { const f = yuv(F.pr * .2); F.pr = yuv(F.pr - f); if (R() < .3) { F.pr = yuv(F.pr + f * 2); return et(F, `İş tuttu. Koyduğun para iki katına çıktı, ${KY.para(f, F.y)} kazandın.`, { sos: 5, mor: 4 }); } return et(F, `İş yürümedi, ${KY.para(f, F.y)} gitti.`, { mor: -5, sos: 2 }); }], ['Hayır de', F => et(F, 'Kuzenin bir süre aramadı.', { sos: -5 })]] },
  hoca: { s: F => 'Hoca odasına çağırdı: savunmaya daha çok yardım etmeni istiyor.', o: F => !kl(F) && ['SF', 'KNT', 'OOS'].includes(F.mv[0]), c: [['Nasıl isterseniz hocam', F => et(F, 'Takım için koşuyorsun, daha çabuk yoruluyorsun.', { ht: 5, en: -5 })], ['Benim işim gol ve asist', F => form(F) > 7 ? et(F, 'Son maçların seni haklı çıkardı, hoca üstelemedi.', { mor: 3 }) : et(F, 'Hoca bu cevabı beğenmedi.', { ht: -7 })]] },
  kaza: { o: F => F.mal.araba, s: F => 'Arabanla hız sınırını aştın, polis durdurdu. Bir gazeteci oradaydı.', c: [['Özür dile, cezanı öde', F => { const f = .002 * ekc(F); F.pr = yuv(F.pr - f); return et(F, 'Haber bir günde unutuldu.', { tar: -1 }); }], ['Haberi durdurmaya çalış', F => R() < .5 ? et(F, 'Haber çıkmadı.', {}) : et(F, 'Haberi durdurmaya çalıştığın da yazıldı.', { tar: -7, ht: -3, un: 3 })]] },
  kaptan: { o: F => F.tak > 62 && F.ht > 60 && yas(F) > 23 && !F.kpt, s: F => 'Hoca pazubandını sana vermek istiyor.', c: [['Gururla takarım', F => { F.kpt = F.klp; return et(F, 'Artık takımın kaptanısın. Kötü günde de ilk sana bakacaklar.', { tak: 6, tar: 6, mor: 4 }); }], ['Benden daha tecrübelisi var', F => et(F, 'Takım arkadaşların bu davranışını sevdi.', { tak: 5, ht: -2 })]] },
  ekstra: { o: F => F.en < 80, s: F => 'Kondisyoner yorgun göründüğünü söylüyor. Yarınki idmanı atlamanı öneriyor.', c: [['Dinlen', F => et(F, 'Vücudun teşekkür etti.', { en: 8, ht: -1 })], ['İdmana çık', F => et(F, 'Hoca hevesini gördü.', { ht: 2, en: -5 })]] },
  belgesel: { o: F => F.un > 55, s: F => 'Bir kanal seninle belgesel çekmek istiyor. Kameralar iki hafta peşinde olacak.', c: [['Kabul et', F => { const f = yuv(.03 * ekc(F) * F.un / 60); F.pr = yuv(F.pr + f); return et(F, `Belgesel çok izlendi, ${KY.para(f, F.y)} kazandın.`, { un: 7, en: -8, ht: -3 }); }], ['Şimdi sırası değil', F => et(F, 'Hoca bu kararına sevindi.', { ht: 2 })]] },
  okul: { o: F => yas(F) < 21, s: F => 'Okulun bitmesine bir yıl var. Ailen bırakmanı istemiyor.', c: [['İkisini birden yürüt', F => et(F, 'Yoruluyorsun ama ailen gururlu.', { sos: 9, en: -6, mor: 2 })], ['Yalnızca futbol', F => et(F, 'Bütün vaktin sahaya kaldı.', { sos: -7, ht: 2, en: 3 })]] },
  rakip: { s: F => 'Kulüp senin mevkine yeni bir oyuncu bakıyor. Gazeteler yerinin tehlikede olduğunu yazıyor.', c: [['Daha çok çalışırım', F => et(F, 'Hoca tavrını beğendi.', { ht: 3, en: -5 })], ['Hocayla konuş', F => F.ht > 55 ? et(F, 'Hoca sana güvendiğini söyledi.', { mor: 5 }) : et(F, 'Hoca yerinin garanti olmadığını söyledi.', { mor: -5 })], ['Menajerin gazetelere konuşsun', F => et(F, 'Yönetim bunu baskı olarak gördü.', { ht: -5, un: 3, tar: F.tar > 60 ? 3 : -2 })]] }
};
const OLAY_SEC = F => { const L = Object.keys(OLAY).filter(k => !OLAY[k].el && !F.od_.includes(k) && (!OLAY[k].o || OLAY[k].o(F))); if (!L.length) { F.od_ = F.od_.slice(-4); return null; } const k = sec(L); F.od_.push(k); if (F.od_.length > 11) F.od_.shift(); return k; };
/* Röportaj: son maça ve duruma göre soru. Övünme iyi günde tutar, kötü günde ters teper */
const BAS = {
  iyi: { o: (F, r) => r.n >= 7.6 && r.z > 0, s: (F, r) => `${r.r} karşısında sahanın en iyilerindendin. Bu akşamın sırrı neydi?`, c: [['Takım arkadaşlarım olmasa olmazdı', F => et(F, 'Soyunma odası bu sözü sevdi.', { tak: 5, ht: 1 })], ['Çok çalışıyorum, karşılığı bu', F => et(F, 'Gazeteler seni manşete taşıdı.', { un: 3, tar: 2, tak: -1 })], ['Bu seviyede kalırsam beni tutamazlar', F => et(F, F.un > 60 ? 'Büyük kulüpler bu sözü not etti.' : 'Biraz erken konuştuğunu yazdılar.', F.un > 60 ? { un: 5, tar: -3 } : { un: 2, tar: -4, tak: -3 })]] },
  kotu: { o: (F, r) => r.n && r.n < 6, s: (F, r) => `${r.r} maçında iyi değildin. Ne oldu?`, c: [['Kötüydüm, özür dilerim', F => et(F, 'Taraftar dürüstlüğünü takdir etti.', { tar: 4, mor: -2 })], ['Hoca beni yanlış yerde oynattı', F => et(F, 'Bu söz soyunma odasına senden önce ulaştı.', { ht: -9, tak: -3, mor: 2 })], ['Herkesin kötü günü olur', F => et(F, 'Soru orada kapandı.', { tar: -1 })]] },
  yedek: { o: (F, r) => !r.dk && !r.ne, s: () => 'Yine yedek kaldın. Durumundan memnun musun?', c: [['Hocanın kararına saygılıyım', F => et(F, 'Hoca bunu duydu.', { ht: 3, mor: -2 })], ['Oynamayı hak ediyorum', F => { const x = gozde(F) >= KY.guc11(F.K.c.takimlar[0].L.map(o => [0, 0, 0, 0, o[4]])) - 2; return et(F, x ? 'Taraftar sana hak verdi, hoca da düşünmeye başladı.' : 'Hoca bunu sana yakıştıramadı.', x ? { ht: 3, tar: 3 } : { ht: -6, tar: -2 }); }], ['Gerekirse giderim', F => { F.ayr = 1; return et(F, 'Menajerinin telefonu çalmaya başladı, hoca küstü.', { ht: -8, tar: -5, un: 2 }); }]] },
  derbi: { o: (F, r) => r.dk && KY.derbi(F.klp, r.r) && r.z, s: (F, r) => r.z > 0 ? `${r.r} galibiyetini nasıl kutlayacaksın?` : `${r.r} yenilgisi taraftarı üzdü. Onlara ne dersin?`, c: [['Bu forma için her şeyi veririz', F => et(F, 'Taraftar bu sözü pankart yaptı.', { tar: 6 })], ['Önümüzdeki maça bakıyoruz', F => et(F, 'Hoca böyle konuşmanı istiyordu.', { ht: 2 })], ['Rakip bizden korkuyor', (F, r) => et(F, r.z > 0 ? 'Rakip taraftar çıldırdı, seninkiler bayıldı.' : 'Yenilmişken bu söz komik bulundu.', r.z > 0 ? { tar: 7, un: 4 } : { tar: -6, un: 3 })]] },
  transfer: { o: (F, r) => F.un > 45 && r.dk, s: () => 'Adın büyük kulüplerle anılıyor. Gidecek misin?', c: [['Burada mutluyum', F => { F.ayr = 0; return et(F, 'Taraftar rahatladı.', { tar: 6, ht: 2 }); }], ['Gelecek ne getirir bilinmez', F => et(F, 'Her gazete bunu başka türlü yazdı.', { un: 3, tar: -2 })], ['Hayalim daha büyük bir kulüp', F => { F.ayr = 1; return et(F, 'Menajerin memnun, taraftar değil.', { tar: -9, ht: -4, un: 4 }); }]] },
  gol: { o: (F, r) => r.g > 1, s: (F, r) => `Bu maçta ${r.g} gol attın. Gol krallığı aklında mı?`, c: [['Aklımda yalnızca takımın sırası var', F => et(F, 'Hoca gülümsedi.', { ht: 2, tak: 3 })], ['Evet, istiyorum', F => et(F, 'Hedefini herkes öğrendi. Artık her maç sayılacak.', { un: 4, tar: 2, mor: -1 })]] },
  genc: { o: (F, r) => yas(F) < 21 && r.dk, s: () => 'Yaşın çok genç. Seni kime benzetiyorlar, biliyor musun?', c: [['Ben kendim olmak istiyorum', F => et(F, 'Olgun bulundun.', { tar: 3, mor: 2 })], ['Benzetilmek gurur verici', F => et(F, 'Beklenti büyüdü.', { un: 4, mor: -2 })]] },
  hakem: { o: (F, r) => r.z < 0, s: () => 'Hakem bu maçı etkiledi mi?', c: [['Hakem konuşmam', F => et(F, 'Doğru olanı yaptın.', { ht: 1 })], ['Bizi yaktı', F => { if (R() < .35) { const f = yuv(F.soz.m * .01); F.pr = yuv(F.pr - f); return et(F, `Federasyon ${KY.para(f, F.y)} ceza kesti.`, { tar: 4, mor: -2 }); } return et(F, 'Taraftar sana katılıyor.', { tar: 4 }); }]] }
};
const basSec = (F, r) => { const L = Object.keys(BAS).filter(k => k !== F.sb && BAS[k].o(F, r)); if (!L.length || R() > (r.n >= 8 || r.g > 1 || KY.derbi(F.klp, r.r) ? .7 : .2)) return; const k = sec(L); F.sb = k; F.bek.push({ t: 'bas', k, r: { r: r.r, z: r.z, g: r.g, n: r.n } }); };
const isOku = F => { const b = F.bek[0]; if (!b) return null; if (b.t === 'spn') return b; const o = (b.t === 'bas' ? BAS : OLAY)[b.k]; return { ...b, s: o.s(F, b.r), c: o.c.map(x => x[0]) }; };
const isYanit = (F, i) => { const b = F.bek.shift(), o = (b.t === 'bas' ? BAS : OLAY)[b.k]; return o.c[i][1](F, b.r); };
/* Hocayla konuşma: dört lig haftasında bir */
function hocaKonus(F) { const h = F.K.c.i; if (F.s.hk != null && h - F.s.hk < 4) return { t: 'Hocayla yeni konuştun. Birkaç hafta bekle.', e: [] }; F.s.hk = h; const t = F.K.c.takimlar[0], A = t.L.filter((o, i) => o[10] !== F.id && !t.d[i].st && o[2][0] === F.mv[0]).sort((a, b) => b[4] - a[4]), x = A[SLOT[F.mv[0]] - 1]; if (oynama(F) > .7) return et(F, 'Hoca zaten sürekli oynadığını söyledi.', {}); return !x || ov(F) >= x[4] - 1 ? et(F, x ? `Hoca sana hak verdi: ${x[0]} senden iyi değil. Önümüzdeki maçlarda şansın artacak.` : 'Hoca önümüzdeki maçlarda sana şans verecek.', { ht: 9 }) : et(F, `Hoca açık konuştu: ${x[0]} şu an senden iyi (${x[4]}). Yerini antrenmanda alacaksın.`, { ht: -2 }); }

/* ---------- para ---------- */
const al = (F, k) => { const f = fiyat(F, k); if (F.mal[k]) return ''; if (F.pr < f) return 'Buna paran yetmiyor.'; F.pr = yuv(F.pr - f); F.mal[k] = f; if (k === 'araba') { dLim(F, 'mor', 5); dLim(F, 'un', 1); } if (k === 'aile') { dLim(F, 'sos', 15); dLim(F, 'mor', 6); } if (k === 'vakif') { dLim(F, 'tar', 10); dLim(F, 'un', 4); } return ''; };
const satis = (F, k) => F.mal[k] * (k === 'araba' ? .75 : MAL[k].d > 1 ? 1 : MAL[k].d), sat = (F, k) => { F.pr = yuv(F.pr + satis(F, k)); delete F.mal[k]; if (k === 'aile') dLim(F, 'sos', -25); };
const yatir = (F, k, o) => { const x = yuv(Math.max(0, F.pr) * o); if (!x) return; F.pr = yuv(F.pr - x); F.yat[k] = yuv((F.yat[k] || 0) + x); }, cek = (F, k) => { F.pr = yuv(F.pr + (F.yat[k] || 0) * (k === 'res' ? .9 : 1)); delete F.yat[k]; };
const servet = F => yuv(F.pr + Object.values(F.yat).reduce((a, x) => a + x, 0) + Object.keys(F.mal).reduce((a, k) => a + satis(F, k), 0));
const mnjSec = (F, k) => { if (k === F.mnj) return ''; if (F.un < MNJ[k].un) return 'Seni temsil etmesi için daha çok tanınman gerekiyor.'; const f = F.mnj === 'aile' ? 0 : yuv(F.soz.m * .05); if (f > F.pr) return 'Eski menajerinin tazminatına paran yetmiyor.'; F.pr = yuv(F.pr - f); F.mnj = k; if (k === 'kurt') dLim(F, 'ht', -3); return ''; };
/* Sezon içinde zam isteği: sezonda bir kez */
function zamIste(F) { const y = F.y; if (F.s.zam) return { t: 'Bu sezon zaten görüştünüz.', e: [] }; F.s.zam = 1; const hk = yuv(KY.maasT(ov(F)) * mk(F) * MNJ[F.mnj].m * (1 + (F.s.o > 5 ? kis((F.s.n / F.s.o - 6.8) * .25, -.1, .2) : 0))); if (hk < F.soz.m * 1.08) return et(F, 'Kulüp maaşının gücüne uygun olduğunu söyledi.', { ht: -1 }); if (F.ht < 40 && oynama(F) < .5) return et(F, 'Kulüp önce sahada kendini göstermeni istedi.', { mor: -3 }); F.soz = { ...F.soz, m: hk, b: Math.max(F.soz.b, y + 3), g: yuv(hk * .004) }; return et(F, `Yeni sözleşmeni imzaladın. Yıllık maaşın ${KY.para(hk, y)}.`, { mor: 6, tar: 2 }); }

/* ---------- milli takım ---------- */
/* H: ülkesinin havuzu, RK: [[ülke, havuz]...] sezon içindeki rakipler. Yalnızca çağrılırsa kurulur */
const milSat = L => { const s = new Set(); return L.map((r, i) => { let n = r[1][0] === 'KL' ? [1, 12, 23][i % 3] : 2 + i; while (s.has(n)) n++; s.add(n); return [r[0], n, r[1], 0, r[3], r[4], '', r[2], r[6] || -1 - i]; }); };
function milHavuz(F, H) { const L = ML().havuzYil(H, F.y + 1).filter(r => !(r[0] === F.ad && Math.abs(r[2] - F.dog) < 2)); L.push([F.ad, F.mv, F.dog, ov(F), F.oz.map(Math.round), 0, F.id]); L.sort((a, b) => b[3] - a[3]); if (!ML().yeter(L)) return null; const s = ML().oto(L); return s.some(i => L[i][6] === F.id) ? s.map(i => L[i]) : null; }
const milTakim = (F, u, L, y, forma, ins) => S.takim({ ad: u, yl: y, alt: '', renk: forma(u, y), L: milSat(L).map(o => KY.lg(o.map((x, i) => i === 3 ? KY.yasi(o[7], y) : x))), ...(ins ? { insan: 'Milli takımın' } : {}) });
function milliKur(F, H, RK) { F.mil = null; const L = milHavuz(F, H); if (!L) return false; const A = RK.map(([u, h]) => [u, ML().havuzYil(h, F.y + 1)]).filter(x => ML().yeter(x[1])).map(([u, l]) => [u, ML().oto(l).slice(0, 20).map(i => l[i])]).filter(x => x[1].some(r => r[1].includes('KL'))); if (!A.length) return false; const N = F.K.c.tur.length; F.mil = { u: F.milU, R: A, h: [.16, .36, .66].map(o => Math.round(N * o)), m: [], L: L.map(r => r.slice(0, 7)) }; if (!F.cap && !F.mcg) { F.mcg = 1; haber(F, `${F.milU} milli takımına ilk kez çağrıldın!`); } return true; }
/* Milli ara: iki maç. Döner: maç özetleri */
function milliAra(F, forma) {
  const m = F.mil; if (!m || !m.h.includes(F.K.c.i) || m.s === F.K.c.i) return null; m.s = F.K.c.i; const d = ben(F); if (!d || d.sk) return null; const X = [];
  for (let i = 0; i < 2; i++) { const [u, L] = m.R[(m.h.indexOf(F.K.c.i) * 2 + i) % m.R.length], me = m.L.map(r => r[6] === F.id ? [F.ad, F.mv, F.dog, ov(F), F.oz.map(Math.round), 0, F.id] : r), c = S.ligKur(m.u, [milTakim(F, m.u, me, F.y, forma, 1), milTakim(F, u, L, F.y, forma)], false); c.yl = F.y; const q = c.tur[0].m[0]; if (i) q.splice(0, 2, q[1], q[0]); const x = macKur(F, c, q), r = macBitir(F, x, hizli(x), 1); r.kp = `${m.u} milli takımı`; X.push(r); F.en = kis(F.en + 12, 20, 100); const sk = c.takimlar[0].d[x.j].sk; if (sk) { d.sk = sk; r.sak = sk; break; } }
  m.m.push(...X); return X;
}
/* Yaz turnuvası: gerçek kadrolar, oyuncunun ülkesi ona göre kurulur. Baştan sona oynanır */
function turnuva(F, tr, KD, H, forma) {
  const D = g.DIZIN.find(d => d[0] === tr.s), b = ML().icinde(D[2], F.milU), L = milHavuz(F, H); if (!b || !L) return null; const y = tr.y, U = Object.keys(D[2]).filter(u => KD[u] && !(D[0].startsWith('1992-avrupa') && u === 'FR Yugoslavia' && b !== u));
  const tk = U.map(u => u === b ? milTakim(F, F.milU, L, F.y, forma, 1) : S.takim({ ad: u, yl: y, alt: tr.ad, renk: forma(u, y), L: KD[u].map(o => [...o.slice(0, 7), 0, '']) })), j = U.indexOf(b); if (j) [tk[0], tk[j]] = [tk[j], tk[0]]; const c = S.kupaKur(tr.ad, tk, U.map((_, i) => i === 0 ? j : i === j ? 0 : i)); c.yl = y; if (!(/Avrupa/.test(tr.ad) && y > 1980)) c.ucl = 1; c.tur.forEach(t => t.notr = 1); const X = []; F.en = 90; let n = 0;
  while (!c.bitti && n++ < 20) { for (const q of S.insanMac(c)) { const x = macKur(F, c, q), r = macBitir(F, x, hizli(x), 1); r.kp = tr.ad; X.push(r); F.en = kis(F.en + (100 - F.en) * .7, 20, 100); } S.turBitir(c); c.tur.forEach(t => t.notr = 1); }
  return { ad: tr.ad, s: S.derece(c, 0), X, g: X.reduce((a, r) => a + r.g, 0), o: X.filter(r => r.dk).length, sam: c.takimlar[c.sampiyon].ad };
}

/* ---------- sezon sonu ---------- */
/* Kupalarda nereye gelindi, ödüller, takımın kaderi. tv: turnuva sonucu */
function sezonSonu(F, W) {
  if (F.ozet) return F.ozet; const K = F.K, c = K.c, T = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), sr = T.findIndex(x => x.i === 0) + 1, n = T.length, us = S.ligOz(F.l).ust, s = F.s, no = s.o ? s.n / s.o : 0, ust = us && (S.cikan(T.map(x => c.takimlar[x.i].ad), c.cks || 0, K.po && K.po.bitti ? c.takimlar.find(t => t.ad === K.po.takimlar[K.po.sampiyon].ad)?.ad : undefined).includes(F.klp)) ? us : null, dus = sr > n - (c.dus || 0), kp = K.kup.filter(x => x.bitti && x.sampiyon === 0).map(x => x.ad), ist = S.istatistik(c);
  const od = []; if (sr === 1) kp.unshift(c.ad.split(' ').slice(0, -1).join(' ')); const ben_ = x => x && x.ti === 0 && x.ad === F.ad; if (ben_(ist.gol[0])) od.push('Gol kralı'); if (ben_(ist.asist[0])) od.push('Asist kralı'); if (ben_(ist.not[0])) od.push('Ligin en iyi oyuncusu');
  /* Yılın futbolcusu: güç, oyun ve kupalar. Ötekilerin sezonu güçlerinden tahmin edilir */
  const pu = s.o < 15 ? 0 : ov(F) + (no - 6.9) * 7 + Math.min(5, s.g * .1) + (sr === 1 ? 2 : 0) * (S.BUYUK.includes(F.l) ? 1 : .4) + (kp.length > (sr === 1) ? 1.5 : 0), A = Object.values(W).flatMap(x => Object.values(x)).flat().filter(o => o[8] !== F.id).map(o => o[4]).sort((a, b) => b - a).slice(0, 60).map(x => x + gaus() * 1.6 + 2.2), yf = pu ? A.filter(x => x > pu).length + 1 : 99; if (yf === 1) od.push('Dünyada yılın futbolcusu'); else if (yf <= 3) od.push('Yılın futbolcusu oylamasında ilk üç');
  F.un = kis(F.un + od.length * 5 + kp.length * 2, 0, 100); const pr = yuv(F.soz.m * (kp.length * .12 + od.length * .05)); F.pr = yuv(F.pr + pr); F.top.prim = yuv(F.top.prim + pr);
  F.sonSira = { l: F.l, y: F.y, u: T.map(x => c.takimlar[x.i].ad), d: c.dus || 0, c: c.cks }; const yk = K.kup.find(x => x.kod === 'yk' && x.bitti); F.sonKupa = yk ? { y: F.y, l: F.l, u: yk.takimlar[yk.sampiyon].ad } : null;
  F.ozet = { y: F.y, l: F.l, klp: F.klp, yas: yas(F), sr, n, kp, od, yf: yf < 31 ? yf : 0, o: s.o, ilk: s.ilk, g: s.g, a: s.a, no: Math.round(no * 100) / 100, tm: s.tm, ov0: s.bas, ov: ov(F), go: gerOv(F, F.y), dg: yuv(KY.deger(ov(F), yas(F))), pr, ust, dus: dus && !ust ? 1 : 0, kir: F.kira ? 1 : 0, maas: yuv(F.top.maas - s.mb), mc: s.mc || 0, sak: s.sak };
  F.gec.push(F.ozet); if (F.gec.length > 30) F.gec.shift(); if (ov(F) > (F.tepe || 0)) { F.tepe = ov(F); F.tepeY = F.y; } return F.ozet;
}
const rolu = (F, L) => { const n = L.filter(o => o[8] !== F.id && o[2][0] === F.mv[0] && o[4] > ov(F)).length, s = SLOT[F.mv[0]]; return n < s ? 2 : n < s * 2 ? 1 : 0; };
/* Gelecek yılın dünyasında kimler istiyor. Teklif: { u, l, g, rol, m: yıllık maaş, b: bitiş yılı, im: imza parası, bed: bonservis, kir: kiralık, kal: kendi kulübü } */
function teklifler(F, V, y) {
  const o = ov(F), a = yas(F, y), A = MNJ[F.mnj], pg = (potGor(F)[0] + potGor(F)[1]) / 2, kalan = Math.max(0, F.soz.b - y + 0), ana = F.kira ? F.kira.u : F.klp, L = [], L1 = S.LIGA[F.l][1], dg = KY.deger(o, a), oy = F.s.tm ? F.s.dk / (F.s.tm * 90) : 0, yap = (l, u, g_, ek = {}) => { const mm = KY.maasT(o) * Math.max(.12, KY.mkat({ mk: 1, l, y })) * A.m * kis(1 + (g_ - o) * .02, .82, 1.25) * (.92 + R() * .2); return { u, l, g: Math.round(g_), rol: rolu(F, V[l][u]), m: yuv(mm), b: y + (a > 32 ? 1 : a > 29 ? 2 : 3 + Math.floor(R() * 2)), im: yuv(mm * (kalan ? .2 : .6)), bed: kalan ? yuv(dg * (.65 + .12 * kalan)) : 0, ...ek }; };
  const kalir = !F.ozet?.dus || altVar(F), hep = []; for (const l in V) for (const u in V[l]) if (u !== ana && !S.yedekMi(u)) hep.push([l, u, KY.guc11(V[l][u])]);
  const ul = l => S.LIGA[l][1] === L1, w = ([l, , g_], es) => { const f = o - g_; if (f < -es && !(a <= 21 && pg >= g_ + 1 && f > -12)) return 0; if (f > 9 + es / 2) return 0; return Math.exp(-Math.abs(f - 1) / 3.5) * (l === F.l ? 1.5 : 1) * (ul(l) ? A.y : A.d * (.5 + F.un / 90)); };
  const cek_ = (n, es) => { const P = hep.filter(x => !L.some(t => t.u === x[1])).map(x => [x, w(x, es)]).filter(x => x[1] > 0); while (n-- > 0 && P.length) { let t = P.reduce((s, x) => s + x[1], 0) * R(), i = 0; while (i < P.length - 1 && (t -= P[i][1]) > 0) i++; const [[l, u, g_]] = P.splice(i, 1)[0]; L.push(yap(l, u, g_)); } };
  const iyi = F.s.o > 12 ? kis((F.s.n / F.s.o - 6.8) * 2, -1, 2) : -1; cek_(Math.round(kis(1.2 + iyi + (F.ayr ? 1.5 : 0) + (kalan ? 0 : 1.2) + R() * 1.5, 0, 5)), 5); let red = 0;
  /* sözleşmesi süren önemli oyuncuyu kulübü her zaman bırakmaz */
  if (kalan && !F.ayr && kalir) for (let i = L.length - 1; i >= 0; i--) if (R() < (oy > .6 ? .45 : oy > .3 ? .2 : 0)) { L.splice(i, 1); red++; }
  const en = ana === F.klp ? F.l : F.kira.l, yl = Object.keys(V).find(l => V[l][ana]); const ks = yl && KY.guc11(V[yl][ana]); if (kalan < 1 && yl && kalir && o >= ks - 7 && !(F.ht < 30 && oy < .4)) L.unshift(yap(F.ozet?.ust || en, ana, ks, { kal: 1, bed: 0, rol: rolu(F, V[yl][ana]) }));
  if (kalan && a <= 23 && oy < .4 && !F.kira) { const P = hep.filter(x => ul(x[0]) && o - x[2] > -3 && o - x[2] < 8).sort(() => R() - .5).slice(0, 2); for (const [l, u, g_] of P) if (!L.some(t => t.u === u)) L.push({ ...yap(l, u, g_), kir: 1, m: F.soz.m, b: F.soz.b, im: 0, bed: 0 }); }
  const mus = kalan && kalir; for (let es = 9; !L.length && !mus && es < 30; es += 6) cek_(2, es);
  return { L: L.slice(0, 7), kalan, red, mus: mus ? 1 : 0 };
}
/* Pazarlık: i 0 kabul, 1 biraz fazla, 2 çok fazla iste. Döner: 1 kabul ettiler, 0 eski teklif duruyor, -1 çekildiler */
function pazarlik(F, t, i) { const k = [1, 1.12, 1.3][i], p = [1, .62, .3][i] + (MNJ[F.mnj].m - 1) * 1.2 + (t.rol === 2 ? .08 : -.05); t.pz = 1; if (R() < p) { t.m = yuv(t.m * k); t.im = yuv(t.im * k); return 1; } if (R() < (i > 1 ? .4 : .15) && !t.kal) return -1; return 0; }
/* Yeni yıla geçiş. t yoksa kulübünde kalır */
function yazGec(F, t) {
  const o = F.ozet, es = F.klp, y = F.y + 1; F.esKlp = es; if (F.kira && !(t && !t.kal)) { F.klp = F.kira.u; F.l = F.kira.l; F.kira = null; } else if (!t || t.kal) { if (o.ust) F.l = o.ust; else if (o.dus) { const z = S.ZINCIR.find(z => z.includes(F.l)), a = z && z[z.indexOf(F.l) + 1]; if (a) F.l = a; } }
  if (t && t.kir) F.kira = { u: F.klp, l: F.l }; else if (t && !t.kal) F.kira = null;
  if (t) { if (!t.kir) { F.soz = { m: t.m, b: t.b, g: yuv(t.m * .004) }; F.pr = yuv(F.pr + t.im * .5); F.top.prim = yuv(F.top.prim + t.im * .5); } if (!t.kal) { const u0 = S.LIGA[F.l][1]; F.klp = t.u; F.l = t.l; F.ht = t.rol === 2 ? 56 : 48; F.tar = 50; F.tak = 45; F.kpt = null; if (S.LIGA[t.l][1] !== u0) F.uyu = yurt(F, t.l) ? 100 : 32; F.trs = (F.trs || []).concat([{ y, u: t.u, b: t.bed, k: t.kir ? 1 : 0 }]).slice(-20); } }
  F.y = y; F.en = F.mal.tatil ? 97 : 90; F.mor = kis(F.mor + 6, 30, 90); F.sos = kis(F.sos + 10, 0, 100); F.spn = F.spn.filter(x => x.b >= y); F.krp.n = Math.min(F.krp.n, KRO); for (const k in F.mal) F.mal[k] = yuv(F.mal[k] * (k === 'araba' || k === 'salon' ? .85 : MAL[k].d || 1)); if (t && !t.kal) haber(F, t.kir ? `${t.u} takımına kiralık gittin.` : `${t.u} ile sözleşme imzaladın.`); return F;
}
/* Alt lig oyunda yoksa düşen kulüpten serbest ayrılır */
const altVar = F => { const z = S.ZINCIR.find(z => z.includes(F.l)), a = z && z[z.indexOf(F.l) + 1]; return !!(a && g.LIGLER[a] && (g.LIGLER[a][F.y + 1] || F.y + 1 > KY.SON && g.LIGLER[a][KY.SON])); };
const birakir = F => yas(F) >= 41 || yas(F) >= 36 && ov(F) < 58, birakAcik = F => yas(F) >= 30;
/* Kariyerin sonu: toplamlar ve tek cümlelik hüküm */
function bilanco(F) { const G = F.gec, t = k => G.reduce((a, x) => a + (x[k] || 0), 0), tp = Math.max(...G.map(x => x.ov), ov(F)), gt = F.kart ? Math.max(...F.kart.slice(1).map(x => x[0])) : null, f = gt == null ? 0 : tp - gt; return { sz: G.length, o: t('o'), g: t('g'), a: t('a'), kp: G.flatMap(x => x.kp.map(k => [x.y, k])), od: G.flatMap(x => x.od.map(k => [x.y, k])), tp, gt, f, kl: [...new Set(G.map(x => x.klp))], sv: servet(F), cap: F.cap, mg: F.mg }; }

const D = { AKT, GUNL, GUNI, PLAN0, KRPL: krpL, KRO, MNJ, YSM, EKP, MAL, YAT, SPN, SLOT, ov, yas, kl, yeni, dunya, suz, sezonAc, bagla, ben, siradaki, macKur, hizli, macBitir, turKapat, hizi, gozde, form, oynama, medGer, akt, gider, ekc, fiyat, krpGuc, krpAl, krpSp, sponsorYanit, basSec, isOku, isYanit, hocaKonus, al, sat, satis, yatir, cek, servet, mnjSec, zamIste, milHavuz, milliKur, milliAra, turnuva, sezonSonu, teklifler, pazarlik, yazGec, altVar, birakir, birakAcik, bilanco, potGor, gerOv, yurt, haber, mk };
if (typeof module === 'object' && module.exports) module.exports = D; g.FUTBOLCU = D;
})(typeof window === 'object' ? window : globalThis);
