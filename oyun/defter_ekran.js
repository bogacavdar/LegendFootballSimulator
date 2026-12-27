'use strict';
/* Genç defteri, ezeli rakip ve kariyer albümü ekranları. Kurallar defter.js'te */
const dftGeri = () => merkez(KR.c);

/* ---------- genç defteri ---------- */
/* Oyuncu kartındaki düğme. p: { id, ad, mv, dog, ov } */
const gencDugme = p => { const v = DEFTER.izli(KR, p.id); return KY.dolgu(p.id) || !v && !DEFTER.gencOlur(KR, p.dog) ? '' : `<button data-gnc="${p.id}">${v ? 'Genç defterinden çıkar' : 'Genç defterine ekle'}</button>`; };
function gencBagla(k, p, klp) {
  const b = $('[data-gnc]', k); if (!b) return; b.onclick = () => { if (DEFTER.izli(KR, p.id)) { if (!b.dataset.em) { b.dataset.em = 1; b.textContent = 'Kaydı silinsin mi?'; return; } DEFTER.gencBirak(KR, p.id); } else if (!DEFTER.gencAl(KR, p, klp)) { b.textContent = 'Defterinde 3 genç var, önce birini çıkar'; return; } karKaydet(); b.outerHTML = gencDugme(p); gencBagla(k, p, klp); };
}
async function gencSayfa() {
  const L = KR.gnc || []; DEFTER.gencBak(KR); const ekran = kok.firstElementChild; try { await kartYukle(L.map(x => x.id).filter(i => i > 0 && !KY.dolgu(i))); } catch (h) { console.error(h); } if (kok.firstElementChild !== ekran) return;   // yüklenirken başka ekrana geçildi
  const kart = x => { const k = x.id > 0 ? KC[x.id] : null, R = x.L.map(([y, ov, u]) => ({ y, ov, u, g: DEFTER.gercekGuc(KR, k, y) })), s = R[R.length - 1], c = R.filter(r => r.g).pop(), f = c ? c.ov - c.g : 0, sende = KR.P.some(p => p.id === x.id);
    const soz = x.id < 0 ? 'Gerçekte böyle biri yok, bu hikâye yalnızca senin.' : !c ? 'Gerçekteki gücü bilinmiyor.' : f ? `Gerçekteki hâlinden ${Math.abs(f)} güç ${f > 0 ? 'önde' : 'geride'}.` : 'Gerçekteki hâliyle aynı yerde.';
    return `<section class="pn gnk"><div class="gnu">${formaSvg(...forma(s ? s.u : KR.klp), '')}<div><h2>${e(x.ad)}</h2><p>${mevAd(x.mv, x.id)}, ${yasG(KY.yasi(x.dog, KR.y))} yaşında</p><p class="soluk">${sende ? 'Senin takımında' : s && s.y === KR.y ? `<span>${e(s.u)}</span> forması giyiyor` : 'Bu sezon bilinen liglerde yok'}</p></div>${s ? `<b class="gng">${s.ov}</b>` : ''}</div><p class="gns ${f > 0 ? 'iy_' : f < 0 ? 'kt' : ''}">${soz}</p>
    <table class="tbl gnt"><thead><tr><th>Sezon</th><th>Oyunda</th>${x.id > 0 ? '<th>Gerçekte</th>' : ''}</tr></thead><tbody>${R.slice().reverse().map(r => `<tr><td><b>${KY.sezonAd(r.y, '')}</b><small>${yasG(KY.yasi(x.dog, r.y))} yaş, <span>${e(r.u)}</span></small></td><td><b>${r.ov}</b></td>${x.id > 0 ? `<td>${r.g || '-'}</td>` : ''}</tr>`).join('')}</tbody></table><div class="kum"><button data-gsl="${x.id}">Defterden çıkar</button></div></section>`; };
  kok.innerHTML = `<div class="sar gir dft"><div class="ust"><h1>Genç defterin</h1><button id="g">Geri</button></div><p class="soluk">En çok üç genci izlersin. Sattığın genç de defterinde kalır.</p>${L.map(kart).join('')}${L.length < DEFTER.GENC ? `<div class="pn gnb"><p>${L.length ? 'Defterinde boş yer var.' : 'Defterin boş.'} 21 yaşından büyük olmayan bir oyuncunun kartını aç, "Genç defterine ekle" düğmesine dokun.</p><div class="kum"><button id="gnk">Kadroma bak</button></div></div>` : ''}${KY.kurguMu(KR.y) && L.some(x => x.id > 0) ? '<p class="kck soluk" style="margin-top:12px">Gerçek kayıtlar 2026\'da bitiyor. Sonrası yalnızca senin tarihin.</p>' : ''}</div>`; scrollTo(0, 0); $('#g').onclick = dftGeri; if ($('#gnk')) $('#gnk').onclick = () => { sekme = 'kkad'; masada = false; merkez(KR.c); };
  kok.querySelectorAll('[data-gsl]').forEach(b => b.onclick = () => { if (!b.dataset.em) { b.dataset.em = 1; b.textContent = 'Kaydı silinsin mi?'; return; } DEFTER.gencBirak(KR, +b.dataset.gsl); karKaydet(); gencSayfa(); });
}

/* ---------- ezeli rakip ---------- */
const rakipKart = () => { const r = DEFTER.rakipOku(KR); return r ? `<div class="pn bsn rkb"><p class="soluk"><b>${e(r.ad)}</b>, <span>${e(r.klp)} hocası</span></p><h2 class="tnk">${e(r.s)}</h2><div class="cvp">${r.c.map((x, i) => `<button data-rh="${i}">${x}</button>`).join('')}</div><p class="kck soluk">Cevap vermek zorunda değilsin.</p></div>` : ''; };
function rakipSayfa() {
  const R = KR.rh, E_ = (KR.rhE || []).slice().reverse(), hes = r => `${r.g} galibiyet, ${r.b_} beraberlik, ${r.m} yenilgi`; let ic = '<div class="pn"><p>Henüz bir rakibin yok. Sezon ilerleyince basın seni başka bir hocayla karşılaştırmaya başlar.</p></div>';
  if (R) { const u = DEFTER.nerede(R), n = KR.y - R.b + 1, f = R.g - R.m; ic = `<div class="pn rkk">${formaSvg(...forma(u), '')}<div><h2>${e(R.ad)}</h2><p>${e(u)} hocası</p><p class="soluk">${n > 1 ? `${n} sezondur karşı karşıyasınız` : 'Bu sezon rakip oldunuz'}</p></div></div>
    <div class="hsy rky"><div><b>${R.g}</b><span>sen kazandın</span></div><div><b>${R.b_}</b><span>berabere</span></div><div><b>${R.m}</b><span>o kazandı</span></div></div><p class="rks">${R.g + R.b_ + R.m ? f > 0 ? 'Hesap senden yana.' : f < 0 ? 'Hesap ondan yana.' : 'Hesap eşit.' : 'Daha karşılaşmadınız.'}${R.idd && DEFTER.macKaldi(KR) ? ' Cevabı sahada vereceğini söyledin, bir sonraki maçınızı herkes bekliyor.' : ''}</p>
    ${R.son.length ? `<div class="pn"><h2>Hakkında söyledikleri</h2><ul class="hbr rkl">${R.son.slice().reverse().map(([y, h, s]) => `<li><small class="soluk">${KY.sezonAd(y, '')}, ${h}. hafta</small><br><span class="tnk">${e(s)}</span></li>`).join('')}</ul></div>` : ''}
    ${R.mac.length ? `<div class="pn"><h2>Maçlarınız</h2><ul class="hfm">${R.mac.slice().reverse().map(([y, k, , a, b, ev]) => { const h = a > b ? 'G' : a < b ? 'M' : 'B', r = (R.kl.find(q => q[1] <= y && (q[2] ?? 9999) >= y) || [u])[0]; return `<li><i class="${h}">${h}</i><span><span>${e(r)}</span> <small class="soluk">${KY.sezonAd(y, '')}${k ? `, <span>${e(k)}</span>` : ''}${ev ? '' : ', deplasman'}</small></span><b>${a}-${b}</b></li>`; }).join('')}</ul></div>` : ''}
    ${R.yl.length ? `<div class="pn"><h2>Sezon sonunda</h2><table class="tbl gnt"><thead><tr><th>Sezon</th><th>Sen</th><th>Rakip hoca</th></tr></thead><tbody>${R.yl.slice().reverse().map(([y, k, o, s]) => `<tr><td><b>${KY.sezonAd(y, '')}</b><small>${e(k)}</small></td><td>${s < o ? `<b>${s}.</b>` : `${s}.`}</td><td>${o < s ? `<b>${o}.</b>` : `${o}.`}</td></tr>`).join('')}</tbody></table></div>` : ''}`; }
  kok.innerHTML = `<div class="sar gir dft"><div class="ust"><h1>Ezeli rakibin</h1><button id="g">Geri</button></div>${ic}${E_.length ? `<div class="pn"><h2>Eski rakiplerin</h2><ul class="hbr">${E_.map(r => `<li><b>${e(r.ad)}</b> <span class="soluk">${r.b}-${r.s + 1}, <span>${r.kl.map(q => e(q[0])).join(', ')}</span></span><br><small>${hes(r)}</small></li>`).join('')}</ul></div>` : ''}<p class="kck soluk" style="margin-top:12px">Bu hoca kurgudur, gerçek bir kişi değildir.</p></div>`; scrollTo(0, 0); $('#g').onclick = dftGeri;
}

/* ---------- kariyer albümü ---------- */
const ALBS = { is: 'Yeni iş', al: 'Transfer', sat: 'Satış', v: 'Veda', r: 'Rekor', mil: 'Milli takım', kov: 'Ayrılık', g: 'Gazete' };
const albDer = x => x.sur ? 'sürüyor' : x.son === 'Görevden alındı' ? 'görevden alındın' : x.alt ? `alt ligde ${x.as}. sıra` : `${x.s}. sıra`;
const albKupa = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3c0 5-2 7-5 7.5A6 6 0 0 1 13 15v3h4v3H7v-3h4v-3a6 6 0 0 1-3-2.500C5 12 3 10 3 5h3zM5 7c.2 2 .8 3 2 3.500A12 12 0 0 1 6 7zm14 0h-1a12 12 0 0 1-1 3.500c1.200-.5 1.800-1.500 2-3.500z" fill="#ffd84d"/></svg>';
function albumSayfa() {
  const A = DEFTER.album(KR), kp_ = A.reduce((t, x) => t + x.kup.length, 0), n = A.filter(x => !x.sur).length, kl = new Set(A.map(x => x.klp)).size, R = BASARI.rekorlar(KR);
  kok.innerHTML = `<div class="sar gir dft alb"><div class="ust"><h1>Kariyer albümün</h1><button id="g">Geri</button></div><p>${n ? `${n} sezon${kl > 1 ? `, ${kl} kulüp` : ''}, ${kp_} kupa.` : 'İlk sayfa bu sezonla açılıyor.'}</p><div class="kum"><button class="ana" id="alP">Resim olarak paylaş</button></div>
  ${A.map(x => { const [r1, r2] = forma(x.klp); return `<section class="aly" style="--r:${r1};--r2:${r2}"><header><b>${KY.sezonAd(x.y, x.l)}</b><span>${e(x.klp)}</span><i>${albDer(x)}</i></header>${x.m ? `<article class="gzt gza"><h1>${e(x.m)}</h1>${x.a ? `<p class="spt">${e(x.a)}</p>` : ''}</article>` : ''}${x.kup.length ? `<ul class="alk">${x.kup.map(k => `<li>${albKupa}<b>${e(k)}</b></li>`).join('')}</ul>` : ''}${x.not.length ? `<dl>${x.not.map(([t, m]) => `<dt>${ALBS[t]}</dt><dd>${e(m)}</dd>`).join('')}</dl>` : ''}</section>`; }).join('')}
  ${R.length ? `<div class="pn"><h2>Rekorların</h2><ul class="mali">${R.map(([a, b]) => `<li><span>${a}</span><b>${e(b)}</b></li>`).join('')}</ul></div>` : ''}</div>`; scrollTo(0, 0); $('#g').onclick = dftGeri; $('#alP').onclick = albumPaylas;
}
function albumPaylas() {
  const A = DEFTER.album(KR), B = A.filter(x => !x.sur), L = (B.length ? B : A).slice().reverse(), kp_ = A.reduce((t, x) => t + x.kup.length, 0), kl = [...new Set(L.map(x => x.klp))];
  paylas({ ciz: albumCiz, L, ust: `${L[0].y} - ${KR.y + (A[0].sur ? 0 : 1)}`, baslik: 'Kariyer albümüm', sol: ['Sezon', `${B.length}`], sag: ['Kupa', `${kp_}`], renk: forma(KR.klp)[0], yazi: `Kariyer albümüm: ${B.length} sezon, ${kp_} kupa. ${kl.slice(-3).join(', ')}.` });
}
/* Bütün kariyer tek resimde: her sezon bir satır, uzun kariyerde iki sütun */
function albumCiz(k) {
  const n = k.L.length, iki = n > 16, sat = iki ? Math.ceil(n / 2) : n, ry = iki ? 74 : Math.max(88, Math.min(150, Math.floor(860 / n))), W = 1080, H = Math.max(1350, 470 + sat * ry + 130), c = document.createElement('canvas'), g = c.getContext('2d'), F = 'Bahnschrift,"DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif'; c.width = W; c.height = H;
  const yaz = (m, x, y, b, r, kal, enc) => { let s = b; do { g.font = `${kal} ${s}px ${F}`; s -= 2; } while (g.measureText(m).width > enc && s > 16); g.fillStyle = r; g.fillText(m, x, y, enc); return Math.min(enc, g.measureText(m).width); }, uy = ustyazi(k.renk);
  g.fillStyle = '#07110d'; g.fillRect(0, 0, W, H); g.fillStyle = k.renk; g.fillRect(0, 0, W, 400); g.textBaseline = 'alphabetic'; yaz(k.ust, 70, 110, 44, uy, 400, 940); yaz(buyukYazi(k.baslik, ...k.L.map(x => x.klp)), 70, 238, 116, uy, 700, 940); yaz(`${k.sol[1]} sezon, ${k.sag[1]} kupa`, 70, 336, 58, uy, 700, 940);
  k.L.forEach((x, i) => { const st = iki && i >= sat ? 1 : 0, X = st ? 560 : 70, en = iki ? 450 : 940, y = 440 + (i - st * sat) * ry, [r1, r2] = forma(x.klp), b = iki ? 29 : Math.min(54, Math.round(ry * .4)), orta_ = y + ry / 2 - 6; g.fillStyle = r1; g.fillRect(X, y, 12, ry - 12); g.fillStyle = r2; g.fillRect(X + 12, y, 6, ry - 12);
    const d = x.kup.length ? x.kup.join(', ') : albDer(x), ym = String(x.y).slice(2) + '/' + String(x.y + 1).slice(2); yaz(ym, X + 32, orta_ + b * .36, b, '#adbcb3', 400, iki ? 110 : 150); const kx = X + (iki ? 116 : 52 + b * 2.6); yaz(x.klp, kx, orta_ - 4, b, '#f2f5f0', 700, X + en - kx); yaz(d, kx, orta_ + b * .82, b * .74, x.kup.length ? '#ffd84d' : '#adbcb3', 400, X + en - kx); });
  yaz('Legend Football Simulator', 70, H - 74, 36, '#f2f5f0', 700, 940); yaz(SITE.replace(/^https:..|.oyun.$/g, ''), 70, H - 34, 28, '#adbcb3', 400, 940); return c;
}
/* Kulüp sekmesindeki düğmeler */
const dftDugme = () => { const n = (KR.gnc || []).length; return `<button data-df="alb">Kariyer albümün</button><button data-df="gnc">Genç defterin${n ? ` (${n})` : ''}</button><button data-df="rkp">Ezeli rakibin</button>`; };
const dftBagla = k => k.querySelectorAll('[data-df]').forEach(b => b.onclick = () => ({ alb: albumSayfa, gnc: gencSayfa, rkp: rakipSayfa })[b.dataset.df]());
