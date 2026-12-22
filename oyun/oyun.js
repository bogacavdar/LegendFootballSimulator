'use strict';
const M = MOTOR, KD = {}, $ = (q, k = document) => k.querySelector(q), kok = $('#kok');
window.KADRO = (s, d) => KD[s] = d;
const e = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const yukle = s => KD[s] ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = `kadro/${s}.js`; x.onload = ok; x.onerror = no; document.head.append(x); });
/* [ana forma, yedek forma] */
const FORMA = { 'Türkiye':['#d81e2c','#ffffff'],'Brezilya':['#f8d834','#1f4fb0'],'Arjantin':['#86c5ee','#20306b'],'Almanya':['#f4f4f4','#1d6b45'],'Batı Almanya':['#f4f4f4','#1d6b45'],'Fransa':['#2446a8','#f4f4f4'],'İtalya':['#1b6fd0','#f4f4f4'],'İngiltere':['#f4f4f4','#cf2030'],'İspanya':['#c8202f','#f2e6b0'],'Hollanda':['#f57f17','#f4f4f4'],'Portekiz':['#9c1b30','#f4f4f4'],'Hırvatistan':['#e0353f','#20306b'],'Belçika':['#c4212f','#f0d060'],'Uruguay':['#6db7e8','#f4f4f4'],'Danimarka':['#cc2233','#f4f4f4'],'İsveç':['#f7d22d','#1f4fa0'],'Polonya':['#f4f4f4','#d0202f'],'Kamerun':['#128a4b','#f2c833'],'Nijerya':['#12935a','#f4f4f4'],'Senegal':['#f4f4f4','#12884a'],'Meksika':['#0f7a4c','#f4f4f4'],'Japonya':['#1c3f9c','#f4f4f4'],'Güney Kore':['#d92536','#f4f4f4'],'Kolombiya':['#f7d334','#20306b'],'Romanya':['#f5d33a','#c8202f'],'Rusya':['#b5202c','#f4f4f4'],'Sovyetler Birliği':['#c91f2b','#f4f4f4'],'Çekya':['#c8202f','#f4f4f4'],'Çekoslovakya':['#c8202f','#f4f4f4'],'Yunanistan':['#f4f4f4','#1d5fb5'],'Fas':['#b3202e','#12774a'],'Avusturya':['#c8202f','#f4f4f4'],'İsviçre':['#d3202e','#f4f4f4'],'Macaristan':['#b8202d','#f4f4f4'],'Bulgaristan':['#f4f4f4','#128a4b'],'İskoçya':['#1c2f66','#f4f4f4'] };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), uzak = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const forma = u => FORMA[u] || (() => { let h = 0; for (const c of u) h = h * 31 + c.charCodeAt(0) >>> 0; const p = ['#c8202f', '#1f58b8', '#138a50', '#f4f4f4', '#f3cf35', '#e8762a', '#6d2f86', '#7fc0ea']; return [p[h % 8], p[(h + 3) % 8]]; })();
const ustyazi = h => { const [r, g, b] = rgb(h); return r * .3 + g * .59 + b * .11 > 140 ? '#10131c' : '#fff'; };
const renkc = v => v >= 70 ? 'var(--iyi)' : v >= 50 ? 'var(--orta)' : 'var(--kotu)', cubuk = v => `<span class="cub" title="${Math.round(v)}"><i style="width:${v}%;background:${renkc(v)}"></i></span>`;
const moral = v => v >= 74 ? 'Harika' : v >= 60 ? 'İyi' : v >= 47 ? 'Normal' : v >= 34 ? 'Düşük' : 'Çok kötü';
const MVA = { KL: 'KL', STP: 'STP', BEK: 'BEK', DOS: 'DOS', OS: 'OS', OOS: 'OOS', KNT: 'KNT', SF: 'SF' };
const SEC = { anlayis: ['Anlayış', [[-2, 'Çok savunmacı (gol zor gelir)'], [-1, 'Savunmacı'], [0, 'Dengeli'], [1, 'Hücumcu'], [2, 'Her şey hücuma (arkan açılır)']]], pas: ['Paslaşma', [[0, 'Kısa'], [1, 'Karışık'], [2, 'Uzun']]], pres: ['Pres', [[0, 'Geride bekle'], [1, 'Normal'], [2, 'Yüksek (yorar)']]], sert: ['Müdahale', [[0, 'Temiz'], [1, 'Normal'], [2, 'Sert (kart riski)']]] };
const D = { sec: [null, null], turnuva: ['2002-dunya-kupasi', '1986-dunya-kupasi'], uzatma: false };

/* ---------- 1. takım seçimi ---------- */
function secim() {
  document.title = 'Legend Football Simulator';
  kok.innerHTML = `<div class="sar"><div class="ust"><div><h1>Legend Football Simulator</h1><p class="soluk">1975'ten bugüne gerçek turnuva kadroları. Teknik direktör sensin.</p></div><div class="kum" style="margin:0"><button id="ana">Ana ekran</button><button id="ras">Rastgele eşleşme</button></div></div>
  <div class="iki">${[0, 1].map(n => `<section class="pn" data-n="${n}"><div class="sectk"></div><label class="kck soluk">Turnuva<select>${DIZIN.map(d => `<option value="${d[0]}">${e(d[1])}</option>`).join('')}</select></label><div class="liste"></div></section>`).join('')}</div>
  <div class="alt"><label><input type="checkbox" id="uz" ${D.uzatma ? 'checked' : ''}> Berabere biterse uzatma ve penaltılar</label><button class="ana" id="git">Taktiğe geç</button></div></div>`;
  const ciz = n => { const p = $(`[data-n="${n}"]`), d = DIZIN.find(a => a[0] === D.turnuva[n]); $('select', p).value = d[0];
    $('.liste', p).innerHTML = Object.entries(d[2]).sort((a, b) => b[1] - a[1]).map(([u, g]) => `<button data-u="${e(u)}" class="${D.sec[n] && D.sec[n].s === d[0] && D.sec[n].u === u ? 'sec' : ''}"><span>${e(u)}</span><span>${g}</span></button>`).join('');
    const S = D.sec[n]; $('.sectk', p).innerHTML = `<span class="kck soluk">${n ? 'Rakip' : 'Senin takımın'}</span>` + (S ? `<strong>${e(S.u)}</strong><span>${e(S.ad)}</span><p class="kck soluk yld"></p>` : '<strong class="soluk">Takım seç</strong>');
    if (S) yukle(S.s).then(() => { const y = $('.yld', p); if (y) y.textContent = KD[S.s][S.u].slice().sort((a, b) => b[4] - a[4]).slice(0, 4).map(o => `${o[0]} ${o[4]}`).join(', '); });
    $('#git').disabled = !(D.sec[0] && D.sec[1]); };
  const al = (n, s, u) => { D.turnuva[n] = s; D.sec[n] = { s, u, ad: DIZIN.find(a => a[0] === s)[1] }; ciz(n); };
  [0, 1].forEach(n => { const p = $(`[data-n="${n}"]`); $('select', p).onchange = v => { D.turnuva[n] = v.target.value; ciz(n); }; $('.liste', p).onclick = v => { const b = v.target.closest('button'); if (b) al(n, D.turnuva[n], b.dataset.u); }; ciz(n); });
  if (!D.sec[0]) { al(0, '2002-dunya-kupasi', 'Türkiye'); al(1, '1986-dunya-kupasi', 'Arjantin'); }
  $('#ana').onclick = giris; $('#ras').onclick = () => [0, 1].forEach(n => { const h = DIZIN.filter(d => /Dünya|Avrupa/.test(d[1])), d = h[Math.floor(Math.random() * h.length)], t = Object.keys(d[2]); al(n, d[0], t[Math.floor(Math.random() * t.length)]); });
  $('#uz').onchange = v => D.uzatma = v.target.checked;
  $('#git').onclick = async () => { await Promise.all(D.sec.map(S => yukle(S.s))); hazirla(); taktikEkrani(); };
}
function hazirla() {
  D.tk = D.sec.map(S => { const L = KD[S.s][S.u].map(M.oyuncu), o = M.otoDiz(L); return { ad: S.u, tur: S.ad, yil: S.ad.slice(0, 4), oyuncular: L, diz: o.diz, ilk: o.ilk, anlayis: 0, pas: 1, pres: 1, sert: 1 }; });
  renkAyar(D.sec.map(S => S.u)).forEach((r, i) => D.tk[i].renk = r);
}
function renkAyar([x, y]) { const a = forma(x), b = forma(y); return [a[0], uzak(a[0], b[0]) > 130 ? b[0] : uzak(a[0], b[1]) > 130 ? b[1] : uzak(a[0], '#f4f4f4') > 130 ? '#f4f4f4' : '#20306b']; }

/* Sahada uyum bağları: kalın çizgi birlikte oynamış, ince çizgi aynı dönem */
const bagCiz = (L, ilk, diz) => { const S = M.DIZ[diz], X = s => 10 + s.y * .8, Y = s => 89 - s.x * 1.08; return `<svg class="bag" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${M.kimya(L, ilk, diz).B.filter(b => b[2]).map(([a, b, v]) => `<line x1="${X(S[a])}" y1="${Y(S[a])}" x2="${X(S[b])}" y2="${Y(S[b])}" class="${v > .5 ? 'iy' : 'ya'}"/>`).join('')}</svg>`; };
const uyumYaz = u => `${u}/100${u ? ` <span class="soluk">(özelliklere +%${(u * M.KIMYA * 100).toLocaleString('tr', { maximumFractionDigits: 1 })})</span>` : ''}`;

/* ---------- 2. taktik (maç öncesi ve maç içinde aynı pano) ---------- */
/* Sahadaki yazılar: soyadı; aynı soyadlı iki kişi varsa baş harfiyle */
const sahaAd = (L, ilk) => { const S = ilk.map(i => L[i] && M.soy(L[i].ad)); return S.map((s, k) => s && S.filter(x => x === s).length > 1 && L[ilk[k]].ad !== s ? L[ilk[k]].ad[0] + '. ' + s : s); };
function taktikPano(kutu, T, L, mac) {
  let sec = null; const sz = !mac && L[0].kond0 != null, y = { diz: T.diz, ilk: T.ilk.slice(), anlayis: T.anlayis, pas: T.pas, pres: T.pres, sert: T.sert }, bas = T.ilk.slice();
  const kapali = o => mac && (o.cikti || o.kirmizi || (o.sakat && !o.sahada));
  const ciz = () => {
    const km = L.some(o => o.yl), S = M.DIZ[y.diz], AD = sahaAd(L, y.ilk), yeni = y.ilk.filter(i => i >= 0 && !bas.includes(i)).length, yd = L.map((_, i) => i).filter(i => !y.ilk.includes(i)).sort((a, b) => kapali(L[a]) - kapali(L[b]) || L[b].ov - L[a].ov);
    kutu.innerHTML = `<div class="takt"><div><div class="saha"><i></i>${km ? bagCiz(L, y.ilk, y.diz) : ''}${S.map((s, k) => { const o = L[y.ilk[k]], st = `left:${10 + s.y * .8}%;top:${93 - s.x * 1.08}%`; if (!o) return `<button class="oy" data-k="${k}" style="${st}"><b style="background:#0005">-</b><span>Boş</span></button>`; const u = M.uyum(s.m, o);
      return `<button class="oy ${sec === 'k' + k ? 'sec' : ''}" data-k="${k}" style="${st}"><b style="background:${T.renk};color:${ustyazi(T.renk)}">${o.no}</b><span class="${AD[k].length > 9 ? 'uz' : ''}">${e(AD[k])}</span><small>${u < .9 ? `<span class="uy">${s.m} yabancı</span>` : mac ? cubuk(o.kond) : `${s.m} ${Math.round(o.ov * u)}${sz ? '<br>' + cubuk(o.kond0) : ''}`}</small></button>`; }).join('')}</div>
      <p class="kck soluk" style="margin-top:8px">${mac ? 'Yeri değişecek iki oyuncuya sırayla dokun. Yedekten seçersen oyuncu değişikliği olur.' : 'Yer değiştirmek için iki oyuncuya sırayla dokun.'}</p></div>
      <div><div class="ayar"><label>Diziliş<select data-a="diz">${Object.keys(M.DIZ).map(d => `<option ${d === y.diz ? 'selected' : ''}>${d}</option>`).join('')}</select></label>${Object.entries(SEC).map(([a, [ad, L2]]) => `<label>${ad}<select data-a="${a}">${L2.map(([v, m]) => `<option value="${v}" ${v === y[a] ? 'selected' : ''}>${m}</option>`).join('')}</select></label>`).join('')}</div>
      ${mac ? `<p>Değişiklik hakkı: <b>${mac.hak - T.deg - yeni}</b>${yeni ? ` <span class="soluk">(${yeni} değişiklik bekliyor)</span>` : ''}</p>` : `<p>Takım gücü: <b>${M.guc(L, y.ilk, y.diz).toFixed(1)}</b></p>`}${km ? `<p>Uyum: <b>${uyumYaz(M.kimya(L, y.ilk, y.diz).ort)}</b></p><p class="kck soluk" style="margin-bottom:8px">Yeşil çizgi: bu takımda birlikte oynadılar. Birlikte oynamış futbolcuları yan yana koy.</p>` : ''}
      <div class="kay"><table class="tbl"><thead><tr><th>No</th><th>Oyuncu</th><th>Mevki</th>${mac ? '<th>Kondisyon</th><th>Moral</th><th>Not</th>' : sz ? '<th>Kondisyon</th><th>Moral</th>' : '<th>Yaş</th>'}<th>Güç</th><th class="gz">HIZ</th><th class="gz">ŞUT</th><th class="gz">PAS</th><th class="gz">DRİ</th><th class="gz">DEF</th><th class="gz">FİZ</th></tr></thead><tbody>${[...y.ilk.filter(i => i >= 0), ...yd].map((i, n) => { const o = L[i], ys = !y.ilk.includes(i), dr = o.kirmizi ? ' (kırmızı)' : o.sakat ? ' (sakat)' : o.cikti ? ' (çıktı)' : o.sari ? ' (sarı)' : ''; return `<tr class="${kapali(o) ? 'kapali' : 'tik'} ${sec === 'i' + i || (!ys && sec === 'k' + y.ilk.indexOf(i)) ? 'sec' : ''}" data-i="${i}" ${ys && n === y.ilk.filter(q => q >= 0).length ? 'style="border-top:3px solid var(--vurgu)"' : ''}><td>${o.no}</td><td title="${e(o.klp)}">${e(o.ad)}${o.yil ? ` <span class="soluk">${o.yil}</span>` : ''}${dr}</td><td>${o.mv.join('/')}</td>${mac ? `<td>${cubuk(o.kond)} ${Math.round(o.kond)}</td><td>${moral(o.mor)}</td><td>${o.dk ? o.not.toFixed(1) : '-'}</td>` : sz ? `<td>${cubuk(o.kond0)} ${Math.round(o.kond0)}</td><td>${moral(o.mor0)}</td>` : `<td>${o.yas}</td>`}<td><b>${o.ov}</b></td>${o.oz.map(v => `<td class="gz">${v}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div></div></div>`;
    kutu.querySelectorAll('[data-k]').forEach(b => b.onclick = () => tik('k' + b.dataset.k)); kutu.querySelectorAll('tr[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i, k = y.ilk.indexOf(i); if (!kapali(L[i])) tik(k >= 0 ? 'k' + k : 'i' + i); });
    kutu.querySelectorAll('[data-a]').forEach(b => b.onchange = () => { const a = b.dataset.a; if (a === 'diz') { y.diz = b.value; y.ilk = M.yerlestir(L, y.ilk.filter(i => i >= 0), y.diz); sec = null; } else y[a] = +b.value; ciz(); });
  };
  const tik = z => { const kd = $('.kay', kutu)?.scrollTop; if (!sec || sec === z) sec = sec === z ? null : z; else { const [a, b] = [sec, z], n = q => +q.slice(1);
      if (a[0] === 'k' && b[0] === 'k') [y.ilk[n(a)], y.ilk[n(b)]] = [y.ilk[n(b)], y.ilk[n(a)]];
      else if (a[0] !== b[0]) { const k = a[0] === 'k' ? n(a) : n(b), i = a[0] === 'i' ? n(a) : n(b); if (y.ilk[k] >= 0) y.ilk[k] = i; } else { sec = z; ciz(); return; } sec = null; }
    ciz(); const q = $('.kay', kutu); if (q) q.scrollTop = kd; };
  ciz(); return y;
}
function taktikEkrani(n = 0) {
  const A = D.tk[n], B = D.tk[1 - n], son = !D.iki || n === 1, rp = YARDIMCI.rapor(A, B); kok.innerHTML = `<div class="sar"><div class="ust"><div><h2>${e(A.ad)} ${A.yil} - ${e(B.ad)} ${B.yil}</h2><p class="soluk">${D.sz ? e(D.sz.yazi) + ' ' : ''}${D.iki ? `<b style="color:var(--vurgu)">${n + 1}. oyuncu</b> taktiğini kuruyor. ` : ''}Rakibin dizilişi ${B.diz}, gücü ${M.guc(B.oyuncular, B.ilk, B.diz).toFixed(1)}. </p></div><div class="kum" style="margin:0"><button id="geri">${n ? '1. oyuncuya dön' : D.sz ? 'Geri' : D.secme ? 'Ana ekran' : 'Takım seçimi'}</button><button class="ana" id="bas">${son ? 'Maça çık' : 'Sıra 2. oyuncuda'}</button></div></div><div class="pn yrp"><h2>Yardımcın diyor ki</h2><ul>${rp.S.map(s => `<li>${e(s)}</li>`).join('')}</ul>${rp.oneri ? `<button id="onr">${rp.ad}</button>` : ''}</div><div class="pn" id="tp"></div></div>`;
  const y = taktikPano($('#tp'), A, A.oyuncular); if (rp.oneri) $('#onr').onclick = () => { Object.assign(A, y, rp.oneri); taktikEkrani(n); }; $('#geri').onclick = () => n ? (Object.assign(A, y), taktikEkrani(0)) : D.sz ? D.sz.geri() : D.secme ? giris() : secim(); $('#bas').onclick = () => { Object.assign(A, y); if (D.sz) D.sz.taktik(A); son ? macEkrani() : taktikEkrani(1); };
}

/* ---------- 3. maç ---------- */
let iptal = null;
function macEkrani() {
  if (iptal) iptal(); const [A, B] = D.tk, mac = new M.Mac({ ...A, yz: false }, { ...B, yz: !D.iki }, D.sz ? D.sz.kural || { uzatma: D.sz.uzatma } : { uzatma: D.uzatma }); D.mac = mac;
  let hiz = 1, tam = false, dur = false, bit = false, sk = 'kadro', metin = 'Takımlar sahada, hakem başlatmak üzere.', golMu = false, canli = localStorage.getItem('lfs-gor') === 'canli', pencere = false, sonCiz = 0;
  const ins = D.iki ? [0, 1] : [0];   // insanın yönettiği takımlar
  document.title = `${A.ad} - ${B.ad}`;
  kok.innerHTML = `<div class="sar"><div class="macg"><div><div class="skor"><div class="t" style="--r:${A.renk}">${e(A.ad)}<small>${e(A.tur)}</small></div><div class="o"><b></b><span></span></div><div class="t" style="--r:${B.renk}">${e(B.ad)}<small>${e(B.tur)}</small></div></div>${D.sz && D.sz.not ? `<p class="rvn">${e(D.sz.not)}</p>` : ''}<canvas></canvas><div class="anl" aria-live="polite"></div><p class="ozt"></p><p class="yrd" aria-live="polite" hidden></p>
  <div class="kum">${ins.map(n => `<button class="ana" data-tk="${n}"></button>`).join('')}</div><div class="kum mkm"><button id="dr">Duraklat</button><button id="hz" title="Oynatma hızı"></button><button id="gr"></button><button id="dg" aria-expanded="false" aria-label="Diğer seçenekler">⋯</button></div><div class="kum" id="dgr" hidden><button id="tm"></button><button id="sn">Sonuca git</button></div></div>
  <div class="pn"><div class="sek"><button data-s="kadro">${D.iki ? e(A.ad) : 'Takımım'}</button><button data-s="rakip">${D.iki ? e(B.ad) : 'Rakip'}</button><button data-s="olay">Olaylar</button><button data-s="ist">İstatistik</button></div><div id="yan"></div></div></div></div>`;
  const cv = $('canvas'), sh = SAHA.kur(cv, mac, canli), gz = { x: 50, y: 50 }; cv.classList.toggle('canli', canli);
  const hedef = (hucT, a, hx, hy) => { // her oyuncunun gideceği yer
    const R = [{}, {}]; [0, 1].forEach(t => { const T = mac.tk[t]; T.ilk.forEach((i, k) => { if (i < 0) return; const q = mac.konum(T, k, t ? 100 - hx : hx, t ? 100 - hy : hy, t === hucT); R[t][i] = { x: t ? 100 - q.x : q.x, y: t ? 100 - q.y : q.y }; }); });
    if (a && a.o && a.tip !== 'gol' && a.tip !== 'aut' && a.tip !== 'direk' && R[a.o.t][a.o.i]) R[a.o.t][a.o.i] = { x: a.x + (a.o.t ? .9 : -.9), y: a.y };
    for (const i in R[0]) for (const j in R[1]) { const p = R[0][i], q = R[1][j], dx = q.x - p.x, dy = (q.y - p.y) * .65, m = Math.hypot(dx, dy) || .1; if (m < 3.6) { const it = 3.6 - m, sb = a && a.o === mac.tk[0].L[i], z = sb ? q : p, yn = sb ? 1 : -1; z.x += yn * (dx || .1) / m * it; z.y += yn * dy / m * it / .65; } } // toplar üst üste binmesin
    return R; };
  const dizil = () => { const h = hedef(mac.bas ? mac.bas.t : 0, null, 50, 50); [0, 1].forEach(t => { for (const i in h[t]) { const q = h[t][i], x = t ? 100 - q.x : q.x, z = Math.min(x > 33 ? 33 + (x - 33) * .3 : x, 49); q.x = t ? 100 - z : z; } }); return h; };
  D.sahne = sh; sh.yerlestir(dizil()); sh.koy(50, 50);
  let goster = [0, 0], gosDk = '1';
  const yazi = () => { $('.skor .o b').textContent = `${goster[0]} - ${goster[1]}`; $('.skor .o span').textContent = gosDk + (bit ? '' : "'"); const a = $('.anl'); a.textContent = metin; a.classList.toggle('gol', golMu); const [p, q] = mac.tk.map(t => t.ist), tp = p.top + q.top; $('.ozt').innerHTML = `<span>Şut <b>${p.sut}-${q.sut}</b></span><span>İsabet <b>${p.isabet}-${q.isabet}</b></span><span>Topla oynama <b>%${tp ? Math.round(p.top / tp * 100) : 50}</b></span>`; };
  const yrd = D.iki ? null : YARDIMCI.izle(mac), yardim = h => { const m = yrd && yrd.not(h); if (m) { const k = $('.yrd'); k.hidden = false; k.innerHTML = `<b>Yardımcın, ${Math.floor(mac.sn / 60)}'</b> ${e(m)}`; } };
  const yan = () => { const k = $('#yan'); if (!k) return; document.querySelectorAll('.sek button').forEach(b => b.classList.toggle('acik', b.dataset.s === sk));
    if (sk === 'kadro' || sk === 'rakip') { const T = mac.tk[sk === 'kadro' ? 0 : 1], sr = T.L.filter(o => o.sahada || o.cikti || o.kirmizi).sort((a, b) => b.sahada - a.sahada || T.ilk.indexOf(a.i) - T.ilk.indexOf(b.i));
      k.innerHTML = `<table class="tbl"><thead><tr><th>No</th><th>Oyuncu</th><th></th><th>Kond.</th>${sk === 'kadro' || D.iki ? '<th>Moral</th>' : ''}<th>Not</th></tr></thead><tbody>${sr.map(o => `<tr class="${o.sahada ? '' : 'kapali'}"><td>${o.no}</td><td>${e(o.kisa)}</td><td>${o.gol ? '⚽' + (o.gol > 1 ? o.gol : '') : ''}${o.kirmizi ? '🟥' : o.sari ? '🟨' : ''}${o.sakat ? '✚' : ''}</td><td>${cubuk(o.kond)}</td>${sk === 'kadro' || D.iki ? `<td>${moral(o.mor)}</td>` : ''}<td><b style="color:${o.not >= 7.3 ? 'var(--iyi)' : o.not < 6 ? 'var(--kotu)' : 'inherit'}">${o.not.toFixed(1)}</b></td></tr>`).join('')}</tbody></table>`; }
    else if (sk === 'olay') k.innerHTML = `<ol class="ol">${mac.olay.slice().reverse().map(o => `<li><time>${o.dk}'</time><span class="${o.tur === 'gol' ? 'g' : ''}">${e(o.metin)}${o.asist ? ` <span class="soluk">(asist: ${e(o.asist.kisa)})</span>` : ''}${o.skor ? ` ${o.skor.join('-')}` : ''}</span></li>`).join('') || '<li><span></span><span class="soluk">Henüz bir olay yok.</span></li>'}</ol>`;
    else k.innerHTML = istat(mac); };
  const bekle = sh.bekle, metre = (a, b) => Math.hypot((a.x - b.x) * 1.05, (a.y - b.y) * .68);
  /* Önemsiz bölüm: saat akar. Toplarda kısa paslar gösterilir, canlıda oyuncular yetişebildikleri hızla oynar */
  const gecis = async h => { const S = h.adim, a = S[S.length - 1]; gosDk = mac.dakikaYazi(a.sn); if (a.metin) { metin = a.metin; golMu = false; } mac.akt = null; yazi();
    if (!canli) { sh.hedefle(hedef(a.h, a, a.x, a.y)); sh.ucur(a.x, a.y, 330); return bekle(330); }
    gz.x += (a.x - gz.x) * .3; gz.y += (a.y - gz.y) * .3; const R = hedef(a.h, null, gz.x, gz.y); sh.hedefle(R);
    if (!sh.ucuyor()) { const T = mac.tk[a.h], v = sh.tasiyan(), al = mac.sahadakiler(T).filter(q => q[1] > 0 && q[0] !== v).map(q => [q[0], sh.uzaklik(q[0], gz.x, gz.y) + Math.random() * 9]).sort((p, q) => p[1] - q[1])[0]; if (al) { const n = R[a.h][al[0].i], m = sh.topUzak(n.x, n.y); sh.ucur(n.x, n.y, M.kis(m * 48, 350, 1300), { kim: al[0], yay: m > 26 ? 3 : 0 }); } }
    return bekle(380); };
  const DURAN = { santra: 1, al: 1, kale: 1, serbest: 1, korner: 1, penalti: 1, tac: 1 };
  const HAVA = { kafa: [3.4, 190, .6], ucankafa: [1.5, 170, 1.3], vole: [1.3, 270, .95], rovesata: [2.9, 330, 1.35] };   // havadan vuruşlar: topun yüksekliği, vuruştan ne kadar önce başlar (ms), süresi (sn)
  const oynat = async h => {
    const onemli = h.onem >= 1 || tam; if (!onemli) return gecis(h);
    const S = h.adim, basla = tam ? 0 : Math.max(0, S.length - (h.onem >= 2 ? 8 : 5));
    if (canli) { const a = S[basla], R = hedef(a.h, a, a.x, a.y); let uz = 0, n = 0; for (const t of [0, 1]) for (const i in R[t]) { uz += sh.uzaklik(mac.tk[t].L[i], R[t][i].x, R[t][i].y); n++; } if (sh.topUzak(a.x, a.y) > 12 || uz / n > 7) await sh.kes(() => { gosDk = mac.dakikaYazi(a.sn); mac.akt = a.o; yazi(); sh.yerlestir(R); sh.koy(a.x, a.y); if (a.o) sh.tasi(a.o); }); }
    for (let i = basla; i < S.length; i++) { const a = S[i], o = S[i - 1], nx = S[i + 1], son = o && o.vurus, ilk = i === basla, ol = a.tip === 'faul' || a.tip === 'kart', R = hedef(a.h, a, a.x, a.y); gosDk = mac.dakikaYazi(a.sn); mac.akt = a.o; if (a.metin && !son) { metin = a.metin; golMu = false; yazi(); }
      let ms = a.tip === 'penalti' ? 900 : son ? 430 : a.vurus ? 520 : ilk ? 500 : a.metin ? 820 : 600; const v = sh.tasiyan(), m = sh.topUzak(a.x, a.y);
      if (canli) { const u = a.o ? sh.uzaklik(a.o, a.x, a.y) : 0; ms = son ? M.kis(m * 42, 380, 1100) : a.tip === 'penalti' ? 1500 : a.vurus ? (HAVA[a.stil] ? 110 : 420) : ol ? 700 : a.tip === 'calim' ? M.kis(u * 125, 600, 1700) : ilk ? 500 : a.tip === 'korner' || a.tip === 'serbest' ? 900 : M.kis(Math.max(m * 46, u * 118), 520, a.tip === 'orta' ? 1500 : 2100); }
      if (son && canli) { const kl = mac.kaleci(mac.tk[1 - a.h]), ky = a.y; if (kl && a.tip !== 'aut') { R[kl.t][kl.i] = { x: kl.t ? 98.4 : 1.6, y: 50 + (ky - 50) * (a.gol ? .45 : .8) }; const taraf = (ky - 50) * (kl.t ? -1 : 1) >= 0 ? 1 : -1; if (Math.abs(ky - 50) > .8) bekle(ms * .35).then(() => sh.poz(kl, 'dal', .95, taraf)); } }
      sh.hedefle(R, a.o, ms);
      if (!canli) sh.ucur(a.x, a.y, ms / (son ? 1 : 1.3), { kay: 0 });
      else if (son) { const g = a.gol || a.tip === 'kurtaris', yon = a.x > 50 ? 1 : -1; sh.ucur(a.gol ? a.x + yon * 1.6 : a.x, a.y, ms, { z: a.gol ? .3 + Math.random() * 1.7 : a.tip === 'aut' ? (/[Üü]st/.test(a.metin) ? 3.4 : .6) + Math.random() * 1.5 : a.tip === 'direk' ? 1.2 : .6, yay: o.stil === 'asirtma' ? 2.6 : 0, kim: a.tip === 'kurtaris' && !/korner/.test(a.metin) ? a.o : null, kay: g ? .04 : a.tip === 'direk' || a.tip === 'blok' ? -.35 : .8 }); }
      else if (ol) { sh.birak(); if (a.tip === 'faul' && v && v !== a.o) sh.poz(v, 'yat', 1.7); if (a.kart) sh.kart(a.o, a.kart); }
      else if (a.vurus) { if (!HAVA[a.stil]) sh.tasi(a.o); }
      else if (a.tip === 'calim' || (DURAN[a.tip] && m < 3)) sh.tasi(a.o);
      else if (DURAN[a.tip] && a.tip !== 'tac') { sh.koy(a.x, a.y); sh.tasi(a.o); }
      else { const kf = a.tip === 'orta' && nx && nx.vurus && HAVA[nx.stil]; if (kf) bekle(ms - kf[1]).then(() => { sh.poz(a.o, nx.stil, kf[2]); if (nx.stil === 'rovesata') sh.agirCekim(1.5); }); sh.ucur(a.x, a.y, ms, { kim: a.tip === 'aut' || a.tip === 'tac' ? null : a.o, yay: a.tip === 'orta' ? 3.4 : m > 28 ? 3 : 0, z: kf ? kf[0] : 0, kay: kf ? .03 : .5 }); }
      if (!canli && a.kart) sh.kart(a.o, a.kart);
      await bekle(ms);
      if (son) { metin = a.metin; if (a.gol) { golMu = true; goster = [mac.olay.filter(o => o.tur === 'gol' && o.t === 0).length, mac.olay.filter(o => o.tur === 'gol' && o.t === 1).length]; } yazi(); if (a.gol) { yan(); sevinc(a); await bekle(canli ? 3400 : 2600); } else { sh.hedefle(hedef(a.h, null, a.x > 50 ? 82 : 18, a.y)); await bekle(canli ? 1300 : 900); } } else if (a.kart || a.tip === 'penalti' || (a.vurus && h.onem > 1 && !canli)) await bekle(a.vurus ? 150 : 900); }
    golMu = false; gz.x = S[S.length - 1].x; gz.y = S[S.length - 1].y; if (S[S.length - 1].gol) { const y = () => { sh.yerlestir(dizil()); sh.koy(50, 50); }; if (canli) await sh.kes(y); else { sh.hedefle(dizil()); sh.ucur(50, 50, 500); await bekle(600); } gz.x = gz.y = 50; } };
  /* Gol sevinci: golcü köşeye koşar, takımı peşinden gelir, rakip orta sahaya döner */
  const sevinc = a => { const g = mac.olay.filter(o => o.tur === 'gol').pop(), t = g.t, o = g.o, kx = t ? 7 : 93, ky = a.y < 50 ? 9 : 91, R = dizil(), L = mac.sahadakiler(mac.tk[t]).filter(q => q[1] > 0 && q[0] !== o); L.sort((p, q) => sh.uzaklik(p[0], kx, ky) - sh.uzaklik(q[0], kx, ky));
    if (R[t][o.i]) R[t][o.i] = { x: kx, y: ky }; L.slice(0, 6).forEach((q, n) => { const b = n * 1.05 + .4; R[t][q[0].i] = { x: kx + Math.cos(b) * 3.4, y: ky + Math.sin(b) * 5 }; }); sh.hedefle(R, o, 2600); if (canli) { sh.cosku(3.5, o); sh.poz(o, 'sevin', 3.4); L.slice(0, 6).forEach((q, n) => bekle(500 + n * 130).then(() => sh.poz(q[0], 'sevin', 2.6))); } };
  const ac = (ic, dar) => { pencere = true; dur = sh.dur = true; const d = document.createElement('div'); d.className = 'pen'; d.innerHTML = `<div class="${dar ? 'dar' : ''}" role="dialog" aria-modal="true">${ic}</div>`; kok.append(d); return [d, () => { d.remove(); pencere = false; dur = sh.dur = false; dgm(); yan(); }]; };
  const tkAd = n => D.iki ? `${mac.tk[n].ad}: taktik ve değişiklik` : 'Taktik ve değişiklik';
  const taktik = (ek = '', n = 0) => new Promise(ok => { if (pencere || bit) return ok(); const [d, kapat] = ac(`<div class="ust"><h2>${ek ? (D.iki ? e(mac.tk[n].ad) + ': ' : '') + e(ek) : e(tkAd(n))}</h2><div class="kum" style="margin:0"><button id="vz">Vazgeç</button><button class="ana" id="uy">Uygula ve devam et</button></div></div><p class="uyari" role="alert"></p><div id="tp2"></div>`), T = mac.tk[n], y = taktikPano($('#tp2', d), T, T.L, mac);
    $('#vz', d).onclick = () => { kapat(); ok(); }; $('#uy', d).onclick = () => { const h = mac.uygula(n, y); if (h) $('.uyari', d).textContent = h; else { if (yrd) yrd.degisti(); kapat(); ok(); } }; });
  const devre = (n = 0) => new Promise(ok => { const [A, B] = mac.tk, [d, kapat] = ac(`<h2>Devre arası: ${e(A.ad)} ${A.gol} - ${B.gol} ${e(B.ad)}</h2><p class="soluk">${D.iki ? `<b style="color:var(--vurgu)">${n + 1}. oyuncu</b>, ${e(mac.tk[n].ad)} soyunma odasındasın.` : 'Soyunma odasındasın.'} Takıma ne diyeceksin?</p><div class="kon"><button data-k="ov">Aferin, böyle devam<small>Öndeyken iyi gelir, gerideyken boş laf gibi kalır.</small></button><button data-k="ates">Çıkın ve bu maçı alın<small>Gerideyken ya da berabereyken ateşler.</small></button><button data-k="azar">Bu ne rezalet?<small>Riskli. Kimi oyuncuyu kendine getirir, kimini kırar.</small></button><button data-k="sakin">Sakin olun, oyununuzu oynayın<small>Morali düşük oyuncuları toparlar.</small></button></div>${istat(mac)}`, true);
    d.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const m = mac.konusma(n, b.dataset.k); $('.kon', d).innerHTML = `<p>${e(m)}</p><button id="t2">Değişiklik yap</button><button class="ana" id="dv">${n === ins[ins.length - 1] ? 'İkinci yarıyı başlat' : 'Sıra 2. oyuncuda'}</button>`; $('#dv', d).onclick = () => { kapat(); ok(); }; $('#t2', d).onclick = async () => { kapat(); await taktik('Devre arası: taktik ve değişiklik', n); ok(); }; }); });
  const dgm = () => { if (!$('#dr')) return; $('#dr').textContent = dur ? 'Devam et' : 'Duraklat'; $('#tm').textContent = tam ? 'Göster: tüm maç' : 'Göster: önemli anlar'; $('#gr').textContent = canli ? 'Toplarla izle' : 'Canlı izle'; $('#hz').textContent = `Hız ${hiz}×`; };
  let atla = false;
  $('#hz').onclick = () => { hiz = sh.hiz = hiz > 3 ? 1 : hiz * 2; dgm(); }; $('#dg').onclick = () => { const k = $('#dgr'); k.hidden = !k.hidden; $('#dg').setAttribute('aria-expanded', !k.hidden); }; document.querySelectorAll('.sek button').forEach(b => b.onclick = () => { sk = b.dataset.s; yan(); });
  $('#dr').onclick = () => { dur = sh.dur = !dur; dgm(); }; $('#gr').onclick = () => { canli = !canli; localStorage.setItem('lfs-gor', canli ? 'canli' : 'top'); cv.classList.toggle('canli', canli); sh.gorunum(canli); dgm(); }; $('#tm').onclick = () => { tam = !tam; dgm(); }; document.querySelectorAll('[data-tk]').forEach(b => { b.textContent = tkAd(+b.dataset.tk); b.onclick = () => { istek.add(+b.dataset.tk); b.textContent = 'Top durunca açılacak...'; }; }); $('#sn').onclick = () => { atla = true; dur = sh.dur = false; hiz = sh.hiz = 40; };
  const istek = new Set(); iptal = () => { bit = 'x'; sh.bitir(); };
  (async () => {
    dgm(); yan(); yazi(); sh.basla(); await bekle(900);
    while (true) {
      if (istek.size && !atla) for (const n of [...istek]) { istek.delete(n); $(`[data-tk="${n}"]`).textContent = tkAd(n); await taktik('', n); }
      const h = mac.ilerle(); if (!h) break;
      if (h.devre) { metin = h.metin; mac.akt = null; yazi(); yan(); if (h.devre === 'son') break; gosDk = mac.dakikaYazi(); if (atla) continue; for (const n of ins) if (h.devre === 1) await devre(n); else await taktik('Uzatma öncesi: taktik ve değişiklik', n); sh.yerlestir(dizil()); sh.koy(50, 50); gz.x = gz.y = 50; continue; }
      if (atla) { for (const n of ins) for (const o of mac.sahadakiler(mac.tk[n])) if (o[0].sakat) mac.yzDegistir(mac.tk[n], o[0]); continue; }
      try { await oynat(h); } catch (x) { console.error(x); } goster = mac.tk.map(t => t.gol); yardim(h); const n = performance.now(); if (n - sonCiz > 1500 || h.olay.length) { sonCiz = n; yan(); }
      if (h.sakat && ins.includes(h.sakat.t) && mac.tk[h.sakat.t].deg < mac.hak) await taktik(`${h.sakat.ad} sakatlandı`, h.sakat.t);
      for (const o of h.olay) if (o.tur === 'kirmizi' && ins.includes(o.t)) await taktik(`${mac.sahadakiler(mac.tk[o.t]).length} kişi kaldın. Taktiği değiştirmek ister misin?`, o.t);
    }
    if (bit === 'x') return; bit = true; await new Promise(o => setTimeout(o, atla ? 0 : 1400)); sh.bitir(); macSonu(mac);
  })();
}
function istat(m) {
  const [a, b] = m.tk.map(t => t.ist), top = a.top + b.top || 1, yz = v => '%' + Math.round(v), S = [['Topla oynama', a.top / top * 100, b.top / top * 100, yz], ['Şut', a.sut, b.sut], ['İsabetli şut', a.isabet, b.isabet], ['Gol beklentisi', a.xg, b.xg, v => v.toFixed(1)], ['İsabetli pas', a.pasOk / (a.pas || 1) * 100, b.pasOk / (b.pas || 1) * 100, yz], ['Korner', a.korner, b.korner], ['Faul', a.faul, b.faul], ['Ofsayt', a.ofsayt, b.ofsayt], ['Sarı kart', a.sari, b.sari], ['Kırmızı kart', a.kirmizi, b.kirmizi]];
  return `<div class="ist">${S.map(([ad, p, q, f = v => v]) => `<b>${f(p)}</b><span>${ad}</span><b>${f(q)}</b><div><i style="flex:${p + .001};background:${m.tk[0].renk}"></i><i style="flex:${q + .001};background:${m.tk[1].renk}"></i></div>`).join('')}</div>`;
}

/* ---------- 4. maç sonu ---------- */
function macSonu(m) {
  if (D.sz) D.sz.bitti(m);
  const [A, B] = m.tk, hep = [...A.L, ...B.L].filter(o => o.dk > 0), adam = hep.sort((a, b) => b.not - a.not)[0], g = t => m.olay.filter(o => o.tur === 'gol' && o.t === t).map(o => `${e(o.o.kisa)} ${o.dk}'${o.pen ? ' (p)' : ''}`).join(', ');
  const tbl = T => `<table class="tbl"><thead><tr><th>No</th><th>Oyuncu</th><th></th><th>Dk</th><th>Kond.</th><th>Not</th></tr></thead><tbody>${T.L.filter(o => o.dk > 0).sort((a, b) => b.not - a.not).map(o => `<tr><td>${o.no}</td><td>${e(o.ad)}</td><td>${'⚽'.repeat(o.gol)}${o.asist ? ' ' + o.asist + ' asist' : ''}${o.kirmizi ? '🟥' : o.sari ? '🟨' : ''}</td><td>${o.dk}</td><td>${Math.round(o.kond)}</td><td><b>${o.not.toFixed(1)}</b></td></tr>`).join('')}</tbody></table>`;
  kok.innerHTML = `<div class="sar"><div class="pn sonuc"><h2>${e(A.ad)} ${D.tk[0].yil} - ${e(B.ad)} ${D.tk[1].yil}</h2><b>${A.gol} - ${B.gol}</b>${m.penalti ? `<p>Penaltılar: ${m.penalti.g.join(' - ')}. Kazanan ${e(m.tk[m.kazanan].ad)}.</p><p class="kck soluk">${m.penalti.L.map(p => `${e(p.o.kisa)} ${p.ok ? '✓' : '✗'}`).join(', ')}</p>` : ''}<p>${g(0) || '-'} <span class="soluk">|</span> ${g(1) || '-'}</p>${D.sz && D.sz.sonNot ? `<p style="margin-top:8px"><b style="font-size:inherit">${e(D.sz.sonNot(m))}</b></p>` : ''}<p style="margin-top:8px">Maçın adamı: <b style="font-size:inherit">${e(adam.ad)}</b> (${adam.not.toFixed(1)})</p>
  <div class="kum" style="justify-content:center">${D.sz ? '<button class="ana" id="yen">Devam et</button>' : '<button id="bin">Bu maçı 1.000 kez oynat</button><button id="tek">Tekrar oyna</button><button class="ana" id="yen">Yeni maç</button>'}</div><div id="bs"></div></div>
  <div class="iki son" style="margin-top:16px"><div class="pn"><h2>${e(A.ad)}</h2>${tbl(A)}</div><div class="pn"><h2>${e(B.ad)}</h2>${tbl(B)}</div></div><div class="pn" style="margin-top:16px;max-width:620px;margin-inline:auto">${istat(m)}</div></div>`;
  if (D.sz) { $('#yen').onclick = D.sz.devam; return; }
  $('#yen').onclick = giris; $('#tek').onclick = () => taktikEkrani();
  $('#bin').onclick = async () => { const b = $('#bin'); b.disabled = true; const s = [0, 0, 0], gl = [0, 0], N = 1000, sk = {}; for (let i = 0; i < N;) { const t = performance.now(); while (i < N && performance.now() - t < 40) { const q = M.hizli(D.tk[0], D.tk[1]); s[q.tk[0].gol > q.tk[1].gol ? 0 : q.tk[0].gol < q.tk[1].gol ? 2 : 1]++; gl[0] += q.tk[0].gol; gl[1] += q.tk[1].gol; const z = q.tk[0].gol + '-' + q.tk[1].gol; sk[z] = (sk[z] || 0) + 1; i++; } b.textContent = `Oynanıyor: ${i}`; await new Promise(o => setTimeout(o)); if (!b.isConnected) return; }
    b.textContent = '1.000 kez daha oynat'; b.disabled = false; const y = v => (v / 10).toFixed(0), en = Object.entries(sk).sort((a, b) => b[1] - a[1])[0]; $('#bs').innerHTML = `<div class="oran" style="max-width:620px;margin:16px auto 6px"><span style="flex:${s[0]};background:${D.tk[0].renk}">%${y(s[0])}</span><span style="flex:${s[1]};background:#56627f">%${y(s[1])}</span><span style="flex:${s[2]};background:${D.tk[1].renk}">%${y(s[2])}</span></div><p>${e(A.ad)} ${s[0]} galibiyet, ${s[1]} beraberlik, ${e(B.ad)} ${s[2]} galibiyet.</p><p class="soluk">Ortalama skor ${(gl[0] / N).toFixed(1)} - ${(gl[1] / N).toFixed(1)}. En sık sonuç ${en[0]}. Doksan dakika üzerinden, iki takımı da yardımcı hoca yönetir.</p>`; };
}
