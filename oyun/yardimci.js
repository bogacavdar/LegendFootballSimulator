'use strict';
/* Yardımcı antrenör. Maç öncesi raporu kadrolardan, maç içi notları maçta gerçekten olanlardan çıkarır, rastgele laf etmez.
   Plan öğütleri ölçüldü (araclar/plan_dene.js): zayıf takıma savunma + uzun pas + geride bekleme, güçlü takıma hücum yarıyor. */
(function (g) {
const M = g.MOTOR || require('./motor.js');
const saha = T => M.DIZ[T.diz].map((s, k) => { const o = (T.oyuncular || T.L)[T.ilk[k]]; return o && { o, s, v: o.ov * M.uyum(s.m, o) }; }).filter(Boolean);
const enIyi = (L, f) => L.slice().sort((a, b) => f(b) - f(a))[0];
const deg = (o, m) => o.ov * M.uyum(m, o) * (1 - (100 - (o.kond0 ?? 100)) * .0032) * (1 + ((o.mor0 ?? 50) - 50) * .0012);
const kn_ = v => Math.round(v), us = (o, k) => o.yt ? o.yt[k] : 0;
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
  if (dinle.length > 1) S.push({ soru: 1, k: `Hafta içi kupa var, ${dinle.length} kişi yorgun`, n: 1, m: [`Hafta içi ${bil.kupa} maçı var.`, `Yorgunlar: ${dinle.map(x => `${x.o.ad} (${kn_(x.o.kond0)})`).join(', ')}.`, 'Dinlenirlerse o maça taze çıkarlar ama bugün daha zayıf bir takımla oynarız.'], ad: 'Dinlensinler', yap: T => { T.ilk = T.ilk.slice(); dinle.forEach(x => { T.ilk[x.k] = x.i; }); }, ad2: 'Oynasınlar', yap2: T => { T.oynar = { ...T.oynar }; dinle.forEach(x => { T.oynar[x.o.asil ?? x.o.ad] = 1; }); } });
  else if (yildiz) { const k = M.DIZ[A.diz].indexOf(yildiz.s), ys = enIyi(A.oyuncular.map((o, i) => ({ o, i })).filter(q => !A.ilk.includes(q.i) && M.uyum(yildiz.s.m, q.o) >= .9), q => deg(q.o, yildiz.s.m));
    if (ys) S.push({ soru: 1, k: `${M.soy(sorulan.ad)} yorgun`, n: 1, m: `${sorulan.ad} (${sorulan.ov}) yorgun, kondisyonu ${kn_(sorulan.kond0)}. Oynarsa maçın sonuna doğru düşer, sakatlanması da kolaylaşır. Yerine ${ys.o.ad} (${ys.o.ov}) var.`, ad: 'Dinlensin', yap: T => { T.ilk = T.ilk.slice(); T.ilk[k] = ys.i; }, ad2: 'Oynasın', yap2: T => { T.oynar = { ...T.oynar, [sorulan.asil ?? sorulan.ad]: 1 }; } }); }
  // sahadakinden belirgin iyi yedek: en çok iki değişiklik
  const ic = new Set(A.ilk), aday = []; M.DIZ[A.diz].forEach((s, k) => { const o = A.oyuncular[A.ilk[k]]; if (!o || o === sorulan || dinle.length > 1 && dinle.some(x => x.o === o) || (A.oynar || {})[o.asil ?? o.ad]) return; A.oyuncular.forEach((y, i) => { if (ic.has(i)) return; const d = deg(y, s.m) - deg(o, s.m); if (d >= 3) aday.push({ d, i, k, y, o, m: s.m }); }); });
  const kul = new Set(), deg11 = []; aday.sort((p, q) => q.d - p.d).forEach(x => { if (kul.size >= 4 || kul.has('i' + x.i) || kul.has('k' + x.k)) return; kul.add('i' + x.i).add('k' + x.k); const yr = (x.o.kond0 ?? 100) < 80 && (x.y.kond0 ?? 100) - x.o.kond0 > 10;
    deg11.push({ k: `${M.soy(x.o.ad)} yerine ${M.soy(x.y.ad)}`, n: 3, m: yr ? `${x.o.ad} yorgun, kondisyonu ${kn_(x.o.kond0)}. Yerine ${x.y.ad} oynayabilir (${x.y.ov}, kondisyonu ${kn_(x.y.kond0 ?? 100)}).` : `Yedekteki ${x.y.ad} (${kn_(x.y.ov * M.uyum(x.m, x.y))}) bu yerde ${x.o.ad} (${kn_(x.o.ov * M.uyum(x.m, x.o))}) yerine daha iyi.`, ad: `${M.soy(x.y.ad)} oynasın`, yap: T => { if (T.ilk[x.k] === A.ilk[x.k] || !T.ilk.includes(x.i)) { T.ilk = T.ilk.slice(); T.ilk[x.k] = x.i; } } }); });
  if (deg11.length === 1) S.push(deg11[0]); else if (deg11.length) S.push({ k: `Kadroda ${deg11.length} değişiklik`, n: 3, m: deg11.map(x => x.m), ad: 'Hepsini yap', yap: T => deg11.forEach(x => x.yap(T)) });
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
  return { S: ust, H: [...ust, ...S.filter(s => !s.yap && !s.O || is.includes(s) && !ust.includes(s))] };
}
/* Taktiğin sahada ne getirdiği: maçta sayılanlardan kısa satırlar. hep: seçim yoksa atakların dağılımı da yazılır */
function sonuc(mac, t = 0, hep = true) {
  const T = mac.tk[t], R = mac.tk[1 - t], c = T.tac, S = [], n = v => v || 'hiç', YN = { '-1': [0, 'Soldan'], 2: [1, 'Ortadan'], 1: [2, 'Sağdan'] }[T.yon];
  if (YN) { const h = c.h[YN[0]], s = c.s[YN[0]]; S.push(`${YN[1]}: ${h} atak, ${s ? s + ' şut' : 'şut yok'}.${h >= 5 && !s ? ' Oradan sonuç alamıyoruz.' : ''}`); }
  if (T.terc === 1) { const b = Object.entries(c.ob).sort((p, q) => q[1] - p[1])[0]; S.push(`Orta: ${!c.o[0] ? 'henüz yok' : `${c.o[0]} kez denendi, ${c.o[1] ? `${c.o[1]} tanesi bizimkilere ulaştı` : 'hiçbiri bizimkilere ulaşmadı'}`}${b && b[1] > 1 ? `, ${b[1]} kez ${M.soy(T.L[b[0]].ad)}` : ''}.`); }
  if (T.terc === 2) S.push(`Savunmanın arkasına ${c.a[0]} pas denendi${c.a[0] ? c.a[1] ? `, ${c.a[1]} tanesi adamını buldu` : ', hiçbiri adamını bulmadı' : ''}.`);
  if (T.mark >= 0 && R.L[T.mark]) { const m = c.mi === T.mark ? c.m : [0, 0, 0], k = mac.markci(T); S.push(`Markaj: ${R.L[T.mark].kisa}${k ? `, tutan ${k.kisa}` : ''}`+ `. Önde ona ${m[0]} pas atıldı, ${m[1] ? `${m[1]} tanesi kesildi` : 'hiçbiri kesilmedi'}. ${m[2] ? m[2] + ' şut çekti' : 'Şut çekemedi'}.`); }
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
/* Maç içindeki taktik değişikliği ve karşılığı. Her değişiklikte sayıların o anki hali saklanır; öncesi ve sonrası bunların farkıdır.
   mac.tkS: son bilinen taktik ve sayılar, mac.degL: [{ dk, L: [[anahtar, cümle]], s: değişiklik anı, o: önceki dönemin başı }] */
const TKA = ['anlayis', 'pas', 'pres', 'yon', 'terc'];
const kisi = mac => mac.tk.map(t => mac.sahadakiler(t).length);
const anlik = mac => { const [T, R] = mac.tk, i = t => ({ sut: t.ist.sut, pas: t.ist.pas, ok: t.ist.pasOk, xg: t.ist.xg, gol: t.gol }); const kd = t => { const L = mac.sahadakiler(t); return L.reduce((s, q) => s + q[0].kond, 0) / (L.length || 1); }; return { n: kisi(mac), ra: R.anlayis, rh: R.tac.h.slice(), k: [kd(T), kd(R)], sn: mac.sn, t: TKA.map(a => T[a] || 0), a: i(T), r: i(R), h: T.tac.h.slice(), s: T.tac.s.slice(), o: T.tac.o.slice(), p: T.tac.a.slice() }; };
const TKC = { anlayis: v => v > 0 ? 'Hücuma geçtin' : v < 0 ? 'Geri çekildin' : 'Dengeli oyuna döndün', pas: v => ['Kısa pasa geçtin', 'Karışık paslara döndün', 'Uzun topa geçtin'][v], pres: v => ['Presi bıraktın', 'Presi orta sahada kurdun', 'Önde basmaya başladın'][v], yon: v => ({ '-1': 'Soldan yüklendin', 1: 'Sağdan yüklendin', 2: 'Ortadan yüklendin' })[v] || 'Her yandan gelmeye döndün', terc: v => ['Karışık hücuma döndün', 'Ortalara ağırlık verdin', 'Ara paslarına ağırlık verdin'][v] };
function degisim(mac) {
  const y = anlik(mac), e = mac.tkS || y, L = TKA.map((a, i) => y.t[i] !== e.t[i] ? [a, TKC[a](y.t[i]), y.t[i]] : null).filter(Boolean), D_ = mac.degL ||= []; if (!L.length) return; mac.tkS = y;
  const son = D_[D_.length - 1]; if (son && y.sn - son.s.sn < 240) { son.L = [...son.L.filter(q => !L.some(z => z[0] === q[0])), ...L]; return; }   // art arda yapılan değişiklikler tek hamledir
  if (y.sn - (mac.durum ? mac.durum.dk * 60 : 0) < 60) return;   // ilk düdükten önceki seçim değişiklik sayılmaz
  D_.push({ dk: mac.dakikaYazi(), L, s: y, o: son ? son.s : null });
}
/* Değişikliklerin öncesi ve sonrası: en az on dakikası dolmuş son üç değişiklik */
function etki(mac) {
  const D_ = mac.degL || [], simdi = anlik(mac), bos = { sn: (mac.durum ? mac.durum.dk : 0) * 60, a: {}, r: {}, h: [0, 0, 0], s: [0, 0, 0], o: [0, 0], p: [0, 0] }, f = (x, y, k, q) => (y[k][q] || 0) - (x[k][q] || 0), yz = v => '%' + Math.round(v * 100), n1 = v => v.toFixed(1).replace('.', ','), C = [];
  D_.forEach((d, n) => { const A = d.o || bos, B = d.s, E = D_[n + 1] ? D_[n + 1].s : simdi, d1 = (B.sn - A.sn) / 60, d2 = (E.sn - B.sn) / 60, on = d1 >= 10; if (d2 < 10) return void (D_[n + 1] || C.push({ dk: d.dk, ad: d.L.map(q => q[1]), m: ['Karşılığını görmek için henüz erken.'] }));
    const isb = k => [f(A, B, k, 'ok') / (f(A, B, k, 'pas') || 1), f(B, E, k, 'ok') / (f(B, E, k, 'pas') || 1)], hiz = k => [f(A, B, k, 'sut') / d1 * 15, f(B, E, k, 'sut') / d2 * 15], S = [];
    for (const [a, , v] of d.L.slice(0, 2)) {
      if (a === 'pas') { const [x, y] = isb('a'); S.push(on ? `İsabetli pasımız ${yz(x)} idi, ${yz(y)} oldu.` : `İsabetli pasımız ${yz(y)}.`); }
      else if (a === 'pres') { const [x, y] = isb('r'); S.push(on ? `Rakibin isabetli pası ${yz(x)} idi, ${yz(y)} oldu.` : `Rakibin isabetli pası ${yz(y)}.`); }
      else if (a === 'anlayis') { const [x, y] = hiz('a'), [p, q] = hiz('r'); S.push(...on ? [`Çeyrek saatte şutumuz ${n1(x)} idi, ${n1(y)} oldu.`, `Rakibinki ${n1(p)} idi, ${n1(q)} oldu.`] : [`Çeyrek saatte şutumuz ${n1(y)}, rakibinki ${n1(q)}.`]); }
      else if (a === 'yon' && v) { const i = { '-1': 0, 2: 1, 1: 2 }[v], pay = (X, Y) => (Y.h[i] - X.h[i]) / (Y.h.reduce((t, z) => t + z, 0) - X.h.reduce((t, z) => t + z, 0) || 1), s = E.s[i] - B.s[i]; S.push(`Ataklarımızın ${yz(pay(B, E))} kadarı oradan geldi${on ? `, önce ${yz(pay(A, B))} idi` : ''}.`, s ? `${s} şut çıktı.` : 'Şut çıkmadı.'); }
      else if (a === 'terc' && v) { const k = v === 1 ? 'o' : 'p', y = E[k][0] - B[k][0], z = E[k][1] - B[k][1]; S.push(`${y} ${v === 1 ? 'orta' : 'ara pası'} denedik, ${z ? `${z} tanesi yerini buldu` : 'hiçbiri yerini bulmadı'}.`); } }
    const g = f(B, E, 'a', 'gol'), y = f(B, E, 'r', 'gol'); S.push(g || y ? `O dönemde skor ${g}-${y}.` : 'O dönemde gol olmadı.'); C.push({ dk: d.dk, ad: d.L.map(q => q[1]), m: S }); });
  return C.slice(-3);
}
/* Son önemli değişiklik neden tuttu ya da tutmadı: önceki ve sonraki dönemin sayıları karşılaştırılır. { b: başlık, m: cümleler, o: öneri } */
function neden(mac) {
  const D_ = mac.degL || [], simdi = anlik(mac), bos = { sn: (mac.durum ? mac.durum.dk : 0) * 60, a: {}, r: {}, rh: [0, 0, 0] };
  for (let n = D_.length - 1; n >= 0; n--) {
    const d = D_[n], A = d.o || bos, B = d.s, E = D_[n + 1] ? D_[n + 1].s : simdi, d1 = (B.sn - A.sn) / 60, d2 = (E.sn - B.sn) / 60; if (d1 < 10 || d2 < 12 || !B.k) continue;
    const f = (X, Y, k, q) => (Y[k][q] || 0) - (X[k][q] || 0), hz = (X, Y, k, dk) => f(X, Y, k, 'sut') / dk * 15, is = (X, Y, k) => f(X, Y, k, 'ok') / (f(X, Y, k, 'pas') || 1), or = (X, Y) => { const t = Y.rh.map((v, i) => v - ((X.rh || [])[i] || 0)); return [t[1], t[1] / (t[0] + t[1] + t[2] || 1)]; };
    const fr = hz(B, E, 'a', d2) - hz(B, E, 'r', d2) - hz(A, B, 'a', d1) + hz(A, B, 'r', d1), iyi = fr >= .6, kotu = fr <= -.6, L = Object.fromEntries(d.L.map(q => [q[0], q[2]])), v = k => k in L, ri = is(B, E, 'r') - is(A, B, 'r'), bi = is(B, E, 'a') - is(A, B, 'a'), [on, op] = or(B, E), op1 = or(A, B)[1], gA = f(B, E, 'a', 'gol'), gR = f(B, E, 'r', 'gol'), son_ = mac.tk[0].gol - mac.tk[1].gol; let m, o = null;
    /* Kırmızı kart her şeyin önünde gelir: ondan sonraki sayıları değişikliğe yazmak yanlış olur */
    const kr = i => B.n && E.n && E.n[i] < B.n[i] ? (mac.olay.filter(q => q.tur === 'kirmizi' && q.t === i).pop() || {}).dk : null, k0 = kr(0), k1 = kr(1);
    if (k0) return { b: 'Değişiklik ne getirdi?', m: [`${d.dk}. dakika: ${d.L[0][1]}.`, `${k0}. dakikada eksik kaldık, bundan sonrası başka bir maçtı.`, iyi ? 'Buna rağmen rakipten daha iyi oynadık.' : kotu ? 'Rakibin şutları o andan sonra arttı.' : 'Buna rağmen oyunun dengesi bozulmadı.'], o: 'Eksik kalınca önce boşalan yeri kapatıp geri çekilelim.' };
    if (k1) return { b: 'Değişiklik ne getirdi?', m: [`${d.dk}. dakika: ${d.L[0][1]}.`, `${k1}. dakikada rakip eksik kaldı.`, iyi ? 'Üstünlüğümüzün çoğu oradan geldi.' : 'Bir kişi fazlayla daha iyisini yapmalıydık.'], o: iyi ? null : 'Rakip eksikken topu kanatlara açıp onları koşturalım.' };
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
    return { b: iyi ? sk ? 'Değişiklik ne getirdi?' : 'Değişiklik neden tuttu?' : kotu ? 'Değişiklik neden tutmadı?' : 'Değişiklik ne getirdi?', m: [`${d.dk}. dakika: ${d.L[0][1]}.`, m, sk].filter(Boolean), o };
  } return null;
}
/* Maç içi: her hamleden sonra not(h) çağrılır, söyleyecek bir şey varsa cümle döner */
function izle(mac) {
  if (!mac.tkS) mac.tkS = anlik(mac);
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
  const o = ({ '-2': 'Çok geride bekledik', '-1': 'Geride bekledik', 0: 'Dengeli oynadık', 1: 'Hücuma çıktık', 2: 'Her şeyimizle hücum ettik' })[T.anlayis], p = ['kısa pasla kurduk', '', 'uzun topla çıktık'][T.pas], q = T.pres === 2 ? 'önde bastık' : T.pres === 0 ? 'kendi sahamızda karşıladık' : '', w = { '-1': 'soldan yüklendik', 1: 'sağdan yüklendik', 2: 'ortadan yüklendik' }[T.yon] || '';
  const den = [o, p, q, w].filter(Boolean), say = `Gol beklentisi ${n1(x)}-${n1(y)}, şutlar ${T.ist.sut}-${R.ist.sut}.`;
  const ise = (g > 0 ? f >= .3 ? 'Evet. Hem kazandık hem daha iyi fırsat bulduk.' : f > -.3 ? 'Kazandık ama maç ortadaydı.' : 'Kazandık ama rakip daha iyi fırsat buldu. Her hafta böyle olmaz.' : g < 0 ? f >= .3 ? 'Oyun olarak evet. Fırsatı bulduk, bitiremedik.' : f > -.3 ? 'Başa baş oynadık, ayrıntılarda kaybettik.' : 'Hayır. Rakip bizden iyi fırsat buldu.' : f >= .3 ? 'Oyun bizdeydi, gol eksik kaldı.' : f > -.3 ? 'Ne iyi ne kötü. Beraberlik maçın hakkı.' : 'Puanı zor kurtardık, rakip daha iyi fırsat buldu.');
  const rs = R.tac.s.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]), ts = T.tac.h.map((h, i) => [h, T.tac.s[i], i]).filter(a => a[0] >= 5).sort((a, b) => b[1] / b[0] - a[1] / a[0])[0]; let s;
  if (T.ist.ofsayt >= 4) s = `${T.ist.ofsayt} kez ofsayta düştük. Ara pasını azaltmak ya da daha sabırlı oynamak iyi gelir.`;
  else if (rs[0][0] >= 4 && rs[0][0] >= (rs[0][1] === 1 ? 4 : 1.5) * Math.max(1, rs[1][0])) s = rs[0][1] === 1 ? `Rakip ${rs[0][0]} şutunu ortadan buldu. Orta sahayı kalabalık tutalım.` : `Rakip ${rs[0][0]} şutunu ${rs[0][1] ? 'sol' : 'sağ'} kanadımızdan buldu. O bekin önüne destek koyalım.`;
  else if (T.ist.sut >= 9 && T.ist.xg / T.ist.sut < .075) s = `${T.ist.sut} şut çektik ama çoğu zor yerdendi. ${T.pas ? 'Kısa pasla kaleye biraz daha yaklaşalım.' : 'Kısa pas tek başına yetmedi, zayıf kanatlarına yüklenmeyi deneyelim.'}`;
  else if (T.yor > 36) s = mac.durum ? 'Takım maçın sonunda bitti. O dakikaya kadar yorulmuş bir kadroyla başladın.' : mac.szn ? 'Takım maçın sonunda bitti. Önümüzdeki maçta birkaç kişiyi dinlendirelim.' : 'Takım maçın sonunda bitti. Presi biraz düşürüp değişiklikleri erken yapmak iyi gelir.';
  else if (T.terc === 1 && T.tac.o[0] >= 4 && T.tac.o[1] / T.tac.o[0] < .25) s = T.tac.o[1] ? `${T.tac.o[0]} ortanın ${T.tac.o[1]} tanesi yerini buldu. Bu kadroyla yerden oynamak daha doğru.` : `${T.tac.o[0]} orta açtık, hiçbiri yerini bulmadı. Bu kadroyla yerden oynamak daha doğru.`;
  else if (T.ist.sut >= 10 && T.ist.isabet / T.ist.sut < .3) s = `${T.ist.sut} şutun yalnızca ${T.ist.isabet} tanesi kaleyi buldu. Antrenmanda bitiriciliğe bakalım.`;
  else if (ts && ts[1] / ts[0] >= .35) s = `En verimli yerimiz ${TR_[ts[2]]} taraftı: ${ts[0]} atakta ${ts[1]} şut. Oradan daha çok gelebiliriz.`;
  else if (f < -.3) s = g > 0 ? 'Kazandık ama her maçta bu kadar pozisyon verirsek canımız yanar. Arkayı biraz toparlayalım.' : 'Bu plan bu rakibe yetmedi. Aynı güçte biriyle oynarken başka bir düzen deneyelim.';
  else s = 'Büyük bir değişiklik gerekmiyor. Aynı oyunu çok tekrar edersek rakipler ezberler, onu unutmayalım.';
  const nd = t ? null : neden(mac); return [['Ne denedik?', den], ['İşe yaradı mı?', [ise, say]], ...(nd ? [[nd.b, nd.m]] : []), ['Sırada ne var?', [nd && nd.o || s]]];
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
const D = { etki, rapor, yorum, izle, sonuc, analiz, oda };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.YARDIMCI = D;
})(typeof window !== 'undefined' ? window : globalThis);
