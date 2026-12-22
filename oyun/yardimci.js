'use strict';
/* Yardımcı antrenör. Maç öncesi raporu kadrolardan, maç içi notları maçta gerçekten olanlardan çıkarır, rastgele laf etmez.
   Plan öğütleri ölçüldü (araclar/plan_dene.js): zayıf takıma savunma + uzun pas + geride bekleme, güçlü takıma hücum yarıyor. */
(function (g) {
const M = g.MOTOR || require('./motor.js');
const saha = T => M.DIZ[T.diz].map((s, k) => { const o = (T.oyuncular || T.L)[T.ilk[k]]; return o && { o, s, v: o.ov * M.uyum(s.m, o) }; }).filter(Boolean);
const enIyi = (L, f) => L.slice().sort((a, b) => f(b) - f(a))[0];
/* { S: cümleler, oneri: taktik ayarı ya da null, ad: düğme yazısı } */
function rapor(A, B) {
  const a = saha(A), b = saha(B), S = [], f = M.guc(A.oyuncular, A.ilk, A.diz) - M.guc(B.oyuncular, B.ilk, B.diz), y = enIyi(b.filter(q => q.s.x > 45), q => q.v);
  if (y) S.push(`En tehlikeli oyuncuları ${y.o.ad} (${y.s.m} ${y.o.ov}).`);
  const bk = b.filter(q => q.s.m === 'BEK').sort((p, q) => p.v - q.v), kn = a.filter(q => q.s.m === 'KNT');
  if (bk.length === 2 && bk[1].v - bk[0].v >= 3) { const sol = bk[0].s.y > 50, yan = sol ? 'sol' : 'sağ', bz = kn.find(q => sol ? q.s.y < 50 : q.s.y > 50), ot = kn.find(q => q !== bz);
    S.push(`Zayıf yerleri ${sol ? 'sağ' : 'sol'} bekleri ${bk[0].o.ad} (${Math.round(bk[0].v)}), yani bizim ${yan} kanadımız.${bz && ot && ot.v - bz.v >= 2 ? ` En iyi kanadın ${M.soy(ot.o.ad)} öbür tarafta, yerlerini değiştirebilirsin.` : ''}`); }
  const yr = a.filter(q => q.o.kond0 != null && q.o.kond0 < 78 && q.s.m !== 'KL').sort((p, q) => p.o.kond0 - q.o.kond0).slice(0, 3); if (yr.length) S.push(`Yorgun başlayanlar: ${yr.map(q => `${M.soy(q.o.ad)} (${Math.round(q.o.kond0)})`).join(', ')}.`);
  let oneri = null, ad = ''; if (f >= 5) { S.push('Kâğıt üstünde üstünüz. Üstün takıma hücum oynamak daha çok galibiyet getirir.'); oneri = { anlayis: 1 }; ad = 'Hücumcu oyna'; }
  else if (f <= -5) { S.push('Bizden güçlüler. Şansımızı en çok artıran plan geride beklemek, savunma yapmak ve uzun topla çıkmak.'); oneri = { anlayis: -1, pas: 2, pres: 0 }; ad = 'Bu planı kur'; }
  else S.push('Güçler yakın. Dengeli başla, gidişe göre değiştir.');
  if (oneri && Object.keys(oneri).every(k => A[k] === oneri[k])) oneri = null;
  return { S, oneri, ad };
}
/* Maç içi: her hamleden sonra not(h) çağrılır, söyleyecek bir şey varsa cümle döner */
function izle(mac) {
  const T = mac.tk[0], R = mac.tk[1], kan = [{ sol: 0, sag: 0 }, { sol: 0, sag: 0 }], dedi = new Set(); let son = -9, ran = R.anlayis, dg = null, yor = 0;
  const dk = () => Math.floor(mac.sn / 60), bek = sol => { const k = M.DIZ[T.diz].findIndex((s, i) => s.m === 'BEK' && (s.y < 50) === sol && T.ilk[i] >= 0); return k < 0 ? null : T.L[T.ilk[k]]; };
  const bul = () => {
    if (dg && dk() - dg.dk >= 14) { const o = dg, s = [T.ist.sut - o.s[0], R.ist.sut - o.s[1]], su = dk() - o.dk, ho = (o.s[0] - o.s[1]) / Math.max(10, o.dk), hs = (s[0] - s[1]) / su; dg = null;
      if ((hs - ho) * su >= 1.5 && s[0] > s[1]) return `Değişikliğin işe yaradı. O zamandan beri şutlar ${s[0]}-${s[1]}.`; if ((hs - ho) * su <= -1.5 && s[0] < s[1]) return `Değişiklikten beri zorlanıyoruz, şutlar ${s[0]}-${s[1]}. Başka bir şey deneyebilirsin.`; }
    if (R.anlayis !== ran) { const v = R.anlayis > ran; ran = R.anlayis; if (v && ran > 1) return 'Rakip her şeyiyle hücumda. Kaptığımız her top tehlike olabilir.'; if (v && ran > 0) return 'Rakip hücuma çıktı. Arkalarında boşluk bırakıyorlar.'; if (!v && ran < 0) return 'Rakip geriye çekildi, skoru korumaya çalışıyor.'; }
    for (const [t, K] of kan.entries()) for (const y of ['sol', 'sag']) if (K[y] >= 3 && K[y] >= 2 * K[y === 'sol' ? 'sag' : 'sol'] && !dedi.has(t + y)) { dedi.add(t + y); const ad = y === 'sol' ? 'sol' : 'sağ', b = bek(y === 'sol'); return t ? `Rakip hep ${ad} kanadımızdan geliyor, ${K[y]} şut oradan çıktı.${b ? ` ${M.soy(b.ad)} zorlanıyor.` : ''}` : `${ad === 'sol' ? 'Sol' : 'Sağ'} kanattan iyi geliyoruz, ${K[y]} şut oradan çıktı.`; }
    if (dk() >= 55 && dk() - yor >= 14 && T.deg < mac.hak) { const o = mac.sahadakiler(T).filter(q => q[1] > 0).map(q => q[0]).sort((p, q) => p.kond - q.kond)[0]; if (o && o.kond < 58) { yor = dk(); return `${M.soy(o.ad)} çok yoruldu, kondisyonu ${Math.round(o.kond)}. Taze bir oyuncu iyi gelir.`; } }
    return null; };
  return { not(h) {
    if (h.adim && h.adim.some(a => a.vurus)) { const G = h.adim.filter(a => (h.t ? 100 - a.x : a.x) > 62).map(a => a.y), u = G.sort((a, b) => Math.abs(b - 50) - Math.abs(a - 50))[0]; if (u < 27) kan[h.t].sol++; else if (u > 73) kan[h.t].sag++; }
    if (dk() - son < 5) return null; const m = bul(); if (m) son = dk(); return m;
  }, degisti() { dg = { dk: dk(), s: [T.ist.sut, R.ist.sut] }; } };
}
const D = { rapor, izle };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.YARDIMCI = D;
})(typeof window !== 'undefined' ? window : globalThis);
