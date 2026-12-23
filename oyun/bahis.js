'use strict';
/* Yönetimin iddiası: lig erken kopunca ikinci yarıya bir hedef koyar. Sezonda bir kez gelir, kabul ya da ret tek dokunuş.
   K.bhs: { y, t: 'yenilmez' | 'fark', n: gereken fark, od: ödül, c: 0 cevap bekliyor, 1 kabul, -1 ret, 2 tuttu, 3 tutmadı } */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js');
const AD = { yenilmez: () => 'Ligi yenilgisiz bitir', fark: b => `Ligi en az ${b.n} puan farkla bitir` };
const ad = b => AD[b.t](b), durum = c => { const T = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), i = T.findIndex(x => x.i === 0); return { s: i + 1, m: T[i].m, f: i ? 0 : T[0].p - T[1].p }; };
/* Her lig haftasından sonra: önce süren iddia sınanır, sonra koşulu tutan takıma teklif gelir */
function hafta(K) {
  const c = K.c, N = c.tur.length, kal = N - c.i, b = K.bhs && K.bhs.y === K.y ? K.bhs : null; if (K.kov) return; const d = durum(c);
  if (b) { if (b.c === 0 && kal < 2) b.c = -1; if (b.c !== 1) return;
    const bitti = b.t === 'yenilmez' ? d.m > 0 || c.bitti : c.bitti; if (!bitti) return; const ok = b.t === 'yenilmez' ? d.m === 0 : d.s === 1 && d.f >= b.n; b.c = ok ? 2 : 3;
    if (ok) { KY.isle(K, 'odul', b.od); KY.tarOyna(K, 4); KY.haber(K, `Yönetimle girdiğin iddiayı kazandın, bütçene ${KY.para(b.od, K.y)} eklendi.`); } else { K.guven = KY.kis(K.guven - 4, 0, 100); KY.haber(K, `Yönetimle girdiğin iddiayı kaybettin: ${ad(b).toLocaleLowerCase('tr')}.`); } return; }
  if (c.bitti || c.i < N * .5 || kal < 4 || d.s !== 1 || !(d.f >= 9 || d.f > kal * 3)) return;
  K.bhs = { y: K.y, t: d.m ? 'fark' : 'yenilmez', n: d.f + 3, od: KY.yuv(Math.max(K.gelir * .15, .02)), f: d.f, c: 0 };
}
const oku = K => K.bhs && K.bhs.y === K.y && K.bhs.c === 0 && !K.kov && !K.c.bitti ? K.bhs : null, suren = K => K.bhs && K.bhs.y === K.y && K.bhs.c === 1 && !K.c.bitti ? K.bhs : null;
function yanit(K, kabul) { const b = oku(K); if (b) b.c = kabul ? 1 : -1; return b; }
const D = { hafta, oku, suren, yanit, ad };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.BAHIS = D;
})(typeof window !== 'undefined' ? window : globalThis);
