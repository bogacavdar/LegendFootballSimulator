'use strict';
/* Oyuncu şikâyetleri: hakkı olduğu halde oynamayan, az kazanan ya da gitmek isteyen oyuncu odana gelir. Aynı anda tek oyuncu konuşur.
   K.dert: { id, tur: 'sure' | 'maas' | 'git', h: geldiği hafta }. Oyuncuda: yd üst üste oynamadığı hafta, mo oynadığı maç, sz verilen forma sözü { h: son hafta, o: söz anındaki maç }, kir kırgınlık, mz zam sözünün yılı, bv yazın bırakma sözü, iyi mutsuzken oynadığı maç */
(function (g) {
const M = g.MOTOR || require('./motor.js'), S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), kis = KY.kis;
const MRK_H = 8, MRK_M = 6;   // "takımı etrafında kuruyorum" sözü
const SOZ_H = 6, SOZ_M = 3;   // forma sözü: altı lig haftasında en az üç maç
const guc = K => KY.guc11(K.P.map(p => KY.satir(p, K.y)));
const mor = (K, p, n) => KY.moralOyna(K, p.id, n), hep = (K, n) => K.c.takimlar[0].d.forEach(d => { if (!d.st) d.m = kis(d.m + n, 15, 92); });
const kus = (K, p, neden) => { p.mut = 1; p.iyi = 0; p.kir = 0; KY.haber(K, `${p.ad} mutsuz: ${neden}.`); };
const gonlu = (K, p) => { p.mut = 0; p.kir = 0; p.iyi = 0; };
/* Mevkisinde kendinden zayıf biri ilk 11'de mi: 2 açıkça hakkı, 1 başa baş, 0 değil */
function hak(K, p) { const t = K.c.takimlar[0]; let e = 0; for (const i of t.ilk) { const o = t.L[i]; if (!o || o[10] === p.id || t.d[i].st || M.uyum(o[2][0], { mv: p.mv }) < .9) continue; const f = p.ov - o[4]; e = Math.max(e, f >= 1 ? 2 : f >= -1 ? 1 : 0); } return e; }
function hafta(K) {
  const c = K.c, t = c.takimlar[0], h = c.i; if (K.kov) { K.dert = null; return; } const aday = [], b = guc(K);
  for (const p of K.P) {
    const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st); if (i < 0) continue; const d = t.d[i], mo = d.o + (d.ko || 0), oy = mo > (p.mo || 0); p.mo = mo; if (oy) p.yd = 0; else if (!d.sk && !d.cz) p.yd = (p.yd || 0) + 1;
    if (p.sz) { if (mo - p.sz.o >= (p.sz.n || SOZ_M)) { p.sz = null; p.kir = 0; mor(K, p, 12); KY.haber(K, `${p.ad} sözünü tuttuğun için sana minnettar.`); KY.ani(K, `${p.ad} için verdiğin forma sözünü tuttun.`); } else if (d.sk) p.sz.h++; else if (h >= p.sz.h) { p.sz = null; mor(K, p, -20); hep(K, -3); kus(K, p, 'forma sözünü tutmadın'); KY.ani(K, `${p.ad} için verdiğin forma sözünü tutamadın.`); } }
    if (p.mut) { mor(K, p, -1.5); if (oy && (p.iyi = (p.iyi || 0) + 1) >= 8 && !p.bv) { gonlu(K, p); KY.haber(K, `${p.ad} yeniden mutlu, oynadıkça yüzü güldü.`); } }
    if (p.sz || p.krl || p.id < 0 && !p.pot || h - (p.dh ?? -9) < 8) continue; const yas = KY.yasi(p.dog, K.y);
    if (p.mut) { if (!p.lis && !p.bv && h > 3) aday.push([p, 'git', 3]); continue; }
    if (p.yd >= 4 && yas > 19 && !p.lis) { const k = hak(K, p); if (k === 2 || k === 1 && p.yd >= 8) { aday.push([p, 'sure', 4]); continue; } }
    if (h > 5 && p.ov >= b && KY.maasT(p.ov) > p.maas * 1.4 && p.mz !== K.y && KY.zar(p.id, K.y, 'mz') < .5) aday.push([p, 'maas', 2]);
    else if (h > 7 && p.ov >= b + 5 && b < 82 && !p.bv && !p.lis && p.gs !== K.y && yas < 32 && KY.zar(p.id, K.y, 'gt') < .35) aday.push([p, 'git', 1]);
  }
  if (K.dert) { const p = K.P.find(x => x.id === K.dert.id); if (p && h - K.dert.h < 3) return; if (p) { mor(K, p, -8); KY.haber(K, `${p.ad} onu dinlemediğin için kırıldı.`); p.kir = (p.kir || 0) + 1; if (p.kir > 1) kus(K, p, 'derdini dinlemedin'); } K.dert = null; }
  if (c.bitti || !aday.length || h - (K.dh ?? -9) < 3) return; aday.sort((x, y) => y[2] - x[2] || y[0].ov - x[0].ov); const [p, tur] = aday[0]; K.dert = { id: p.id, tur, h }; K.dh = p.dh = h; if (tur === 'git') { p.gs = K.y; p.dh = h + 4; }
}
const TXT = {
  sure: p => [`"${p.yd} haftadır oynamıyorum. Sahada benden iyi olduğunu düşünmüyorum."`, ['Söz veriyorum, oynayacaksın', 'Formayı antrenmanda kazanırsın', 'İstersen sana kulüp bulalım'], `Söz verirsen ${SOZ_H} hafta içinde ${SOZ_M} maçta oynatmalısın.`],
  maas: (p, K) => ['"Benim gücümdeki oyuncular çok daha fazla kazanıyor. Zam istiyorum."', [`Haklısın, yıllık ${KY.para(KY.yeniMaas(K, p), K.y)} olsun`, 'Yaza kadar bekle, o zaman konuşuruz', 'Sözleşmen var, ona uy'], 'Yaza bırakırsan sezon bitmeden sözleşmesini yenilemelisin.'],
  git: p => [p.mut ? '"Burada mutlu değilim, ayrılmak istiyorum."' : '"Daha büyük bir kulüpte oynamak istiyorum. Önümü açar mısın?"', ['Yazın iyi bir teklif gelirse bırakırım', 'Bu takımı senin etrafında kuruyorum', 'Hiçbir yere gitmiyorsun'], `Bırakma sözü verirsen yazın satış listesine girer. Takımı etrafında kuracağım dersen ${MRK_H} haftada ${MRK_M} maç bekler.`],
};
/* Ekrandaki konuşma: { p, s, c: [cevap], not } */
function oku(K) { const d = K.dert, p = d && K.P.find(x => x.id === d.id); if (!p) { K.dert = null; return null; } const [s, c, not] = TXT[d.tur](p, K); return { p, s, c, not }; }
function yanit(K, i) {
  const { id, tur } = K.dert, p = K.P.find(x => x.id === id), c = K.c, son = (t, n) => { K.dert = null; if (n) mor(K, p, n); return { t, e: n ? [`${p.ad}: moral ${n > 0 ? '+' : ''}${n}`] : [] }; }, kir = (t, n, neden) => { p.kir = (p.kir || 0) + 1; if (p.kir > 1) { kus(K, p, neden); return son(`${t} Artık mutsuz.`, n); } return son(t, n); };
  if (tur === 'sure') {
    if (i === 0) { p.sz = { h: c.i + SOZ_H, o: p.mo || 0 }; return son(`${p.ad} sana güveniyor. ${SOZ_H} haftada ${SOZ_M} maç oynatmayı unutma.`, 8); }
    if (i === 1) { if (Math.random() < kis(.3 + K.itibar * .006, .3, .85)) { p.gp = (p.gp || 0) + .4; return son(`${p.ad} hırslandı, antrenmanda herkesten çok çalışıyor.`, 3); } return kir(`${p.ad} bu cevabı beğenmedi.`, -10, 'oynayamıyor'); }
    p.lis = 1; return son(`${p.ad} satış listesine kondu. Transfer dönemi açılınca teklifler gelecek.`, -3);
  }
  if (tur === 'maas') {
    if (i === 0) { p.maas = KY.yeniMaas(K, p); p.kir = 0; return son(`${p.ad} yeni maaşından çok memnun.`, 12); }
    if (i === 1) { p.mz = K.y; return son(`${p.ad} beklemeyi kabul etti. Sezon bitmeden sözleşmesini yenile.`, 2); }
    p.mz = K.y; return kir(`${p.ad} odandan kapıyı çarparak çıktı.`, -12, 'az kazandığını düşünüyor');
  }
  if (i === 0) { p.bv = 1; const m = p.mut; gonlu(K, p); return son(`${p.ad} yaza kadar elinden geleni yapacak.`, m ? 12 : 6); }
  if (i === 1) { const s = S.derece(c, 0); if (Math.random() < kis(.35 + K.itibar * .004 + (s <= K.hedef ? .2 : -.15), .15, .9)) { gonlu(K, p); p.sz = { h: c.i + MRK_H, o: p.mo || 0, n: MRK_M }; return son(`${p.ad} ikna oldu ama gözü sende. ${MRK_H} haftada ${MRK_M} maç oynatmazsan sözünü boş sayacak.`, 14); } p.kir = 1; return kir(`${p.ad} sözlerine inanmadı.`, -4, 'ayrılmak istiyor'); }
  hep(K, 1); p.kir = Math.random() < .5 ? 1 : p.kir || 0; return kir(`${p.ad} çok bozuldu ama takım kararlılığını gördü.`, -12, 'gitmesine izin vermedin');
}
/* Haftalar hızlı geçerken: takımın ilk sekizinde olmayan oyuncunun derdiyle yardımcı ilgilenir. Ne söz verir ne kapıyı çarpar; ne dediğini yazar */
function yardimci(K) {
  const d = K.dert, p = d && K.P.find(x => x.id === d.id); if (!p || K.P.filter(x => x.ov > p.ov).length < 8) return null;
  const { tur } = K.dert, iyi = Math.random() < kis(.3 + K.itibar * .006, .3, .85); K.dert = null;
  if (tur === 'sure') { mor(K, p, iyi ? 3 : -4); if (iyi) p.gp = (p.gp || 0) + .4; return `${p.ad} neden oynamadığını sordu. Yardımcın "formayı antrenmanda kazanırsın" dedi, ${iyi ? 'hırslandı' : 'biraz bozuldu'}.`; }
  if (tur === 'maas') { p.mz = K.y; p.mzy = 1; return `${p.ad} zam istedi. Yardımcın "bunu hocayla yazın konuşursun" dedi, söz vermedi.`; }
  mor(K, p, iyi ? 1 : -3); return `${p.ad} gitmek istediğini söyledi. Yardımcın "bunu hocayla yazın konuşursun" dedi.`;
}
/* Haftalar hızlı geçerken verilen forma sözleri tutulur: süre daraldıkça söz verilen oyuncu, mevkisindeki en zayıf ismin yerine ilk 11'e girer. geri() dizilişi eski haline getirir */
function sozOynat(K) {
  const t = K.c.takimlar[0], h = K.c.i, N = K.c.tur.length, eski = t.ilk.slice(), ad = [], dolu = new Set();
  for (const p of K.P) {
    const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st); if (i < 0) continue; const d = t.d[i], dl = (K.dlk || []).find(x => x.id === p.id && x.t === 'forma' && x.c === 0); let ger = 0, kal = 99;
    if (p.sz) { ger = (p.sz.n || SOZ_M) - ((p.mo || 0) - p.sz.o); kal = p.sz.h - h; } if (dl) { const g_ = 6 - d.o, k = Math.floor(N / 2) - h; if (g_ > 0 && k - g_ < kal - ger || ger <= 0) { ger = g_; kal = k; } }
    if (ger <= 0 || kal > ger * 2 + 1 || d.sk || d.cz) continue; const Y = M.DIZ[t.diz]; if (t.ilk.includes(i)) { dolu.add(t.ilk.indexOf(i)); continue; }
    const s = t.ilk.map((x, k) => ({ k, u: M.uyum(Y[k].m, { mv: p.mv }), ov: t.L[x] ? t.L[x][4] : 0 })).filter(x => !dolu.has(x.k) && x.u >= .8).sort((a, b) => b.u - a.u || a.ov - b.ov)[0]; if (!s) continue; t.ilk[s.k] = i; dolu.add(s.k); ad.push(p.ad); }
  return ad.length ? { ad, geri: () => { t.ilk = eski; } } : null;
}
/* Yeni sezon: sayaçlar sıfırlanır, tutulmayan zam sözü küstürür, bırakma sözü satış listesine koyar */
function yeniSezon(K) { K.dert = null; K.dh = -9; for (const p of K.P) { p.yd = p.mo = 0; p.sz = null; p.dh = -9; if (p.bv) { p.bv = 0; if (p.id > 0) { p.lis = 1; KY.haber(K, `Söz verdiğin gibi ${p.ad} satış listesinde.`); } } if (p.mz && p.mz < K.y) { p.mz = 0; if (p.mzy) p.mzy = 0; else kus(K, p, 'zam sözünü tutmadın'); } } }
const D = { hafta, oku, yanit, yardimci, sozOynat, yeniSezon, SOZ_M };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.DERT = D;
})(typeof window !== 'undefined' ? window : globalThis);
