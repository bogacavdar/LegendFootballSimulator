'use strict';
/* Yardımcı antrenör. Maç öncesi raporu kadrolardan, maç içi notları maçta gerçekten olanlardan çıkarır, rastgele laf etmez.
   Plan öğütleri ölçüldü (araclar/plan_dene.js): zayıf takıma savunma + uzun pas + geride bekleme, güçlü takıma hücum yarıyor. */
(function (g) {
const M = g.MOTOR || require('./motor.js');
const saha = T => M.DIZ[T.diz].map((s, k) => { const o = (T.oyuncular || T.L)[T.ilk[k]]; return o && { o, s, v: o.ov * M.uyum(s.m, o) }; }).filter(Boolean);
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
      return { k: `${ad(o)} yerine ${ad(y)}`, m: [yor ? `${L[o].ad} yorgun, kondisyonu ${kn_(kd(o))}. Yerine ${L[y].ad} oynayabilir (${L[y].ov}, kondisyonu ${kn_(kd(y))}).` : `Yedekteki ${L[y].ad} (${kn_(r(y, k))}) bu yerde ${L[o].ad} (${kn_(r(o, k))}) yerine daha iyi.`], ad: `${ad(y)} oynasın`, y: Q[0].y }; }
    /* Söze yerinde olmayanla ya da yeni yerinde en çok güçlenenle başlanır, sonra boşalan yerler sırayla dolar */
    const b = Q.find(q => q.y) || Q.find(q => q.k2 >= 0 && q.f >= 2), sr = []; let x = b ? b.k2 >= 0 ? b.k2 : b.k : C.find(k => !sm.includes(en[k])) ?? C[0]; const ekle = k => { while (k >= 0 && C.includes(k) && !sr.includes(k)) { sr.push(k); k = sm.indexOf(en[k]); } }; ekle(x); C.forEach(ekle);
    const m = [sr.map((k, n) => { const i = en[k], v = sm.includes(i) ? 'geçsin' : 'girsin'; return n ? `${yere(S[k])} ${ad(i)} ${v}` : v === 'geçsin' ? `${ad(i)} ${yere(S[k])} ${v}` : `${bh(yere(S[k]))} ${ad(i)} ${v}`; }), ...cikan.map(i => `${ad(i)} yedek kalsın.`)];
    const nd = b && b.y ? `${L[b.i].ad} yerinde değil: asıl gücü ${L[b.i].ov}, orada ${kn_(r(b.i, b.k))}.` : yor ? `${L[cikan[0]].ad} yorgun, kondisyonu ${kn_(kd(cikan[0]))}.` : b ? `${L[b.i].ad} yeni yerinde daha iyi: şimdi ${kn_(r(b.i, b.k))}, orada ${kn_(r(b.i, b.k2))}.` : giren.length ? `Yedekteki ${L[giren[0]].ad} (${L[giren[0]].ov}) takımı güçlendirir.` : 'Böyle dizilirsek daha güçlüyüz.';
    return { k: b && b.y ? `${ad(b.i)} yanlış yerde` : yor ? `${ad(cikan[0])} yorgun` : b ? `${ad(b.i)} başka yerde daha iyi` : giren.length ? `${ad(giren[0])} oynamalı` : 'Daha iyi bir yerleşim var', nd, m, ad: 'Böyle diz', y: b && b.y }; });
  const C = Z.flatMap(z => z.C), h = C.length, uz = h > 4, yeni = sm.map((i, k) => C.includes(k) ? en[k] : i), g = x => kn_(M.guc(L, x, A.diz)), ilk = P.find(p => p.y) || P.find(p => p.nd) || P[0]; P.splice(P.indexOf(ilk), 1); P.unshift(ilk);
  return { k: yb.size > 1 ? `${yb.size} oyuncu yanlış yerde` : P.length === 1 || yb.size ? ilk.k : `Kadroda ${h} değişiklik`, n: yb.size || Z[0].kz >= 8 ? .5 : 3, ad: P.length > 1 ? 'Hepsini yap' : ilk.ad,
    m: uz ? [...ilk.nd ? [ilk.nd] : ilk.m, `${h} oyuncunun yeri değişecek, takım gücü ${g(sm)} yerine ${g(yeni)} olacak.`] : P.flatMap((p, n) => [...n || !p.nd ? [] : [p.nd], ...p.m]), yap: T => { if (T.diz === A.diz) T.ilk = T.ilk.map((i, k) => C.includes(k) ? en[k] : i); } };
}
/* Rakibin en tehlikeli oyuncusu neyiyle tehlikeli, onu kim karşılar */
function tehlike(b, a) {
  const y = enIyi(b.filter(q => q.s.x > 45), q => q.v); if (!y) return null; const o = y.o, st = a.filter(q => q.s.m === 'STP'), T = [[us(o, 'k') - 82, 'k'], [us(o, 'c') - 86, 'c'], [o.oz ? o.oz[0] - 86 : -9, 'h'], [us(o, 'u') - 86, 'u'], [us(o, 'f') - 88, 'f']].sort((p, q) => q[0] - p[0])[0];
  const ha = enIyi(st, q => us(q.o, 'k')), hz = enIyi(st, q => q.o.oz ? q.o.oz[0] : 0); let ek = '';
  if (T[0] > 0) ek = T[1] === 'k' ? ` Kafa toplarında çok güçlü.${ha ? ` Havada en iyi karşılığımız ${M.soy(ha.o.ad)}.` : ''}` : T[1] === 'c' ? ' Birebirde durdurmak zor, çalımla adam eksiltir.' : T[1] === 'h' ? ` Çok hızlı, arkaya atılan toplara koşar.${hz ? ` En hızlı stoperimiz ${M.soy(hz.o.ad)}.` : ''}` : T[1] === 'u' ? ' Uzaktan iyi vurur, ceza sahası önünde boş kalmasın.' : ' Frikikte tehlikeli, kaleye yakın faul yapmayalım.';
  const L = b.filter(q => q.s.x > 45).map(q => q.v).sort((p, q) => q - p); return { m: `En tehlikeli oyuncuları ${o.ad} (${y.s.m} ${o.ov}).${ek}`, o, fark: L[0] - (L[1] ?? L[0]) };
}
/* Dönen: S: en çok üç öğüt, H: S ve arkasından rakip hakkında bilgi satırları. k: tek satırlık özet, m: açıklama (cümle ya da cümleler), n: önem sırası, O: dokunduğu taktik ayarları.
   İki öğüt aynı ayara başka şey diyemez, önemli olan kalır.
   Öğütler: [{ m: cümle, ad: düğme yazısı, yap: taktiği değiştiren iş }]. bil: { sira, puan, form, gol } ligdeki durumu.
   Taktik öğütleri ölçüldü: hava üstünlüğünde uzun pas maç başına +0,26 puan (araclar/ogut_dene.js). */
function rapor(A, B, bil, kariyer) {
  const a = saha(A), b = saha(B), S = [], gA = M.guc(A.oyuncular, A.ilk, A.diz), gB = M.guc(B.oyuncular, B.ilk, B.diz), f = gA - gB, fy = Math.abs(Math.round(gA) - Math.round(gB)), say = f => bil.form.filter(x => x === f).length;
  if (bil && bil.form.length > 2) { const g = say('G'), m = say('M'), n = bil.form.length; S.push({ m: `Ligde ${bil.sira}. sıradalar. Son ${n} maçta ${g ? g + ' galibiyet' : 'galibiyetleri yok'}${m ? `, ${m} yenilgi` : g ? ', yenilgileri yok' : ''}.${bil.gol ? ` En golcüleri ${bil.gol.ad}, ${bil.gol.g} gol.` : ''}` }); }
  const dv = kariyer && f > M.DUVAR.es + 1 ? M.zayif(B.oyuncular, B.ilk, B.diz) : 0, hc = B.huy && B.huy !== 'denge' && globalThis.KARIYER ? KARIYER.HUY[B.huy] : null, acik = hc && ['hucum', 'pres', 'kumar'].includes(B.huy);
  if (hc && !(dv && acik)) S.push({ m: `Hocaları ${hc[0]}. ${hc[1]}` });
  const th = tehlike(b, a); if (th) { const i = (B.oyuncular || B.L).indexOf(th.o); S.push({ m: th.m + (th.fark >= 5 && A.mark !== i ? ' Yanından adam ayırmayalım, ötekilere biraz boşluk kalır.' : ''), ...(th.fark >= 5 && A.mark !== i ? { k: `${M.soy(th.o.ad)} en büyük tehlike`, n: 5, ad: 'Yakından tut', yap: T => { T.mark = i; } } : {}) }); }
  const PLAN = f >= 5 ? { anlayis: 1 } : f <= -5 ? { anlayis: -1, pas: 2, pres: 0 } : null;
  if (A.tz && A.tz.s === M.imza(A) && A.tz.n >= 4) { const A2 = PLAN && M.imza({ ...A, ...PLAN }) !== M.imza(A) ? [PLAN, f > 0 ? 'Hücumcu oyna' : 'Bu planı kur'] : PLAN ? [{ anlayis: A.anlayis, pas: f > 0 ? A.pas === 1 ? 0 : 1 : A.pas === 2 ? 1 : 2, pres: f > 0 ? A.pres === 2 ? 1 : 2 : A.pres === 0 ? 1 : 0 }, 'Pası ve presi değiştir'] : A.anlayis > 0 ? [{ anlayis: 0, pres: 2 }, 'Dengeli oyna, presi artır'] : A.anlayis < 0 ? [{ anlayis: 0, pas: 0, pres: 2 }, 'Kısa pas, yüksek pres'] : [{ anlayis: A.anlayis, pas: A.pas === 1 ? 0 : 1, pres: A.pres === 2 ? 1 : 2, terc: 0 }, 'Oyunu değiştir'];
    S.push({ m: `${A.tz.n} maçtır aynı oyunu oynuyoruz. ${A.tz.n > 4 ? 'Rakipler ezberledi, hazırlıklı geliyorlar.' : 'Bir maç daha oynarsak rakipler ezberleyecek.'}`, k: A.tz.n > 4 ? 'Oyunumuz ezberlendi' : 'Oyunumuz ezberlenmek üzere', n: 2, O: A2[0], ad: A2[1], yap: T => Object.assign(T, A2[0]) }); }
  // yorgun yıldız: kararı menajer verir
  const yildiz = a.slice().sort((p, q) => q.o.ov - p.o.ov).slice(0, 4).filter(q => (q.o.kond0 ?? 100) < 80 && !(A.oynar || {})[q.o.asil ?? q.o.ad]).sort((p, q) => p.o.kond0 - q.o.kond0)[0], sorulan = yildiz && yildiz.o, dinle = [];
  /* Hafta içi kupa maçı varsa soru tek oyuncu için değil, yorgunların hepsi için sorulur */
  if (bil && bil.kupa) { const dolu = new Set(A.ilk); a.filter(q => q.s.m !== 'KL' && (q.o.kond0 ?? 100) < 86 && !(A.oynar || {})[q.o.asil ?? q.o.ad]).sort((p, q) => p.o.kond0 - q.o.kond0).forEach(q => { if (dinle.length > 2) return; const y = enIyi(A.oyuncular.map((o, i) => ({ o, i })).filter(z => !dolu.has(z.i) && M.uyum(q.s.m, z.o) >= .9), z => deg(z.o, q.s.m)); if (y && (y.o.kond0 ?? 100) > q.o.kond0) { dolu.add(y.i); dinle.push({ o: q.o, k: M.DIZ[A.diz].indexOf(q.s), i: y.i }); } }); }
  if (dinle.length > 1) S.push({ soru: 1, k: `Hafta içi kupa var, ${dinle.length} kişi yorgun`, n: 1, m: [`Hafta içi ${bil.kupa} maçı var.`, `Yorgunlar: ${dinle.map(x => `${x.o.ad} (${kn_(x.o.kond0)})`).join(', ')}.`, 'Dinlenirlerse o maça taze çıkarlar ama bugün daha zayıf bir takımla oynarız.'], ad: 'Dinlensinler', yap: T => { T.ilk = T.ilk.slice(); T.dinlen = { ...T.dinlen }; dinle.forEach(x => { T.ilk[x.k] = x.i; T.dinlen[x.o.asil ?? x.o.ad] = 1; }); }, ad2: 'Oynasınlar', yap2: T => { T.oynar = { ...T.oynar }; dinle.forEach(x => { T.oynar[x.o.asil ?? x.o.ad] = 1; }); } });
  else if (yildiz) { const k = M.DIZ[A.diz].indexOf(yildiz.s), ys = enIyi(A.oyuncular.map((o, i) => ({ o, i })).filter(q => !A.ilk.includes(q.i) && M.uyum(yildiz.s.m, q.o) >= .9), q => deg(q.o, yildiz.s.m));
    if (ys) S.push({ soru: 1, k: `${M.soy(sorulan.ad)} yorgun`, n: 1, m: `${sorulan.ad} (${sorulan.ov}) yorgun, kondisyonu ${kn_(sorulan.kond0)}. Oynarsa maçın sonuna doğru düşer, sakatlanması da kolaylaşır. Yerine ${ys.o.ad} (${ys.o.ov}) var.`, ad: 'Dinlensin', yap: T => { T.ilk = T.ilk.slice(); T.ilk[k] = ys.i; T.dinlen = { ...T.dinlen, [sorulan.asil ?? sorulan.ad]: 1 }; }, ad2: 'Oynasın', yap2: T => { T.oynar = { ...T.oynar, [sorulan.asil ?? sorulan.ad]: 1 }; } }); }
  /* Aynı dizilişte daha iyi bir yerleşim varsa tek öğütte söylenir. Kararı menajere sorulan ya da "oynasın" dediği yorgunlar kadrodan çıkarılmaz */
  const kal = new Set(A.ilk.filter(i => { const o = A.oyuncular[i]; return o && (o === sorulan || dinle.length > 1 && dinle.some(x => x.o === o) || (A.oynar || {})[o.asil ?? o.ad]); })), DZ = duzelt(A, kal); if (DZ.length) S.push(yerOgut(A, DZ));
  /* Zayıf rakip kapanır: açacak yön kadrolarından okunur */
  if (dv) S.push({ k: dv === 2 ? 'Kapanacaklar, göbekleri zayıf' : dv > 0 ? 'Kapanacaklar, sol tarafları zayıf' : 'Kapanacaklar, sağ tarafları zayıf', n: 4, O: { yon: dv }, m: [acik ? `Normalde ${hc[0]} oynuyorlar ama güç farkı yüzünden bugün geride bekleyecekler.` : 'Kapanacaklar, iyi oynamak yetmeyebilir.', `En zayıf yerleri ${dv === 2 ? 'göbekleri' : dv > 0 ? 'sol tarafları' : 'sağ tarafları'}, ${dv === 2 ? 'ortadan' : dv > 0 ? 'sağdan' : 'soldan'} yüklenelim.`], ...(A.yon === dv ? {} : { ad: dv === 2 ? 'Ortadan yüklen' : dv > 0 ? 'Sağdan yüklen' : 'Soldan yüklen', yap: T => { T.yon = dv; } }) });
  const bk = b.filter(q => q.s.m === 'BEK').sort((p, q) => p.v - q.v), kn = a.filter(q => q.s.m === 'KNT');
  if (!dv && bk.length === 2 && bk[1].v - bk[0].v >= 3) { const sol = bk[0].s.y > 50, bz = kn.find(q => sol ? q.s.y < 50 : q.s.y > 50), ot = kn.find(q => q !== bz), deg_ = bz && ot && ot.v - bz.v >= 2 && ot.v > bk[0].v;
    /* karşısındaki adamımız ondan güçlü değilse orası zayıf yer sayılmaz */
    if (deg_ || !bz || bz.v > bk[0].v) S.push({ m: `Zayıf yerleri ${sol ? 'sağ' : 'sol'} bekleri ${bk[0].o.ad} (${kn_(bk[0].v)}).${deg_ ? ` En iyi kanadın ${M.soy(ot.o.ad)} öbür tarafta oynuyor.` : bz ? ` Karşısında ${M.soy(bz.o.ad)} (${kn_(bz.v)}) var, oradan gelmeliyiz.` : ' O taraftan gelirsek boşluk buluruz.'}`, ...(!deg_ && bk[1].v - bk[0].v >= 6 && A.yon !== (sol ? -1 : 1) ? { k: sol ? 'Sağ bekleri zayıf' : 'Sol bekleri zayıf', n: 6, O: { yon: sol ? -1 : 1 }, ad: sol ? 'Soldan yüklen' : 'Sağdan yüklen', yap: T => { T.yon = sol ? -1 : 1; } } : {}), ...(deg_ ? { k: 'En iyi kanadın ters tarafta', n: 6, ad: 'Kanatları değiştir', yap: T => { const p = A.oyuncular.indexOf(bz.o), q = A.oyuncular.indexOf(ot.o), i = T.ilk.indexOf(p), j = T.ilk.indexOf(q); if (i >= 0 && j >= 0) { T.ilk = T.ilk.slice(); T.ilk[i] = q; T.ilk[j] = p; } } } : {}) }); }
  const sf = enIyi(a.filter(q => q.s.m === 'SF'), q => us(q.o, 'k')), rs = b.filter(q => q.s.m === 'STP'), rk = rs.reduce((t, q) => t + us(q.o, 'k'), 0) / (rs.length || 1);
  const hava = sf && rs.length && us(sf.o, 'k') - rk >= 10, ayar = (O, m, ad, k, n) => S.push({ m, k, n, O, ...(Object.keys(O).every(k => A[k] === O[k]) ? {} : { ad, yap: T => Object.assign(T, O) }) });
  if (hava && f > -5) ayar({ pas: 2, terc: 1 }, `${sf.o.ad} havada stoperlerinden çok üstün. Uzun oynayıp orta yaparsak gol buluruz.`, 'Uzun oyna', `${M.soy(sf.o.ad)} havada üstün`, 5);
  if (f >= 5) ayar(PLAN, dv ? [`Kâğıt üstünde ${fy} güç üstünüz.`, 'Üzerlerine gidelim, erken gol onları açılmak zorunda bırakır.'] : `Kâğıt üstünde ${fy} güç üstünüz. Üzerlerine gidelim, kalitemiz açık oyunda daha çok fark eder.`, 'Hücumcu oyna', 'Güçlü taraf biziz', 3.5);
  else if (f <= -5) ayar(PLAN, `Bizden ${fy} güç yukarıdalar. En iyi şansımız geride beklemek ve uzun topla çıkmak.`, 'Bu planı kur', 'Güçlü taraf onlar', 2.5);
  { const kr = T => { const L = T.ilk.slice(1).map(i => T.oyuncular[i]).filter(Boolean); return L.reduce((t, o) => t + (o.kond0 ?? 100), 0) / (L.length || 1); }, kb = kr(B); if (kb < 87 && kr(A) - kb > -4) ayar(f >= 5 ? { pres: 2, pas: 0 } : { pres: 2, pas: 0, anlayis: Math.min(0, A.anlayis) }, `Rakip hafta içinde oynadı, ortalama kondisyonları ${kn_(kb)}. Yüksek pres yorgun takımı hataya zorlar.`, 'Presle bas', 'Rakip yorgun', 4.5); }
  if (Math.abs(f) < 5 && !S.some(s => s.O && 'anlayis' in s.O)) S.push({ m: 'Güçler yakın. Dengeli başla, gidişe göre değiştir.' });
  const fr = enIyi(b, q => us(q.o, 'f')); if (A.sert === 2 && fr && us(fr.o, 'f') >= 85) ayar({ sert: 1 }, `Çok sert oynuyoruz ama ${fr.o.ad} iyi frikik kullanıyor.`, 'Sertliği düşür', `${M.soy(fr.o.ad)} frikikte tehlikeli`, 6);
  if (A.pres === 2) { const h = enIyi(b.filter(q => q.s.x > 60 && q.o.oz), q => q.o.oz[0]), st = a.filter(q => q.s.m === 'STP' && q.o.oz), hv = st.reduce((t, q) => t + q.o.oz[0], 0) / (st.length || 1); if (h && st.length && h.o.oz[0] - hv >= 18) ayar({ pres: 1 }, `Yüksek presle arkamız boş kalıyor. ${h.o.ad} stoperlerimizden çok daha hızlı.`, 'Presi düşür', 'Presin arkası boş', 4); }
  /* Düğmeli olanlar önem sırasına girer. Önce konuşulmuş bir ayara başka şey diyen ya da yeni bir şey demeyen öğüt atılır */
  const al = {}, is = S.filter(s => s.yap || s.O).sort((p, q) => p.n - q.n).filter(s => { if (!s.O) return true; const K = Object.keys(s.O); if (K.some(k => k in al && al[k] !== s.O[k]) || K.every(k => k in al)) return false; const yn = al.yon ?? s.O.yon ?? A.yon, tr = al.terc ?? s.O.terc ?? A.terc; if (tr === 1 && yn === 2 && ('yon' in s.O || 'terc' in s.O)) return false;   /* göbekten yüklenirken orta açılmaz: iki öğüt tek plana hizmet eder */
    Object.assign(al, s.O); return true; }), ust = is.filter(s => s.yap).slice(0, 3);
  const yz = a.find(q => M.uyum(q.s.m, q.o) < .9);
  return { S: ust, H: [...ust, ...S.filter(s => !s.yap && !s.O || is.includes(s) && !ust.includes(s))], bos: yz ? `${yz.o.ad} yerinde değil ama bu dizilişte elimizde daha iyisi yok.` : 'Değiştirecek bir şey görmüyorum, bu kadro hazır.' };
}
/* Taktiğin sahada ne getirdiği: maçta sayılanlardan kısa satırlar. hep: seçim yoksa atakların dağılımı da yazılır */
function sonuc(mac, t = 0, hep = true) {
  const T = mac.tk[t], R = mac.tk[1 - t], c = T.tac, S = [], n = v => v || 'hiç', YN = { '-1': [0, 'Soldan'], 2: [1, 'Ortadan'], 1: [2, 'Sağdan'] }[T.yon];
  /* Maçın ortasında istenen bir şeyin sayıları istendiği andan başlar */
  const beri = (k, a, v) => { const d = t ? null : (mac.degL || []).filter(d => d.L.some(q => q[0] === k)).pop(); return d ? [v.map((x, i) => x - d.s[a][i]), `${d.dk}. dakikadan beri `] : [v, '']; };
  if (YN) { const [H, br] = beri('yon', 'h', c.h), h = H[YN[0]], s = beri('yon', 's', c.s)[0][YN[0]], y = br ? YN[1].toLocaleLowerCase('tr') : YN[1]; S.push(`${br}${y}: ${h} atak, ${s ? s + ' şut' : 'şut yok'}.${h >= 5 && !s ? ' Oradan sonuç alamıyoruz.' : ''}`); }
  if (T.terc === 1) { const b = Object.entries(c.ob).sort((p, q) => q[1] - p[1])[0], [o, br] = beri('terc', 'o', c.o); S.push(`${br}${br ? 'orta' : 'Orta'}: ${!o[0] ? 'henüz yok' : `${o[0]} kez denendi, ${o[1] ? `${o[1]} tanesi bizimkilere ulaştı` : 'hiçbiri bizimkilere ulaşmadı'}`}${!br && b && b[1] > 1 ? `, ${b[1]} kez ${M.soy(T.L[b[0]].ad)}` : ''}.`); }
  if (T.terc === 2) { const [a, br] = beri('terc', 'p', c.a); S.push(`${br}${br ? 'savunmanın' : 'Savunmanın'} arkasına ${a[0]} pas denendi${a[0] ? a[1] ? `, ${a[1]} tanesi adamını buldu` : ', hiçbiri adamını bulmadı' : ''}.`); }
  if (T.mark >= 0 && R.L[T.mark]) { const m = c.mi === T.mark ? c.m : [0, 0, 0], k = mac.markci(T); S.push(`Markaj: ${R.L[T.mark].kisa}${k ? `, tutan ${k.kisa}` : ''}`+ `. ${m[0] ? `Önde ona ${m[0]} pas atıldı, ${m[1] ? `${m[1]} tanesi kesildi` : 'hiçbiri kesilmedi'}.` : 'Önde ona hiç pas atılmadı.'} ${m[2] ? `Yine de ${m[2]} şut çekti` : 'Şut çekemedi'}.`); }
  if (hep) S.push(`Ataklarımız: soldan ${c.h[0]}, ortadan ${c.h[1]}, sağdan ${c.h[2]}. Rakip: soldan ${R.tac.h[0]}, ortadan ${R.tac.h[1]}, sağdan ${R.tac.h[2]}.`);
  return S;
}
/* Sayıların yorumu: tek cümle ve gerekirse tek dokunuşluk değişiklik */
function yorum(mac, t = 0) {
  const T = mac.tk[t], R = mac.tk[1 - t], c = T.tac, YN = [[-1, 'Sol taraf'], [2, 'Orta'], [1, 'Sağ taraf']], or = c.h.map((h, i) => [h, c.s[i], i]), iy = or.filter(q => q[0] >= 4 && q[1] >= 2).sort((p, q) => q[1] / q[0] - p[1] / p[0])[0];
  if (T.terc === 1 && c.o[0] >= 6 && c.o[1] / c.o[0] < .25) return { m: `${c.o[0]} ortadan yalnızca ${c.o[1]} tanesi yerini buldu. Yerden oynamak daha iyi olur.`, ad: 'Yerden oyna', yap: () => { T.terc = 0; } };
  if (T.terc === 2 && c.a[0] >= 6 && c.a[1] / c.a[0] < .3) return { m: `${c.a[0]} ara pasının ${c.a[1]} tanesi tuttu. Savunmaları hazırlıklı, sabırlı oynayalım.`, ad: 'Karışık oyna', yap: () => { T.terc = 0; } };
  if (T.yon && iy) { const k = { '-1': 0, 2: 1, 1: 2 }[T.yon], s = c.s[k] / Math.max(1, c.h[k]); if (iy[2] !== k && iy[1] / iy[0] > s + .2) return { m: `${YN[iy[2]][1]} daha verimli: ${iy[0]} atakta ${iy[1]} şut. Oraya dönelim.`, ad: 'Oraya yüklen', yap: () => { T.yon = YN[iy[2]][0]; } }; if (c.h[k] >= 5 && s >= .4) return { m: `${YN[k][1]} işliyor: ${c.h[k]} atakta ${c.s[k]} şut. Böyle devam.` }; }
  if (!T.yon && iy && iy[1] / iy[0] >= .5 && iy[1] >= 3) return { m: `${YN[iy[2]][1]} çok verimli: ${iy[0]} atakta ${iy[1]} şut. Oraya yüklenebiliriz.`, ad: 'Oraya yüklen', yap: () => { T.yon = YN[iy[2]][0]; } };
  if (T.pas && T.ist.sut >= 7 && T.ist.xg / T.ist.sut < .07) return { m: `${T.ist.sut} şut çektik, çoğu zor yerden. Kısa pasla kaleye yaklaşırsak daha iyi vururuz.`, ad: 'Kısa pasla oyna', yap: () => { T.pas = 0; } };
  if (R.yor > 22 && R.yor - T.yor > 4 && T.pres < 2) return { m: 'Rakip bizden daha yorgun. Presi artırırsak hata yaparlar.', ad: 'Presi artır', yap: () => { T.pres = 2; } };
  const rs = R.tac.h.map((h, i) => [h, i]).sort((p, q) => q[0] - p[0])[0], s = T.ist.sut - R.ist.sut; if (rs[0] >= 6 && rs[0] >= .55 * R.tac.h.reduce((p, q) => p + q, 0)) return { m: `Rakip en çok ${['solundan', 'ortadan', 'sağından'][rs[1]]} geliyor: ${rs[0]} atak.` };
  const sf_ = T.gol - R.gol; if (sf_ <= -2) return { m: `${R.gol}-${T.gol} gerideyiz${s >= 4 ? ', oyun bizde ama bu yetmiyor' : ''}. Risk almadan bu maç dönmez.`, ...(T.anlayis < 1 ? { ad: 'Hücuma çık', yap: () => { T.anlayis = 1; } } : {}) }; if (sf_ >= 2) return { m: `${T.gol}-${R.gol} öndeyiz, maç bizim elimizde. Topu dolaştırıp yorulmayalım.` };
  return { m: s >= 4 ? (sf_ > 0 ? 'Öndeyiz ve oyun bizde. Böyle devam.' : 'Oyun bizde, sabırlı olursak gol gelir.') : s <= -4 ? `Rakip daha çok şut çekiyor, ${R.ist.sut}-${T.ist.sut}. ${T.anlayis > -1 ? 'Biraz daha kapanalım.' : 'Zaten geride bekliyoruz, topu kazanınca acele etmeyelim.'}` : sf_ < 0 ? 'Bir gol gerideyiz ama oyunda kopukluk yok, eşitlik gelebilir.' : sf_ > 0 ? 'Bir gol öndeyiz, rakip hâlâ maçın içinde.' : 'Oyun başa baş gidiyor, taktiğin ne iyi ne kötü.', ...(s <= -4 && T.anlayis > -1 ? { ad: 'Biraz kapan', yap: () => { T.anlayis--; } } : {}) };
}
/* Maç içindeki değişiklikler ve karşılığı. Her değişiklikte sayıların o anki hali saklanır; öncesi ve sonrası bunların farkıdır.
   mac.tkS: son bilinen taktik ve sayılar. mac.degL: [{ dk, da: oyun dururken yapıldıysa ne zaman, L: [[anahtar, cümle, yeni, eski]], s: değişiklik anı, o: önceki değişiklik anı }]
   mac.tkD: taktiğin sürdüğü dönemler [{ ...sayılar, b: başladığı dakika }], ilki maçın başı. mac.degO: bakılmış olay sayısı */
const TKA = ['anlayis', 'pas', 'pres', 'yon', 'terc', 'diz', 'sert', 'mark'];
const kisi = mac => mac.tk.map(t => mac.sahadakiler(t).length), dkS = mac => [0, 45, 90, 105, 120][mac.faz], dkN = mac => Math.min(Math.floor(mac.sn / 60) + 1, dkS(mac));
const anlik = mac => { const [T, R] = mac.tk, i = t => ({ sut: t.ist.sut, pas: t.ist.pas, ok: t.ist.pasOk, xg: t.ist.xg, gol: t.gol }); const kd = t => { const L = mac.sahadakiler(t); return L.reduce((s, q) => s + q[0].kond, 0) / (L.length || 1); }; return { n: kisi(mac), ra: R.anlayis, rh: R.tac.h.slice(), k: [kd(T), kd(R)], sn: mac.sn, t: TKA.map(a => T[a] || 0), a: i(T), r: i(R), h: T.tac.h.slice(), s: T.tac.s.slice(), o: T.tac.o.slice(), p: T.tac.a.slice() }; };
const TKC = { anlayis: v => v > 0 ? 'Hücuma geçtin' : v < 0 ? 'Geri çekildin' : 'Dengeli oyuna döndün', pas: v => ['Kısa pasa geçtin', 'Karışık paslara döndün', 'Uzun topa geçtin'][v], pres: v => ['Presi bıraktın', 'Presi orta sahada kurdun', 'Önde basmaya başladın'][v], yon: v => ({ '-1': 'Soldan yüklendin', 1: 'Sağdan yüklendin', 2: 'Ortadan yüklendin' })[v] || 'Her yandan gelmeye döndün', terc: v => ['Karışık hücuma döndün', 'Ortalara ağırlık verdin', 'Ara paslarına ağırlık verdin'][v],
  diz: v => `${v} dizilişine geçtin`, sert: v => ['Temiz oynamaya geçtin', 'Müdahalede normale döndün', 'Sert oynamaya geçtin'][v], mark: (v, mac) => v >= 0 ? `${mac.tk[1].L[v].kisa} yakın markaja alındı` : 'Yakın markajı bıraktın' };
const DURDU = { '2-2700': 'Devre arasında', '3-5400': 'Uzatmadan önce', '4-6300': 'Uzatmanın arasında' };
function degisim(mac) {
  const y = anlik(mac), e = mac.tkS || y, D_ = mac.degL ||= [], O = mac.olay.slice(mac.degO ?? mac.olay.length).filter(o => o.tur === 'degisiklik' && o.t === 0), DN = mac.tkD ||= [{ ...e, b: 1 }];
  /* Eski kayıtta olmayan ayar ve oyundan çıktığı için düşen markaj değişiklik sayılmaz */
  let L = TKA.map((a, i) => e.t[i] === undefined || y.t[i] === e.t[i] || a === 'mark' && y.t[i] < 0 && (mac.tk[1].L[e.t[i]] || {}).cikti ? null : [a, TKC[a](y.t[i], mac), y.t[i], e.t[i]]).filter(Boolean); mac.degO = mac.olay.length; mac.tkS = y;
  const oy = O.map(o => ['oyn', o.cikan ? `${o.cikan.kisa} yerine ${o.o.kisa} girdi` : `${o.o.kisa} girdi`, o.o.i]), son = D_[D_.length - 1], dn = DN[DN.length - 1];
  if (y.sn - (mac.durum ? mac.durum.dk * 60 : 0) < 60) { DN[0] = { ...y, b: DN[0].b }; L = []; }   // ilk düdükten önceki taktik seçimi değişiklik sayılmaz
  else if (L.length) { if (DN.length > 1 && dn.fz === mac.faz && y.sn - dn.sn < 240) dn.t = y.t; else DN.push({ ...y, b: dkN(mac), fz: mac.faz }); }
  if (!L.length && !oy.length) return;
  if (son && son.fz === mac.faz && y.sn - son.s.sn < 240) {   // art arda yapılan değişiklikler tek hamledir, eski haline dönen ayar silinir
    son.L = [...son.L.filter(q => q[0] === 'oyn' || !L.some(z => z[0] === q[0])), ...L.map(z => { const q = son.L.find(p => p[0] === z[0]); return q ? [z[0], z[1], z[2], q[3]] : z; }), ...oy].filter(q => q[0] === 'oyn' || q[3] === undefined || q[2] !== q[3]); if (!son.L.length) D_.pop(); return; }
  D_.push({ dk: mac.dakikaYazi(), da: DURDU[mac.faz + '-' + y.sn] || '', fz: mac.faz, L: [...L, ...oy], s: y, o: son ? son.s : null });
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
  const D_ = mac.degL || [], simdi = anlik(mac), bos = (mac.tkD || [])[0] || { sn: (mac.durum ? mac.durum.dk : 0) * 60, a: {}, r: {}, h: [0, 0, 0], s: [0, 0, 0], o: [0, 0], p: [0, 0] }, f = (x, y, k, q) => (y[k][q] || 0) - (x[k][q] || 0), yz = v => '%' + Math.round(v * 100), n1 = v => v.toFixed(1).replace('.', ','), ayni = a => x => x.L.some(q => q[0] === a);
  return D_.map((d, n) => { const S = [], tk = d.L.filter(q => q[0] !== 'oyn'), C = { dk: d.dk, da: d.da || '', ad: d.L.map(q => q[1]), m: S }; let sut = false, ilk = null, kisa = 0;
    for (const q of d.L) if (q[0] === 'oyn') { const o = mac.tk[0].L[q[2]]; if (o && o.dk >= 5) S.push(`${o.kisa}: ${o.dk} dakika, not ${n1(o.not)}.`); }
    for (const [a, , v] of tk.slice(0, D_.length > 3 ? 1 : 2)) {
      const once = D_.slice(0, n).reverse().find(ayni(a)), sonra = D_.slice(n + 1).find(ayni(a)), A = once ? once.s : bos, B = d.s, E = sonra ? sonra.s : simdi, d1 = (B.sn - A.sn) / 60, d2 = (E.sn - B.sn) / 60, on = d1 >= 10; if (d2 < 10) { kisa ||= sonra || mac.bitti ? 1 : 2; continue; } ilk ||= [B, E];
      const isb = k => [f(A, B, k, 'ok') / (f(A, B, k, 'pas') || 1), f(B, E, k, 'ok') / (f(B, E, k, 'pas') || 1)], hiz = k => [f(A, B, k, 'sut') / d1 * 15, f(B, E, k, 'sut') / d2 * 15];
      if (a === 'pas') { const [x, y] = isb('a'); S.push(on ? `İsabetli pasımız ${yz(x)} idi, ${yz(y)} oldu.` : `İsabetli pasımız ${yz(y)}.`); }
      else if (a === 'pres') { const [x, y] = isb('r'); S.push(on ? `Rakibin isabetli pası ${yz(x)} idi, ${yz(y)} oldu.` : `Rakibin isabetli pası ${yz(y)}.`); }
      else if (a === 'yon' && v) { const i = { '-1': 0, 2: 1, 1: 2 }[v], pay = (X, Y) => (Y.h[i] - X.h[i]) / (Y.h.reduce((t, z) => t + z, 0) - X.h.reduce((t, z) => t + z, 0) || 1), s = E.s[i] - B.s[i]; S.push(`Ataklarımızın ${yz(pay(B, E))} kadarı oradan geldi${on ? `, önce ${yz(pay(A, B))} idi` : ''}.`, s ? `${s} şut çıktı.` : 'Şut çıkmadı.'); }
      else if (a === 'terc' && v) { const k = v === 1 ? 'o' : 'p', y = E[k][0] - B[k][0], z = E[k][1] - B[k][1]; S.push(y ? `${y} ${v === 1 ? 'orta' : 'ara pası'} denedik, ${z ? `${z} tanesi yerini buldu` : 'hiçbiri yerini bulmadı'}.` : `Hiç ${v === 1 ? 'orta' : 'ara pası'} deneyemedik.`); }
      else if (!sut) { const [x, y] = hiz('a'), [p, q] = hiz('r'); sut = true; S.push(...on ? [`Çeyrek saatte şutumuz ${n1(x)} idi, ${n1(y)} oldu.`, `Rakibinki ${n1(p)} idi, ${n1(q)} oldu.`] : [`Çeyrek saatte şutumuz ${n1(y)}, rakibinki ${n1(q)}.`]); } }
    if (ilk) { const g = f(...ilk, 'a', 'gol'), y = f(...ilk, 'r', 'gol'); S.push(g || y ? `O dönemde skor ${g}-${y}.` : 'O dönemde gol olmadı.'); }
    else if (kisa) S.push(kisa === 1 ? 'Kısa sürdü, etkisi görülmedi.' : 'Karşılığını görmek için henüz erken.');
    return C; });
}
/* Son önemli değişiklik neden tuttu ya da tutmadı: önceki ve sonraki dönemin sayıları karşılaştırılır. { b: başlık, m: cümleler, o: öneri } */
function neden(mac) {
  /* Yalnızca taktik: oyuncu değişikliği kendi süresi ve notuyla yazılır, oyunun dengesi ona bağlanmaz */
  const D_ = (mac.degL || []).map(d => ({ ...d, L: d.L.filter(q => q[0] !== 'oyn') })).filter(d => d.L.length), simdi = anlik(mac), bos = (mac.tkD || [])[0] || { sn: (mac.durum ? mac.durum.dk : 0) * 60, a: {}, r: {}, rh: [0, 0, 0] }; D_.forEach((d, i) => { d.o = i ? D_[i - 1].s : null; });
  const ne = d => d.da ? `${d.da}: ${d.L[0][1]}.` : `${d.dk}. dakika: ${d.L[0][1]}.`;
  for (let n = D_.length - 1; n >= 0; n--) {
    const d = D_[n], A = d.o || bos, B = d.s, E = D_[n + 1] ? D_[n + 1].s : simdi, d1 = (B.sn - A.sn) / 60, d2 = (E.sn - B.sn) / 60; if (d1 < 10 || d2 < 12 || !B.k) continue;
    const f = (X, Y, k, q) => (Y[k][q] || 0) - (X[k][q] || 0), hz = (X, Y, k, dk) => f(X, Y, k, 'sut') / dk * 15, is = (X, Y, k) => f(X, Y, k, 'ok') / (f(X, Y, k, 'pas') || 1), or = (X, Y) => { const t = Y.rh.map((v, i) => v - ((X.rh || [])[i] || 0)); return [t[1], t[1] / (t[0] + t[1] + t[2] || 1)]; };
    const fr = hz(B, E, 'a', d2) - hz(B, E, 'r', d2) - hz(A, B, 'a', d1) + hz(A, B, 'r', d1), iyi = fr >= .6, kotu = fr <= -.6, L = Object.fromEntries(d.L.map(q => [q[0], q[2]])), v = k => k in L, ri = is(B, E, 'r') - is(A, B, 'r'), bi = is(B, E, 'a') - is(A, B, 'a'), [on, op] = or(B, E), op1 = or(A, B)[1], gA = f(B, E, 'a', 'gol'), gR = f(B, E, 'r', 'gol'), son_ = mac.tk[0].gol - mac.tk[1].gol; let m, o = null;
    /* Kırmızı kart her şeyin önünde gelir: ondan sonraki sayıları değişikliğe yazmak yanlış olur */
    const kr = i => { const k = B.n && E.n && E.n[i] < B.n[i] ? (mac.olay.filter(q => q.tur === 'kirmizi' && q.t === i).pop() || {}).dk : null; return k && parseInt(k) <= dkS(mac) - 10 ? k : null; }, k0 = kr(0), k1 = kr(1);
    if (k0) return { b: 'Değişiklik ne getirdi?', m: [ne(d), `${k0}. dakikada eksik kaldık, bundan sonrası başka bir maçtı.`, iyi ? 'Buna rağmen rakipten daha iyi oynadık.' : kotu ? 'Rakibin şutları o andan sonra arttı.' : 'Buna rağmen oyunun dengesi bozulmadı.'], o: 'Eksik kalınca önce boşalan yeri kapatıp geri çekilelim.' };
    if (k1) return { b: 'Değişiklik ne getirdi?', m: [ne(d), `${k1}. dakikada rakip eksik kaldı.`, iyi ? 'Üstünlüğümüzün çoğu oradan geldi.' : 'Bir kişi fazlayla daha iyisini yapmalıydık.'], o: iyi ? null : 'Rakip eksikken topu kanatlara açıp onları koşturalım.' };
    if (iyi) m = L.pres === 2 && ri <= -.03 ? 'Baskı altında pas yapamadılar, topu daha önde kazandık.' : E.k[1] < E.k[0] - 3 ? 'Rakip bizden önce yoruldu, son bölümde ayakta kalan bizdik.' : L.anlayis > 0 ? gA > gR ? 'Kaleye daha çok adamla gittik ve karşılığını aldık.' : 'Kaleye daha çok adamla gittik, daha çok şut çektik.' : L.anlayis < 0 ? 'Araları kapattık, rakip vuracak yer bulamadı.' : L.yon ? 'O tarafta boş yer vardı, doğru yere yüklendik.' : L.pas === 0 && bi > 0 ? 'Topu yerde tutunca kaleye daha rahat yaklaştık.' : 'Şutların dengesi bizim tarafa döndü.';
    else if (kotu) {
      if (L.anlayis > 0 && op >= op1 + .12 && on > 2) { m = `Öne çıkınca orta saha boşaldı, rakip ${on} atağını ortadan yaptı.`; o = 'Hücuma çıkarken orta sahada topu kesecek birini bırakalım.'; }
      else if (L.pas === 2 && bi <= -.04) { m = 'Uzun toplar rakipte kaldı, topu çok çabuk geri verdik.'; o = 'Havada güçlü bir forvet oynamıyorsa kısa pasta kalalım.'; }
      else if (L.pres === 2 && ri > -.02) { m = 'Baskıyı paslarla aştılar, arkamızda boş yer buldular.'; o = 'Bu ayarda bir rakibe karşı presi orta sahada kuralım.'; }
      else if (E.ra < 0 && L.anlayis > 0) { m = 'Rakip kapandı, öne çıkınca boş yer bulamadık.'; o = 'Kapanan rakibin en zayıf tarafına yüklenelim.'; }
      else if (L.anlayis < 0) { m = 'Geri çekilince topu rakibe bıraktık, kalemize daha sık geldiler.'; o = 'Skoru korurken bile topu biraz ayağımızda tutalım.'; }
      else if (E.k[0] < 60 && E.k[0] < E.k[1] - 4) { m = 'Takım o sırada yorulmuştu, istediğin oyunu koşacak gücü kalmamıştı.'; o = 'Böyle bir değişikliği taze oyuncularla birlikte yapalım.'; }
      else m = 'Rakip bu döneme daha iyi uyum sağladı.'; }
    else m = v('anlayis') && L.anlayis > 0 && E.ra < 0 ? 'Rakip de geri çekildi, bu yüzden etkisi küçük kaldı.' : 'Oyunun dengesi pek değişmedi, etkisi küçük kaldı.';
    const sk = iyi && gR > gA ? 'Yine de o dönemde golü rakip buldu.' : iyi && !gA && son_ <= 0 ? 'Ama bunu gole çeviremedik.' : kotu && gA > gR ? 'Buna rağmen golü biz bulduk.' : '';
    return { b: iyi ? sk ? 'Değişiklik ne getirdi?' : 'Değişiklik neden tuttu?' : kotu ? 'Değişiklik neden tutmadı?' : 'Değişiklik ne getirdi?', m: [ne(d), m, sk].filter(Boolean), o };
  } return null;
}
/* Maç içi: her hamleden sonra not(h) çağrılır, söyleyecek bir şey varsa cümle döner */
function izle(mac) {
  if (!mac.tkS) mac.tkS = anlik(mac); else mac.tkS.t.push(...anlik(mac).t.slice(mac.tkS.t.length)); mac.tkD ||= [{ ...anlik(mac), b: dkN(mac) }]; mac.degO ??= mac.olay.length;
  const T = mac.tk[0], R = mac.tk[1], kan = [{ sol: 0, sag: 0 }, { sol: 0, sag: 0 }], dedi = new Set(); let son = -9, ran = R.anlayis, dg = null, yor = 0, geri = 0;
  const dk = () => Math.floor(mac.sn / 60), bek = sol => { const k = M.DIZ[T.diz].findIndex((s, i) => s.m === 'BEK' && (s.y < 50) === sol && T.ilk[i] >= 0); return k < 0 ? null : T.L[T.ilk[k]]; };
  const dg_ = (m, ad, yap) => ad ? { m, ad, yap } : m;
  const bul = () => {
    if (dg && dk() - dg.dk >= 14) { const o = dg, s = [T.ist.sut - o.s[0], R.ist.sut - o.s[1]], su = dk() - o.dk, ho = (o.s[0] - o.s[1]) / Math.max(10, o.dk), hs = (s[0] - s[1]) / su; dg = null;
      if ((hs - ho) * su >= 1.5 && s[0] > s[1]) return `Değişikliğin işe yaradı. O zamandan beri şutlar ${s[0]}-${s[1]}.`; if ((hs - ho) * su <= -1.5 && s[0] < s[1]) return `Değişiklikten beri zorlanıyoruz, şutlar ${s[0]}-${s[1]}. Başka bir şey deneyebilirsin.`; }
    if (R.anlayis !== ran) { const v = R.anlayis > ran; ran = R.anlayis; if (v && ran > 1) return 'Rakip her şeyiyle hücumda. Kaptığımız her top tehlike olabilir.'; if (v && ran > 0) return 'Rakip hücuma çıktı. Arkalarında boşluk bırakıyorlar.'; if (!v && ran < 0) return 'Rakip geriye çekildi, skoru korumaya çalışıyor.'; }
    for (const [k, d] of [['t1', 28], ['t2', 68]]) if (dk() >= d && !dedi.has(k)) { dedi.add(k); if (k === 't2') dedi.add('t1'); const y = yorum(mac); return dg_(y.m, y.ad, y.yap); }
    for (const [t, K] of kan.entries()) for (const y of ['sol', 'sag']) if (K[y] >= 3 && K[y] >= 2 * K[y === 'sol' ? 'sag' : 'sol'] && !dedi.has(t + y)) { dedi.add(t + y); const ad = y === 'sol' ? 'sol' : 'sağ', b = bek(y === 'sol'); return t ? `Rakip hep ${ad} kanadımızdan geliyor, ${K[y]} şut oradan çıktı.${b ? ` ${M.soy(b.ad)} zorlanıyor.` : ''}` : `${ad === 'sol' ? 'Sol' : 'Sağ'} kanattan iyi geliyoruz, ${K[y]} şut oradan çıktı.`; }
    for (const q of mac.sahadakiler(R)) { const o = q[0]; if ((o.su || 0) >= 3 && !dedi.has('s' + o.i)) { dedi.add('s' + o.i); const st = mac.sahadakiler(T).filter(p => M.DIZ[T.diz][p[1]].m === 'STP').map(p => p[0]).sort((p, r) => p.not - r.not)[0]; return dg_(`${T.mark === o.i ? 'Yakın markaja rağmen ' : ''}${o.ad} ${o.su} şut çekti, onu durduramıyoruz.${st && st.not < 6.3 ? ` ${M.soy(st.ad)} kötü günde, notu ${st.not.toFixed(1).replace('.', ',')}.` : ''}`, T.mark === o.i ? null : 'Yakından tut', () => { T.mark = o.i; }); } }
    if (dk() >= 58 && T.gol < R.gol && !geri) { geri = 1; const on = T.L.filter(y => !y.sahada && !y.cikti && !y.sakat && !y.kirmizi && ['SF', 'KNT', 'OOS'].includes(y.mv[0])).sort((p, q) => q.ov - p.ov)[0], ek = T.anlayis < 1 ? ' Hücuma dönersek şansımız artar.' : ''; if (on && T.deg < mac.hak || ek) return dg_(`${T.gol}-${R.gol} gerideyiz.${ek}${on && T.deg < mac.hak ? ` Yedekteki en iyi hücumcu ${on.ad} (${on.mv[0]} ${on.ov}).` : ''}`, T.anlayis < 1 ? 'Hücuma dön' : null, () => { T.anlayis = 1; }); }
    if (dk() >= 55 && dk() - yor >= 14 && T.deg < mac.hak) { const o = mac.sahadakiler(T).filter(q => q[1] > 0).map(q => q[0]).sort((p, q) => p.kond - q.kond)[0]; if (o && o.kond < 58) { yor = dk(); return `${M.soy(o.ad)} çok yoruldu, kondisyonu ${Math.round(o.kond)}. Taze bir oyuncu iyi gelir.`; } }
    return null; };
  return { not(h) {
    if (h.adim && h.adim.some(a => a.vurus)) { const G = h.adim.filter(a => (h.t ? 100 - a.x : a.x) > 62).map(a => a.y), u = G.sort((a, b) => Math.abs(b - 50) - Math.abs(a - 50))[0]; if (u < 27) kan[h.t].sol++; else if (u > 73) kan[h.t].sag++; }
    if (dk() - son < 5) return null; const m = bul(); if (m) son = dk(); return m;
  }, degisti() { degisim(mac); dg = { dk: dk(), s: [T.ist.sut, R.ist.sut] }; } };
}
/* Maç sonu: ne denedik, işe yaradı mı, sırada ne var. Her cümle maçın kendi sayılarından gelir */
function analiz(mac, t = 0) {
  const T = mac.tk[t], R = mac.tk[1 - t], n1 = v => v.toFixed(1).replace('.', ',').replace('.', ','), x = T.ist.xg, y = R.ist.xg, f = x - y, g = T.gol - R.gol, TR_ = ['sol', 'orta', 'sağ'];
  /* Her dönem kendi taktiği ve kendi sayılarıyla yazılır; öneri maçın çoğunda oynanan taktiğe bakar */
  const DN = t ? [] : donemler(mac), ay = new Set(DN.map(d => d.t.diz)).size > 1, say = `Gol beklentisi ${n1(x)}-${n1(y)}, şutlar ${T.ist.sut}-${R.ist.sut}.`, cok = k => { const S = {}; DN.forEach(d => S[d.t[k]] = (S[d.t[k]] || 0) + d.dk); const e = Object.entries(S).sort((p, q) => q[1] - p[1])[0]; return e ? +e[0] : T[k]; };
  const soz = q => [ay ? `${q.diz} dizildik` : '', ({ '-2': 'Çok geride bekledik', '-1': 'Geride bekledik', 0: 'Dengeli oynadık', 1: 'Hücuma çıktık', 2: 'Her şeyimizle hücum ettik' })[q.anlayis], ['kısa pasla kurduk', '', 'uzun topla çıktık'][q.pas], q.pres === 2 ? 'önde bastık' : q.pres === 0 ? 'kendi sahamızda karşıladık' : '', { '-1': 'soldan yüklendik', 1: 'sağdan yüklendik', 2: 'ortadan yüklendik' }[q.yon] || '', ['', 'orta açtık', 'ara pası denedik'][q.terc] || ''].filter(Boolean);
  const kuc = L => L.map((x, i) => i ? x[0].toLocaleLowerCase('tr') + x.slice(1) : x), den = kuc(soz(DN.length ? DN[0].t : T)), dnm = DN.length > 1 ? DN.map(d => ({ dk: `${d.b}-${d.s}`, m: kuc(soz(d.t)), s: `Şutlar ${d.a.sut}-${d.r.sut}, goller ${d.a.gol}-${d.r.gol}.` })) : null;
  const ise = (g > 0 ? f >= .3 ? 'Evet. Hem kazandık hem daha iyi fırsat bulduk.' : f > -.3 ? 'Kazandık ama maç ortadaydı.' : 'Kazandık ama rakip daha iyi fırsat buldu. Her hafta böyle olmaz.' : g < 0 ? f >= .3 ? 'Oyun olarak evet. Fırsatı bulduk, bitiremedik.' : f > -.3 ? 'Başa baş oynadık, ayrıntılarda kaybettik.' : 'Hayır. Rakip bizden iyi fırsat buldu.' : f >= .3 ? 'Oyun bizdeydi, gol eksik kaldı.' : f > -.3 ? 'Ne iyi ne kötü. Beraberlik maçın hakkı.' : 'Puanı zor kurtardık, rakip daha iyi fırsat buldu.');
  const rs = R.tac.s.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]), ts = T.tac.h.map((h, i) => [h, T.tac.s[i], i]).filter(a => a[0] >= 5).sort((a, b) => b[1] / b[0] - a[1] / a[0])[0]; let s;
  if (T.ist.ofsayt >= 4) s = `${T.ist.ofsayt} kez ofsayta düştük. Ara pasını azaltmak ya da daha sabırlı oynamak iyi gelir.`;
  else if (rs[0][0] >= 4 && rs[0][0] >= (rs[0][1] === 1 ? 4 : 1.5) * Math.max(1, rs[1][0])) s = rs[0][1] === 1 ? `Rakip ${rs[0][0]} şutunu ortadan buldu. Orta sahayı kalabalık tutalım.` : `Rakip ${rs[0][0]} şutunu ${rs[0][1] ? 'sol' : 'sağ'} kanadımızdan buldu. O bekin önüne destek koyalım.`;
  else if (T.ist.sut >= 9 && T.ist.xg / T.ist.sut < .075) s = `${T.ist.sut} şut çektik ama çoğu zor yerdendi. ${cok('pas') ? 'Kısa pasla kaleye biraz daha yaklaşalım.' : 'Kısa pas tek başına yetmedi, zayıf kanatlarına yüklenmeyi deneyelim.'}`;
  else if (T.yor > 36) s = mac.durum ? 'Takım maçın sonunda bitti. O dakikaya kadar yorulmuş bir kadroyla başladın.' : mac.szn ? 'Takım maçın sonunda bitti. Önümüzdeki maçta birkaç kişiyi dinlendirelim.' : 'Takım maçın sonunda bitti. Presi biraz düşürüp değişiklikleri erken yapmak iyi gelir.';
  else if (cok('terc') === 1 && T.tac.o[0] >= 4 && T.tac.o[1] / T.tac.o[0] < .25) s = T.tac.o[1] ? `${T.tac.o[0]} ortanın ${T.tac.o[1]} tanesi yerini buldu. Bu kadroyla yerden oynamak daha doğru.` : `${T.tac.o[0]} orta açtık, hiçbiri yerini bulmadı. Bu kadroyla yerden oynamak daha doğru.`;
  else if (T.ist.sut >= 10 && T.ist.isabet / T.ist.sut < .3) s = `${T.ist.sut} şutun yalnızca ${T.ist.isabet} tanesi kaleyi buldu. Antrenmanda bitiriciliğe bakalım.`;
  else if (ts && ts[1] / ts[0] >= .35) s = `En verimli yerimiz ${TR_[ts[2]]} taraftı: ${ts[0]} atakta ${ts[1]} şut. Oradan daha çok gelebiliriz.`;
  else if (f < -.3) s = g > 0 ? 'Kazandık ama her maçta bu kadar pozisyon verirsek canımız yanar. Arkayı biraz toparlayalım.' : 'Bu plan bu rakibe yetmedi. Aynı güçte biriyle oynarken başka bir düzen deneyelim.';
  else s = 'Büyük bir değişiklik gerekmiyor. Aynı oyunu çok tekrar edersek rakipler ezberler, onu unutmayalım.';
  const nd = t ? null : neden(mac); return [['Ne denedik?', den, dnm], ['İşe yaradı mı?', [ise, say]], ...(nd ? [[nd.b, nd.m]] : []), ['Sırada ne var?', [nd && nd.o || s]]];
}
/* Devre arasında soyunma odası: hangi sözün işe yarayacağını söylemez, yüzleri gösterir */
function oda(mac, t = 0) {
  const T = mac.tk[t], R = mac.tk[1 - t], L = mac.sahadakiler(T).map(q => q[0]), S = [], f = T.gol - R.gol, ad = o => M.soy(o.ad), dus = L.filter(o => o.mor < 40).sort((a, b) => a.mor - b.mor), kot = L.filter(o => o.not < 6).sort((a, b) => a.not - b.not), iyi = L.slice().sort((a, b) => b.not - a.not)[0], yor = L.filter(o => o.kond < 68).sort((a, b) => a.kond - b.kond), ort = L.reduce((s, o) => s + o.mor, 0) / (L.length || 1);
  S.push({ gevsek: 'Odada gülüşmeler var, biri şimdiden pazar gününü konuşuyor.', rahat: 'Yüzler rahat. Birbirlerinin sırtına vuruyorlar.', hevesli: 'Herkes ayakta, bir an önce sahaya dönmek istiyorlar.', suskun: 'Sular içiliyor, oda sessiz. Herkes sana bakıyor.', yikik: 'Kapı kapandı, içeride çıt yok. Kimse kafasını kaldırmıyor.', uyusuk: 'Kimse koşmamış gibi. Formalar bile terlememiş, kimse bunu dert etmiyor.', kizgin: 'Biri havluyu yere attı. Kızgınlar, yumruklarını sıkıyorlar.' }[mac.havaOda(t)]);
  if (dus[0]) S.push(dus[1] ? `${ad(dus[0])} ile ${ad(dus[1])} köşede sessizce oturuyor, omuzları düşük.` : `${ad(dus[0])} köşede tek başına oturuyor, omuzları düşük.`);
  else if (kot[0]) S.push(`${ad(kot[0])} kötü oynadığının farkında, ayakkabısına bakıyor.`);
  if (yor[0]) S.push(`${ad(yor[0])} nefesini hâlâ toparlayamadı.`); else if (iyi && iyi.not >= 7.4) S.push(`${ad(iyi)} yerinde duramıyor, arkadaşlarını kaldırıyor.`);
  return S;
}
const D = { etki, donemler, rapor, yorum, izle, sonuc, analiz, oda };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.YARDIMCI = D;
})(typeof window !== 'undefined' ? window : globalThis);
