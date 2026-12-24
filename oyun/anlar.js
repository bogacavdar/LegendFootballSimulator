'use strict';
/* Büyük anlar: stat sesi, penaltı serisi, kupa töreni, turnuva kapanışı, tek kartlık anlar, sezon sonu gazetesi */

/* ---------- ses ---------- */
/* Her ses sahada olan bir şeye bağlıdır. Tek düğmeyle kapanır (lfs-ses = 0). Tarayıcı sesi ilk dokunuştan sonra açar */
const SES = (() => {
  let yg = null, cx = null, ana = null, B = {}, dongu = null, dg = null, acik = localStorage.getItem('lfs-ses') !== '0', ev = 0, son = {}; const hazir = {}, calan = []; let ekN = 0; const GOLS = new Set(['gol', 'gol_dep', 'cosku']);
  const kur = () => { if (cx) { if (cx.state === 'suspended') cx.resume().catch(() => {}); return true; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; try { cx = new A(); ana = cx.createGain(); ana.gain.value = .8; ana.connect(cx.destination); } catch { cx = null; return false; } return true; };
  const al = ad => hazir[ad] || (hazir[ad] = fetch(`ses/${ad}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((o, r) => cx.decodeAudioData(b, o, r))).then(b => B[ad] = b).catch(() => { delete hazir[ad]; }));
  const cal = (ad, g = 1, ara = 0, bek = 0) => { if (!acik || !cx) return; const n = performance.now(); if (ara && n - (son[ad] || -1e9) < ara) return; son[ad] = n; const ek = ekN, ol = () => { if (!acik || !B[ad] || ek !== ekN) return; const s = cx.createBufferSource(), k = cx.createGain(); s.buffer = B[ad]; k.gain.value = g; s.connect(k).connect(ana); s.start(cx.currentTime + bek); const q = [s, k, ad, n]; calan.push(q); s.onended = () => { const i = calan.indexOf(q); if (i >= 0) calan.splice(i, 1); }; }; B[ad] ? ol() : al(ad).then(() => performance.now() - n < 900 && ol()); };
  const sev = (v, sn = 1.2) => { if (dg) { dg.gain.cancelScheduledValues(cx.currentTime); dg.gain.setTargetAtTime(v, cx.currentTime, sn / 3); } };
  const sus = () => { if (yg) { const [d, k] = yg; yg = null; k.gain.setTargetAtTime(0, cx.currentTime, .25); setTimeout(() => { try { d.stop(); } catch {} }, 1500); } if (dongu) { sev(0, .8); const d = dongu; dongu = dg = null; setTimeout(() => { try { d.stop(); } catch {} }, 1500); } };
  /* Yağmur: süzülmüş gürültü, dosya gerekmez */
  const yagmur = () => { const n = cx.sampleRate * 3, b = cx.createBuffer(1, n, cx.sampleRate), D = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = p * .86 + w * .14; D[i] = p * .8 + w * .12 + (Math.random() < .0007 ? w * .5 : 0); } for (let i = 0; i < 4000; i++) D[i] = D[i] * i / 4000 + D[n - 4000 + i] * (1 - i / 4000); const d = cx.createBufferSource(), k = cx.createGain(), s = cx.createBiquadFilter(); d.buffer = b; d.loop = true; d.loopEnd = (n - 4000) / cx.sampleRate; s.type = 'highpass'; s.frequency.value = 700; k.gain.value = 0; k.gain.setTargetAtTime(.16, cx.currentTime, .8); d.connect(s).connect(k).connect(ana); d.start(); yg = [d, k]; };
  const basla = mac => { ev = mac.saha; bitir(); if (!acik || !kur()) return; const bu = basla.n = (basla.n || 0) + 1; if (mac.hava && mac.hava.yag) yagmur(); for (const a of ['gol', 'gol_dep', 'ah', 'duduk', 'duduk_son', 'vurus', 'eldiven', 'direk', 'islik', 'cosku']) al(a); al('tribun').then(() => { if (bu !== basla.n || !B.tribun || !acik) return; dongu = cx.createBufferSource(); dongu.buffer = B.tribun; dongu.loop = true; dongu.loopStart = .1; dongu.loopEnd = B.tribun.duration - .1; dg = cx.createGain(); dg.gain.value = 0; dongu.connect(dg).connect(ana); dongu.start(0, .1); sev(.3, 2); }); };
  /* Gol sevinci oyun yeniden başlayınca kısılarak biter, sonraki pozisyona taşmaz */
  const kes = (sec, sn) => { for (const q of calan.filter(sec)) { calan.splice(calan.indexOf(q), 1); const [s, k] = q; try { k.gain.setTargetAtTime(0, cx.currentTime, sn / 3); s.stop(cx.currentTime + sn * 1.6); } catch {} } }, golBit = (sn = .6) => { if (cx) { kes(q => GOLS.has(q[2]), sn); sev(.3, 1.5); } };
  /* Ses ekrana aittir: ekran değişince o ekranın sesi kısılıp susar, yeni ekranın başlattığı ses kalır */
  const ekran = () => { if (cx) { const n = performance.now(); kes(q => n - q[3] > 60, .35); } };
  const bitir = () => { ekN++; if (cx) kes(() => true, .35); basla.n = (basla.n || 0) + 1; sus(); };
  document.addEventListener('visibilitychange', () => { if (cx) document.hidden ? cx.suspend().catch(() => {}) : acik && cx.resume().catch(() => {}); });
  return { kur, cal, basla, bitir, golBit, ekran, heyecan: v => sev(v), get acik() { return acik; }, gol: (t, hizli) => { sev(.75, .3); cal(ev < 0 || ev === t ? 'gol' : 'gol_dep', 1); if (!hizli && (ev < 0 || ev === t)) cal('cosku', .6, 9000, 2.6); },
    degis(mac) { acik = !acik; localStorage.setItem('lfs-ses', acik ? '1' : '0'); if (acik) { if (kur() && mac) basla(mac); } else bitir(); return acik; } };
})();

new MutationObserver(L => { if (L.some(m => [...m.removedNodes].some(n => n.nodeType === 1 && n.matches('.sar, .trn')))) SES.ekran(); }).observe(kok, { childList: true });
/* Kulübün rengi yalnızca masada ve kariyerin maç öncesinde durur, başka ekrana taşmaz */
new MutationObserver(() => { if (kok.classList.contains('kul') && !kok.querySelector(':scope>.krm,:scope>.hzr')) kok.classList.remove('kul'); }).observe(kok, { childList: true });

/* ---------- penaltı serisi ---------- */
/* Atıcıları oyuncu sıralar. Dokundukça sıraya girerler */
const penSirala = (mac, n, ac, bas) => new Promise(ok => {
  const L = mac.pen.S[n], sec = [], [d, kapat] = ac(`<h2>${bas}Penaltılara gidiyoruz</h2><p>İlk beş atıcını sırayla seç. Şutu ve morali yüksek olan daha az kaçırır, yorgunluk da etkiler.</p><div class="liste pns"></div><div class="kum"><button id="py">Yardımcım seçsin</button><button class="ana" id="pt" disabled>Başlat</button></div>`, true);
  const ciz = () => { $('.pns', d).innerHTML = L.map((o, i) => { const s = sec.indexOf(o) + 1; return `<button data-p="${i}" class="${s ? 'secili' : ''}"><i>${s || ''}</i><span><b>${e(o.ad)}</b> <small class="soluk">${o.mv[0]}, moral ${moral(o.mor).toLocaleLowerCase('tr')}, kondisyon ${Math.round(o.kond)}</small></span><span>şut ${Math.round(mac.ef(o, 1))}</span></button>`; }).join(''); $('#pt', d).disabled = sec.length < Math.min(5, L.length); };
  $('.pns', d).onclick = v => { const b = v.target.closest('[data-p]'); if (!b) return; const o = L[+b.dataset.p], i = sec.indexOf(o); i >= 0 ? sec.splice(i, 1) : sec.length < 5 && sec.push(o); ciz(); };
  const bitir = () => { mac.pen.S[n] = [...sec, ...L.filter(o => !sec.includes(o))]; kapat(); ok(); }; $('#py', d).onclick = () => { sec.length = 0; bitir(); }; $('#pt', d).onclick = bitir; ciz();
});
/* Bütün atışlar aynı kaleye yapılır: atan takım değişince saha döner. Atmayanlar orta sahada bekler */
async function penaltiSerisi(mac, { sh, yon, ac, ins, bekle, atla, bittiMi }) {
  if (!atla()) for (const n of ins) await penSirala(mac, n, ac, ins.length > 1 ? `${e(mac.tk[n].ad)}: ` : ''); const kt = document.createElement('div'); kt.className = 'pnl'; $('.skor').after(kt); const ter = sh.ters;
  const ciz = () => { kt.innerHTML = evO([0, 1]).map(t => { const A = mac.pen.L.filter(x => x.t === t), n = Math.max(5, A.length); return `<div><b>${e(mac.tk[t].ad)}</b><span>${Array.from({ length: n }, (_, i) => `<i class="${A[i] ? A[i].ok ? 'g' : 'k' : ''}"></i>`).join('')}</span><b>${mac.pen.g[t]}</b></div>`; }).join(''); }; ciz();
  const diz = (t, o) => { const R = [{}, {}]; for (const q of [0, 1]) { let n = 0; for (const [p, k] of mac.sahadakiler(mac.tk[q])) R[q][p.i] = p === o ? { x: t ? 13 : 87, y: 48.5 } : k === 0 ? q === t ? { x: t ? 19 : 81, y: 9 } : { x: t ? .6 : 99.4, y: 50 } : { x: 50 + (q ? 2.4 : -2.4), y: 26 + n++ * 5 }; } return R; };
  while (!mac.penalti && !bittiMi()) { if (atla()) { mac.penaltilar(); break; } const h = mac.penaltiAt(), t = h.t; h.adim.diz = diz(t, h.o);
    await sh.kes(() => { if (sh.ters !== (t ? !ter : ter)) sh.degis(); sh.yerlestir(h.adim.diz); sh.koy(t ? 10.5 : 89.5, 50); }, mac.tk[t].renk, `${h.no}. penaltı`); if (bittiMi()) return;
    try { await yon.an({ adim: h.adim, onem: 3, t }, true); } catch (x) { console.error(x); } if (bittiMi()) return; ciz(); await bekle(800); }
  if (bittiMi()) return; ciz(); mac.penBitir(); if (!atla()) { const w = mac.kazanan; SES.cal(ins.includes(w) || mac.saha === w ? 'gol' : 'gol_dep', 1); $('.anl').textContent = `${mac.tk[w].ad} penaltılarla kazandı!`; $('.anl').classList.add('gol'); await bekle(2200); }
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
  const S = SZ.istatistik(c), gk = S.enGol(c.sampiyon);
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
/* Masaya düşen haber. KR.gzt: { y, klp, h, a, I, g: ilk görüldüğü hafta }, kapatılana ya da o hafta geçene kadar durur. KR.gzS: [yıl, bu sezon masaya kaç gazete geldi], en çok iki, sezon sonundakiyle üç */
function gazeteKoy(h, a, I) { const n = KR.gzS && KR.gzS[0] === KR.y ? KR.gzS[1] : 0; if (n > 1) return; KR.gzS = [KR.y, n + 1]; DEFTER.albYaz(KR, 'g', h, a); KR.gzt = { y: KR.y, klp: KR.klp, h, a, I: I.filter(Boolean).slice(0, 2) }; }
const gazeteMasa = () => { const x = KR.gzt; return x && x.y === KR.y && x.klp === KR.klp && !KR.kov && !KR.c.bitti && (x.g ??= KR.c.i) === KR.c.i ? gazete(x, 1) : ''; }, gzB = x => KR.l === 'TR' ? x.toLocaleUpperCase('tr') : x.toUpperCase() /* yabancı kulüp adında i, İ olmaz */, gzTablo = h => SZ.tablo(KR.c.takimlar.map((_, i) => i), KR.c.tur.slice(0, h).flatMap(t => t.m));
/* Kupa kazanıldı: manşet finalin skorundan çıkar */
function gazeteKupa(c) {
  if (!c.kar || c.kod === 'mt' || c.sampiyon !== 0 || KR.kov) return; const f = c.tur[c.tur.length - 1].m[0], n = f[0] === 0 ? 0 : 1, s = f[2], a = s[n], b = s[1 - n], r = c.takimlar[f[1 - n]].ad, sn = c.son[0], g = sn && sn.gol[n], M_ = c.tur.flatMap(t => t.m).filter(m => m[2] && (m[0] === 0 || m[1] === 0)), top = k => M_.reduce((q, m) => q + m[2][m[0] === 0 ? k : 1 - k], 0);
  gazeteKoy(s[2] != null ? 'KUPA PENALTILARLA GELDİ' : s[5] ? 'KUPA UZATMADA GELDİ' : a - b > 2 ? `FİNALDE ${a} GOL, BİR KUPA` : a === 1 ? 'TEK GOL KUPAYI GETİRDİ' : `KUPA ${gzB(KR.klp)} MÜZESİNDE`,
    s[2] != null ? `${c.ad} finalinde ${r} ile ${a}-${b} berabere kalındı, penaltılar ${s[2 + n]}-${s[3 - n]} bitti.` : `${c.ad} finali ${r} karşısında ${a}-${b} kazanıldı.`, [g ? `Goller: ${g}` : '', `${KR.klp} kupada ${M_.length} maçta ${top(0)} gol attı, ${top(1) ? `${top(1)} gol yedi` : 'hiç gol yemedi'}.`]);
}
/* Yeni kulüpte ilk gün. Önceki sezonun derecesi, ilk kulüpte takımın yeri yazılır */
function gazeteImza() {
  const g = KR.gecmis[0], c = KR.c, m = SZ.insanMac(c)[0], r = m && c.takimlar[m[0] === 0 ? m[1] : m[0]].ad;
  gazeteKoy(`${gzB(KR.klp)} YENİ HOCASINI BULDU`, !g ? `Yeni teknik direktör, kâğıt üstünde ligin ${KR.bekl}. gücü olan takımı devraldı.` : g.son === 'Görevden alındı' ? `Geçen sezon ${g.klp} ile yolları ayrılan teknik direktör sözleşmeyi imzaladı.` : g.alt ? `Geçen sezon ${g.klp} takımını çalıştıran teknik direktör sözleşmeyi imzaladı.` : g.s === 1 ? `Geçen sezon ${g.klp} ile şampiyon olan teknik direktör sözleşmeyi imzaladı.` : `Geçen sezonu ${g.klp} ile ${g.s}. sırada bitiren teknik direktör sözleşmeyi imzaladı.`, [KR.para > .0005 ? `Transfer için ${KY.para(KR.para, KR.y)} bütçesi var.` : '', r ? `İlk maç ${r} karşısında, ${m[0] === 0 ? 'içeride' : 'deplasmanda'}.` : '']);
}
/* Bu kulüple Avrupa'ya ilk kez gidiliyorsa. İlk sezondaki katılım önceki hocanın işidir, haber olmaz */
function gazeteAvrupa() {
  const x = (KR.kup || []).find(k => k.kod !== 'yk'), G = KR.gecmis.filter(g => g.klp === KR.klp), ev = Object.values(KUPALAR.YK), g = G[0]; if (!x || !g || g.y !== KR.y - 1 || G.some(q => (q.kup || []).some(([a]) => /^(Şampiyon|UEFA|Avrupa)/.test(a) && !ev.includes(a)))) return;
  const m = x.tur[0] && x.tur[0].m.find(m => m[0] === 0 || m[1] === 0), r = m && x.takimlar[m[0] === 0 ? m[1] : m[0]].ad; gazeteKoy(`${gzB(KR.klp)} AVRUPA YOLUNDA`, `${g.s === 1 ? 'Geçen sezonun şampiyonu' : `Geçen sezonu ${g.s}. sırada bitiren takım`} bu yıl ${x.ad} maçlarına çıkıyor.`, [r ? `İlk rakip ${r}.` : '']);
}
/* Kovulma: o güne kadar toplanan puan */
function gazeteKov() {
  const h = KR.kov.h, T = gzTablo(h), n = T.findIndex(x => x.i === 0), x = T[n]; if (!x || !x.o) return ''; const f = x.f.slice(-5), w = f.filter(q => q === 'G').length;
  DEFTER.albYaz(KR, 'g', `${x.o} MAÇTA ${x.p} PUAN YETMEDİ`); return gazete({ h: `${x.o} MAÇTA ${x.p} PUAN YETMEDİ`, a: `${KR.klp} ligde ${n + 1}. sıradaydı, yönetim teknik direktörle yollarını ayırdı.`, I: f.length > 4 && w < 2 ? [w ? 'Son beş maçta tek galibiyet geldi.' : 'Son beş maçta galibiyet gelmedi.'] : [] });
}
function manset(s) {
  const c = KR.c, B = x => x.toLocaleUpperCase('tr'), kup = (KR.gecmis[0].kup || []).filter(x => x[1] === 'Şampiyon').map(x => x[0]), ben = c.takimlar[0], ger = ben.ger, gs = KR.gecmis[0].gsam, gt = gs ? c.takimlar.find(t => t.ad === gs) || { ad: gs } : c.takimlar.find(t => t.ger === 1), S = SZ.istatistik(c), gk = S.enGol(0), T = SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), P2 = T[1], fark = T[0].p - P2.p; let h, a;
  if (s.dustu) { const m = T.find(x => x.i === 0), k = T[s.n - (c.dus ?? KY.dusen(s.n)) - 1], q = k ? k.p - m.p : 0; h = q > 3 ? `${m.p} PUAN KURTARMAYA YETMEDİ` : q > 1 ? `${q} PUAN FARKLA KÜME DÜŞTÜ` : q ? 'TEK PUANLA KÜME DÜŞTÜ' : 'AVERAJLA KÜME DÜŞTÜ'; a = q > 3 ? `${KR.klp} ${s.s}. sırada küme düştü, kurtuluş ${q} puan uzaktaydı.` : `${KR.klp} ligi ${s.s}. sırada bitirdi, ${m.o} maçta ${m.p} puan topladı.`; }
  else if (KR.kov) { h = s.tut ? 'YÖNETİM KARARINI VERDİ' : `${s.s}. SIRA YETMEDİ`; a = `${KR.klp} ligi ${s.s}. sırada bitirdi, teknik direktörle yollar ayrıldı.`; }
  else if (s.s === 1 && kup.length > 1) { h = 'TARİHİN EN BÜYÜK SEZONU'; a = `${KR.klp} ligi de ${kup.join(' ve ')} zaferini de aldı.`; }
  else if (s.s === 1 && kup.length) { h = 'ÇİFTE ZAFER'; a = `Lig şampiyonu ${KR.klp}, ${/Kupası$/.test(kup[0]) ? kup[0] + '\'nı' : kup[0] + ' kupasını'} da müzesine götürdü.`; }
  else if (s.s === 1) { h = ger > 1 && gt ? `KUPAYI ${gzB(gt.ad)} DEĞİL ${gzB(KR.klp)} ALDI` : fark <= 2 ? 'SON NEFESTE ŞAMPİYON' : fark >= 12 ? 'RAKİPSİZ ŞAMPİYON' : `${gzB(KR.klp)} ŞAMPİYON`; a = `En yakın rakip ${c.takimlar[P2.i].ad} ${fark ? `${fark} puan geride kaldı` : 'averajla geçildi'}.`; }
  else if (kup.length) { h = `${B(kup[0])} ${gzB(KR.klp)} MÜZESİNDE`; a = `Ligde ${s.s}. olan takım sezonu kupayla kapattı.`; }
  else if (KR.sat.cik) { const m = T.find(x => x.i === 0); h = `${gzB(KR.klp)} ÜST LİGDE`; a = `${m.o} maçta ${m.p} puan topladılar, şehir sabaha kadar uyumadı.`; }
  else if (s.s === 2) { h = `KUPA ${fark} PUANLA KAÇTI`; a = `${KR.klp} sezonu ${c.takimlar[T[0].i].ad} takımının arkasında bitirdi.`; if (fark < 2) h = fark ? 'KUPA TEK PUANLA KAÇTI' : 'KUPA AVERAJLA KAÇTI'; }
  else if (ger && ger - s.s >= 4) { h = `${gzB(KR.klp)} HERKESİ ŞAŞIRTTI`; a = `Kimse bunu beklemiyordu: ligi ${s.s}. sırada bitirdi.`; }
  else if (!s.tut) { h = 'HAYAL KIRIKLIĞI'; a = `Hedef "${KY.hedefAd(s.hedef, s.n).toLocaleLowerCase('tr')}" idi, takım ${s.s}. oldu.`; }
  else { h = s.s > s.n - 6 ? `${gzB(KR.klp)} LİGDE KALDI` : 'HEDEF TAMAM'; a = `${KR.klp} ligi ${s.s}. sırada bitirdi.`; }
  /* Sezonun hamlesi bedeline göre değil, sahadaki katkısına göre seçilir. Yoksa sezonun en farklı galibiyeti yazılır */
  const hamle = () => { const t = c.takimlar[0], x = KR.islem.filter(x => x.y === KR.y && x.t === 'al').map(x => { const i = t.L.findIndex((o, j) => o[0] === x.ad && !t.d[j].st), d = t.d[i]; return d && d.o >= 10 ? { ad: x.ad, d, k: d.g * 2 + d.a * 1.4 + d.o * .12 + (d.n / d.o - 6.6) * 8 } : null; }).filter(x => x && x.k >= 5).sort((x, y) => y.k - x.k)[0]; return x ? x.d.g > 2 ? `Sezonun hamlesi: ${x.ad} geldi, ligde ${x.d.o} maçta ${x.d.g} gol attı.` : `Sezonun hamlesi: ${x.ad} geldi, ligde ${x.d.o} maçta formayı bırakmadı.` : ''; };
  const macSec = () => { const x = c.tur.flatMap(t => t.m).filter(m => m[2] && (m[0] === 0 || m[1] === 0)).map(m => { const n = m[0] === 0 ? 0 : 1, f = m[2][n] - m[2][1 - n], r = c.takimlar[m[1 - n]]; return { f, r: r.ad, s: `${m[2][n]}-${m[2][1 - n]}`, k: f + r.guc * .08 }; }).filter(x => x.f > 1).sort((x, y) => y.k - x.k)[0]; return x ? `Sezonun maçı: ${x.r} karşısında ${x.s}.` : ''; };
  const I = [gk ? `${gk.ad} ligde ${gk.g} golle takımın en golcüsü oldu.` : '', hamle() || macSec(), gt && gt.ad !== c.takimlar[c.sampiyon].ad ? `Gerçek tarihte şampiyon ${gt.ad} olmuştu.` : ''].filter(Boolean);
  DEFTER.albYaz(KR, 'g', h, a); return gazete({ h, a, I });
}
