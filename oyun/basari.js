'use strict';
/* Başarımlar ve kulüp rekorları. Başarımlar kariyerler arasında kalır (lfs-bas), rekorlar kariyere aittir (K.rek, K.islem, K.gecmis).
   Satır: [kimlik, ad, açıklama, koşul(x)]. x: { K, s: bu sezonun kaydı (sezon bittiyse), G: geçmiş, kup: ad -> derece } */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js');
const samp = x => x.s && x.s.s === 1 && x.s.son === 'Şampiyon', kupa = (x, r) => x.K.kup.some(c => r === c.kod && c.bitti && c.sampiyon === 0), ulke = l => S.LIGA[l][1], ucBuyuk = new Set(['Galatasaray', 'Fenerbahçe', 'Beşiktaş', 'Trabzonspor']);
const B = [
  ['imza', 'İlk imza', 'İlk transferini yap', x => x.K.islem.some(i => i.t === 'al')],
  ['sam', 'Şampiyon', 'Bir ligi kazan', samp],
  ['yk', 'Kupa beyi', 'Yerel kupayı kazan', x => kupa(x, 'yk')],
  ['cift', 'Çifte kupa', 'Aynı sezon ligi ve yerel kupayı kazan', x => samp(x) && kupa(x, 'yk')],
  ['uefa', 'Avrupa\'da bir gece', 'UEFA Kupası ya da Avrupa Ligi\'ni kazan', x => kupa(x, 'uefa')],
  ['cl', 'Avrupa\'nın zirvesi', 'Şampiyonlar Ligi\'ni kazan', x => kupa(x, 'cl')],
  ['uclu', 'Üçlü zafer', 'Aynı sezon lig, yerel kupa ve Şampiyonlar Ligi', x => samp(x) && kupa(x, 'yk') && kupa(x, 'cl')],
  ['tarih', 'Tarihi değiştirdin', 'Gerçekte ilk üçe giremeyen takımı şampiyon yap', x => samp(x) && x.s.y < globalThis.KARIYER.SON && (x.s.ger > 3 || !x.s.ger)],
  ['dev', 'Dev avcısı', 'Ligin 6. ya da daha zayıf kadrosuyla şampiyon ol', x => samp(x) && x.s.bek >= 6],
  ['anadolu', 'Anadolu ihtilali', 'Dört büyükler dışında bir takımla Türkiye şampiyonu ol', x => samp(x) && x.s.l === 'TR' && !ucBuyuk.has(x.s.klp)],
  ['trcl', 'Bir Türk masalı', 'Bir Türk takımıyla Şampiyonlar Ligi\'ni kazan', x => kupa(x, 'cl') && x.K.l === 'TR'],
  ['yenilmez', 'Yenilmezler', 'Ligi yenilgisiz bitirip şampiyon ol', x => samp(x) && x.s.yen === 1],
  ['seri3', 'Hanedan', 'Aynı kulüple üç sezon üst üste şampiyon ol', x => samp(x) && x.G.slice(0, 3).length === 3 && x.G.slice(0, 3).every(r => r.s === 1 && r.son === 'Şampiyon' && r.klp === x.s.klp)],
  ['yuksel', 'Yukarı', 'Bir üst lige yüksel', x => x.s && !!(x.K.sat && (x.K.sat.cik || x.K.sat.cikti))],
  ['gezgin', 'Dünya vatandaşı', 'Üç farklı ülkede şampiyon ol', x => new Set(x.G.filter(r => r.s === 1 && r.son === 'Şampiyon').map(r => ulke(r.l))).size >= 3],
  ['vefa', 'Kulübün efsanesi', 'Aynı kulüpte aralıksız on sezon kal', x => x.s && x.G.length >= 10 && x.G.slice(0, 10).every(r => r.klp === x.s.klp && r.son !== 'Görevden alındı')],
  ['genc', 'Kendi evladımız', 'Altyapından çıkan bir genci 80 güce ulaştır', x => x.K.P.some(p => p.pot && p.ov >= 80)],
  ['gol30', 'Gol makinesi', 'Oyuncun bir lig sezonunda 30 gol atsın', x => x.s && x.s.gs >= 30],
  ['tacir', 'İyi pazarlık', 'Bir oyuncuyu aldığın fiyatın üç katına sat', x => x.K.islem.some((i, n) => i.t === 'sat' && x.K.islem.slice(0, n).some(a => a.t === 'al' && a.ad === i.ad && a.b > 0 && i.b >= a.b * 3))],
  ['kita', 'Kıtanın kralı', 'Milli takımla kıta kupasını kazan', x => (x.K.mil || []).some(m => m.s === 'Şampiyon' && !/Dünya/.test(m.ad))],
  ['dunya', 'Dünya şampiyonu', 'Milli takımla Dünya Kupası\'nı kazan', x => (x.K.mil || []).some(m => m.s === 'Şampiyon' && /Dünya/.test(m.ad))],
  ['efsane', 'Yaşayan efsane', 'İtibarını 95\'e çıkar', x => x.K.itibar >= 95],
];
/* Yeni kazanılanlar. al: { kimlik: 'kulüp, sezon' }, yerinde güncellenir */
function bak(K, al) {
  const s = K.c && K.c.bitti && K.sat ? K.gecmis[0] : null, x = { K, s, G: K.gecmis }, Y = [];
  for (const [id, ad, , f] of B) if (!al[id] && f(x)) { al[id] = `${K.klp}, ${KY.sezonAd(K.y, K.l)}`; Y.push(ad); KY.haber(K, `Başarım kazandın: ${ad}.`); }
  return Y;
}
/* Henüz sezon defterine geçmemiş, bu sezon kazanılan kupalar */
const buSezon = K => K.gecmis[0] && K.gecmis[0].y === K.y ? [] : (K.kup || []).filter(c => c.bitti && c.sampiyon === 0).map(c => c.ad);
/* Kariyerin rekorları: [başlık, değer] */
function rekorlar(K) {
  const R = [], r = K.rek || {}, en = (L, f) => L.slice().sort((a, b) => f(b) - f(a))[0], al = en([...K.islem.filter(i => i.t === 'al' && i.b > 0), ...(r.alis ? [r.alis] : [])], i => i.b * KY.kur(i.y)), sat = en(K.islem.filter(i => i.t === 'sat'), i => i.b * KY.kur(i.y)), gk = en(K.gecmis.filter(x => x.gs), x => x.gs), sr = K.gecmis.filter(x => x.son === 'Şampiyon').length, kp = K.gecmis.reduce((a, x) => a + (x.kup || []).filter(k => k[1] === 'Şampiyon').length, buSezon(K).length);
  if (sr || kp) R.push(['Kazandıkların', [sr && `${sr} lig`, kp && `${kp} kupa`].filter(Boolean).join(', ')]);
  if (r.fark) R.push(['En farklı galibiyet', `${r.fark.f} farkla ${r.fark.r} (${KY.sezonAd(r.fark.y)})`]); if (r.enSeri) R.push(['En uzun yenilmezlik', `${r.enSeri} maç`]);
  if (gk) R.push(['Sezonda en çok lig golü', `${gk.g}, ${gk.gs} gol (${KY.sezonAd(gk.y, gk.l)})`]); if (al) R.push(['En pahalı transfer', `${al.ad}, ${KY.para(al.b, al.y)}${al === r.alis ? ', yönetim desteğiyle' : ''}`]); if (sat && sat.b > 0) R.push(['En pahalı satış', `${sat.ad}, ${KY.para(sat.b, sat.y)}`]); return R;
}
const D = { B, bak, rekorlar, buSezon };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.BASARI = D;
})(typeof window !== 'undefined' ? window : globalThis);
