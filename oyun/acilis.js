'use strict';
/* Açılış ekranı: tarihten altı maç sırayla döner, her karenin tabelası kendi maçınındır. Yazılar, maçlar ve ilk kare index.html'dedir (ACP, ACL), oyunun kodu beklenmeden görünür.
   Kareler gerçekçi fotoğraf gibidir (Boğaç, 30.12.2026: film kötü oldu, resimli hâle dönülsün, tek maç olmasın). Yapay zekâ ile kendi bilgisayarımızda üretildi; kişiler gerçek değildir, bu yüzden figürün yanında ad yazmaz.
   Yavaş bağlantıda ve veri tasarrufunda öbür kareler inmez. Hareket azaltma açıksa hiçbir şey kıpırdamaz */
function acilis() {
  const K = oku(KAR), yeni = !tuttugun() && hicYok() && !(oku(MUZE) || []).length; document.title = 'Legend Football Simulator';
  const kim = K ? 2 : yeni ? 0 : 1; let A = $('.acl.ilk'); if (!A || !$(kim > 1 ? '#acd' : '#acb', A) || A.classList.contains('kyt') !== kim > 1) { kok.innerHTML = ACL(DIL.en, kim); A = $('.acl'); } A.classList.remove('ilk'); const L = $('#ack'); $('.acu').innerHTML = surumDugme(); /* Yeni gelen kariyere de tek dokunuşla girer */ if (L) { L.classList.remove('yuk'); L.onclick = () => altMenu('kar'); } surumBagla(acilis);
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
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; A.classList.add('oyn');
  const C = navigator.connection || {}; if (C.saveData || /2g|3g/.test(C.effectiveType || '')) return;
  const Z = $('.acz', A), M = $('.acm>div', A), U = A.querySelectorAll('.acn u'); let n = ACN;
  /* Sıradaki kare arkada iner, hazır olmadan geçilmez. Eskisi geçiş bitince silinir, ekranda en çok iki kare durur */
  const sonra = async () => {
    const y = (n + 1) % ACP.length, k = document.createElement('div'); k.innerHTML = ACR(y); const p = k.firstChild, g = $('img', p), bek = new Promise(o => setTimeout(o, 5600)); p.classList.add('yn'); p.hidden = true; Z.append(p);
    try { await g.decode(); } catch { p.remove(); n = y; await bek; return A.isConnected && sonra(); }
    await bek; while (document.hidden && A.isConnected) await new Promise(o => setTimeout(o, 500)); if (!A.isConnected) return;
    const e = Z.firstElementChild; p.hidden = false; M.classList.add('gz'); setTimeout(() => { M.innerHTML = ACT(y, DIL.en); M.classList.remove('gz'); U.forEach((u, i) => u.classList.toggle('s', i === y)); }, 420); ACN = n = y; setTimeout(() => { if (e !== p) e.remove(); }, 1300); sonra();
  };
  sonra();
}
kodluGiris() || acilis();
