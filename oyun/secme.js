'use strict';
/* Kadro seçme modu: tür (kulüp / milli takım) -> takım -> ya diziliş ve her bölge için 5 adaydan biri (11 + 5 yedek), ya da istenen yılın gerçek kadrosu */
const HV = {}, U_ = M.uyum;
window.HAVUZ = (s, d) => HV[s] = d;
const havuzYukle = s => HV[s] ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = veriYolu(`havuz/${s}.js`); x.onload = ok; x.onerror = no; document.head.append(x); });
const LIG = Object.fromEntries(Object.entries(SEZON.LIGA).map(([l, x]) => [l, x[0]])), BLIG = Object.fromEntries(SEZON.BUYUK.map(l => [l, LIG[l]]));   // bütün ligler, altı büyük lig
/* Lig seçim kutusu: büyükler üstte, ötekiler abece sırasıyla */
const ligSecenek = s => { const L = Object.keys(LIGLER), o = l => `<option value="${l}" ${l === s ? 'selected' : ''}>${LIG[l]} Ligi</option>`; return L.filter(l => BLIG[l]).map(o).join('') + L.filter(l => !BLIG[l]).sort((a, b) => LIG[a].localeCompare(LIG[b], 'tr')).map(o).join(''); };
const sezonSecenek = (l, s) => Object.keys(LIGLER[l]).reverse().map(y => `<option value="${y}" ${+y === s ? 'selected' : ''}>${SEZON.sezonAd(+y, l)}</option>`).join('');
const yakinYil = (l, y) => LIGLER[l][y] ? y : +Object.keys(LIGLER[l]).reduce((a, b) => Math.abs(b - y) < Math.abs(a - y) ? b : a);
/* Kadro listesindeki sıra ve bölümler: kaleciden santrfora */
const MVS = ['KL', 'STP', 'BEK', 'DOS', 'OS', 'OOS', 'KNT', 'SF'], mvSira = mv => MVS.indexOf(mv[0]), mvBol = mv => { const n = mvSira(mv); return n < 1 ? 'Kaleciler' : n < 3 ? 'Savunma oyuncuları' : n < 6 ? 'Orta saha oyuncuları' : 'Hücum oyuncuları'; };
const MAD = { KL: 'Kaleci', STP: 'Stoper', BEK: 'Bek', DOS: 'Defansif orta saha', OS: 'Orta saha', OOS: 'Ofansif orta saha', KNT: 'Kanat', SF: 'Santrfor' };
/* Bek ve kanadın tarafı biliniyorsa adıyla yazılır ("Sol bek"). i: oyuncunun kimliği */
const TRFAD = { L: { BEK: 'Sol bek', KNT: 'Sol kanat' }, R: { BEK: 'Sağ bek', KNT: 'Sağ kanat' } }, mevAd = (m, i) => (typeof taraf === 'function' && TRFAD[taraf(i)] || {})[m] || MAD[m];
/* Listelerdeki kısa yazı: "BEK/STP sol" */
const mvTrf = (mv, t) => mv.join('/') + (mv.some(m => m === 'BEK' || m === 'KNT') ? t === 'L' ? ' sol' : t === 'R' ? ' sağ' : '' : ''), mvKod = (mv, i) => mvTrf(mv, typeof taraf === 'function' ? taraf(i) : '');
/* Turnuva, havuz ve hayal kadrosu satırlarında kimlik yazmaz: yerine ad ve doğum yılından bulunan taraf sayısı geçer (tNo). Dosyası bu oyunlardan biri açılınca yüklenir, gelmezse taraf bilinmiyor sayılır */
const tarafYukle = () => window.TARAF_AD ? Promise.resolve() : new Promise(ok => { const x = document.createElement('script'); x.src = 'taraf_ad.js'; x.onload = x.onerror = ok; document.head.append(x); }), tNo = (ad, dog) => window.TARAF_AD ? TARAF_AD(ad, dog) : 0;
/* Dizilişteki yerin adı: "Sol bek", "Sağ kanat". tersMi: oyuncunun bilinen tarafı o yerin tarafı değil */
const yerAd = s => (TRFAD[s.y < 50 ? 'L' : 'R'] || {})[s.m] || MAD[s.m], tersMi = (s, mv, t) => !!M.TERS[s.m] && mv.some(m => M.TERS[m]) && (t === 'L' || t === 'R') && (t === 'L') !== (s.y < 50);
const YEDEK = [['Yedek kaleci', ['KL']], ['Yedek defans', ['STP', 'BEK']], ['Yedek orta saha', ['OS', 'DOS', 'OOS']], ['Yedek kanat', ['KNT']], ['Yedek forvet', ['SF']]];
const OZ = ['HIZ', 'ŞUT', 'PAS', 'DRİ', 'DEF', 'FİZ'], OZK = ['UÇM', 'ELT', 'AYK', 'REF', 'ÇIK', 'YER'], OZA = ['Hız', 'Şut', 'Pas', 'Dripling', 'Savunma', 'Fizik'], OZKA = ['Uçma', 'Top tutma', 'Ayak', 'Refleks', 'Çıkış', 'Yer tutma']; /* oyuncu kartında tam adları yazar */
const KFORMA = { Galatasaray: ['#c8102e', '#f6b221'], 'Fenerbahçe': ['#17307a', '#ffe000'], 'Beşiktaş': ['#1b1b1f', '#f4f4f4'], Trabzonspor: ['#7a1f35', '#5fb4e5'], Bursaspor: ['#118a4e', '#f4f4f4'], Antalyaspor: ['#d0202e', '#f4f4f4'], 'Göztepe': ['#e2b007', '#b3202e'], 'Barcelona': ['#a01c45', '#f2d24a'], 'Real Madrid': ['#f4f4f4', '#4a3a9a'], 'Atlético Madrid': ['#cc2a36', '#1d2f66'], Valencia: ['#f4f4f4', '#1b1b1f'], Sevilla: ['#f4f4f4', '#cf2030'], Juventus: ['#1b1b1f', '#f4f4f4'], Milan: ['#c21a28', '#f4f4f4'], Inter: ['#1560bd', '#f4f4f4'], Roma: ['#8e1f2f', '#f4f4f4'], Napoli: ['#2ea2dc', '#f4f4f4'], Lazio: ['#8fd0f0', '#1d2f66'], 'Bayern Münih': ['#d3122e', '#f4f4f4'], 'Borussia Dortmund': ['#fde100', '#1b1b1f'], 'Manchester United': ['#d2122e', '#f4f4f4'], Liverpool: ['#c1121f', '#f4f4f4'], Arsenal: ['#db1f2f', '#f2d24a'], Chelsea: ['#1a3fa0', '#f4f4f4'], 'Manchester City': ['#7cc0ea', '#1d2f66'], 'Tottenham Hotspur': ['#f4f4f4', '#1d2650'], 'Newcastle United': ['#1b1b1f', '#f4f4f4'], Everton: ['#1f49a5', '#f4f4f4'], 'Paris Saint-Germain': ['#1b2f63', '#f4f4f4'], Marsilya: ['#f4f4f4', '#2fa3dc'], Lyon: ['#f4f4f4', '#1b3f94'], Monaco: ['#d8202e', '#f4f4f4'], Ajax: ['#d2122e', '#1d2f66'], 'PSV Eindhoven': ['#e01e2c', '#f4f4f4'], Porto: ['#1c4fa3', '#f4f4f4'], Benfica: ['#dc1f2c', '#f4f4f4'], 'Sporting Lizbon': ['#0f7f4a', '#f4f4f4'], 'Boca Juniors': ['#163a7d', '#f5c518'], 'River Plate': ['#f4f4f4', '#d0202f'], Santos: ['#f4f4f4', '#1b1b1f'], Flamengo: ['#b81d24', '#f4f4f4'] };
Object.assign(FORMA, KFORMA);
const Z = { o: [], bitir: null };   // bitir: kupa ve ligde kadro tamamlanınca çağrılır
/* Günün kadrosunda adaylar herkese aynı çıkar: zar o günün ve seçimin sayısından atılır */
let zar = Math.random; const rs = a => a[Math.floor(zar() * a.length)];

/* ---------- açılış ---------- */
/* Ana ekranın bir bölümü hata verirse yalnızca o bölüm görünmez, menü yine açılır */
const bolum = f => { try { return f(); } catch (h) { console.error(h); return ''; } };

/* Kulüp listesinin ülkeleri: altı büyük ligin ülkesi üstte, ötekiler abece sırasıyla */
const ULK = { TR: 'Türkiye', EN: 'Birleşik Krallık', ES: 'İspanya', IT: 'İtalya', DE: 'Almanya', FR: 'Fransa' };
/* Kaynakta İngiliz ve İskoç kulüplerinin ülkesi tek (Birleşik Krallık): ayrımı oynadıkları lig yapar, ligi olmayanlar ayrı bölümde durur */
const ulkeler = () => [...new Set(TAKIM.k.filter(t => !t[3] && (t[2] === ULK.EN || !Object.values(ULK).includes(t[2]))).map(t => t[2]).concat('İskoçya'))].sort((a, b) => !a - !b || a.localeCompare(b, 'tr'));

/* ---------- takım ve diziliş ---------- */
function takimSec(n) {
  tarafYukle(); const o = Z.o[n]; let tur = o.tur || null, ara = '', lig = 'TR', sec = o.t || null, diz = o.diz || '4-4-2';
  const norm = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[-.' ]+/g, ' ').trim();
  const adim1 = () => { kok.innerHTML = `<div class="sar gir"><p class="soluk">${D.iki ? e(o.ad) : 'Takımını kur'}</p><h1>Kulüp mü, milli takım mı?</h1>${n === 0 && Z.o[1] && Z.o[1].ark ? `<div class="pn"><p>Arkadaşının takımı: ${e(Z.o[1].ark.ad)}, gücü ${Z.o[1].ark.g}.</p><p>Onu yenecek takımı kur.</p></div>` : ''}<div class="buy"><button data-t="k"><b>Kulüp</b><span>${TAKIM.k.length} kulüp</span></button><button data-t="m"><b>Milli takım</b><span>${TAKIM.m.length} ülke</span></button></div><div class="kum"><button id="g">Geri</button></div></div>`;
    kok.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (tur !== b.dataset.t) sec = null; tur = b.dataset.t; adim2(); }); $('#g').onclick = () => n ? takimSec(0) : Z.bitir ? Z.geri() : giris(); };
  const adim2 = () => {
    kok.innerHTML = `<div class="sar gir"><p class="soluk">${D.iki ? e(o.ad) : 'Takımını kur'}</p><h1>${tur === 'k' ? 'Kulübünü seç' : 'Milli takımını seç'}</h1><div class="pn"><div class="arb"><input type="search" placeholder="Takım ara" aria-label="Takım ara" value="${e(ara)}">${tur === 'k' ? `<select aria-label="Ülke">${Object.entries(BLIG).map(([a, b]) => `<option value="${a}" ${a === lig ? 'selected' : ''}>${b}</option>`).join('')}${ulkeler().map(u => `<option value="${e(u)}" ${u === lig ? 'selected' : ''}>${e(u === ULK.EN ? 'Birleşik Krallık, lig dışı' : u || 'Ülkesi bilinmeyen')}</option>`).join('')}</select>` : ''}</div><div class="liste"></div></div><div class="kum"><button id="g">Geri</button><button id="r">Rastgele takım</button></div></div>`;
    const ciz = () => { const q = norm(ara), L = TAKIM[tur].filter(t => q ? norm(SEZON.kulAdlar(t[1]).join(' ') + ' ' + t[2]).includes(q) : tur === 'm' || (BLIG[lig] ? t[3] && SEZON.birinci(t[3]) === lig || !t[3] && lig !== 'EN' && t[2] === ULK[lig] : lig === 'İskoçya' ? t[3] === 'SC' : t[2] === lig && !(lig === ULK.EN && t[3]))).slice(0, 500); $('.liste').innerHTML = L.map(t => `<button data-q="${t[0]}"><span>${e(t[1])}${t[2] && !t[3] ? ` <small class="soluk">${e(t[2])}</small>` : ''}</span><span class="soluk">${t[5]} oyuncu</span></button>`).join('') || '<p class="soluk" style="padding:12px">Bu adla takım yok.</p>'; };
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
  const R = []; for (const l in LIGLER) if (t[3] && SEZON.birinci(l) === SEZON.birinci(t[3]) || (ULK[SEZON.birinci(l)] || (l === 'SC' ? ULK.EN : SEZON.LIGA[l][1])) === t[2]) for (const y in LIGLER[l]) { const x = LIGLER[l][y].t[t[1]]; if (x) R.push({ k: `${l}-${y}`, y: +y, ad: SEZON.sezonAd(+y, l) + (l[1] > '0' && l[1] < '9' ? `, ${LIG[l]} Lig` : ''), g: x[0], r: x[1] }); } return R.sort((a, b) => b.y - a.y);
}
async function yilKadro(t, x) {
  if (x.s) await Promise.all([yukle(x.s), tarafYukle()]); else await ligYukle(x.k); const L = x.s ? KD[x.s][t[1]] : LY[x.k][t[1]];
  return { ad: x.ad, y: x.y, kod: x.s || x.k, gk: x.s ? null : [x.k, t[1]], L: L.map(o => [o[0], o[1], o[2], !x.s && o[7] ? x.y - o[7] : o[3], o[4], o[5], x.s ? o[6] || '' : t[1], 0, x.y, [x.y], x.s ? tNo(o[0], x.y - o[3]) : o[8]]) };
}
/* Rakip için: verilen güce yakın rastgele bir takım ve yılı */
function yakinRakip(tur, t, g) { for (let f = 4; f < 40; f += 4) for (let i = 0; i < 60; i++) { const r = rs(TAKIM[tur].filter(x => x[0] !== t[0] && (tur === 'm' || x[3]))), x = rs(takimYil(tur, r).concat(null)); if (x && Math.abs(x.g - g) <= f) return [r, x]; } }

/* ---------- iki takım, iki sezon: istenen maç ---------- */
/* Boğaç, 30.12.2026: 2026-2027 kadrolarıyla Galatasaray - PSG gibi istenen iki takım oynasın. Kulüp ve milli takım karışabilir, sezonlar ayrı olabilir */
/* Lig dosyasındaki kulübün kaydı. Kulüp dizininde yoksa ligden kurulur: kariyerde olan her takım burada da seçilir */
const kulT = (u, l) => TAKIM.k.find(x => x[1] === u && takimYil('k', x).some(y => y.k.startsWith(l + '-'))) || ['ad:' + l + ':' + u, u, ULK[SEZON.birinci(l)] || (l === 'SC' ? ULK.EN : SEZON.LIGA[l][1]), l, 0, 0];
let kulH = null; const kulHep = () => { if (kulH) return kulH; const V = TAKIM.k.filter(t => t[3]), A = new Set(V.map(t => t[1])); for (const l in LIGLER) for (const y in LIGLER[l]) for (const u in LIGLER[l][y].t) if (!A.has(u)) { A.add(u); V.push(kulT(u, l)); } return kulH = V; };
const IKI = 'lfs-iki', ikiBul = (tur, id, k) => { const t = TAKIM[tur] && (TAKIM[tur].find(x => x[0] === id) || /^ad:/.test(id) && LIGLER[id.split(':')[1]] && kulT(id.split(':').slice(2).join(':'), id.split(':')[1])); if (!t) return null; const Y = takimYil(tur, t); return Y.length ? { tur, t, Y, x: Y.find(y => (y.s || y.k) === k) || Y[0] } : null; };
/* Ana ekrandan her girişte El Clásico açılır, son seçilen maç yalnızca maçtan geri dönünce gelir (Boğaç, 31.12.2026: ilk açılışta eski seçim durmasın) */
const ikiKay = () => D.don && oku(IKI) || [];
function ikiSon() { const K = ikiKay(), ad = a => (TAKIM.k.find(x => x[1] === a && x[3]) || [])[0]; return ['Real Madrid', 'Barcelona'].map((a, i) => K[i] && ikiBul(...K[i]) || ikiBul('k', ad(a))); }
function ikiTakim() {
  /* yon: yönettiğin takım (0 soldaki, 1 sağdaki). evs: sahası kullanılan takım, -1 tarafsız (Boğaç, 30.12.2026: takımı ve sahayı ben seçeyim) */
  const V = ikiSon(), K_ = ikiKay()[2] || {}; let yon = K_.y ? 1 : 0, evs = K_.e ?? -1; /* bs: başlangıç dakikası ve skoru, soldaki takım önce. Ana ekrandan her girişte 0-0; maçtan dönünce durur */ const bs = D.bas ? { m: D.bas.m, g: yon ? D.bas.gol.slice().reverse() : D.bas.gol.slice() } : { m: 0, g: [0, 0] }; const yaz = () => yazKayit(IKI, [...V.map(v => [v.tur, v.t[0], v.x.s || v.x.k]), { y: yon, e: evs }]), nr = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[-.' ]+/g, ' ').trim();
  document.title = 'İki takım seç'; const ana = () => {
    const T = [{}, {}]; giydir(T, V.map(v => [v.t[1], v.x.y]), Math.max(0, evs));
    kok.innerHTML = `<div class="sar gir ikt"><div class="ust"><h1>İki takım seç</h1><button id="g">Geri</button></div><p class="soluk">Hoca sen olsaydın ne yapardın? Gerçek kadroyla ilk 11'ini ve taktiğini kur, değişiklikleri sen yap. Olmadıysa düzenini değiştir, aynı maçı yeniden oyna.</p><div class="ikv">${V.map((v, n) => `<section class="${n === yon ? 'ben' : ''}"><button data-b="${n}" aria-pressed="${n === yon}">${n === yon ? 'Sen yönetiyorsun' : 'Bunu ben yöneteyim'}</button><button data-t="${n}" aria-label="${e(v.t[1])}, takımı değiştir">${formaSvg(T[n].fr.r, T[n].fr.s, T[n].fr.d, '')}<b>${e(v.t[1])}</b><small>Takımı değiştir</small></button><select data-y="${n}" aria-label="${v.tur === 'k' ? 'Sezon' : 'Turnuva'}">${v.Y.map((y, i) => `<option value="${i}" ${y === v.x ? 'selected' : ''}>${e(y.ad)}</option>`).join('')}</select><p>Gücü <strong>${v.x.g}</strong></p></section>`).join('<button id="tkY" aria-label="Takımların yerini değiştir" title="Takımların yerini değiştir">⇄</button>')}</div><div class="iks"><b id="iksB">Maç kimin sahasında?</b><div class="sgm" role="group" aria-labelledby="iksB">${[[0, V[0].t[1]], [-1, 'Tarafsız saha'], [1, V[1].t[1]]].map(([d, a]) => `<button data-e="${d}" aria-pressed="${d === evs}">${e(a)}</button>`).join('')}</div><small class="soluk">${evs < 0 ? 'Tarafsız sahada kimse seyirci desteği almaz.' : evs === yon ? 'Kendi sahandasın: seyirci arkanda, takımın biraz daha rahat oynar.' : 'Deplasmandasın: seyirci rakibin arkasında, işin biraz daha zor.'}</small></div><div class="iks ikb"><b>Maç hangi dakikada, kaç kaç başlasın?</b><div class="ikd"><button data-m="-1" aria-label="Bir dakika geri">−</button><input type="range" min="0" max="90" step="1" id="bsM" aria-label="Başlangıç dakikası"><button data-m="1" aria-label="Bir dakika ileri">+</button></div><div class="ikg">${V.map((v, n) => `<div role="group" aria-label="${e(v.t[1])} golleri"><button data-g="${n}" data-d="-1" aria-label="Bir gol azalt">−</button><output id="bsG${n}"></output><button data-g="${n}" data-d="1" aria-label="Bir gol artır">+</button></div>`).join('<i>-</i>')}</div><p id="bsY" role="status"></p><button id="bsS">Baştan, 0-0 başlat</button></div><label class="uzl"><input type="checkbox" ${D.uzatma ? 'checked' : ''}> Berabere biterse uzatma ve penaltılar</label><p class="uyari" role="alert"></p><div class="kum"><button class="ana" id="git">Maça hazırlan</button></div></div>`;
    $('#g').onclick = giris; $('.uzl input').onchange = v => D.uzatma = v.target.checked; $('#tkY').onclick = () => { V.reverse(); bs.g.reverse(); yon = 1 - yon; if (evs >= 0) evs = 1 - evs; yaz(); ana(); };
    const bsC = () => { const [a, b] = bs.g, ilk = !bs.m && !a && !b; $('#bsM').value = bs.m; $('#bsG0').textContent = a; $('#bsG1').textContent = b; $('#bsS').hidden = ilk; $('#bsY').textContent = ilk ? 'Maç baştan, 0-0 başlar.' : bs.m === 46 ? `Maç ikinci yarının başında ${a}-${b} başlar.` : `Maç ${bs.m}. dakikada ${a}-${b} başlar.`; }; bsC();
    $('#bsM').oninput = v => { bs.m = +v.target.value; bsC(); }; kok.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { bs.m = Math.max(0, Math.min(90, bs.m + +b.dataset.m)); bsC(); }); kok.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const n = +b.dataset.g; bs.g[n] = Math.max(0, Math.min(9, bs.g[n] + +b.dataset.d)); bsC(); }); $('#bsS').onclick = () => { bs.m = 0; bs.g = [0, 0]; bsC(); $('#bsM').focus(); };
    kok.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { yon = +b.dataset.b; yaz(); ana(); $(`[data-b="${yon}"]`).focus(); }); kok.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { evs = +b.dataset.e; yaz(); ana(); $(`[data-e="${evs}"]`).focus(); });
    kok.querySelectorAll('[data-t]').forEach(b => b.onclick = () => sec(+b.dataset.t)); kok.querySelectorAll('[data-y]').forEach(s => s.onchange = () => { const v = V[+s.dataset.y]; v.x = v.Y[+s.value]; yaz(); const n = s.dataset.y; ana(); $(`[data-y="${n}"]`).focus(); });
    $('#git').onclick = async b => { b = b.currentTarget; b.disabled = true; try { const U = yon ? [V[1], V[0]] : V, H = await Promise.all(U.map(v => yilKadro(v.t, v.x))); await tarafYukle(); D.iki = false; D.secme = true; D.sz = null; Z.gun = null; Z.gunS = 0; D.kod = ''; D.don = ikiTakim; D.evs = evs < 0 ? -1 : evs === yon ? 0 : 1; D.bas = bs.m || bs.g[0] || bs.g[1] ? { m: bs.m, gol: yon ? [bs.g[1], bs.g[0]] : bs.g.slice() } : null; yaz();
      D.tk = H.map((h, n) => { const L = h.L.map(M.oyuncu), o = M.otoDiz(L, h.y); return { ad: U[n].t[1], tur: n ? 'Bilgisayar' : 'Senin takımın', yil: U[n].tur === 'm' ? String(h.y) : h.ad.split(',')[0], gk: h.gk, oyuncular: L, diz: o.diz, ilk: o.ilk, anlayis: 0, pas: 1, pres: 1, sert: 1 }; }); giydir(D.tk, U.map(v => [v.t[1], v.x.y]), Math.max(0, D.evs)); taktikEkrani(); } catch (h) { console.error(h); b.disabled = false; $('.uyari').textContent = 'Kadro yüklenemedi. Bağlantını kontrol edip yeniden dokun.'; } };
    scrollTo(0, 0);
  };
  /* Kariyerdeki gibi adım adım: ülke, lig (tek ligse atlanır), sezon, takım. Milli takımda ülke yerine turnuva, yıl, takım. Aramada yazılan takım doğrudan seçilir */
  const sec = n => {
    const s = { a: 1, l: '', y: 0 }, al = k => { if (!k) return void ($('.uyari').textContent = 'Bu takımın kadrosu hiçbir sezonda yok.'); V[n] = k; yaz(); ana(); }, trn = d => d[1].slice(5), git = a => { s.a = a; ciz(); };
    const ciz = () => {
      const mil = s.l === '*', tek = !mil && s.l && ligZn(SEZON.birinci(s.l)).length < 2, { a } = s, X = a > 3 && mil && DIZIN.find(d => trn(d) === s.t && +d[1].slice(0, 4) === s.y), S = a > 3 && !mil && LIGLER[s.l][s.y];
      const yol = [[1, mil ? 'Milli takımlar' : s.l && SEZON.LIGA[s.l][1]], [2, mil ? s.t : tek ? '' : LIGBU[s.l]], [3, mil ? String(s.y) : s.y && SEZON.sezonAd(s.y, s.l)]].filter(x => x[0] < a && x[1]);
      const [bas, ic] = a === 1 ? ['Hangi ülkeden?', () => `<div class="arb tk_"><input type="search" placeholder="Takım ara" aria-label="Takım ara"></div><div id="ulk">${ulkeLst(`<button data-v="*">${formaSvg(...forma('Türkiye', KY.SON), '')}<span><b>Milli takımlar</b><small class="soluk">Dünya Kupası, Avrupa Şampiyonası ve ötekiler</small></span></button>`)}</div><div class="liste" id="bul" hidden></div>`]
        : a === 2 ? mil ? ['Hangi turnuva?', () => `<div class="lgb">${[...new Set(DIZIN.map(trn))].map(t => { const Y = DIZIN.filter(d => trn(d) === t); return `<button data-v="${e(t)}"><span><b>${e(t)}</b><small class="soluk">${Y.length} turnuva var</small></span></button>`; }).join('')}</div>`] : ['Hangi ligde?', () => ligLst(s.l)]
        : a === 3 ? [mil ? 'Hangi yıl?' : 'Hangi sezonda?', () => mil ? `<div class="szb">${DIZIN.filter(d => trn(d) === s.t).map(d => `<button data-v="${d[1].slice(0, 4)}"><span><b>${d[1].slice(0, 4)}</b><small class="soluk">${Object.keys(d[2]).length} takım</small></span></button>`).join('')}</div>` : yilLst(s.l)]
        : ['Hangi takım?', () => `<div class="liste uzn">${(mil ? Object.entries(X[2]).map(([u, g]) => [u, g]) : Object.entries(S.t).map(([u, [g, r]]) => [u, g, r])).sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0], 'tr')).map(([u, g, r]) => `<button data-u="${e(u)}">${formaSvg(...forma(u, s.y), '')}<span><b>${e(u)}</b>${r ? ` <small class="soluk">${s.y === KY.SON ? `şu an ${r}.` : `gerçekte ${r}.`}</small>` : ''}</span><span class="btt">gücü ${g}</span></button>`).join('')}</div>`];
      kok.innerHTML = `<div class="sar gir kad"><p class="soluk">${n === yon ? 'Senin takımın' : 'Rakip'}</p><h1>${bas}</h1>${yol.length ? `<div class="kyl" role="group" aria-label="Seçtiklerin">${yol.map(([b, t]) => `<button data-a="${b}"><b>${e(t)}</b><small>Değiştir</small></button>`).join('')}</div>` : ''}<div class="pn">${ic()}</div><p class="uyari" role="alert"></p><div class="kum"><button id="g">Geri</button></div></div>`; scrollTo(0, 0);
      $('#g').onclick = () => a === 1 ? ana() : git(a === 3 && tek ? 1 : a - 1); kok.querySelectorAll('.kyl [data-a]').forEach(b => b.onclick = () => git(+b.dataset.a)); kok.querySelectorAll('[data-o]').forEach(b => b.onclick = () => $('#o' + b.dataset.o).scrollIntoView({ block: 'start' }));
      kok.querySelectorAll('.pn [data-v]').forEach(b => b.onclick = () => { const v = b.dataset.v; if (a === 3) s.y = +v; else if (a === 2 && mil) s.t = v; else s.l = v; git(a === 1 && v !== '*' && ligZn(v).length < 2 ? 3 : a + 1); });
      kok.querySelectorAll('.pn [data-u]').forEach(b => b.onclick = () => { const u = b.dataset.u; al(mil ? ikiBul('m', (TAKIM.m.find(t => t[1] === u) || [])[0], X[0]) : ikiBul('k', kulT(u, s.l)[0], `${s.l}-${s.y}`)); });
      if (a === 1) { $('input').oninput = v => { const q = nr(v.target.value); $('#ulk').hidden = !!q; $('#bul').hidden = !q; $('#bul').innerHTML = !q ? '' : [...kulHep().map(t => ['k', t]), ...TAKIM.m.map(t => ['m', t])].filter(([u, t]) => nr(u === 'k' ? SEZON.kulAdlar(t[1]).join(' ') : t[1]).includes(q)).slice(0, 60).map(([u, t]) => `<button data-q="${u}|${e(t[0])}"><span>${e(t[1])}${u === 'm' ? ' <small class="soluk">Milli takım</small>' : ''}</span></button>`).join('') || '<p class="soluk" style="padding:12px">Bu adla takım yok.</p>'; };
        $('#bul').onclick = v => { const b = v.target.closest('button'); if (b) { const i = b.dataset.q.indexOf('|'); al(ikiBul(b.dataset.q.slice(0, i), b.dataset.q.slice(i + 1))); } }; }
    }; ciz();
  };
  ana();
}

/* ---------- 5 aday ---------- */
const SZF = ov => SEZON.fiyat(ov), kadroYl = o => o.k.map(x => x.a);
const kimlik = r => r[0] + r[2];
function adaylar(o, mvler, alinan, arkadas) {
  zar = Z.gun && !o.yz ? tohum(Z.gun.n * 104729 + o.k.length * 31) : Math.random; try { return adaylar_(o, mvler, alinan, arkadas); } finally { zar = Math.random; }
}
function adaylar_(o, mvler, alinan, arkadas) {   // arkadas: verilirse 5 adaydan biri, mümkünse seçilmiş biriyle birlikte oynamış olur
    // önce asıl mevkisi o bölge olanlar, yetmezse en yakın mevkiler
  const ser = HV[o.t[0]].filter(r => !alinan.has(kimlik(r))), oyn = ser.filter(r => r[5].some(v => v[0] - r[2] >= 19)), H = oyn.filter(r => r[1].some(m => mvler.includes(m))).length >= 5 ? oyn : ser, yer = o.diz && o.k && o.k.length < 11 ? M.DIZ[o.diz][o.k.length] : null, tam0 = H.filter(r => r[1].some(m => mvler.includes(m))), dogru = yer ? tam0.filter(r => !tersMi(yer, r[1], taraf(tNo(r[0], r[2])))) : tam0, tam = dogru.length >= 5 ? dogru : tam0,   /* sol beke önce solak bekler gelir */ kes = tam.filter(r => !r[3]), c = [];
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
const yzAl = (o, k, alinan) => { const m = mv(o, k), ks = kadroYl(o); let c = adaylar(o, m, alinan, ks).map(a => [a, a.ov * (k < 11 ? M.yerUy(M.DIZ[o.diz][k], { mv: a.r[1], trf: taraf(tNo(a.r[0], a.r[2])) }) : Math.max(...m.map(x => U_(x, { mv: a.r[1] })))) + 3 * ks.reduce((t, b) => t + M.bag(a, b), 0) / (ks.length || 1)]).sort((a, b) => b[1] - a[1]);
  if (c.length) al(o, k, c[Math.random() < .7 || c.length < 2 ? 0 : 1][0], alinan); };
/* ek: { ks: seçilmiş oyuncular, btc, para: yalnızca eski bütçeli kayıtlarda } */
const adayKart = (a, i, mvler, ek = {}) => {
  const K = a.r[1].includes('KL'), y = a.r[1].some(m => mvler.includes(m)), ark = (ek.ks || []).filter(b => M.bag(a, b) > .5).map(b => soyad(b.ad || b.r[0])), yok = ek.btc && a.f > ek.para && i !== ek.i;
  return `<button data-i="${i}" ${yok ? 'disabled' : ''}><span class="ov">${a.ov}</span><span class="kim"><b>${e(a.r[0])}</b><span>${a.y}, ${a.y - a.r[2]} yaşında, ${a.r[1].map(m => mevAd(m, tNo(a.r[0], a.r[2])).toLocaleLowerCase('tr')).join(' / ')}${y ? '' : ' <em>(yakın mevki)</em>'}</span>${ek.btc ? `<span class="fyt">${yok ? `${SEZON.para(a.f)}, bütçen yetmiyor` : a.f > ek.para ? ek.para ? `Kalan paranla gelir (${SEZON.para(ek.para)})` : 'Bedavaya gelir' : SEZON.para(a.f)}</span>` : ''}${ark.length ? `<span class="ark">${ark.length > 2 ? `${e(ark.slice(0, 2).join(', '))} ve ${ark.length - 2} kişiyle daha oynadı` : `${e(ark.join(' ve '))} ile oynadı`}</span>` : ''}</span><span class="oz">${a.oz.map((v, j) => `<span><small>${(K ? OZK : OZ)[j]}</small>${v}</span>`).join('')}</span></button>`;
};
async function secmeBasla() {
  const alinan = new Set(), T = Z.o; await tarafYukle(); if (T[1] && T[1].sabit) { (T[1].kk || []).forEach(x => alinan.add(kimlik(x.a.r))); }
  else if (T[1] && T[1].yz && T[0].hazir) { const [r, x] = yakinRakip(T[0].tur, T[0].t, M.guc(...(L => { const d = M.otoDiz(L, T[0].hazir.y); return [L, d.ilk, d.diz]; })(T[0].hazir.L.map(M.oyuncu)))); T[1].t = r; T[1].hazir = await yilKadro(r, x); }
  else if (T[1] && T[1].yz) { T[1].hazir = null; T[1].t = rs(TAKIM[T[0].tur].filter(t => t[0] !== T[0].t[0] && Math.abs(t[4] - T[0].t[4]) <= 5 && (T[0].tur === 'm' || t[3] || T[0].t[3] === ''))) || rs(TAKIM[T[0].tur]); T[1].diz = rs(Object.keys(M.DIZ)); await havuzYukle(T[1].t[0]); }
  T.forEach(o => { o.k = o.kk ? o.kk.slice() : []; o.r = forma(o.t[1], o.hazir && o.hazir.y || 2026); }); if (T[1]) giydir(T, T.map(o => [o.t[1], o.hazir && o.hazir.y || 2026])); else T[0].renk = T[0].r[0];
  const adim = () => {
    const B = T.filter(o => !o.hazir), k = Math.min(16, ...B.map(o => o.k.length)), o = B.find(x => x.k.length === k && !x.yz) || B.find(x => x.k.length === k);
    if (k === 16) return bitir(); if (o.yz) { yzAl(o, k, alinan); return adim(); }
    const R = T[1 - o.n], S = M.DIZ[o.diz], ks = kadroYl(o), c = adaylar(o, mv(o, k), alinan, ks), ad = tur(k) ? tur(k)[0] : yerAd(S[k]);
    kok.innerHTML = `<div class="sar"><div class="ust"><div><p class="soluk">${D.iki ? `<b style="color:var(--vurgu)">${e(o.ad)}</b>, ` : ''}${e(o.t[1])}, seçim ${k + 1}/16</p><h1>${ad} seç</h1></div><button id="cik">Baştan başla</button></div>
    <div class="secg"><div class="aday">${c.map((a, i) => adayKart(a, i, mv(o, k), { ks })).join('')}</div>
    <div><div class="saha kcks"><i></i>${bagCiz(ks, S.map((_, j) => j), o.diz)}${S.map((s, j) => { const p = o.k[j]; return `<div class="oy ${j === k ? 'sec' : ''}" style="left:${10 + s.y * .8}%;top:${93 - s.x * 1.08}%"><b style="background:${p ? o.renk : '#0006'};color:${p ? ustyazi(o.renk) : '#fff'}">${p ? p.a.ov : ''}</b><span>${p ? e(soyad(p.a.r[0])) : s.m}</span>${p ? `<small>${p.a.y}</small>` : ''}</div>`; }).join('')}</div>
    <p class="kck" style="margin-top:8px">Uyum: <b>${uyumYaz(M.kimya(ks, S.map((_, j) => j), o.diz).ort)}</b> <span class="soluk">Yeşil çizgi birlikte oynamış demek.</span></p>${o.k.length > 11 ? `<p class="kck" style="margin-top:8px">Yedekler: ${o.k.slice(11).map(p => `${e(soyad(p.a.r[0]))} ${p.a.ov}`).join(', ')}</p>` : ''}
    ${!R ? '' : `<p class="kck soluk" style="margin-top:8px">Rakip ${e(R.t[1])} (${R.hazir ? R.hazir.ad : R.diz})${R.k.length ? `. Son seçimi: ${e(R.k[R.k.length - 1].a.r[0])} ${R.k[R.k.length - 1].a.y}, gücü ${R.k[R.k.length - 1].a.ov}` : ''}</p>`}</div></div></div>`;
    scrollTo(0, 0); $('#cik').onclick = giris; kok.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { al(o, k, c[+b.dataset.i], alinan); adim(); });
  };
  const bitir = () => { if (Z.bitir) return Z.bitir(T, alinan); D.tk = T.map(o => ({ ad: o.t[1], tur: o.yz ? o.ad : D.iki ? o.ad : 'Senin takımın', yil: '', renk: o.renk, fr: o.fr, oyuncular: o.k.map(({ no, a }) => M.oyuncu([a.r[0], no, a.r[1], a.y - a.r[2], a.ov, a.oz, `${o.t[1]} ${a.y}`, 0, a.y, a.yl, tNo(a.r[0], a.r[2])])), diz: o.diz, ilk: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], anlayis: 0, pas: 1, pres: 1, sert: 1 })); D.tk.forEach((t, n) => { const h = T[n].hazir; if (!h) return t.oyuncular.forEach((p, i) => p.yil = T[n].k[i].a.y); const L = h.L.map(M.oyuncu), d = M.otoDiz(L, h.y); Object.assign(t, { gk: Z.gun ? null : h.gk, oyuncular: L, diz: d.diz, ilk: d.ilk, yil: T[n].tur === 'm' ? String(h.y) : h.ad }); }); D.kod = Z.gun ? '' : kadroKod(T[0]); taktikEkrani(); };
  adim();
}
const soyad = a => M.kisaAd(a);
