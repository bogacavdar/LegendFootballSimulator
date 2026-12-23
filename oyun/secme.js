'use strict';
/* Kadro seçme modu: tür (kulüp / milli takım) -> takım -> ya diziliş ve her bölge için 5 adaydan biri (11 + 5 yedek), ya da istenen yılın gerçek kadrosu */
const HV = {}, U_ = M.uyum;
window.HAVUZ = (s, d) => HV[s] = d;
const havuzYukle = s => HV[s] ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = `havuz/${s}.js`; x.onload = ok; x.onerror = no; document.head.append(x); });
const LIG = Object.fromEntries(Object.entries(SEZON.LIGA).map(([l, x]) => [l, x[0]])), BLIG = Object.fromEntries(SEZON.BUYUK.map(l => [l, LIG[l]]));   // bütün ligler, altı büyük lig
/* Lig seçim kutusu: büyükler üstte, ötekiler abece sırasıyla */
const ligSecenek = s => { const L = Object.keys(LIGLER), o = l => `<option value="${l}" ${l === s ? 'selected' : ''}>${LIG[l]} Ligi</option>`; return L.filter(l => BLIG[l]).map(o).join('') + L.filter(l => !BLIG[l]).sort((a, b) => LIG[a].localeCompare(LIG[b], 'tr')).map(o).join(''); };
const sezonSecenek = (l, s) => Object.keys(LIGLER[l]).reverse().map(y => `<option value="${y}" ${+y === s ? 'selected' : ''}>${SEZON.sezonAd(+y, l)}</option>`).join('');
const yakinYil = (l, y) => LIGLER[l][y] ? y : +Object.keys(LIGLER[l]).reduce((a, b) => Math.abs(b - y) < Math.abs(a - y) ? b : a);
const MAD = { KL: 'Kaleci', STP: 'Stoper', BEK: 'Bek', DOS: 'Defansif orta saha', OS: 'Orta saha', OOS: 'Ofansif orta saha', KNT: 'Kanat', SF: 'Santrfor' };
const YEDEK = [['Yedek kaleci', ['KL']], ['Yedek defans', ['STP', 'BEK']], ['Yedek orta saha', ['OS', 'DOS', 'OOS']], ['Yedek kanat', ['KNT']], ['Yedek forvet', ['SF']]];
const OZ = ['HIZ', 'ŞUT', 'PAS', 'DRİ', 'DEF', 'FİZ'], OZK = ['UÇM', 'ELT', 'AYK', 'REF', 'ÇIK', 'YER'];
const KFORMA = { Galatasaray: ['#c8102e', '#f6b221'], 'Fenerbahçe': ['#17307a', '#ffe000'], 'Beşiktaş': ['#1b1b1f', '#f4f4f4'], Trabzonspor: ['#7a1f35', '#5fb4e5'], Bursaspor: ['#118a4e', '#f4f4f4'], Antalyaspor: ['#d0202e', '#f4f4f4'], 'Göztepe': ['#e2b007', '#b3202e'], 'Barcelona': ['#a01c45', '#f2d24a'], 'Real Madrid': ['#f4f4f4', '#4a3a9a'], 'Atlético Madrid': ['#cc2a36', '#1d2f66'], Valencia: ['#f4f4f4', '#1b1b1f'], Sevilla: ['#f4f4f4', '#cf2030'], Juventus: ['#1b1b1f', '#f4f4f4'], Milan: ['#c21a28', '#f4f4f4'], Inter: ['#1560bd', '#f4f4f4'], Roma: ['#8e1f2f', '#f4f4f4'], Napoli: ['#2ea2dc', '#f4f4f4'], Lazio: ['#8fd0f0', '#1d2f66'], 'Bayern Münih': ['#d3122e', '#f4f4f4'], 'Borussia Dortmund': ['#fde100', '#1b1b1f'], 'Manchester United': ['#d2122e', '#f4f4f4'], Liverpool: ['#c1121f', '#f4f4f4'], Arsenal: ['#db1f2f', '#f2d24a'], Chelsea: ['#1a3fa0', '#f4f4f4'], 'Manchester City': ['#7cc0ea', '#1d2f66'], 'Tottenham Hotspur': ['#f4f4f4', '#1d2650'], 'Newcastle United': ['#1b1b1f', '#f4f4f4'], Everton: ['#1f49a5', '#f4f4f4'], 'Paris Saint-Germain': ['#1b2f63', '#f4f4f4'], Marsilya: ['#f4f4f4', '#2fa3dc'], Lyon: ['#f4f4f4', '#1b3f94'], Monaco: ['#d8202e', '#f4f4f4'], Ajax: ['#d2122e', '#1d2f66'], 'PSV Eindhoven': ['#e01e2c', '#f4f4f4'], Porto: ['#1c4fa3', '#f4f4f4'], Benfica: ['#dc1f2c', '#f4f4f4'], 'Sporting Lizbon': ['#0f7f4a', '#f4f4f4'], 'Boca Juniors': ['#163a7d', '#f5c518'], 'River Plate': ['#f4f4f4', '#d0202f'], Santos: ['#f4f4f4', '#1b1b1f'], Flamengo: ['#b81d24', '#f4f4f4'] };
Object.assign(FORMA, KFORMA);
const Z = { o: [], bitir: null };   // bitir: kupa ve ligde kadro tamamlanınca çağrılır
/* Günün kadrosunda adaylar herkese aynı çıkar: zar o günün ve seçimin sayısından atılır */
let zar = Math.random; const rs = a => a[Math.floor(zar() * a.length)];

/* ---------- açılış ---------- */
/* Ana ekranın bir bölümü hata verirse yalnızca o bölüm görünmez, menü yine açılır */
const bolum = f => { try { return f(); } catch (h) { console.error(h); return ''; } };
function giris() {
  if (iptal) { iptal(); iptal = null; } D.sz = null; Z.bitir = null; document.title = 'Legend Football Simulator';
  kok.innerHTML = `<div class="sar gir"><button class="mrkd" id="mrk" lang="en" title="Açılış ekranı"><i>Legend</i> Football Simulator</button><h1>Ne oynamak istersin?</h1><div class="kum" style="margin-top:0">${bolum(kurGiris)}</div>
  ${bolum(sezonGiris)}
  ${bolum(paylasGiris)}
  <div class="pn"><h2>Tek maç: kadronu seç</h2><p>Bir kulüp ya da milli takım al, dizilişini kur. Her bölge için şansına 5 futbolcu çıkar, birini seçersin. İstersen beğendiğin bir yılın gerçek kadrosuyla oyna.</p><div class="kum"><button class="ana" data-m="1">Bilgisayara karşı</button><button data-m="2">Arkadaşına karşı (aynı ekran)</button></div></div>
  <div class="pn"><h2>Tek maç: turnuva kadroları</h2><p>2002 Türkiye, 1986 Arjantin... Gerçek turnuva kadroları seçimsiz, olduğu gibi oynar.</p><div class="kum"><button data-m="0">Turnuva takımı seç</button></div></div>
  <div class="pn"><h2>Tek maç: hayal kadrosu</h2><p>Maradona ile Messi aynı takımda. Bütün dönemlerin yıldızlarından istediğini al, kendi karmanı kur.</p><div class="kum"><button id="hylB">Kadronu kur</button></div></div>
  <label class="uzl"><input type="checkbox" ${D.uzatma ? 'checked' : ''}> Berabere biterse uzatma ve penaltılar</label>${surumDugme()}</div>`;
  $('#hylB').onclick = hayal; bolum(sezonBagla); bolum(paylasBagla); bolum(kurBagla); $('#mrk').onclick = acilis; surumBagla(giris); $('.uzl input').onchange = v => D.uzatma = v.target.checked;
  kok.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = +b.dataset.m; D.iki = m === 2; D.secme = m > 0; if (!m) return secim(); Z.o = [{ n: 0, ad: m === 2 ? '1. oyuncu' : 'Sen' }, { n: 1, ad: m === 2 ? '2. oyuncu' : 'Bilgisayar', yz: m === 1 }]; takimSec(0); });
}

/* Kulüp listesinin ülkeleri: altı büyük ligin ülkesi üstte, ötekiler abece sırasıyla */
const ULK = { TR: 'Türkiye', EN: 'Birleşik Krallık', ES: 'İspanya', IT: 'İtalya', DE: 'Almanya', FR: 'Fransa' };
const ulkeler = () => [...new Set(TAKIM.k.filter(t => !t[3] && !Object.values(ULK).includes(t[2])).map(t => t[2]))].sort((a, b) => !a - !b || a.localeCompare(b, 'tr'));

/* ---------- takım ve diziliş ---------- */
function takimSec(n) {
  const o = Z.o[n]; let tur = o.tur || null, ara = '', lig = 'TR', sec = o.t || null, diz = o.diz || '4-4-2';
  const norm = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[-.' ]+/g, ' ').trim();
  const adim1 = () => { kok.innerHTML = `<div class="sar gir"><p class="soluk">${D.iki ? e(o.ad) : 'Takımını kur'}</p><h1>Kulüp mü, milli takım mı?</h1><div class="buy"><button data-t="k"><b>Kulüp</b><span>${TAKIM.k.length} kulüp</span></button><button data-t="m"><b>Milli takım</b><span>${TAKIM.m.length} ülke</span></button></div><div class="kum"><button id="g">Geri</button></div></div>`;
    kok.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (tur !== b.dataset.t) sec = null; tur = b.dataset.t; adim2(); }); $('#g').onclick = () => n ? takimSec(0) : Z.bitir ? Z.geri() : giris(); };
  const adim2 = () => {
    kok.innerHTML = `<div class="sar gir"><p class="soluk">${D.iki ? e(o.ad) : 'Takımını kur'}</p><h1>${tur === 'k' ? 'Kulübünü seç' : 'Milli takımını seç'}</h1><div class="pn"><div class="arb"><input type="search" placeholder="Takım ara" aria-label="Takım ara" value="${e(ara)}">${tur === 'k' ? `<select aria-label="Ülke">${Object.entries(BLIG).map(([a, b]) => `<option value="${a}" ${a === lig ? 'selected' : ''}>${a === 'EN' ? 'İngiltere, İskoçya, Galler' : b}</option>`).join('')}${ulkeler().map(u => `<option value="${e(u)}" ${u === lig ? 'selected' : ''}>${e(u || 'Ülkesi bilinmeyen')}</option>`).join('')}</select>` : ''}</div><div class="liste"></div></div><div class="kum"><button id="g">Geri</button><button id="r">Rastgele takım</button></div></div>`;
    const ciz = () => { const q = norm(ara), L = TAKIM[tur].filter(t => q ? norm(t[1] + ' ' + t[2]).includes(q) : tur === 'm' || (BLIG[lig] ? t[3] === lig || !t[3] && t[2] === ULK[lig] : t[2] === lig)).slice(0, 500); $('.liste').innerHTML = L.map(t => `<button data-q="${t[0]}"><span>${e(t[1])}${t[2] && !t[3] ? ` <small class="soluk">${e(t[2])}</small>` : ''}</span><span class="soluk">${t[5]} oyuncu</span></button>`).join('') || '<p class="soluk" style="padding:12px">Bu adla takım yok.</p>'; };
    $('input').oninput = v => { ara = v.target.value; ciz(); }; if ($('select')) $('select').onchange = v => { lig = v.target.value; ara = $('input').value = ''; ciz(); };
    $('.liste').onclick = v => { const b = v.target.closest('button'); if (b) { sec = TAKIM[tur].find(t => t[0] === b.dataset.q); adimN(); } }; $('#g').onclick = adim1; $('#r').onclick = () => { sec = rs(TAKIM[tur].filter(t => tur === 'm' ? t[4] >= 78 : t[3])); adimN(); }; ciz(); };
  const ileri = () => { if (n === 0 && D.iki) takimSec(1); else secmeBasla().catch(h => { console.error(h); const u = $('.uyari'); if (u) u.textContent = 'Rakip takım yüklenemedi. Yeniden dokun.'; }); };
  const adimN = () => { const Y = takimYil(tur, sec); if (!Y.length) return adim3();
    kok.innerHTML = `<div class="sar gir"><p class="soluk">${e(sec[1])}</p><h1>Kadron nasıl olsun?</h1><div class="buy"><button id="sns"><b>Şansına çıkanlardan seç</b><span>Her bölgeye 5 futbolcu gelir, istediğini alırsın</span></button><button id="yil"><b>Bir yılın kadrosuyla oyna</b><span>${Y.length} ${tur === 'k' ? 'sezon' : 'turnuva'} var</span></button></div><div class="kum"><button id="g">Geri</button></div></div>`;
    $('#g').onclick = adim2; $('#sns').onclick = adim3; $('#yil').onclick = () => adimY(Y); };
  const adimY = Y => { kok.innerHTML = `<div class="sar gir"><p class="soluk">${e(sec[1])}</p><h1>Hangi yılın kadrosu?</h1><div class="pn"><div class="liste uzn">${Y.map((x, i) => `<button data-i="${i}"><span>${e(x.ad)}${x.r ? ` <small class="soluk">ligde ${x.r}.</small>` : ''}</span><span class="soluk">gücü ${x.g}</span></button>`).join('')}</div></div><p class="uyari" role="alert"></p><div class="kum"><button id="g">Geri</button></div></div>`; $('#g').onclick = adimN;
    kok.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { try { const h = await yilKadro(sec, Y[+b.dataset.i]); Object.assign(o, { tur, t: sec, k: [], hazir: h }); } catch { $('.uyari').textContent = 'Kadro yüklenemedi. Bağlantını kontrol edip yeniden dokun.'; return; } ileri(); }); };
  const adim3 = () => { const y = havuzYukle(sec[0]);
    kok.innerHTML = `<div class="sar gir"><p class="soluk">${e(sec[1])}</p><h1>Dizilişini seç</h1><div class="dzl">${Object.keys(M.DIZ).map(d => `<button data-d="${d}" class="${d === diz ? 'acik' : ''}"><span class="mini">${M.DIZ[d].map(s => `<i style="left:${s.y}%;top:${96 - s.x * 1.12}%"></i>`).join('')}</span><b>${d}</b></button>`).join('')}</div><p class="uyari" role="alert"></p><div class="kum"><button id="g">Geri</button></div></div>`;
    $('#g').onclick = () => takimYil(tur, sec).length ? adimN() : adim2(); kok.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { diz = b.dataset.d; try { await y; } catch { $('.uyari').textContent = 'Takım yüklenemedi. Bağlantını kontrol edip yeniden dene.'; HV[sec[0]] = undefined; return; } Object.assign(o, { tur, t: sec, diz, k: [], hazir: null }); ileri(); }); };
  tur && sec ? adim2() : adim1();
}

/* ---------- yılın gerçek kadrosu ---------- */
/* Takımın kadrosu bulunan yılları, yeniden eskiye: kulüpte lig sezonları, milli takımda turnuvalar */
function takimYil(tur, t) {
  if (tur === 'm') return DIZIN.filter(d => d[2][t[1]]).map(d => ({ s: d[0], y: +d[1].slice(0, 4), ad: d[1], g: d[2][t[1]] }));
  const R = []; for (const l in LIGLER) if (l === t[3] || (ULK[l] || (l === 'SC' ? ULK.EN : SEZON.LIGA[l][1])) === t[2]) for (const y in LIGLER[l]) { const x = LIGLER[l][y].t[t[1]]; if (x) R.push({ k: `${l}-${y}`, y: +y, ad: SEZON.sezonAd(+y, l) + (l[1] > '0' && l[1] < '9' ? `, ${LIG[l]} Lig` : ''), g: x[0], r: x[1] }); } return R.sort((a, b) => b.y - a.y);
}
async function yilKadro(t, x) {
  if (x.s) await yukle(x.s); else await ligYukle(x.k); const L = x.s ? KD[x.s][t[1]] : LY[x.k][t[1]];
  return { ad: x.ad, y: x.y, kod: x.s || x.k, gk: x.s ? null : [x.k, t[1]], L: L.map(o => [o[0], o[1], o[2], !x.s && o[7] ? x.y - o[7] : o[3], o[4], o[5], x.s ? o[6] || '' : t[1], 0, x.y, [x.y]]) };
}
/* Rakip için: verilen güce yakın rastgele bir takım ve yılı */
function yakinRakip(tur, t, g) { for (let f = 4; f < 40; f += 4) for (let i = 0; i < 60; i++) { const r = rs(TAKIM[tur].filter(x => x[0] !== t[0] && (tur === 'm' || x[3]))), x = rs(takimYil(tur, r).concat(null)); if (x && Math.abs(x.g - g) <= f) return [r, x]; } }

/* ---------- 5 aday ---------- */
const SZF = ov => SEZON.fiyat(ov), kadroYl = o => o.k.map(x => x.a);
const kimlik = r => r[0] + r[2];
function adaylar(o, mvler, alinan, arkadas) {
  zar = Z.gun && !o.yz ? tohum(Z.gun.n * 104729 + o.k.length * 31) : Math.random; try { return adaylar_(o, mvler, alinan, arkadas); } finally { zar = Math.random; }
}
function adaylar_(o, mvler, alinan, arkadas) {   // arkadas: verilirse 5 adaydan biri, mümkünse seçilmiş biriyle birlikte oynamış olur
    // önce asıl mevkisi o bölge olanlar, yetmezse en yakın mevkiler
  const ser = HV[o.t[0]].filter(r => !alinan.has(kimlik(r))), oyn = ser.filter(r => r[5].some(v => v[0] - r[2] >= 19)), H = oyn.filter(r => r[1].some(m => mvler.includes(m))).length >= 5 ? oyn : ser, tam = H.filter(r => r[1].some(m => mvler.includes(m))), kes = tam.filter(r => !r[3]), c = [];
  const cek = L => { L = L.filter(r => !c.includes(r)); while (c.length < 5 && L.length) { let t = L.reduce((a, r) => a + r[4], 0) * zar(), i = 0; while (i < L.length - 1 && (t -= L[i][4]) > 0) i++; c.push(L.splice(i, 1)[0]); } };
  if (arkadas && arkadas.length) { const b = rs(arkadas), y = new Set(b.yl), L = tam.filter(r => r[5].filter(v => y.has(v[0])).length > 1); if (L.length) { let t = L.reduce((a, r) => a + r[4], 0) * zar(), i = 0; while (i < L.length - 1 && (t -= L[i][4]) > 0) i++; c.push(L[i]); } }
  cek(kes.length >= 12 ? kes : tam); if (c.length < 5) cek(tam); if (c.length < 5) { const u = r => Math.max(...mvler.map(m => U_(m, { mv: r[1] }))); cek(H.filter(r => u(r) >= .93)); if (c.length < 5) cek(H.filter(r => u(r) >= .8)); }
  if (!c.length && o.k) { const b = new Set(o.k.map(x => kimlik(x.a.r))); cek(HV[o.t[0]].filter(r => !b.has(kimlik(r)) && r[1].some(m => mvler.includes(m)))); if (!c.length) cek(HV[o.t[0]].filter(r => !b.has(kimlik(r)))); }   // iki taraf aynı küçük kulüpse aynı oyuncu iki takımda da olabilir
  return c.map(r => { const buyuk = r[5].filter(v => v[0] - r[2] >= 19), v = rs(buyuk.length ? buyuk : r[5]); return { r, y: v[0], ov: v[1], oz: v.slice(2), yl: r[5].map(v => v[0]), f: SZF(v[1]) }; }).sort(() => zar() - .5);
}
const NO = { KL: [1], STP: [4, 5, 6], BEK: [2, 3, 22], DOS: [6, 14, 16], OS: [8, 5, 20], OOS: [10, 21, 20], KNT: [7, 11, 17], SF: [9, 10, 18] };
const tur = k => k < 11 ? null : YEDEK[k - 11], mv = (o, k) => k < 11 ? [M.DIZ[o.diz][k].m] : tur(k)[1];
const al = (o, k, a, alinan) => { alinan.add(kimlik(a.r)); o.k.push({ no: noVer(o, mv(o, k)[0]), a }); };
function noVer(o, m) { const kul = new Set(o.k.map(x => x.no)), no = [...(NO[m]), 12, 13, 15, 19, 23, 24, 25, 26, 27, 28].find(x => !kul.has(x)); return no; }
const yzAl = (o, k, alinan) => { const m = mv(o, k), ks = kadroYl(o); let c = adaylar(o, m, alinan, ks).map(a => [a, a.ov * Math.max(...m.map(x => U_(x, { mv: a.r[1] }))) + 3 * ks.reduce((t, b) => t + M.bag(a, b), 0) / (ks.length || 1)]).sort((a, b) => b[1] - a[1]);
  if (c.length) al(o, k, c[Math.random() < .7 || c.length < 2 ? 0 : 1][0], alinan); };
/* ek: { ks: seçilmiş oyuncular, btc, para: yalnızca eski bütçeli kayıtlarda } */
const adayKart = (a, i, mvler, ek = {}) => {
  const K = a.r[1].includes('KL'), y = a.r[1].some(m => mvler.includes(m)), ark = (ek.ks || []).filter(b => M.bag(a, b) > .5).map(b => soyad(b.ad || b.r[0])), yok = ek.btc && a.f > ek.para && i !== ek.i;
  return `<button data-i="${i}" ${yok ? 'disabled' : ''}><span class="ov">${a.ov}</span><span class="kim"><b>${e(a.r[0])}</b><span>${a.y}, ${a.y - a.r[2]} yaşında, ${a.r[1].map(m => MAD[m].toLocaleLowerCase('tr')).join(' / ')}${y ? '' : ' <em>(yakın mevki)</em>'}</span>${ek.btc ? `<span class="fyt">${yok ? `${SEZON.para(a.f)}, bütçen yetmiyor` : a.f > ek.para ? ek.para ? `Kalan paranla gelir (${SEZON.para(ek.para)})` : 'Bedavaya gelir' : SEZON.para(a.f)}</span>` : ''}${ark.length ? `<span class="ark">${ark.length > 2 ? `${e(ark.slice(0, 2).join(', '))} ve ${ark.length - 2} kişiyle daha oynadı` : `${e(ark.join(' ve '))} ile oynadı`}</span>` : ''}</span><span class="oz">${a.oz.map((v, j) => `<span><small>${(K ? OZK : OZ)[j]}</small>${v}</span>`).join('')}</span></button>`;
};
async function secmeBasla() {
  const alinan = new Set(), T = Z.o; if (T[1] && T[1].sabit) { (T[1].kk || []).forEach(x => alinan.add(kimlik(x.a.r))); }
  else if (T[1] && T[1].yz && T[0].hazir) { const [r, x] = yakinRakip(T[0].tur, T[0].t, M.guc(...(L => { const d = M.otoDiz(L); return [L, d.ilk, d.diz]; })(T[0].hazir.L.map(M.oyuncu)))); T[1].t = r; T[1].hazir = await yilKadro(r, x); }
  else if (T[1] && T[1].yz) { T[1].hazir = null; T[1].t = rs(TAKIM[T[0].tur].filter(t => t[0] !== T[0].t[0] && Math.abs(t[4] - T[0].t[4]) <= 5 && (T[0].tur === 'm' || t[3] || T[0].t[3] === ''))) || rs(TAKIM[T[0].tur]); T[1].diz = rs(Object.keys(M.DIZ)); await havuzYukle(T[1].t[0]); }
  T.forEach(o => { o.k = o.kk ? o.kk.slice() : []; o.r = forma(o.t[1]); }); if (T[1]) renkAyar(T.map(o => o.t[1])).forEach((r, i) => T[i].renk = r); else T[0].renk = T[0].r[0];
  const adim = () => {
    const B = T.filter(o => !o.hazir), k = Math.min(16, ...B.map(o => o.k.length)), o = B.find(x => x.k.length === k && !x.yz) || B.find(x => x.k.length === k);
    if (k === 16) return bitir(); if (o.yz) { yzAl(o, k, alinan); return adim(); }
    const R = T[1 - o.n], S = M.DIZ[o.diz], ks = kadroYl(o), c = adaylar(o, mv(o, k), alinan, ks), ad = tur(k) ? tur(k)[0] : MAD[S[k].m];
    kok.innerHTML = `<div class="sar"><div class="ust"><div><p class="soluk">${D.iki ? `<b style="color:var(--vurgu)">${e(o.ad)}</b>, ` : ''}${e(o.t[1])}, seçim ${k + 1}/16</p><h1>${ad} seç</h1></div><button id="cik">Baştan başla</button></div>
    <div class="secg"><div class="aday">${c.map((a, i) => adayKart(a, i, mv(o, k), { ks })).join('')}</div>
    <div><div class="saha kcks"><i></i>${bagCiz(ks, S.map((_, j) => j), o.diz)}${S.map((s, j) => { const p = o.k[j]; return `<div class="oy ${j === k ? 'sec' : ''}" style="left:${10 + s.y * .8}%;top:${93 - s.x * 1.08}%"><b style="background:${p ? o.renk : '#0006'};color:${p ? ustyazi(o.renk) : '#fff'}">${p ? p.a.ov : ''}</b><span>${p ? e(soyad(p.a.r[0])) : s.m}</span>${p ? `<small>${p.a.y}</small>` : ''}</div>`; }).join('')}</div>
    <p class="kck" style="margin-top:8px">Uyum: <b>${uyumYaz(M.kimya(ks, S.map((_, j) => j), o.diz).ort)}</b> <span class="soluk">Yeşil çizgi birlikte oynamış demek.</span></p>${o.k.length > 11 ? `<p class="kck" style="margin-top:8px">Yedekler: ${o.k.slice(11).map(p => `${e(soyad(p.a.r[0]))} ${p.a.ov}`).join(', ')}</p>` : ''}
    ${!R ? '' : `<p class="kck soluk" style="margin-top:8px">Rakip ${e(R.t[1])} (${R.hazir ? R.hazir.ad : R.diz})${R.k.length ? `. Son seçimi: ${e(R.k[R.k.length - 1].a.r[0])} ${R.k[R.k.length - 1].a.y}, gücü ${R.k[R.k.length - 1].a.ov}` : ''}</p>`}</div></div></div>`;
    scrollTo(0, 0); $('#cik').onclick = giris; kok.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { al(o, k, c[+b.dataset.i], alinan); adim(); });
  };
  const bitir = () => { if (Z.bitir) return Z.bitir(T, alinan); D.tk = T.map(o => ({ ad: o.t[1], tur: o.yz ? o.ad : D.iki ? o.ad : 'Senin takımın', yil: '', renk: o.renk, oyuncular: o.k.map(({ no, a }) => M.oyuncu([a.r[0], no, a.r[1], a.y - a.r[2], a.ov, a.oz, `${o.t[1]} ${a.y}`, 0, a.y, a.yl])), diz: o.diz, ilk: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], anlayis: 0, pas: 1, pres: 1, sert: 1 })); D.tk.forEach((t, n) => { const h = T[n].hazir; if (!h) return t.oyuncular.forEach((p, i) => p.yil = T[n].k[i].a.y); const L = h.L.map(M.oyuncu), d = M.otoDiz(L); Object.assign(t, { gk: Z.gun ? null : h.gk, oyuncular: L, diz: d.diz, ilk: d.ilk, yil: T[n].tur === 'm' ? String(h.y) : h.ad }); }); D.kod = Z.gun ? '' : kadroKod(T[0]); taktikEkrani(); };
  adim();
}
const soyad = a => M.oyuncu([a]).kisa;
