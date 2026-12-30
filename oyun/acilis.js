'use strict';
/* Açılış ekranı: 1986, 51. dakika. Yazılar ve ilk görüntü index.html'dedir (ACL), oyunun kodu beklenmeden görünür.
   Arkasından altı saniyelik sessiz film oynar (Boğaç, 30.12.2026): 10 numara iki rakibi çalımla geçer, vurur, top ağlara gider, tribün ayağa kalkar. Oyunun motorundan alınmadı, açılış için ayrı kurulup çekildi. Kişiler gerçek değildir, bu yüzden figürün yanında ad yazmaz.
   Yavaş bağlantıda ve veri tasarrufunda film inmez, duran kare yavaşça yaklaşır. Hareket azaltma açıksa hiçbir şey kıpırdamaz */
function acilis() {
  const K = oku(KAR), yeni = !tuttugun() && hicYok() && !(oku(MUZE) || []).length; document.title = 'Legend Football Simulator';
  const kim = K ? 2 : yeni ? 0 : 1; let A = $('.acl.ilk'); if (!A || !$(kim > 1 ? '#acd' : '#acb', A) || A.classList.contains('kyt') !== kim > 1) { kok.innerHTML = ACL(DIL.en, kim); A = $('.acl'); } A.classList.remove('ilk'); const L = $('#ack'); $('.acu').innerHTML = surumDugme(); /* Yeni gelen kariyere de tek dokunuşla girer */ if (L) { L.classList.remove('yuk'); L.onclick = () => altMenu('kar'); $('.acu').append(L); } surumBagla(acilis);
  const git = kim ? giris : anSec, B = $('#acb'); B.classList.remove('yuk'); B.onclick = git; if (K) { const C = $('#acd'); C.classList.remove('yuk'); C.onclick = karDevam; $('small', C).textContent = `${K.klp}, ${KY.sezonAd(K.y, K.l)}`; }
  aclSig(A); if (window.ILKB) { const b = window.ILKB; window.ILKB = 0; return b === 'acd' && K ? karDevam() : b === 'ack' ? altMenu('kar') : git(); }
  scrollTo(0, 0); const basla = () => (window.requestIdleCallback || setTimeout)(() => A.isConnected && aclOyna(A)); document.readyState === 'complete' ? basla() : addEventListener('load', basla, { once: true });
}
/* Dar yazı tipi olmayan cihazda başlık sığana kadar küçülür */
function aclSig(A) {
  const h = $('h1', A), s = () => { h.style.fontSize = ''; const en = Math.max(h.scrollWidth, ...[...h.children].map(q => q.scrollWidth)), g = h.clientWidth; if (g && en > g) h.style.fontSize = Math.floor(parseFloat(getComputedStyle(h).fontSize) * g / en) + 'px'; };
  s(); if (window.ResizeObserver) { let w = 0; new ResizeObserver(() => { if (A.isConnected && w !== innerWidth) { w = innerWidth; s(); } }).observe(A); }
}
function aclOyna(A) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const C = navigator.connection || {}, dur = () => A.classList.add('suz'); if (C.saveData || /2g|3g/.test(C.effectiveType || '')) return dur();
  /* Telefon döndürülünce öbür yönün filmiyle baştan başlar */
  const yon = matchMedia('(max-aspect-ratio:1/1)'); yon.addEventListener('change', () => A.isConnected && $('.acl') === A && acilis(), { once: true });
  const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disableRemotePlayback = true; v.tabIndex = -1; v.src = `gorsel/acilis-${yon.matches ? 'tel' : 'pc'}.mp4?v=7`;
  const birak = () => { v.remove(); dur(); }; v.onplaying = () => A.classList.add('oyn'); v.onerror = birak; $('video', A)?.remove(); $('.acz', A).append(v); v.play().catch(birak);
}
kodluGiris() || acilis();
