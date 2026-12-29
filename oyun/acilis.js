'use strict';
/* Açılış ekranı: 1986, 51. dakika. Yazılar ve ilk görüntü index.html'dedir (ACL), oyunun kodu beklenmeden görünür.
   Üç gerçekçi plan döner: 10 numara koşar, vurur, kaleci uçar (Boğaç, 30.12.2026: motordan çekilen video piksel piksel duruyordu). Planlar yapay zekâ ile kendi bilgisayarımızda üretildi; kişiler gerçek değildir, bu yüzden figürün yanında ad yazmaz.
   Yavaş bağlantıda ve veri tasarrufunda öbür planlar inmez, ilk kare yavaşça yaklaşır. Hareket azaltma açıksa hiçbir şey kıpırdamaz */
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
  /* Telefon döndürülünce picture öbür yönün karesini kendi seçer. İkisi de inmeden dönmeye başlamaz */
  const P = ['vur', 'kal'].map((k, i) => { const p = document.createElement('picture'); p.className = `pl${i + 2}`; p.innerHTML = `<source media="(max-aspect-ratio:1/1)" srcset="gorsel/acilis-${k}-tel.webp?v=6"><img src="gorsel/acilis-${k}-pc.webp?v=6" alt="">`; return p; });
  $('.acz', A).append(...P); Promise.all(P.map(p => { const g = p.lastChild; g.className = 'gel'; return g.decode(); })).then(() => A.classList.add('don'), () => { P.forEach(p => p.remove()); dur(); });
}
kodluGiris() || acilis();
