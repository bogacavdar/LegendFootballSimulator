'use strict';
/* Paylaşma: sonuç kartı (resim), kadro kodu ve günün kadrosu */
const SITE = 'https://bogacavdar.github.io/LegendFootballSimulator/oyun/';

/* ---------- sonuç kartı ---------- */
/* k: { ust, baslik, sol: [ad, değer], sag: [ad, değer], satir: [...], renk } */
function kartCiz(k) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'), F = 'Bahnschrift,"DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif'; c.width = W; c.height = H;
  const yaz = (m, x, y, b, r, kal = 700, enc = W - 160) => { let s = b; do { g.font = `${kal} ${s}px ${F}`; s -= 4; } while (g.measureText(m).width > enc && s > 22); g.fillStyle = r; g.fillText(m, x, y); return s + 4; };
  const bol = (m, b, kal, enc, enk = 3) => { g.font = `${kal} ${b}px ${F}`; const L = []; let a = ''; for (const w of m.split(' ')) { const z = a ? a + ' ' + w : w; if (g.measureText(z).width > enc && a) { L.push(a); a = w; } else a = z; } L.push(a); if (L.length > enk) { L.length = enk; L[enk - 1] += '…'; } return L; };
  const uy = ustyazi(k.renk); g.fillStyle = '#0d1424'; g.fillRect(0, 0, W, H); g.fillStyle = k.renk; g.fillRect(0, 0, W, 560);
  /* sahanın orta yuvarlağı, rengin içinde belli belirsiz */
  g.globalAlpha = .13; g.strokeStyle = uy; g.lineWidth = 8; g.beginPath(); g.arc(W - 90, 560, 330, Math.PI, Math.PI * 1.5 + .28); g.stroke(); g.beginPath(); g.moveTo(W - 90, 0); g.lineTo(W - 90, 560); g.stroke(); g.globalAlpha = 1;
  g.textBaseline = 'alphabetic'; yaz(k.ust, 80, 130, 44, uy, 400); const B = bol(k.baslik.toLocaleUpperCase('tr'), 128, 700, W - 160); B.forEach((m, i) => yaz(m, 80, 500 - (B.length - 1 - i) * 122, 128, uy));
  [[k.sol, 80, '#97a4c6', '#eaeefa'], [k.sag, W / 2 + 20, '#ffd84d', '#ffd84d']].forEach(([z, x, r1, r2]) => { yaz(z[0], x, 660, 40, r1, 400, W / 2 - 110); yaz(z[1], x, 790, 128, r2, 700, W / 2 - 110); });
  g.fillStyle = '#2c3a61'; g.fillRect(80, 840, W - 160, 3); let y = 915; for (const m of k.satir) { const L = bol(m, 42, 400, W - 160, 2); if (y + (L.length - 1) * 50 > 1190) break; for (const l of L) { g.fillStyle = '#eaeefa'; g.fillText(l, 80, y); y += 50; } y += 20; }
  yaz('Legend Football Simulator', 80, 1262, 38, '#eaeefa'); yaz(SITE.replace(/^https:..|.oyun.$/g, ''), 80, 1306, 30, '#97a4c6', 400); return c;
}
function paylas(k) {
  const c = kartCiz(k), d = document.createElement('div'); d.className = 'pen'; d.innerHTML = `<div class="dar pyl" role="dialog" aria-modal="true" aria-label="Paylaş"><p class="uyari" role="status"></p><div class="kum"><button class="ana" id="pyP">Paylaş</button><button id="pyI">Resmi indir</button><button id="pyK">Kapat</button></div></div>`; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${k.baslik}. ${k.sol.join(' ')}, ${k.sag.join(' ')}`); $('.pyl', d).prepend(c); kok.append(d);
  c.toBlob(b => { const f = new File([b], 'legend-football.png', { type: 'image/png' }), indir = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    $('#pyI', d).onclick = indir; if (!navigator.canShare || !navigator.canShare({ files: [f] })) $('#pyP', d).hidden = true, $('#pyI', d).className = 'ana'; else $('#pyP', d).onclick = () => navigator.share({ files: [f], text: `${k.baslik}: ${SITE}` }).catch(h => { if (h.name !== 'AbortError') $('.uyari', d).textContent = 'Paylaşılamadı, resmi indirebilirsin.'; }); }, 'image/png');
  $('#pyK', d).onclick = () => d.remove(); d.onclick = v => { if (v.target === d) d.remove(); };
}
/* Kariyerin kartı: gerçek tarih ile oyuncununki */
function karPaylas() {
  const c = KR.c, ben = c.takimlar[0], T = SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), s = T.findIndex(x => x.i === 0) + 1, q = document.createElement('div'); q.innerHTML = KR.y >= KARIYER.SON ? '' : tarihOzet(); const L = [...q.querySelectorAll('li')].map(x => x.textContent).filter(x => !/^Bu sezon \d+\. sıradasın/.test(x)), fark = ben.ger && ben.ger !== s;
  paylas({ ust: `${KR.klp}, ${KY.sezonAd(KR.y, KR.l)}`, baslik: L.length || fark ? 'Tarihi değiştirdim' : 'Tarihin izindeyim', sol: KR.y >= KARIYER.SON ? ['Güç', `${Math.round(ben.guc)}`] : ['Gerçekte', ben.ger ? `${ben.ger}.` : 'yoktu'], sag: ['Benimle', `${s}.`], satir: L, renk: forma(KR.klp)[0] });
}

/* ---------- pano ---------- */
async function kopyala(m, dugme) { let ok = true; try { await navigator.clipboard.writeText(m); } catch { const t = document.createElement('textarea'); t.value = m; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } const a = dugme.textContent; dugme.textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı'; setTimeout(() => dugme.isConnected && (dugme.textContent = a), 1800); }

/* ---------- kadro kodu ---------- */
/* s-takım-diziliş-(oyuncu izi 5 + yıl 2)x16 ya da y-takım-kadro. Oyuncu izi addan ve doğum yılından çıkar, veri yenilense de değişmez */
const iz5 = r => { let h = 2166136261; for (const x of r[0] + r[2]) h = Math.imul(h ^ x.codePointAt(0), 16777619); return ((h >>> 0) % 60466176).toString(36).padStart(5, '0'); };
const kadroKod = o => o.hazir ? `y-${o.t[0]}-${o.hazir.kod}` : `s-${o.t[0]}-${o.diz.replace(/-/g, '')}-${o.k.map(x => iz5(x.a.r) + (x.a.y - 1900).toString(36).padStart(2, '0')).join('')}`;
const kodTemiz = m => { m = m.trim(); const u = m.match(/#k=([\w.-]+)/); return decodeURIComponent(u ? u[1] : m); };
async function kodCoz(m) {
  const [tip, tk, a, ...ek] = kodTemiz(m).split('-'), tur = TAKIM.k.some(t => t[0] === tk) ? 'k' : 'm', t = TAKIM[tur].find(x => x[0] === tk); if (!t) return null; const o = { tur, t, k: [], ad: 'Arkadaşın' };
  if (tip === 'y') { const kd = [a, ...ek].join('-'), x = takimYil(tur, t).find(y => (y.s || y.k) === kd); if (!x) return null; o.hazir = await yilKadro(t, x); return o; }
  if (tip !== 's' || !ek[0] || ek[0].length !== 112) return null; o.diz = Object.keys(M.DIZ).find(d => d.replace(/-/g, '') === a); if (!o.diz) return null; await havuzYukle(tk); const H = new Map(HV[tk].map(r => [iz5(r), r])), al = new Set();
  for (let i = 0; i < 112; i += 7) { const r = H.get(ek[0].slice(i, i + 5)), y = 1900 + parseInt(ek[0].slice(i + 5, i + 7), 36), v = r && r[5].find(q => q[0] === y); if (!v) return null; const m = i / 7 < 11 ? [M.DIZ[o.diz][i / 7].m] : YEDEK[i / 7 - 11][1]; o.k.push({ no: noVer(o, m[0]), a: { r, y, ov: v[1], oz: v.slice(2), yl: r[5].map(q => q[0]), f: 0 } }); } o.kk = o.k; return o;
}
/* Arkadaşın koduyla gelen kadroya karşı kendi kadronu kurarsın */
async function kodOyna(m, hata) {
  let o = null; try { o = await kodCoz(m); } catch (h) { console.error(h); } if (!o) return hata('Bu kod tanınmadı. Eksiksiz kopyaladığından emin ol.');
  D.iki = false; D.secme = true; Z.o = [{ n: 0, ad: 'Sen' }, { ...o, n: 1, yz: true, sabit: true }]; takimSec(0);
}

/* ---------- günün kadrosu ---------- */
/* Herkese aynı gün aynı takım, aynı adaylar ve aynı rakip çıkar. Tek hak: ilk maçın sonucu yazılır */
const GUNK = 'lfs-gun', gunNo = () => { const t = new Date(); return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5) - 20809; };
const tohum = t => () => { t = t + 0x6D2B79F5 | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
function gunluk() {
  const n = gunNo(), r = tohum(n * 7919 + 13), sec = L => L[Math.floor(r() * L.length)], tur = r() < .5 ? 'k' : 'm', L = TAKIM[tur].filter(t => tur === 'm' ? t[4] >= 80 : t[3] && t[4] >= 80), t = sec(L.length ? L : TAKIM[tur]), diz = sec(['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '4-1-2-1-2']);
  let R = null, ek = null; for (let i = 0; i < 400 && !R; i++) { const q = sec(TAKIM[tur]), H = q[0] !== t[0] && (tur === 'm' || q[3]) ? takimYil(tur, q) : [], Y = H.filter(x => x.g >= t[4] - 9 && x.g <= t[4] - 3); if (Y.length) R = [q, sec(Y)]; else for (const x of H) { const f = Math.abs(x.g - t[4] + 6); if (!ek || f < ek[2]) ek = [q, x, f]; } }
  R ||= ek && ek.slice(0, 2);   // o güçte rakip çıkmayan günlerde en yakın güçteki takım gelir
  return { n, tur, t, diz, R };
}
const gunGiris = () => { const g = gunluk(), k = oku(GUNK), b = k && k.n === g.n, yr = b && !k.s; return `<div class="pn"><h2>Günün kadrosu</h2><p>Bugün herkes aynı adaylardan ${e(g.t[1])} kuruyor. Rakip: ${e(g.R[0][1])} ${e(g.R[1].ad)}. Tek hakkın var, maç başlayınca harcanır.</p>${yr ? '<p class="kay1">Bugünkü maçın yarıda kaldı, hakkını kullandın.</p>' : b ? `<p class="kay1">Bugünkü sonucun: <b>${k.s[0]}-${k.s[1]}</b>${k.seri > 1 ? `, ${k.seri} gün üst üste kazandın` : ''}.</p>` : ''}<div class="kum"><button id="gunB">${b ? 'Yeniden oyna (sayılmaz)' : 'Bugünkü maça başla'}</button>${b && !yr ? '<button id="gunP">Sonucu paylaş</button>' : ''}</div></div>`; };
async function gunBasla(hata) {
  const g = gunluk(); try { await havuzYukle(g.t[0]); const h = await yilKadro(g.R[0], g.R[1]); D.iki = false; D.secme = true; Z.o = [{ n: 0, ad: 'Sen', tur: g.tur, t: g.t, diz: g.diz, k: [], hazir: null }, { n: 1, ad: 'Bilgisayar', yz: true, tur: g.tur, t: g.R[0], hazir: h, sabit: true }]; Z.gun = g; await secmeBasla(); } catch (x) { console.error(x); hata('Günün kadrosu yüklenemedi. Yeniden dokun.'); }
}
/* Hak maç başlayınca harcanır: yarıda bırakıp yeniden başlamak sayılmaz */
function gunBasladi() { const g = Z.gun, k = oku(GUNK); if (!g || k && k.n === g.n) return; Z.gunS = 1; yazKayit(GUNK, { n: g.n, s: null, once: k && k.kz && k.n === g.n - 1 ? k.seri : 0 }); }
function gunBitti(m) {
  const g = Z.gun, k = oku(GUNK); if (!g || !Z.gunS || !k || k.n !== g.n || k.s) return; Z.gunS = 0; const s = m.tk.map(t => t.gol), kz = m.kazanan === 0; yazKayit(GUNK, { n: g.n, s, kz, pen: m.penalti ? m.penalti.g : null, seri: kz ? k.once + 1 : 0, ad: m.olay.filter(o => o.tur === 'gol' && o.t === 0).slice(0, 5).map(o => `${o.dk}' ${o.o.ad}`), guc: M.guc(D.tk[0].oyuncular, D.tk[0].ilk, D.tk[0].diz) });
}
function gunPaylas() { const g = gunluk(), k = oku(GUNK); paylas({ ust: `Günün kadrosu ${g.n}`, baslik: k.kz ? 'Bugün kazandım' : k.s[0] === k.s[1] ? 'Bugün yenişemedik' : 'Bugün olmadı', sol: ['Kadromun gücü', k.guc.toFixed(1)], sag: ['Skor', k.s.join('-')], satir: [`${g.t[1]} - ${g.R[0][1]} ${g.R[1].ad}`, k.pen ? `Penaltılar ${k.pen.join('-')}` : '', ...k.ad, k.seri > 1 ? `${k.seri} gün üst üste` : ''].filter(Boolean), renk: forma(g.t[1])[0] }); }

/* Ana ekrandaki bölümler */
const paylasGiris = () => `<div class="ikili">${bolum(gunGiris)}${bolum(kirGiris)}</div><details class="pn kod"><summary>Arkadaşının kadro kodu mu var?</summary><p>Kodu ya da bağlantıyı yapıştır, onun kurduğu kadroya karşı oyna.</p><div class="kum"><input type="text" id="kodG" aria-label="Kadro kodu" placeholder="Kadro kodu" autocomplete="off"><button id="kodB">Kadroyu getir</button></div><p class="uyari" role="alert"></p></details>`;
function paylasBagla() {
  const u = m => { const k = $('.kod .uyari'); $('.kod').open = true; k.textContent = m; }; Z.gun = null; Z.gunS = 0; if ($('#gunB')) $('#gunB').onclick = v => { v.target.disabled = true; gunBasla(m => { v.target.disabled = false; u(m); }); }; if ($('#gunP')) $('#gunP').onclick = gunPaylas; if ($('#kirB')) $('#kirB').onclick = kirilma; $('#kodB').onclick = () => kodOyna($('#kodG').value, u);
}
/* Bağlantıyla gelen kod: site.../#k=kod */
const kodluGiris = () => { const m = location.hash.match(/^#k=([\w.-]+)/); if (!m) return false; history.replaceState(null, '', location.pathname); giris(); $('#kodG').value = m[1]; $('.kod').open = true; kodOyna(m[1], x => { const k = $('.kod .uyari'); if (k) k.textContent = x; }); return true; };
