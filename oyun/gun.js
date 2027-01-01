'use strict';
/* Kariyerin günleri (Boğaç, 01.01.2027). Haftalık oyunun üstünde duran takvim: sonuçları değiştirmez, sıradaki maça kadar geçen günleri sayar.
   KR.gm: { k: sıradaki maçın kimliği, y: kulüp ve yıl, b: önceki maçın günü, d: sıradaki maçın günü, g: bugün }. Günler 1970'ten bugüne sayıdır.
   KR.tkB: bu hafta gelecek teklifler. Her biri bir gün taşır (gun), günü gelince KR.teklif'e geçer */
const GUN = (() => {
  const DAY = 864e5, gn = (y, a, d) => Math.floor(Date.UTC(y, a, d) / DAY), hf = g => ((g + 3) % 7 + 7) % 7 /* pazartesi 0 */, cmt = g => g + (5 - hf(g) + 7) % 7, kis = (v, a, b) => Math.min(Math.max(v, a), b);
  const zar = s => { let h = 7; for (const x of s) h = Math.imul(h ^ x.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
  /* Lig haftalarının günleri: cumartesi ya da pazar. Hafta sonu yetmeyen uzun liglerde aralara salı maçı girer. Tek takvim yılında oynanan liglerde mart ile aralık arası */
  let tk = '', tL = [];
  const takvim = K => { const n = K.c.tur.length, a = `${K.l}|${K.y}|${n}`; if (tk === a) return tL; tk = a;
    const tek = K.y < (SEZON.ligOz(K.l).tak || 0), s = cmt(tek ? gn(K.y, 2, 8) : gn(K.y, 7, 9)), W = Math.round((cmt(tek ? gn(K.y, 10, 27) : gn(K.y + 1, 4, 18)) - s) / 7) + 1;
    if (n <= W) return tL = Array.from({ length: n }, (_, i) => s + 7 * Math.round(i * (W - 1) / Math.max(1, n - 1)) + (zar(a + i) % 3 ? 0 : 1));
    const L = Array.from({ length: W }, (_, i) => s + 7 * i), x = n - W; for (let j = 0; j < x; j++) L.push(s + 7 * Math.floor((j + .5) * (W - 1) / x) + 3); return tL = [...new Set(L)].sort((p, q) => p - q).concat(Array.from({ length: n }, (_, i) => s + 7 * (W + i))).slice(0, n); };
  const lig = (K, i) => { const L = takvim(K); return i < L.length ? L[i] : L[L.length - 1] + 7 * (i - L.length + 1); };
  /* Kupa maçı lig maçından önceki çarşamba */
  const kupaG = (K, i) => { const d = lig(K, i); return d - (hf(d) === 6 ? 4 : hf(d) === 5 ? 3 : 1); };
  const acik = K => !!(K && K.c && !K.kov && K.gm);
  const ver = (K, hepsi) => { const A = (K.tkB || []).filter(t => hepsi || t.gun <= K.gm.g); if (!A.length) return []; K.tkB = K.tkB.filter(t => !A.includes(t)); for (const t of A) { if (t.hb) K.haber.unshift(t.hb); delete t.hb; delete t.gun; t.gd = 1; } const X = A.filter(t => K.P.some(p => p.id === t.id)); K.teklif.push(...X); return X; };
  /* a: sıradaki maçın yarışı. sakla: menajer maçını kendi oynadı, haftanın yeni teklifleri günlere dağılır. İlerlemeden sonra dağılmaz, çünkü özet onları zaten söyler */
  function kur(K, a, sakla) {
    if (!K.c || K.kov || !a) { K.gm = null; return null; } const k = [K.klp, K.y, a.kod || 'lig', a.i, K.c.i].join('|'), y = K.klp + K.y; if (K.gm && K.gm.k === k) { K.teklif.forEach(t => t.gd = 1); return K.gm; }
    const i = K.c.i, L = K.c.bitti ? null : lig(K, i), e = K.gm && K.gm.y === y ? K.gm.d : -1e9, b = Math.max(i ? lig(K, i - 1) : lig(K, 0) - 7, e); let d;
    if (a === K.c) d = Math.max(L, b + 1); else if (L == null) d = b + 4; else d = Math.max(b + 1, Math.min(L - 1, Math.max(kupaG(K, i), e === b ? b + 2 : b + 1)));
    K.gm = { k, y, b, d, g: Math.min(b + 1, d) }; K.tkB = [];
    if (sakla && d > K.gm.g) { const n = Math.max(1, d - K.gm.g - 1); K.tkB = K.teklif.filter(t => !t.gd); K.teklif = K.teklif.filter(t => t.gd); for (const t of K.tkB) { t.gun = K.gm.g + 1 + zar(`${t.klp}|${t.id}|${d}`) % n; const p = K.P.find(q => q.id === t.id), h = p ? K.haber.findIndex(x => x.m.startsWith(`${t.klp}, ${p.ad} için`) && x.m.endsWith('teklif etti.')) : -1; if (h >= 0) t.hb = K.haber.splice(h, 1)[0]; } }
    K.teklif.forEach(t => t.gd = 1); return K.gm;
  }
  const kala = K => acik(K) ? K.gm.d - K.gm.g : 0;
  /* Bir gün geçer, o gün gelen teklifler döner */
  const gec = K => { if (!kala(K)) return []; K.gm.g++; return ver(K); };
  const son = K => { if (acik(K)) { K.gm.g = K.gm.d; ver(K, 1); } };
  /* Kondisyon maçtan sonra gün gün toplanır. Maç günü sayı neyse motorun kullandığı odur */
  const kond = (K, d) => { if (!acik(K) || d.k0 == null || d.k0 >= d.k || d.sk) return d.k; const m = K.gm; return Math.round(d.k0 + (d.k - d.k0) * kis((m.g - m.b) / Math.max(1, m.d - m.b), 0, 1)); };
  /* Günün işi: din dinlenme, son maçtan önceki son çalışma, ant antrenman, mac */
  const is = (K, g) => { const m = K.gm; return g === m.d ? 'mac' : g === m.d - 1 ? 'son' : g === m.b + 1 || g === m.d - 6 ? 'din' : 'ant'; };
  /* Takımın önündeki maçlar: [{ g, c, m }], m yoksa eşleşme belli değil */
  const maclar = (K, a, n) => { const c = K.c, ben = (x, T) => T && T.m.find(m => !m[2] && (m[0] === 0 || m[1] === 0)), R = [{ g: K.gm.d, c: a, m: ben(a, a.tur[a.i]), T: a.tur[a.i] }]; if (c.bitti) return R;
    for (let w = c.i; w < c.tur.length && R.length < n + 2; w++) { if (w > c.i) for (const x of KUPALAR.tumu(K)) if (x !== a && !x.bitti && x.h && x.h[x.i] === w && !(x.kod === 'mt' && x.eleme)) { const m = ben(x, x.tur[x.i]); if (m || !x.tur[x.i]) R.push({ g: kupaG(K, w), c: x, m, T: x.tur[x.i] }); } if (w > c.i || a !== c) for (const m of c.tur[w].m.filter(m => !m[2] && (m[0] === 0 || m[1] === 0)).slice(0, 1)) R.push({ g: Math.max(lig(K, w), K.gm.d + (w > c.i ? 1 : a === c ? 0 : 1)), c, m, T: c.tur[w] }); }
    return R.sort((p, q) => p.g - q.g).slice(0, n); };
  return { kur, kala, gec, son, kond, is, maclar, acik, hf, lig, gor: K => K.teklif.forEach(t => t.gd = 1) };
})();

/* ---------- takvim şeridi ---------- */
const gunYaz = (g, o) => new Date(g * 864e5).toLocaleDateString(DIL.en ? 'en-GB' : 'tr-TR', { timeZone: 'UTC', ...o });
const gunAd = { mac: 'Maç günü', son: 'Son idman', din: 'İzin', ant: 'İdman' };
const gunSimge = { din: '<path d="M14 4a8 8 0 1 0 6 11A7 7 0 0 1 14 4Z"/>', ant: '<path d="M8 20 12 5l4 15Zm1.3-5h5.4M5 20h14"/>', son: '<path d="M5 4h14v17H5ZM9 3h6v3H9Zm0 7h6m-6 4h6m-6 4h3"/>' };
function gunHucre(c, sc) {
  const m = KR.gm, L = GUN.maclar(KR, KUPALAR.sira(KR) || c, 6), s = sc.son && sc.son[0], H = [];
  for (let g = m.g - 1; g < m.g + 13; g++) { const x = L.find(q => q.g === g), t = x ? 'mac' : g > m.d ? L.some(q => q.g === g - 1) ? 'din' : L.some(q => q.g === g + 1) ? 'son' : 'ant' : GUN.is(KR, g); let ic;
    if (x) { const r = x.m ? x.c.takimlar[x.m[x.m[0] === 0 ? 1 : 0]] : null, f = r ? forma(r.ad, parseInt(r.yl || r.yil) || KR.y) : null; ic = `${f ? formaSvg(...f, '') : ''}<span class="tkn">${r ? kulYaz(r.ad) : e(x.c.ad)}</span>`; }
    else if (g === m.b && s && s.m[2]) ic = `<b class="gnk_">${skorYaz(s.m[2])}</b><span class="tkn">Son maç</span>`; else if (g <= m.b) ic = ''; else ic = `<svg viewBox="0 0 24 24" aria-hidden="true">${gunSimge[t]}</svg><span class="tkn">${gunAd[t]}</span>`;
    H.push(`<li class="${t === 'mac' ? 'mg ' : ''}${g === m.g ? 'bgn' : g < m.g ? 'tkvg' : ''}"${g === m.g ? ' aria-current="date"' : ''}><small translate="no">${gunYaz(g, { weekday: 'short' })}</small><b translate="no">${gunYaz(g, { day: 'numeric' })}</b>${ic}</li>`); }
  return H.join('');
}
function gunBas() { const k = GUN.kala(KR), g = KR.gm.g; return `<b class="tkvt" translate="no">${gunYaz(g, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b><span>${k > 1 ? `Maça ${k} gün var.` : k ? 'Yarın maç var.' : 'Bugün maç günü.'}</span> <span class="soluk">${{ mac: 'Son dokunuşları yap, takımınla konuş ve sahaya çık.', son: 'Bugün son idman ve basın toplantısı var.', din: 'Takım bugün izinli.', ant: 'Takım bugün antrenmanda.' }[GUN.is(KR, g)]}</span>`; }
/* dug: maç düğmeleri, alt: ilerletme düğmeleri. Gün yoksa (kulüpsüz turnuva) yalnız düğmeler */
const gunSerit = (c, sc, dug, alt, gizli) => { const v = GUN.acik(KR), k = v && !gizli ? GUN.kala(KR) : 0; return `<section class="gns_${v && !k ? ' mgn' : ''}" aria-label="Takvim"><div class="gnb"><div class="gnh">${v ? gunBas() : ''}</div><div class="gnd_"><div class="kum ilb"${gizli ? ' hidden' : ''}>${k ? '<button class="ana" id="gmc">Maç gününe git</button><button id="gun1">Bir gün ilerle</button>' : dug}</div>${alt && !gizli ? `<div class="kum ilb2">${alt}</div>` : ''}</div></div>${v ? `<ol class="gnl">${gunHucre(c, sc)}</ol>` : ''}</section>`; };
/* Günler ekranda tek tek geçer. Oyuncuna teklif gelirse o gün durur */
async function gunIlerle(c, sc, hep) {
  const S = $('.gns_'); S.querySelectorAll('button').forEach(b => b.disabled = true); let T = []; const hiz = matchMedia('(prefers-reduced-motion:reduce)').matches || !hep ? 0 : 130;
  do { T = GUN.gec(KR); if (!S.isConnected) return; $('.gnl', S).innerHTML = gunHucre(c, sc); $('.gnh', S).innerHTML = gunBas(); if (hiz && GUN.kala(KR) && !T.length) await new Promise(o => setTimeout(o, hiz)); } while (hep && GUN.kala(KR) && !T.length && S.isConnected);
  karKaydet(); if (!S.isConnected) return; const y = scrollY; merkez(c); scrollTo(0, y);
  if (T.length) { const t = T[0], p = KR.P.find(q => q.id === t.id); kutu(`<h2>Transfer teklifi geldi</h2><p>${e(t.klp)}, ${e(p.ad)} için ${kp(t.b)} veriyor.</p>${T.length > 1 ? `<p class="soluk">${T.length - 1} teklif daha var.</p>` : ''}<div class="kum"><button class="ana" id="gtB">Teklife bak</button><button class="kpt">Sonra bakarım</button></div>`, (d, kapat) => { $('#gtB', d).onclick = () => { kapat(); gunGit('ktra', 'tek'); }; $('.kpt', d).onclick = kapat; }); }
}
/* Masadaki kutudan sekmeye */
const gunGit = (s, b) => { if (b) karSuz.bol = b; const d = $(`.sek [data-s="${s}"]`); if (d) d.click(); scrollTo(0, 0); };

/* ---------- masanın kutuları ---------- */
function gunKutular(c, a) {
  if (KR.kov) return ''; const t = KR.c.takimlar[0], K = SZ.kadro(a.takimlar[0] === t ? a : c, 0, true), g11 = Math.round(M.guc(K.oyuncular, K.ilk, K.diz)), on = K.ilk.map(i => K.oyuncular[i]).filter(Boolean).map(o => t.d[o.asil]), ort = f => Math.round(on.reduce((s, d) => s + f(d), 0) / (on.length || 1)), kd = ort(d => GUN.kond(KR, d)), mr = ort(d => d.m);
  const E = t.L.map((o, i) => [o, t.d[i]]).filter(([, d]) => !d.st && (d.sk || SZ.cezaK(a, d).cz)).sort((p, q) => q[0][4] - p[0][4]), kt = (ad, s, ic, x = '') => `<div class="pn gkt ${x}"><div class="msbs"><h3>${ad}</h3><button data-git="${s[0]}"${s[2] ? ` data-gb="${s[2]}"` : ''}>${s[1]}</button></div>${ic}</div>`, sy = (ad, v, alt = '') => `<div class="mssy"><small>${ad}</small><b>${v}</b>${alt}</div>`;
  const P = KR.P.filter(p => p.an !== undefined).length, dn = KY.donem(KR), kal = dn ? KY.donemKal(KR) : 0, O = KR.teklif.map(x => [x, KR.P.find(p => p.id === x.id)]).filter(x => x[1]).sort((p, q) => q[0].b - p[0].b), T = SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(x => x.m)), n = T.findIndex(x => x.i === 0), b = Math.max(0, Math.min(n - 3, T.length - 7));
  const F = GUN.acik(KR) && !c.bitti ? GUN.maclar(KR, a, 5) : [];
  return `<div class="gkl">${kt('Kadro', ['kkad', 'Kadroyu düzenle'], `<div class="msra">${sy('İlk 11 gücü', g11)}${sy('Kondisyon', kd, cubuk(kd))}${sy('Moral', moral(mr), cubuk(mr))}</div>${E.length ? `<ul class="gke">${E.slice(0, 3).map(([o, d]) => `<li><span translate="no">${e(o[0])}</span><small class="kt">${d.sk ? `sakat, ${d.sk} maç` : `cezalı, ${SZ.cezaK(a, d).cz} maç`}</small></li>`).join('')}${E.length > 3 ? `<li><small class="soluk">${E.length - 3} oyuncu daha eksik</small></li>` : ''}</ul>` : '<p class="soluk kck">Eksik oyuncun yok.</p>'}`)}
  ${kt('Antrenman', ['kant', 'Antrenmanı ayarla'], `<div class="msra">${sy('Bu haftanın yükü', KY.ANT[KR.ant].ad)}${sy('Özel çalışan', P)}</div><p class="soluk kck">${KY.ANT[KR.ant].a}</p>`)}
  ${kt('Transfer', ['ktra', O.length ? 'Tekliflere bak' : 'Oyuncu ara', O.length ? 'tek' : 'ara'], `<div class="msra">${sy('Dönem', dn ? 'Şu an açık' : 'Şu an kapalı')}${sy('Gelen teklif', O.length)}</div>${O.length ? `<ul class="gke">${O.slice(0, 3).map(([x, p]) => `<li><span><span>${e(x.klp)}</span> <small class="soluk" translate="no">${e(p.ad)}</small></span><b>${kp(x.b)}</b></li>`).join('')}</ul>` : `<p class="soluk kck">${dn ? kal > 1 ? `Dönem ${kal} hafta daha açık.` : 'Dönem sıradaki maçla kapanıyor.' : 'Dönem açılınca oyuncu alıp satabilirsin.'}</p>`}`)}
  ${F.length ? kt('Fikstür', ['fik', 'Bütün fikstür'], `<ul class="gke gkf">${F.map(x => { const r = x.m && x.c.takimlar[x.m[x.m[0] === 0 ? 1 : 0]]; return `<li><small translate="no">${gunYaz(x.g, { day: 'numeric', month: 'short' })}</small><span>${r ? kulYaz(r.ad) : 'Rakip belli değil'}${x.c === c ? '' : ` <small class="soluk">${e(x.c.ad)}</small>`}</span><small class="soluk">${!x.m || x.T.notr ? '' : x.m[0] === 0 ? 'içeride' : 'deplasman'}</small></li>`; }).join('')}</ul>`) : ''}
  ${kt('Puan durumu', ['puan', 'Bütün tablo'], `<ul class="gke gkp">${T.slice(b, b + 7).map((x, j) => `<li${x.i === 0 ? ' class="ben"' : ''}><small>${b + j + 1}</small><span>${tad(c, x.i, kulYaz)}</span><small class="soluk">${x.o} maç</small><b>${x.p}</b></li>`).join('')}</ul>`, 'gkm')}
  ${karUst()}</div>`;
}

/* ---------- maçtan önce takımla son konuşma ---------- */
function sonSoz(git) {
  const A = D.tk[0], L = A.ilk.map(i => A.oyuncular[i]).filter(Boolean), ort = L.reduce((s, o) => s + (o.mor0 ?? 55), 0) / (L.length || 1), h = M.odaOnce(ort);
  kutu(`<h2>Takımla son konuşma</h2><p>${h === 'hevesli' ? 'Soyunma odası kıpır kıpır. Oyuncular bir an önce sahaya çıkmak istiyor.' : 'Soyunma odası sessiz. Oyuncular gergin, gözler sende.'}</p><p>Takıma ne diyeceksin?</p><div class="kon"><button data-ms="ov" title="Sıcak bir ses, omuza bir el.">Size güveniyorum</button><button data-ms="ates" title="Masaya vurup kapıyı göster.">Çıkın ve bu maçı alın</button><button data-ms="azar" title="Kapıyı çarp, kimseye bakma.">Hata istemiyorum</button><button data-ms="sakin" title="Otur, alçak sesle konuş.">Sakin olun, oyununuzu oynayın</button></div><div class="kum"><button id="msK">Konuşmadan çık</button><button class="kpt">Kadroya dön</button></div>`, (d, kapat) => {
    $('.kpt', d).onclick = kapat; $('#msK', d).onclick = () => { D.soz = 0; kapat(); git(); };
    d.querySelectorAll('[data-ms]').forEach(b => b.onclick = () => { const x = M.sozOnce(h, b.dataset.ms); D.soz = x.e; $('.kon', d).outerHTML = `<p role="status"><b>${e(x.m)}</b></p>`; $('.kum', d).innerHTML = '<button class="ana" id="msC">Sahaya çık</button>'; $('#msC', d).onclick = () => { kapat(); git(); }; $('#msC', d).focus(); }); });
}
