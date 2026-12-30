'use strict';
/* Açılış ekranı: tarihten altı maç sırayla döner, her karenin tabelası kendi maçınındır. Yazılar, maçlar ve ilk kare index.html'dedir (ACP, ACL), oyunun kodu beklenmeden görünür.
   Kareler gerçekçi fotoğraf gibidir (Boğaç, 30.12.2026: film kötü oldu, resimli hâle dönülsün, tek maç olmasın). Yapay zekâ ile kendi bilgisayarımızda üretildi; kişiler gerçek değildir, bu yüzden figürün yanında ad yazmaz.
   Yavaş bağlantıda ve veri tasarrufunda öbür kareler inmez. Hareket azaltma açıksa hiçbir şey kıpırdamaz.
   Ekranda tek iş vardır: Başla (Boğaç, 30.12.2026: burada mod düğmesi olmasın, maçlar da hızlı değişsin). Modlar ana menüdedir */
function acilis() {
  document.title = 'Legend Football Simulator'; let A = $('.acl.ilk'); if (!A) { kok.innerHTML = ACL(DIL.en); A = $('.acl'); } A.classList.remove('ilk', 'yuk'); $('.acu').innerHTML = surumDugme(); surumBagla(acilis);
  A.onclick = v => { if (!v.target.closest('.acu')) giris(); }; aclSig(A); if (window.ILKB) { window.ILKB = 0; return giris(); }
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
    const y = (n + 1) % ACP.length, k = document.createElement('div'); k.innerHTML = ACR(y); const p = k.firstChild, g = $('img', p), bek = new Promise(o => setTimeout(o, 2600)); p.classList.add('yn'); p.hidden = true; Z.append(p);
    try { await g.decode(); } catch { p.remove(); n = y; await bek; return A.isConnected && sonra(); }
    await bek; while (document.hidden && A.isConnected) await new Promise(o => setTimeout(o, 500)); if (!A.isConnected) return;
    const e = Z.firstElementChild; p.hidden = false; M.classList.add('gz'); setTimeout(() => { M.innerHTML = ACT(y, DIL.en); M.classList.remove('gz'); U.forEach((u, i) => u.classList.toggle('s', i === y)); }, 180); ACN = n = y; setTimeout(() => { if (e !== p) e.remove(); }, 700); sonra();
  };
  sonra();
}
/* Dil Ayarlar'dan değiştiyse sayfa yenilenince yine Ayarlar açılır */ const aydDon = () => { try { if (!sessionStorage.getItem('lfs-ayd')) return false; sessionStorage.removeItem('lfs-ayd'); } catch { return false; } ayarlar(); return true; };
kodluGiris() || aydDon() || acilis();
