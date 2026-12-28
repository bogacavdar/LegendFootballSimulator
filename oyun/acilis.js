'use strict';
/* Açılış ekranı: 1986, 51. dakika, top Maradona'da. Yazılar ve ilk görüntü index.html'dedir (ACL), oyunun kodu beklenmeden görünür.
   Sayfa yüklenince aynı kareden başlayan kısa, sessiz görüntü oynar, zaman durur, oyuncular numaralı toplara döner. Görüntülerin hepsi oyunun kendi üç boyutlu motorundan alındı.
   Yavaş bağlantıda ve veri tasarrufunda görüntü inmez, duran kare yavaşça yaklaşır. Hareket azaltma açıksa hiçbir şey kıpırdamaz. */
/* Oyuncular: [takım (0 Arjantin), forma no, ilk karedeki yeri x y, son karedeki yeri x y, kuşbakışındaki yeri x y]. Hepsi karenin yüzdesi, motorun kendi hesabı */
const ACLO = { tel: [[0, 10, 37.1, 52.2, 40.2, 56.8, 46.1, 65.7], [1, 14, 14.6, 57.1, 7.9, 57.2, 40.4, 60.4], [1, 2, 106.9, 57.4, 94.9, 57.2, 53.8, 60.4], [1, 6, 70.1, 59.5, 61.8, 57.6, 46.2, 53.4], [1, 18, 165.9, 59.5, 173.8, 57.6, 60.8, 51.4], [1, 3, -11.5, 60, -25.2, 57.7, 33, 50.6], [1, 17, 268.3, 55.9, 238.6, 57.1, 63.3, 61.6], [1, 4, -112.8, 56.6, -99.7, 57.2, 31.5, 61.7], [1, 1, 83, 61.3, 75.6, 57.9, 47.6, 34], [0, 11, 11.6, 59.3, 23.8, 57.7, 39.3, 45], [0, 7, 279.2, 58, 254.3, 57.6, 72.2, 47.5]],
  pc: [[0, 10, 73.4, 53.1, 69.8, 58.2, 69.9, 76.7], [1, 14, 39.1, 60, 41.8, 59.7, 66.9, 70.4], [1, 2, 80.9, 61.1, 83.6, 59.8, 72.8, 69.6], [1, 6, 54.7, 63.7, 58.4, 61.1, 69.1, 60.5], [1, 18, 97, 64.2, 108.6, 61.3, 77, 57.9], [1, 3, 11.1, 64.2, 11.9, 61.3, 61.7, 56.9], [1, 17, 151.6, 60, 146.6, 59.9, 78.6, 70], [1, 4, -28.5, 58.2, -16.8, 59.6, 61.6, 71.4], [1, 1, 52.4, 66.4, 55.9, 62.3, 68.4, 34.7], [0, 11, 26.9, 63.2, 35.3, 61.6, 64.9, 51.1], [0, 7, 147.1, 62.6, 141, 61.4, 83, 55.4]] };
function acilis() {
  const K = oku(KAR), yeni = !tuttugun() && hicYok() && !(oku(MUZE) || []).length; document.title = 'Legend Football Simulator';
  const kim = K ? 2 : yeni ? 0 : 1; let A = $('.acl.ilk'); if (!A || !$(kim > 1 ? '#acd' : '#acb', A) || A.classList.contains('kyt') !== kim > 1) { kok.innerHTML = ACL(DIL.en, kim); A = $('.acl'); } A.classList.remove('ilk'); $('.acu').innerHTML = surumDugme(); surumBagla(acilis);
  const git = kim ? giris : anSec, B = $('#acb'); B.classList.remove('yuk'); B.onclick = git; if (K) { const C = $('#acd'); C.classList.remove('yuk'); C.onclick = karDevam; $('small', C).textContent = `${K.klp}, ${KY.sezonAd(K.y, K.l)}`; }
  aclSig(A); if (window.ILKB) { const b = window.ILKB; window.ILKB = 0; return b === 'acd' && K ? karDevam() : git(); }
  scrollTo(0, 0); const basla = () => (window.requestIdleCallback || setTimeout)(() => A.isConnected && aclOyna(A)); document.readyState === 'complete' ? basla() : addEventListener('load', basla, { once: true });
}
/* Dar yazı tipi olmayan cihazda başlık sığana kadar küçülür */
function aclSig(A) {
  const h = $('h1', A), s = () => { h.style.fontSize = ''; const en = Math.max(...[...h.children].map(q => q.scrollWidth)), g = h.clientWidth; if (g && en > g) h.style.fontSize = Math.floor(parseFloat(getComputedStyle(h).fontSize) * g / en) + 'px'; };
  s(); if (window.ResizeObserver) { let w = 0; new ResizeObserver(() => { if (A.isConnected && w !== innerWidth) { w = innerWidth; s(); } }).observe(A); }
}
function aclOyna(A) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  /* Telefon döndürülünce öbür yönün görüntüsüyle baştan başlar */
  const yon = matchMedia('(max-aspect-ratio:1/1)'); yon.addEventListener('change', () => A.isConnected && $('.acl') === A && acilis(), { once: true });
  const dik = yon.matches, ad = dik ? 'tel' : 'pc', Z = $('.acz', A), C = navigator.connection || {}, bek = (f, t) => setTimeout(() => A.isConnected && f(), t);
  const kur = k => Z.insertAdjacentHTML('beforeend', `<img class="act" src="gorsel/taktik-${ad}.webp?v=2" alt="">` + ACLO[ad].map(q => `<div class="aco ${q[0] ? '' : 'biz'} ${q[1] === 10 ? 'on' : ''}" style="--a:${q[k]};--b:${q[k + 1]};--c:${q[6]};--d:${q[7]}"><b>${q[1]}</b>${q[1] === 10 ? '<span>Maradona</span>' : ''}</div>`).join(''));
  /* Zaman durur, oyuncuların üstüne numaraları oturur, aynı pozisyon kısaca yukarıdan görünür, sonra sahaya dönülür. Maradona'nın adı (.acn, index.html) ilk kareden beri yanındadır, toplarda numarasının altına geçer */
  const topla = son => { A.classList.add('num'); bek(() => A.classList.add('tak'), 900); bek(() => { son(); A.classList.remove('num', 'tak'); }, 3500); };
  const dur = () => { if ($('.aco', A)) return; kur(2); A.classList.add('suz'); const t = () => bek(() => topla(t), 6500); t(); };
  if (C.saveData || /2g|3g/.test(C.effectiveType || '')) return dur();
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disableRemotePlayback = true; v.src = `gorsel/acilis-${ad}.mp4?v=2`; v.tabIndex = -1;
  const oyna = () => v.play().catch(() => { v.remove(); dur(); });
  v.onplaying = () => { A.classList.add('oyn'); if (!$('.aco', A)) kur(4); }; v.onerror = () => { v.remove(); dur(); };
  v.onended = () => bek(() => topla(() => { A.classList.remove('oyn'); bek(() => { v.currentTime = 0; oyna(); }, 2600); }), 350);
  Z.append(v); oyna();
}
kodluGiris() || acilis();
