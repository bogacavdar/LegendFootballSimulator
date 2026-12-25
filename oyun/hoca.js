'use strict';
/* Hoca profili: kariyerin tamamının özeti. Yalnızca kayıttan okunur, oyunu etkilemez */
/* Unvan: [itibar, ad, en az maç]. Büyük kulüpte başlamak itibar verir, unvanı zaman verir */
const HUNV = [[88, 'Efsane', 180], [76, 'Büyük hoca', 110], [64, 'Usta', 70], [52, 'Saygın hoca', 34], [38, 'Yükselen isim', 10], [0, 'Yeni yüz', 0]];
const HTARZ = { '1p': 'Önde basan, durmadan saldıran', '1': 'Hücumu seven', '0p': 'Topu kaybettiği yerde geri isteyen', '0': 'Dengeli', '-1p': 'Kapanıp önde basan', '-1': 'Önce savunan' };
function hocaBilgi(K) {
  const G = K.gecmis, r = K.rek || {}, mac = (r.g || 0) + (r.b || 0) + (r.m || 0), kl = []; for (const x of G.slice().reverse()) { const s = kl[kl.length - 1]; if (s && s.u === x.klp) { s.s = x.y; s.n++; } else kl.push({ u: x.klp, b: x.y, s: x.y, n: 1 }); } const so = kl[kl.length - 1]; if (!(so && so.u === K.klp)) kl.push({ u: K.klp, b: K.y, s: K.y, n: 1 });
  const kupa = []; for (const x of G.slice().reverse()) { if (x.s === 1 && x.son !== 'Görevden alındı') kupa.push([KY.sezonAd(x.y, x.l), SZ.ligAd(x.l, x.y), x.klp]); for (const [a, d] of x.kup || []) if (d === 'Şampiyon') kupa.push([KY.sezonAd(x.y, x.l), a, x.klp]); if (x.alt && x.as === 1) kupa.push([KY.sezonAd(x.y, x.l), 'Alt lig şampiyonluğu', x.klp]); }
  for (const a of BASARI.buSezon(K)) kupa.push([KY.sezonAd(K.y, K.l), a, K.klp]);
  const st = Object.entries(r.st || {}).sort((a, b) => b[1] - a[1])[0], sn = G.filter(x => x.ger && !x.alt && x.son !== 'Görevden alındı'), art = sn.reduce((t, x) => t + x.ger - x.s, 0), gen = K.P.filter(p => p.pot).sort((a, b) => b.ov - a.ov)[0], sat = K.islem.filter(i => i.t === 'sat').sort((a, b) => b.b * KY.kur(b.y) - a.b * KY.kur(a.y))[0];
  return { unvan: HUNV.find(x => K.itibar >= x[0] && mac >= x[2])[1], mac, g: r.g || 0, b: r.b || 0, m: r.m || 0, kl, kupa, tarz: st && HTARZ[st[0]], art, sn: sn.length, gen, sat, kov: G.filter(x => x.son === 'Görevden alındı').length };
}
function hocaSayfa(geri) {
  const K = KR, h = hocaBilgi(K), yz = h.mac ? Math.round(h.g / h.mac * 100) : 0;
  kok.innerHTML = `<div class="sar gir hoc"><p class="soluk">Hoca profili</p><h1>${h.unvan}</h1><p>${h.tarz ? `${h.tarz} bir takım kuruyorsun. ` : ''}${h.art && h.sn ? `${h.sn} sezonda takımlarını gerçekte bitirdikleri yerin toplam ${Math.abs(h.art)} sıra ${h.art > 0 ? 'üstüne taşıdın' : 'altında bıraktın'}.` : 'Hikâyen yeni başlıyor.'}</p>
  <div class="hsy"><div><b>${Math.round(K.itibar)}</b><span>itibar</span></div><div><b>${h.kupa.length}</b><span>kupa</span></div><div><b>${h.mac || '-'}</b><span>maç</span></div><div><b>${h.mac ? `%${yz}` : '-'}</b><span>galibiyet</span></div></div>
  <div class="pn"><h2>Vitrin</h2>${h.kupa.length ? `<ul class="hvt">${h.kupa.slice().reverse().map(k => `<li><b>${e(k[1])}</b><span>${e(k[2])}, ${k[0]}</span></li>`).join('')}</ul>` : '<p class="soluk">Vitrin henüz boş. İlk kupanı buraya koyacaksın.</p>'}</div>
  <div class="pn"><h2>Çalıştırdığın kulüpler</h2><ul class="mali">${h.kl.slice().reverse().map(k => `<li><span>${e(k.u)}</span><b>${k.b}${k.s + 1 > k.b ? `-${k.s + 1}` : ''}, ${k.n} sezon</b></li>`).join('')}</ul>${h.kov ? `<p class="kck soluk">${h.kov} kez görevden alındın.</p>` : ''}</div>
  <div class="pn"><h2>Senden kalanlar</h2><ul class="mali">${h.mac ? `<li><span>Galibiyet, beraberlik, yenilgi</span><b>${h.g}, ${h.b}, ${h.m}</b></li>` : ''}${K.rek && K.rek.enSeri ? `<li><span>En uzun yenilmezlik</span><b>${K.rek.enSeri} maç</b></li>` : ''}${K.rek && K.rek.fark ? `<li><span>En farklı galibiyet</span><b>${e(K.rek.fark.r)} karşısında ${K.rek.fark.f} fark</b></li>` : ''}${h.sat ? `<li><span>En pahalı satışın</span><b>${e(h.sat.ad)}, ${KY.para(h.sat.b, h.sat.y)}</b></li>` : ''}${h.gen ? `<li><span>Altyapıdan çıkardığın en iyi oyuncu</span><b>${e(h.gen.ad)}, ${h.gen.ov}</b></li>` : ''}</ul></div>
  <div class="pn"><h2>Sezon sezon</h2>${gecmisCiz()}</div><div class="kum"><button id="g">Geri</button><button class="ana" id="pyl">Paylaş</button></div></div>`; scrollTo(0, 0); $('#g').onclick = geri; $('#pyl').onclick = karPaylas;
}
