'use strict';
/* Haftanın kulübü: herkes aynı hafta aynı kulüple, aynı kadrolar ve aynı fikstürle yarım sezon oynar. Seçim takvim haftasından çıkar, sunucu yoktur.
   Kaydı ayrıdır, kariyere ve lige dokunmaz: lfs-hafta = { n: hafta, l, y, u: seçilen kulüp, c: süren sezon (c.hft: başladığı hafta), s: sonuç } */
const HFK = 'lfs-hafta', haftaNo = () => Math.floor((gunNo() + 20812) / 7) - 2972;   // hafta, oyuncunun kendi takviminde pazartesi başlar
const HFL = ['EN', 'ES', 'IT', 'DE', 'FR'], hfKar = (L, r) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
/* Kadrosunda herkesin kaydı bilinen, kalecisi olan kulüp */
const hfTam = L => { const g = (L || []).filter(o => o[8] > 0 && !KY.dolgu(o[8])); return g.length > 15 && g.length === L.length && g.some(o => o[2].includes('KL')); };
/* Bir hafta Türkiye, bir hafta öteki büyük ligler. Şart tutmazsa sıradaki aday denenir, sıra herkeste aynıdır */
async function haftaSec(n) {
  const r = tohum(n * 104729 + 7); for (let i = 0; i < 60; i++) { const a = r(), b = r(), d = r(), l = n % 2 ? 'TR' : HFL[Math.floor(a * HFL.length)], y = 1975 + Math.floor(b * 51), S = LIGLER[l][y]; if (!S || S.kurgu || Object.keys(S.t).length !== S.n) continue; await ligYukle(`${l}-${y}`); const U = Object.entries(S.t).sort((p, q) => p[1][1] - q[1][1]).map(x => x[0]), u = U[Math.floor(d * U.length)]; if (hfTam(LY[`${l}-${y}`][u])) return { n, l, y, u }; }
  throw Error('haftanın kulübü bulunamadı');
}
/* Bu kadro bu fikstürde kaçıncı olur: takım güçlerinden 400 yarım sezon çekilir. Tohum haftanın numarasıdır ve olasılıklar yuvarlanır, sayı her cihazda aynı çıkar. Yirmişer denemelik parçalarla hesaplanır, telefon takılmaz.
   Sonuç c.bk: ortalama sıra, c.bd: hangi sırada kaç deneme bitti */
function* haftaCek(c) {
  const r = tohum(c.hft * 6151 + 11), n = c.takimlar.length, G = c.takimlar.map(t => t.guc), w = SZ.puanY(c), kum = f => { let q = Math.exp(-KY.BEKG(f)), t = q; return Array.from({ length: 9 }, (_, i) => Math.round((i ? t += q *= KY.BEKG(f) / i : t) * 1e6) / 1e6); }, cek = K => { const u = r(); let k = 0; while (k < 9 && u > K[k]) k++; return k; };
  const F = c.tur.flatMap(t => t.m).map(([a, b]) => { const f = (G[a] - G[b]) * KY.SPK + KY.EVG; return [a, b, kum(f), kum(-f)]; }); const bd = Array(n).fill(0);
  for (let z = 0; z < 400; z++) { const P = Array(n).fill(0); for (const [a, b, A, B] of F) { const x = cek(A), y = cek(B); P[a] += (x > y ? w : x === y ? 1 : 0) + (x - y) * .001; P[b] += (y > x ? w : x === y ? 1 : 0) + (y - x) * .001; } bd[P.filter(p => p > P[0]).length]++; if (z % 20 === 19) yield; }
  c.bd = bd; c.bk = Math.round(bd.reduce((a, x, i) => a + x * (i + 1), 0) / 400);
}
let hfHes = null;   // { c, g }: sezon sürerken arkada ilerleyen hesap
function haftaBek(c) { if (c.bd) return; const g = hfHes && hfHes.c === c ? hfHes.g : haftaCek(c); hfHes = null; while (!g.next().done); }
function haftaArka(c) { if (c.bd || hfHes && hfHes.c === c) return; const h = hfHes = { c, g: haftaCek(c) }, adim = () => { if (hfHes !== h) return; if (h.g.next().done) hfHes = null; else setTimeout(adim, 60); }; setTimeout(adim, 400); }
/* Denemelerin yüzde kaçından iyi: kötü biten denemeler ve aynı sırada bitenlerin yarısı. Hepsi ya da hiçbiri değilse 0 ve 100 yazılmaz */
const haftaYuz = (bd, r) => { const v = (bd.slice(r).reduce((a, x) => a + x, 0) + bd[r - 1] / 2) / 4; return v <= 0 ? 0 : v >= 100 ? 100 : Math.min(99, Math.max(1, Math.round(v))); };
function haftaSonuc(c) {
  const T = SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), k = T.findIndex(x => x.i === 0), x = T[k], gk = SZ.istatistik(c).enGol(0); haftaBek(c); return { r: k + 1, N: T.length, o: x.o, g: x.g, b: x.b, m: x.m, p: x.p, f: x.f.join(''), gk: gk ? [gk.ad, gk.g] : null, ky: c.ky || 0, bk: c.bk, yz: haftaYuz(c.bd, k + 1) };
}
/* Ekrandaki iki cümle: önce sıra, sonra yüzde (ölçü yoksa yardımcının beklediği sıra) */
const haftaYer = (s, g) => [`${s.r}. oldun, ${s.r === g ? 'gerçekte de' : 'gerçekte'} ${g}. bitirmişti.`, s.yz != null ? haftaFark(s, g) : s.bk ? `Yardımcın ${s.bk}. sırayı bekliyordu.` : ''];
/* Tek hak: biten sezonun sonucu yazılır, sezonun kendisi silinir */
function haftaKaydet(c) { const h = oku(HFK) || {}; if (c.bitti) { const [l, y] = [c.lg, c.yl], u = c.takimlar[0].ad; yazKayit(HFK, h.n === c.hft || !h.n ? { n: c.hft, l, y, u, s: haftaSonuc(c) } : { ...h, c: null, sE: { n: c.hft, l, y, u, s: haftaSonuc(c) } }); } else { yazKayit(HFK, { ...h, c }); haftaArka(c); } }
async function haftaKur(h) {
  await ligYukle(`${h.l}-${h.y}`); const S = LIGLER[h.l][h.y], K_ = LY[`${h.l}-${h.y}`], r = tohum(h.n * 7907 + 3), ad = [h.u, ...Object.keys(S.t).filter(u => u !== h.u).sort((a, b) => S.t[a][1] - S.t[b][1])], n = ad.length;
  const c = SZ.ligKur(`${SZ.ligAd(h.l, h.y)} ${szn(h.y, h.l)}`, ad.map((u, i) => SZ.takim({ ad: u, yl: h.y, alt: `Gerçekte ${S.t[u][1]}.`, ger: S.t[u][1], renk: forma(u, h.y)[0], L: K_[u].map(o => [...o.slice(0, 6), u, 0, o[6]]), insan: i ? null : 'Senin takımın' })), n <= 10 ? 2 : false);
  c.tur = SZ.fikstur(hfKar(ad.map((_, i) => i), r), c.cift).map((m, i) => ({ ad: `${i + 1}. hafta`, m })); c.yl = h.y; c.lg = h.l; c.hft = h.n; D.iki = false; kaydet(c); merkez(c);
}
/* ---------- sayfa ---------- */
const haftaAlt = () => { const h = oku(HFK); return h && h.n === haftaNo() && h.u ? h.s ? `${e(h.u)} ile ${h.s.r}. oldun.` : h.c && h.c.hft === h.n ? `${e(h.u)} ile yarım sezonun sürüyor.` : `Bu hafta herkes ${e(h.u)} ile oynuyor.` : 'Herkes aynı kulüple aynı yarım sezonu oynar.'; };
const haftaGiris = () => '<div class="pn hfs"><p>Bu haftanın kulübü geliyor.</p></div>';
async function haftaBagla() {
  const k = $('.hfs'); let h = oku(HFK) || {}; const n = haftaNo(); try { if (h.n !== n) { h = { ...await haftaSec(n), ...(h.c && !h.c.bitti ? { c: h.c } : {}) }; yazKayit(HFK, h); } await ligYukle(`${h.l}-${h.y}`); } catch (x) { console.error(x); if (k.isConnected) { k.innerHTML = '<p>Haftanın kulübü yüklenemedi. Bağlantını kontrol et.</p><div class="kum"><button id="hfy">Yeniden dene</button></div>'; $('#hfy').onclick = haftaBagla; } return; } if (!k.isConnected) return;
  const S = LIGLER[h.l][h.y], N = Object.keys(S.t).length, ger = S.t[h.u][1], sur = h.c && h.c.hft === n, eski = h.c && !sur, s = h.s, mc = N <= 10 ? (N - 1) * 2 : N - 1;
  k.innerHTML = `<div class="hfu">${formaSvg(...forma(h.u, h.y), '')}<div><h2>${e(h.u)}</h2><p>${SZ.ligAd(h.l, h.y)} ${szn(h.y, h.l)}</p>${s ? '' : `<p class="soluk">Gerçekte ${ger}. bitirdi</p>`}</div></div>${s ? `<p class="hfk${s.r < ger ? ' art' : ''}">${haftaYer(s, ger)[0]}</p>${haftaYer(s, ger)[1] ? `<p>${haftaYer(s, ger)[1]}</p>` : ''}<div class="hsy rky"><div><b>${s.p}</b><span>puan</span></div><div><b>${s.g}</b><span>galibiyet</span></div><div><b>${s.m}</b><span>yenilgi</span></div></div><p>Yeni kulüp pazartesi gelir.</p>` : `<p>Bu hafta herkes bu kulüple, aynı kadrolar ve aynı fikstürle oynuyor. ${mc} maç, tek hak. Yeni kulüp pazartesi gelir.</p>${sur ? `<p class="kay1">Sırada: ${h.c.tur[h.c.i].ad}.</p>` : ''}`}<div class="kum">${s ? '<button class="ana" id="hfp">Sonucu paylaş</button>' : `<button class="ana" id="hfb">${sur ? 'Devam et' : 'Yarım sezona başla'}</button>`}${eski ? '<button id="hfe">Geçen haftanınkini bitir</button>' : ''}</div>${eski && !s ? '<p class="kck soluk">Yenisine başlarsan geçen haftanınki silinir.</p>' : ''}${h.sE ? `<p class="kck soluk">Geçen hafta ${e(h.sE.u)} ile ${h.sE.s.r}. oldun.</p>` : ''}`;
  if (s) $('#hfp').onclick = () => haftaPaylas(h); else $('#hfb').onclick = v => { v.target.disabled = true; if (sur) return merkez(h.c); haftaKur(h).catch(x => { console.error(x); v.target.disabled = false; $('.uyari').textContent = 'Kadrolar yüklenemedi. Bağlantını kontrol edip yeniden dokun.'; }); }; if (eski) $('#hfe').onclick = () => merkez(h.c);
}
/* Sonuç yalnızca metin olarak paylaşılır */
/* Sonucun tek cümlesi: aynı kadronun denemelerinin yüzde kaçından iyi (yz). Paylaşılan metinde ve yz'siz eski sonuçta kadronun beklenen sırasıyla aradaki fark, eski sonuçta (bk yok) gerçekteki sırayla. ben: paylaşılan metin */
const haftaFark = ({ r, bk, yz }, g, ben) => { if (yz != null && !ben) return yz === 100 ? 'Aynı kadroyla 400 denemenin hepsinden iyisin.' : !yz ? 'Aynı kadroyla 400 denemenin hepsi senden iyiydi.' : `Aynı kadroyla 400 denemenin %${yz}'${ekYuzde(yz)}n${/[ıu]/.test(ekYuzde(yz)) ? 'dan' : 'den'} iyisin.`; if (bk) return bk === r ? `${ben ? 'Yardımcımın' : 'Yardımcının'} beklediği gibi ${r}. oldu${ben ? 'm' : 'n'}.` : `${ben ? 'Yardımcım' : 'Yardımcın'} bu kadrodan ${bk}. sırayı bekliyordu, ${ben ? 'ben' : 'sen'} ${r}. oldu${ben ? 'm' : 'n'}.`; const b = ben ? `Gerçekte ${g}. olmuştu, benimle ${r}.` : `Gerçekte ${g}., seninle ${r}.`; return r === g ? b : `${b}: ${Math.abs(r - g)} sıra ${r < g ? 'yukarı' : 'aşağı'}`; };
function haftaYazi(h) {
  const s = h.s, ger = LIGLER[h.l][h.y].t[h.u][1], f = [...s.f].map(x => DIL.en ? { G: 'W', B: 'D', M: 'L' }[x] : x).join('').replace(/(.{5})(?=.)/g, '$1 '); return [`Haftanın kulübü ${h.n}: ${h.u}, ${szn(h.y, h.l)}`, haftaFark(s, ger, 1), `${s.o} maçta ${s.p} puan topladım.`, s.gk ? `En golcüm ${s.gk[0]}, ${s.gk[1]} gol.` : '', s.ky == null ? '' : `Kendi yönettiğim maç: ${s.ky}/${s.o}`].filter(Boolean).map(DIL.cev).concat(f, DIL.cev('Sıra sende.') + ' ' + SITE).join('\n');
}
function haftaPaylas(h) {
  const m = haftaYazi(h); kutu(`<h2>Sonucunu paylaş</h2><div class="hfm_">${m.split('\n').map(x => `<p>${e(x)}</p>`).join('')}</div><div class="kum"><button class="ana" id="hsP">Paylaş</button><button id="hsK">Metni kopyala</button><button id="hsW">WhatsApp'a yaz</button>${kapatD}</div>`, (d, kapat) => { $('.kpt', d).onclick = kapat; $('#hsK', d).onclick = v => kopyala(m, v.target); $('#hsW', d).onclick = () => open('https://wa.me/?text=' + encodeURIComponent(m), '_blank', 'noopener'); if (navigator.share) $('#hsP', d).onclick = () => navigator.share({ text: m }).catch(() => {}); else { $('#hsP', d).hidden = true; $('#hsK', d).className = 'ana'; } });
}
const haftaBitti = c => { const h = oku(HFK) || {}; return h.s && h.n === c.hft ? h : h.sE && h.sE.n === c.hft ? h.sE : null; };
