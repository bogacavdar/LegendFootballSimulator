'use strict';
/* Yardımcı antrenör. Maç öncesi raporu kadrolardan, maç içi notları maçta gerçekten olanlardan çıkarır, rastgele laf etmez.
   Plan öğütleri ölçüldü (araclar/plan_dene.js): zayıf takıma savunma + uzun pas + geride bekleme, güçlü takıma hücum yarıyor. */
(function (g) {
const M = g.MOTOR || require('./motor.js');
const saha = T => M.DIZ[T.diz].map((s, k) => { const o = (T.oyuncular || T.L)[T.ilk[k]]; return o && { o, s, v: o.ov * M.yerUy(s, o) }; }).filter(Boolean);
const enIyi = (L, f) => L.slice().sort((a, b) => f(b) - f(a))[0];
const deg = (o, m) => o.ov * M.uyum(m, o) * (1 - (100 - (o.kond0 ?? 100)) * .0032) * (1 + ((o.mor0 ?? 50) - 50) * .0012);
const kn_ = v => Math.round(v), us = (o, k) => o.yt ? o.yt[k] : 0;
/* ---- Yerleşim ---- Oyuncunun o yerdeki gücü ve yorgunluğu düşülmüş hali. Kondisyonu 88'in üstünde olana karışılmaz */
const yer = (o, s) => o.ov * M.yerUy(s, o), yerY = (o, s) => yer(o, s) * (1 - Math.max(0, 88 - (o.kond0 ?? 100)) * .0055);
const YERE = { KL: ['kaleye'], STP: ['stopere'], BEK: ['sol beke', 'sağ beke'], DOS: ['ön liberoya'], OS: ['orta sahaya'], OOS: ['forvet arkasına'], KNT: ['sol kanada', 'sağ kanada'], SF: ['forvete'] }, yere = s => YERE[s.m][s.y > 50 ? YERE[s.m].length - 1 : 0];
/* V[yer][oyuncu] toplamını en büyük yapan dağılım (atama sorunu, Macar yöntemi). Dönen: her yerin oyuncusu */
function ata(V) {
  const n = V.length, m = V[0].length, u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), p = Array(m + 1).fill(0), yol = Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++) { const en = Array(m + 1).fill(1e9), g_ = Array(m + 1).fill(false); let j0 = 0; p[0] = i;
    do { g_[j0] = true; const i0 = p[j0]; let d = 1e9, j1 = 0; for (let j = 1; j <= m; j++) if (!g_[j]) { const c = -V[i0 - 1][j - 1] - u[i0] - v[j]; if (c < en[j]) { en[j] = c; yol[j] = j0; } if (en[j] < d) { d = en[j]; j1 = j; } }
      for (let j = 0; j <= m; j++) if (g_[j]) { u[p[j]] += d; v[j] -= d; } else en[j] -= d; j0 = j1; } while (p[j0]);
    do { const j1 = yol[j0]; p[j0] = p[j1]; j0 = j1; } while (j0); }
  const r = Array(n).fill(-1); for (let j = 1; j <= m; j++) if (p[j]) r[p[j] - 1] = j - 1; return r;
}
/* Aynı dizilişte eldeki en iyi on birle karşılaştırır. kal: kadrodan çıkarılmayacaklar. Yerinde kalana ufak bir pay verilir, aynı kapıya çıkan yerleşim için kimse oynatılmaz.
   Dönen: birbirinden bağımsız değişiklikler { C: yerler, en: yeni on bir, kz: kazanç }, büyük olan önce. Belirgin kazanç getirmeyen söylenmez: yerini yadırgayan biri varsa 2, tek yedek için 3,
   herkes yerindeyken birkaç kişiyi oynatmak için 6 güç aranır. Menajerin ufak tercihine karışılmaz */
function duzelt(A, kal) {
  const S = M.DIZ[A.diz], L = A.oyuncular, sm = A.ilk, I = L.map((_, i) => i).filter(i => !L[i].sakat && !L[i].cikti && !L[i].kirmizi && (sm.includes(i) || !(A.dinlen || {})[L[i].asil ?? L[i].ad])), d = (i, k) => !I.includes(i) ? 0 : (kal.has(i) ? yer : yerY)(L[i], S[k]);
  const V = S.map((_, k) => I.map(i => d(i, k) + (sm[k] === i ? 1 : 0) + (kal.has(i) ? 500 : 0))); while (V[0].length < 11) V.forEach(r => r.push(0));
  const en = ata(V).map(j => I[j] ?? -1), gor = new Set(), Z = [];
  S.forEach((_, k) => { const C = [], q = [k]; while (q.length) { const x = q.pop(); if (gor.has(x) || en[x] === sm[x]) continue; gor.add(x); C.push(x); for (const y of [sm.indexOf(en[x]), en.indexOf(sm[x])]) if (y >= 0) q.push(y); } if (C.length) Z.push({ C, en, kz: C.reduce((t, x) => t + d(en[x], x) - d(sm[x], x), 0) }); });
  return Z.filter(z => z.C.every(x => en[x] >= 0) && z.kz >= (z.C.some(x => sm[x] >= 0 && M.uyum(S[x].m, L[sm[x]]) < .9) ? 1.5 + z.C.length * .5 : z.C.length > 1 ? 6 : 3)).sort((a, b) => b.kz - a.kz);
}
/* Yerleşim öğüdü: kim nereye geçer, nedeni ne. Dizi olan cümlenin parçaları virgülle birleşir */
function yerOgut(A, Z) {
  const S = M.DIZ[A.diz], L = A.oyuncular, sm = A.ilk, en = Z[0].en, ad = i => M.soy(L[i].ad), r = (i, k) => L[i] ? yer(L[i], S[k]) : 0, bh = s => s[0].toLocaleUpperCase('tr') + s.slice(1), kd = i => L[i].kond0 ?? 100, yb = new Set();
  const P = Z.map(({ C }) => { const giren = C.map(k => en[k]).filter(i => !sm.includes(i)), cikan = C.map(k => sm[k]).filter(i => i >= 0 && !en.includes(i)), yor = cikan.length && kd(cikan[0]) < 86 && C.reduce((t, k) => t + r(en[k], k) - r(sm[k], k), 0) < 2, Q = C.filter(k => sm[k] >= 0).map(k => { const k2 = en.indexOf(sm[k]), y = M.uyum(S[k].m, L[sm[k]]) < .9; if (y) yb.add(sm[k]); return { i: sm[k], k, k2, y, f: (k2 < 0 ? L[sm[k]].ov : r(sm[k], k2)) - r(sm[k], k) }; }).sort((p, q) => (q.k2 >= 0) - (p.k2 >= 0) || q.y - p.y || q.f - p.f);
    if (C.length === 1) { const k = C[0], y = en[k], o = sm[k]; if (o < 0) return { k: 'Kadroda boş yer var', m: [[`${bh(yere(S[k]))} ${ad(y)} girsin`]], ad: `${ad(y)} oynasın` };
      return { k: `${ad(o)} yerine ${ad(y)}`, m: [yor ? `${L[o].ad} yorgun, kondisyonu ${kn_(kd(o))}. Yerine ${L[y].ad} oynayabilir (${L[y].ov}, kondisyonu ${kn_(kd(y))}).` : `Yedekteki ${L[y].ad} (${gucY({ v: r(y, k), o: L[y] })}) bu yerde ${L[o].ad} (${gucY({ v: r(o, k), o: L[o] })}) yerine daha iyi.`], ad: `${ad(y)} oynasın`, y: Q[0].y }; }
    /* Söze yerinde olmayanla ya da yeni yerinde en çok güçlenenle başlanır, sonra boşalan yerler sırayla dolar */
    const b = Q.find(q => q.y) || Q.find(q => q.k2 >= 0 && q.f >= 2), sr = []; let x = b ? b.k2 >= 0 ? b.k2 : b.k : C.find(k => !sm.includes(en[k])) ?? C[0]; const ekle = k => { while (k >= 0 && C.includes(k) && !sr.includes(k)) { sr.push(k); k = sm.indexOf(en[k]); } }; ekle(x); C.forEach(ekle);
    const m = [sr.map((k, n) => { const i = en[k], v = sm.includes(i) ? 'geçsin' : 'girsin'; return n ? `${yere(S[k])} ${ad(i)} ${v}` : v === 'geçsin' ? `${ad(i)} ${yere(S[k])} ${v}` : `${bh(yere(S[k]))} ${ad(i)} ${v}`; }), ...cikan.map(i => `${ad(i)} yedek kalsın.`)];
    const nd = b && b.y ? `${L[b.i].ad} yerinde değil: asıl gücü ${L[b.i].ov}, orada ${kn_(r(b.i, b.k))}.` : yor ? `${L[cikan[0]].ad} yorgun, kondisyonu ${kn_(kd(cikan[0]))}.` : b ? `${L[b.i].ad} yeni yerinde daha iyi: şimdi ${kn_(r(b.i, b.k))}, orada ${kn_(r(b.i, b.k2))}.` : giren.length ? `Yedekteki ${L[giren[0]].ad} (${L[giren[0]].ov}) takımı güçlendirir.` : 'Böyle dizilirsek daha güçlüyüz.';
    return { k: b && b.y ? `${ad(b.i)} yanlış yerde` : yor ? `${ad(cikan[0])} yorgun` : b ? `${ad(b.i)} başka yerde daha iyi` : giren.length ? `${ad(giren[0])} oynamalı` : 'Daha iyi bir yerleşim var', nd, m, ad: 'Böyle diz', y: b && b.y }; });
  const C = Z.flatMap(z => z.C), h = C.length, uz = h > 4, yeni = sm.map((i, k) => C.includes(k) ? en[k] : i), g = x => kn_(M.guc(L, x, A.diz)), ilk = P.find(p => p.y) || P.find(p => p.nd) || P[0]; P.splice(P.indexOf(ilk), 1); P.unshift(ilk);
  return { k: yb.size > 1 ? `${yb.size} oyuncu yanlış yerde` : P.length === 1 || yb.size ? ilk.k : `Kadroda ${h} değişiklik`, n: yb.size || Z[0].kz >= 8 ? .5 : 3, ad: P.length > 1 ? 'Hepsini yap' : ilk.ad,
    m: uz ? [...ilk.nd ? [ilk.nd] : ilk.m, `${h} oyuncunun yeri değişecek, takım gücü ${g(sm)} yerine ${g(yeni)} olacak.`] : P.flatMap((p, n) => [...n || !p.nd ? [] : [p.nd], ...p.m]), yap: T => { if (T.diz === A.diz) T.ilk = T.ilk.map((i, k) => C.includes(k) ? en[k] : i); } };
}
/* Kendi yerinde oynayan. Yerini yadırgayan oyuncu övülmez, plan onun üstüne kurulmaz */
const yerli = q => M.uyum(q.s.m, q.o) >= .9;
/* Rakibin en tehlikeli oyuncusu neyiyle tehlikeli, onu kim karşılar */
function tehlike(b, a) {
  const y = enIyi(b.filter(q => q.s.x > 45), q => q.v); if (!y) return null; const o = y.o, st = a.filter(q => q.s.m === 'STP' && yerli(q)), T = [[us(o, 'k') - 82, 'k'], [us(o, 'c') - 86, 'c'], [o.oz ? o.oz[0] - 86 : -9, 'h'], [us(o, 'u') - 86, 'u'], [us(o, 'f') - 88, 'f']].sort((p, q) => q[0] - p[0])[0];
  const ha = enIyi(st, q => us(q.o, 'k')), hz = enIyi(st, q => q.o.oz ? q.o.oz[0] : 0); let ek = '';
  if (T[0] > 0) ek = T[1] === 'k' ? ` Kafa toplarında çok güçlü.${ha ? ` Havada en iyi karşılığımız ${M.soy(ha.o.ad)}.` : ''}` : T[1] === 'c' ? ' Birebirde durdurmak zor, çalımla adam eksiltir.' : T[1] === 'h' ? ` Çok hızlı, arkaya atılan toplara koşar.${hz ? ` En hızlı stoperimiz ${M.soy(hz.o.ad)}.` : ''}` : T[1] === 'u' ? ' Uzaktan iyi vurur, ceza sahası önünde boş kalmasın.' : ' Frikikte tehlikeli, kaleye yakın faul yapmayalım.';
  const L = b.filter(q => q.s.x > 45).map(q => q.v).sort((p, q) => q - p); return { m: `En tehlikeli oyuncuları ${o.ad} (${y.s.m} ${o.ov}).${ek}`, o, fark: L[0] - (L[1] ?? L[0]) };
}
/* Dönen: S: en çok üç öğüt, H: S ve arkasından rakip hakkında bilgi satırları. k: tek satırlık özet, m: açıklama (cümle ya da cümleler), n: önem sırası, O: dokunduğu taktik ayarları.
   İki öğüt aynı ayara başka şey diyemez, önemli olan kalır.
   Öğütler: [{ m: cümle, ad: düğme yazısı, yap: taktiği değiştiren iş }]. bil: { sira, puan, form, gol } ligdeki durumu.
   Taktik öğütleri ölçüldü: hava üstünlüğünde uzun pas maç başına +0,26 puan (araclar/ogut_dene.js). */
/* Yerindeki gücü listedekinden düşük olan oyuncuda ikisi de yazılır, yoksa iki ekrandaki sayı birbirini tutmaz */
const gucY = q => kn_(q.v) < q.o.ov ? `burada ${kn_(q.v)}, asıl gücü ${q.o.ov}` : `${kn_(q.v)}`;
/* Rakibe göre kurulan plan o maça özeldir: T.oz ayarın eski hâlini tutar, sezon.js taktikSakla takıma onu yazar. Menajer ayara elle dokununca kalıcı olur (oyun.js). yrU: uzun topu yardımcı önerdi */
const macaKur = O => T => { const z = { ...T.oz }; for (const k in O) if (!(k in z) && (T[k] ?? 0) !== O[k]) z[k] = T[k] ?? 0; T.oz = z; if (O.pas === 2) T.yrU = 1; Object.assign(T, O); }, kaliciKur = O => T => { const z = { ...T.oz }; for (const k in O) delete z[k]; T.oz = z; Object.assign(T, O); };
/* Bir ayar öğüdünün karşısındaki makul yol: [iki yolun bedeli, düğmesi, ayarı] */
const ikiYol = (O, A) => O.anlayis > 0 ? ['Hücum oynarsak arkada yer kalır. Dengeli çıkarsak az yeriz ama kapanan takımı açmak zorlaşır.', 'Dengeli çık', { anlayis: 0 }]
  : O.anlayis < 0 ? ['Bu planla az yeriz ama topu onlar taşır. Dengeli çıkarsak açık maç olur, iki kalede de gol ihtimali artar.', 'Dengeli çık', { anlayis: 0, pas: 1, pres: 1 }]
  : O.yon ? ['Oraya yüklenirsek öbür taraflara az top gider. Her yerden gelirsek ne yapacağımız zor okunur.', 'Her yerden gel', { yon: 0 }]
  : O.pas === 2 ? ['Uzun oynarsak topu daha çok kaybederiz. Yerden oynarsak top bizde kalır, ceza sahasına girmek uzar.', 'Yerden oyna', { pas: 0, terc: 0 }]
  : O.pres === 2 && O.anlayis == null ? ['Yüksek pres bizi de yorar, arkamız açılır. Beklersek diri kalırız ama onlar da dinlenir.', 'Presi artırma', { pres: Math.min(1, A.pres) }] : null;
function rapor(A, B, bil, kariyer) {
  const a = saha(A), b = saha(B), S = [], gA = M.guc(A.oyuncular, A.ilk, A.diz), gB = M.guc(B.oyuncular, B.ilk, B.diz), f = gA - gB, fy = Math.abs(Math.round(gA) - Math.round(gB)), say = f => bil.form.filter(x => x === f).length;
  if (bil && bil.form.length > 2) { const g = say('G'), m = say('M'), n = bil.form.length; S.push({ m: `Ligde ${bil.sira}. sıradalar. Son ${n} maçta ${g ? g + ' galibiyet' : 'galibiyetleri yok'}${m ? `, ${m} yenilgi` : g ? ', yenilgileri yok' : ''}.${bil.gol ? ` En golcüleri ${bil.gol.ad}, ${bil.gol.g} gol.` : ''}` }); }
  const dv = kariyer && f > M.DUVAR.es + 1 ? M.zayif(B.oyuncular, B.ilk, B.diz) : 0, hc = B.huy && B.huy !== 'denge' && globalThis.KARIYER ? KARIYER.HUY[B.huy] : null, acik = hc && ['hucum', 'pres', 'kumar'].includes(B.huy);
  if (hc && !(dv && acik)) S.push({ m: `Hocaları ${hc[0]}. ${hc[1]}` });
  const th = tehlike(b, a); if (th) { const i = (B.oyuncular || B.L).indexOf(th.o); S.push({ m: th.m + (th.fark >= 5 && A.mark !== i ? ' Yanından adam ayırmayalım, ötekilere biraz boşluk kalır.' : ''), ...(th.fark >= 5 && A.mark !== i ? { k: `${M.soy(th.o.ad)} en büyük tehlike`, n: 5, th: th.m, ad: 'Yakından tut', yap: T => { T.mark = i; } } : {}) }); }
  const sf = enIyi(a.filter(q => q.s.m === 'SF' && yerli(q)), q => us(q.o, 'k')), rs = b.filter(q => q.s.m === 'STP'), rk = rs.reduce((t, q) => t + us(q.o, 'k'), 0) / (rs.length || 1), hava = sf && rs.length && us(sf.o, 'k') - rk >= 10;
  /* Eldeki savunma planı bırakılırken onunla gelen uzun top ve geride bekleme de bırakılır */
  const birak = A.anlayis < 1 ? { ...(A.pas === 2 && !hava ? { pas: 1 } : null), ...(A.pres === 0 ? { pres: 1 } : null) } : null;
  const PLAN = f >= 5 ? { anlayis: 1, ...birak } : f <= -5 ? { anlayis: -1, pas: 2, pres: 0 } : null;
  if (A.tz && A.tz.s === M.imza(A) && A.tz.n >= 4) { const A2 = PLAN && M.imza({ ...A, ...PLAN }) !== M.imza(A) ? [PLAN, f > 0 ? 'Hücumcu oyna' : 'Bu planı kur'] : PLAN ? [{ anlayis: A.anlayis, pas: f > 0 ? A.pas === 1 ? 0 : 1 : A.pas === 2 ? 1 : 2, pres: f > 0 ? A.pres === 2 ? 1 : 2 : A.pres === 0 ? 1 : 0 }, 'Pası ve presi değiştir'] : A.anlayis > 0 ? [{ anlayis: 0, pres: 2 }, 'Dengeli oyna, presi artır'] : A.anlayis < 0 ? [{ anlayis: 0, pas: 0, pres: 2 }, 'Kısa pas, yüksek pres'] : [{ anlayis: A.anlayis, pas: A.pas === 1 ? 0 : 1, pres: A.pres === 2 ? 1 : 2, terc: 0 }, 'Oyunu değiştir'];
    S.push({ m: `${A.tz.n} maçtır aynı oyunu oynuyoruz. ${A.tz.n > 4 ? 'Rakipler buna alışmaya başladı.' : 'Rakipler yakında buna alışır.'}`, k: A.tz.n > 4 ? 'Rakipler oyunumuza alıştı' : 'Rakipler oyunumuza alışıyor', n: 2, O: A2[0], ad: A2[1], yap: (A2[0] === PLAN ? macaKur : kaliciKur)(A2[0]) }); }
  // yorgun yıldız: kararı menajer verir
  const yildiz = a.slice().sort((p, q) => q.o.ov - p.o.ov).slice(0, 4).filter(q => (q.o.kond0 ?? 100) < 80 && !(A.oynar || {})[q.o.asil ?? q.o.ad]).sort((p, q) => p.o.kond0 - q.o.kond0)[0], sorulan = yildiz && yildiz.o, dinle = [];
  /* Hafta içi kupa maçı varsa soru tek oyuncu için değil, yorgunların hepsi için sorulur */
  if (bil && bil.kupa) { const dolu = new Set(A.ilk); a.filter(q => q.s.m !== 'KL' && (q.o.kond0 ?? 100) < 86 && !(A.oynar || {})[q.o.asil ?? q.o.ad]).sort((p, q) => p.o.kond0 - q.o.kond0).forEach(q => { if (dinle.length > 2) return; const y = enIyi(A.oyuncular.map((o, i) => ({ o, i })).filter(z => !dolu.has(z.i) && M.uyum(q.s.m, z.o) >= .9), z => deg(z.o, q.s.m)); if (y && (y.o.kond0 ?? 100) > q.o.kond0) { dolu.add(y.i); dinle.push({ o: q.o, k: M.DIZ[A.diz].indexOf(q.s), i: y.i }); } }); }
  if (dinle.length > 1) S.push({ soru: 1, k: `Hafta içi kupa var, ${dinle.length} kişi yorgun`, n: 1, m: [`Hafta içi ${bil.kupa} maçı var.`, `Yorgunlar: ${dinle.map(x => `${x.o.ad} (${kn_(x.o.kond0)})`).join(', ')}.`, 'Dinlenirlerse o maça taze çıkarlar ama bugün daha zayıf bir takımla oynarız.'], ad: 'Dinlensinler', yap: T => { T.ilk = T.ilk.slice(); T.dinlen = { ...T.dinlen }; dinle.forEach(x => { T.ilk[x.k] = x.i; T.dinlen[x.o.asil ?? x.o.ad] = 1; }); }, ad2: 'Oynasınlar', yap2: T => { T.oynar = { ...T.oynar }; dinle.forEach(x => { T.oynar[x.o.asil ?? x.o.ad] = 1; }); } });
  else if (yildiz) { const k = M.DIZ[A.diz].indexOf(yildiz.s), ys = enIyi(A.oyuncular.map((o, i) => ({ o, i })).filter(q => !A.ilk.includes(q.i) && M.uyum(yildiz.s.m, q.o) >= .9), q => deg(q.o, yildiz.s.m));
    if (ys) S.push({ soru: 1, k: `${M.soy(sorulan.ad)} yorgun`, n: 1, m: `${sorulan.ad} (${sorulan.ov}) yorgun, kondisyonu ${kn_(sorulan.kond0)}. Oynarsa maçın sonuna doğru düşer, sakatlanması da kolaylaşır. Yerine ${ys.o.ad} (${ys.o.ov}) var.`, ad: 'Dinlensin', yap: T => { T.ilk = T.ilk.slice(); T.ilk[k] = ys.i; T.dinlen = { ...T.dinlen, [sorulan.asil ?? sorulan.ad]: 1 }; }, ad2: 'Oynasın', yap2: T => { T.oynar = { ...T.oynar, [sorulan.asil ?? sorulan.ad]: 1 }; } }); }
  /* Aynı dizilişte daha iyi bir yerleşim varsa tek öğütte söylenir. Kararı menajere sorulan ya da "oynasın" dediği yorgunlar kadrodan çıkarılmaz */
  const kal = new Set(A.ilk.filter(i => { const o = A.oyuncular[i]; return o && (o === sorulan || dinle.length > 1 && dinle.some(x => x.o === o) || (A.oynar || {})[o.asil ?? o.ad]); })), DZ = duzelt(A, kal); if (DZ.length) S.push(yerOgut(A, DZ));
  /* Zayıf rakip kapanır: açacak yön kadrolarından okunur. Orada karşısındakinden güçlü adamımız yoksa olan yön söylenir, hiç yoksa yalnız bilgi verilir */
  const gec = d => { const w = (L, f) => enIyi(L.filter(f), q => q.v), x = w(a, q => d === 2 ? ['SF', 'OOS', 'OS'].includes(q.s.m) : ['KNT', 'OOS'].includes(q.s.m) && (d < 0 ? q.s.y < 45 : q.s.y > 55)), z = w(b, q => d === 2 ? q.s.m === 'STP' : q.s.m === 'BEK' && (d < 0 ? q.s.y > 50 : q.s.y < 50)); return !!x && (!z || x.v > z.v); }, dy = dv && (gec(dv) ? dv : [2, -1, 1].find(d => d !== dv && gec(d)) || 0), yuk = d => d === 2 ? 'göbekten' : d > 0 ? 'sağdan' : 'soldan';
  if (dv) S.push({ k: dv === 2 ? 'Kapanacaklar, göbekleri zayıf' : dv > 0 ? 'Kapanacaklar, sol tarafları zayıf' : 'Kapanacaklar, sağ tarafları zayıf', n: 4, ...(dy ? { O: { yon: dy } } : {}), m: [acik ? `Normalde ${hc[0]} oynuyorlar ama güç farkı yüzünden bugün geride bekleyecekler.` : 'Kapanacaklar, iyi oynamak yetmeyebilir.', `En zayıf yerleri ${dv === 2 ? 'göbekleri' : dv > 0 ? 'sol tarafları' : 'sağ tarafları'}${dy === dv ? `, ${dv === 2 ? 'oradan' : yuk(dv)} yüklenelim` : ` ama orada onları geçecek adamımız yok${dy ? `, ${yuk(dy)} yüklenelim` : ''}`}.`], ...(!dy || A.yon === dy ? {} : { ad: dy === 2 ? 'Göbekten yüklen' : dy > 0 ? 'Sağdan yüklen' : 'Soldan yüklen', yap: macaKur({ yon: dy }) }) });
  const bk = b.filter(q => q.s.m === 'BEK').sort((p, q) => p.v - q.v), kn = a.filter(q => q.s.m === 'KNT' && yerli(q));
  if (!dv && bk.length === 2 && bk[1].v - bk[0].v >= 3) { const sol = bk[0].s.y > 50, bz = kn.find(q => sol ? q.s.y < 50 : q.s.y > 50), ot = kn.find(q => q !== bz), deg_ = bz && ot && yer(ot.o, bz.s) - bz.v >= 2 && yer(ot.o, bz.s) > bk[0].v;
    /* karşısındaki adamımız ondan güçlü değilse orası zayıf yer sayılmaz */
    if (deg_ || !bz || bz.v > bk[0].v) S.push({ m: `Zayıf yerleri ${sol ? 'sağ' : 'sol'} bekleri ${bk[0].o.ad} (${gucY(bk[0])}).${deg_ ? ` En iyi kanadın ${M.soy(ot.o.ad)} öbür tarafta oynuyor.` : bz ? ` Karşısında ${M.soy(bz.o.ad)} (${gucY(bz)}) var, oradan gelmeliyiz.` : ' O taraftan gelirsek boşluk buluruz.'}`, ...(!deg_ && bk[1].v - bk[0].v >= 6 && A.yon !== (sol ? -1 : 1) ? { k: sol ? 'Sağ bekleri zayıf' : 'Sol bekleri zayıf', n: 6, O: { yon: sol ? -1 : 1 }, ad: sol ? 'Soldan yüklen' : 'Sağdan yüklen', yap: macaKur({ yon: sol ? -1 : 1 }) } : {}), ...(deg_ ? { k: 'En iyi kanadın ters tarafta', n: 6, ad: 'Kanatları değiştir', yap: T => { const p = A.oyuncular.indexOf(bz.o), q = A.oyuncular.indexOf(ot.o), i = T.ilk.indexOf(p), j = T.ilk.indexOf(q); if (i >= 0 && j >= 0) { T.ilk = T.ilk.slice(); T.ilk[i] = q; T.ilk[j] = p; } } } : {}) }); }
  const ayar = (O, m, ad, k, n) => S.push({ m, k, n, O, ...(Object.keys(O).every(k => A[k] === O[k]) ? {} : { ad, yap: macaKur(O) }) });
  if (hava && f > -5) ayar({ pas: 2, terc: 1 }, `${sf.o.ad} havada stoperlerinden çok üstün. Uzun oynayıp kanattan orta yaparsak gol buluruz.`, 'Uzun oyna', `${M.soy(sf.o.ad)} havada üstün`, 5);
  if (f >= 5) ayar(PLAN, dv ? [`Kâğıt üstünde ${fy} güç üstünüz.`, 'Üzerlerine gidelim, erken gol onları açılmak zorunda bırakır.'] : `Kâğıt üstünde ${fy} güç üstünüz. Üzerlerine gidelim, kalitemiz açık oyunda daha çok fark eder.`, 'Hücumcu oyna', 'Güçlü taraf biziz', 3.5);
  else if (f <= -5) ayar(PLAN, `Bizden ${fy} güç yukarıdalar. En iyi şansımız geride beklemek ve uzun topla çıkmak.`, 'Bu planı kur', 'Güçlü taraf onlar', 2.5);
  { const kr = T => { const L = T.ilk.slice(1).map(i => T.oyuncular[i]).filter(Boolean); return L.reduce((t, o) => t + (o.kond0 ?? 100), 0) / (L.length || 1); }, kb = kr(B); if (kb < 87 && kr(A) - kb > -4) ayar(f >= 5 ? { pres: 2, pas: 0 } : { pres: 2, pas: 0, anlayis: Math.min(0, A.anlayis) }, `Rakip hafta içinde oynadı, ortalama kondisyonları ${kn_(kb)}. Yüksek pres yorgun takımı hataya zorlar.`, 'Presle bas', 'Rakip yorgun', 4.5); }
  /* Başka bir maçtan kalan savunma planı yakın güçte de söylenir. Bu maç için kurulmuşsa menajer az önce kendi istemiştir */
  if (Math.abs(f) < 5 && A.anlayis < 0 && !(A.oz && 'anlayis' in A.oz)) { const O = { anlayis: 0, ...birak }; S.push({ k: 'Savunma planı kurulu', n: 3.6, O, m: 'Güçler yakın, geride beklemek şart değil. Dengeli oynarsak daha çok pozisyon buluruz.', ad: 'Dengeli kur', yap: kaliciKur(O) }); }
  if (Math.abs(f) < 5 && !S.some(s => s.O && 'anlayis' in s.O)) S.push({ m: 'Güçler yakın. Dengeli başla, gidişe göre değiştir.' });
  const fr = enIyi(b, q => us(q.o, 'f')); if (A.sert === 2 && fr && us(fr.o, 'f') >= 85) ayar({ sert: 1 }, `Çok sert oynuyoruz ama ${fr.o.ad} iyi frikik kullanıyor.`, 'Sertliği düşür', `${M.soy(fr.o.ad)} frikikte tehlikeli`, 6);
  if (A.pres === 2) { const h = enIyi(b.filter(q => q.s.x > 60 && q.o.oz), q => q.o.oz[0]), st = a.filter(q => q.s.m === 'STP' && q.o.oz), hv = st.reduce((t, q) => t + q.o.oz[0], 0) / (st.length || 1); if (h && st.length && h.o.oz[0] - hv >= 18) ayar({ pres: 1 }, `Yüksek presle arkamız boş kalıyor. ${h.o.ad} stoperlerimizden çok daha hızlı.`, 'Presi düşür', 'Presin arkası boş', 4); }
  /* Düğmeli olanlar önem sırasına girer. Önce konuşulmuş bir ayara başka şey diyen ya da yeni bir şey demeyen öğüt atılır */
  const al = {}, is = S.filter(s => s.yap || s.O).sort((p, q) => p.n - q.n).filter(s => { if (!s.O) return true; const K = Object.keys(s.O); if (K.some(k => k in al && al[k] !== s.O[k]) || K.every(k => k in al)) return false; const yn = al.yon ?? s.O.yon ?? A.yon, tr = al.terc ?? s.O.terc ?? A.terc; if (tr === 1 && yn === 2 && ('yon' in s.O || 'terc' in s.O)) return false;   /* göbekten yüklenirken orta açılmaz: iki öğüt tek plana hizmet eder */
    Object.assign(al, s.O); return true; }), sec = A.sec || {}, ust = is.filter(s => s.yap && !sec[s.k]).slice(0, 3), ilk = ust.find(s => s.O);
  /* Ayar değiştiren ilk öğüt iki makul yolla ve ikisinin bedeliyle gelir, kararı menajer verir. Öbür yol seçilince öğüt o maçta yinelenmez (sec) */
  const Y = ilk && !ilk.yap2 && !Object.keys(sec).length && ikiYol(ilk.O, A); if (Y) { const k = ilk.k; ilk.m = [].concat(ilk.m, Y[0]); ilk.ad2 = Y[1]; ilk.yap2 = T => { macaKur(Y[2])(T); T.sec = { ...T.sec, [k]: 1 }; }; }
  /* İlk öğüt markajsa onun da iki yolu ve bedeli yazılır */
  else if (ust[0] && ust[0].th && !Object.keys(sec).length) { const q = ust[0], k = q.k; q.m = [q.th, 'Tutarsak ötekilere boşluk kalır, tutmazsak o adam topla döner.']; q.ad2 = 'Tutma, düzeni koru'; q.yap2 = T => { T.sec = { ...T.sec, [k]: 1 }; }; }
  const yz = a.find(q => M.uyum(q.s.m, q.o) < .9);
  return { S: ust, H: [...ust, ...S.filter(s => !s.yap && !s.O || is.includes(s) && !ust.includes(s)).map(s => sec[s.k] ? { m: s.m } : s)], bos: yz ? `${yz.o.ad} yerinde değil ama bu dizilişte elimizde daha iyisi yok.` : 'Değiştirecek bir şey görmüyorum, bu kadro hazır.' };
}
/* Taktiğin sahada ne getirdiği: maçta sayılanlardan kısa satırlar. hep: seçim yoksa atakların dağılımı da yazılır */
function sonuc(mac, t = 0, hep = true) {
  const T = mac.tk[t], R = mac.tk[1 - t], c = T.tac, S = [], n = v => v || 'hiç', YN = { '-1': [0, 'Soldan'], 2: [1, 'Göbekten'], 1: [2, 'Sağdan'] }[T.yon];
  /* Maçın ortasında istenen bir şeyin sayıları istendiği andan başlar */
  const beri = (k, a, v) => { const d = t ? null : (mac.degL || []).filter(d => d.L.some(q => q[0] === k)).pop(); return d ? [v.map((x, i) => x - d.s[a][i]), `${d.dk}. dakikadan beri `] : [v, '']; };
  if (YN) { const [H, br] = beri('yon', 'h', c.h), h = H[YN[0]], s = beri('yon', 's', c.s)[0][YN[0]], y = br ? YN[1].toLocaleLowerCase('tr') : YN[1]; S.push(`${br}${y}: ${h} atak, ${s ? s + ' şut' : 'şut yok'}.${h >= 5 && !s ? ' Oradan sonuç alamıyoruz.' : ''}`); }
  if (T.terc === 1) { const b = Object.entries(c.ob).sort((p, q) => q[1] - p[1])[0], [o, br] = beri('terc', 'o', c.o); S.push(`${br}${br ? 'kanat ortası' : 'Kanat ortası'}: ${!o[0] ? 'henüz yok' : `${o[0]} kez denendi, ${o[1] ? `${o[1]} tanesi bizimkilere ulaştı` : 'hiçbiri bizimkilere ulaşmadı'}`}${!br && b && b[1] > 1 ? `, ${b[1]} kez ${M.soy(T.L[b[0]].ad)}` : ''}.`); }
  if (T.terc === 2) { const [a, br] = beri('terc', 'p', c.a); S.push(`${br}${br ? 'savunmanın' : 'Savunmanın'} arkasına ${a[0]} pas denendi${a[0] ? a[1] ? `, ${a[1]} tanesi adamını buldu` : ', hiçbiri adamını bulmadı' : ''}.`); }
  if (T.mark >= 0 && R.L[T.mark]) { const m = c.mi === T.mark ? c.m : [0, 0, 0], k = mac.markci(T); S.push(`Markaj: ${R.L[T.mark].kisa}${k ? `, tutan ${k.kisa}` : ''}`+ `. ${m[0] ? `Önde ona ${m[0]} pas atıldı, ${m[1] ? `${m[1]} tanesi kesildi` : 'hiçbiri kesilmedi'}.` : 'Önde ona hiç pas atılmadı.'} ${m[2] ? `Yine de ${m[2]} şut çekti` : 'Şut çekemedi'}.`); }
  if (hep) S.push(`Ataklarımız: soldan ${c.h[0]}, göbekten ${c.h[1]}, sağdan ${c.h[2]}. Rakip: soldan ${R.tac.h[0]}, göbekten ${R.tac.h[1]}, sağdan ${R.tac.h[2]}.`);
  return S;
}
/* Maç sonunda tek değerlendirme: yön başına atak ve şut, bir sonuç cümlesi. Taktik maç içinde değiştiyse öncesi ve sonrası aynı biçimde; birden çok değişiklikte iki yanında da en çok süre kalan seçilir. Neden sayılmaz: skor ve rakip de değişmiştir */
function getiri(mac) {
  const ks = mac.tk[0].ist.ksut > 0 ? [`Kornerden ${mac.tk[0].ist.ksut} şut.`] : [], c = mac.tk[0].tac, AD = ['Soldan', 'Göbekten', 'Sağdan'], top = L => L.reduce((a, b) => a + b, 0), bas = ((mac.tkD || [])[0] || { sn: (mac.durum ? mac.durum.dk : 0) * 60 }).sn, kis_ = d => Math.min(d.s.sn - bas, mac.sn - d.s.sn);
  const D_ = (mac.degL || []).filter(d => d.L.some(q => q[0] !== 'oyn')).sort((a, b) => kis_(b) - kis_(a))[0], d = D_ && kis_(D_) >= 600 ? D_ : null;
  const yaz = (h, s) => h.map((n, i) => n ? `${AD[i]} ${n} atakta ${s[i] ? s[i] + ' şut bulduk' : 'şut bulamadık'}.` : '').filter(Boolean).join(' ') || 'Hiç atak kuramadık.';
  if (d) { const h1 = d.s.h, s1 = d.s.s, h2 = c.h.map((x, i) => x - h1[i]), s2 = c.s.map((x, i) => x - s1[i]), a = top(h1), b = top(h2), p = top(s1) / (a || 1), q = top(s2) / (b || 1);
    return [`Değişiklikten önce: ${yaz(h1, s1)}`, `${d.da === 'Devre arasında' ? 'Devre arasından sonra' : `${dkE(d.dk, 1)} sonra`}: ${yaz(h2, s2)}`, ...ks, a < 8 || b < 8 ? 'Karşılaştırmak için atak sayısı az.' : q > p * 1.4 && q - p > .08 ? 'Değişiklikten sonra atak başına daha çok şut bulduk.' : p > q * 1.4 && p - q > .08 ? 'Değişiklikten sonra atak başına daha az şut bulduk.' : 'Değişiklikten sonra atak başına şut sayısı pek değişmedi.']; }
  const O = c.h.map((n, i) => [i, n, c.s[i], c.s[i] / (n || 1)]).filter(x => x[1] >= 5).sort((x, y) => y[3] - x[3]);
  /* Az denenmiş bir yönün oranı (5 ataktan az) söylenecek yönü geçiyorsa oran cümlesi kurulmaz, sayının kendisi söylenir */
  const Y_ = i => ['soldan', 'göbekten', 'sağdan'][i], z = O[O.length - 1], az = c.h.map((n, i) => [i, n, c.s[i] / (n || 1)]).filter(x => x[1] && x[1] < 5), AZ = 'Yönleri karşılaştırmak için atak sayısı az.', cokO = o => { const g = az.filter(x => x[2] > o[3]); return !g.length ? `Atak başına en çok şutu ${Y_(o[0])} bulduk.` : g.length < 2 && c.s.every((s, i) => i === o[0] || s < o[2]) ? `En çok şutu ${Y_(o[0])} bulduk, ${Y_(g[0][0])} yalnızca ${g[0][1] > 1 ? g[0][1] : 'bir'} kez geldik.` : AZ; };
  return [yaz(c.h, c.s), ...ks, !top(c.s) ? 'Bu ataklardan hiç şut çıkmadı.' : O.length < 2 ? AZ : O[0][2] > 1 && O[0][3] > O[1][3] * 1.4 ? cokO(O[0]) : O[0][3] > z[3] * 1.8 && O[0][3] - z[3] > .1 ? az.some(x => x[2] < z[3]) ? AZ : `Atak başına en az şutu ${Y_(z[0])} bulduk.` : 'Yönler arasında belirgin bir fark yoktu.'];
}
/* ---------- maçın hikâyesi ----------
   Maç sonu, devre arası ve değişikliklerin yorumu aynı olaylardan çıkar, bu yüzden birbirine ters düşmez */
const SY = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'], sy = n => SY[n] || '' + n, buy = s => s[0].toLocaleUpperCase('tr') + s.slice(1), kucuk = s => s[0].toLocaleLowerCase('tr') + s.slice(1), YE = { 2: 'ikiye', 3: 'üçe', 4: 'dörde', 5: 'beşe', 6: 'altıya', 7: 'yediye', 8: 'sekize', 9: 'dokuza' };
/* Dakikanın eki okunuşa göre gelir: 23'te, 90+2'de. a verilirse 62'den */
const DKB = ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'], DKO = ['de', 'da', 'de', 'da', 'ta', 'de', 'ta', 'te', 'de', 'da'];
const dkE = (d, a) => { const n = +(d + '').split('+').pop(); return `${d}'${n % 10 ? DKB[n % 10] : DKO[n / 10 % 10]}${a ? 'n' : ''}`; }, dkZ = d => { const [a, b] = (d + '').split('+'); return +a + (+b || 0) / 100; };
/* Golün nereden geldiği. y 0: "penaltıdan yedik", y 1: "penaltıyla geriye düştük". Kaydı olmayan golde (eski kayıt) boş kalır */
const KAY = { P: [' penaltıdan', ' penaltıyla'], K: [' kornerden', ' kornerden'], F: [' frikikten', ' frikikle'], S: [' frikikten', ' frikikle'] }, kay = (o, y = 1) => (KAY[o.pen ? 'P' : o.kay] || ['', ''])[y];
/* Sakatlanan oyuncu hemen çıkmış, sonradan çıkmış ya da oyunda kalmış olabilir */
const sakatC = (mac, o) => { const d = mac.olay.slice(mac.olay.indexOf(o)).find(q => q.tur === 'degisiklik' && q.t === o.t && q.cikan && q.cikan.i === o.o.i), z = dkZ(o.dk), y = d && dkZ(d.dk), b = `${dkE(o.dk)} ${o.o.kisa}`; return !d ? `${b} sakatlandı${o.o.sahada ? ' ama oyunda kaldı' : ''}` : y - z <= 2 && !(z < 46 && y >= 46) ? `${b} sakatlanıp çıktı` : z < 46 && y >= 46 && y < 47 ? `${b} sakatlandı, devre arasında çıktı` : `${b} sakatlandı, ${dkE(d.dk)} çıktı`; };
/* Her hücumdan sonra çağrılır, görüntü kapalıyken de: o hücumda gerçekten olanlar saklanır.
   mac.gz: { b: kaydın başladığı saniye, v: vuruşlar [saniye, takım, oyuncu, nereden, sonuç, karşı karşıya mı], k: karşı karşıya kalanlar { 'takım-oyuncu': [kaç kez, kaçı savunmanın arkasına kaçarak] }, p: gol olmayan penaltılar [dakika, takım, oyuncu, sonuç] } */
function gor(mac, h) {
  const A = h && h.adim; if (!A || !A.length) return; const z = mac.gz ||= { b: A[0].sn, v: [], k: {}, p: [] }, b = A[0].tip, kk = new Map(), arka = o => A.some(a => a.o === o && a.tip === 'pas' && a.bire) ? 1 : 0;
  const nr = i => b === 'penalti' ? 'P' : b === 'korner' && i < 7 ? 'K' : b === 'serbest' ? i < 2 ? 'F' : A[1].tip === 'orta' && i < 5 ? 'S' : '' : '';
  A.forEach((a, i) => { if (a.kk && i && A[i - 1].o) kk.set(A[i - 1].o, arka(A[i - 1].o)); if (!a.vurus || !a.o) return; const on = A.slice(0, i).reverse().find(p => p.o === a.o && !p.vurus), r = A[i + 1] || {}, bb = !!(on && (on.bire || on.kc)), so = r.tip === 'gol0' ? A.slice(i + 2, i + 5).some(p => p.tip === 'gol') ? 'gol' : 'iptal' : r.tip || ''; if (bb) kk.set(a.o, arka(a.o));
    z.v.push([Math.round(a.sn), a.o.t, a.o.i, nr(i), so, bb ? 1 : 0]); if (b === 'penalti' && !z.p.some(p => p[4] === A[0].sn) && so !== 'gol') z.p.push([mac.dakikaYazi(a.sn), a.o.t, a.o.i, so, A[0].sn]); });
  kk.forEach((v, o) => { const k = o.t + '-' + o.i, e = z.k[k] || [0, 0]; z.k[k] = [e[0] + 1, e[1] + v]; }); const g = A.findIndex(a => a.tip === 'gol'); if (g > 0) for (const o of h.olay || []) if (o.tur === 'gol') { o.kay = nr(g - 1); o.gy = kaynak(A, g); }
}
/* Golün akan oyunda nereden geldiği: { y: 0 sol, 1 göbek, 2 sağ (motorun atak yönü sayımıyla aynı kural: son bölgedeki en açık yer), o: ortadan, a: savunmanın arkasına atılan pastan, k: kendi yarı sahamızda kapıp en çok üç pasla } */
const kaynak = (A, g) => { const t = A[g].o ? A[g].kendi ? 1 - A[g].o.t : A[g].o.t : 0, il = a => t ? 100 - a.x : a.x, S = A.slice(0, g).filter(a => a.o && a.o.t === t), L = S.filter(a => il(a) > 66 && a.tip !== 'penalti'), q = L.filter(a => !a.vurus).sort((p, r) => Math.abs(r.y - 50) - Math.abs(p.y - 50))[0] || L[0], y = q && (t ? 100 - q.y : q.y);
  return { y: q ? y < 34 ? 0 : y > 66 ? 2 : 1 : -1, o: S.slice(-3).some(a => a.tip === 'orta') ? 1 : 0, a: S.slice(-4).some(a => a.tip === 'pas' && a.bire) ? 1 : 0, k: A[0].tip === 'al' && A[0].o && A[0].o.t === t && il(A[0]) < 50 && S.filter(a => a.tip === 'pas' || a.tip === 'orta').length < 4 ? 1 : 0 }; };
/* Hamlenin payı olabilecek gol: duran toptan ve rakibin kendi kalesine attığı gol hiçbir ayara yazılmaz. Yön, orta ve ara pası yalnızca kendi yolundan gelen golü, geri çekilmek yalnızca kontrayı sahiplenir. Kaynağı yazılmamış eski kayıtta duran top dışındaki gol sayılır */
const DURAN = o => !!(o.pen || o.kay || o.kendi), pay = (o, a, v) => { if (DURAN(o)) return false; const g = o.gy; return !g || (a === 'yon' && v ? g.y === { '-1': 0, 2: 1, 1: 2 }[v] : a === 'terc' && v ? !!(v === 1 ? g.o : g.a) : a === 'anlayis' && v < 0 ? !!g.k : true); };
const PAYC = (a, v) => a === 'yon' && v ? { '-1': 'soldan', 2: 'göbekten', 1: 'sağdan' }[v] : a === 'terc' && v ? v === 1 ? 'kanat ortasından' : 'ara pasından' : a === 'anlayis' && v < 0 ? 'kontradan' : 'akan oyundan';
/* Skorun gidişi ve kırmızı kartlar, t takımının gözünden. Kırılma anında yalnızca menajerin yönettiği bölüm sayılır.
   f0, f: ilk ve son fark. G: goller { o, dk, z, e: önceki fark, f: sonraki fark, biz }. b: sonucu belirleyen gol. K, R: bizim ve rakibin kırmızısı { o, dk, z, sure, n, once } */
function seyir(mac, t = 0) {
  const d = mac.durum, y = s => s[t] - s[1 - t], E = mac.olay, bas = d ? d.dk : 0, son = mac.bitti ? dkS(mac) : Math.floor(mac.sn / 60), n0 = d ? d.ol.length + [0, 1].reduce((s, i) => s + (d.tk[i].kir || []).filter(ad => mac.tk[i].L.some(p => p.ad === ad)).length, 0) : 0, f0 = d ? y(d.gol) : 0;
  let f = f0; const G = E.slice(n0).filter(o => o.tur === 'gol').map(o => { const e = f; f = y(o.skor); return { o, dk: o.dk, z: dkZ(o.dk), e, f, biz: o.t === t }; }), F = [f0, ...G.map(g => g.f)];
  const kr = n => { const L = E.filter(o => o.tur === 'kirmizi' && o.t === n), o = L[0]; if (!o) return null; const once = E.indexOf(o) < n0, z = once ? bas : dkZ(o.dk); return { o, dk: o.dk, z, once, n: L.length, sure: son - Math.floor(z) }; };
  return { bas, son, f0, f, G, az: Math.min(...F), cok: Math.max(...F), onde: G.filter(g => g.e <= 0 && g.f > 0), geri: G.filter(g => g.e >= 0 && g.f < 0), esit: G.filter(g => g.e < 0 && !g.f), b: G.slice().reverse().find(g => Math.sign(g.e) !== Math.sign(g.f)) || null, K: kr(t), R: kr(1 - t) };
}
const gecGol = g => !!g && (g.z >= 87 && g.z < 91 || g.z >= 117);
/* Fırsatların dengesi: şut ve gol beklentisi birlikte, sayı azken de geçerli. k: 2 çoğu bizde, 1 biraz bizden yana, 0 denk, eksiler rakipten yana.
   ters: çok vuranla iyi yerden vuran ayrı takım (1 biz çok vurduk, -1 rakip). zor: çok vuranın şutları daha iyi yerden değil, yalnızca daha çok */
function denge(mac, t = 0) {
  const p = [0, 0]; if (mac.durum) for (const [n, , , ek] of mac.durum.ol) if (!/kendi/.test(ek || '')) p[n]++;   // önceki goller menajerin değildir
  const [a, b] = [t, 1 - t].map(n => ({ s: Math.max(0, mac.tk[n].ist.sut - p[n]), x: Math.max(0, mac.tk[n].ist.xg - p[n] * .3) })), z = (a.s - b.s) / Math.sqrt(a.s + b.s + 1), q = (a.x - b.x) / Math.sqrt(a.x + b.x + .3), v = z * .5 + q * 1.6, m = Math.abs(v), yn = Math.sign(z);
  /* Cümle, yanında yazan gol beklentisiyle uyuşur: belirgin fark dengeli sayılmaz, yakın sayılara "çoğu" denmez. d: yazılan sayıların farkı (onda bir), o: oranı */
  const [x, y] = [a, b].map(n => Math.round(+n.x.toFixed(1) * 10)), d = x - y, o = Math.max(x, y) / Math.max(1, Math.min(x, y)), k = m < .6 ? Math.abs(d) >= 5 && o >= 1.5 ? Math.sign(d) : 0 : Math.sign(v) * (m < 1.5 || o < 1.5 ? 1 : 2), ters = Math.abs(z) >= .8 && q * yn <= -.12 ? yn : 0, [n1, n2] = yn > 0 ? [a, b] : [b, a];
  return { a, b, v, k: k * d > 0 ? k : 0, ters, zor: !ters && Math.abs(z) >= .9 && (Math.abs(q) < .12 || o < 1.5 && n1.x / n1.s < .65 * n2.x / Math.max(1, n2.s)) ? yn : 0 };
}
/* Maçın en önemli bir ya da iki şeyi: nasıl öne geçildi ya da geriye düşüldü, eksik kalındı mı, sonucu hangi gol belirledi */
const GAL = ['galibiyet', 'galibiyeti'], EST = ['eşitlik', 'eşitliği'];
function hikaye(mac, t = 0) {
  const { f0, f, G, az, cok, onde, geri, esit, b, K, R } = seyir(mac, t), T = mac.tk[t], kez = L => `${sy(L.length)} kez`, gec = gecGol(b), alt = b && mac.altin && mac.faz > 2 && b.z > 90, dk = b && dkE(b.dk), ky = !b ? '' : b.o.kendi ? b.biz ? ' rakibin kendi kalesine attığı golle' : ' kendi kalemize attığımız golle' : kay(b.o), ky0 = b ? kay(b.o, 0) : '', ilkGol = G.length === 1 && T.gol + mac.tk[1 - t].gol === 1;
  const vur = o => o.pen ? 1 : o.kay === 'F' ? 1 : 0, getir = (ne, g) => g.o.kendi ? `${ne[0]} ${dk} rakibin kendi kalesine attığı golle geldi` : `${ne[1]} ${dk} ${g.o.o.kisa}${vur(g.o) ? kay(g.o) : ''} getirdi`, atti = g => `${g.o.o.kisa}${vur(g.o) ? kay(g.o, 0) : ''} attı`;
  /* Kırmızı kart kısa sürdüyse ve ardından gol yenmediyse söylenmez */
  const tek = K && !R ? K : null, eks = tek && (tek.once || tek.sure >= 10 || G.some(g => !g.biz && g.z >= tek.z)) ? tek.once ? 'on kişiydik' : `${dkE(tek.dk, 1)} sonra ${tek.n > 1 ? 'eksiktik' : 'on kişiydik'}` : '', eksOnce = !!eks && (!b || tek.z <= b.z), basta = g => !!eks && (tek.once || !!g && tek.z <= g.z);
  const faz = R && !K && (R.once || R.sure >= 10) ? `Rakip ${R.once ? '' : dkE(R.dk, 1) + ' sonra '}${R.n > 1 ? 'eksikti' : 'on kişiydi'}` : '', [p, q] = K && R ? K.z <= R.z ? [K, R] : [R, K] : [], ikiEks = !p || p.sure < 10 ? '' : q.once ? 'iki takım da on kişiydi' : Math.floor(q.z) - Math.floor(p.z) < 10 ? `iki takım da ${dkE(q.dk, 1)} sonra on kişiydi` : p === K ? `${p.once ? '' : dkE(p.dk, 1) + ' sonra '}on kişiydik, ${dkE(q.dk)} rakip de eksildi` : `rakip ${p.once ? '' : dkE(p.dk, 1) + ' sonra '}on kişiydi, ${dkE(q.dk)} biz de eksildik`;
  let S = [], y1 = '', y2 = '', ek = '', on_ = '', bir = false;   // y1, y2: maçın gidişi. ek: ikinci cümle. on_: gidişten önce söylenen. bir: ikinci cümle varken y2 söylenmez
  /* Eksik kaldıktan sonra gol olduysa "skoru koruduk" denmez */
  const son10 = d => { const S_ = tek.once ? G : G.filter(g => g.z >= tek.z), y = S_.filter(g => !g.biz).length; return y ? `${eks} ama üstünlüğü bırakmadık` : S_.length ? `${eks} ama farkı açtık` : `${eks}, skoru ${d ? '' : 'yine de '}koruduk`; };
  const farkli = x => `${dkE(x.dk)} fark ${YE[Math.abs(x.f)] || Math.abs(x.f) + ' gole'} çıktı`;
  if (f > 0) {
    const iki = G.filter(g => g.e === 1 && g.f === 2).pop(), tuttu = iki && !G.some(g => g.z >= iki.z && g.f < 2), yn = G.filter(g => !g.biz).pop();
    if (!b) { y1 = 'öndeydik'; y2 = f > f0 ? 'farkı açtık' : yn ? 'yakalatmadık' : 'gol yemeden bitirdik'; }
    else if (alt) { y1 = az < 0 ? 'geriden geldik' : ''; y2 = b.o.kendi ? getir(GAL, b) : `altın golü ${dk} ${atti(b)}`; }
    else if (gec) { y1 = az <= -2 ? `${sy(-az)} farktan döndük` : az < 0 ? 'geriden geldik' : onde.length > 1 || f0 > 0 ? 'bir ara yakalandık' : ilkGol ? 'gol uzun süre gelmedi' : ''; y2 = getir(GAL, b); }
    else if (az < 0) { y1 = az <= -2 ? `${sy(-az)} farktan döndük` : f0 < 0 ? 'geriden başladık' : `${dkE(geri[0].dk)} geriye düştük`; y2 = `maçı ${dk} çevirdik`; }
    else if (onde.length > 1) { y1 = `${kez(onde)} öne geçtik`; y2 = onde.length > 2 ? 'sonuncusunda skoru koruduk' : 'ikincisinde skoru koruduk'; bir = true; }
    else if (f0 > 0) { y1 = 'yakalandık'; y2 = `${dk} yeniden öne geçtik`; }
    else if (ilkGol) { y1 = b.o.kendi ? `rakip ${dk} kendi kalesine attı` : `tek golü ${dk} ${atti(b)}`; y2 = 'skoru koruduk'; bir = true; }
    else if (f > 2) { y1 = `${dk} öne geçtik`; y2 = 'arkası geldi'; }
    else if (tuttu) { y1 = `${dk} öne geçtik`; y2 = `${dkE(iki.dk)} farkı ikiye çıkardık`; }
    else if (cok > 1) { y1 = `${sy(cok)} farkla öndeydik`; y2 = `${dkE(yn.dk)}${kay(yn.o, 0)} bir gol yedik ama yakalatmadık`; bir = true; }
    else { y1 = `${dk} öne geçtik`; y2 = 'bir daha bırakmadık'; bir = true; }
    if (eks) { if (!b) { y1 = ''; y2 = ''; ek = son10(0); } else if (eksOnce) { y1 = `${eks} ama kazandık`; y2 = ''; ek = gec || alt ? alt && !b.o.kendi ? `altın golü ${dk} ${atti(b)}` : getir(GAL, b) : az < 0 ? `maçı ${dk} çevirdik` : getir(GAL, b); } else ek = son10(1); }
    else if (faz) ek = `${faz}, ${b && R.z <= b.z ? 'bunu iyi kullandık' : 'işimiz kolaylaştı'}`;
  } else if (!f) {
    if (!b) { y1 = eks ? '' : `iki takım da ${T.gol ? 'bir gol daha' : 'gol'} bulamadı`; if (eks) ek = `${eks}, gol yemeden bitirdik`; }
    else {
      if (!b.biz) { y1 = cok > 1 ? `${sy(cok)} farkla öndeydik` : onde.length > 1 ? `${kez(onde)} öne geçtik` : onde[0] ? `${dkE(onde[0].dk)} öne geçtik` : 'öndeydik'; y2 = gec ? `galibiyeti ${dk}${ky} verdik` : `${dk}${ky} yakalandık`; }
      else { y1 = az <= -2 ? `${sy(-az)} farktan döndük` : geri.length > 1 ? `${kez(geri)} geriye düştük` : geri[0] ? `${dkE(geri[0].dk)} geriye düştük` : 'geriden başladık'; y2 = gec ? getir(EST, b) : `${dk}${ky} eşitledik`; }
      if (eksOnce && basta(b.biz ? geri[0] : onde[0])) on_ = eks; else if (eksOnce) { ek = `${eks}, ${y2}`; y2 = ''; } else if (eks) ek = `${eks}, beraberliği koruduk`; }
    if (!eks && faz) ek = b && b.biz && R.z <= b.z ? `${faz}, golü ondan sonra bulduk` : `${faz} ama bunu kullanamadık`;
  } else {
    const iki = G.filter(g => g.e === -1 && g.f === -2).pop(), dip = az <= -3 ? G.find(g => g.f === az) : null, fk = dip || (f < -1 ? iki : null);
    if (!b) { y1 = f > f0 && f === -1 ? 'farkı bire indirdik ama yetmedi' : f0 === -1 && !G.length ? 'eşitlik golünü bulamadık' : 'farkı kapatamadık'; if (eks) { ek = `${eks}, ${y1}`; y1 = ''; } }
    else {
      let yalin = false;
      if (alt) { y1 = cok > 0 ? 'öne geçtik ama tutamadık' : ''; y2 = `altın golü ${dk}${ky0} yedik`; }
      else if (cok > 0) { y1 = cok > 1 ? `${sy(cok)} farkla öndeydik` : onde.length > 1 ? `${kez(onde)} öne geçtik` : onde[0] ? `${dkE(onde[0].dk)} öne geçtik` : 'öndeydik'; y2 = gec ? `maçı ${dk}${ky} verdik` : `${dk}${ky} geriye düştük`; if (dip) ek = farkli(dip); }
      else if (esit.length) { y1 = esit.length > 1 ? `${kez(esit)} eşitledik` : `${dkE(esit[0].dk)} eşitledik`; y2 = gec ? `maçı ${dk}${ky} verdik` : `${dk}${ky} yine geriye düştük`; if (dip) ek = farkli(dip); }
      else if (gec) y2 = `beraberlik giderken golü ${dk}${ky0} yedik`;
      else { yalin = true; y1 = `${dk}${ky} geriye düştük`; y2 = fk ? farkli(fk) : 'bir daha yakalayamadık'; }
      if (eks) {
        if (yalin) { if (eksOnce) on_ = eks; else ek = fk ? `${eks}, geri dönemedik` : eks; }
        else if (eksOnce && y1 && basta(cok > 0 ? onde[0] : esit[0])) on_ = eks; else if (eksOnce) { ek = `${eks}, ${gec && !y1 ? `golü ${dk}${ky0} yedik` : y2}`; y2 = ''; } else ek = `${eks}, geri dönemedik`; } }
    if (!eks && faz) ek = `${faz} ama bunu kullanamadık`;
  }
  if (ikiEks) ek = ikiEks; const y = [y1, bir && ek && !ikiEks ? '' : y2].filter(Boolean).join(', '); S = [on_, y, ek].filter(Boolean);
  /* İki maçlı turda ve penaltılarda asıl sonuç skor değildir */
  if (mac.ilkMac && mac.bitti && !mac.penalti) { const g = mac.kazanan === t, n = -(f + mac.ilkMac[t] - mac.ilkMac[1 - t]), son = S[S.length - 1]; if (f > 0 && !g) S = ['kazandık ama tur için yetmedi', n > 0 ? `toplamda ${sy(n)} gol eksik kaldık` : 'deplasman golüyle elendik']; else if (f < 0 && g) S = ['kaybettik ama turu geçtik', son]; else if (!f) S = [g ? 'beraberlik tura yetti' : 'beraberlik tura yetmedi', son]; if (eks && !S.some(x => x && x.includes(eks))) S.splice(1, 0, eks); }
  if (mac.penalti) { const g = mac.penalti.g; S = [...ikiEks ? S : [on_ ? `${on_}, ${f < 0 && /geriye düştük/.test(y1) ? y1 : y2}` : eks ? S[S.length - 1] : S[0]], `penaltılarda ${g[t]}-${g[1 - t]} ${mac.kazanan === t ? 'kazandık' : 'kaybettik'}`]; }
  if (S.length < 2) { const P = ((mac.gz || {}).p || []).find(p => p[1] === t ? f <= 0 : f >= 0), o = mac.olay.find(o => o.tur === 'sakat' && o.t === t && dkZ(o.dk) <= 75 && T.L.filter(p => p.dk > 0 && p.ov > o.o.ov).length < 3), kl = mac.kaleci(T);
    if (P) S.push(P[1] === t ? `${dkE(P[0])} ${T.L[P[2]].kisa} penaltı kaçırdı` : P[3] === 'kurtaris' && kl ? `${dkE(P[0])} ${kl.kisa} penaltı kurtardı` : `rakip ${dkE(P[0])} penaltı kaçırdı`); else if (o) S.push(sakatC(mac, o)); }
  return S.filter(Boolean).map(s => buy(s) + '.');
}
/* Fırsatların dengesi tek cümle, maçın sonucuyla birlikte okunur */
function firsat(mac, t = 0) {
  const { a, b, k, ters, zor } = denge(mac, t), f = mac.tk[t].gol - mac.tk[1 - t].gol, K = mac.kaleci(mac.tk[t]), sb = seyir(mac, t).b, elen = f > 0 && mac.ilkMac && mac.bitti && mac.kazanan !== t, bit = f < 0 || !elen && !(sb && sb.biz) && !(mac.penalti && mac.kazanan === t) ? ', bitiremedik' : '';
  if (!a.s && !b.s) return 'İki takım da şut çekemedi.'; if (!a.s) return b.s > 1 ? `Hiç şut çekemedik, onlar ${sy(b.s)} kez denedi.` : 'Hiç şut çekemedik.'; if (!b.s) return 'Rakibe hiç şut attırmadık.';
  if (ters) return ters > 0 ? 'Daha çok şut çektik ama iyi yerlerden vuran onlardı.' : 'Rakip daha çok şut çekti ama iyi yerlerden vuran bizdik.'; if (zor) return zor > 0 ? 'Daha çok şut çektik ama çoğu iyi yerden değildi.' : 'Rakip daha çok şut çekti ama çoğu iyi yerden değildi.';
  if (k > 0) return f > 0 && !elen ? k > 1 ? 'Fırsatların çoğu da bizdeydi.' : 'Daha iyi fırsatları da biz bulduk.' : `${k > 1 ? 'Fırsatların çoğu bizdeydi' : 'Daha iyi fırsatları biz bulduk'}${bit}.`;
  if (k < 0) return (k < -1 ? 'Fırsatların çoğu rakipteydi' : 'Daha iyi fırsatları rakip buldu') + (f >= 0 && K && K.not >= 7.5 ? `, ${K.kisa} bizi ayakta tuttu.` : f > 0 ? ', her maç böyle bitmez.' : '.');
  return f > 0 ? 'Fırsatlar dengeliydi, bitiren biz olduk.' : f < 0 ? 'Fırsatlar dengeliydi, bitiren onlar oldu.' : 'Fırsatlar dengeliydi.';
}
/* Bir an ile sonrası arasında atılan goller, sırasıyla ve cümleyle. an: başlangıçtaki dakika, ol: o andaki olay sayısı */
const araGol = (mac, B, E) => B.ol == null ? [] : mac.olay.slice(B.ol, E.ol).filter(o => o.tur === 'gol');
const golC = (o, dk) => `${dkZ(o.dk) - dkZ(dk) <= 3 && dkZ(o.dk) >= dkZ(dk) - .5 ? 'Hemen ardından' : dkE(o.dk)} ${o.t ? o.kendi ? 'kendi kalemize attık' : `${kay(o, 0).trim()} gol yedik`.trim() : o.kendi ? 'rakip kendi kalesine attı' : `${o.o.kisa} golü attı`}.`;
/* Takımlar yan yana sayılırken sıra değil sahibi yazılır: tabeladaki sıra ev sahibine göredir, yardımcı bizim ağzımızdan konuşur */
const bzR = (a, r) => `bizde ${a}, rakipte ${r}`;
/* Hamlenin adı ve başlangıcı: "3'te hücuma geçtin" */
const hamle = (mac, d) => { const q = d.L.find(q => q[0] !== 'oyn') || d.L[0], K = i => mac.tk[i].L[q[2]].kisa; return `${d.da || dkE(d.dk)} ${q[0] === 'oyn' ? `oyuna ${K(0)} girdi` : q[0] === 'diz' ? `dizilişi ${q[2]} yaptın` : q[0] === 'mark' && q[2] >= 0 ? `${M.ek(K(1), 'i')} yakın markaja aldın` : kucuk(q[1])}`; };
/* Yorgun biten takıma söylenecek şey: kalan hakka, değişikliklerin dakikasına ve koşu isteyen ayara bakar */
const yorgunO = (mac, T, pres, anl) => { const hak = mac.hak - T.deg, S = mac.sahadakiler(T).filter(q => q[1] > 0).map(q => q[0]).sort((p, q) => p.kond - q.kond), o = S[0], yeni = o && o.dk < 60 && S.some(p => p.dk >= 60) /* sonradan giren yeniden çıkarılsın denmez */, ilk = mac.olay.find(q => q.tur === 'degisiklik' && mac.tk[q.t] === T);
  if (hak > 0 && o && !yeni && T.L.some(y => !y.sahada && !y.cikti && !y.sakat && !y.kirmizi && y.mv[0] !== 'KL')) return `${buy(sy(hak))} değişiklik hakkımız kaldı. En yorgun oyuncumuz ${o.kisa} idi, yerine taze biri girebilirdi.`;
  return ilk && dkZ(ilk.dk) >= 70 ? `İlk değişikliği ${dkE(ilk.dk)} yaptık, yorulanları daha erken çıkarabilirdik.` : pres > 0 ? 'Bu tempoyu bütün maç sürdürmek zor, presi biraz düşürelim.' : anl > 0 ? 'Bu tempoyu bütün maç sürdürmek zor, hücuma biraz daha geç çıkalım.' : 'Bir dahaki sefere sahaya daha dinç oyuncular sürelim.'; };
/* Maç sonu ekranındaki tek satır: işe yarayan hamle. Önce oyuna girip gol atan ya da attıran, yoksa kendi yolundan gol getiren (pay) ve o sırada daha çok yemediğimiz ayar. Yoksa boş döner; yardımcının son bölümde yaptığı değişiklik (son: ilk olayın sırası) menajere yazılmaz */
function enHamle(mac, son = 1e9) {
  const g = mac.olay.slice(0, son).filter(q => q.tur === 'degisiklik' && q.t === 0 && q.o && q.o.gol + q.o.asist > 0).sort((p, q) => q.o.gol * 3 + q.o.asist * 2 - p.o.gol * 3 - p.o.asist * 2)[0];
  if (g) return { b: `${dkE(g.dk)} ${g.o.kisa} girdi`, s: g.o.gol > 1 ? `${buy(sy(g.o.gol))} gol attı.` : g.o.gol ? g.o.asist ? 'Bir gol attı, bir gol attırdı.' : 'Bir gol attı.' : g.o.asist > 1 ? `${buy(sy(g.o.asist))} gol attırdı.` : 'Bir gol attırdı.' };
  /* Ayar ancak kanıtıyla övülür: eski düzene dönüş değilse, şut dengesi önceki dönemden iyiyse, kendi ölçüsü ters gitmediyse ve araya kırmızı kart girmediyse. Biri eksikse satır hiç yazılmaz */
  const nd = neden(mac), kanit = x => { const { a, v, q, A, B, E } = x.hm; if (nd && nd.s === x.s && !nd.iyi /* aynı kutudaki "neden" cümlesi bu hamleyi övmüyorsa burada da övülmez */ || !A || a === 'mark' || a === 'sert' || donus(a, v) || sutF(A, B, E) <= 0 || x.L.some(q => olcu(q, A, B, E) < 0) || mac.olay.slice(A.ol ?? B.ol, E.ol).some(o => o.tur === 'kirmizi')) return null; const o = olcu(q, A, B, E), f = (X, Y, k) => (Y[k].sut || 0) - (X[k].sut || 0), y = f(B, E, 'a'), r = f(B, E, 'r'); return o > 0 ? x.m.find(m => /isabetli pas/i.test(m)) : y > r ? `${Math.max(1, Math.round((E.sn - B.sn) / 60))} dakikada şutlar ${bzR(y, r)}.` : null; };
  const x = etki(mac).filter(x => x.hm && kanit(x)).map(x => { const { a, v, B, E } = x.hm, L = araGol(mac, B, E), G = L.filter(o => !o.t), p = G.filter(o => pay(o, a, v)).length; return { x, p, g: G.length, n: p - (L.length - G.length) }; }).filter(q => q.p && q.n > 0).sort((p, q) => q.n - p.n)[0];
  return x ? { b: `${x.x.da || dkE(x.x.dk)}: ${x.x.hm.ad}`, s: `${kanit(x.x)} ${x.p === x.g ? x.x.m.find(m => m.startsWith('O dönemde')) : `O dönemde ${sy(x.g)} gol attık, ${sy(x.p)} tanesi ${PAYC(x.x.hm.a, x.x.hm.v)} geldi.`}` } : null;
}
/* Kazanılmayan maçın sonunda menajerin hamleleri: ne yaptı ve o bölümde ne oldu, yalnızca sayı. Neden sonuç kurmaz, övmez, yermez. Önce markaj (maçtan önce verilen de sayılır), sonra taktik, sonra oyuna girenler; en çok üç cümle, maçtaki sırasıyla.
   Yalnızca birinci takımda (t 0) kayıt tutulur, ötekinde boş döner. Sonuca gidilince yardımcının yaptıkları (mac.atO sonrası) ve beş dakikadan kısa süren hamle yazılmaz */
function hamleler(mac, t = 0) {
  if (t) return []; const T = mac.tk[0], R = mac.tk[1], simdi = anlik(mac), son = mac.atO ?? 1e9, bas = mac.durum ? mac.durum.dk * 60 : 0, D_ = gecDeg(mac).filter(d => d.s.ol == null || d.s.ol <= son), S = [], sut = n => n ? `${sy(n)} şut çekti` : 'hiç şut çekmedi', gol = n => n ? `${sy(n)} gol attı` : 'gol atmadı';
  const mark = (i, b, e, ne) => { const o = R.L[i], cik = mac.olay.find(q => q.tur === 'degisiklik' && q.t === 1 && q.cikan && q.cikan.i === i), z = Math.min(e, cik ? dkZ(cik.dk) * 60 : 1e9); if (!o || z - b < 300) return; const tam = b <= bas && e >= mac.sn, g = mac.olay.filter(q => q.tur === 'gol' && q.t === 1 && !q.kendi && q.o.i === i && (tam || dkZ(q.dk) * 60 > b && dkZ(q.dk) * 60 <= e + 59)), v = mac.gz ? mac.gz.v.filter(q => q[1] === 1 && q[2] === i && q[0] >= b && q[0] <= e).length : tam ? (o.su || 0) + g.filter(q => q.pen).length : -1;
    if (v < 0) return; const n = Math.max(v, g.length); S.push([0, b, `${ne(M.ek(o.kisa, 'i'))}, ${sut(n)}${n ? ', ' + gol(g.length) : ''}.`]); };
  const bit = (n, a) => (D_.slice(n + 1).find(x => x.L.some(q => q[0] === a)) || { s: simdi }).s, m0 = (((mac.tkD || [])[0] || {}).t || [])[TKA.indexOf('mark')];
  if (m0 >= 0 && !mac.durum) mark(m0, bas, bit(-1, 'mark').sn, k => `${k} yakın tuttun`); else if (!mac.tkD && !mac.durum && T.mark >= 0) mark(T.mark, bas, mac.sn, k => `${k} yakın tuttun`);
  D_.forEach((d, n) => { const bs = d.da || dkE(d.dk); for (const q of d.L) if (q[0] === 'mark' && q[2] >= 0) mark(q[2], d.s.sn, bit(n, 'mark').sn, k => `${bs} ${k} yakın markaja aldın`);
    const q = d.L.find(q => q[0] !== 'oyn' && q[0] !== 'mark'); if (!q) return; const E = bit(n, q[0]), f = (k, x) => E[k][x] - (d.s[k][x] || 0), ga = f('a', 'gol'), gr = f('r', 'gol'); if (E.sn - d.s.sn < 300) return;
    S.push([1, d.s.sn, `${bs} ${q[0] === 'diz' ? `dizilişi ${q[2]} yaptın` : kucuk(q[1])}, o bölümde şutlar ${bzR(f('a', 'sut'), f('r', 'sut'))}${ga + gr ? `, goller ${bzR(ga, gr)}` : ''}.`]); });
  mac.olay.slice(0, son).filter(q => q.tur === 'degisiklik' && q.t === 0 && q.o && q.o.dk >= 5).sort((p, q) => q.o.gol * 9 + q.o.asist * 6 + q.o.dk / 30 - p.o.gol * 9 - p.o.asist * 6 - p.o.dk / 30).forEach(q => { const o = q.o, v = Math.max(mac.gz ? mac.gz.v.filter(x => !x[1] && x[2] === o.i).length : o.su || 0, o.gol); S.push([2, dkZ(q.dk) * 60, `${dkE(q.dk)} ${o.kisa} girdi, ${o.dk} dakika${v ? `da ${sut(v)}` : ' oynadı'}${o.gol ? ', ' + gol(o.gol) : ''}${o.asist ? `, ${sy(o.asist)} gol attırdı` : ''}.`]); });
  return S.map((x, i) => [...x, i]).sort((p, q) => p[0] - q[0] || p[3] - q[3]).slice(0, 3).sort((p, q) => p[1] - q[1]).map(x => x[2]);
}
/* Kırılma anının sonu: verilen kararın ardından sahada ne oldu, tek cümle. Sonucu belirleyen golden önceki son karar alınır */
/* Son hücum ya da altın gol ekranda oynarken basılan düğmenin sahada karşılığı olmaz: motor o an maçı bitirmiştir. Böyle bir değişiklik anlatılmaz */
const gecDeg = mac => { const L = mac.degL || []; if (!mac.bitti) return L; const g = mac.altin && mac.faz > 2 && !mac.penalti ? mac.olay.filter(o => o.tur === 'gol').pop() : null, i = g && parseInt(g.dk) > 90 ? mac.olay.indexOf(g) : 1e9; return L.filter(d => d.s.sn < mac.sn - 1 && (d.s.ol == null || d.s.ol <= i)); };
/* Üç ve daha farklı yenilginin nedeni, tek cümle: geride açıkken mi yedik, rakip az şutla mı çok gol buldu, yoksa çok mu geldi */
function agir(mac, t = 0) {
  const T = mac.tk[t], R = mac.tk[1 - t]; if (mac.durum || T.gol - R.gol > -3) return ''; const G = seyir(mac, t).G.filter(g => !g.biz), n = t ? 0 : G.filter(g => g.e < 0 && ayarAn(mac, 'anlayis', g.z) > 0).length;
  if (n > 1) return `Geri düştükten sonra hücuma çıktık, ${sy(n)} golü öyle yedik.`;
  return R.gol - R.ist.xg >= 1.5 ? `Rakip ${R.ist.sut} şutta ${R.gol} gol buldu. Bu her maç olmaz.` : `Rakip ${R.ist.sut} kez vurdu, ${R.ist.isabet} şutu kaleyi buldu. Arkada çok yer verdik.`;
}
function karar(mac) {
  const D_ = gecDeg(mac), R = mac.tk[1], { G } = seyir(mac), g = G[G.length - 1], simdi = anlik(mac), i = g ? mac.olay.indexOf(g.o) : -1, d = (g && D_.filter(d => d.s.ol != null && d.s.ol <= i).pop()) || D_[0], q = d && d.L[0], bol = d ? 'o bölümde ' : 'bu bölümde ';
  const dn = denge(mac), a = d ? simdi.a.sut - d.s.a.sut : dn.a.s, r = d ? simdi.r.sut - d.s.r.sut : dn.b.s, L = d ? araGol(mac, d.s, simdi) : G.map(g => g.o), biz = L.filter(o => !o.t), on = L.filter(o => o.t), son = L[L.length - 1], cektik = a ? `${sy(a)} şut çektik` : 'hiç şut çekemedik', cekti = r ? `${sy(r)} şut çekti` : 'hiç şut çekmedi', ne = q => q[0] === 'oyn' ? `oyuna ${mac.tk[0].L[q[2]].kisa} girdi` : q[0] === 'diz' ? `dizilişi ${q[2]} yaptın` : q[0] === 'mark' && q[2] >= 0 ? `${M.ek(R.L[q[2]].kisa, 'i')} yakın markaja aldın` : kucuk(q[1]), P = [d ? `${d.da || dkE(d.dk)} ${ne(q)}` : 'Taktiğe dokunmadın'];
  if (!L.length) { const f = mac.tk[0].gol - R.gol; P.push(f < 0 ? `${bol}${cektik}${a ? ' ama gol gelmedi' : ''}` : r ? `${R.ad} ${bol}${cekti} ama gol bulamadı` : `${R.ad} ${bol}hiç şut çekemedi`); }
  else if (biz.length && on.length) P.push(`${bol}şutlar ${bzR(a, r)}. Goller ${bzR(biz.length, on.length)}`);
  else if (on.length) P.push(`${R.ad} ${bol}${cekti}`, on.length > 1 ? `${sy(on.length)} gol buldu` : `golü ${son.kendi ? 'biz kendi kalemize attık' : (kay(son, 0).trim() || dkE(son.dk)) + ' buldu'}`);
  else if (mac.tk[0].gol < R.gol) P.push(a ? `${bol}${cektik} ama ${sy(biz.length)} gol yetmedi` : `${bol}${cektik}`);
  else P.push(`${bol}${cektik}`, biz.length > 1 ? `${sy(biz.length)} gol bulduk` : son.kendi ? 'golü rakip kendi kalesine attı' : `golü ${son.o.kisa} attı`);
  return P.join(', ') + '.';
}
/* İki maçlı turda n gol daha atarsak kim geçer: 0, 1 ya da -1 (eşit). gerek: turu ya da uzatmayı yakalamak için gereken gol, tek maçta 0 */
const turDur = (mac, t, n = 0) => mac.onde.call({ tk: mac.tk.map((T, i) => ({ gol: T.gol + (i === t ? n : 0) })), ilkMac: mac.ilkMac, dis: mac.dis, evN: mac.evN });
const yetmez = (mac, t) => !t && !!mac.durum && mac.durum.yet === 0;   // kırılma anı: beraberlik bizi eler, kazanmak gerekir
const gerek = (mac, t) => { let n = 0; if (yetmez(mac, t)) return Math.max(0, mac.tk[1].gol - mac.tk[0].gol + 1); if (mac.ilkMac) while (n < 9 && turDur(mac, t, n) === 1 - t) n++; return n; };
/* Yazdığımız hedef ("tur", "uzatma") ve durum: 1 önde, 0 dengede, -1 geride */
const hedef = (mac, t) => yetmez(mac, t) ? 'kazanmak' : turDur(mac, t, gerek(mac, t)) === t ? 'tur' : 'uzatma', yonu = (mac, t) => { if (!mac.ilkMac) return Math.sign(mac.tk[t].gol - mac.tk[1 - t].gol) || (yetmez(mac, 0) ? t ? 1 : -1 : 0); const o = turDur(mac, t); return o < 0 ? 0 : o === t ? 1 : -1; };
/* Rövanşın üstündeki tek satır: başta (bas) ilk maçın skoru, sonra ekrandaki skora (g) göre gereken gol. dk: ekrandaki dakika */
function turNotu(mac, g, dk, bas) {
  const [a, b] = mac.ilkMac, m = { tk: g.map(x => ({ gol: x })), ilkMac: mac.ilkMac, dis: mac.dis, evN: mac.evN, onde: mac.onde }, o = turDur(m, 0), n = gerek(m, 0), ilk = a === b ? `İlk maç ${a}-${b} berabere bitti.` : `İlk maç ${Math.max(a, b)}-${Math.min(a, b)} ${a > b ? 'kazanıldı' : 'kaybedildi'}.`;
  return bas ? ilk : `${o === 0 ? 'Bu skorla tur senin.' : o < 0 ? parseInt(dk) > 90 && !/^90\+/.test(dk) ? 'Bu skorla penaltılara gidilir.' : 'Bu skorla maç uzar.' : hedef(m, 0) === 'tur' ? `Tur için ${sy(n)} gol gerekiyor.` : `Uzatma için ${sy(n)}, tur için ${sy(n + 1)} gol gerekiyor.`}`;
}
/* ---- Yardımcının hafızası ----
   Tutmadığını söylediği ayarı ve sözüyle bırakılan ayarı, skor ve sahadaki oyuncu sayısı aynı kaldıkça yeniden önermez. mac.yrB: { k: skor ve kişi sayısı, L: { ayar: { değer: 'zor' (denendi, tutmadı) ya da 'geri' (öğütle bırakıldı) } } } */
const yrDurum = mac => [...mac.tk.map(t => t.gol), ...kisi(mac)].join(), yrYaz = (mac, a, v, n) => { const k = yrDurum(mac); if (!mac.yrB || mac.yrB.k !== k) mac.yrB = { k, L: {} }; const L = mac.yrB.L[a] ||= {}; if (n) L[v] = n; else delete L[v]; };
/* Öğüdün dokunacağı ayarlar: [ayar, yeni, eski]. Takım olduğu gibi kalır */
const yrDene = (T, yap) => { if (!yap) return []; const e = TKA.map(a => T[a]); yap(); const D = TKA.map((a, i) => T[a] !== e[i] ? [a, T[a], e[i]] : null).filter(Boolean); TKA.forEach((a, i) => { T[a] = e[i]; }); return D; };
/* Öğüt eski sözle çelişiyorsa çeliştiği ayar döner. Son çeyrekte gerideyken hücum her zaman önerilebilir */
const yrTers = (mac, m) => { const B = mac.yrB; if (!m || !m.yap || !B || B.k !== yrDurum(mac)) return null; return yrDene(mac.tk[0], m.yap).map(([a, v]) => [a, v, (B.L[a] || {})[v]]).find(([a, v, n]) => n && !(a === 'anlayis' && v > 0 && mac.sn >= 4500 && yonu(mac, 0) < 0)) || null; };
const yrKabul = (mac, m) => { if (!m || !m.yap) return m; const y = m.yap; return { ...m, yap: () => { const D = yrDene(mac.tk[0], y); y(); D.forEach(([a, v, e]) => { yrYaz(mac, a, v); yrYaz(mac, a, e ?? 0, 'geri'); }); } }; };
/* Sayıların yorumu: tek cümle ve gerekirse tek dokunuşluk değişiklik */
function yorum(mac, t = 0) {
  const m = yorumla(mac, t), z = t ? null : yrTers(mac, m); if (!z) return m;
  return { m: z[2] === 'zor' && z[0] === 'anlayis' && z[1] ? `${z[1] < 0 ? 'Geri çekilmeyi' : 'Öne çıkmayı'} denedik, iyi gelmedi. Böyle kalıp yorulanları değiştirelim.` : 'Eski düzene dönmek için erken. Önce bunun karşılığını görelim.' };
}
function yorumla(mac, t = 0) {
  const T = mac.tk[t], R = mac.tk[1 - t], c = T.tac, YN = [[-1, 'Sol taraf'], [2, 'Göbek'], [1, 'Sağ taraf']], or = c.h.map((h, i) => [h, c.s[i], i]), iy = or.filter(q => q[0] >= 4 && q[1] >= 2).sort((p, q) => q[1] / q[0] - p[1] / p[0])[0], { a, b, k: dn } = denge(mac, t), nK = kisi(mac), bz = nK[t], on = nK[1 - t], sf_ = T.gol - R.gol, dr = yonu(mac, t), gn = gerek(mac, t), kl = (mac.faz > 2 ? 120 : 90) - mac.sn / 60, lazim = gn ? `${hedef(mac, t)} için ${sy(gn)} gol lazım` : '', huc = T.anlayis < 1 ? { ad: 'Hücuma çık', yap: () => { T.anlayis = 1; } } : {};
  /* Eksik oynamak bütün sayıların önündedir */
  if (bz < on) { const n = buy(sy(bz)); return dr > 0 ? { m: `${n} ${sf_ > 0 ? 'kişiyle öndeyiz' : 'kişiyiz ama tur bizde'}. ${T.anlayis > -1 ? 'Araları kapatıp skoru koruyalım.' : 'Topu kazanınca acele etmeyelim.'}`, ...(T.anlayis > -1 ? { ad: 'Biraz kapan', yap: () => { T.anlayis--; } } : {}) } : dr ? mac.sn / 60 >= 70 ? { m: `${n} kişiyiz ve ${lazim || 'gerideyiz'}. Bu dakikadan sonra risk almaktan başka yol yok.`, ...huc } : { m: `${n} kişiyiz ve ${lazim || 'gerideyiz'}. Şimdi açılırsak fark büyür, son bölümü bekleyelim.` } : { m: `${n} kişiyiz ama skor dengede. Önce arkayı sağlam tutalım.`, ...(T.anlayis > -1 ? { ad: 'Biraz kapan', yap: () => { T.anlayis--; } } : {}) }; }
  if (on < bz) return { m: dr > 0 ? `Rakip ${sy(on)} kişi ve ${sf_ > 0 ? 'öndeyiz' : 'tur bizde'}. Topu dolaştırıp onları koşturalım.` : `Rakip ${sy(on)} kişi. ${gn ? buy(lazim) + ', ' : ''}${gn ? 'k' : 'K'}alabalık gidersek boş adam buluruz.`, ...(dr <= 0 ? huc : {}) };
  if (gn) return { m: `${sf_ > 0 ? `${T.gol}-${R.gol} öndeyiz ama ${lazim}` : buy(lazim)}. ${kl > 25 ? 'Süre var, sabırlı gidelim.' : 'Risk almadan bu maç dönmez.'}`, ...huc }; if (mac.ilkMac && sf_ < 0) return { m: `${R.gol}-${T.gol} gerideyiz ama ${dr ? 'tur hâlâ bizde. Telaşa gerek yok.' : 'turda eşitiz. Bir gol her şeyi değiştirir.'}` };
  if (T.terc === 1 && c.o[0] >= 6 && c.o[1] / c.o[0] < .25) return { m: `${c.o[0]} kanat ortasının ${c.o[1] ? `yalnızca ${c.o[1]} tanesi` : 'hiçbiri'} yerini ${c.o[1] ? 'buldu' : 'bulmadı'}. Yerden oynamak daha iyi olur.`, ad: 'Yerden oyna', sb: 1, yap: () => { T.terc = 0; } };
  if (T.terc === 2 && c.a[0] >= 6 && c.a[1] / c.a[0] < .3) return { m: `${c.a[0]} ara pasının ${c.a[1]} tanesi tuttu. Savunmaları hazırlıklı, sabırlı oynayalım.`, ad: 'Karışık oyna', sb: 1, yap: () => { T.terc = 0; } };
  if (T.yon && iy) { const k = { '-1': 0, 2: 1, 1: 2 }[T.yon], s = c.s[k] / Math.max(1, c.h[k]); if (iy[2] !== k && iy[1] / iy[0] > s + .2) return { m: `${YN[iy[2]][1]} daha verimli: ${iy[0]} atakta ${iy[1]} şut. Oraya dönelim.`, ad: 'Oraya yüklen', sb: 1, yap: () => { T.yon = YN[iy[2]][0]; } }; if (c.h[k] >= 5 && s >= .4 && sf_ >= 0 && T.ist.xg / (T.ist.sut || 1) >= .08) return { m: `${YN[k][1]} işliyor: ${c.h[k]} atakta ${c.s[k]} şut. Böyle devam.` }; }
  if (!T.yon && iy && iy[1] / iy[0] >= .5 && iy[1] >= 3) return { m: `${YN[iy[2]][1]} çok verimli: ${iy[0]} atakta ${iy[1]} şut. Oraya yüklenebiliriz.`, ad: 'Oraya yüklen', sb: 1, yap: () => { T.yon = YN[iy[2]][0]; } };
  /* Bizden çok güçlü rakibe karşı uzun top bilerek seçilmiştir, kısa pas önerilmez */
  const uzB = T.pas === 2 && R.guc - T.guc >= 5; if (T.pas && !uzB && T.ist.sut >= 7 && T.ist.xg / T.ist.sut < .06) return { m: T.pas === 2 && T.yrU ? 'Uzun top önermiştim ama savunmalarını aşamıyoruz. Kısa pasa dönelim.' : `${T.ist.sut} şut çektik, çoğu zor yerden. Kısa pasla kaleye yaklaşırsak daha iyi vururuz.`, ad: 'Kısa pasla oyna', sb: 1, yap: () => { T.pas = 0; } };
  if (R.yor > 22 && R.yor - T.yor > 4 && T.pres < 2) return { m: 'Rakip bizden daha yorgun. Presi artırırsak hata yaparlar.', ad: 'Presi artır', sb: 1, yap: () => { T.pres = 2; } };
  const rs = R.tac.h.map((h, i) => [h, i]).sort((p, q) => q[0] - p[0])[0]; if (rs[0] >= 6 && rs[0] >= .55 * R.tac.h.reduce((p, q) => p + q, 0)) return { m: `Rakip en çok ${['solundan', 'göbekten', 'sağından'][rs[1]]} geliyor: ${rs[0]} atak.` };
  if (sf_ <= -2) return { m: `${R.gol}-${T.gol} gerideyiz${dn > 0 && a.s >= b.s ? ', oyun bizde ama bu yetmiyor' : ''}. Risk almadan bu maç dönmez.`, ...(T.anlayis < 1 ? { ad: 'Hücuma çık', yap: () => { T.anlayis = 1; } } : {}) }; if (sf_ >= 2) return { m: dn < 0 ? `${T.gol}-${R.gol} öndeyiz ama iyi fırsatları rakip buluyor. Rehavete kapılmayalım.` : `${T.gol}-${R.gol} öndeyiz, maç bizim elimizde. Topu dolaştırıp yorulmayalım.` };
  if (a.s + b.s < 3) return sf_ < 0 && kl < 30 ? { m: 'Gerideyiz ve az süre kaldı. Risk almadan bu maç dönmez.', ...huc } : { m: sf_ > 0 ? kl < 30 ? 'Öndeyiz. Topu tutup acele etmeyelim.' : 'Öndeyiz ama maç daha açılmadı.' : sf_ < 0 ? 'Gerideyiz ama maç daha açılmadı, aceleye gerek yok.' : T.gol + R.gol ? 'Skor eşit. Tek bir an yeter.' : T.ist.sut + R.ist.sut ? kl < 30 ? 'Az pozisyon var. Tek bir an yeter.' : 'Az pozisyon var, maç daha açılmadı.' : [...c.h, ...R.tac.h].reduce((p, q) => p + q, 0) < 4 ? 'Skor eşit. Önce rakibin nasıl geldiğine bakalım.' : kl < 30 ? 'İki takım da pozisyon bulamıyor. Tek bir an yeter.' : 'İki takım da pozisyon bulamıyor, maç daha açılmadı.' };
  if (dn > 0) return { m: a.s < b.s ? sf_ > 0 ? 'Öndeyiz, iyi fırsatları da biz buluyoruz. Böyle devam.' : 'İyi fırsatları biz buluyoruz, sabırlı olursak gol gelir.' : sf_ > 0 ? 'Öndeyiz ve oyun bizde. Böyle devam.' : 'Oyun bizde, sabırlı olursak gol gelir.' };
  if (dn < 0) { const bas = b.s > a.s ? `Rakip daha çok şut çekiyor: ${bzR(a.s, b.s)}.` : 'İyi fırsatları rakip buluyor.'; if (sf_ < 0) return { m: `${bas} Gerideyken kapanamayız, topu daha çok ayağımızda tutalım.`, ...(T.pas && !uzB ? { ad: 'Kısa pasla oyna', yap: () => { T.pas = 0; } } : {}) }; return { m: `${bas} ${T.anlayis > -1 ? 'Biraz daha kapanalım.' : 'Zaten geride bekliyoruz, topu kazanınca acele etmeyelim.'}`, ...(T.anlayis > -1 ? { ad: 'Biraz kapan', yap: () => { T.anlayis--; } } : {}) }; }
  /* Denk maçta söylenecek şey: bizim en verimli yerimiz, o yoksa rakibin en çok geldiği yer */
  const basaBas = () => { if (iy && iy[1] / iy[0] >= .25) { const k = YN[iy[2]]; return { m: `Oyun başa baş. En verimli yerimiz ${['sol taraf', 'göbek', 'sağ taraf'][iy[2]]}: ${iy[0]} atakta ${iy[1]} şut.`, ...(T.yon === k[0] ? {} : { ad: 'Oraya yüklen', yap: () => { T.yon = k[0]; } }) }; } return rs[0] >= 4 ? { m: `Oyun başa baş. Rakip en çok ${['solundan', 'göbekten', 'sağından'][rs[1]]} geliyor: ${rs[0]} atak.` } : { m: 'Oyun başa baş, iki takım da açık vermiyor.' }; };
  if (!sf_) return basaBas(); return sf_ < 0 && kl < 30 ? { m: 'Bir gol gerideyiz ama oyunda kopukluk yok. Son bölümde üzerlerine gidelim.', ...huc } : { m: sf_ < 0 ? 'Bir gol gerideyiz ama oyunda kopukluk yok, eşitlik gelebilir.' : 'Bir gol öndeyiz, rakip hâlâ maçın içinde.' };
}
/* Maç içindeki değişiklikler ve karşılığı. Her değişiklikte sayıların o anki hali saklanır; öncesi ve sonrası bunların farkıdır.
   mac.tkS: son bilinen taktik ve sayılar. mac.degL: [{ dk, da: oyun dururken yapıldıysa ne zaman, L: [[anahtar, cümle, yeni, eski]], s: değişiklik anı, o: önceki değişiklik anı }]
   mac.tkD: taktiğin sürdüğü dönemler [{ ...sayılar, b: başladığı dakika }], ilki maçın başı. mac.degO: bakılmış olay sayısı */
const TKA = ['anlayis', 'pas', 'pres', 'yon', 'terc', 'diz', 'sert', 'mark'];
const kisi = mac => mac.tk.map(t => mac.sahadakiler(t).length), dkS = mac => { const d = [0, 45, 90, 105, 120][mac.faz]; const g = mac.bitti && mac.altin && mac.faz > 2 && !mac.penalti && mac.olay.filter(o => o.tur === 'gol').pop(); return g && parseInt(g.dk) > 90 ? Math.min(d, parseInt(g.dk)) : d; }, dkN = mac => Math.min(Math.floor(mac.sn / 60) + 1, dkS(mac));
const anlik = mac => { const [T, R] = mac.tk, i = t => ({ sut: t.ist.sut, pas: t.ist.pas, ok: t.ist.pasOk, xg: t.ist.xg, gol: t.gol }); const kd = t => { const L = mac.sahadakiler(t); return L.reduce((s, q) => s + q[0].kond, 0) / (L.length || 1); }; return { ol: mac.olay.length, n: kisi(mac), ra: R.anlayis, rh: R.tac.h.slice(), k: [kd(T), kd(R)], sn: mac.sn, t: TKA.map(a => T[a] || 0), a: i(T), r: i(R), h: T.tac.h.slice(), s: T.tac.s.slice(), o: T.tac.o.slice(), p: T.tac.a.slice() }; };
const TKC = { anlayis: v => v > 0 ? 'Hücuma geçtin' : v < 0 ? 'Geri çekildin' : 'Dengeli oyuna döndün', pas: v => ['Kısa pasa geçtin', 'Karışık paslara döndün', 'Uzun topa geçtin'][v], pres: v => ['Presi bıraktın', 'Presi orta sahada kurdun', 'Önde basmaya başladın'][v], yon: v => ({ '-1': 'Soldan yüklendin', 1: 'Sağdan yüklendin', 2: 'Göbekten yüklendin' })[v] || 'Her yandan gelmeye döndün', terc: v => ['Karışık hücuma döndün', 'Kanat ortalarına ağırlık verdin', 'Ara paslarına ağırlık verdin'][v],
  diz: v => `${v} dizilişine geçtin`, sert: v => ['Temiz oynamaya geçtin', 'Müdahalede normale döndün', 'Sert oynamaya geçtin'][v], mark: (v, mac) => v >= 0 ? `${mac.tk[1].L[v].kisa} yakın markaja alındı` : 'Yakın markajı bıraktın' };
const DURDU = { '2-2700': 'Devre arasında', '3-5400': 'Uzatmadan önce', '4-6300': 'Uzatmanın arasında' };
/* Yeni ya da değişen kayıt varsa true döner. ek: menajerin bastığı anda ekranda yazan dakika. Motor ekrandan bir hücum ileridedir, yazıya onunki geçmez */
function degisim(mac, ek) {
  const y = anlik(mac), e = mac.tkS || y, D_ = mac.degL ||= [], O = mac.olay.slice(mac.degO ?? mac.olay.length).filter(o => o.tur === 'degisiklik' && o.t === 0 && dkZ(o.dk) >= dkZ(mac.dakikaYazi()) - 1), DN = mac.tkD ||= [{ ...e, b: 1 }];
  /* Eski kayıtta olmayan ayar ve oyundan çıktığı için düşen markaj değişiklik sayılmaz */
  let L = TKA.map((a, i) => e.t[i] === undefined || y.t[i] === e.t[i] || a === 'mark' && y.t[i] < 0 && (mac.tk[1].L[e.t[i]] || {}).cikti ? null : [a, TKC[a](y.t[i], mac), y.t[i], e.t[i]]).filter(Boolean); mac.degO = mac.olay.length; mac.tkS = y;
  const oy = O.map(o => ['oyn', o.cikan ? `${o.cikan.kisa} yerine ${o.o.kisa} girdi` : `${o.o.kisa} girdi`, o.o.i]), son = D_[D_.length - 1], dn = DN[DN.length - 1];
  if (y.sn - (mac.durum ? mac.durum.dk * 60 : 0) < 60) { DN[0] = { ...y, b: DN[0].b }; if (!mac.durum) L = []; }   // ilk düdükten önceki taktik seçimi değişiklik sayılmaz. Kırılma anında takım başkasından devralınır, ilk karar da değişikliktir
  else if (L.length) { if (DN.length > 1 && dn.fz === mac.faz && y.sn - dn.sn < 240) dn.t = y.t; else DN.push({ ...y, b: ek ? Math.min(dkN(mac), parseInt(ek)) : dkN(mac), fz: mac.faz }); }
  if (!L.length && !oy.length) return false;
  if (son && son.fz === mac.faz && y.sn - son.s.sn < 240) {   // art arda yapılan değişiklikler tek hamledir, eski haline dönen ayar silinir
    son.L = [...son.L.filter(q => q[0] === 'oyn' || !L.some(z => z[0] === q[0])), ...L.map(z => { const q = son.L.find(p => p[0] === z[0]); return q ? [z[0], z[1], z[2], q[3]] : z; }), ...oy].filter(q => q[0] === 'oyn' || q[3] === undefined || q[2] !== q[3]); if (!son.L.length) D_.pop(); return true; }
  D_.push({ dk: ek || mac.dakikaYazi(), da: DURDU[mac.faz + '-' + y.sn] || '', fz: mac.faz, L: [...L, ...oy], s: y, o: son ? son.s : null }); return true;
}
/* Taktiğin sürdüğü dönemler, her biri kendi sayılarıyla: { b, s: ilk ve son dakika, dk: süre, t: taktik, a, r: iki takımın şutu ve golü }. Aynı oyun ya da beş dakikadan kısa süren dönem yanındakine katılır */
function donemler(mac) {
  const simdi = anlik(mac), D_ = (mac.tkD || []).length ? mac.tkD : [{ t: simdi.t, b: 1, a: {}, r: {} }], R = [], AY = ['anlayis', 'pas', 'pres', 'yon', 'terc', 'diz'], kat = (x, y) => { for (const k of ['a', 'r']) for (const q of ['sut', 'gol']) x[k][q] += y[k][q]; };
  D_.forEach((d, i) => { const E = D_[i + 1] || simdi, s = D_[i + 1] ? D_[i + 1].b - 1 : dkS(mac), f = k => ({ sut: E[k].sut - (d[k].sut || 0), gol: E[k].gol - (d[k].gol || 0) }), z = { b: d.b, s, dk: s - d.b + 1, t: Object.fromEntries(TKA.map((a, n) => [a, d.t[n]])), a: f('a'), r: f('r') }, o = R[R.length - 1];
    if (o && (z.dk < 5 || AY.every(a => o.t[a] === z.t[a]))) { kat(o, z); o.s = z.s; o.dk = o.s - o.b + 1; } else if (o && o.dk < 5) { kat(z, o); z.b = o.b; z.dk = z.s - z.b + 1; R[R.length - 1] = z; } else R.push(z); });
  return R;
}
/* Bütün değişiklikler. Her ayar yürürlükte kaldığı süreyle, ondan önceki hâline göre değerlendirilir; araya giren başka bir değişiklik bu süreyi kesmez. Giren oyuncu süresi ve notuyla yazılır */
function etki(mac) {
  const D_ = gecDeg(mac), simdi = anlik(mac), bos = (mac.tkD || [])[0] || { sn: (mac.durum ? mac.durum.dk : 0) * 60, a: {}, r: {}, h: [0, 0, 0], s: [0, 0, 0], o: [0, 0], p: [0, 0] }, f = (x, y, k, q) => (y[k][q] || 0) - (x[k][q] || 0), yz = v => '%' + Math.round(v * 100), n1 = v => v.toFixed(1).replace('.', ','), ayni = a => x => x.L.some(q => q[0] === a);
  return D_.map((d, n) => { const S = [], tk = d.L.filter(q => q[0] !== 'oyn'), C = { dk: d.dk, da: d.da || '', ad: d.L.map(q => q[1]), m: S, s: d.s, L: d.L }; let sut = false, ilk = null, kisa = 0;
    for (const q of d.L) if (q[0] === 'oyn') { const o = mac.tk[0].L[q[2]]; if (o && o.dk >= 5) S.push(`${o.kisa}: ${o.dk} dakika, not ${n1(o.not)}.`); }
    for (const [a, , v] of tk.slice(0, D_.length > 3 ? 1 : 2)) {
      const once = D_.slice(0, n).reverse().find(ayni(a)), sonra = D_.slice(n + 1).find(ayni(a)), A = once ? once.s : bos, B = d.s, E = sonra ? sonra.s : simdi, d1 = (B.sn - A.sn) / 60, d2 = (E.sn - B.sn) / 60, on = d1 >= 10; if (d2 < 15) { kisa ||= [sonra || mac.bitti ? 1 : 2, B, D_[n + 1] ? D_[n + 1].s : E]; continue; } if (!ilk) { ilk = [B, E, A]; const q = d.L.find(q => q[0] === a); C.hm = { a, v, ad: q[1], q, A: on ? A : null, B, E }; }
      const isb = k => [f(A, B, k, 'ok') / (f(A, B, k, 'pas') || 1), f(B, E, k, 'ok') / (f(B, E, k, 'pas') || 1)], sut_ = k => [f(A, B, k, 'sut'), f(B, E, k, 'sut')], dk_ = v => Math.max(1, Math.round(v));
      const ol = on ? olcu(d.L.find(q => q[0] === a), A, B, E) : 0, ters = !ol || ol * sutF(A, B, E) < 0;   // şutlarla çelişen pas sayısı kanıt diye yazılmaz
      if (a === 'pas' && !ters) { const [x, y] = isb('a'); S.push(on ? `İsabetli pasımız ${yz(x)} idi, ${yz(y)} oldu.` : `İsabetli pasımız ${yz(y)}.`); }
      else if (a === 'pres' && !ters) { const [x, y] = isb('r'); S.push(on ? `Rakibin isabetli pası ${yz(x)} idi, ${yz(y)} oldu.` : `Rakibin isabetli pası ${yz(y)}.`); }
      else if (a === 'yon' && v) { const i = { '-1': 0, 2: 1, 1: 2 }[v], pay = (X, Y) => (Y.h[i] - X.h[i]) / (Y.h.reduce((t, z) => t + z, 0) - X.h.reduce((t, z) => t + z, 0) || 1), s = E.s[i] - B.s[i]; S.push(`Ataklarımızın ${yz(pay(B, E))} kadarı oradan geldi${on ? `, önce ${yz(pay(A, B))} idi` : ''}.`, s ? `${s} şut çıktı.` : 'Şut çıkmadı.'); }
      else if (a === 'terc' && v) { const k = v === 1 ? 'o' : 'p', y = E[k][0] - B[k][0], z = E[k][1] - B[k][1]; S.push(y === 1 ? `Yalnızca bir ${v === 1 ? 'kanat ortası' : 'ara pası'} denedik, ${z ? 'yerini buldu' : 'yerini bulmadı'}.` : y ? `${y} ${v === 1 ? 'kanat ortası' : 'ara pası'} denedik, ${z ? `${z} tanesi yerini buldu` : 'hiçbiri yerini bulmadı'}.` : `Hiç ${v === 1 ? 'kanat ortası' : 'ara pası'} deneyemedik.`); }
      /* Dönemler eşit uzun değildir: şutun yanında süresi de yazılır */
      else if (!sut) { const [x, y] = sut_('a'), [p, q] = sut_('r'); sut = true; S.push(...on ? [`Önce ${dk_(d1)} dakikada ${x} şut çekmiştik, sonra ${dk_(d2)} dakikada ${y} şut çektik.`, `Rakip önce ${p}, sonra ${q} şut çekti.`] : [`${dk_(d2)} dakikada şutlar ${bzR(y, q)}.`]); } }
    if (ilk) { const [B, E, A] = ilk, g = f(B, E, 'a', 'gol'), y = f(B, E, 'r', 'gol'), kr = A.ol == null ? [] : mac.olay.slice(A.ol, E.ol).filter(o => o.tur === 'kirmizi' && E.sn / 60 - dkZ(o.dk) >= 8), k = kr[0], k2 = k && kr.find(o => o.t !== k.t); S.push(g && y ? `O dönemde ${sy(g)} gol attık, ${sy(y)} gol yedik.` : g ? `O dönemde ${sy(g)} gol attık, gol yemedik.` : y ? `O dönemde ${sy(y)} gol yedik, gol atamadık.` : 'O dönemde gol olmadı.'); if (k) S.push(k2 ? `${dkE(k2.dk, 1)} sonra iki takım da eksikti, sayılara bu da yansıdı.` : k.t ? `Rakip ${dkE(k.dk, 1)} sonra eksikti, sayılara bu da yansıdı.` : `${dkE(k.dk, 1)} sonra eksiktik, sayılara bu da yansıdı.`); }
    else if (kisa) { const [z, B, E] = kisa, L = araGol(mac, B, E), a = f(B, E, 'a', 'sut'), r = f(B, E, 'r', 'sut'); S.push(...L.slice(0, 2).map(o => golC(o, d.dk)), ...z === 2 ? ['Karşılığını görmek için henüz erken.'] : L.length ? ['Bu kadar kısa sürede taktiği değerlendirmek zor.'] : a + r ? [`Kısa sürdü, o bölümde şutlar ${bzR(a, r)}.`, 'Etkisini ölçmek zor.'] : ['Kısa sürdü, etkisini ölçmek zor.']); }
    return C; });
}
/* Hamlenin kendi ölçüsü ne yöne gitti: önde basınca rakibin, kısa pasa geçince bizim isabetli pasımız. 1 beklendiği gibi, -1 ters ya da aynı, 0 bu hamlenin böyle bir ölçüsü yok. Yüzde yazıldığı gibi yuvarlanır.
   Presi bırakan ve uzun oynayan takımda pas yüzdesi zaten kötüleşir, o yüzden kanıt sayılmaz */
const olcu = ([a, , v, e = 1], A, B, E) => { const k = a === 'pres' && v > e ? 'r' : a === 'pas' && v < e ? 'a' : ''; if (!k) return 0; const y = (X, Y) => { const p = (Y[k].pas || 0) - (X[k].pas || 0); return p > 19 ? Math.round(((Y[k].ok || 0) - (X[k].ok || 0)) / p * 100) : null; }, x = y(A, B), z = y(B, E); return x == null || z == null ? -1 : Math.sign(k === 'r' ? x - z : z - x) || -1; };
/* Eski düzene dönüş ve bırakılan markaj başarı diye anlatılmaz */
const donus = (a, v) => v === ({ anlayis: 0, pas: 1, pres: 1, yon: 0, terc: 0, sert: 1, mark: -1 })[a];
/* Dakika başına şut dengesi: sonraki dönem eksi önceki dönem */
const sutF = (A, B, E) => { const h = (X, Y) => ((Y.a.sut || 0) - (X.a.sut || 0) - (Y.r.sut || 0) + (X.r.sut || 0)) / Math.max(1, (Y.sn - X.sn) / 60); return h(B, E) - h(A, B); };
/* Son önemli değişiklik neden tuttu ya da tutmadı: önceki ve sonraki dönemin sayıları karşılaştırılır. { b: başlık, m: cümleler, o: öneri, s: hamlenin anı, iyi: "neden tuttu" dendi mi } */
/* Rakip, [B, E] arasında bizim hamlemize cevap sayılacak kadar erken mi geri çekildi: ilk 15 dakikada çekilmiş ve dönemin en az yarısını öyle geçirmiş olmalı. Kaydı olmayan eski maçta son hâline bakılır */
const cekildi = (R, B, E) => { const L = R.anG; if (!L || !L.length) return E.ra < 0; let t = 0, ilk = null; L.forEach(([s, a], i) => { const b = Math.max(s, B.sn), e = Math.min(L[i + 1] ? L[i + 1][0] : 1e9, E.sn); if (a < 0 && e > b) { t += e - b; ilk ??= b; } }); return ilk != null && ilk - B.sn <= 900 && t * 2 >= E.sn - B.sn; };
function neden(mac) {
  /* Yalnızca taktik: oyuncu değişikliği kendi süresi ve notuyla yazılır, oyunun dengesi ona bağlanmaz */
  const D_ = (mac.degL || []).map(d => ({ ...d, L: d.L.filter(q => q[0] !== 'oyn') })).filter(d => d.L.length), simdi = anlik(mac), bos = (mac.tkD || [])[0] || { sn: (mac.durum ? mac.durum.dk : 0) * 60, a: {}, r: {}, rh: [0, 0, 0] };
  const ne = d => d.L.slice(0, 3).map(q => `${q[1]}.`);   // birlikte değişen ayarların hepsi yazılır, yoksa neden başka ayarın olur
  for (let n = D_.length - 1; n >= 0; n--) {
    /* Dönemler "Değişikliklerin" kutusundakiyle aynıdır: aynı ayarın bir önceki ve bir sonraki hâli */
    const d = D_[n], ay = x => x.L.some(q => q[0] === d.L[0][0]), ilk = D_.slice(0, n).reverse().find(ay), sonra = D_.slice(n + 1).find(ay), A = ilk ? ilk.s : bos, B = d.s, E = sonra ? sonra.s : simdi, d1 = (B.sn - A.sn) / 60, d2 = (E.sn - B.sn) / 60; if (d1 < 10 || d2 < 15 || !B.k) continue;
    const f = (X, Y, k, q) => (Y[k][q] || 0) - (X[k][q] || 0), hz = (X, Y, k, dk) => f(X, Y, k, 'sut') / dk * 15, is = (X, Y, k) => f(X, Y, k, 'ok') / (f(X, Y, k, 'pas') || 1), or = (X, Y) => { const t = Y.rh.map((v, i) => v - ((X.rh || [])[i] || 0)); return [t[1], t[1] / (t[0] + t[1] + t[2] || 1)]; };
    const ua = hz(B, E, 'a', d2) - hz(A, B, 'a', d1), ur = hz(B, E, 'r', d2) - hz(A, B, 'r', d1), fr = ua - ur, da = Math.abs(ua) < .3 ? 0 : Math.sign(ua), dr = Math.abs(ur) < .3 ? 0 : Math.sign(ur), cok = Math.abs(fr) >= .6 && Math.abs(fr) * d2 / 15 >= 2, sA = f(B, E, 'a', 'sut'), sR = f(B, E, 'r', 'sut'), iyi = cok && fr > 0, /* şutta hâlâ öndeysek hamle tutmadı denmez */ az = cok && fr < 0 && sA > sR, kotu = cok && fr < 0 && !az, /* başlık hangi hamle olduğunu söyler */ hm = `${d.da ? d.da + 'ki' : d.dk + '. dakikadaki'} hamle`, onc = hz(A, B, 'a', d1) - hz(A, B, 'r', d1), L = Object.fromEntries(d.L.map(q => [q[0], q[2]])), v = k => k in L, ri = is(B, E, 'r') - is(A, B, 'r'), bi = is(B, E, 'a') - is(A, B, 'a'), [on, op] = or(B, E), op1 = or(A, B)[1], gA = f(B, E, 'a', 'gol'), gR = f(B, E, 'r', 'gol'), son_ = mac.tk[0].gol - mac.tk[1].gol; let m, o = null, son2 = 1;
    /* Maç sırasında "işe yaradı" denen hamle sonda tutmamış çıkarsa ikisi birlikte anlatılır. d.iz: o ana kadarki şutlar */
    const iz = (kotu || az) && d.iz || null, /* işe yaradığı söylenmiş başka hamle */ bk = kotu && (mac.degL || []).filter(x => x.iz && x.s !== d.s).pop();
    /* Kırmızı kart her şeyin önünde gelir: ondan sonraki sayıları değişikliğe yazmak yanlış olur */
    const n0 = A.n || B.n, kr = i => { const k = n0 && E.n && E.n[i] < n0[i] ? (mac.olay.filter(q => q.tur === 'kirmizi' && q.t === i).pop() || {}).dk : null; return k && parseInt(k) <= dkS(mac) - 10 ? k : null; }, k0 = kr(0), k1 = kr(1), sir = (k, c) => dkZ(k) < dkZ(d.dk) ? [c, ...ne(d)] : [...ne(d), c];
    if (k0 && k1) return { b: `${hm} ne getirdi?`, m: [...sir(dkZ(k0) > dkZ(k1) ? k0 : k1, 'İki takım da eksik kaldı, bundan sonrası başka bir maçtı.'), iyi ? 'O bölümde denge bizden yana döndü.' : az ? 'O bölümde üstünlüğümüz azaldı.' : kotu ? 'O bölümde denge rakibe döndü.' : 'Oyunun dengesi değişmedi.'], o: null, s: B };
    if (k0) return { b: `${hm} ne getirdi?`, m: [...sir(k0, `${k0}. dakikada eksik kaldık, bundan sonrası başka bir maçtı.`), iyi ? 'Buna rağmen oyun bizden yana döndü.' : az ? 'O bölümde üstünlüğümüz azaldı.' : kotu ? 'O bölümde denge rakibe döndü.' : 'Buna rağmen oyunun dengesi bozulmadı.'], o: mac.tk[0].anlayis < 0 ? null : 'Eksik kalınca önce boşalan yeri kapatıp geri çekilelim.', s: B };
    if (k1) return { b: `${hm} ne getirdi?`, m: [...sir(k1, `${k1}. dakikada rakip eksik kaldı.`), iyi ? 'Üstünlüğümüzün çoğu oradan geldi.' : son_ > 0 ? 'Sonrasını taktiğe yazmak zor.' : 'Bir kişi fazlayla daha iyisini yapmalıydık.'], o: iyi || son_ > 0 ? null : 'Rakip eksikken topu kanatlara açıp onları koşturalım.', s: B };
    const yi = { '-1': 0, 2: 1, 1: 2 }[L.yon], ys = yi === undefined ? 0 : E.s[yi] - B.s[yi];
    if (iyi) m = L.pres === 2 && ri <= -.03 && dr < 0 ? 'Baskı altında pas yapamadılar, topu daha önde kazandık.' : !sonra && E.k[1] < E.k[0] - 3 && kisi(mac)[0] > 10 && !mac.olay.some(q => q.tur === 'gol' && q.t === 1 && dkZ(q.dk) >= 75) /* eksik kalan ya da sonda gol yiyen takım ayakta kaldı sayılmaz */ ? 'Rakip bizden önce yoruldu, son bölümde ayakta kalan bizdik.' : L.anlayis > 0 ? da <= 0 ? 'Öne çıkınca rakip kalemize daha az geldi.' : (B.ol == null ? gA : araGol(mac, B, E).filter(o => !o.t && !DURAN(o)).length) > gR ? 'Kaleye daha çok adamla gittik ve karşılığını aldık.' : 'Kaleye daha çok adamla gittik, daha çok şut çektik.' : L.anlayis < 0 ? dr < 0 ? gR || sR > 3 ? 'Araları kapattık, rakip daha az vurabildi.' : 'Araları kapattık, rakip vuracak yer bulamadı.' : 'Geri çekilince rakip öne çıktı, arkasında boş yer bulduk.' : da > 0 && ys > 1 && ys * 2 >= sA ? 'O tarafta boş yer vardı, doğru yere yüklendik.' : L.pas === 0 && bi > 0 && da > 0 ? 'Topu yerde tutunca kaleye daha rahat yaklaştık.' : sA <= sR ? 'Rakibin üstünlüğü azaldı.' : onc > 0 ? 'O bölümde üstünlüğümüz arttı.' : 'Şutların dengesi bizim tarafa döndü.';
    else if (az) m = iz ? '' : [`Şutlarda yine öndeydik, ${bzR(sA, sR)}.`, 'Ama üstünlüğümüz öncekine göre azaldı.'];
    else if (kotu) { /* Yorgunluk yalnızca koşu isteyen hamlede nedendir: pres ya da hücum arttı, pres azalmadı */ const kos = d.L.some(q => (q[0] === 'pres' || q[0] === 'anlayis') && q[2] > q[3]) && !d.L.some(q => q[0] === 'pres' && q[2] < q[3]), T = mac.tk[0];
      if (L.anlayis > 0 && op >= op1 + .12 && on > 2) { m = `Öne çıkınca orta saha boşaldı, rakip ${on} atağını göbekten yaptı.`; o = 'Hücuma çıkarken orta sahada topu kesecek birini bırakalım.'; }
      else if (L.pas === 2 && bi <= -.04) { m = 'Uzun toplar rakipte kaldı, topu çok çabuk geri verdik.'; o = 'Havada güçlü bir forvet oynamıyorsa kısa pasta kalalım.'; }
      else if (L.pres === 2 && ri > -.02 && dr > 0) { m = 'Baskıyı paslarla aştılar, arkamızda boş yer buldular.'; o = 'Bu ayarda bir rakibe karşı presi orta sahada kuralım.'; }
      else if (L.anlayis > 0 && da < 0 && dr <= 0 && sR <= sA && cekildi(mac.tk[1], B, E)) { m = 'Rakip kapandı, öne çıkınca boş yer bulamadık.'; o = 'Kapanan rakibin en zayıf tarafına yüklenelim.'; }
      else if (L.anlayis < 0) { m = dr > 0 ? 'Geri çekilince topu rakibe bıraktık, kalemize daha sık geldiler.' : 'Geri çekilince öne az adamla çıktık, şutlarımız azaldı.'; const fk = (B.a.gol || 0) - (B.r.gol || 0) + (mac.ilkMac ? mac.ilkMac[0] - mac.ilkMac[1] : 0); o = fk > 0 ? 'Skoru korurken bile topu biraz ayağımızda tutalım.' : fk < 0 ? 'Gerideyken geri çekilmek yerine topu daha çok ayağımızda tutalım.' : 'Geri çekilirken bile topu biraz ayağımızda tutalım.'; }
      else if (kos && B.k[0] < 60 && B.k[0] < B.k[1] - 4) { m = 'Takım o sırada yorulmuştu, istediğin oyunu koşacak gücü kalmamıştı.'; o = T.deg < mac.hak ? 'Böyle bir değişikliği taze oyuncularla birlikte yapalım.' : 'Böyle bir hamleyi takım yorulmadan yapalım.'; }
      /* Takım sonradan yorulduysa: yalnızca dönem maçın sonuna kadar sürdüyse söylenir */
      else if (!sonra && kos && B.k[0] >= 60 && E.k[0] < 60 && E.k[0] < E.k[1] - 4) { m = 'Sonlara doğru yorulduk, bu oyunu maçın sonuna kadar koşamadık.'; o = yorgunO(mac, T, T.pres, T.anlayis); son2 = 0; }
      else m = iz ? '' : da < 0 && dr > 0 ? 'O bölümde biz daha az, rakip daha çok şut çekti.' : da < 0 ? 'O bölümde kaleye daha az gidebildik.' : 'O bölümde rakip kalemize daha sık geldi.'; }
    else m = v('anlayis') && L.anlayis > 0 && cekildi(mac.tk[1], B, E) ? 'Rakip de geri çekildi, bu yüzden etkisi küçük kaldı.' : 'Oyunun dengesi pek değişmedi, etkisi küçük kaldı.';
    const belli = iyi ? (son_ >= 0 || gA > gR) && d.L.every(q => olcu(q, A, B, E) >= 0) && !d.L.every(q => donus(q[0], q[2])) : d.L.every(q => olcu(q, A, B, E) <= 0);   // hamlenin kendi ölçüsü sonuçla çelişiyorsa ya da eski düzene dönüldüyse neden kurulmaz, yalnızca ne olduğu yazılır
    const sk = iyi && gR > gA ? 'Yine de o dönemde golü rakip buldu.' : iyi && da > 0 && sA > sR && !gA && son_ <= 0 ? 'Ama bunu gole çeviremedik.' : kotu && gA > gR ? 'Buna rağmen golü biz bulduk.' : '';
    return { b: `${hm} ${sk || iz || !belli ? 'ne getirdi' : iyi ? 'neden tuttu' : kotu ? 'neden tutmadı' : 'ne getirdi'}?`, m: [ne(d), iz && `İlk bölümde iyi geldi, şutlar ${bzR(iz[0], iz[1])}.`, iz && son2 && (sR - iz[1] >= sA - iz[0] ? 'Sonra rakip dengeledi.' : 'Sonra aynı oyunu sürdüremedik.'), m, sk, bk && `${hamle(mac, bk)}, o hamle iyi gelmişti.`].flat().filter(Boolean), o, kotu, s: B, iyi: iyi && belli && !sk };
  } return null;
}
/* ---- Teşhisin yanındaki düğme. Maç içi uyarı ve soyunma odası aynı işlevleri kullanır ----
   Dönen: { m: teşhise eklenen cümle, ad: düğme, yap: takım ayarı ya da deg: [çıkan, giren] (değişikliği ekran mac.uygula ile yapar) } */
const taze = (o, s) => o.ov * M.yerUy(s, o) * (1 - (100 - o.kond) * .0034);
/* o'nun yerine girebilecek en iyi yedek: hak varsa, yeri uygunsa ve şu anki gücü o'nunkinden en az "en" fazlaysa */
const yedek = (mac, t, o, en) => { const T = mac.tk[t], s = M.DIZ[T.diz][T.ilk.indexOf(o.i)]; if (!s || T.deg >= mac.hak) return null; const y = T.L.filter(y => !y.sahada && !y.cikti && !y.sakat && !y.kirmizi && M.yerUy(s, y) >= .9).sort((p, q) => taze(q, s) - taze(p, s))[0]; return y && taze(y, s) >= taze(o, s) + en ? y : null; };
const girsin = (o, y) => ({ ad: `${M.soy(o.ad)} yerine ${M.soy(y.ad)}`, deg: [o.i, y.i] }), tutAd = (mac, o) => { const n = 1 - o.t, e = mac.tk[n].mark >= 0 && mac.tk[1 - n].L[mac.tk[n].mark]; return e && e !== o && e.sahada ? `${M.soy(e.ad)} yerine ${M.soy(o.ad)} tutulsun` : 'Yakından tut'; } /* markaj tek kişiliktir: doluysa kimin bırakılacağı yazar */, tutalim = (T, o, mac) => ({ ad: mac ? tutAd(mac, o) : 'Yakından tut', tut: o, yap: () => { T.mark = o.i; } }), kapanalim = T => T.anlayis > -1 ? { ad: 'Biraz kapan', sk: 1, yap: () => { T.anlayis--; } } : {};
const bekO = (T, sol) => { const k = M.DIZ[T.diz].findIndex((s, i) => s.m === 'BEK' && (s.y < 50) === sol && T.ilk[i] >= 0); return k < 0 ? null : T.L[T.ilk[k]]; };
/* Rakip bir kanattan geliyorsa: önce daha dinç ve daha iyi bek, sonra o kanattan oynayıp şut çeken rakibe yakın markaj, o da olmazsa ve geride değilsek kapanmak */
const kanatCare = (mac, t, sol) => { const T = mac.tk[t], R = mac.tk[1 - t], b = bekO(T, sol), y = b && b.not < 7 ? yedek(mac, t, b, 1) : null; if (y && y.kond > b.kond) return { m: ` ${y.kisa} daha dinç.`, ...girsin(b, y) };
  const o = T.mark < 0 && mac.sahadakiler(R).filter(q => { const s = M.DIZ[R.diz][q[1]]; return s.x > 45 && Math.abs(s.y - 50) > 12 && (s.y < 50) !== sol && q[0].su > 0; }).map(q => q[0]).sort((p, q) => q.su - p.su)[0]; return o ? { m: ` O kanatta ${o.kisa} oynuyor.`, ...tutalim(T, o) } : { m: '', ...(yonu(mac, t) >= 0 ? kapanalim(T) : {}) }; };
/* Maç içi: her hamleden sonra not(h) çağrılır, söyleyecek bir şey varsa cümle döner */
function izle(mac) {
  if (!mac.tkS) mac.tkS = anlik(mac); else mac.tkS.t.push(...anlik(mac).t.slice(mac.tkS.t.length)); mac.tkD ||= [{ ...anlik(mac), b: dkN(mac) }]; mac.degO ??= mac.olay.length;
  const T = mac.tk[0], R = mac.tk[1], dedi = new Set(); let son = -9, ran = R.anlayis, rdz = R.diz, dg = null, dgO = null, yor = 0, geri = 0, teh = 0, kart = 0;
  const dk = () => Math.floor(mac.sn / 60);
  const dg_ = (m, ad, yap, ek) => ad ? { m, ad, yap, ...ek } : m, tek_ = k => !dedi.has(k) && !!dedi.add(k);
  /* Tutmayan hamlenin çaresi: önce yorulan oyuncu, sonra bizi en çok zorlayan rakip, en son eski ayar. Son bölümde gerideyken geri dönülmez */
  const care = d => { const o = mac.sahadakiler(T).filter(q => q[1] > 0 && q[0].kond < 66 && q[0].dk > 30).map(q => q[0]).sort((p, q) => p.kond - q.kond)[0], y = o && yedek(mac, 0, o, -4); if (y) return { m: ` ${M.soy(o.ad)} yoruldu, yerine taze biri girsin.`, ...girsin(o, y) };
    const v = T.mark < 0 && mac.sahadakiler(R).map(q => q[0]).filter(q => (q.su || 0) > 2).sort((p, q) => q.su - p.su)[0]; if (v) return { m: ` En çok ${v.kisa} vuruyor, onu yakından tutalım.`, ...tutalim(T, v) };
    const q = d.L.find(q => !['oyn', 'diz', 'mark'].includes(q[0]) && q[3] !== undefined && T[q[0]] === q[2]); return q && !(q[0] === 'anlayis' && q[2] > 0 && yonu(mac, 0) < 0 && dk() >= 70) ? { m: ' Eski ayara dönelim.', ad: 'Eski ayara dön', yap: () => { T[q[0]] = q[3]; } } : { m: '' }; };
  /* Tam ekrandaki tek satır: hamlenin adı değil sonucu */
  const kisa_ = (d, iyi) => { const [a, , v] = d.L.find(q => q[0] !== 'oyn') || d.L[0]; return `${a === 'oyn' ? 'Değişiklik' : a === 'diz' ? 'Yeni diziliş' : a === 'mark' && v >= 0 ? 'Yakın markaj' : a === 'anlayis' ? v > 0 ? 'Hücum' : v < 0 ? 'Kapanmak' : 'Dengeli oyun' : 'Yeni ayar'} ${iyi ? 'işe yarıyor' : 'tutmadı'}`; };
  const bul = () => {
    if (dg && T.ist.kirmizi + R.ist.kirmizi !== dg.kr) dg = null;   // kart çıktıysa sonraki sayılar değişikliğe yazılmaz
    if (dg && dg.d && dk() - dg.z >= 14) { const o = dg, s = [T.ist.sut - o.s[0], R.ist.sut - o.s[1]], su = dk() - o.dk, ho = (o.s[0] - o.s[1]) / Math.max(10, o.dk), hs = (s[0] - s[1]) / su; dg = null;
      const ay = o.d.L.filter(q => q[0] !== 'oyn' && q[3] !== undefined);
      /* şut sayısı artarken gol beklentisi ya da skor geriye gittiyse övülmez */ const oz_ = o.d.L.filter(q => q[0] !== 'oyn'), on_ = q => ((mac.degL || []).filter(d => d !== o.d && d.L.some(z => z[0] === q[0])).pop() || {}).s || (mac.tkD || [])[0] || o.d.s, kn_ = !oz_.length || !donus(oz_[0][0], oz_[0][2]) && oz_.every(q => olcu(q, on_(q), o.d.s, anlik(mac)) >= 0);   // eski düzene dönüş övülmez; birlikte değişen ayarlardan birinin ölçüsü ters gittiyse hamle de övülmez
      if (kn_ && (hs - ho) * su >= 1.5 && s[0] - s[1] > 1 && T.ist.xg - o.x[0] > R.ist.xg - o.x[1] && T.gol - R.gol >= o.x[2]) { o.d.iz = s; ay.forEach(q => yrYaz(mac, q[0], q[3], 'geri')); return { kisa: kisa_(o.d, 1), m: `${hamle(mac, o.d)}, işe yarıyor. O zamandan beri şutlar ${bzR(s[0], s[1])}.` }; } if ((hs - ho) * su <= -1.5 && s[1] - s[0] > 1) { ay.forEach(q => { yrYaz(mac, q[0], q[3]); yrYaz(mac, q[0], q[2], 'zor'); }); const c = care(o.d); return { ...c, kisa: kisa_(o.d), m: `${hamle(mac, o.d)}, o zamandan beri zorlanıyoruz. Şutlar ${bzR(s[0], s[1])}.${c.m}` }; } }
    if (R.diz !== rdz) { rdz = R.diz; const os = K => mac.sahadakiler(K).filter(q => ['DOS', 'OS', 'OOS', 'KNT'].includes(M.DIZ[K.diz][q[1]].m)).length; return `Rakip ${M.ek(rdz, 'e')} döndü, ikinci forveti soktu.${os(T) > os(R) ? ' Orta sahada fazlayız.' : ''}`; }
    if (R.anlayis !== ran) { const v = R.anlayis > ran, ko = yonu(mac, 1); ran = R.anlayis;
      /* İkinci kez olan şey aynı cümleyle anlatılmaz */
      const x = (v && ran > 1 ? ['Rakip her şeyiyle hücumda. Kaptığımız her top tehlike olabilir.', 'Rakip yine her şeyiyle hücumda.'] : v && ran > 0 ? ['Rakip hücuma çıktı. Arkalarında boşluk bırakıyorlar.', 'Rakip yine hücuma çıktı, arkaları boş.'] : !v && ran < 0 ? [mac.ilkMac ? ko > 0 ? 'Rakip geriye çekildi, turu korumaya çalışıyor.' : 'Rakip geriye çekildi.' : ko < 0 ? 'Rakip geriye çekildi.' : 'Rakip geriye çekildi, skoru korumaya çalışıyor.', 'Rakip yine geriye çekildi.'] : []).find(m => !dedi.has(m)); if (x) { dedi.add(x); return x; } }
    for (const [k, d] of [['t2', 68], ['t1', 28]]) if (dk() >= d && !dedi.has(k)) { dedi.add(k); if (k === 't2') dedi.add('t1'); const y = yorum(mac); if (dedi.has(y.m)) continue; dedi.add(y.m); return dg_(y.m, y.ad, y.yap, { sk: !y.sb }); /* sk: skor değişince geçersizdir. sb: yalnız oyunun gidişine bakan öğüt, golden sonra da geçerlidir */ }
    /* Sayılar Taktik panelindekiyle aynı yerden, tac'dan gelir; kornerler orada ayrıdır. Rakibin solu bizim sağımızdır. Kanat, hem ortadan hem öbür yandan verimliyse övülür; rakip için "hep" en çok oradan geldiyse denir */
    for (const [t, { h, s }] of [T.tac, R.tac].entries()) for (const i of [0, 2]) if (s[i] >= 3 && s[i] >= 2 * s[2 - i] && s[i] >= s[1] && (t ? h[i] >= Math.max(h[1], h[2 - i]) : [1, 2 - i].every(j => s[i] * h[j] >= s[j] * h[i])) && !dedi.has(t + '/' + i)) { dedi.add(t + '/' + i); const sol = (i === 0) === !t, ad = sol ? 'sol' : 'sağ', b = bekO(T, sol), cr = t && kanatCare(mac, 0, sol); return t ? { ...cr, m: `Rakip hep ${ad} kanadımızdan geliyor, ${s[i]} şut oradan çıktı.${b ? ` ${M.soy(b.ad)} zorlanıyor.` : ''}${cr.m}` } : `${sol ? 'Sol' : 'Sağ'} kanattan iyi geliyoruz, ${s[i]} şut oradan çıktı.`; }
    for (const q of mac.sahadakiler(R)) { const o = q[0]; if ((o.su || 0) >= Math.max(3, R.ist.sut * .3) && !dedi.has('s' + o.i) && teh < 2) { teh++; dedi.add('s' + o.i); const st = mac.sahadakiler(T).filter(p => M.DIZ[T.diz][p[1]].m === 'STP').map(p => p[0]).sort((p, r) => p.not - r.not)[0]; return dg_(`${T.mark === o.i ? 'Yakın markaja rağmen rakibin' : 'Rakibin'} ${o.su} şutunu ${o.ad} çekti, onu durduramıyoruz.${st && st.not < 6.3 ? ` ${M.soy(st.ad)} kötü günde, notu ${st.not.toFixed(1).replace('.', ',')}.` : ''}`, T.mark === o.i ? null : tutAd(mac, o), () => { T.mark = o.i; }, { tut: o }); } }
    /* Sarı kartlı ve yorgun oyuncu, maçta bir kez: önce savunmacılar ve ön libero. Orta sahanın ilerisi ancak sert oynuyorsak ya da önde basıyorsak söylenir. Yapılacak bir şey yoksa söylenmez; ardından gelen yorgunluk sözü de bekler */
    if (!kart && dk() >= 50) { const on = q => ({ STP: 0, BEK: 0, DOS: 0, OS: 1 })[M.DIZ[T.diz][q[1]].m] ?? 2; for (const [o] of mac.sahadakiler(T).filter(q => q[1] > 0 && q[0].sari && q[0].kond < 62 && (on(q) < 2 || T.sert > 1 || T.pres > 1)).sort((p, q) => on(p) - on(q) || p[0].kond - q[0].kond)) { const y = yedek(mac, 0, o, -4), cr = y ? girsin(o, y) : T.sert > 1 ? { ad: 'Müdahaleyi yumuşat', yap: () => { T.sert = 1; } } : null; if (cr) { kart = 1; yor = dk(); return { m: `${M.soy(o.ad)} sarı kartlı ve yoruldu, ikinci sarıyı görebilir.`, ...cr }; } } }
    if (dk() >= 58 && yonu(mac, 0) < 0 && !geri) { geri = 1; const on = T.L.filter(y => !y.sahada && !y.cikti && !y.sakat && !y.kirmizi && ['SF', 'KNT', 'OOS'].includes(y.mv[0])).sort((p, q) => q.ov - p.ov)[0], ek = T.anlayis < 1 && kisi(mac)[0] >= kisi(mac)[1] ? ' Hücuma dönersek şansımız artar.' : ''; if (on && T.deg < mac.hak || ek) return dg_(`${gerek(mac, 0) ? buy(hedef(mac, 0)) + ` için ${sy(gerek(mac, 0))} gol lazım` : `${R.gol}-${T.gol} gerideyiz`}.${ek}${on && T.deg < mac.hak ? ` Yedekteki en iyi hücumcu ${on.ad} (${on.mv[0]} ${on.ov}).` : ''}`, ek ? 'Hücuma dön' : null, () => { T.anlayis = 1; }, { sk: 1 }); }
    /* Hiç değişiklik yapmadan son bölüme girildiyse bir kez açıkça söylenir. Kendiliğinden değişiklik yapılmaz */
    if (dk() >= 72 && !T.deg && mac.hak > 0 && !dedi.has('hic')) { const Y_ = mac.sahadakiler(T).filter(q => q[1] > 0 && q[0].kond < 66).map(q => q[0]).sort((p, q) => p.kond - q.kond), o = Y_.find(q => yedek(mac, 0, q, -4)); if (o && Y_.length > 1) { dedi.add('hic'); yor = dk(); return { m: `Hiç değişiklik yapmadık, ${sy(Y_.length)} oyuncumuz çok yoruldu. En çok ${M.soy(o.ad)} zorlanıyor, kondisyonu ${Math.round(o.kond)}.`, ...girsin(o, yedek(mac, 0, o, -4)) }; } }
    if (dk() >= 55 && dk() - yor >= 18 && T.deg < mac.hak) { const o = mac.sahadakiler(T).filter(q => q[1] > 0).map(q => q[0]).sort((p, q) => p.kond - q.kond)[0]; if (o && o.kond < 58) { yor = dk(); const y = yedek(mac, 0, o, -4); return { m: `${M.soy(o.ad)} çok yoruldu, kondisyonu ${Math.round(o.kond)}. Taze bir oyuncu iyi gelir.`, ...(y ? girsin(o, y) : {}) }; } }
    return null; };
  return { not() {
    if (dk() - son < 5) return null; const m = bul(); if (!m || yrTers(mac, m)) return null; son = dk(); return yrKabul(mac, m);
  }, degisti(ek) { /* Hiçbir şey değişmediyse ölçüm sürer; hemen geri alınan hamlede bir önceki ölçüme dönülür */ const n = (mac.degL || []).length; if (!degisim(mac, ek)) return; if (mac.degL.length < n) return void (dg = dgO); if (mac.degL.length > n) dgO = dg; /* Art arda yapılanlar tek hamledir: sayılar ilkinden, bekleme (z) sonuncusundan başlar */ const q = mac.degL.slice(-1)[0], d = q && mac.sn - q.s.sn < 240 && !mac.olay.slice(q.s.ol).some(o => o.tur === 'kirmizi') ? q : null, b = d ? d.s : anlik(mac); dg = { d, z: dk(), dk: Math.floor(b.sn / 60), s: [b.a.sut, b.r.sut], x: [b.a.xg, b.r.xg, b.a.gol - b.r.gol], kr: T.ist.kirmizi + R.ist.kirmizi }; } };
}
/* Maç sonu: maç nasıl geçti, ne denedik, sırada ne var. Her cümle maçın kendi olaylarından ve sayılarından gelir */
/* Bir ayarın o dakikadaki hâli: kart görüldüğünde sert mi oynuyorduk */
const ayarAn = (mac, a, z) => { const L = (mac.degL || []).flatMap(d => d.L.filter(q => q[0] === a).map(q => [dkZ(d.dk), q[2], q[3]])), o = L.filter(x => x[0] <= z).pop(); return o ? o[1] : L.length && L[0][2] !== undefined ? L[0][2] : mac.tk[0][a]; };
/* Yorgunluk üst üste iki maçın raporunda söylenmez, söylenince de bir öncekinden başka sözle söylenir. Aynı maçın raporu yeniden açılınca söz değişmez */
const YRS = ['Takım maçın sonunda bitti.', 'Son bölümde ayaklarımız gitmedi.', 'Maçın sonunu zor getirdik.', 'Son dakikalarda gücümüz kalmamıştı.'];
let yorSon = { mac: null, n: -1, once: 0, dedi: 0 }; const yorgunS = mac => { const y = yorSon; if (!y.dedi && !y.once) { y.n = y.n < 0 ? mac.tk[0].ist.pas % 4 : (y.n + 1 + mac.tk[0].ist.pas % 3) % 4; y.dedi = 1; } return y.dedi ? YRS[y.n] : ''; };
/* Maç sonu önerisinin konusu üç maç boyunca yinelenmez, sıradaki uygun konuya geçilir. Aynı maçın raporu yeniden açılınca söz değişmez */
let konuN = 0, konuL = []; const konuM = new WeakMap(), konuYeni = (mac, k) => { if (!konuM.has(mac)) konuM.set(mac, ++konuN); const n = konuM.get(mac); return !konuL.some(x => x.k === k && x.n < n && n - x.n <= 3); }, konuDedi = (mac, k) => { if (k && mac.bitti) konuL = [...konuL.filter(x => x.n > konuN - 4 && x.n !== konuM.get(mac)), { n: konuM.get(mac), k }]; };
/* Son çeyrek saatte daha çok gol atan ya da daha çok vuran takım "bitmiş" sayılmaz */
const sonUstun = (mac, t = 0) => { const b = mac.sn - 900, g = i => mac.olay.filter(o => o.tur === 'gol' && o.t === i && dkZ(o.dk) * 60 >= b).length, v = i => (mac.tk[i].suL || []).filter(x => x >= b).length, f = g(t) - g(1 - t); return f > 0 || !f && v(t) > v(1 - t); };
function analiz(mac, t = 0) {
  if (yorSon.mac !== mac) yorSon = { mac, n: yorSon.n, once: yorSon.dedi, dedi: 0 };
  const T = mac.tk[t], R = mac.tk[1 - t], n1 = v => v.toFixed(1).replace('.', ',').replace('.', ','), { a, b, k, ters, zor } = denge(mac, t), g = T.gol - R.gol, tg = mac.ilkMac && mac.bitti ? mac.kazanan === t ? 1 : -1 : g, TR_ = ['sol taraf', 'göbek', 'sağ taraf'], { K, b: sg, bas, son } = seyir(mac, t), RK = seyir(mac, t).R;
  /* Her dönem kendi taktiği ve kendi sayılarıyla yazılır; öneri maçın çoğunda oynanan taktiğe bakar */
  const DN = t ? [] : donemler(mac), ay = new Set(DN.map(d => d.t.diz)).size > 1, say = `${mac.durum ? 'Sen geldikten sonra gol' : 'Gol'} beklentisi ${bzR(n1(a.x), n1(b.x))}. Şutlar ${bzR(a.s, b.s)}.`, cok = k => { const S = {}; DN.forEach(d => S[d.t[k]] = (S[d.t[k]] || 0) + d.dk); const e = Object.entries(S).sort((p, q) => q[1] - p[1])[0]; return e ? +e[0] : T[k]; };
  const soz = q => [ay ? `${q.diz} dizildik` : '', ({ '-2': 'Çok geride bekledik', '-1': 'Geride bekledik', 0: 'Dengeli oynadık', 1: 'Hücuma çıktık', 2: 'Her şeyimizle hücum ettik' })[q.anlayis], ['kısa pasla kurduk', '', 'uzun topla çıktık'][q.pas], q.pres === 2 ? 'önde bastık' : q.pres === 0 ? 'kendi sahamızda karşıladık' : '', { '-1': 'soldan yüklendik', 1: 'sağdan yüklendik', 2: 'göbekten yüklendik' }[q.yon] || '', ['', 'kanattan orta açtık', 'ara pası denedik'][q.terc] || ''].filter(Boolean);
  const kuc = L => L.map((x, i) => i ? kucuk(x) : x), den = kuc(soz(DN.length ? DN[0].t : T)), dnm = DN.length > 1 ? DN.map(d => ({ dk: `${d.b}-${d.s}`, m: kuc(soz(d.t)), s: `Şutlar ${bzR(d.a.sut, d.r.sut)}. Goller ${bzR(d.a.gol, d.r.gol)}.` })) : null;
  /* Dengeli ya da ortadan oynadıysak kanat ancak ortadan verimliyse önerilir. Oynadığımız kanadı yeniden önermez: başka yerden atak başına daha çok şut geldiyse orası, gelmediyse kalabalık söylenir */
  const baskaYon = () => { const k = { '-1': 0, 1: 2 }[cok('yon')], h = T.tac.h, r = i => T.tac.s[i] / (h[i] || 1); if (k == null) return [0, 2].some(i => h[i] > 3 && r(i) > r(1)) ? 'kanatlara biraz daha yüklenelim' : 'ceza sahasına daha çok adam sokalım'; const i = [2 - k, 1].filter(i => h[i] > 3 && r(i) > r(k)).sort((a, b) => r(b) - r(a))[0]; return i == null ? 'ceza sahasına daha çok adam sokalım' : i === 1 ? 'göbekten gelmeyi de deneyelim' : 'öbür kanadı da deneyelim'; };
  const rs = R.tac.s.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]), ts = T.tac.h.map((h, i) => [h, T.tac.s[i], i]).filter(a => a[0] >= 5).sort((a, b) => b[1] / b[0] - a[1] / a[0])[0], hak = mac.hak - T.deg, eksik = K && !RK && (K.once || K.sure >= 15), /* kırılma anının sonraki maçı yoktur: öğüt değil tespit yazılır */ tek = (a, b) => mac.durum ? b : a, araG = mac.olay.filter(o => o.tur === 'gol' && o.t === t && !DURAN(o) && o.gy && o.gy.a).length; let s, yr, kn = ''; const nd = t ? null : neden(mac), plan = k > 0 && (!nd || nd.iyi) && (!mac.durum || t || gecDeg(mac).length > 0); const yk = k => { if (!t && !konuYeni(mac, k)) return false; kn = k; return true; };
  /* Önce maçın hikâyesinden çıkan ders */
  if (K && !K.once && /ikinci sarı/.test(K.o.metin || '')) s = tek(K.z < 40 ? 'Kırmızı ikinci sarıdan geldi. Sarı kartı olan oyuncu ikili mücadelede daha sakin olmalı.' : 'Kırmızı ikinci sarıdan geldi. Sarı kartlı oyuncuyu daha erken değiştirelim.', 'Kırmızı ikinci sarıdan geldi.');
  else if (K && !K.once && (t ? T.sert : ayarAn(mac, 'sert', K.z)) === 2) s = tek('Sert oynadık ve eksik kaldık. Müdahaleyi biraz yumuşatalım.', 'Sert oynadık ve eksik kaldık.');
  else if (sg && !sg.biz && gecGol(sg) && hak > 0 && T.yor > 30) s = `Son dakikalarda yorgunduk, ${sy(hak)} değişiklik hakkımız duruyordu. ${sg.e > 0 ? 'Skoru korurken' : 'Skor eşitken'} taze oyuncu ${tek('sokalım', 'sokabilirdik')}.`;
  else if (eksik) s = tek('Eksik oynadığımız bir maçtan taktik dersi çıkarmak zor. Planı buna bakıp değiştirmeyelim.', 'Eksik oynadığımız bir maçtan taktik dersi çıkarmak zor.');
  else if (mac.durum && son - bas < 25) s = g < 0 ? 'Bu kadar kısa bölümde sonucu tek bir an belirler. Yeniden oynarsan bambaşka bitebilir.' : 'Bu kadar kısa bölümde sonucu tek bir an belirler.';
  else if (T.ist.ofsayt >= 4 && yk('ofsayt')) s = araG ? `${T.ist.ofsayt} kez ofsayta düştük ama ara pasından ${sy(araG)} gol bulduk.${tek(' Koşuyu bir an geç başlatalım.', '')}` : `${T.ist.ofsayt} kez ofsayta düştük.${tek(' Ara pasını azaltmak ya da daha sabırlı oynamak iyi gelir.', ' Koşular erken başladı.')}`;
  else if (rs[0][0] >= 4 && rs[0][0] >= (rs[0][1] === 1 ? 4 : 1.5) * Math.max(1, rs[1][0]) && yk('yon')) s = rs[0][1] === 1 ? `Rakip ${rs[0][0]} şutunu göbekten buldu${tek('. Orta sahayı kalabalık tutalım.', ', orta saha orada açık kaldı.')}` : `Rakip ${rs[0][0]} şutunu ${rs[0][1] ? 'sol' : 'sağ'} kanadımızdan buldu${tek('. O tarafta beki tazeleyelim ya da en çok vuranı yakından tutalım.', ', o taraf açık kaldı.')}`;
  else if (T.ist.sut >= 9 && T.ist.xg / T.ist.sut < .064 && !(cok('pas') === 2 && R.guc - T.guc >= 5) && yk('uzak')) s = mac.durum ? `${T.ist.sut} şut çektik ama çoğu zor yerdendi.` : cok('pas') === 2 && T.yrU ? 'Uzun top önermiştim ama iyi yerden vuramadık. Bir dahakine kısa pasla yaklaşalım.' : `${zor > 0 || ters > 0 ? '' : `${T.ist.sut} şut çektik ama çoğu zor yerdendi. `}${cok('pas') ? 'Kısa pasla kaleye biraz daha yaklaşalım.' : `Kısa pas tek başına yetmedi, ${baskaYon()}.`}`;
  else if (T.yor > 36 && !sonUstun(mac, t) && konuYeni(mac, 'yorgun') && (yr = yorgunS(mac)) && yk('yorgun')) s = `${yr} ${mac.durum ? 'O dakikaya kadar yorulmuş bir kadroyla başladın.' : mac.szn ? 'Önümüzdeki maçta birkaç kişiyi dinlendirelim.' : yorgunO(mac, T, cok('pres'), cok('anlayis'))}`;
  else if (cok('terc') === 1 && T.tac.o[0] >= 4 && T.tac.o[1] / T.tac.o[0] < .25 && yk('orta')) s = T.tac.o[1] ? `${T.tac.o[0]} kanat ortasının ${T.tac.o[1]} tanesi yerini buldu.${tek(' Bu kadroyla yerden oynamak daha doğru.', '')}` : `${T.tac.o[0]} kanat ortası açtık, hiçbiri yerini bulmadı.${tek(' Bu kadroyla yerden oynamak daha doğru.', '')}`;
  else if (T.ist.sut >= 10 && T.ist.isabet / T.ist.sut < .3 && yk('isabet')) s = `${T.ist.isabet ? `${T.ist.sut} şutun yalnızca ${T.ist.isabet} tanesi kaleyi buldu` : `${T.ist.sut} şut çektik, hiçbiri kaleyi bulmadı`}.${tek(' Antrenmanda bitiriciliğe bakalım.', '')}`;
  else if (ts && ts[1] / ts[0] >= .35 && yk('verim')) s = `En verimli yerimiz ${TR_[ts[2]]}: ${ts[0]} atakta ${ts[1]} şut.${tek(' Oradan daha çok gelebiliriz.', '')}`;
  else if (g > 0 && tg < 0) s = 'Tur bu maçta değil, ilk maçta gitti.';
  else if (k < 0 && (tg < 0 || b.s >= 8)) s = tg > 0 ? tek('Her maçta bu kadar pozisyon verirsek canımız yanar. Arkayı biraz toparlayalım.', 'Çok pozisyon verdik ama sonucu aldık.') : tg < 0 ? mac.durum ? 'Bu plan bu rakibe yetmedi. Tekrar denersen başka bir düzen kur.' : 'Bu plan bu rakibe yetmedi. Aynı güçte biriyle oynarken başka bir düzen deneyelim.' : tek('Çok pozisyon verdik. Aynı güçte biriyle oynarken arkayı biraz daha sağlam kuralım.', 'Çok pozisyon verdik.');
  else if (g <= -2 && tg < 0) s = tek('Skor ağır ama oyun o kadar kötü değildi. Panikle her şeyi değiştirmeyelim.', 'Skor ağır ama oyun o kadar kötü değildi.');
  /* Hamle yapılmadan ya da şutlar bizden yana değilken plan övülmez; söylenecek şey yoksa kutu boş kalır */
  else if (mac.durum) s = g > 0 ? plan ? 'Plan işe yaradı.' : '' : g && tg < 0 ? 'Az farkla kaybettik ama oyun kötü değildi.' : 'Maç iki tarafa da açıktı.';
  else s = mac.szn ? yk('ayni') ? 'Büyük bir değişiklik gerekmiyor. Aynı oyunu çok tekrar edersek rakipler alışır, onu unutmayalım.' : g > 0 ? !plan ? 'Büyük bir değişiklik gerekmiyor.' : 'Plan tuttu. Kadroyu dinç tutarsak bu oyun bizi taşır.' : g ? 'Az farkla kaybettik ama oyun kötü değildi. Büyük bir değişiklik gerekmiyor.' : 'Maç iki tarafa da açıktı. Büyük bir değişiklik gerekmiyor.' : g > 0 && plan ? 'Plan işe yaradı, büyük bir değişiklik gerekmiyor.' : g && tg < 0 ? 'Az farkla kaybettik ama oyun kötü değildi. Büyük bir değişiklik gerekmiyor.' : 'Büyük bir değişiklik gerekmiyor.';
konuDedi(mac, t ? '' : kn); return [['Maç nasıl geçti?', [...hikaye(mac, t), firsat(mac, t), say]], ['Ne denedik?', den, dnm], ...(nd ? [[nd.b, nd.m]] : []), [tek('Sırada ne var?', 'Bu maçtan ne kaldı?'), [!eksik && !mac.durum && nd && nd.o || s].filter(Boolean)]];
}
/* Devre arasında söylenen tek somut şey: o yarıda gerçekten olmuş, en önemli olay ve bize ne söylediği */
function olan(mac, t = 0, cr = {}) {   // cr: söylenen şeyin çaresi, düğme olarak
  const T = mac.tk[t], R = mac.tk[1 - t], z = mac.gz || { v: [], k: {}, p: [] }, { K, R: RK, G, bas } = seyir(mac, t), ist = T.ist, c = T.tac, YA = ['Soldan', 'Göbekten', 'Sağdan'], kez = n => `${sy(n)} kez`; if (mac.sn / 60 - bas < 10) return '';
  const kk = n => Object.entries(z.k).filter(([a]) => +a[0] === n).map(([a, v]) => [mac.tk[n].L[+a.slice(2)], v]).filter(q => q[0]).sort((p, q) => q[1][0] - p[1][0])[0], B = kk(t), O = kk(1 - t), kac = ([n, m]) => m === n ? `${kez(n)} savunmanın arkasına kaçtı, karşı karşıya kaldı` : `${kez(n)} kaleciyle karşı karşıya kaldı`;
  if (K && !K.once) return `${dkE(K.dk)} ${K.o.o.kisa} atıldı. Boşalan yeri kapatmadan sahaya dönmeyelim.`; if (RK && !RK.once) return `Rakip ${dkE(RK.dk, 1)} beri on kişi. Topu dolaştırıp onları koşturalım.`;
  const gerid = T.gol < R.gol; if (B && B[1][0] > 1) return `${B[0].kisa} ${kac(B[1])}. ${gerid ? 'O topu ona yine atalım.' : 'Bu işe yarıyor.'}`;
  const P = z.p.filter(p => p[1] === t)[0], Q = z.p.filter(p => p[1] !== t)[0], kl = mac.kaleci(T); if (P) return `${dkE(P[0])} ${T.L[P[2]].kisa} penaltı kaçırdı. Kafası orada kalmasın.`; if (Q) return Q[3] === 'kurtaris' && kl ? `${dkE(Q[0])} ${kl.kisa} penaltı kurtardı, oda hâlâ onu konuşuyor.` : `Rakip ${dkE(Q[0])} penaltı kaçırdı. İkinci bir hediye beklemeyelim.`;
  if (O && O[1][0] > 1) Object.assign(cr, T.pres === 2 || T.anlayis > 0 ? kapanalim(T) : T.mark === O[0].i ? {} : tutalim(T, O[0], mac)); if (O && O[1][0] > 1) return `${O[0].kisa} ${kac(O[1])}. ${T.pres === 2 || T.anlayis > 0 ? 'Savunmayı biraz geri çekelim.' : T.mark === O[0].i ? 'Markaj yetmiyor, arkasını da kapatalım.' : 'Onu yakından tutalım.'}`;
  const yg = G.filter(g => !g.biz && !g.o.kendi).pop(), ky = yg && (yg.o.pen ? 'P' : yg.o.kay); if (ky === 'K') { /* Kornerde topa savunmacının fiziği ve savunması karşı koyar (motor.js) */ const hv = o => o.oz[5] * .55 + o.oz[4] * .45, z = mac.sahadakiler(T).filter(([, k]) => M.DIZ[T.diz][k].m === 'STP').map(q => q[0]).sort((p, q) => hv(p) - hv(q))[0], y = z && mac.hak > T.deg && T.L.filter(o => !o.sahada && !o.cikti && !o.sakat && !o.kirmizi && o.mv[0] === 'STP' && hv(o) >= hv(z) + 4 && o.ov >= z.ov - 2).sort((p, q) => hv(q) - hv(p))[0];
    if (y) Object.assign(cr, girsin(z, y)); return `${dkE(yg.dk)} kornerden gol yedik, ${y ? `yedekteki ${y.kisa} havada ${M.ek(z.kisa, 'den')} daha güçlü` : `golü ${yg.o.o.kisa} attı`}.`; } if (ky === 'F' || ky === 'S') return `${dkE(yg.dk)} frikikten gol yedik. Kalemizin önünde faul yapmayalım.`; if (ky === 'P') return `${dkE(yg.dk)} penaltıdan gol yedik. Ceza sahasında daha sakin olalım.`;
  const w = c.h.map((h, i) => [h, c.s[i], i]).filter(q => q[0] >= 4 && q[1] >= 3 && q[1] / q[0] >= .4).sort((p, q) => q[1] - p[1])[0], rw = R.tac.h.map((h, i) => [h, R.tac.s[i], i]).filter(q => q[2] !== 1 && q[0] >= 5 && q[1] >= 3).sort((p, q) => q[1] - p[1])[0];
  const wC = w && `${YA[w[2]]} ${w[0]} atakta ${w[1]} şut bulduk`, wZ = ist.xg / (ist.sut || 1) < .08; /* Övgü yalnızca şutlar iyi yerdense ve geride değilsek; yoksa önce rakibin geldiği kanat söylenir */ if (w && !wZ && !gerid) return wC + '. Bu işe yarıyor.'; if (rw) { Object.assign(cr, kanatCare(mac, t, !!rw[2])); return `Rakip ${rw[2] ? 'solumuzdan' : 'sağımızdan'} ${rw[0]} kez geldi, ${rw[1]} şut çıkardı. O tarafı kapatalım.${cr.m}`; } if (w) return wC + (wZ ? ' ama çoğu zor yerden.' : ' ama gerideyiz.');
  const rs = mac.sahadakiler(R).map(q => q[0]).sort((p, q) => (q.su || 0) - (p.su || 0))[0]; if (rs && rs.su > 2 && T.mark !== rs.i) Object.assign(cr, tutalim(T, rs, mac)); if (rs && rs.su > 2) return `${rs.kisa} ilk yarıda ${rs.su} şut çekti. Onu çok boş bırakıyoruz.`;
  if (c.o[0] >= 5 && c.o[1] / c.o[0] < .3) return `${c.o[0]} kanat ortası açtık, ${c.o[1] ? `yalnızca ${c.o[1]} tanesi` : 'hiçbiri'} yerini ${c.o[1] ? 'buldu' : 'bulmadı'}. Yerden de deneyelim.`;
  if (kl && ist.kurt > 2) return `${kl.kisa} ilk yarıda ${ist.kurt} kurtarış yaptı, skoru o tutuyor.`;
  if (!ist.sut) return 'İlk yarıda kaleye hiç şut çekemedik. Daha çok adamla gitmemiz gerek.'; if (!R.ist.sut) return 'İlk yarıda rakibe hiç şut attırmadık.';
  if (B) return `${B[0].kisa} bir kez kaleciyle karşı karşıya kaldı. O topu ona yine atalım.`;
  const bg = G.filter(g => g.biz && !g.o.kendi).pop(); if (bg) return `${dkE(bg.dk)} ${bg.o.o.kisa} golü attı. Onu daha çok topla buluşturalım.`;
  const s = ist.sut, r = R.ist.sut; return `İlk yarıda şutlar ${bzR(s, r)}. ${s >= r + 3 ? 'Biraz daha sabır, gol gelir.' : r >= s + 3 ? 'Onlara bu kadar yer vermeyelim.' : 'Maç iki tarafa da açık.'}`;
}
/* Odanın havası: her havanın birkaç anlatımı var, hepsi aynı ipucunu verir. {g}: son yediğimiz golün dakikası, gol yoksa o cümle seçilmez. Son iki maçta kullanılan yinelenmez (lfs-oda) */
const ODA = {
  gevsek: ['Odada gülüşmeler var, biri şimdiden pazar gününü konuşuyor.', 'Biri formasını çıkarmış, maç bitmiş gibi oturuyor.', 'Şakalar havada uçuşuyor, tabelaya bakan yok.', 'Akşam nerede yemek yiyeceklerini konuşuyorlar.'],
  rahat: ['Yüzler rahat. Birbirlerinin sırtına vuruyorlar.', 'Herkes hâlinden memnun, gülümseyerek su içiyorlar.', 'Oda neşeli. Yaptıkları işe güveniyorlar.', 'İçeri birbirlerini alkışlayarak girdiler.'],
  hevesli: ['Herkes ayakta, bir an önce sahaya dönmek istiyorlar.', 'Kimse oturmuyor, kramponlar yerde takırdıyor.', 'Düdük çalmadan kapıya dizildiler.', 'Birbirlerini yüreklendiriyorlar, gözler parlıyor.'],
  suskun: ['Sular içiliyor, oda sessiz. Herkes sana bakıyor.', 'Kimse konuşmuyor, gözler taktik tahtasında.', 'Oda sessiz. Herkes ilk sözü senden bekliyor.', 'Biri bağcığını üçüncü kez bağlıyor, kimseden ses yok.'],
  yikik: ['Kapı kapandı, içeride çıt yok. Kimse kafasını kaldırmıyor.', 'Başlar öne eğik, kimse kimsenin yüzüne bakmıyor.', 'Biri yüzünü havluya gömdü, ötekiler yere bakıyor.', '{g} yediğimiz gol akıllarından çıkmıyor. Oda buz gibi.'],
  uyusuk: ['Kimse koşmamış gibi. Formalar bile terlememiş, kimse bunu dert etmiyor.', 'Biri esniyor. Skor pek umurlarında değil.', 'Ayaklarını uzatmışlar, antrenman arası gibi.', 'Gerideyiz ama odada telaş yok, havadan sudan konuşuyorlar.'],
  kizgin: ['Biri havluyu yere attı. Kızgınlar, yumruklarını sıkıyorlar.', 'Kapı sertçe çarptı. Herkes aynı anda konuşuyor, kimse yerine oturmuyor.', 'Biri su şişesine tekme attı. Bu skoru kabullenmiyorlar.', '{g} yediğimiz gole kızgınlar. Dişlerini sıkıyorlar, pes eden yok.'],
};
let odaL = null; const odaSec = (mac, t, h) => { const c = (mac.odC ||= {})[t]; if (c) return c; if (!odaL) { try { odaL = JSON.parse(g.localStorage.getItem('lfs-oda')) || []; } catch { odaL = []; } } const y = mac.olay.filter(o => o.tur === 'gol' && o.t !== t).pop(), L = ODA[h].map((m, i) => [h + i, m]).filter(([k, m]) => !odaL.includes(k) && (y || !m.includes('{g}'))), [k, m] = L[(mac.tk[0].ist.pas + mac.tk[1].ist.pas) % L.length];
  odaL = [...odaL, k].slice(-2); try { g.localStorage.setItem('lfs-oda', JSON.stringify(odaL)); } catch { } return mac.odC[t] = m.replace('{g}', y ? dkE(y.dk) : ''); };
/* Devre arasında soyunma odası: hangi sözün işe yarayacağını söylemez, yüzleri gösterir */
function oda(mac, t = 0) {
  const T = mac.tk[t], L = mac.sahadakiler(T).map(q => q[0]), S = [], ad = o => M.soy(o.ad), dus = L.filter(o => o.mor < 40).sort((a, b) => a.mor - b.mor), kot = L.filter(o => o.not < 6).sort((a, b) => a.not - b.not), iyi = L.slice().sort((a, b) => b.not - a.not)[0], yor = L.filter(o => o.kond < 68).sort((a, b) => a.kond - b.kond);
  S.push(odaSec(mac, t, mac.havaOda(t)));
  if (dus[0]) S.push(dus[1] ? `${ad(dus[0])} ile ${ad(dus[1])} köşede sessizce oturuyor, omuzları düşük.` : `${ad(dus[0])} köşede tek başına oturuyor, omuzları düşük.`);
  else if (kot[0]) S.push(`${ad(kot[0])} kötü oynadığının farkında, ayakkabısına bakıyor.`);
  else if (yor[0]) S.push(`${ad(yor[0])} nefesini hâlâ toparlayamadı.`); else if (iyi && iyi.not >= 7.4) S.push(`${ad(iyi)} yerinde duramıyor, arkadaşlarını kaldırıyor.`);
  const cr = {}, o = olan(mac, t, cr); if (o) S.push(o); S.olan = o; if (cr.ad && !(!t && yrTers(mac, cr))) S.care = t ? cr : yrKabul(mac, cr); return S;
}
/* ---------- maç öncesi güçler ----------
   [savunma, orta saha, hücum]: motorun kullandığı ağırlıklarla, takım gücüyle aynı ölçekte */
function hat(L, ilk, diz) { const q = { L, ilk, diz }; try { M.Mac.prototype.hatlar.call(q, q); } catch { return null; } const r = [q.sav, q.ort, q.huc].map(kn_); return r.every(Number.isFinite) ? r : null; }
/* Kadrolar verilince: rakibin en güçlü hücumcusu neyiyle tehlikeli, karşısında kim var; bizim kozumuz kim. Özelliği oyuncunun kendi verisinden okunur, eşik tehlike() ile aynıdır. Dönen: ayrı cümleler (İngilizcede ayrı çevrilir), adı söylenecek kimse yoksa boş */
const OZL = { k: 'hava toplarında güçlü', c: 'birebirde adam eksiltiyor', h: 'arkaya atılan toplara koşuyor', u: 'uzaktan iyi vuruyor', f: 'frikikte tehlikeli' };
function eslesAd(A, B) {
  const a = saha(A), b = saha(B), on = L => enIyi(L.filter(q => ['OOS', 'KNT', 'SF'].includes(q.s.m)), q => q.v), oz = o => { const t = [[us(o, 'k') - 82, 'k'], [us(o, 'c') - 86, 'c'], [o.oz ? o.oz[0] - 86 : -9, 'h'], [us(o, 'u') - 86, 'u'], [us(o, 'f') - 88, 'f']].sort((p, q) => q[0] - p[0])[0]; return t[0] > 0 ? OZL[t[1]] : ''; }, tt = tehlike(b, a), th = tt && b.find(q => q.o === tt.o) || on(b), kz = on(a), S = [];   /* tehlikeli adam kartla aynıdır, neyi iyi yaptığını kart söyler */ if (!th || !kz) return S;
  const kan = th.s.m === 'KNT', kar = enIyi(a.filter(q => kan ? q.s.m === 'BEK' && (q.s.y > 50) !== (th.s.y > 50) : ['STP', 'DOS'].includes(q.s.m)), q => q.v), z = oz(kz.o), ad = q => M.soy(q.o.ad);
  if (kar) S.push(th.v - kar.v >= 4 ? `${ad(th)} karşısında ${ad(kar)} zorlanabilir.` : `${ad(th)} karşısında ${ad(kar)} var.`);
  S.push(`Bizim kozumuz ${ad(kz)}${z ? `: ${z}` : ''}.`); return S;
}
/* En belirgin eşleşme, tek cümle. a bizim hatlarımız, b onlarınki. A, B: iki takımın kadrosu, verilirse eslesAd konuşur */
function esles(a, b, A, B) {
  const ad = A && B ? eslesAd(A, B) : []; if (ad.length) return ad;
  // Fark büyüdükçe cümle güçlenir ama hiçbiri söz vermez
  const yen = b[2] - a[0], at = a[2] - b[0], or = a[1] - b[1], sv = `Senin savunman ${a[0]}, onların hücumu ${b[2]}: `, hc = `Senin hücumun ${a[2]}, onların savunması ${b[0]}: `, os = `Orta sahan ${a[1]}, onlarınki ${b[1]}: `;
  if (yen >= 4 && at >= 4 && yen * 2 >= at) return sv + 'gol yiyebiliriz, bizim de atmamız lazım.';
  const [v, m, c] = [[yen, sv + 'arkada biraz zorlanabiliriz.', sv + 'arkada çok zorlanabiliriz.'], [at, hc + 'pozisyon bulabiliriz.', hc + 'çok pozisyon bulabiliriz, kaçırmamak lazım.'], [-or, os + 'top biraz daha çok onlarda kalabilir.', os + 'top çoğunlukla onlarda kalabilir.'], [or, os + 'top biraz daha çok bizde kalabilir.', os + 'top çoğunlukla bizde kalabilir.'], [-at, hc + 'pozisyon bulmakta zorlanabiliriz.', hc + 'az pozisyon bulabiliriz, bulduğumuzu atmalıyız.'], [-yen, sv + 'arkada biraz üstünüz.', sv + 'arkada üstünüz, yine de gol yiyebiliriz.']].sort((p, q) => q[0] - p[0])[0];
  return v < 4 ? 'Hatlar birbirine yakın, maçı ayrıntılar belirler.' : v < 9 ? m : c;
}
/* Bin maçın nedeni, tek cümle: o maçlarda sayılanlardan. ad, g, H: iki takımın adı, gücü, hatları. s: galibiyet, beraberlik, yenilgi. S: toplam şut, gol beklentisi, gol, kafa golü. n: maç sayısı */
function binNeden(ad, g, H, s, S, n) {
  const [sut, xg, gol, kafa] = ['sut', 'xg', 'gol', 'kafa'].map(k => S[k].map(v => v / n)), b1 = L => L.map(v => v.toFixed(1).replace('.', ',')).join('-'), f = (s[0] - s[2]) / n, say = `maç başına şutlar ${sut.map(kn_).join('-')}, gol beklentisi ${b1(xg)}`;
  if (Math.abs(f) < .06) return `İki takım denk: ${say}.`;
  const w = f > 0 ? 0 : 1, k = 1 - w, ters = g[k] - g[w] >= 2, bas = `${ters ? `Kâğıtta ${ad[k]} daha güçlü ama ` : ''}${ad[w]} `, kf = kafa[w] - kafa[k], U = H[w] && H[k] ? [[H[w][2] - H[k][0], `hücumu (${H[w][2]}) karşı savunmadan (${H[k][0]})`], [H[w][0] - H[k][2], `savunması (${H[w][0]}) karşı hücumdan (${H[k][2]})`], [H[w][1] - H[k][1], `orta sahası (${H[w][1]}) karşı orta sahadan (${H[k][1]})`]].sort((p, q) => q[0] - p[0])[0] : [0];
  if (xg[w] <= xg[k]) return `${bas}bulduğunu atıyor: gol beklentisi ${b1(xg)}, goller ${b1(gol)}.`;
  if (!ters && U[0] >= 4) return `${/\d$/.test(ad[w]) ? ad[w] + ' takımının' : M.ek(ad[w], 'in')} ${U[1]} üstün: ${say}.`;
  if (kf >= .12 && kf >= (gol[w] - gol[k]) * .45) return `${bas}havada üstün: maç başına kafa golleri ${b1(kafa)}.`;
  return `${bas}daha ${Math.log(sut[w] / sut[k]) >= Math.log(xg[w] / sut[w] / (xg[k] / sut[k])) ? 'çok şut çekiyor' : 'net fırsat buluyor'}: ${say}.`;
}
const D = { enHamle, hamleler, turNotu, etki, donemler, rapor, yorum, izle, sonuc, getiri, analiz, oda, gor, seyir, denge, hikaye, kabul: yrKabul, firsat, karar, agir, olan, hat, esles, binNeden };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.YARDIMCI = D;
})(typeof window !== 'undefined' ? window : globalThis);
