'use strict';
/* Büyük anlar: stat sesi, penaltı serisi, kupa töreni, turnuva kapanışı, tek kartlık anlar, sezon sonu gazetesi */

/* ---------- ses ---------- */
/* Her ses sahada olan bir şeye bağlıdır. Tek düğmeyle kapanır (lfs-ses = 0). Tarayıcı sesi ilk dokunuştan sonra açar */
const SES = (() => {
  let yg = null, cx = null, ana = null, B = {}, dongu = null, dg = null, acik = localStorage.getItem('lfs-ses') !== '0', ev = 0, son = {}; const hazir = {}, calan = []; let ekN = 0; const GOLS = new Set(['gol', 'gol_dep', 'cosku']);
  let ort = null, spA = localStorage.getItem('lfs-spiker') !== '0', spS = null, spN = 0, spB2 = null, spBit = 0, spNef = 0, spKy = 0, spT = []; const spB = {}, spU = {}, spO = {}, spZ = {}, trk = () => typeof DIL === 'undefined' || !DIL.en;
  const kur = () => { if (cx) { if (cx.state === 'suspended') cx.resume().catch(() => {}); return true; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; try { cx = new A(); ana = cx.createGain(); ana.gain.value = .8; ana.connect(cx.destination); ort = cx.createGain(); ort.connect(ana); } catch { cx = null; return false; } return true; };
  const al = ad => hazir[ad] || (hazir[ad] = fetch(`ses/${ad}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((o, r) => cx.decodeAudioData(b, o, r))).then(b => B[ad] = b).catch(() => { delete hazir[ad]; }));
  const cal = (ad, g = 1, ara = 0, bek = 0) => { if (!acik || !cx) return; const n = performance.now(); if (ara && n - (son[ad] || -1e9) < ara) return; son[ad] = n; const ek = ekN, ol = () => { if (!acik || !B[ad] || ek !== ekN) return; const s = cx.createBufferSource(), k = cx.createGain(); s.buffer = B[ad]; k.gain.value = g; s.connect(k).connect(ort); s.start(cx.currentTime + bek); const q = [s, k, ad, n]; calan.push(q); s.onended = () => { const i = calan.indexOf(q); if (i >= 0) calan.splice(i, 1); }; }; B[ad] ? ol() : al(ad).then(() => performance.now() - n < 900 && ol()); };
  const sev = (v, sn = 1.2) => { if (dg) { dg.gain.cancelScheduledValues(cx.currentTime); dg.gain.setTargetAtTime(v, cx.currentTime, sn / 3); } };
  const sus = () => { if (yg) { const [d, k] = yg; yg = null; k.gain.setTargetAtTime(0, cx.currentTime, .25); setTimeout(() => { try { d.stop(); } catch {} }, 1500); } if (dongu) { sev(0, .8); const d = dongu; dongu = dg = null; setTimeout(() => { try { d.stop(); } catch {} }, 1500); } };
  /* Yağmur: süzülmüş gürültü, dosya gerekmez */
  const yagmur = () => { const n = cx.sampleRate * 3, b = cx.createBuffer(1, n, cx.sampleRate), D = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = p * .86 + w * .14; D[i] = p * .8 + w * .12 + (Math.random() < .0007 ? w * .5 : 0); } for (let i = 0; i < 4000; i++) D[i] = D[i] * i / 4000 + D[n - 4000 + i] * (1 - i / 4000); const d = cx.createBufferSource(), k = cx.createGain(), s = cx.createBiquadFilter(); d.buffer = b; d.loop = true; d.loopEnd = (n - 4000) / cx.sampleRate; s.type = 'highpass'; s.frequency.value = 700; k.gain.value = 0; k.gain.setTargetAtTime(.16, cx.currentTime, .8); d.connect(s).connect(k).connect(ort); d.start(); yg = [d, k]; };
  /* Spiker: hazır Türkçe cümleler (araclar/spiker_uret.ps1). SPK her olayın kaç cümlesi olduğunu söyler. Dosyalar maç açılınca iner, cümle çalınacağı an çözülür. Konuşurken tribün kısılır, iki cümle üst üste binmez:
     süren cümle hiçbir zaman yarıda kesilmez. Düzeyler: 0 akış, .5 olay, 1 şut ve sonucu, 2 büyük olay. Meşgulken gelen cümle düzeyine göre kısa süre sıra bekler (BEK), eskidiyse söylenmez; sırada tek cümle durur, düşük düzey yükseğin yerini alamaz.
     Aynı cümle art arda gelmez, seçenek varsa o türün son üç kullanımındakiler de atlanır (şut sözleri dışında), akış ve olay türü art arda en çok iki kez konuşur, akıştan önce kısa bir nefes verilir. Dosyası inmemiş cümle seçilmez */
  const SPK = { bas: 3, iki: 2, devre: 2, uzat: 1, pens: 1, seri: 1, son: 3, gol: 4, gol_ev: 4, gol_dep: 4, gol_son: 3, gol_esit: 2, gol_kk: 2, onay: 2, pen_ver: 3, pen_gol: 3, pen_kur: 2, pen_kac: 2, kirmizi: 3, ofsayt: 3, iptal: 2, ipt_of: 1, ipt_pen: 1, var: 2, direk: 3, direk_dis: 1, kurtar: 4, kacan: 2,
    sut: 4, sut_uzak: 2, sut_kafa: 3, sut_vole: 2, sut_rov: 1, sut_asir: 2, sut_bos: 1, blok: 3, aut: 3, ust: 2, tut: 3, kornere: 2, bire: 3, frikik: 3, baraj: 2, tehlike: 2, korner: 3, sari: 3, itiraz: 1, faul: 4, orta: 4, ara: 3, tekrar: 2, pas: 9, kanat: 4, hizli: 5, yakin: 3, calim: 4, omuz: 2, kap: 8, uzak: 3, kalorta: 2, tac: 5, kale: 3, serbest: 4, seken: 2, santra: 1, degis: 2, sakat: 1, son10: 2, denge: 2, fark: 2, kovala: 2 }, spDos = (tur, i) => tur === 'direk_dis' ? 'direk_3' : `${tur}_${i}`;   // direk_dis: direkten dışarı çıkan top; "döndü" demeyen tek cümle
  const BEK = on => on > 1 ? 4500 : on > 0 ? 1500 : 500;
  /* spU: cümlenin süresi, saniye. Dosyalar sabit 64 kbps, boyu süresini verir */
  const spAl = ad => spB[ad] || (spB[ad] = fetch(`ses/spiker/${ad}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { spU[ad] = b.byteLength / 8000; return b; }).catch(() => { delete spB[ad]; }));
  /* Sırayla iner, aynı anda en çok üç dosya: SPK'nın başındaki büyük olaylar önce, akış cümleleri en son */
  const spHazir = () => { if (!acik || !spA || !trk()) return; const bu = ++spKy, L = [...new Set(Object.keys(SPK).flatMap(k => Array.from({ length: SPK[k] }, (_, i) => spDos(k, i + 1))))].filter(ad => !spB[ad]); const al = () => { if (L.length && bu === spKy) spAl(L.shift()).then(al); }; for (let i = 0; i < 3; i++) al(); };
  const spSus = (sn = .15) => { spN++; spB2 = null; const q = spS; spS = null; if (!q || !q.s) return; spBit = performance.now(); try { q.k.gain.setTargetAtTime(0, cx.currentTime, sn / 3); q.s.stop(cx.currentTime + sn * 1.6); } catch {} ort.gain.setTargetAtTime(1, cx.currentTime, .15); };
  /* Uygun cümlenin numarası, yoksa 0. En uzun süredir söylenmeyen ikisinden biri seçilir. o: { i: doğru olan numaralar, en: en uzun süre, uz: ne kadardır susuluyor (1: 2,6 saniyeden, 2: 3,5 saniyeden çok) } */
  const spSec = (tur, on, o) => { const n = performance.now(), H = spO[tur] || [], N = SPK[tur], ara = on > .9 ? 0 : (on ? 22000 : 42000) * [1, .3, .12][+o.uz || 0]; let L = o.i || Array.from({ length: N }, (_, i) => i + 1); const v = L.filter(i => spU[spDos(tur, i)]); if (v.length || on < 2) L = v; if (on < 2) L = L.filter(i => spU[spDos(tur, i)] <= (o.en ?? 9) && !(n - spZ[spDos(tur, i)] < ara));
    for (let k = Math.min(3, N - 1), alt = on > 1 || /^(sut|frikik)/.test(tur) ? 0 : Math.min(on < 1 && N > 4 && !o.uz ? 2 : 1, k); k >= alt; k--) { const Q = L.filter(i => !H.slice(0, k).includes(i)); if (Q.length) return Q.sort((a, b) => (spZ[spDos(tur, a)] || 0) - (spZ[spDos(tur, b)] || 0))[Math.floor(Math.random() * Math.min(2, Q.length))]; } return 0; };
  /* Cümle söylendi ya da sıraya girdiyse true */
  const soyle = (tur, on = 1, o = {}) => { if (!acik || !spA || !cx || !trk() || document.hidden) return false; const t0 = performance.now();
    if (on < 1 && spT[0] === tur && spT[1] === tur && t0 - spBit < 3500) return false;   // uzun suskunluk diziyi bozar
    if (spS) { const bek = o.bek ?? BEK(on); if (on < 2 && (spS.son - t0 > bek || !spSec(tur, on, o)) || spB2 && spB2.on > on) return false; spB2 = { tur, on, o, t: t0, bek }; return true; }
    if (!on && t0 - spBit < spNef * (o.uz ? .6 : 1)) return false; const i = spSec(tur, on, o); if (!i) return false;
    const ad = spDos(tur, i), bu = ++spN, gec = on < 1 && t0 - spBit < 200 ? .2 : 0, q = spS = { ad, son: t0 + (spU[ad] || 1.5) * 1000 + gec * 1000 }, birak = () => { if (spS !== q) return; spS = null; if (q.s) { spBit = performance.now(); spNef = 600 + Math.random() * 800; } const b = spB2, g = b && performance.now() - b.t; spB2 = null; if (b && g < b.bek) soyle(b.tur, b.on, b.o.en ? { ...b.o, en: b.o.en - g / 1000 } : b.o); if (!spS) ort.gain.setTargetAtTime(1, cx.currentTime, .3); };
    spAl(ad).then(b => new Promise((o, r) => b && bu === spN ? cx.decodeAudioData(b.slice(0), o, r) : r())).then(b => { if (bu !== spN || performance.now() - t0 > (on > 1 ? 700 : 400)) return birak(); const s = cx.createBufferSource(), k = cx.createGain(); s.buffer = b; k.gain.value = 1.25; s.connect(k).connect(ana); s.start(gec ? cx.currentTime + gec : 0); q.s = s; q.k = k; q.son = performance.now() + (b.duration + gec) * 1000; spO[tur] = [i, ...(spO[tur] || [])].slice(0, 3); spZ[ad] = t0; spT = [tur, spT[0]]; ort.gain.setTargetAtTime(.45, cx.currentTime, .2);   // tribün birden kesilmez, yavaşça kısılır
      s.onended = birak; }).catch(birak); return true; };
  const basla = mac => { ev = mac.saha; bitir(); if (!acik || !kur()) return; const bu = basla.n = (basla.n || 0) + 1; if (mac.hava && mac.hava.yag) yagmur(); for (const a of ['gol', 'gol_dep', 'ah', 'duduk', 'duduk_son', 'vurus', 'eldiven', 'direk', 'islik', 'cosku']) al(a); spHazir(); al('tribun').then(() => { if (bu !== basla.n || !B.tribun || !acik) return; dongu = cx.createBufferSource(); dongu.buffer = B.tribun; dongu.loop = true; dongu.loopStart = .1; dongu.loopEnd = B.tribun.duration - .1; dg = cx.createGain(); dg.gain.value = 0; dongu.connect(dg).connect(ort); dongu.start(0, .1); sev(.3, 2); }); };
  /* Gol sevinci oyun yeniden başlayınca kısılarak biter, sonraki pozisyona taşmaz */
  const kes = (sec, sn) => { for (const q of calan.filter(sec)) { calan.splice(calan.indexOf(q), 1); const [s, k] = q; try { k.gain.setTargetAtTime(0, cx.currentTime, sn / 3); s.stop(cx.currentTime + sn * 1.6); } catch {} } }, golBit = (sn = .6) => { if (cx) { kes(q => GOLS.has(q[2]), sn); sev(.3, 1.5); } };
  /* Ses ekrana aittir: ekran değişince o ekranın sesi kısılıp susar, yeni ekranın başlattığı ses kalır */
  const ekran = () => { if (cx) { const n = performance.now(); kes(q => n - q[3] > 60, .35); spSus(); } };
  const bitir = () => { ekN++; spKy++; spT = []; for (const k in spZ) delete spZ[k]; if (cx) { kes(() => true, .35); spSus(); } basla.n = (basla.n || 0) + 1; sus(); };
  document.addEventListener('visibilitychange', () => { if (cx) document.hidden ? cx.suspend().catch(() => {}) : acik && cx.resume().catch(() => {}); });
  return { kur, cal, basla, bitir, golBit, ekran, soyle, spSus, get spiker() { return spA; }, get spVar() { return trk(); }, /* kaç saniyedir susuyor */ get spBos() { return spS ? 0 : (performance.now() - spBit) / 1000; }, /* oyun durdu: sıradaki küçük söz düşer */ spUnut() { if (spB2 && spB2.on < 2) spB2 = null; }, get spKalan() { return spS ? Math.max(0, spS.son - performance.now()) + (spB2 ? 2600 : 0) : 0; }, spDegis() { spA = !spA; localStorage.setItem('lfs-spiker', spA ? '1' : '0'); spA ? spHazir() : spSus(); return spA; }, heyecan: v => sev(v), get acik() { return acik; }, gol: (t, hizli) => { sev(.75, .3); cal(ev < 0 || ev === t ? 'gol' : 'gol_dep', 1); if (!hizli && (ev < 0 || ev === t)) cal('cosku', .6, 9000, 2.6); },
    degis(mac) { acik = !acik; localStorage.setItem('lfs-ses', acik ? '1' : '0'); if (acik) { if (kur() && mac) basla(mac); } else bitir(); return acik; } };
})();

new MutationObserver(L => { if (L.some(m => [...m.removedNodes].some(n => n.nodeType === 1 && n.matches('.sar, .trn')))) SES.ekran(); }).observe(kok, { childList: true });
/* Kulübün rengi yalnızca masada ve kariyerin maç öncesinde durur, başka ekrana taşmaz */
new MutationObserver(() => { if (kok.classList.contains('kul') && !kok.querySelector(':scope>.krm,:scope>.hzr')) kok.classList.remove('kul'); }).observe(kok, { childList: true });

/* ---------- spiker ---------- */
/* Akan oyunda hangi olayda hangi cümle. Büyük kararlar (gol, penaltı, kırmızı kart, VAR, iptal) oyun.js'tedir, burada kalan her şey anlatılır.
   Düzey: 0 akış (pas, kanat, hızlı çıkış), .5 olay, 1 şut ve sonucu. Akış ve olay cümlesi, sıradaki şut sonucuna, karta ya da karara yetişmeyecekse hiç başlamaz: spiker büyük anda hep boştadır.
   i: o anda doğru olan cümlelerin numaraları, en: cümlenin en uzun süresi (saniye), bek: en çok kaç milisaniye bekleyebilir.
   gor: ekrandaki skor, soyle(tur, düzey, { i, en, bek }): söylendiyse ya da sıraya girdiyse true */
const SPIKER = (mac, sh, soyle, gor) => {
  let S = [], gec = false, pasN = 0, top = -1, onY = 50, golF = 0, tacT = -99, dkS = -99, arkaA = null, kapS = false, kapT = -99, degT = 0, sutS = null, bireS = null, tehS = null, cikA = null, cikT = 0, vurT = 0, tkN = 0, sira2 = false, tacB = -99, topT = -99, kazT = -99, geri = false, tam = false, PS = []; const say = { son10: 0, denge: 0, fark: 0, kovala: 0 };
  const il = a => a.h ? 100 - a.x : a.x, yan = y => Math.abs(y - 50), deg = () => mac.olay.filter(o => o.tur === 'degisiklik').length, m_ = (a, b) => Math.hypot((b.x - a.x) * 1.05, (b.y - a.y) * .68), kaleci = o => !!o && o === mac.kaleci(mac.tk[o.t]);
  let degN = deg();   // yarım kalan maç açıldıysa eski değişiklikler yeniden söylenmez
  const DURAN = { tac: 1, kale: 1, serbest: 1, santra: 1, korner: 1, penalti: 1 }, buyuk = (q, p) => !!(p && p.vurus || q.gol || q.gol0 || q.kart || q.kc || ['var', 'iptal', 'ofsayt', 'penalti', 'kavga'].includes(q.tip) || q.tip === 'faul' && /ceza sahasında/.test(q.metin)), olay = q => q.vurus || q.bire || q.tip === 'orta' || q.tip === 'faul' || q.tip === 'calim' && !!q.metin || q.tip === 'kap';
  /* i. adımdan, koşula uyan ilk adıma kadar kaç gerçek saniye var. Yaklaşık; yanılırsa erken yanılır */
  const kalan = (i, k) => { let t = 0; if (i < 0) return 9; for (let j = i + 1; j < S.length; j++) { const p = S[j - 1], q = S[j], m = m_(p, q); t += p.vurus ? .3 + m / 26 : q.vurus ? .4 : q.tip === 'calim' ? .3 + m / 7 : ['kart', 'var', 'iptal'].includes(q.tip) ? 1.2 : q.tip === 'faul' && m < 2 ? .4 : m / 16 + .7; if (k(q, p)) return t / sh.hiz; } return 9; };
  const ole = (i, t, n, e = {}) => soyle(t, .5, { i: n, en: Math.min(kalan(i, buyuk) + .2, kalan(i, q => q.vurus) + .15), uz: SES.spBos > 3.5 ? 2 : 0, ...e }), taci = n => { if (sh.an() - tacT < 9 && SES.spBos < 3) return false; const v = soyle('tac', .5, { i: n, uz: SES.spBos > 3 ? 2 : 0 }); if (v) tacT = sh.an(); return v; };

  /* Top oyundayken sn gerçek saniye sonra; hücum değiştiyse düşer */
  const sonra = (sn, f) => { const H = S; sh.bekle(Math.max(1, sn * sh.hiz * 1000)).then(() => H === S && !gec && f()); }, uzak_ = a => Math.hypot((100 - il(a)) * 1.05, (a.y - 50) * .68), HAVA = { kafa: 1, ucankafa: 1, vole: 1, rovesata: 1 };
  /* Şut sözü. on: ayağın topa değmesine kalan süre. Şutun türünü söyleyen cümle o süreye, topun uçuşuna ve en çok 0,6 saniyelik gecikmeye sığarsa seçilir, sığmazsa genel söz gelir. Spiker o an konuşuyorsa sıraya girmez, vuruşa kadar yeniden denenir.
     Uçuş yalnızca uzaklıktan hesaplanır, sonuca bakılmaz: golde de kaçan topta da aynıdır, sonucu ele vermez. Her şut bir kez söylenir */
  const sutTur = a => ({ kafa: ['sut_kafa'], ucankafa: ['sut_kafa', [1, 3]], vole: ['sut_vole'], rovesata: ['sut_rov'], asirtma: ['sut_asir'] }[a.stil] || (uzak_(a) > 22 ? ['sut_uzak'] : null)), sutSoz = (a, on, L) => { if (sutS === a) return true; const en = on + (.3 + uzak_(a) / 26) / sh.hiz + (HAVA[a.stil] ? .8 : .6); for (const q of L) if (q && soyle(q[0], 1, { i: q[1], en, bek: on ? 0 : 250 })) { sutS = a; return true; } return false; },
    genel = a => a.stil === 'asirtma' ? ['sut', [1, 2, 3]] : HAVA[a.stil] ? ['sut', [1, 2]] : ['sut'], sutMu = (a, p) => a && a.vurus && a.tip === 'sut' && a.stil !== 'bos' && !mac.pen && !(p && p.tip === 'penalti');
  /* Araya girme ve top kapma çok sık olur: art arda gelenler yalnızca spiker susuyorken söylenir */
  const kapSoz = (i, L, e, bos) => { if (SES.spBos < 3 && (sh.an() - kapT < 9 || bos && kapS)) return void (kapS = false); kapS = ole(i, 'kap', L, e); if (kapS) kapT = sh.an(); };

  /* Skora ve dakikaya bakan söz: yalnızca oyunda acele yokken */
  const bosluk = (sn, en = 9) => { if (mac.pen) return false; const d = parseInt(mac.dakikaYazi(sn)), [p, q] = gor(), f = Math.abs(p - q), on = p > q ? 0 : 1; if (d - dkS < 9 || SES.spBos < 1) return false; let t = null, n;
    if (d >= 80 && d < 85 && !say.son10) t = 'son10'; else if (!f && say.denge < 2 && d > 17 + say.denge * 35) { t = 'denge'; n = [say.denge ? 2 : 1]; } else if (f > 1 && say.fark < 2 && top === on) { t = 'fark'; n = [2]; } else if (f === 1 && say.kovala < 2 && d > 62 + say.kovala * 14 && top === 1 - on) t = 'kovala';
    if (!t || !soyle(t, .5, { i: n, en, bek: 0 })) return false; say[t] = t === 'fark' ? 2 : say[t] + 1; dkS = d; return true; };

  /* Akış: topun yerine ve oyunun hızına uyan söz. a: topun geldiği adım; i < 0: hızlı geçilen bölüm, sırada ne olduğu bilinmez */
  const akis = (a, i) => {
    const x = il(a), y = yan(a.y), dy = yan(onY), n = i < 0 ? null : S[i + 1], b = i < 0 ? null : S[0]; onY = a.y; if (kaleci(a.o)) return;
    const uz = SES.spBos > 3.5 ? 2 : +(SES.spBos > 2.6), en = Math.min(kalan(i, (q, p) => q.vurus || buyuk(q, p)), kalan(i, olay) + [.4, 1, 1.8][uz], i < 0 ? 2.6 : 9), ileri = n && n.h === a.h && il(n) > x + 4, k = (t, ...N) => { const L = N.filter(Boolean); return L.length > 0 && soyle(t, 0, { i: L, en, bek: 350, uz }); };
    /* Top yeni kazanıldı ve birkaç adımda çok yol alındı */
    if (b && b.tip === 'al' && i > 0 && i < 5 && il(b) < 52 && x > 48 && x < 82 && x - il(b) > 25 && x - il(S[i - 1]) > 7 && (!n || n.h === a.h && il(n) > x - 3) && k('hizli', 1, 2, i < 3 && 3, sh.an() - kazT < 10 && 4, 5)) return;
    if (x > 70 && x < 92 && k('yakin', x < 85 && y < 34 && 1, x > 74 && 2, (pasN > 2 || x > 80 || uz > 1) && 3)) return;
    if (y > 27 && x > 46 && x < 93 && k('kanat', ileri && 1, a.tip === 'pas' && dy < 17 && 2, y > 33 && ileri && n.o === a.o && 3, pasN > 0 && (ileri || dy > 22) && 4)) return;
    if (x < 70 && bosluk(a.sn, en)) return; if (x < 70) k('pas', pasN > 2 && 1, x < 46 && pasN > 1 && 2, x > 36 && x < 64 && y < 32 && pasN > 1 && 3, pasN > 2 && !ileri && 4, x < 58 && pasN > (uz ? 0 : 1) && 5, pasN > (uz > 1 ? 2 : 3) && 6, ayak() && 7, pasN > 1 && !ileri && 8, yavas() && 9); };
  /* geri: topu az önce kaybeden takım yeniden kazandı. tam: önceki takım topu gerçekten ayağında tuttu (çelen kaleci, bloklayan savunmacı sayılmaz). kazT: topun açık oyunda kazanıldığı an. Top durunca (dur) zincir kopar */
  const sahip = t => { if (t !== top) { geri = top >= 0 && sh.an() - topT < 10; topT = tam ? sh.an() : -99; kazT = sh.an(); tam = true; top = t; pasN = 0; PS = []; } }, dur = (t, al) => { top = t; topT = -99; kazT = al ? sh.an() : -99; tam = !!al; geri = false; pasN = 0; PS = []; };
  /* Süren pas dizisi. ayak: son paslar kısa, yavas: en az beş pastır top ağır ağır dönüyor ve ilerlemiyor */
  const pasla = a => { pasN++; PS = [...PS, { x: il(a), y: a.y, h: a.h, t: sh.an() }].slice(-5); }, pm = (a, b) => Math.hypot((b.x - a.x) * 1.05, (b.y - a.y) * .68), ayak = () => { const L = PS.slice(-3); return L.length > 1 && L.every((q, i) => !i || pm(L[i - 1], q) < 18); }, yavas = () => pasN > 4 && PS.length > 4 && PS[4].t - PS[0].t > 9.2 && PS[4].x - PS[0].x < 4;
  /* Bir önceki duran top da taçtı ve üstünden çok geçmedi */
  const yine = () => sh.an() - tacB < 30;

  return {
    hucum: h => { S = h.adim; if (h.adim[0].tip !== 'al') { pasN = 0; PS = []; if (h.adim[0].tip !== 'tac') tacB = -99; } const n = deg(), z = performance.now(); if (n === degN) degT = 0; else if (!degT) degT = z; if (n > degN && (degT && z - degT > 10000 || (['tac', 'kale', 'santra'].includes(S[0].tip) || S[0].tip === 'serbest' && !/^Tehlikeli/.test(S[0].metin || '')) && soyle('degis', .5))) { degN = n; degT = 0; } },   // değişiklik top oyundayken işlenmişse ilk duraklamada söylenir, 10 saniye içinde duraklama gelmezse geçilir
    /* Pencereden dönülünce: orada yapılan değişiklik sahada zaten görünür, sonradan söylenmez */
    devre: () => { degN = deg(); degT = 0; dur(-1); tacB = -99; golF = 0; },
    hizli: v => { gec = v; },
    /* Yerde kalan oyuncu: hücum bitti, oyun durdu */
    bitti: h => { if (h.sakat && !gec && h.olay.some(o => o.tur === 'sakat' && /yerde kaldı/.test(o.metin)) && h.adim.some(a => a.tip === 'faul')) soyle('sakat', .5); },
    adim: a => {
      if (mac.pen) return; if (a.x == null) { /* serbest vuruş için yerleşiyorlar */ if (S[0] && S[0].tip === 'serbest' && a.sn === S[0].sn && /^Tehlikeli/.test(S[0].metin || '')) { if (soyle('tehlike', .5, { i: S[1] && S[1].vurus ? [1, 2] : [1], en: 2.6, bek: S[1] && S[1].vurus ? 0 : 700 })) tehS = S; } else if (a.sn != null) bosluk(a.sn); return; } const bas = a === S[0], i = gec ? -1 : S.indexOf(a), son = i >= 0 && i === S.length - 1, p = S[i - 1], sirada = son && mac.bas ? mac.bas.tur : '', M = a.metin || '';
      if (bas && DURAN[a.tip]) { dur(a.h); onY = a.y;
        if (a.tip === 'tac') { const y = yine(); tacB = sh.an(); taci(y ? [2, 3, 4, 5] : [2, 3, 5]); } else if (a.tip === 'kale') soyle('kale', .5, { bek: 900, uz: SES.spBos > 3 ? 2 : 0 }); else if (a.tip === 'korner') ole(i, 'korner', [1, 2, 3]);
        else if (a.tip === 'serbest') { const n = S[1]; if (n && n.vurus && il(a) > 70) sonra(.35, () => sutSoz(n, 1.2, [['frikik', [1]]])); if (tehS === S) return; if (/^Tehlikeli/.test(M)) ole(i, 'tehlike', n && n.vurus ? [1, 2] : [1], { bek: 1100 }); else ole(i, 'serbest', [1, 2, 3, 4], { bek: 700 }); } return; }
      if (a.tip === 'faul') { if (!a.devam && !/ceza sahasında/.test(M) && !(S[i + 1] && S[i + 1].tip === 'var')) soyle('faul', .5, { i: /yerde/.test(M) ? [2, 3] : [1, 3, 4] }); return; }
      if (a.tip === 'kart') return void (a.kart === 's' && soyle(/itiraz/.test(M) ? 'itiraz' : 'sari', 1));
      if (a.tip === 'tac') { taci(yine() ? [1, 3, 4] : [1, 3]); return; }
      if (a.tip === 'aut') { ole(i, 'aut', [1, 3], { bek: 500 }); return; }
      if (a.kb || ['var', 'iptal', 'ofsayt', 'kavga', 'gol', 'gol0', 'penalti'].includes(a.tip)) return;
      if (a.vurus) { if (a.stil === 'bos') return void (soyle('sut_bos', 1, { en: 1.4, bek: 200 }) || soyle('sut', 1, { i: [1, 2], en: 1.4, bek: 200 })); if (!sutMu(a, p)) return;
        /* Duran topta oyuncu geriliyor, vuruşa 0,65 saniye var; akan oyunda 0,2 */
        if (p && p === S[0] && DURAN[p.tip]) { const f = p.tip === 'serbest' && uzak_(a) < 44; if (f) sira2 = !sira2; if (!(f && sira2) && sutSoz(a, .65, [['sut', [3]]])) return; if (f) sonra(.35, () => sutSoz(a, .45, [['frikik', [2, 3]]])); } else sutSoz(a, .2, [sutTur(a), genel(a)]); return; }
      if (a.tip === 'kap') { sahip(a.o ? a.o.t : 1 - a.h);
        if (sirada === 'korner') return void ole(i, 'kornere', [2]); if (sirada === 'tac') return void taci(yine() ? [1, 3, 4] : [1, 3]); if (a.kk || kaleci(a.o)) return void ole(i, 'tut', a.kk && !/aldı/.test(M) ? [1] : [1, 3], { bek: 700 });
        if (/omuz omuza mücadeleyi kazandı/.test(M)) return void ole(i, 'omuz', [2], { bek: 500 });
        kapSoz(i, [.../pası kötü|ayarlayamadı|hatalı pas/.test(M) ? [2, 4, 7] : /hata yaptı|kaptırdı/.test(M) ? [4] : /pası kesti|araya girdi/.test(M) ? [1, 3, 5, 7] : /kaptı|temiz aldı|kaçırmadı|söktü|ayağından|yetişti|ademe|açığı/.test(M) ? [4, 5] : M ? [5] : [1, 3, 4], 6, ...geri ? [8] : []], { bek: 650 }, !M); return; }
      if (a.tip === 'orta') { if (a.o && a.o.t !== a.h) { sahip(a.o.t); if (kaleci(a.o)) return void ole(i, 'kalorta', [1, 2], { bek: 900 }); if (sirada === 'korner') return void ole(i, 'kornere', [2]); ole(i, 'uzak', [1, /kafayla/.test(M) && 2, son && 3].filter(Boolean), { bek: 900 }); } else if (/uzaklaştırıldı/.test(M)) ole(i, 'uzak', [1]); return; }
      { const t = a.o ? a.o.t : a.h; if (a.tip === 'al' && t !== top) dur(t, 1); else { sahip(t); tam = true; } } if (a.tip === 'pas') pasla(a);
      if (a.bire && !(p && p.bire)) return void (bireS === a || soyle('bire', 1, { en: kalan(i, buyuk) + .6, bek: 300 }));
      if (a.tip === 'calim') { if (a.kc) return void soyle('calim', 1, { i: [4], en: kalan(i, buyuk) + .3, bek: 300 }); if (/omuz omuza/.test(M)) return void ole(i, 'omuz', /ayakta|topla çıktı/.test(M) ? [1, 2] : [2], { bek: 400 }); if (/ayakta kaldı/.test(M) && a.omuz) return void ole(i, 'omuz', [1], { bek: 400 }); if (a.karsi && ole(i, 'calim', [1, 2, 3, 4], { bek: 400 })) return; }
      if (a.tip === 'pas' && (a.don || p && ['kurtaris', 'direk', 'blok'].includes(p.tip))) return void ole(i, 'seken', p && ['kurtaris', 'direk', 'blok'].includes(p.tip) ? [1, 2] : [1], { bek: 900 });
      if (a === arkaA && ole(i, 'ara', [2], { bek: 300 })) return; akis(a, i); },
    /* Top ayaktan çıktı. sn: varacağı süre, arka: savunmanın arkasına giden pas */
    cikti: (a, sn, arka) => { if (mac.pen || a.kb) return; const i = gec ? -1 : S.indexOf(a), p = S[i - 1], n = S[i + 1], v = sn / sh.hiz, hv = sutMu(n, a) && HAVA[n.stil]; if (['pas', 'orta'].includes(a.tip)) { cikA = arka || a.tip === 'orta' ? a : null; cikT = sh.an(); }
      /* Kafa, vole ve röveşata sözü top havadayken başlar, vuruşla birlikte biter */
      if (hv && !(p && p.tip === 'tac')) { if (n.stil === 'kafa' && v > 1 && (sira2 = !sira2)) sonra(v - .9, () => SES.spBos > .1 && sutSoz(n, .9, [['sut_kafa', [2]]])); for (const k of [.35, .2, .08]) sonra(v - k, () => sutSoz(n, k, [sutTur(n)])); }
      if (a.bire && a.tip === 'pas' && !(p && p.bire)) sonra(v - .5, () => { if (soyle('bire', 1, { en: Math.min(v, .5) + kalan(i, buyuk) + .5, bek: 300 })) bireS = a; });
      if (p && p.tip === 'santra' && p === S[0]) return void santra();
      if (a.tip === 'orta') { const dur = p && p === S[0] && DURAN[p.tip]; soyle('orta', .5, { i: dur ? [1, 2, 3] : /uzun taç|uzun attı/.test(a.metin) ? [2] : [1, 4], en: hv ? v - .1 : v + (n && n.vurus ? kalan(i, n.stil === 'bos' ? buyuk : q => q.vurus) + .1 : .7), bek: 300, uz: hv ? 2 : 0 }); }
      else if (arka && a.tip === 'pas' && !a.bire && il(a) > 56) { if (!soyle('ara', .5, { i: [1, 3], en: v + kalan(i, buyuk), bek: 250 })) arkaA = a; } },
    /* Ayak topa değdi: şut sözü daha önce başlamadıysa son kez denenir */
    vur: a => { const p = S[S.indexOf(a) - 1]; vurT = sh.an(); if (sutMu(a, p)) sutSoz(a, 0, [p && p === S[0] && p.tip === 'serbest' && uzak_(a) < 44 ? ['frikik', [2, 3]] : sutTur(a), genel(a)]); },
    /* Gol tekrarı (yarı hızda, kayıt bas anından başlar): önce tekrar olduğu söylenir, son pas ve vuruş, görüntüde oldukları an bir daha anlatılır. a yoksa tekrar bitti */
    tekrar: (a, bas) => { const bu = ++tkN; if (!a || mac.pen) return; const i = S.indexOf(a), v = S[i - 1], p = S[i - 2], an = (t, f) => { const k = (t - bas) * 2000; if (k > 0) sh.bekle(k).then(() => bu === tkN && f()); };
      soyle('tekrar', .5, { bek: 900 }); if (!v || !v.vurus || v.tip !== 'sut' || p && p.tip === 'penalti') return;
      if (p && p.bire) an(vurT - 1.8, () => soyle('bire', .5, { i: [1, 2], en: 1.9, bek: 600 })); else if (cikA && cikA === p) an(cikT - .1, () => soyle(p.tip === 'orta' ? 'orta' : 'ara', .5, { i: p.tip === 'orta' ? [1, 4] : [1, 3], en: (vurT - cikT) * 2 / sh.hiz + .1, bek: 200 }));
      const f = p && p === S[0] && p.tip === 'serbest'; an(vurT - (f ? .9 : .3), () => { for (const q of [v.stil === 'bos' ? ['sut_bos'] : f ? ['frikik', [1, 2, 3]] : sutTur(v), ['sut', HAVA[v.stil] ? [1, 2] : v.stil === 'asirtma' ? [2, 3] : [4, 1]]]) if (q && soyle(q[0], 1, { i: q[1], bek: 500 })) return; }); },
    /* Şutun sonucu: gol, penaltı ve direk dışında kalan her şey */
    sonuc: a => { const i = S.indexOf(a), son = i === S.length - 1, sirada = son && mac.bas ? mac.bas.tur : '', M = a.metin || '', e = { en: kalan(i, buyuk) + .6 }; if (a.gol) return; if (a.tip !== 'direk' && a.tip !== 'aut' && a.o && a.o.t !== a.h) dur(a.o.t);
      if (a.tip === 'kurtaris') { if (/inanılmaz|müthiş/i.test(M)) soyle('kurtar', 1, { ...e, i: [2, 4] }); else if (a.celdi) soyle('kornere', 1, { ...e, i: [1] }) || soyle('kurtar', 1, { ...e, i: [1, 3] }); else if (/sahip oldu|kalıyor/.test(M)) soyle('tut', 1, e); else soyle('kurtar', 1, { ...e, i: [1, 3] }); }
      else if (a.tip === 'blok') a.brj ? soyle('baraj', 1, e) : soyle('blok', 1, { ...e, i: /şutun önüne/.test(M) ? [1, 3] : [1, 2] }); else if (a.tip === 'aut') a.yakin ? soyle('kacan', 1, e) : a.ust ? soyle('ust', 1, e) : soyle('aut', 1, { ...e, i: [1, 2] }); },
    /* Golden sonraki santra */
    gol: t => { const g = gor(), f = g[t] - g[1 - t]; golF = f > 1 ? 2 : 1; },
    /* Hızlı geçilen bölümde top ayaktan ayağa: o topu alan, kap: rakipten kazandı (1 araya girdi, 2 ayağından aldı) */
    akan: (o, x, y, kap, santraMi) => { if (mac.pen) return; if (santraMi) return void santra(); const a = { h: o.t, o, x, y, tip: 'pas' }; if (kap) { sahip(o.t); if (!kaleci(o)) kapSoz(-1, [...kap > 1 ? [4, 5] : [1, 3, 7], 6, ...geri ? [8] : []], { bek: 400, en: 9 }, true); return; } sahip(o.t); pasla(a); akis(a, -1); }
  };
  function santra() { const g = golF; golF = 0; if (!g) return; if (g > 1 && !say.fark && soyle('fark', .5, { i: [1] })) { say.fark++; dkS = parseInt(mac.dakikaYazi()); } else soyle('santra', .5); }
};

/* ---------- penaltı serisi ---------- */
/* Atıcıları oyuncu sıralar. Dokundukça sıraya girerler */
const penSirala = (mac, n, ac, bas) => new Promise(ok => {
  const L = mac.pen.S[n], sec = [], [d, kapat] = ac(`<h2>${bas}Penaltılara gidiyoruz</h2><p>İlk beş atıcını sırayla seç. Şutu ve morali yüksek olan daha az kaçırır, yorgunluk da etkiler.</p><div class="liste pns"></div><div class="kum"><button id="py">Yardımcım seçsin</button><button class="ana" id="pt" disabled>Başlat</button></div>`, true);
  const ciz = () => { $('.pns', d).innerHTML = L.map((o, i) => { const s = sec.indexOf(o) + 1; return `<button data-p="${i}" class="${s ? 'secili' : ''}"><i>${s || ''}</i><span><b>${e(o.ad)}</b> <small class="soluk">${o.mv[0]}, moral ${moral(o.mor).toLocaleLowerCase('tr')}, kondisyon ${Math.round(o.kond)}</small></span><span>şut ${Math.round(mac.ef(o, 1))}</span></button>`; }).join(''); $('#pt', d).disabled = sec.length < Math.min(5, L.length); };
  $('.pns', d).onclick = v => { const b = v.target.closest('[data-p]'); if (!b) return; const o = L[+b.dataset.p], i = sec.indexOf(o); i >= 0 ? sec.splice(i, 1) : sec.length < 5 && sec.push(o); ciz(); };
  const bitir = () => { mac.pen.S[n] = [...sec, ...L.filter(o => !sec.includes(o))]; kapat(); ok(); }; $('#py', d).onclick = () => { sec.length = 0; bitir(); }; $('#pt', d).onclick = bitir; ciz();
});
/* Bütün atışlar aynı kaleye yapılır: atan takım değişince saha döner. Atmayanlar orta sahada bekler */
async function penaltiSerisi(mac, { sh, yon, soyle, ac, ins, bekle, atla, bittiMi }) {
  if (!atla()) for (const n of ins) await penSirala(mac, n, ac, ins.length > 1 ? `${e(mac.tk[n].ad)}: ` : ''); const kt = document.createElement('div'); kt.className = 'pnl'; $('.skor').after(kt); const ter = sh.ters;
  const ciz = () => { kt.innerHTML = evO([0, 1]).map(t => { const A = mac.pen.L.filter(x => x.t === t), n = Math.max(5, A.length); return `<div><b>${e(mac.tk[t].ad)}</b><span>${Array.from({ length: n }, (_, i) => `<i class="${A[i] ? A[i].ok ? 'g' : 'k' : ''}"></i>`).join('')}</span><b>${mac.pen.g[t]}</b></div>`; }).join(''); }; ciz();
  const diz = (t, o) => { const R = [{}, {}]; for (const q of [0, 1]) { let n = 0; for (const [p, k] of mac.sahadakiler(mac.tk[q])) R[q][p.i] = p === o ? { x: t ? 13 : 87, y: 48.5 } : k === 0 ? q === t ? { x: t ? 19 : 81, y: 9 } : { x: t ? .6 : 99.4, y: 50 } : { x: 50 + (q ? 2.4 : -2.4), y: 26 + n++ * 5 }; } return R; };
  while (!mac.penalti && !bittiMi()) { if (atla()) { mac.penaltilar(); break; } const h = mac.penaltiAt(), t = h.t; h.adim.diz = diz(t, h.o);
    await sh.kes(() => { if (sh.ters !== (t ? !ter : ter)) sh.degis(); sh.yerlestir(h.adim.diz); sh.koy(t ? 10.5 : 89.5, 50); }, mac.tk[t].renk, `${h.no}. penaltı`); if (bittiMi()) return;
    try { await yon.an({ adim: h.adim, onem: 3, t }, true); } catch (x) { console.error(x); } if (bittiMi()) return; ciz(); await bekle(800); }
  if (bittiMi()) return; ciz(); mac.penBitir(); if (!atla()) { const w = mac.kazanan; SES.cal(ins.includes(w) || mac.saha === w ? 'gol' : 'gol_dep', 1); soyle('seri', 2); $('.anl').textContent = `${mac.tk[w].ad} penaltılarla kazandı!`; $('.anl').classList.add('gol'); await bekle(2200); }
}

/* ---------- kupa töreni ---------- */
const KUPA_SVG = '<svg viewBox="0 0 120 150" class="kps" aria-hidden="true"><defs><linearGradient id="al" x1="0" x2="1"><stop offset="0" stop-color="#a87412"/><stop offset=".3" stop-color="#ffe9a0"/><stop offset=".55" stop-color="#f3bf33"/><stop offset="1" stop-color="#8a5c0a"/></linearGradient></defs><path d="M30 24C4 20 6 62 40 66M90 24c26-4 24 38-10 42" fill="none" stroke="url(#al)" stroke-width="7" stroke-linecap="round"/><path d="M26 12h68c0 40-8 66-34 72C34 78 26 52 26 12z" fill="url(#al)"/><ellipse cx="60" cy="12" rx="34" ry="6" fill="#7a5008"/><path d="M54 82h12l3 26H51z" fill="url(#al)"/><path d="M38 108h44l5 14H33z" fill="url(#al)"/><path d="M28 122h64v18H28z" fill="#1b1f2b"/><path d="M42 127h36v8H42z" fill="url(#al)"/></svg>';
function konfeti(cv, renkler) {
  const c = cv.getContext('2d'), P = Array.from({ length: 130 }, () => ({ x: Math.random(), y: -Math.random() * 1.2, h: .1 + Math.random() * .16, s: Math.random() * 6, g: 5 + Math.random() * 6, r: renkler[Math.floor(Math.random() * renkler.length)] })); let son = 0; const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kare = z => { if (!cv.isConnected) return; const dt = Math.min(.05, (z - son) / 1000); son = z; const w = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight; for (const p of P) { if (!az) { p.y += p.h * dt; p.s += dt * 4; } else if (p.y < 0) p.y = Math.random(); if (p.y > 1.05) p.y = -.05; c.save(); c.translate(p.x * w + Math.sin(p.s) * 14, p.y * h); c.rotate(p.s); c.scale(1, Math.abs(Math.cos(p.s * 1.7)) + .15); c.fillStyle = p.r; c.fillRect(-p.g / 2, -p.g / 3, p.g, p.g * .66); c.restore(); } if (!az) requestAnimationFrame(kare); }; requestAnimationFrame(kare);
}
/* Kaptan: ilk on birin en tecrübeli ve en güçlü ismi */
/* Bilinen kaptanlar; o yıl takımda yoksa ya da listede değilse en tecrübeli ve en güçlü isim kaldırır */
const KAPTANLAR = { 'Galatasaray': 'Bülent Korkmaz,Tugay Kerimoğlu,Cüneyt Tanman,Arda Turan,Selçuk İnan,Fernando Muslera', 'Fenerbahçe': 'Oğuz Çetin,Rıdvan Dilmen,Alexsandro de Souza,Volkan Demirel,Emre Belözoğlu,Müjdat Yetkiner', 'Beşiktaş': 'Rıza Çalımbay,Tayfur Havutçu,İbrahim Üzülmez,Oğuzhan Özyakup,Atiba Hutchinson', 'Trabzonspor': 'Şenol Güneş,Ogün Temizkanoğlu,Hüseyin Çimşir,Onur Kıvrak,Uğurcan Çakır', 'Milan': 'Franco Baresi,Paolo Maldini,Massimo Ambrosini', 'Inter': 'Giuseppe Bergomi,Javier Zanetti,Lautaro Martínez', 'Juventus': 'Gaetano Scirea,Alessandro Del Piero,Gianluigi Buffon', 'Roma': 'Agostino Di Bartolomei,Francesco Totti,Daniele De Rossi', 'Napoli': 'Diego Maradona,Marek Hamšík,Giovanni Di Lorenzo', 'Barcelona': 'Josep Guardiola,Carles Puyol,Xavi,Andrés Iniesta,Lionel Messi,Sergio Busquets', 'Real Madrid': 'Emilio Butragueño,Manuel Sanchís Hontiyuelo,Fernando Hierro,Raúl González Blanco,Iker Casillas,Sergio Ramos,Karim Benzema', 'Manchester United': 'Bryan Robson,Steve Bruce,Éric Cantona,Roy Keane,Gary Neville,Nemanja Vidić', 'Liverpool': 'Graeme Souness,Alan Hansen,Steven Gerrard,Jordan Henderson,Virgil van Dijk', 'Arsenal': 'Tony Adams,Patrick Vieira,Martin Ødegaard', 'Chelsea': 'Dennis Wise,John Terry', 'Manchester City': 'Vincent Kompany,Fernando Luiz Roza,Rúben Dias', 'Leicester City': 'Wes Morgan', 'Bayern Münih': 'Klaus Augenthaler,Stefan Effenberg,Oliver Kahn,Mark van Bommel,Philipp Lahm,Manuel Neuer', 'Borussia Dortmund': 'Michael Zorc,Sebastian Kehl,Marco Reus', 'Ajax': 'Johan Cruyff,Danny Blind,Matthijs de Ligt', 'Porto': 'João Domingos Pinto,Jorge Costa', 'Celtic': 'Billy McNeill,Paul McStay,Scott Brown', 'Türkiye': 'Hakan Şükür,Bülent Korkmaz,Emre Belözoğlu,Burak Yılmaz,Hakan Çalhanoğlu', 'Arjantin': 'Daniel Passarella,Diego Maradona,Lionel Messi', 'Brezilya': 'Sócrates,Dunga,Cafu,Thiago Emiliano da Silva', 'Fransa': 'Michel Platini,Didier Deschamps,Marcel Desailly,Hugo Lloris,Kylian Mbappé', 'İtalya': 'Dino Zoff,Franco Baresi,Paolo Maldini,Fabio Cannavaro,Gianluigi Buffon,Giorgio Chiellini', 'Almanya': 'Franz Beckenbauer,Lothar Matthäus,Oliver Kahn,Philipp Lahm,Manuel Neuer', 'İspanya': 'Fernando Hierro,Iker Casillas,Álvaro Morata', 'Hollanda': 'Ruud Krol,Ruud Gullit,Virgil van Dijk', 'Portekiz': 'Luís Figo,Cristiano Ronaldo', 'Yunanistan': 'Theodoros Zagorakis', 'Danimarka': 'Lars Olsen,Peter Schmeichel' };
const kaptan = t => (KAPTANLAR[t.ad] || '').split(',').map(a => t.ilk.map(i => t.L[i]).find(o => o && o[0] === a)).find(Boolean) || t.ilk.map(i => t.L[i]).filter(Boolean).sort((a, b) => b[3] + b[4] * .5 - a[3] - a[4] * .5)[0];
/* x: { r: [renk, renk], ust, ad, alt, kpt, yazi, L: adlar } */
function torenCiz(x, devam) {
  SES.kur(); SES.cal('kupa', 1);
  kok.innerHTML = `<div class="trn" style="--r:${x.r[0]};--r2:${x.r[1]}"><canvas></canvas><div class="tri"><p class="tru">${x.ust}</p>${KUPA_SVG}<h1>${e(x.ad)}</h1><p class="tra">${e(x.alt)}</p><p>Kaptan <b>${e(x.kpt)}</b> kupayı kaldırıyor.</p><p class="soluk">${x.yazi}</p><p class="trk">${x.L.map(a => e(M.soy(a))).join(' · ')}</p><button class="ana" id="trd">Devam et</button></div></div>`;
  scrollTo(0, 0); konfeti($('.trn canvas'), [x.r[0], x.r[1], '#ffd84d', '#fff']); $('#trd').onclick = devam;
}
function toren(c, devam) {
  const t = c.takimlar[c.sampiyon], k = kaptan(t), lig = c.tip === 'lig', T = lig ? SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(x => x.m))[0] : null, fin = lig ? null : c.tur[c.tur.length - 1].m[0], r = fin && (fin[0] === c.sampiyon ? fin[1] : fin[0]), b1 = c.kar && c.kod !== 'mt' ? forma(t.ad) : [t.renk, '#fff'];
  const S = SZ.istatistik(c), gk = S.enGol(c.sampiyon); if (typeof KR !== 'undefined' && KR && c.sampiyon === 0 && (c === KR.c || (KR.kup || []).includes(c))) DERT.izYaz(KR, KR.P.find(p => p.id === k[10]), 'p');
  torenCiz({ r: b1, ust: lig ? 'Şampiyon' : 'Kupa bizim', ad: t.ad, alt: c.ad, kpt: k[0], L: t.ilk.map(i => t.L[i] && t.L[i][0]).filter(Boolean), yazi: `${lig ? `${T.o} maçta ${T.p} puan, ${T.g} galibiyet.` : `Final: ${e(t.ad)} ${skorYaz(fin[0] === c.sampiyon ? fin[2] : [fin[2][1], fin[2][0]])} ${e(c.takimlar[r].ad)}${skorEk(fin[2]) ? `, ${skorEk(fin[2])}` : ''}.`}${gk ? ` ${lig ? `Ligde en çok golü ${e(gk.ad)} attı: ${gk.g}.` : `Bu kupada en çok golü ${e(gk.ad)} attı: ${gk.g}.`}` : ''}` }, devam);
}
/* Turnuva bitince: ilk dört ve turnuvanın enleri */
function turnuvaSonu(c, devam) {
  const F = c.tur[c.tur.length - 1], f = F.m[0], iki = f[0] === c.sampiyon ? f[1] : f[0], S = SZ.istatistik(c), ben = c.takimlar.findIndex(t => t.insan != null), uc = F.uc ? F.m[1] : null, ucu = uc && uc[uc[2][4]], dort = uc && uc[1 - uc[2][4]], sr = (n, i) => `<li class="${i === ben ? 'ben' : ''}"><i>${n}</i><b>${e(c.takimlar[i].ad)}</b></li>`, en = (a, p, y) => p ? `<div><small>${a}</small><b>${e(p.ad)}</b><span class="soluk">${e(c.takimlar[p.ti].ad)}, ${y}</span></div>` : '';
  kok.innerHTML = `<div class="sar gir"><p class="soluk">Turnuva bitti</p><h1>${e(c.ad)}</h1><div class="pn"><ol class="krl">${sr(1, c.sampiyon)}${sr(2, iki)}${uc ? sr(3, ucu) + sr(4, dort) : ''}</ol><p>Final: ${e(c.takimlar[f[0]].ad)} ${skorYaz(f[2])} ${e(c.takimlar[f[1]].ad)}${skorEk(f[2]) ? ` (${skorEk(f[2])})` : ''}.</p>${ben >= 0 && c.sampiyon !== ben ? `<p>${e(c.takimlar[ben].ad)}: <b>${e(SZ.derece(c, ben).toLocaleLowerCase('tr'))}</b>.</p>` : ''}</div><div class="pn odl">${en('Gol kralı', S.gol[0], S.gol[0]?.g + ' gol')}${en('Asist kralı', S.asist[0], S.asist[0]?.a + ' asist')}${en('En iyi oyuncu', S.not[0], 'ortalama ' + (S.not[0] ? (S.not[0].n / S.not[0].o).toFixed(1).replace('.', ',') : ''))}</div><div class="kum"><button class="ana" id="trd">Devam et</button></div></div>`; scrollTo(0, 0); $('#trd').onclick = devam;
}
/* Merkeze dönmeden önce gösterilecek tören var mı. Her yarışma bir kez gösterilir */
function torenBak(c) {
  const L = [...(c.kar ? KUPALAR.tumu(KR) : []), c].filter(x => x.bitti && !x.trn && !x.eleme && x.sampiyon != null); const x = L[0]; if (!x) return false; x.trn = 1; kaydet(c); const biz = x.takimlar[x.sampiyon].insan != null, tv = x.tip === 'kupa' && x.kod == null || x.kod === 'mt', don = () => merkez(c);
  if (!biz && !tv) return torenBak(c); biz ? toren(x, tv ? () => turnuvaSonu(x, don) : don) : turnuvaSonu(x, don); return true;
}

/* ---------- tek kartlık anlar ---------- */
const formaSvg = (r1, r2, no) => `<svg viewBox="0 0 120 110" class="fsv" aria-hidden="true"><path d="M38 8 60 18 82 8l30 20-13 24-13-7v57H34V45l-13 7L8 28z" fill="${r1}" stroke="#0006" stroke-width="2" stroke-linejoin="round"/><path d="M8 28 38 8l6 3-18 38-5 3zM112 28 82 8l-6 3 18 38 5 3z" fill="${r2}"/><text x="60" y="76" text-anchor="middle" font-size="38" font-weight="700" fill="${ustyazi(r1)}" stroke="#0005" stroke-width="1">${no}</text></svg>`;
/* { ust, ad, no, satir: [], rozet } */
const anKart = x => new Promise(ok => { const [r1, r2] = forma(x.klp || KR.klp); kutu(`<div class="ank" style="--r:${r1}"><p class="tru">${e(x.ust)}</p>${formaSvg(r1, r2, x.no ?? '')}<h2>${e(x.ad)}</h2>${x.rozet ? `<p class="rzt">${e(x.rozet)}</p>` : ''}${x.satir.filter(Boolean).map(s => `<p>${s}</p>`).join('')}<div class="kum"><button class="ana kpt">Tamam</button></div></div>`, (d, kapat) => { $('.kpt', d).onclick = () => { kapat(); ok(); }; }); });
const rekorMu = (ad, sat) => { const r = BASARI.rekorlar(KR).find(q => q[0] === (sat ? 'En pahalı satış' : 'En pahalı transfer')); return r && r[1].startsWith(ad + ',') ? `Senin döneminin en pahalı ${sat ? 'satışı' : 'transferi'}` : ''; };
/* Yaz başında: uzun süre emek vermiş ya da yıldız biri futbolu bırakıyorsa */
function vedaKart() { const p = KR.plan; if (!p || p.veda) return; p.veda = 1; const x = p.birakan.map(b => ({ ...b, p: KR.P.find(q => q.id === b.id) })).filter(b => b.p && (KR.y - b.p.gel >= 4 || b.p.ov >= 80)).sort((a, b) => b.p.ov - a.p.ov)[0]; if (!x) return;
  formaYil(x.p).then(g => { DEFTER.albYaz(KR, 'v', `${x.ad} futbolu bıraktı${g > 1 ? `, bu formayı ${g} sezon giydi` : ''}.`); karKaydet(); return anKart({ ust: 'Bir efsane veda ediyor', ad: x.ad, no: x.p.no ?? '', satir: [`${yasG(x.yas)} yaşında futbolu bıraktı.`, g > 1 ? `Bu formayı ${g} sezon giydi.` : '', 'Tribünler onu ayakta alkışladı.'] }); }); }

/* ---------- sezon sonu gazetesi ---------- */
/* Gazete sayfası. Sezon sonunda bütün olarak, sezon içinde masada kısa haber olarak çıkar ve bir dokunuşla kapanır. x: { h: manşet, a: alt başlık, I: satırlar } */
const gazete = (x, kapan) => `<article class="gzt${kapan ? ' gzk' : ''}" style="--r:${forma(KR.klp)[0]}"><header><b>FUTBOL POSTASI</b><span>${KY.sezonAd(KR.y, KR.l)}</span>${kapan ? '<button>Kapat</button>' : ''}</header><h1>${e(x.h)}</h1><p class="spt">${e(x.a)}</p>${x.I.length ? `<ul>${x.I.map(s => `<li>${e(s)}</li>`).join('')}</ul>` : ''}</article>`;
/* Masaya düşen haber. KR.gzt: { y, klp, h, a, I, g: ilk görüldüğü hafta }, kapatılana ya da o hafta geçene kadar durur. KR.gzS: [yıl, bu sezon masaya kaç gazete geldi], en çok üç; kupa finali (cok: 5) bu sınıra takılmaz */
function gazeteKoy(h, a, I, cok = 3) { const n = KR.gzS && KR.gzS[0] === KR.y ? KR.gzS[1] : 0; if (n >= cok) return; KR.gzS = [KR.y, n + 1]; DEFTER.albYaz(KR, 'g', h, a); KR.gzt = { y: KR.y, klp: KR.klp, h, a, I: I.filter(Boolean).slice(0, 2) }; }
const gazeteMasa = () => { const x = KR.gzt; return x && x.y === KR.y && x.klp === KR.klp && !KR.kov && !KR.c.bitti && (x.g ??= KR.c.i) === KR.c.i ? gazete(x, 1) : ''; }, gzB = x => SEZON.birinci(KR.l) === 'TR' ? x.toLocaleUpperCase('tr') : x.toUpperCase() /* yabancı kulüp adında i, İ olmaz */, gzTablo = h => SZ.tablo(KR.c.takimlar.map((_, i) => i), KR.c.tur.slice(0, h).flatMap(t => t.m));
/* Eleme maçının sonucu bizim gözümüzden. a, b: maçın golleri; A, B: rövanşta iki maçın toplamı */
const gzMac = (c, T, m) => { const n = m[0] === 0 ? 0 : 1, s = m[2], i = m[3] && T.ayak === 2 ? m[3] : [0, 0], t = c.takimlar[m[1 - n]]; return { n, s, r: t.ad, R: t.ulke ? t.ulke === 'Türkiye' ? t.ad.toLocaleUpperCase('tr') : t.ad.toUpperCase() : gzB(t.ad), guc: t.guc, a: s[n], b: s[1 - n], A: s[n] + i[n], B: s[1 - n] + i[1 - n], iki: T.ayak === 2, pen: s[2] != null ? `${s[2 + n]}-${s[3 - n]}` : '' }; };
/* Kupada tur atlandı: penaltılarla, 90. dakikadan sonra gelen golle ya da kâğıt üstünde en az beş puan güçlü rakip karşısında. Öteki turlar haber olmaz. T: biten tur */
function gazeteTur(c, T) {
  if (!c.kar || /^(mt|po|sk)$/.test(c.kod) || c.bitti || KR.kov || !T.eleme || T.ayak === 1) return; const m = T.m.find(m => m[2] && (m[0] === 0 || m[1] === 0)); if (!m || m[m[2][4]] !== 0) return; const x = gzMac(c, T, m), g = c.son[0] && c.son[0].gol[x.n] || '', dk = !x.pen && !x.s[5] && x.A - x.B < 2 && (/ (90(?:\+\d+)?)'[^',]*$/.exec(g) || [])[1], skor = x.iki ? `iki maçın toplamı ${x.A}-${x.B}` : `maç ${x.a}-${x.b}`; if (!x.pen && !dk && x.guc - c.takimlar[0].guc < 5) return;
  gazeteKoy(x.pen ? `${x.R} PENALTILARLA ELENDİ` : dk ? `${x.R} SON DAKİKADA ELENDİ` : `BÜYÜK SÜRPRİZ, ${x.R} ELENDİ`, x.pen ? `${x.r} ile ${skor} bitti, penaltılar ${x.pen}.` : dk ? `Turu getiren golün dakikası ${dk}, ${skor} bitti.` : `Kâğıt üstünde çok daha güçlü olan rakiple ${skor} bitti.`, [`${c.ad}: ${(T.tad || T.ad).toLocaleLowerCase('tr')}`, g ? `Goller: ${g}` : '']);
}
/* Kupa finali. Kazanıldıysa da kaybedildiyse de manşet finalin skorundan çıkar */
function gazeteKupa(c) {
  if (!c.kar || c.kod === 'mt' || KR.kov) return;
  if (c.sampiyon !== 0) { const T = c.tur[c.tur.length - 1], m = T.m[0]; if (/^(po|sk)$/.test(c.kod) || !m || !m[2] || (m[0] !== 0 && m[1] !== 0)) return; const x = gzMac(c, T, m), g = c.son[0] && c.son[0].gol[x.n];
    return gazeteKoy(x.pen ? 'FİNAL PENALTILARDA KAYBEDİLDİ' : x.s[5] ? 'FİNAL UZATMADA KAYBEDİLDİ' : x.B - x.A < 2 ? 'KUPAYA TEK GOL KALDI' : 'FİNALDE GÜLEN RAKİP OLDU', x.iki ? `${c.ad} finalinde ${x.r} ile iki maçın toplamı ${x.A}-${x.B} bitti${x.pen ? `, penaltılar ${x.pen}` : ''}.` : x.pen ? `${c.ad} finalinde ${x.r} ile ${x.a}-${x.b} berabere kalındı, penaltılar ${x.pen} bitti.` : `${c.ad} finalini ${x.r} ${x.b}-${x.a} kazandı.`, [g ? `Goller: ${g}` : ''], 5); } const f = c.tur[c.tur.length - 1].m[0], n = f[0] === 0 ? 0 : 1, s = f[2], a = s[n], b = s[1 - n], r = c.takimlar[f[1 - n]].ad, sn = c.son[0], g = sn && sn.gol[n], M_ = c.tur.flatMap(t => t.m).filter(m => m[2] && (m[0] === 0 || m[1] === 0)), top = k => M_.reduce((q, m) => q + m[2][m[0] === 0 ? k : 1 - k], 0);
  gazeteKoy(s[2] != null ? 'KUPA PENALTILARLA GELDİ' : s[5] ? 'KUPA UZATMADA GELDİ' : a - b > 2 ? `FİNALDE ${a} GOL, BİR KUPA` : a === 1 ? 'TEK GOL KUPAYI GETİRDİ' : `KUPA ${gzB(KR.klp)} MÜZESİNDE`,
    s[2] != null ? `${c.ad} finalinde ${r} ile ${a}-${b} berabere kalındı, penaltılar ${s[2 + n]}-${s[3 - n]} bitti.` : `${c.ad} finali ${r} karşısında ${a}-${b} kazanıldı.`, [g ? `Goller: ${g}` : '', `${KR.klp} kupada ${M_.length} maçta ${top(0)} gol attı, ${top(1) ? `${top(1)} gol yedi` : 'hiç gol yemedi'}.`], 5);
}
/* Yeni kulüpte ilk gün. Önceki sezonun derecesi, ilk kulüpte takımın yeri yazılır */
function gazeteImza() {
  const g = KR.gecmis[0], c = KR.c, m = SZ.insanMac(c)[0], r = m && c.takimlar[m[0] === 0 ? m[1] : m[0]].ad, kp_ = (KR.kup || []).find(k => !k.bitti && k.h[Math.min(k.i, k.h.length - 1)] <= c.i && SZ.insanMac(k).length), km = kp_ && SZ.insanMac(kp_)[0];   // lig başlamadan kupa maçı varsa ilk maç odur
  gazeteKoy(`${gzB(KR.klp)} YENİ HOCASINI BULDU`, !g ? `Yeni teknik direktör, kâğıt üstünde ligin ${KY.kadroSira(KR)}. gücü olan takımı devraldı.` : g.son === 'Görevden alındı' ? `Geçen sezon ${g.klp} ile yolları ayrılan teknik direktör sözleşmeyi imzaladı.` : g.alt ? `Geçen sezon ${g.klp} takımını çalıştıran teknik direktör sözleşmeyi imzaladı.` : g.s === 1 ? `Geçen sezon ${g.klp} ile şampiyon olan teknik direktör sözleşmeyi imzaladı.` : `Geçen sezonu ${g.klp} ile ${g.s}. sırada bitiren teknik direktör sözleşmeyi imzaladı.`, [KR.para > .0005 ? `Transfer için ${KY.para(KR.para, KR.y)} bütçesi var.` : '', km ? `İlk maç ${kp_.ad}, rakip ${kp_.takimlar[km[0] === 0 ? km[1] : km[0]].ad}.` : r ? `İlk maç ${r} karşısında, ${m[0] === 0 ? 'içeride' : 'deplasmanda'}.` : '']);
}
/* Bu kulüple Avrupa'ya ilk kez gidiliyorsa. İlk sezondaki katılım önceki hocanın işidir, haber olmaz */
function gazeteAvrupa() {
  const x = (KR.kup || []).find(k => k.kod === 'cl' || k.kod === 'uefa'), G = KR.gecmis.filter(g => g.klp === KR.klp), ev = Object.values(KUPALAR.YK), g = G[0]; if (!x || !g || g.y !== KR.y - 1 || G.some(q => (q.kup || []).some(([a]) => /^(Şampiyon|UEFA|Avrupa)/.test(a) && !ev.includes(a)))) return;
  const m = x.tur[0] && x.tur[0].m.find(m => m[0] === 0 || m[1] === 0), r = m && x.takimlar[m[0] === 0 ? m[1] : m[0]].ad; gazeteKoy(`${gzB(KR.klp)} AVRUPA YOLUNDA`, `${g.s === 1 ? 'Geçen sezonun şampiyonu' : `Geçen sezonu ${g.s}. sırada bitiren takım`} bu yıl ${x.ad} maçlarına çıkıyor.`, [r ? `İlk rakip ${r}.` : '']);
}
/* Kovulma: o güne kadar toplanan puan */
function gazeteKov() {
  const h = KR.kov.h, T = gzTablo(h), n = T.findIndex(x => x.i === 0), x = T[n]; if (!x || !x.o) return ''; const f = x.f.slice(-5), w = f.filter(q => q === 'G').length;
  DEFTER.albYaz(KR, 'g', `${x.o} MAÇTA ${x.p} PUAN YETMEDİ`); return gazete({ h: `${x.o} MAÇTA ${x.p} PUAN YETMEDİ`, a: `${KR.klp} ligde ${n + 1}. sıradaydı, yönetim teknik direktörle yollarını ayırdı.`, I: f.length > 4 && w < 2 ? [w ? 'Son beş maçta tek galibiyet geldi.' : 'Son beş maçta galibiyet gelmedi.'] : [] });
}
function manset(s) {
  const c = KR.c, B = x => x.toLocaleUpperCase('tr'), kup = (KR.gecmis[0].kup || []).filter(x => x[1] === 'Şampiyon').map(x => x[0]), ben = c.takimlar[0], ger = ben.ger, gs = KR.gecmis[0].gsam, gt = gs ? c.takimlar.find(t => t.ad === gs) || { ad: gs } : c.takimlar.find(t => t.ger === 1), S = SZ.istatistik(c), gk = S.enGol(0), T = SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), P2 = T[1], fark = T[0].p - P2.p, fin = (KR.gecmis[0].kup || []).filter(x => x[1] === 'Final').map(x => x[0])[0], bl = KR.sat.dustu || KR.sat.cik ? '' : avrAdi(), blt = bl ? ` Gelecek sezon ${bl} maçlarına çıkacak.` : ''; let h, a, uf = fin;
  if (s.dustu) { const m = T.find(x => x.i === 0), k = T[s.n - (c.dus ?? KY.dusen(s.n)) - 1], q = k ? k.p - m.p : 0; h = q > 3 ? `${m.p} PUAN KURTARMAYA YETMEDİ` : q > 1 ? `${q} PUAN FARKLA KÜME DÜŞTÜ` : q ? 'TEK PUANLA KÜME DÜŞTÜ' : 'AVERAJLA KÜME DÜŞTÜ'; a = q > 3 ? `${KR.klp} ${s.s}. sırada küme düştü, kurtuluş ${q} puan uzaktaydı.` : `${KR.klp} ligi ${s.s}. sırada bitirdi, ${m.o} maçta ${m.p} puan topladı.`; }
  else if (KR.kov) { h = s.tut ? 'YÖNETİM KARARINI VERDİ' : `${s.s}. SIRA YETMEDİ`; a = `${KR.klp} ligi ${s.s}. sırada bitirdi, teknik direktörle yollar ayrıldı.`; }
  else if (s.s === 1 && kup.length > 1) { h = 'TARİHİN EN BÜYÜK SEZONU'; a = `${KR.klp} tek sezonda ${kup.length + 1} kupa kazandı: ${['Lig', ...kup].slice(0, -1).join(', ')} ve ${kup[kup.length - 1]}.`; }
  else if (s.s === 1 && kup.length) { h = 'ÇİFTE ZAFER'; a = `Lig şampiyonu ${KR.klp}, ${/Kupası$/.test(kup[0]) ? kup[0] + '\'nı' : kup[0] + ' kupasını'} da müzesine götürdü.`; }
  else if (s.s === 1) { h = ger > 1 && gt ? `KUPAYI ${gzB(gt.ad)} DEĞİL ${gzB(KR.klp)} ALDI` : fark <= 2 ? 'SON NEFESTE ŞAMPİYON' : fark >= 12 ? 'RAKİPSİZ ŞAMPİYON' : `${gzB(KR.klp)} ŞAMPİYON`; a = `En yakın rakip ${c.takimlar[P2.i].ad} ${fark ? `${fark} puan geride kaldı` : 'averajla geçildi'}.`; }
  else if (kup.length) { h = `${B(kup[0])} ${gzB(KR.klp)} MÜZESİNDE`; a = `Ligde ${s.s}. olan takım sezonu kupayla kapattı.${blt}`; }
  else if (KR.sat.cik) { const m = T.find(x => x.i === 0); h = `${gzB(KR.klp)} ÜST LİGDE`; a = `${m.o} maçta ${m.p} puan topladılar, şehir sabaha kadar uyumadı.`; }
  else if (s.s === 2) { h = `KUPA ${fark} PUANLA KAÇTI`; a = `${KR.klp} sezonu ${c.takimlar[T[0].i].ad} takımının arkasında bitirdi.${blt}`; if (fark < 2) h = fark ? 'KUPA TEK PUANLA KAÇTI' : 'KUPA AVERAJLA KAÇTI'; }
  else if (ger && ger - s.s >= 4 && s.hedef - s.s >= 3) { h = `${gzB(KR.klp)} HERKESİ ŞAŞIRTTI`; a = `Kimse bunu beklemiyordu: ligi ${s.s}. sırada bitirdi.${blt}`; }
  else if (s.tut && s.hedef - s.s > 5) { h = 'BEKLENENİN ÇOK ÜSTÜNDE'; a = `Hedef "${KY.hedefAd(s.hedef, s.n, c.dus).toLocaleLowerCase('tr')}" idi, takım ${s.s}. oldu.${blt}`; }
  else if (fin) { uf = ''; h = 'KUPA FİNALDE KAÇTI'; a = `${fin} finalini kaybeden ${KR.klp} ligi ${s.s}. sırada bitirdi.${blt}`; }
  else if (!s.tut) { h = 'HAYAL KIRIKLIĞI'; a = `Hedef "${KY.hedefAd(s.hedef, s.n, c.dus).toLocaleLowerCase('tr')}" idi, takım ${s.s}. oldu.`; }
  else { h = c.dus !== 0 && s.s > s.n - 6 ? `${gzB(KR.klp)} LİGDE KALDI` : 'HEDEF TAMAM'; a = `${KR.klp} ligi ${s.s}. sırada bitirdi.${ger > s.s ? ` Gerçekte ${ger}. bitirmişlerdi.` : ''}${blt}`; }
  /* Sezonun hamlesi bedeline göre değil, sahadaki katkısına göre seçilir. Yoksa sezonun en farklı galibiyeti yazılır */
  const hamle = () => { const t = c.takimlar[0], x = KR.islem.filter(x => x.y === KR.y && x.t === 'al').map(x => { const i = t.L.findIndex((o, j) => o[0] === x.ad && !t.d[j].st), d = t.d[i]; return d && d.o >= 10 ? { ad: x.ad, d, k: d.g * 2 + d.a * 1.4 + d.o * .12 + (d.n / d.o - 6.6) * 8 } : null; }).filter(x => x && x.k >= 5).sort((x, y) => y.k - x.k)[0]; return x ? x.d.g > 2 ? `Sezonun hamlesi: ${x.ad} geldi, ligde ${x.d.o} maçta ${x.d.g} gol attı.` : `Sezonun hamlesi: ${x.ad} geldi, ligde ${x.d.o} maçta formayı bırakmadı.` : ''; };
  const macSec = () => { const x = c.tur.flatMap(t => t.m).filter(m => m[2] && (m[0] === 0 || m[1] === 0)).map(m => { const n = m[0] === 0 ? 0 : 1, f = m[2][n] - m[2][1 - n], r = c.takimlar[m[1 - n]]; return { f, r: r.ad, s: `${m[2][n]}-${m[2][1 - n]}`, k: f + r.guc * .08 }; }).filter(x => x.f > 1).sort((x, y) => y.k - x.k)[0]; return x ? `Sezonun maçı: ${x.r} karşısında ${x.s}.` : ''; };
  const I = [uf ? `${uf} finali kaybedildi.` : '', gk ? `${gk.ad} ligde ${gk.g} golle takımın en golcüsü oldu.` : '', hamle() || macSec(), gt && gt.ad !== c.takimlar[c.sampiyon].ad ? `Gerçek tarihte şampiyon ${gt.ad} olmuştu.` : ''].filter(Boolean);
  DEFTER.albYaz(KR, 'g', h, a); return gazete({ h, a, I });
}
