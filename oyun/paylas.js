'use strict';
/* Paylaşma: sonuç kartı (resim), kadro kodu ve günün kadrosu */
const SITE = 'https://bogacavdar.github.io/LegendFootballSimulator/oyun/';

/* ---------- sonuç kartı ---------- */
/* k.ciz: kartın yerine başka bir resim çizen işlev (kariyer albümü). k: { ust, baslik, sol: [ad, değer], sag: [ad, değer], satir: [...], renk } */
function kartCiz(k) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'), F = 'Bahnschrift,"DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif'; c.width = W; c.height = H;
  const yaz = (m, x, y, b, r, kal = 700, enc = W - 160) => { let s = b; do { g.font = `${kal} ${s}px ${F}`; s -= 4; } while (g.measureText(m).width > enc && s > 22); g.fillStyle = r; g.fillText(m, x, y); return s + 4; };
  const bol = (m, b, kal, enc, enk = 3) => { g.font = `${kal} ${b}px ${F}`; const L = []; let a = ''; for (const w of m.split(' ')) { const z = a ? a + ' ' + w : w; if (g.measureText(z).width > enc && a) { L.push(a); a = w; } else a = z; } L.push(a); if (L.length > enk) { L.length = enk; L[enk - 1] += '…'; } return L; };
  const uy = ustyazi(k.renk); g.fillStyle = '#07110d'; g.fillRect(0, 0, W, H); g.fillStyle = k.renk; g.fillRect(0, 0, W, 560);
  /* sahanın orta yuvarlağı, rengin içinde belli belirsiz */
  g.globalAlpha = .13; g.strokeStyle = uy; g.lineWidth = 8; g.beginPath(); g.arc(W - 90, 560, 330, Math.PI, Math.PI * 1.5 + .28); g.stroke(); g.beginPath(); g.moveTo(W - 90, 0); g.lineTo(W - 90, 560); g.stroke(); g.globalAlpha = 1;
  g.textBaseline = 'alphabetic'; yaz(k.ust, 80, 130, 44, uy, 400); const B = bol(DIL.en ? DIL.cev(k.baslik).toUpperCase() : buyukYazi(k.baslik, ...(k.klp || [])), 128, 700, W - 160); B.forEach((m, i) => yaz(m, 80, 500 - (B.length - 1 - i) * 122, 128, uy));
  [[k.sol, 80, '#adbcb3', '#f2f5f0'], [k.sag, W / 2 + 20, '#ffd84d', '#ffd84d']].forEach(([z, x, r1, r2]) => { yaz(z[0], x, 660, 40, r1, 400, W / 2 - 110); yaz(z[1], x, 790, 128, r2, 700, W / 2 - 110); });
  g.fillStyle = '#2b4036'; g.fillRect(80, 840, W - 160, 3); let y = 915; for (const m of k.satir) { const L = bol(DIL.cev(m) /* önce çevrilir, sonra satıra bölünür */, 42, 400, W - 160, 2); if (y + (L.length - 1) * 50 > 1190) break; for (const l of L) { g.fillStyle = '#f2f5f0'; g.fillText(l, 80, y); y += 50; } y += 20; }
  yaz('Legend Football Simulator', 80, 1262, 38, '#f2f5f0'); yaz(SITE.replace(/^https:..|.oyun.$/g, ''), 80, 1306, 30, '#adbcb3', 400); return c;
}
function paylas(k) {
  const c = (k.ciz || kartCiz)(k), d = document.createElement('div'); d.className = 'pen'; d.innerHTML = `<div class="dar pyl" role="dialog" aria-modal="true" aria-label="Paylaş"><p class="uyari" role="status"></p><div class="kum"><button class="ana" id="pyP">Paylaş</button><button id="pyW">WhatsApp'a yaz</button><button id="pyI">Resmi indir</button><button id="pyK">Kapat</button></div></div>`; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${k.baslik}. ${k.sol.join(' ')}, ${k.sag.join(' ')}`); $('.pyl', d).prepend(c); kok.append(d);
  c.toBlob(b => { const f = new File([b], 'legend-football.png', { type: 'image/png' }), indir = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    $('#pyI', d).onclick = indir; if (!navigator.canShare || !navigator.canShare({ files: [f] })) $('#pyP', d).hidden = true, $('#pyI', d).className = 'ana'; else $('#pyP', d).onclick = () => navigator.share({ files: [f], text: ys }).catch(h => { if (h.name !== 'AbortError') $('.uyari', d).textContent = 'Paylaşılamadı, resmi indirebilirsin.'; }); }, 'image/png');
  const ys = DIL.cev(k.yazi || `${k.baslik}. ${k.sol.join(' ')}, ${k.sag.join(' ')}.`) + ' ' + (k.url || SITE); $('#pyW', d).onclick = () => open('https://wa.me/?text=' + encodeURIComponent(ys), '_blank', 'noopener');
  $('#pyK', d).onclick = () => d.remove(); d.onclick = v => { if (v.target === d) d.remove(); };
}
/* Kariyerin kartı: gerçek tarih ile oyuncununki */
function karPaylas() {
  const c = KR.c, ben = c.takimlar[0], T = SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), s = T.findIndex(x => x.i === 0) + 1, q = document.createElement('div'); q.innerHTML = KR.y >= KARIYER.SON ? '' : tarihOzet(); const L = [...q.querySelectorAll('li')].map(x => x.textContent).filter(x => !/^Bu sezon \d+\. sıradasın/.test(x)), fark = ben.ger && ben.ger !== s;
  paylas({ ust: `${KR.klp}, ${KY.sezonAd(KR.y, KR.l)}`, baslik: L.length || fark ? 'Tarihi değiştirdim' : 'Tarihin izindeyim', sol: KR.y >= KARIYER.SON ? ['Güç', `${Math.round(ben.guc)}`] : ['Gerçekte', ben.ger ? `${ben.ger}.` : 'yoktu'], sag: ['Benimle', `${s}.`], satir: L, renk: forma(KR.klp)[0] });
}

/* Kariyerin veda kartı: bütün yolculuk tek resimde */
function karVeda() {
  const G = KR.gecmis, sm = G.filter(x => x.s === 1 && !x.alt).length, kp_ = G.flatMap(x => (x.kup || []).filter(q => q[1] === 'Şampiyon').map(q => [q[0], x.y])), kl = [...new Set(G.map(x => x.klp))].reverse(), iyi = G.filter(x => !x.alt).sort((a, b) => a.s - b.s)[0];
  paylas({ ust: `${G[G.length - 1].y} - ${KR.y + 1}`, baslik: sm + kp_.length > 5 ? 'Bir efsane veda ediyor' : 'Hoşça kal futbol', sol: ['Sezon', `${G.length}`], sag: ['Kupa', `${sm + kp_.length}`], satir: [kl.slice(0, 5).join(', '), sm ? `${sm} lig şampiyonluğu` : iyi ? `En iyi lig sırası ${iyi.s}.` : '', ...Object.entries(kp_.reduce((a, [q]) => (a[q] = (a[q] || 0) + 1, a), {})).slice(0, 4).map(([a, n]) => n > 1 ? `${n} kez ${a}` : a)].filter(Boolean), renk: forma(KR.klp)[0], yazi: `${G.length} sezon, ${sm + kp_.length} kupa. Teknik direktörlük kariyerim ${kl.slice(0, 3).join(', ')} ile bitti.` });
}
const vedaDugme = () => KR.y >= KY.SONK && KR.gecmis.length ? '<button class="ana" id="vda">Veda kartın</button>' : '';
document.addEventListener('click', v => { if (v.target.id === 'vda') karVeda(); });

/* ---------- pano ---------- */
async function kopyala(m, dugme) { let ok = true; try { await navigator.clipboard.writeText(m); } catch { const t = document.createElement('textarea'); t.value = m; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } const a = dugme.textContent; dugme.textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı'; setTimeout(() => dugme.isConnected && (dugme.textContent = a), 1800); }

/* ---------- kadro kodu ---------- */
/* s-takım-diziliş-(oyuncu izi 5 + yıl 2)x16 ya da y-takım-kadro. Oyuncu izi addan ve doğum yılından çıkar, veri yenilense de değişmez */
const iz5 = r => { let h = 2166136261; for (const x of r[0] + r[2]) h = Math.imul(h ^ x.codePointAt(0), 16777619); return ((h >>> 0) % 60466176).toString(36).padStart(5, '0'); };
const kadroKod = o => o.hazir ? `y-${o.t[0]}-${o.hazir.kod}` : `s-${o.t[0]}-${o.diz.replace(/-/g, '')}-${o.k.map(x => iz5(x.a.r) + (x.a.y - 1900).toString(36).padStart(2, '0')).join('')}`;
const kodTemiz = m => { m = m.trim(); const u = m.match(/#k=([\w.%-]+)/); try { return decodeURIComponent(u ? u[1] : m); } catch { return m; } };
async function kodCoz(m) {
  const [tip, tk, a, ...ek] = kodTemiz(m).split('-'), tur = TAKIM.k.some(t => t[0] === tk) ? 'k' : 'm', t = TAKIM[tur].find(x => x[0] === tk); if (!t) return null; const o = { tur, t, k: [], ad: 'Arkadaşın' };
  if (tip === 'y') { const kd = [a, ...ek].join('-'), x = takimYil(tur, t).find(y => (y.s || y.k) === kd); if (!x) return null; o.hazir = await yilKadro(t, x); return o; }
  if (tip !== 's' || !ek[0] || ek[0].length !== 112) return null; o.diz = Object.keys(M.DIZ).find(d => d.replace(/-/g, '') === a); if (!o.diz) return null; await havuzYukle(tk); const H = new Map(HV[tk].map(r => [iz5(r), r])), al = new Set();
  for (let i = 0; i < 112; i += 7) { const r = H.get(ek[0].slice(i, i + 5)), y = 1900 + parseInt(ek[0].slice(i + 5, i + 7), 36), v = r && r[5].find(q => q[0] === y); if (!v) return null; const m = i / 7 < 11 ? [M.DIZ[o.diz][i / 7].m] : YEDEK[i / 7 - 11][1]; o.k.push({ no: noVer(o, m[0]), a: { r, y, ov: v[1], oz: v.slice(2), yl: r[5].map(q => q[0]), f: 0 } }); } o.kk = o.k; return o;
}
/* Arkadaşın koduyla gelen kadroya karşı kendi kadronu kurarsın */
async function kodOyna(m, hata) {
  let o = null; try { o = await kodCoz(m); } catch (h) { console.error(h); } if (!o) return hata('Bu kod tanınmadı. Eksiksiz kopyaladığından emin ol.');
  const g_ = o.hazir ? (L => { const q = M.otoDiz(L, o.hazir.y); return M.guc(L, q.ilk, q.diz); })(o.hazir.L.map(M.oyuncu)) : o.k.slice(0, 11).reduce((a, x) => a + x.a.ov, 0) / 11; o.ark = { ad: `${o.t[1]}${o.hazir ? ' ' + o.hazir.ad : ''}`, g: Math.round(g_) };
  D.iki = false; D.secme = true; Z.o = [{ n: 0, ad: 'Sen' }, { ...o, n: 1, yz: true, sabit: true }]; takimSec(0);
}

/* ---------- günün kadrosu ---------- */
/* Herkese aynı gün aynı takım, aynı adaylar ve aynı rakip çıkar. Tek hak: ilk maçın sonucu yazılır */
const GUNK = 'lfs-gun', gunNo = () => { const t = new Date(); return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5) - 20809; };
const tohum = t => () => { t = t + 0x6D2B79F5 | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
/* Elle seçilmiş günler: iki tarafı da herkes tanır. Sen bütün zamanların kadrosundan kurarsın, rakip o yılın takımıdır */
const GUNT = 'k:Galatasaray|k:Real Madrid|m:Türkiye|k:Fenerbahçe|k:Milan|m:Brezilya|k:Beşiktaş|k:Barcelona|k:Liverpool|m:Arjantin|k:Trabzonspor|k:Manchester United|m:Fransa|k:Juventus|k:Bayern Münih|m:Hollanda|k:Arsenal|k:Inter|m:İtalya|k:Chelsea|k:Ajax|m:Almanya|k:Borussia Dortmund'.split('|');
const GUNR = 'm:Türkiye:2002|k:Galatasaray:1999|k:Milan:1988|m:Brezilya:2002|k:Barcelona:2010|k:Fenerbahçe:2007|m:Fransa:1998|k:Manchester United:1998|k:Real Madrid:2001|m:Arjantin:1986|k:Beşiktaş:2002|k:Liverpool:2004|m:Hollanda:1988|k:Arsenal:2003|k:Juventus:1996|m:İspanya:2010|k:Chelsea:2004|k:Inter:2009|m:Almanya:2014|k:Porto:2003|k:Trabzonspor:1995|k:Bayern Münih:2000|m:İtalya:2006|k:Ajax:1994|k:Leicester City:2015|m:Yunanistan:2004|k:Borussia Dortmund:2012|m:Danimarka:1992|m:Türkiye:2008|k:Valencia:2000|k:Real Madrid:2016|m:Hırvatistan:1998|k:Atlético Madrid:2013|m:Arjantin:2022|k:Lazio:1999'.split('|');
function gunEl(n) {
  const bul = q => { const [u, a, y] = q.split(':'), t = TAKIM[u].filter(x => x[1] === a).sort((x, z) => !x[3] - !z[3] || z[4] - x[4])[0]; if (!t) return null; if (!y) return [u, t]; const x = takimYil(u, t).filter(z => z.y === +y).sort((z, w) => (/Dünya|Avrupa/.test(w.ad) ? 1 : 0) - (/Dünya|Avrupa/.test(z.ad) ? 1 : 0))[0]; return x ? [t, x] : null; };
  const A = bul(GUNT[n % GUNT.length]); if (!A) return null; for (let i = 0; i < GUNR.length; i++) { const R = bul(GUNR[(n * 11 + 5 + i) % GUNR.length]); if (R && R[0][0] !== A[1][0]) return [...A, R]; } return null;
}
const gunYarim = () => { const y = YARIM.var_('tek'); return y && y.gun === gunNo() ? y : null; };
function gunluk(n = gunNo()) {
  const r = tohum(n * 7919 + 13), sec = L => L[Math.floor(r() * L.length)], tur = r() < .5 ? 'k' : 'm', L = TAKIM[tur].filter(t => tur === 'm' ? t[4] >= 80 : t[3] && t[4] >= 80), t = sec(L.length ? L : TAKIM[tur]), diz = sec(['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '4-1-2-1-2']);
  let R = null, ek = null; for (let i = 0; i < 400 && !R; i++) { const q = sec(TAKIM[tur]), H = q[0] !== t[0] && (tur === 'm' || q[3]) ? takimYil(tur, q) : [], Y = H.filter(x => x.g >= t[4] - 9 && x.g <= t[4] - 3); if (Y.length) R = [q, sec(Y)]; else for (const x of H) { const f = Math.abs(x.g - t[4] + 6); if (!ek || f < ek[2]) ek = [q, x, f]; } }
  R ||= ek && ek.slice(0, 2);   // o güçte rakip çıkmayan günlerde en yakın güçteki takım gelir
  const el = gunEl(n); return el ? { n, tur: el[0], t: el[1], diz, R: el[2] } : { n, tur, t, diz, R };
}
const gunGiris = () => { const yy = gunYarim(); const g = gunluk(), k = oku(GUNK), b = k && k.n === g.n, yr = b && !k.s; return `<div class="pn"><h2>Günün kadrosu</h2><p>Bugün herkes aynı adaylardan ${e(g.t[1])} kuruyor. Rakip: ${e(g.R[0][1])} ${e(g.R[1].ad)}. Tek hakkın var, maç başlayınca harcanır.</p>${yr ? yy ? `<p class="kay1">Bugünkü maçın ${yy.dk}. dakikada ${yy.g.join('-')} durumda bekliyor.</p>` : '<p class="kay1">Bugünkü maçın yarıda kaldı.</p>' : b ? `<p class="kay1">Bugünkü sonucun: <b>${k.s[0]}-${k.s[1]}</b>${k.pen ? `, penaltılar ${k.pen.join('-')}` : ''}, ${k.kz ? 'kazandın' : k.s[0] === k.s[1] && !k.pen ? 'berabere' : 'kaybettin'}${k.seri > 1 ? `, ${k.seri} gün üst üste kazandın` : ''}.</p>` : ''}<div class="kum"><button class="${b && !yr ? '' : 'ana'}" id="gunB">${yy ? 'Kaldığın yerden sür' : b ? 'Yeniden oyna (sayılmaz)' : 'Bugünkü maça başla'}</button>${b && !yr ? '<button class="ana" id="gunP">Sonucu paylaş</button>' : ''}</div></div>`; };
async function gunBasla(hata) {
  const g = gunluk(); try { await havuzYukle(g.t[0]); const h = await yilKadro(g.R[0], g.R[1]); D.iki = false; D.secme = true; Z.o = [{ n: 0, ad: 'Sen', tur: g.tur, t: g.t, diz: g.diz, k: [], hazir: null }, { n: 1, ad: 'Bilgisayar', yz: true, tur: g.tur, t: g.R[0], hazir: h, sabit: true }]; Z.gun = g; await secmeBasla(); } catch (x) { console.error(x); hata('Günün kadrosu yüklenemedi. Yeniden dokun.'); }
}
/* Hak maç başlayınca harcanır: yarıda bırakıp yeniden başlamak sayılmaz */
function gunBasladi() { const g = Z.gun, k = oku(GUNK); if (!g || k && k.n === g.n) return; Z.gunS = 1; yazKayit(GUNK, { n: g.n, s: null, once: k && k.kz && k.n === g.n - 1 ? k.seri : 0 }); }
function gunBitti(m) {
  const g = Z.gun, k = oku(GUNK); if (!g || !Z.gunS || !k || k.n !== g.n || k.s) return; Z.gunS = 0; const s = m.tk.map(t => t.gol), kz = m.kazanan === 0; yazKayit(GUNK, { n: g.n, s, kz, pen: m.penalti ? m.penalti.g : null, seri: kz ? k.once + 1 : 0, ad: m.olay.filter(o => o.tur === 'gol' && o.t === 0).slice(0, 5).map(o => `${o.dk}' ${o.o.ad}${o.kendi ? ' (kendi kalesine)' : ''}`), guc: M.guc(D.tk[0].oyuncular, D.tk[0].ilk, D.tk[0].diz) });
}
function gunPaylas() { const g = gunluk(), k = oku(GUNK); paylas({ ust: `Günün kadrosu ${g.n}`, baslik: k.kz ? 'Bugün kazandım' : k.s[0] === k.s[1] ? 'Bugün yenişemedik' : 'Bugün olmadı', sol: ['Kadromun gücü', Math.round(k.guc)], sag: ['Skor', k.s.join('-')], yazi: `Günün maçı ${g.n}: ${g.t[1]} ile ${g.R[0][1]} ${g.R[1].ad} karşısında ${k.s.join('-')}${k.pen ? `, penaltılar ${k.pen.join('-')}` : ''}. Sıra sende.`, satir: [`${g.t[1]} - ${g.R[0][1]} ${g.R[1].ad}`, k.pen ? `Penaltılar ${k.pen.join('-')}` : '', ...k.ad, k.seri > 1 ? `${k.seri} gün üst üste` : ''].filter(Boolean), renk: forma(g.t[1])[0] }); }

function gunBagla() { const u = m => $('.uyari').textContent = m; $('#gunB').onclick = v => { v.target.disabled = true; if (gunYarim()) return tekDevam(); gunBasla(m => { v.target.disabled = false; u(m); }); }; if ($('#gunP')) $('#gunP').onclick = gunPaylas; }
/* Bağlantıyla gelen: site.../#k=kadro kodu ya da #a=an-gol-gol-kazandı (arkadaşının kırılma anı sonucu). Erken başlayan hâlde sonuna başlangıç dakikası eklenir */
const anKod = (m, q) => `${SITE}#a=${m.id}-${q.tk[0].gol}-${q.tk[1].gol}-${q.kazanan === 0 ? 1 : 0}${m.erken && m.erken.dk === m.dk ? `-${m.dk}` : ''}`;
const kodluGiris = () => {
  const m = location.hash.match(/^#([ka])=(.*)/); if (!m) return false; history.replaceState(null, '', location.pathname); const olmadi = () => mesaj('Bağlantı açılmadı', 'Bağlantı eksik kopyalanmış olabilir. Arkadaşından yeniden göndermesini iste.');
  if (m[1] === 'a') { const [id, a, b, w, dk] = m[2].split('-'), an = kirBul(id, +dk); if (!an) { giris(); olmadi(); return true; } kirMac(an, 0, /^\d{1,2}$/.test(a) && /^\d{1,2}$/.test(b) ? { s: `${+a}-${+b}`, k: w === '1' } : null); return true; }
  giris(); kodOyna(m[2], olmadi); return true; };
