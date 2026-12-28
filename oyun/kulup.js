'use strict';
/* Kulüp sayfası. data-klb="<takımın adı>" taşıyan her yere dokununca açılır: kimliği, hocası, bu sezonu, kadrosu, kupaları, son on sezonu.
   Geçmiş kulup/<LİG>.js dosyasından gelir, yıl her yerde sezonun başladığı yıldır. Sayfa oyunun o gününü gösterir, ileride olacakları bilmez: kariyerde başladığın yıla kadar gerçek tarih, sonrası senin kariyerinde olanlar (KR.ksm, KR.gecmis). Kariyerde oynanmayan yarışlar gerçekteki gibi bitmiş sayılır.
   Dışarıya üç ad verir: KULUP (veri dosyaları çağırır), kulupAc(ad), kulupYaz(kariyer) */
(() => {
const VK = {}, YOL = {}; let SON = null, YER = null, AVD = {};   /* SON: ekrandaki yarışma, YER: kulüp -> lig -> yılları, AVD: yılın Avrupa dosyası */

/* ---------- veri ---------- */
window.KULUP = (kod, d) => { VK[kod] = d; };
const veriAl = kod => YOL[kod] ||= new Promise(ok => { const x = document.createElement('script'), bit = () => { x.remove(); if (!VK[kod]) YOL[kod] = null; ok(); }; x.src = veriYolu(`kulup/${kod}.js`); x.onload = x.onerror = bit; document.head.append(x); });
/* Ligin kaçıncı basamak olduğu: birinci ligler 1, alt ligler kodundaki sayı (E2, D3) */
const KAT = l => +l[1] || 1, UST = l => KAT(l) < 2, zincir = l => SZ.ZINCIR.find(z => z.includes(l)) || [l], yerleri = ad => { if (!YER) { YER = {}; for (const l in LIGLER) for (const y in LIGLER[l]) if (!LIGLER[l][y].kurgu) for (const u in LIGLER[l][y].t) ((YER[u] ||= {})[l] ||= []).push(+y); } return YER[ad] || {}; };
const ligi = (ad, y) => Object.keys(LIGLER).find(l => LIGLER[l][y] && LIGLER[l][y].t[ad]) || '';
/* Kaydının durabileceği dosyalar: oynadığı lig, o yıla en yakın öteki ligleri, sonra Avrupa */
function dosyalar(s) {
  if (!s.y) return []; if (s.milli) return ['ULKE']; const Y = yerleri(s.ad), uz = l => Math.min(...Y[l].map(k => Math.abs(k - s.y)));
  return [...new Set([...Object.keys(Y).sort((a, b) => (b === s.l) - (a === s.l) || uz(a) - uz(b)).map(l => SZ.birinci(l)), 'AV'])];
}
/* Ülkelerin turnuva dosyalarındaki eski adı da tanınır (Batı Almanya) */
const satiri = (s, T) => T[s.ad] || (s.milli ? T[Object.keys(MILLI.konf).find(u => MILLI.icinde({ [s.ad]: 1 }, u))] : null);
/* undefined: daha yüklenmedi, null: kaydı yok */
const kayit = s => { for (const k of dosyalar(s)) { if (!VK[k]) return undefined; const v = satiri(s, VK[k]); if (v) return v; } return null; };
const getir = async s => { for (const k of dosyalar(s)) { await veriAl(k); const v = VK[k] && satiri(s, VK[k]); if (v) return v; } return null; };

/* ---------- kariyerin tarihi ---------- */
/* Biten yarışların sonucu kayda geçer: K.ksm = [{ y, l: lig, u: ligin son sırası, k: ülke kupası, cl, ue, mt: [turnuva, şampiyon] }], yeniden eskiye. Kaç kez çağrılırsa çağrılsın aynı şeyi yazar; yeni bir şey yazdıysa true döner */
const MTUR = q => /dunya/.test(q) ? 'dk' : /avrupa/.test(q) ? 'av' : /copa/.test(q) ? 'ka' : /afrika/.test(q) ? 'af' : 'as';
function kulupYaz(K) {
  if (!K || !K.c) return false; let yeni = false; const L = K.ksm ||= [], c = K.c, S = K.sonSira, m = K.mt && K.mt.c;
  const koy = (y, d) => { let x = L.find(q => q.y === y); if (!x) { L.push(x = { y }); L.sort((a, b) => b.y - a.y); } for (const a in d) if (d[a] != null && JSON.stringify(x[a]) !== JSON.stringify(d[a])) { x[a] = d[a]; yeni = true; } };
  if (S && S.u && S.u.length) koy(S.y, { l: S.l, u: S.u }); if (c.bitti) koy(c.yl ?? K.y, { l: c.lg || K.l, u: SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)).map(x => c.takimlar[x.i].ad) });
  if (K.sonKupa) koy(K.sonKupa.y, { k: K.sonKupa.u }); for (const q of K.kup || []) if (q.bitti && q.sampiyon != null && q.kod !== 'sk') koy(q.yl ?? K.y, { [q.kod === 'yk' ? 'k' : q.kod === 'cl' ? 'cl' : 'ue']: q.takimlar[q.sampiyon].ad });
  if (m && m.bitti && !m.eleme && m.sampiyon != null) koy(K.mt.tr.y, { mt: [MTUR(K.mt.tr.s), m.takimlar[m.sampiyon].ad] }); return yeni;
}
/* Kariyerin o sezon için bildikleri. Kaydı olmayan eski sezonlarda oyuncunun kendi geçmişi kadarı */
const yazili = y => { const S = (KR.ksm || []).find(x => x.y === y) || {}, g = KR.gecmis.find(x => x.y === y); return { ...S, g, l: S.l || (g ? g.l : y === KR.y ? KR.l : '') }; };
const ulkesi_ = l => l && SZ.LIGA[l] ? SZ.LIGA[l][1] : '', kariyerde = (s, y) => s.kar && y >= KR.bas + (s.milli ? 1 : 0);

/* ---------- kupalar ---------- */
const KSIRA = ['l', 'k', 'cl', 'ue', 'kg', 'kf', 'd2', 'd3', 'dk', 'av', 'ka', 'af', 'as'], KAD = { l: 'Lig şampiyonluğu', kg: 'Kupa Galipleri Kupası', kf: 'Konferans Ligi', d2: '2. lig şampiyonluğu', d3: '3. lig şampiyonluğu', dk: 'Dünya Kupası', av: 'Avrupa Şampiyonası', ka: 'Copa América', af: 'Afrika Uluslar Kupası', as: 'Asya Kupası' };
const avrupa = (k, y) => KUPALAR.avrAd(k === 'cl' ? 'cl' : 'uefa', y), yerel = (l, y) => { if (!l) return 'Yerel kupa'; const o = SZ.ligOz(l).eski; return o && y < o[0] ? `${o[1]} Kupası` : SZ.LIGA[l][2]; };
const kupaAd = (s, k, y) => k === 'k' ? yerel(s.l, y) : k === 'cl' || k === 'ue' ? avrupa(k, y) : KAD[k], yilAd = (s, y, k) => s.milli ? String(y) : SZ.sezonAd(y, k === 'cl' || k === 'ue' || k === 'kg' || k === 'kf' ? '' : s.l);
/* Kulüp o kupayı o yıl aldı mı */
function aldi(s, k, y) {
  const ad = s.ad, b = s.V && s.V.b || {}, lig_ = k === 'l' || k === 'd2' || k === 'd3', birinci = l => !!LIGLER[l] && SZ.sampiyonu(l, y) === ad;
  const gercek = y < s.y && (k === 'l' ? (b.l || []).includes(y) || Object.keys(LIGLER).some(l => UST(l) && birinci(l)) : lig_ ? Object.keys(yerleri(ad)).some(l => 'd' + KAT(l) === k && birinci(l)) : (b[k] || []).includes(y));
  if (!kariyerde(s, y)) return gercek; const K = yazili(y), g = K.g, bos = gercek && !s.ben.has(y), yarim = !!g && g.son === 'Görevden alındı';
  if (s.milli) return K.mt && K.mt[0] === k ? K.mt[1] === ad : bos; const gl = ligi(ad, y);
  if (lig_) { if ((UST(K.l) ? 'l' : 'd' + KAT(K.l)) === k) { if (K.u && K.u.includes(ad)) return K.u[0] === ad; if (!K.u && g && g.sam === ad) return true; } return bos && gl !== K.l; }
  const benim = q => !!g && (g.kup || []).some(([a, d]) => a === q && d === 'Şampiyon');
  if (k === 'k') return (K.k || !yarim) && (K.u && K.u.includes(ad) || ulkesi_(gl || s.l) === ulkesi_(K.l)) ? K.k ? K.k === ad : !!g && g.klp === ad && benim(yerel(g.l, y)) : bos;
  if (k !== 'cl' && k !== 'ue') return bos; const q = avrupa(k, y); if (K[k]) return K[k] === ad; return g && !yarim && (g.kup || []).some(x => x[0] === q) ? g.klp === ad && benim(q) : bos;
}
function kupalari(s) {
  const b = s.V && s.V.b || {}, R = {}, kr = s.kar ? Array.from({ length: s.y - KR.bas + 1 }, (_, n) => KR.bas + n) : [], tek = !s.kar && s.c && s.c.bitti && s.c.sampiyon === s.i ? s.milli ? MTUR(s.c.ad.toLocaleLowerCase('tr').replace('ü', 'u')) : UST(s.l) ? 'l' : 'd' + KAT(s.l) : '';
  for (const k of s.milli ? KSIRA.slice(8) : KSIRA.slice(0, 8)) { const L = k === 'l' ? Object.keys(yerleri(s.ad)).filter(UST) : Object.keys(yerleri(s.ad)).filter(l => 'd' + KAT(l) === k), Y = new Set([...(b[k] || []), ...L.flatMap(l => yerleri(s.ad)[l] || []), ...(L.length ? kr.filter(y => y > KY.SON) : []), ...kr]), O = [...Y].filter(y => y <= s.y && aldi(s, k, y)); if (tek === k) O.push(s.y); if (O.length) R[k] = O.sort((a, b) => a - b); }
  return R;
}
const SAY = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'], say = n => SAY[n] || String(n), basla = q => q[0].toLocaleUpperCase('tr') + q.slice(1);
/* "üç lig, iki kupa". İngilizcede tekil ile çoğul, "iki Dünya Kupası" ile "2002 Dünya Kupası" karışmasın diye her parça "iki tane ..." diye ayrı çevrilir */
const kupaYaz = (s, R) => KSIRA.filter(k => R[k] && R[k].length).map(k => { const n = say(R[k].length), a = k === 'l' ? 'lig' : k === 'k' ? 'kupa' : kupaAd(s, k, R[k][R[k].length - 1]); return DIL.en ? DIL.cev(`${n} tane ${a}`) : `${n} ${a}`; }).join(', ');

/* ---------- hangi takım ---------- */
/* Kadrosu hiçbir yarışmada tam durmayan takım (elenen yabancıların kadrosu kayıtta kısalır, .oz): kulüp o yılın dünyasından, milli takım turnuva dosyasından kurulur. .eks: maç sayıları yalnızca golcülerde kalmış, listede gösterilmez */
function dunyadan(ad, c) {
  if (!SON || !SON.kar) return null; let L = null;
  if (c && c.kod === 'mt') { const T = !c.eleme && KD[KR.mt.tr.s], u = T && MILLI.icinde(T, ad); if (u) L = T[u].map(o => [...o.slice(0, 7), 0, '']); }
  else if (KV) { const W = KY.dunya(KR, KV), l = Object.keys(W).find(l => W[l][ad]), A = AVD[KR.y] || AVR[KR.y], Q = l ? W[l][ad] : A && A[ad] && A[ad][2]; if (Q) L = Q.map(o => KY.lg(o)); }
  return L ? SZ.takim({ ad, yl: KR.y, renk: forma(ad)[0], L }) : null;
}
function durum(ad, i) {
  const kar = !!(SON && SON.kar), Y = !SON ? [] : kar ? [KR.c, ...KUPALAR.tumu(KR)] : [SON]; let c = null, n = -1, t = null;
  for (const q of Y) { const T = q.takimlar; n = i != null && T[i] && T[i].ad === ad ? +i : T.findIndex(x => x.ad === ad); if (n >= 0) { c = q; t = T[n]; break; } }
  if (!t || t.oz) { const q = dunyadan(ad, c); if (q && t) q.L.forEach((o, j) => { const k = t.L.findIndex(x => o[10] > 0 ? x[10] === o[10] : x[0] === o[0]); if (k >= 0) q.d[j].kx = t.d[k].kx; q.eks = 1; }); t = q || t; } if (!t) return null;
  const milli = !!c && (kar ? c.kod === 'mt' : c.lg === 'X'), y = kar ? KR.y + (milli ? 1 : 0) : c.yl || 0, l = milli ? '' : kar ? c === KR.c ? KR.l : ligi(ad, KR.y) : y ? c.lg : '', ben = new Set();
  if (kar && milli) { if (KR.mt && KR.mt.u === ad) for (let k = KR.mt.bas + 1; k <= y; k++) ben.add(k); for (const m of KR.mil || []) if (m.u === ad) ben.add(m.y); } else if (kar) { for (const g of KR.gecmis) if (g.klp === ad) ben.add(g.y); if (KR.klp === ad) ben.add(KR.y); } else if (y && t.insan != null) ben.add(y);
  return { ad, c, i: n, t, kar, milli, y, l, ben, hoca: t.insan != null && c.takimlar.filter(x => x.insan != null).length > 1 ? t.insan : 'Sen' };
}
/* Hocaların dönemleri, eskiden yeniye: [ad, ilk sezon, son sezon, geçici mi]. Oyuncunun çalıştırdığı sezonların hocası oyuncudur, bitmemiş dönemin sonu bu sezondur */
function donemler(s) {
  /* Kariyerdeki ezeli rakip kurgudur, çalıştırdığı yıllarda kulübün hocası o görünür */
  const D = [], rk = s.kar && !s.milli ? DEFTER.hocaYil(KR, s.ad) : {}; for (const [ad, a, b, g] of s.V && s.V.h || []) { const son = Math.min(b || 9999, s.y); let bas = null; for (let k = a; k <= son + 1; k++) { if (k <= son && !s.ben.has(k) && !rk[k]) bas ??= k; else if (bas != null) { D.push([ad, bas, k - 1, g]); bas = null; } } }
  for (const k of Object.keys(rk).map(Number).filter(k => k <= s.y && !s.ben.has(k)).sort((a, b) => a - b)) { const z = D[D.length - 1]; if (z && z[0] === rk[k] && z[2] === k - 1) z[2] = k; else D.push([rk[k], k, k]); }
  const n = D.length; for (const k of [...s.ben].sort((a, b) => a - b)) { const z = D[D.length - 1]; if (D.length > n && z[2] === k - 1) z[2] = k; else D.push([s.hoca, k, k]); }
  return D.map((x, j) => [x, j]).sort((a, b) => a[0][1] - b[0][1] || a[1] - b[1]).map(x => x[0]);
}
/* Maçtaki ilk 11'in aynısı. Kopyayla çalışır: SZ.kadro eksik takımın sakatını iyileştirebilir */
function onBir(s) {
  const { c, i, t } = s; if (t.oz || t.d.filter(d => !d.st).length < 11) return null; const k = { ...t, d: t.d.map(d => ({ ...d, kc: d.kc && JSON.parse(JSON.stringify(d.kc)) })) };
  try { let K; if (c && !c.takimlar[i].oz) { const T = c.takimlar.slice(); T[i] = k; K = SZ.kadro({ ...c, takimlar: T }, i); if (t.insan == null) t.dz = k.dz; /* maç günü aynı diziliş çıkar */ } else K = SZ.kadro({ tip: 'lig', takimlar: [k], yl: s.y }, 0); M.Mac.prototype.hatlar.call(null, K.h = { L: K.oyuncular, ilk: K.ilk, diz: K.diz }); K.g = M.guc(K.oyuncular, K.ilk, K.diz); return K; } catch { return null; }
}
/* O sezonki sırası: { l, s }. null: üst ligde değildi, 0: kaydı yok, undefined: o yılın tablosu yok */
function sirasi(s, y) {
  let atla = ''; if (kariyerde(s, y)) { const K = yazili(y), g = K.g, n = K.u ? K.u.indexOf(s.ad) : -1; if (n >= 0) return { l: K.l, s: n + 1 }; if (!K.u && g && g.klp === s.ad && g.son !== 'Görevden alındı') return { l: g.l, s: g.s }; if (!K.u && g && g.sam === s.ad) return { l: g.l, s: 1 }; if (K.l && ligi(s.ad, y) === K.l) { if (!K.u) return 0; atla = K.l; } }
  for (const l in LIGLER) if (l !== atla && LIGLER[l][y] && LIGLER[l][y].t[s.ad]) return { l, s: LIGLER[l][y].t[s.ad][1] }; return s.l && LIGLER[s.l][y] ? null : undefined;
}

/* ---------- sayfa ---------- */
const sayi = n => n.toLocaleString(DIL.en ? 'en' : 'tr'), inci = n => DIL.en ? DIL.sira(n) : `${n}.`, kont_ = (a, b) => (Math.max(isik(a), isik(b)) + .05) / (Math.min(isik(a), isik(b)) + .05);
/* Kulübün rengi masadaki başlıkla aynı yerden gelir */
const renkler = (ad, yl) => { if (typeof renkTakim === 'function') return renkTakim(ad, yl); const [a, b] = forma(ad, yl), y = ustyazi(a); return { kb: a, ky: y, km: y, kd: b, kc: [a, b].find(x => kont_(x, '#101f19') >= 4.5) || '#f4f4f4' }; };
/* 1905'te, 1907'de, 1910'da */
const yilEki = y => { const n = y % 10, t = y % 100; return n ? ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'][n] : t ? { 10: 'da', 20: 'de', 30: 'da', 40: 'ta', 50: 'de', 60: 'ta', 70: 'te', 80: 'de', 90: 'da' }[t] : 'de'; };
/* 1996-2000: ilk sezonun başından son sezonun bitişine */
const aralik = (s, a, b) => s.milli || SZ.sezonAd(b, s.l).length === 4 ? a === b ? `${a}` : `${a}-${b}` : `${a}-${b + 1}`;

/* Şehir adı kulüp adıyla karışır (Roma), İngilizcesi "Roma şehri" satırından gelir. Kariyerde büyüttüğün stat burada da büyür */
const sehir = a => SZ.kulupYer(DIL.en && DIL.var_(`${a} şehri`) ? DIL.cev(`${a} şehri`) : a), yeri = (s, n) => s.kar && !s.milli && KR.klp === s.ad && KR.ts && KR.ts.stat > KR.ts.b0 ? Math.round(n * KY.statC(KR) / 10) * 10 : n;
/* O yıl başka adla oynayan kulübün bilinen adı ya da eski adı */
const otekiAd = s => { const y = s.y, a = SZ.kulAd(s.ad, y), L = SZ.kulAdlar(s.ad); if (!y || L.length < 2) return ''; if (a !== s.ad && SZ.kulAd(s.ad, 2099) === s.ad) return `Bugünkü adı: ${SZ.kulupYer(e(s.ad))}`; const E = []; for (let k = y - 1; k >= 1975; k--) { const x = SZ.kulAd(s.ad, k); if (x !== a && !E.includes(x)) E.push(x); } const V = E.filter(x => x !== s.ad || SZ.kulAd(s.ad, 1975) === x); return V.length ? `Eski adı: ${V.map(x => SZ.kulupYer(e(x))).join(', ')}` : ''; };
function kimlik(s, K) {
  const V = s.V || {}, t = s.t, st = (V.st || []).filter(x => x[1] <= s.y && (!x[2] || x[2] >= s.y)).pop(), k = V.k && V.k <= s.y ? `${V.k}'${yilEki(V.k)} kuruldu` : '', G = s.c && s.c.tip === 'lig' ? s.c.takimlar.filter(x => x.guc > t.guc).length + 1 : 0, v = n => Math.round(n);
  const yer = s.milli ? 'Milli takım' : V.s ? e(sehir(V.s)) : t.yil ? `${t.yil} kadrosu` : '', oteki = s.milli ? '' : otekiAd(s), S = [yer && `<p class="klb">${yer}</p>`, oteki && `<p>${oteki}</p>`, k && !s.milli && `<p>${k}</p>`, st && `<p><span>${e(SZ.kulupYer(st[0]))}</span>${st[3] ? `, <span class="klw">${sayi(yeri(s, st[3]))} kişilik</span>` : ''}</p>`].filter(Boolean);
  return `<section class="klk${S.length || s.yuk ? '' : ' klz'}">${formaSvg(...forma(s.ad, s.y || undefined), '')}<div class="kly">${t.insan != null ? `<p class="klm">${s.hoca === 'Sen' ? 'Senin takımın' : e(s.hoca)}</p>` : ''}${S.join('')}</div>${K ? `<ul class="kln"><li><b>${v(K.g)}</b><span>Güç</span></li><li><b>${v(K.h.sav)}</b><span>Savunma</span></li><li><b>${v(K.h.ort)}</b><span>Orta saha</span></li><li><b>${v(K.h.huc)}</b><span>Hücum</span></li></ul>` : ''}${K && G ? `<p class="klr">${G === 1 ? 'Kâğıt üstünde ligin en güçlüsü.' : `Kâğıt üstünde ligin ${G}. gücü.`}</p>` : ''}</section>`;
}
/* Kupa kulüpte sezonun son hocasına, milli takımda o yılın ilk hocasına yazılır: kulüp hocayı sezon içinde, milli takım turnuvadan sonra değiştirir. Sezon içindeki değişimin günü bilinmez, sezon ilerledikçe görünür (iki hocada ikincisi yarı sezonda) */
function hocaBolum(s) {
  if (!s.y) return ''; const D = donemler(s), son = y => D.filter(d => d[1] <= y && d[2] >= y)[s.milli ? 'shift' : 'pop'](), lig = s.milli ? null : s.kar ? KR.c : s.c, iler = !lig ? 0 : lig.bitti ? 1 : lig.i / lig.tur.length, sim = D.filter(d => d[2] >= s.y).filter((_, j, A) => j <= Math.floor(A.length * iler)), once = D.filter(d => d[2] < s.y).slice(-8).reverse(), al = f => Object.fromEntries(Object.entries(s.K).map(([k, L]) => [k, L.filter(y => { const d = son(y); return d && f(d); })])); if (!D.length) return '';
  const yaz = ([ad, a, , gec], j) => { const ben = s.ben.has(s.y), n = s.y - a + 1, R = kupaYaz(s, al(d => d[0] === ad)), eski = D.filter(d => d[0] === ad && d[2] < a).pop(), ek = ben ? 'n' : '', b = s.milli ? 'yılı' : 'sezonu';
    return `<p class="klb">${e(ad)}</p><p>${sim.length > 1 ? j ? 'Sezon içinde geldi. ' : 'Sezona o başladı. ' : ''}${gec ? 'Geçici olarak görevde. ' : j && n === 1 ? '' : n === 1 && eski ? `Bu ${s.milli ? 'yıl' : 'sezon'} geri döndü${ek}. ` : `${n === 1 ? 'İlk' : `${n}.`} ${b}${ek}. `}${ben && n > 1 ? `Göreve ${yilAd(s, a)} ${s.milli ? 'yılında' : 'sezonunda'} geldin. ` : ''}${eski ? `Daha önce ${eski[1] === eski[2] ? `${yilAd(s, eski[1])} ${s.milli ? 'yılında' : 'sezonunda'}` : `${aralik(s, eski[1], eski[2])} arasında`} da buradaydı${ben ? 'n' : ''}. ` : ''}${R ? `Burada ${R} kazandı${ek}.` : ''}</p>`; };
  const liste = `<ul>${once.map(d => { const R = kupaYaz(s, al(x => x === d)); return `<li><span>${aralik(s, d[1], d[2])}</span><div><b>${e(d[0])}</b>${R ? `<small>${basla(R)}</small>` : ''}</div></li>`; }).join('')}</ul>`;
  return `<section class="pn klh"><h3>${sim.length ? 'Teknik direktör' : 'Önceki hocalar'}</h3>${sim.map(yaz).join('')}${!once.length ? '' : sim.length ? `<details data-a="hoca"><summary>Önceki hocalar</summary>${liste}</details>` : liste}</section>`;
}
const macGor = (c, i, r) => c.tur.flatMap(T => T.m.filter(m => (m[0] === i || m[1] === i) && (r == null || m[0] === r || m[1] === r)).map(m => { const n = m[0] === i ? 0 : 1, q = m[2]; return { T, m, n, a: q && q[n], y: q && q[1 - n], h: q ? q[n] > q[1 - n] ? 'G' : q[n] < q[1 - n] ? 'M' : 'B' : '' }; }));
/* Kupada nerede: "çeyrek final", "son 16, elendi", "B Grubu, 2. sıra" */
function yolu(c, i) {
  const d = SZ.derece(c, i), T = c.tur[Math.min(c.i, c.tur.length - 1)], g = T.grup ? (c.gruplar || []).findIndex(x => x.includes(i)) : -1; if (!c.bitti && (T.bay || []).includes(i)) return 'bu turu maçsız geçiyor';
  if (g >= 0) { const G = SZ.tablo(c.gruplar[g], SZ.grupMac(c)), n = G.findIndex(x => x.i === i); return `${String.fromCharCode(65 + g)} Grubu${G[n].o ? `, ${n + 1}. sıra` : ''}`; }
  return d === 'Şampiyon' ? 'şampiyon' : c.bitti || SZ.elendi(c, i) ? d === 'Final' ? 'finalde kaybetti' : `${d.toLocaleLowerCase('tr')}, elendi` : d.toLocaleLowerCase('tr');
}
function sezonBolum(s, K) {
  const { c, i, t } = s, P = [], kx = c && c.kar && c.tip === 'kupa'; let R = ''; const ekle = (a, b) => b && P.push(`<dt>${a}</dt><dd>${b}</dd>`);
  if (c) { const O = macGor(c, i).filter(x => x.m[2]), lig = c.tip === 'lig', gi = lig ? -1 : (c.gruplar || []).findIndex(x => x.includes(i)), T = lig ? SZ.tablo(c.takimlar.map((_, j) => j), c.tur.flatMap(x => x.m)) : gi >= 0 ? SZ.tablo(c.gruplar[gi], SZ.grupMac(c)) : [], n = T.findIndex(x => x.i === i), top = a => O.reduce((q, x) => q + x[a], 0);
    if (O.length) R = `<ul class="kls">${n >= 0 && T[n].o ? `<li><b>${inci(n + 1)}</b><span>${lig ? 'sıra' : `${String.fromCharCode(65 + gi)} Grubu`}</span></li><li><b>${T[n].p}</b><span>puan</span></li>` : `<li><b>${O.length}</b><span>maç</span></li>`}<li><b>${top('a')}-${top('y')}</b><span>gol</span></li><li><b class="frm">${O.slice(-5).map(x => `<i class="${x.h}">${x.h}</i>`).join('')}</b><span>son ${O.length > 4 ? 'beş maç' : 'maçları'}</span></li></ul>`;
    if (!lig) ekle(c.ad === (SON && SON.ad) ? 'Durumu' : e(c.ad), basla(yolu(c, i)));
    if (s.kar && !s.milli) for (const q of KR.kup || []) { const j = q === c ? -1 : q.takimlar.findIndex(x => x.ad === s.ad); if (j >= 0) ekle(e(q.ad), basla(yolu(q, j))); }
    const g = t.L.map((o, j) => [o[0], kx ? ((t.d[j].kx || {})[c.ad] || { g: 0 }).g : t.d[j].g]).sort((a, b) => b[1] - a[1])[0]; if (g && g[1]) ekle('En golcüsü', `<b>${e(g[0])}</b>, ${g[1]} gol`); }
  if (K) ekle('Dizilişi', `<span class="kld"><b>${K.diz}</b><span class="mini">${M.DIZ[K.diz].map(q => `<i style="left:${q.y}%;top:${96 - q.x * 1.12}%"></i>`).join('')}</span></span>`);
  if (t.huy && KY.HUY[t.huy]) ekle('Oyun tarzı', KY.HUY[t.huy][1]);
  if (c && !c.bitti) ekle('Eksikleri', t.L.map((o, j) => [o, t.d[j], SZ.cezaK(c, t.d[j]).cz]).filter(([, d, z]) => !d.st && (d.sk || z)).sort((a, b) => b[0][4] - a[0][4]).map(([o, d, z]) => `<span class="kle">${e(o[0])} <small class="kt">${d.sk ? `sakat, ${d.sk} maç` : `cezalı, ${z} maç`}</small></span>`).join(''));
  const B = c ? c.takimlar.map((q, j) => j).filter(j => c.takimlar[j].insan != null && j !== i) : [], X = B.flatMap(b => (s.kar ? [KR.c, ...(KR.kup || []), c] : [c]).filter((q, n, A) => A.indexOf(q) === n).flatMap(q => { const T = q.takimlar, r = T.findIndex(z => z.ad === s.ad && (q !== c || z === c.takimlar[i])), k = q === c ? b : T.findIndex(z => z.insan != null); if (r < 0 || k < 0 || q !== c && s.milli !== (q.kod === 'mt')) return []; const L = macGor(q, k, r), ilk = L.find(x => !x.m[2]); return L.filter(x => x.m[2] || x === ilk).map(x => ({ ...x, q, kim: B.length > 1 ? c.takimlar[b].insan : '' })); }));
  const hangi = x => `${x.kim ? `<span>${e(x.kim)}</span>, ` : ''}${x.q === SON || x.q === (s.kar && KR.c) ? '' : `${e(x.q.ad)}, `}${e(SZ.turAdi(x.T, x.m).toLocaleLowerCase('tr'))}${x.T.notr || x.q.tip === 'kupa' && !x.q.kar ? '' : x.n ? ', deplasman' : ', kendi sahanda'}`, oyn = X.filter(x => x.m[2]); ekle('Sıradaki maçınız', X.filter(x => !x.m[2]).map(x => `<span class="kle">${x.kim ? hangi(x) : basla(hangi(x))}</span>`).join(''));
  const satir = x => { const p = x.m[2][2] != null, h = p ? x.m[2][4] === x.n ? 'G' : 'M' : x.h; return `<li><i class="${h}">${h}</i><span>${x.kim ? hangi(x) : basla(hangi(x))}</span><b>${x.a}-${x.y} <span>${p ? 'penaltıyla ' : ''}${{ G: 'kazandı', B: 'berabere', M: 'kaybetti' }[h]}${x.kim || h === 'B' ? '' : 'n'}</span></b></li>`; };
  if (!R && !P.length) return ''; return `<section class="pn klo"><h3>${c && c.tip === 'kupa' && !c.kar || s.milli ? 'Bu turnuva' : 'Bu sezon'}</h3>${R}<dl>${P.join('')}</dl>${oyn.length ? `<h4>Sana karşı</h4><ul class="hfm">${oyn.map(satir).join('')}</ul>` : ''}</section>`;
}
const macli = d => { const X = Object.values(d.kx || {}), t = a => X.reduce((q, x) => q + x[a], 0), o = d.o + Math.max(d.ko || 0, t('o')); return { o, g: d.g + Math.max(d.kg || 0, t('g')), a: d.a + Math.max(d.ka || 0, t('a')), n: d.o + t('o') ? (d.n + t('n')) / (d.o + t('o')) : 0 }; };
/* İlk 11'deki bek ve kanadın tarafı dizilişteki yerinden yazılır. Oyuncunun kendi tarafı bilinmiyorsa (turnuva kadroları) yalnızca "Bek" */
function kadroBolum(s, K) {
  const { t, c } = s, A = t.L.map((_, j) => j).filter(j => !t.d[j].st); if (!A.length || t.oz) return ''; const ilk = K ? K.ilk.map((x, n) => x < 0 ? null : [K.oyuncular[x].asil, M.DIZ[K.diz][n]]).filter(Boolean) : [], bas = new Set(ilk.map(x => x[0])), yed = A.filter(j => !bas.has(j)).sort((a, b) => t.L[b][4] - t.L[a][4]), var_ = !t.eks && A.some(j => macli(t.d[j]).o), fy = !s.milli && (s.kar || c && c.yil) ? 1 : 0, ort = A.reduce((q, j) => q + t.L[j][3], 0) / A.length - fy, acik = new Set(s.acik || []);   /* fy: sezon kadrosunda yaş sezonun bittiği yıla göredir, ekranda başındaki yaş yazar (yasG) */
  const satir = (j, yer) => { const o = t.L[j], d = t.d[j], x = macli(d), m = yer ? yer.m : o[2][0], mv = yer && TRFAD.L[m] && typeof taraf === 'function' && taraf(o[10]) ? TRFAD[yer.y < 50 ? 'L' : 'R'][m] : mevAd(m, o[10]), z = c ? SZ.cezaK(c, d).cz : 0, dr = d.sk ? 'sakat' : z ? 'cezalı' : '', tk = acik.has(o[10]);
    return `<tr${tk ? ` class="tik" data-oy="${o[10]}" tabindex="0"` : ''}><td>${mv}</td><td><span>${e(o[0])}</span>${o[8] && !t.yil ? ` <span class="soluk">${o[8]}</span>` : ''}${dr ? ` <small class="kt">${dr}</small>` : ''}<small class="tlf">${mv}, ${o[3] - fy} yaş</small></td><td>${o[3] - fy}</td><td><b>${o[4]}</b></td>${var_ ? `<td>${x.o || '-'}</td><td>${x.g || (x.o ? 0 : '-')}</td><td>${x.a || (x.o ? 0 : '-')}</td><td>${x.n ? x.n.toFixed(1).replace('.', ',') : '-'}</td>` : ''}</tr>`; };
  const n = var_ ? 8 : 4, bol = (ad, L) => L.length ? `<tbody><tr class="kla"><th colspan="${n}">${ad}</th></tr>${L.join('')}</tbody>` : '';
  return `<section class="pn klq"><div class="klf"><h3>Kadro</h3><span class="soluk">${A.length} oyuncu, yaş ortalaması ${ort.toFixed(1).replace('.', ',')}</span></div><table class="tbl"><thead><tr><th>Mevki</th><th>Oyuncu</th><th>Yaş</th><th>Güç</th>${var_ ? '<th>Maç</th><th>Gol</th><th>Asist</th><th>Not</th>' : ''}</tr></thead>${bol('İlk 11', ilk.map(x => satir(...x)))}${bol(ilk.length ? 'Yedekler' : 'Oyuncular', yed.map(j => satir(j)))}</table></section>`;
}
function basariBolum(s) {
  if (!s.V && !s.yok) return ''; const K = Object.entries(s.K).filter(x => x[1].length), top = K.reduce((q, x) => q + x[1].length, 0), ben = y => kariyerde(s, y) && s.ben.has(y); if (!top) return '';
  return `<section class="pn klc"><div class="klf"><h3>Başarılar</h3>${K.length > 1 ? `<span class="soluk">Toplam ${top} kupa</span>` : ''}</div>${K.map(([k, L]) => { const son = L[L.length - 1], ic = `<b>${L.length}</b><span>${e(kupaAd(s, k, s.y))}</span>`; return L.length > 1 ? `<details data-a="${k}"><summary>${ic}<small>en son ${yilAd(s, son, k)}</small></summary><p>${L.map(y => `<span${ben(y) ? ' class="sen"' : ''}>${yilAd(s, y, k)}</span>`).join(' ')}${L.some(ben) ? `<small>Sarı ${L.filter(ben).length > 1 ? 'yazılanları' : 'yazılanı'} sen kazandın.</small>` : ''}</p></details>` : `<div class="kl1">${ic}<small>${yilAd(s, son, k)}</small></div>`; }).join('')}</section>`;
}
/* Son on sezonun lig sırası. Alt ligler üst ligin altına dizilir */
const YILDIZ = 'M0-9.5 2.8-3.9 9-2.9 4.6 1.5 5.6 7.7 0 4.8-5.6 7.7-4.6 1.5-9-2.9-2.8-3.9z';
function onBolum(s) {
  if (!s.y || s.milli || !s.l) return ''; const X = []; for (let y = s.y - 10; y < s.y; y++) { const r = sirasi(s, y); if (r !== undefined) X.push({ y, r }); } const V = X.filter(x => x.r); if (V.length < 2) return '';
  const kac = r => KAT(r.l), zn = zincir(s.l), var_ = k => V.some(x => kac(x.r) === k), boy = k => Math.max(...X.map(x => { const S = (LIGLER[zn[k - 1]] || {})[x.y]; return S ? Math.max(S.n, Object.keys(S.t).length) : 0; }), ...V.filter(x => kac(x.r) === k).map(x => x.r.s)), kat = [1, 2, 3].filter(k => var_(k) || k === 2 && var_(1) && var_(3)).map(k => ({ k, n: boy(k) })); let N = 0; for (const q of kat) { q.b = N; N += q.n; }
  const cok = kat.length > 1, W = 340, H = cok ? 164 : 132, a = cok ? 44 : 32, b = 14, u = 14, d = 24, ge = (W - a - b) / Math.max(1, X.length - 1), xs = n => a + n * ge, ys = v => u + (v - 1) * (H - u - d) / Math.max(1, N - 1), yer = r => ys(r.s + kat.find(q => q.k === kac(r)).b), oku = x => x.r ? `${kac(x.r) > 1 ? `${kac(x.r)}. ligde ` : ''}${x.r.s}. sıra${x.r.s === 1 ? ', şampiyon' : ''}` : x.r === 0 ? 'kaydı yok' : 'ligde yoktu';
  let yol = '', el = 0; X.forEach((x, n) => { if (x.r) yol += `${el ? 'L' : 'M'}${xs(n).toFixed(1)} ${yer(x.r).toFixed(1)}`; el = x.r ? 1 : 0; }); const yazi = (x, y, t, son) => `<text x="${x}" y="${y}"${son ? ' text-anchor="end"' : ''}>${t}</text>`;
  return `<section class="pn kly_"><h3>Son ${say(X.length)} sezon</h3><p class="kl_s" aria-live="polite"></p><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Ligdeki sıraları"><path class="cz" d="${[1, N, ...kat.slice(1).map(q => q.b + .5)].map(v => `M${a} ${ys(v).toFixed(1)}H${W - b}`).join('')}"/>${cok ? kat.map(q => yazi(a - 10, ys(q.b + (q.n + 1) / 2) + 4, `${q.k}. lig`, 1)).join('') : yazi(a - 10, ys(1) + 4, inci(1), 1) + yazi(a - 10, ys(N) + 4, inci(N), 1)}<path class="se" d=""/><path class="yl" d="${yol}"/>${X.map((x, n) => `<g data-n="${n}" data-t="${yilAd(s, x.y)}|${oku(x)}" role="button" tabindex="-1" aria-label="${yilAd(s, x.y)}: ${oku(x)}"><rect x="${xs(n) - ge / 2}" y="0" width="${ge}" height="${H - 4}"/>${x.r ? x.r.s === 1 ? `<path class="sm" transform="translate(${xs(n)} ${yer(x.r)})" d="${YILDIZ}"/>` : `<circle cx="${xs(n)}" cy="${yer(x.r)}" r="4.5"/>` : `<path class="bo" d="M${xs(n) - 3} ${ys(N)}h6"/>`}</g>`).join('')}${yazi(a - 6, H - 4, yilAd(s, X[0].y))}${yazi(W - 4, H - 4, yilAd(s, X[X.length - 1].y), 1)}</svg></section>`;
}
function sayfa(s) {
  const K = onBir(s), r = renkler(s.ad, s.y || undefined), u = s.ad.length; s.K = s.y ? kupalari(s) : {}; s.r = r;
  return `<header class="klu"><h2 id="klA"${u > 24 ? ' class="ky2"' : u > 15 ? ' class="ky1"' : ''}>${e(s.ad)}</h2><button class="kpt">Kapat</button></header>${kimlik(s, K)}<div class="kli">${hocaBolum(s)}${sezonBolum(s, K)}${kadroBolum(s, K)}${basariBolum(s)}${onBolum(s)}</div>`;
}

/* ---------- açılıp kapanması ---------- */
/* Oyuncuya dokununca: kendi oyuncunsa kendi penceresi, başkasınınsa transfer penceresi */
const pazarda = () => { try { return new Map(KY.pazar(KR, KV).map(p => [p.id, p])); } catch { return new Map(); } };
function kulupAc(ad, i) {
  const s0 = durum(ad, i); if (!s0) return; const d = document.createElement('div'), once = document.activeElement, ustte = () => { const P = document.querySelectorAll('.pen'); return P[P.length - 1] === d; }; d.className = 'pen klp'; d.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="klA"></div>'; const ic = d.firstChild; let V, secili = -1, altta = false, son = 0;
  const ciz = () => {
    const s = durum(ad, i); if (!s) return kapat(); if (V === undefined) V = kayit(s); s.V = V || null; s.yuk = V === undefined; s.yok = V === null && kayit(s) === null; if (s.kar && KV) { const A = pazarda(); s.acik = s.t.L.map(o => o[10]).filter(id => KR.P.some(p => p.id === id) || A.has(id)); }
    const y = ic.scrollTop, A = new Set([...ic.querySelectorAll('details[open]')].map(x => x.dataset.a)), K_ = new Set([...ic.querySelectorAll('details:not([open])')].map(x => x.dataset.a)); ic.innerHTML = sayfa(s); for (const [k, v] of Object.entries(s.r)) ic.style.setProperty('--' + k, v);
    ic.querySelectorAll('details').forEach(x => { if (A.has(x.dataset.a)) x.open = true; else if (K_.has(x.dataset.a)) x.open = false; }); ic.scrollTop = y; $('.kpt', ic).onclick = kapat;
    ic.querySelectorAll('[data-oy]').forEach(b => { b.onclick = () => { const id = son = +b.dataset.oy, p = !KR.P.some(x => x.id === id) && pazarda().get(id); if (p) karGorus(p); else if (KR.P.some(x => x.id === id)) karOyuncu(id); }; b.onkeydown = v => { if (v.key === 'Enter') b.onclick(); }; });
    const G = [...ic.querySelectorAll('svg [data-n]')], sec = (n, od) => { secili = n; G.forEach((g, k) => { g.classList.toggle('sc', k === n); g.setAttribute('tabindex', k === n ? 0 : -1); }); const [a, b] = G[n].dataset.t.split('|'), q = $('rect', G[n]), x = +q.getAttribute('x') + q.getAttribute('width') / 2; $('.kl_s', ic).innerHTML = `<b>${a}</b> <span>${b}</span>`; $('.se', ic).setAttribute('d', `M${x} 6V${+q.getAttribute('height') - 16}`); if (od) G[n].focus({ preventScroll: true }); };
    if (G.length) { sec(secili < 0 || secili >= G.length ? G.length - 1 : secili); G.forEach((g, n) => { g.onclick = () => sec(n); g.onkeydown = v => { const k = { ArrowLeft: n - 1, ArrowRight: n + 1 }[v.key]; if (G[k]) { v.preventDefault(); sec(k, 1); } }; }); }
    if (document.activeElement === document.body && ustte()) ($(`[data-oy="${son}"]`, ic) || $('.kpt', ic)).focus({ preventScroll: true });
  };
  /* Üstte başka pencere açıkken Escape onundur */
  const tus = v => { if (v.key === 'Escape' && ustte()) { v.stopPropagation(); kapat(); } }, goz = new MutationObserver(() => { const u = ustte(); if (u && altta) ciz(); altta = !u; });
  /* Odak dokunulan satıra döner. Arada ekran yeniden çizildiyse takımın yeni satırına */
  function kapat() { goz.disconnect(); d.remove(); removeEventListener('keydown', tus, true); const q = once && once.isConnected ? once : [...document.querySelectorAll('[data-klb]')].find(x => x.dataset.klb === ad); if (q && q !== document.body) q.focus({ preventScroll: true }); }
  document.body.append(d); ciz(); $('.kpt', ic).focus({ preventScroll: true }); addEventListener('keydown', tus, true); d.onclick = v => { if (v.target === d) kapat(); }; goz.observe(document.body, { childList: true });
  const yeni = () => d.isConnected && ciz(); if (V === undefined) getir(s0).then(v => { V = v; yeni(); });
  /* Elenmiş takımın kadrosu için gereken dosya, yeniden açılan oyunda yüklü olmayabilir */
  if (s0.t.oz && !s0.c.eleme) (s0.milli ? yukle(KR.mt.tr.s) : avrupaYukle(KR.y).then(a => { AVD = { [KR.y]: a }; })).then(yeni, () => { });
}
window.kulupAc = kulupAc; window.kulupYaz = kulupYaz;

const klbBul = v => v.target.closest && v.target.closest('[data-klb]');
document.addEventListener('click', v => { const x = klbBul(v); if (x) kulupAc(x.dataset.klb, x.dataset.kli); });
document.addEventListener('keydown', v => { const x = (v.key === 'Enter' || v.key === ' ') && klbBul(v); if (x && x === v.target && !/^(BUTTON|A|INPUT)$/.test(x.nodeName)) { v.preventDefault(); kulupAc(x.dataset.klb, x.dataset.kli); } });
/* Ekrandaki yarışma buradan bilinir. Kariyerde biten her yarış o anda kayda geçer */
const merkez0 = merkez; merkez = function (c) { SON = c; YR = c; D.yar = c; /* maç sonu ekranı sıra değişimini buradan okur */ merkez0(c); if (c.kar && kulupYaz(KR)) karKaydet(); };

/* ---------- kulübün o yılki adı ---------- */
/* Ekrana çıkan her kulüp adı, ekrandaki sezonun adıyla yazılır (SEZON.donemYaz). Kayıt ve veri oyundaki adla kalır. Yıl: açık sezon kutusu, yoksa süren yarışma, yoksa açılan kariyer. Ana ekranda yıl yoktur */
let YR = null, KR0 = null; const giris0 = giris; giris = Object.assign(function (...a) { YR = null; KR0 = KR; return giris0(...a); }, giris0);
const ekranYil = () => { const k = document.getElementById('sy'); if (k && +k.value) return +k.value; if (YR) return YR.kar ? KR && KR.y : YR.yl || null; return KR && KR !== KR0 ? KR.y : null; }, yazAd = s => SZ.donemYaz(s, ekranYil());
window.ekranYil = ekranYil;
if (DIL.en) { const cev0 = DIL.cev; DIL.cev = s => cev0(yazAd(s)); }
else {
  const OZ_ = ['aria-label', 'placeholder', 'title', 'alt'], metin = n => { const v = n.nodeValue; if (!v || !v.trim()) return; const p = n.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return; const o = yazAd(v); if (o === v) return; if (p && p.nodeName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.textContent.trim()); n.nodeValue = o; }, oz = d => { for (const a of OZ_) { const v = d.getAttribute(a); if (v) { const o = yazAd(v); if (o !== v) d.setAttribute(a, o); } } };
  const gez = n => { if (n.nodeType === 3) return metin(n); if (n.nodeType !== 1) return; oz(n); for (const d of n.querySelectorAll('[aria-label],[placeholder],[title],[alt]')) oz(d); const w = document.createTreeWalker(n, 4); let t; while ((t = w.nextNode())) metin(t); };
  const ob = new MutationObserver(L => { for (const m of L) if (m.type === 'childList') m.addedNodes.forEach(gez); else if (m.type === 'characterData') metin(m.target); else oz(m.target); ob.takeRecords(); });
  ob.observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: OZ_ });
  for (const f of ['fillText', 'strokeText', 'measureText']) { const c0 = CanvasRenderingContext2D.prototype[f]; CanvasRenderingContext2D.prototype[f] = function (s, ...a) { return c0.call(this, yazAd(s), ...a); }; }
}
})();
