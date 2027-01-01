'use strict';
/* Antrenman: haftanın yükü bütün takıma (KARIYER.ANT), program oyuncuya verilir. Hazır güç artısı yok, çalışma özelliği yükseltir, maçta olan özellikten çıkar.
   Oyuncudaki alanlar yalnızca gerektiğinde yazılır, programı olmayan oyuncu geneldir:
   an: program. 0-5 özellik, 'dt' duran top, 'din' dinlensin, mevki kodu yeni mevki. ao: yardımcı dinlendirdiyse sonra döneceği program
   gp: birikmiş çalışma, 1 birikim her özelliğe birer puandır. Tek özelliğe çalışan aynı birikimi oraya harcar, öbürleri bekler
   ek: gerçek gücünün kaç üstünde (0-4). oe: her özelliğin artışı ek'ten ne kadar ayrılıyor, yoksa hepsi ek kadar arttı
   ym: öğrenilen mevkiler { BEK: 0-1 }. oz[6]: duran top puanı (0-8), motor okur */
(function (g) {
const M = g.MOTOR || require('./motor.js'), KY_ = () => g.KARIYER || require('./kariyer.js'), kis = M.kis, yuv = v => +v.toFixed(4);
/* Gücün özelliklere bağı ve o mevkideki oyuncunun olağan özellikleri (güçten farkı). Oyuncu verisini üreten araclar/hesapla.py ile aynı */
const AGR = { KL: [.22, .18, .05, .25, .1, .2], STP: [.1, 0, .08, .04, .53, .25], BEK: [.23, .02, .17, .14, .32, .12], DOS: [.06, .05, .25, .12, .32, .2], OS: [.1, .12, .35, .23, .1, .1], OOS: [.13, .22, .27, .32, 0, .06], KNT: [.25, .2, .16, .34, 0, .05], SF: [.18, .44, .08, .18, 0, .12] };
const TIP = { KL: [0, -1, -14, 2, -2, 0], STP: [-9, -36, -14, -17, 3, 3], BEK: [3, -24, -4, -3, 0, -3], DOS: [-7, -14, 0, -4, 1, 2], OS: [-4, -7, 3, 1, -9, -3], OOS: [0, -1, 2, 3, -34, -13], KNT: [5, -3, -3, 3, -40, -13], SF: [0, 3, -13, -2, -46, 0] };
const OZA = ['Hız', 'Şut', 'Pas', 'Dripling', 'Savunma', 'Fizik'], OZKA = ['Uçma', 'Top tutma', 'Ayak', 'Refleks', 'Çıkış', 'Yer tutma'];
/* Sahada ne işe yaradığı: motor.js hangi işte hangi özelliğe bakıyorsa o yazar */
const IS = ['Savunmanın arkasına kaçma, kaçanı yakalama', 'Uzaktan ve karşı karşıya vuruş, penaltı', 'Pas isabeti, ara pası, orta', 'Adam eksiltme, topu ayağında tutma', 'Top kesme, adam tutma, şutu zorlaştırma', 'Hava topu, uzun topu indirme, geç yorulma'];
const ISK = ['Uzanıp şut kurtarma', 'Şutu elinden kaçırmama', 'Uzun top ve pasla atak başlatma', 'Şut kurtarmada en önemlisi', 'Ortada ve kornerde topa çıkma', 'Şutta doğru yerde durma'];
const MVA = { KL: 'Kaleci', STP: 'Stoper', BEK: 'Bek', DOS: 'Defansif orta saha', OS: 'Orta saha', OOS: 'Ofansif orta saha', KNT: 'Kanat', SF: 'Santrfor' }, kucuk = s => s.toLocaleLowerCase('tr');
/* EN: güç en çok bu kadar artar, OZEN: tek özellik, DTEN: duran top. VER: tek özelliğe çalışmanın güce verimi (genel = 1). DTH: bir birikim kaç duran top puanı. OY: maça çıkan ve çıkmayan ne hızla gelişir. YOR: bunun altı yorgundur, DINC: yardımcının dinlendirdiği burada çalışmaya döner */
/* Her özelliğin kendi yaşı (Boğaç, 30.12.2026): bu yaşa kadar çalışınca artar, sonra her yaz biraz geriler. 99: bırakana kadar artar. Duran top da böyledir */
const YS = { saha: [29, 35, 99, 32, 35, 31], KL: [32, 36, 99, 34, 37, 99] }, sonYas = (p, i) => YS[kal(p) ? 'KL' : 'saha'][i];
/* Yaş ilerledikçe öğrenmek yavaşlar ama hiç durmaz */
const yasHiz = yas => kis(1 - (yas - 27) * .06, .4, 1);
/* Bir yılda güç d kadar değişirken özelliklerin payı: 29'undan sonra hız ve fizik daha çok düşer, pas ve oyun bilgisi artar (kalecide 32'den sonra). Toplamı güçteki değişimi tutar. Gerçek kartları üreten araclar/hesapla.py ile aynı eğri */
const YE = [-1.5, .2, .9, -.1, .3, -.6], YEK = [-.8, .1, .5, -.7, .1, .6], yasla = (oz, d, mv, yas) => { const k = mv[0] === 'KL', E = yas > (k ? 32 : 29) ? k ? YEK : YE : null, w = AGR[mv[0]], o = E ? w.reduce((a, x, i) => a + x * E[i], 0) : 0; return oz.map((x, i) => kis(x + d + (E && i < 6 ? Math.round(E[i] - o) : 0), 12, 99)); };
const EN = 4, OZEN = 8, DTEN = 8, VER = 1.05, DTH = 12, OY = [.95, 1.25], YOR = 75, DINC = 93, YAKIN = .9;
const kal = p => p.mv[0] === 'KL', agr = p => AGR[p.mv[0]], adlar = p => kal(p) ? OZKA : OZA, isler = p => kal(p) ? ISK : IS, mevki = a => typeof a === 'string' && a !== 'dt' && a !== 'din';
/* dtp: duran top puanı, satılıp dönen oyuncuda başka hesapla büyümüş olabilir, sınırı aşmaz */
const dtp = p => Math.min(DTEN, p.oz[6] || 0), frikik = p => M.ustalik([p.ad, 0, p.mv, 25, p.ov, p.oz.slice(0, 6)]).f + dtp(p), dtop = p => Math.round(kis(frikik(p), 0, 99));
/* Her özellikte kazanılan puan ve bunun güçteki karşılığı */
const ekler = p => [0, 1, 2, 3, 4, 5].map(i => (p.ek || 0) + (p.oe ? p.oe[i] : 0)), pay_ = (p, b) => agr(p).reduce((a, w, i) => a + w * b[i], p.gk || 0), guce = (p, b) => Math.floor(pay_(p, b) + 1e-6);
function ekYaz(p, b) { const n = guce(p, b), oe = b.map(x => x - n); if (n || p.ek) p.ek = n; if (oe.some(x => x)) p.oe = oe; else delete p.oe; }
/* Bir birikimle özelliğe gelen puan: yan özellikte altı payın hepsi, mevkisinin ana özelliği daha zor yükselir */
/* Genel çalışmanın bir adımı: sınırına ya da yaşına gelmiş özellik dışında hepsi birer artar. genAdim: gücü bir artırmak için kaç adım gerek, çoğu oyuncuda 1 */
const genel = (b, p, yas) => b.map((x, i) => x < OZEN && yas <= sonYas(p, i) ? x + 1 : x), genAdim = (p, yas) => { let b = ekler(p), n = 0; do b = genel(b, p, yas); while (++n < 9 && guce(p, b) <= (p.ek || 0)); return n; };
const pay = (p, i) => Math.min(6, VER / agr(p)[i]), adim = p => p.an == null ? 1 : p.an === 'dt' ? 1 / DTH : 1 / pay(p, p.an);
/* Yakın mevkiler ve kaç lig haftasında öğrenileceği (10-20) */
const yakin = p => kal(p) ? [] : Object.keys(MVA).filter(m => m !== 'KL' && !p.mv.includes(m)).map(m => [m, M.uyum(m, p)]).filter(x => x[1] >= YAKIN).sort((a, b) => b[1] - a[1]).map(([m, u]) => [m, Math.round(kis(10 + (.97 - u) / .06 * 10, 10, 20))]);
/* Programın önünü kesen: yas o özelliğin yaşı geçti, guc en çok artacağı kadar arttı, oz bu özellikte varacağı yere geldi */
function sinir(p, yas, a = p.an) {
  if (a === 'dt') return dtp(p) >= DTEN || dtop(p) >= 99 ? 'oz' : ''; if (typeof a === 'string') return ''; if (a != null && yas > sonYas(p, a)) return 'yas'; const b = ekler(p);
  if (a == null) return (p.ek || 0) >= EN || p.ov >= 97 ? 'guc' : ''; if (b[a] >= OZEN || p.oz[a] >= 99) return 'oz'; b[a]++; const n = guce(p, b); return n > EN || n > (p.ek || 0) && p.ov >= 97 ? 'guc' : '';
}
/* Birikimi. Hiç çalışmamış oyuncu seçtiğin özelliğin ilk puanının bir yerindedir (numarasından gelir), herkes aynı hafta sıfırdan başlamaz */
const bir = p => p.gp == null ? typeof p.an === 'number' ? Math.abs(p.id) * 37 % 100 / 100 * adim(p) : 0 : p.gp;
/* Haftalık birikim: yaş, yük, tesis ve maça çıkıp çıkmadığı */
const yukHiz = (K, yas) => { const A = KY_().ANT[K.ant]; return yas <= 22 ? A.gen : A.g; }, hiz = (K, yas, oy) => yukHiz(K, yas) * yasHiz(yas) * (1 + .12 * K.ts.ant) * OY[oy ? 1 : 0];
const yerinde = (t, i) => { const n = t.ilk.indexOf(i); return n < 0 ? '' : (M.DIZ[t.diz][n] || {}).m; };
/* Kısa ad, kadroda aynısı varsa tam ad */
const kisaAd = (K, p) => { const s = M.soy(p.ad); return K.P.some(q => q !== p && M.soy(q.ad) === s) ? p.ad : s; };
function sec(p, a, sonra) { if (a == null) delete p.an; else p.an = a; if (sonra === undefined) delete p.ao; else p.ao = sonra; }

/* Her lig haftasından sonra */
function hafta(K) {
  const Y = KY_(), A = Y.ANT[K.ant], t = K.c.takimlar[0], S_ = [];
  for (const p of K.P) {
    const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st); if (i < 0) continue; const d = t.d[i], yas = Y.yasi(p.dog, K.y), din = p.an === 'din', k = din ? Math.max(A.k, .5) : d.sk ? Math.max(A.k, 0) : A.k, oy = d.o + (d.ko || 0) > (p.mo || 0);
    d.k = Math.round(kis(k > 0 ? d.k + (100 - d.k) * k : d.k + k, 20, 100)); d.m = kis(d.m + (din ? Math.max(A.m, 0) : A.m), 22, 88);
    if (din) { if (p.ao !== undefined && d.k >= DINC) sec(p, p.ao === 'gen' ? null : p.ao); continue; } if (d.sk || !yukHiz(K, yas)) continue;
    if (mevki(p.an)) { const m = p.an, h = (yakin(p).find(x => x[0] === m) || [0, 20])[1], v = ((p.ym || {})[m] || 0) + (oy && yerinde(t, i) === m ? 1.3 : 1) / h; if (p.mv.includes(m) || v >= .999) { if (!p.mv.includes(m)) { p.mv = [...p.mv, m]; t.L[i][2] = p.mv; S_.push(`${kisaAd(K, p)} artık ${kucuk(MVA[m])} ${/[aıou][^aeıioöuü]*$/.test(kucuk(MVA[m])) ? 'da' : 'de'} oynuyor`); } sec(p, null); if (p.ym) { delete p.ym[m]; if (!Object.keys(p.ym).length) delete p.ym; } } else (p.ym ??= {})[m] = yuv(v); continue; }
    /* Varacağı yere ya da o özelliğin yaşına gelen oyuncu yeniden genel çalışır, boşa beklemez */
    if (sinir(p, yas) && p.an !== undefined) sec(p, null); if (sinir(p, yas)) continue; const a = p.an, n = adim(p); p.gp = yuv(bir(p) + hiz(K, yas, oy) * (.6 + Math.random() * .8)); if (p.gp < n) continue; p.gp = yuv(p.gp - n);
    if (a === 'dt') { p.oz = [...p.oz.slice(0, 6), dtp(p) + 1]; t.L[i][5] = p.oz; S_.push(`${kisaAd(K, p)} duran top ${dtop(p)}`); continue; }
    const b0 = ekler(p), b = a == null ? genel(b0, p, yas) : b0.map((x, j) => j === a ? x + 1 : x), e0 = p.ek || 0; ekYaz(p, b); if (p.eov == null) p.eov = p.ov; p.ov += (p.ek || 0) - e0; p.oz = p.oz.map((x, j) => j < 6 ? Math.min(99, x + b[j] - b0[j]) : x); t.L[i][4] = p.ov; t.L[i][5] = p.oz; if (a != null || (p.ek || 0) > e0) S_.push(`${kisaAd(K, p)} ${a == null ? `güç ${p.ov}` : `${kucuk(adlar(p)[a])} ${p.oz[a]}`}`);
  }
  if (S_.length) Y.haber(K, `Antrenman: ${S_.length > 5 ? `${S_.slice(0, 4).join(', ')} ve ${S_.length - 4} oyuncu daha` : S_.join(', ')}.`);
}
/* Yazın yeni kart gelir, antrenmanda kazanılan üstüne eklenir. Yaşı geçen özellikte kazandığı her yaz birer azalır, öbürleri kalır. v: [güç, altı özellik]; kart: gerçek veri var mı, yoksa kazanılan zaten v'nin içindedir */
function yaz(p, v, yas, kart) {
  if (kart && (p.ek || p.oe)) { let b = ekler(p); b = b.map((x, i) => yas > sonYas(p, i) + 1 ? Math.max(0, x - 1) : x); ekYaz(p, b); v = [Math.min(99, v[0] + (p.ek || 0)), ...v.slice(1, 7).map((x, i) => Math.min(99, x + kis(b[i], 0, OZEN)))]; }
  v = v.slice(0, 7); if (p.oz[6]) v.push(dtp(p)); return v;
}
/* Altyapı oyuncusunun kazandığı yazın kendi gücü olur, sayaç baştan başlar. gk: henüz tam bir güç etmemiş artan pay */
const sifirla = p => { const v = yuv(pay_(p, ekler(p)) - (p.ek || 0)); p.ek = 0; delete p.oe; if (v > 0) p.gk = v; else delete p.gk; };

/* ---------- yardımcının önerisi ---------- */
/* Her oyuncuya bir program ve nedeni: { an, n, uy }. uy: menajerin gözüne girecek kadar gerekli mi. Seçtiğin program iyi gidiyorsa yardımcı ona karışmaz */
function oneriler(K) {
  const Y = KY_(), t = K.c.takimlar[0], R = new Map(), IH = {}, D = new Map(K.P.map(p => { const i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st); return [p.id, { d: t.d[i] || { k: 100 }, i, yas: Y.yasi(p.dog, K.y) }]; }));
  for (const s of M.DIZ[t.diz]) IH[s.m] = (IH[s.m] || 0) + 1;
  /* Dizilişte yeri olan mevkide, yerini doldurabilecek bir kişi fazlası olmalı. Yoksa en yakın oyuncu öğrenir */
  const orter = (p, m) => M.uyum(m, p) >= .95 || p.an === m, gel = {}, git = {} /* bu öneriyle oraya geçecek ve yerinden eksilecek olanlar */, kisi = m => K.P.filter(p => !kal(p) && orter(p, m)).length + (gel[m] || 0) - (git[m] || 0);
  for (const m of Object.keys(IH)) if (m !== 'KL') while (kisi(m) <= IH[m]) { const q = K.P.filter(p => !R.has(p.id) && !kal(p) && !mevki(p.an) && !orter(p, m) && p.ov > 0 && D.get(p.id).yas < 33 && yakin(p).some(x => x[0] === m) && (!IH[p.mv[0]] || kisi(p.mv[0]) > IH[p.mv[0]] + 1)).map(p => [p, p.ov * M.uyum(m, p) - (p.an === undefined ? 0 : 3)]).sort((a, b) => b[1] - a[1])[0]; if (!q) break; R.set(q[0].id, { an: m, n: `Kadroda ${kucuk(MVA[m])} az, oraya en yakın ${gel[m] ? 'sıradaki ' : ''}oyuncu o.`, uy: 1 }); gel[m] = (gel[m] || 0) + 1; const e_ = q[0].mv[0]; git[e_] = (git[e_] || 0) + 1; }
  const TOP = new Set(K.P.filter(p => !kal(p)).sort((a, b) => frikik(b) - frikik(a)).slice(0, 3).map(p => p.id));
  for (const p of K.P) { const { d, yas } = D.get(p.id), an = p.an === undefined ? null : p.an; let o;
    if (!d.sk && d.k < YOR && an !== 'din') o = { an: 'din', n: `Yorgun, kondisyonu ${d.k}. Toparlanınca çalışmaya döner.`, uy: 1, don: 1 };
    else if (mevki(an)) o = { an, n: 'Başladığını bitirsin.' };
    else if (R.has(p.id)) o = R.get(p.id);
    else if (an === 'din' && p.ao !== undefined) o = { an, n: 'Yorgunluğunu atsın.' };
    else { const w = agr(p), L = [0, 1, 2, 3, 4, 5].filter(i => w[i] >= .15 && !sinir(p, yas, i)).map(i => ({ i, w: w[i], f: p.ov + TIP[p.mv[0]][i] - p.oz[i] })), z = L.slice().sort((a, b) => b.f - a.f)[0], x = L.slice().sort((a, b) => b.w - a.w)[0];
      if (z) o = z.f >= 2 ? { an: z.i, n: 'Mevkisine göre en geride kalan yanı.' } : { an: x.i, n: 'Mevkisinde en çok işine yarayan özellik.' };
      else if (TOP.has(p.id) && !sinir(p, yas, 'dt')) o = { an: 'dt', n: 'Gücü sınırına geldi ama ayağı iyi, duran top öğrenir.' };
      else o = { an: an === 'din' ? an : null, n: 'Gücü sınırına geldi.' }; }
    o.uy = o.uy || (o.an !== an && (o.an !== null || !sinir(p, yas, null)) && (an === null || an === 'din' || an !== 'din' && !!sinir(p, yas)) ? 1 : 0); R.set(p.id, o); }
  return R;
}
const onayla = (p, o) => sec(p, o.an, o.don ? p.an === undefined ? 'gen' : p.an : undefined);
function uygula(K) { const O = oneriler(K); let n = 0; for (const p of K.P) { const o = O.get(p.id); if (!o.uy) continue; n++; onayla(p, o); } return n; }

/* ---------- ekranın okuduğu ---------- */
const progAd = (p, a) => a == null ? 'Genel' : a === 'dt' ? 'Duran top' : a === 'din' ? 'Dinlensin' : typeof a === 'number' ? adlar(p)[a] : MVA[a];
/* Çalıştığı şeyin bugünkü hâli: ad, çubuğun doluluğu (oran), kaç hafta kaldığı (hf), durduysa nedeni (dur), varacağı sayı (son), o özelliğin yaşından önce yetişmiyor mu (gec) */
function durum(K, p, d) {
  const a = p.an, yas = KY_().yasi(p.dog, K.y), y = yukHiz(K, yas); let ad = progAd(p, a), oran = null, hf = null, dur = '', son = null, gec = 0;
  if (a === 'din') return { ad: 'Dinleniyor', oran, hf, dur, son };
  const n = sinir(p, yas); dur = n === 'yas' ? `Bu özellik ${sonYas(p, a)} yaşından sonra artmaz.` : n === 'guc' ? `Antrenmanla gerçek gücünün en çok ${EN} üstüne çıkar, oraya geldi.` : n === 'oz' ? 'Burada varabileceği yere geldi.' : d.sk ? 'Sakat, iyileşince sürer.' : !y ? K.ant === 'gen' ? 'Bu yükte yalnızca 21 yaş ve altı ilerler.' : 'Takım bu hafta dinleniyor, çalışma durdu.' : '';
  if (mevki(a)) { const v = (p.ym || {})[a] || 0, h = (yakin(p).find(x => x[0] === a) || [0, 20])[1]; return { ad: `${ad} öğreniyor`, oran: v, hf: Math.max(1, Math.ceil((1 - v) * h - .01)), dur, son }; }
  if (typeof a === 'number') { ad += ` ${p.oz[a]}`; son = p.oz[a] + 1; } else if (a === 'dt') { ad += ` ${dtop(p)}`; son = dtop(p) + 1; } else son = p.ov + 1;
  if (!n) { const h = hiz(K, yas, !p.yd), s = adim(p); oran = Math.min(1, bir(p) / s); if (h) hf = Math.max(1, Math.ceil((s * (a == null ? genAdim(p, yas) : 1) - bir(p)) / h - .01)); const T = K.c.tur.length; gec = a !== 'dt' && hf > T - K.c.i + ((typeof a === 'number' ? sonYas(p, a) : 99) - yas) * T; } return { ad, oran, hf, dur, son, gec };
}
const D = { AGR, TIP, IS, isler, adlar, MVA, EN, OZEN, DTEN, hafta, yaz, sifirla, ekler, sinir, yakin, sec, oneriler, onayla, uygula, progAd, durum, frikik, dtop, sonYas, yasla, dtp, mevki, kucuk, pay, hiz };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.ANTRENMAN = D;
})(typeof window !== 'undefined' ? window : globalThis);

/* ---------- ekran ---------- */
const ANTG = [['Kaleciler', ['KL']], ['Savunma', ['STP', 'BEK']], ['Orta saha', ['DOS', 'OS', 'OOS']], ['Hücum', ['KNT', 'SF']]], antBar = v => `<span class="antb"><i style="width:${Math.round(v * 100)}%"></i></span>`;
if (typeof KISA !== 'undefined') KISA.kant = 'İdman';
/* Önerinin kısa adı: pas, duran top, dinlensin, bek öğrensin */
const antOneri = (p, a) => { const A = ANTRENMAN, s = A.kucuk(A.progAd(p, a)); return A.mevki(a) ? `${s} öğrensin` : s; };
/* Program nereye varıyor, tek cümle: ne zaman bir puan gelir ya da neden durdu */
const antSure = (p, s) => { const N = KR.c.tur.length, z = s.hf / N; return s.dur ? s.dur : p.an === 'din' ? p.ao !== undefined ? 'Toparlanınca çalışmaya döner.' : 'Sen değiştirene kadar sürer.' : s.hf == null ? '' : ANTRENMAN.mevki(p.an) ? `Yaklaşık ${s.hf} hafta kaldı.` : s.gec && typeof p.an !== 'number' ? 'Bu hızla gücünün artması çok uzun sürer.' : s.gec ? `Bu hızla ${ANTRENMAN.sonYas(p, p.an)} yaşına kadar bir puan daha zor.` : `Bu hızla yaklaşık ${z < 1 ? `${s.hf} haftada` : z < 1.25 ? 'bir sezonda' : z < 1.75 ? 'bir buçuk sezonda' : `${Math.round(z)} sezonda`} ${p.an === undefined ? 'gücü ' : ''}${s.son} olur.`; };
/* Liste hep açık gelir (Boğaç, 30.12.2026): her oyuncunun planını menajer kurar, yardımcı yalnız önerir. Önce 30 yaş altı, sonra ötekiler; pencerede sıradaki oyuncuya geçilir */
const antSira = () => [0, 1].flatMap(b => ANTG.flatMap(([, mv]) => KR.P.filter(p => mv.includes(p.mv[0]) && (KY.yasi(p.dog, KR.y) >= 30 ? 1 : 0) === b).sort((x, y) => y.ov - x.ov)));
function karAntrenman(k) {
  const A = ANTRENMAN, O = A.oneriler(KR), n = KR.P.filter(p => O.get(p.id).uy).length, pn = KR.P.filter(p => p.an !== undefined).length, son = KR.haber.find(h => h.m.startsWith('Antrenman: ')), ilk = ilkAdim(KR.c) === 2;
  const sat = p => { const d = drm(p.id), o = O.get(p.id), s = A.durum(KR, p, d); return `<li${o.uy ? ' class="onr"' : ''}><button data-an="${p.id}"><b class="ov">${p.ov}</b><span class="kim"><b translate="no">${e(p.ad)}</b><span>${mvKod(p.mv, p.id)}, ${yasG(KY.yasi(p.dog, KR.y))} yaş ${cubuk(GUN.kond(KR, d))}</span></span><span class="antp${s.dur ? ' drd' : ''}"><b>${s.ad}</b>${s.oran == null || s.dur ? '' : antBar(s.oran)}</span><span class="antn">${antSure(p, s)}</span></button>${o.uy ? `<p class="onrs"><span>Öneri: <b>${antOneri(p, o.an)}</b>. ${o.n}</span><button data-onu="${p.id}">Uygula</button></p>` : ''}</li>`; };
  const S_ = antSira(), grp = L0 => ANTG.map(([ad, mv]) => { const L = L0.filter(p => mv.includes(p.mv[0])); return L.length ? `<h4>${ad}</h4><ul class="pzr antr">${L.map(sat).join('')}</ul>` : ''; }).join(''), G = S_.filter(p => KY.yasi(p.dog, KR.y) < 30), Y_ = S_.filter(p => KY.yasi(p.dog, KR.y) >= 30);
  k.innerHTML = `${ilk ? `<div class="ilk"><h3>Adım 2: Antrenman planını yap</h3><p>Bir oyuncuya dokun ve neye çalışacağını seç. Yardımcının önerisi satırın altında yazar, uygulayıp uygulamamak sana kalmış. Seçmediğin oyuncu genel çalışır, istediğin hafta değiştirirsin.</p><div class="kum"><button class="ana" id="ann">Planlarım hazır</button></div></div>` : ''}<div class="ant1">${son && son.h === KR.c.i + 1 ? `<p class="antg">Geçen hafta: ${e(son.m.slice(11))}</p>` : ''}<h3>Haftanın yükü</h3>${secenek('ant', Object.entries(KY.ANT).map(([a, b]) => [a, b.ad]), KR.ant)}<p class="kck soluk">${KY.ANT[KR.ant].a} Değiştirene kadar her hafta sürer.</p></div>
  <h3>Oyuncu planları</h3><p class="kck soluk">${pn} oyuncunun kendi planı var, ${KR.P.length - pn} oyuncu genel çalışıyor. Plan seçmek için oyuncuya dokun.</p>${n ? `<div class="kum antu"><button id="anu">${n > 1 ? `Yardımcının ${n} önerisini uygula` : 'Yardımcının önerisini uygula'}</button></div>` : ''}
  ${G.length ? `<h3 class="anty">30 yaş altı (${G.length})</h3>${grp(G)}` : ''}${Y_.length ? `<h3 class="anty">30 yaş ve üstü (${Y_.length})</h3><p class="kck soluk">Daha yavaş öğrenirler. Hız ve fizik yakında durur, pas, savunma ve duran top hâlâ gelişir.</p>${grp(Y_)}` : ''}${ilk ? '<div class="kum"><button class="ana" id="ann2">Planlarım hazır</button></div>' : ''}`;
  secBag(k, 'ant', v => KR.ant = v); k.querySelectorAll('[data-an]').forEach(b => b.onclick = () => antKutu(+b.dataset.an, k)); if (n) $('#anu', k).onclick = () => { A.uygula(KR); karKaydet(); karAntrenman(k); };
  k.querySelectorAll('[data-onu]').forEach(b => b.onclick = () => { const p = KR.P.find(x => x.id === +b.dataset.onu); A.onayla(p, O.get(p.id)); karKaydet(); karAntrenman(k); }); k.querySelectorAll('#ann,#ann2').forEach(b => b.onclick = () => { KR.ap = 1; karKaydet(); masada = true; yenile_(); scrollTo(0, 0); });
}
/* Oyuncunun penceresi: özellikleri, sahada ne işe yaradıkları ve programlar. Seçim hemen geçerli olur */
function antKutu(id, k) { const S_ = antSira();
  kutu('<div class="antk"></div>', (d, kapat) => { const ic = $('.antk', d);
    const ciz = odak => {
      const A = ANTRENMAN, p = KR.P.find(x => x.id === id), q = drm(id), yas = KY.yasi(p.dog, KR.y), o = A.oneriler(KR).get(id), s = A.durum(KR, p, q), b = A.ekler(p), kl = p.mv[0] === 'KL', an = p.an === undefined ? null : p.an;
      const dg = (a, ad, ac, kp) => `<button data-pr="${a}" aria-pressed="${String(an) === String(a)}" class="${String(an) === String(a) ? 'acik' : ''}" ${kp ? 'disabled' : ''}><b>${ad}</b><span>${ac}</span></button>`;
      ic.innerHTML = `<div class="ust"><h2 translate="no">${e(p.ad)}</h2>${kapatD}</div><p>${p.mv.map(m => mevAd(m, p.id)).join(', ')}, ${yasG(yas)} yaşında. Gücü <b>${p.ov}</b>, kondisyonu ${q.k}.</p><div class="antd"><p><b>${s.ad}.</b> ${antSure(p, s)}</p>${s.oran == null || s.dur ? '' : antBar(s.oran)}</div>
      <p class="ynt">${o.an === an ? `Yardımcın da aynı fikirde. ${o.n}` : `Yardımcının önerisi: ${antOneri(p, o.an)}. ${o.n}`}</p>${o.an === an ? '' : '<div class="kum"><button id="ano">Öneriyi uygula</button></div>'}
      <h3>Bir özellik</h3><p class="kck soluk">Yalnızca seçtiğin özellik gelişir, öbürleri bekler. Her özelliğin kendi yaşı var: hız erken durur, pas ve duran top bırakana kadar gelişir.</p><div class="anto">${A.adlar(p).map((a, i) => dg(i, `${a} ${p.oz[i]}${b[i] > 0 ? ` <i>+${b[i]}</i>` : ''}`, `${A.isler(p)[i]}. <i class="yss">${A.sonYas(p, i) > 90 ? 'Her yaşta gelişir' : yas > A.sonYas(p, i) ? `${A.sonYas(p, i)} yaşından sonra geriler` : `${A.sonYas(p, i)} yaşına kadar gelişir`}</i>`, an !== i && A.sinir(p, yas, i))).join('')}</div>
      <h3>Başka bir program</h3><div class="anto">${dg('gen', 'Genel', 'Yaşı uygun bütün özellikleri birlikte, yavaş yavaş artar.')}${kl ? '' : dg('dt', `Duran top ${A.dtop(p)}${p.oz[6] ? ` <i>+${A.dtp(p)}</i>` : ''}`, 'Frikik, korner ve penaltıyı daha iyi kullanır. Bu sürede özellikleri artmaz.', an !== 'dt' && A.sinir(p, yas, 'dt'))}${dg('din', 'Dinlensin', 'Daha çabuk toparlanır, yoğun haftada yorulmaz. Bu sürede gelişmez.')}</div>
      ${kl ? '' : `<h3>Yeni mevki</h3><p class="kck soluk">Öğrenince orada tam gücüyle oynar. Bu sürede özellikleri artmaz.</p><div class="anto">${A.yakin(p).map(([m, h]) => { const v = (p.ym || {})[m] || 0; return dg(m, mevAd(m, p.id), v ? `${Math.max(1, Math.ceil((1 - v) * h - .01))} hafta kaldı` : `Yaklaşık ${h} hafta sürer`); }).join('')}</div>`}${(q_ => q_ ? `<div class="kum anss"><button class="ana" id="ans">Sıradaki: <span translate="no">${e(q_.ad)}</span></button></div>` : '')(S_[S_.findIndex(x => x.id === id) + 1])}`;
      if (an == null) { const g = $('[data-pr="gen"]', ic); g.classList.add('acik'); g.setAttribute('aria-pressed', 'true'); }
      const kur = () => { karKaydet(); if (k.isConnected) karAntrenman(k); ciz(1); }; $('.kpt', ic).onclick = kapat; if ($('#ans', ic)) $('#ans', ic).onclick = () => { id = S_[S_.findIndex(x => x.id === id) + 1].id; ciz(1); (ic.closest('.pen>div') || ic).scrollTop = 0; }; if ($('#ano', ic)) $('#ano', ic).onclick = () => { A.onayla(p, o); kur(); };
      ic.querySelectorAll('[data-pr]').forEach(x => x.onclick = () => { const a = x.dataset.pr; A.sec(p, a === 'gen' ? null : /^\d$/.test(a) ? +a : a); kur(); }); if (odak) { const x = $('.anto .acik', ic); if (x) x.focus({ preventScroll: true }); } };
    ciz(); });
}
