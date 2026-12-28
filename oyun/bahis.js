'use strict';
/* Yönetimin iddiası. 'son': güven dibe yaklaşınca dört maçlık son şans, puan hedefi kadroya göre beklenen puandır; tutarsa güven artar, tutmazsa azalır, kovma kuralı aynı kalır. Ötekiler: lig erken kopunca ikinci yarıya bir hedef koyar. Sezonda bir kez gelir, kabul ya da ret tek dokunuş.
   K.bhs: { y, t: 'yenilmez' | 'fark' | 'son', n: gereken fark ya da puan, h, o, p: 'son' başlarken hafta, oynanan maç, puan, od: ödül, c: 0 cevap bekliyor, 1 kabul, -1 ret, 2 tuttu, 3 tutmadı } */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js');
const AD = { yenilmez: () => 'Ligi yenilgisiz bitir', fark: b => `Ligi en az ${b.n} puan farkla bitir`, son: b => `Önümüzdeki ${SONM} maçta ${b.n} puan topla` }, SONM = 4;
const ad = b => AD[b.t](b), durum = c => { const T = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), i = T.findIndex(x => x.i === 0); return { s: i + 1, m: T[i].m, o: T[i].o, p: T[i].p, f: i ? 0 : T[0].p - T[1].p }; };
/* Sıradaki dört maçtan kadronun gücüyle beklenen puan, en az üç */
function sonPuan(K) { const c = K.c, t = c.takimlar, w = S.puanY(c), L = c.tur.slice(c.i).flatMap(x => x.m).filter(m => !m[2] && (!m[0] || !m[1])).slice(0, SONM); return Math.max(3, Math.round(L.reduce((q, m) => { const b = KY.macBek(t[0].guc - t[m[0] || m[1]].guc, m[0] === 0); return q + w * (.74 + b) / 2 + .26; }, 0))); }
/* Her lig haftasından sonra: önce süren iddia sınanır, sonra koşulu tutan takıma teklif gelir */
function hafta(K) {
  const c = K.c, N = c.tur.length, kal = N - c.i, b = K.bhs && K.bhs.y === K.y ? K.bhs : null; if (K.kov) return; const d = durum(c);
  if (b) { if (b.c === 0 && kal < 2) b.c = -1; if (b.t === 'son') { if (b.c === 0 && c.i > b.h) b.c = -1; if (b.c !== 1) return; const ok = d.p - b.p >= b.n; if (!ok && d.o - b.o < SONM && !c.bitti) return; b.c = ok ? 2 : 3; K.guven = KY.kis(K.guven + (ok ? 8 : -6), 0, 100); KY.haber(K, ok ? 'Yönetimin istediği puanları topladın, sana güvenleri arttı.' : `Yönetim ${SONM} maçta ${b.n} puan istemişti, ${d.p - b.p} puan toplayabildin.`); KY.ani(K, ok ? `Koltuğun sallanırken yönetim ${SONM} maçta ${b.n} puan istedi, topladın.` : `Yönetimin ${SONM} maçta istediği ${b.n} puanı toplayamadın.`); return; }
    if (b.c !== 1) return;
    const bitti = b.t === 'yenilmez' ? d.m > 0 || c.bitti : c.bitti; if (!bitti) return; const ok = b.t === 'yenilmez' ? d.m === 0 : d.s === 1 && d.f >= b.n; b.c = ok ? 2 : 3;
    if (ok) { KY.isle(K, 'odul', b.od); KY.tarOyna(K, 4); KY.haber(K, `Yönetimle girdiğin iddiayı kazandın, bütçene ${KY.para(b.od, K.y)} eklendi.`); } else { K.guven = KY.kis(K.guven - 4, 0, 100); KY.haber(K, `Yönetimle girdiğin iddiayı kaybettin: ${ad(b).toLocaleLowerCase('tr')}.`); } return; }
  if (!c.bitti && c.i >= 6 && kal >= 6 && K.guven >= 13 && K.guven <= 30) { K.bhs = { y: K.y, t: 'son', n: sonPuan(K), h: c.i, o: d.o, p: d.p, c: 0 }; return; }
  if (c.bitti || c.i < N * .5 || kal < 4 || d.s !== 1 || !(d.f >= 9 || d.f > kal * 3)) return;
  K.bhs = { y: K.y, t: d.m ? 'fark' : 'yenilmez', n: d.f + 3, od: KY.yuv(Math.max(K.gelir * .15, .02)), f: d.f, c: 0 };
}
/* Süren iddianın kalan kısmı: 'son' her haftadan sonra kaç maçta kaç puan kaldığını söyler */
const kalan = K => { const b = suren(K); if (!b) return ''; if (b.t !== 'son') return ad(b); const d = durum(K.c), m = Math.max(1, SONM - (d.o - b.o)), p = Math.max(1, b.n - (d.p - b.p)); return p > m * 3 ? 'İstenen puana artık yetişemiyorsun' : `${m} maçta ${p} puan daha topla`; };
const oku = K => K.bhs && K.bhs.y === K.y && K.bhs.c === 0 && !K.kov && !K.c.bitti ? K.bhs : null, suren = K => K.bhs && K.bhs.y === K.y && K.bhs.c === 1 && !K.c.bitti ? K.bhs : null;
function yanit(K, kabul) { const b = oku(K); if (b) b.c = kabul ? 1 : -1; return b; }
const D = { hafta, oku, suren, kalan, yanit, ad };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.BAHIS = D;
})(typeof window !== 'undefined' ? window : globalThis);
