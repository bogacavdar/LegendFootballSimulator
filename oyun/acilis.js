'use strict';
/* Açılış ekranı: gerçek turnuva kadroları sahaya dizilir, birkaç saniyede bir takım değişir. */
const EFSANE = [['2002-dunya-kupasi', 'Türkiye'], ['1986-dunya-kupasi', 'Arjantin'], ['2002-dunya-kupasi', 'Brezilya'], ['1988-avrupa-sampiyonasi', 'Hollanda'], ['1998-dunya-kupasi', 'Fransa'], ['2022-dunya-kupasi', 'Arjantin'], ['1994-dunya-kupasi', 'İtalya'], ['2008-avrupa-sampiyonasi', 'Türkiye'], ['2014-dunya-kupasi', 'Almanya']];
function acilis() {
  const K = oku(KAR); document.title = 'Legend Football Simulator';
  kok.innerHTML = `<main class="acl ${K ? 'kyt' : ''}"><div class="acs" aria-hidden="true"><div class="acz"><div class="acc"><i class="orta"></i><i class="yuv"></i><i class="cz1"></i><i class="cz2"></i><i class="cz3"></i></div>${Array.from({ length: 11 }, () => '<div class="aco"><b></b><span></span></div>').join('')}</div></div>
  <div class="acy"><h1 lang="en"><span>Legend</span> <span>Football</span> <span>Simulator</span></h1><p>1975'ten bugüne gerçek futbolcular. Teknik direktör sensin.</p>
  <div class="kum">${K ? `<button class="ana" id="acd">Kariyerine devam et<small>${e(K.klp)}, ${KY.sezonAd(K.y, K.l)}</small></button>` : ''}<button class="${K ? '' : 'ana'}" id="acb">${K ? 'Ana menü' : 'Başla'}</button></div>${surumDugme()}</div>
  <p class="act" aria-hidden="true"><b></b><span></span></p></main>`;
  const A = $('.acl'), P = [...kok.querySelectorAll('.aco')], T = $('.act'), yer = (q, x, y) => { q.style.left = 13 + y * .74 + '%'; q.style.top = 92 - x + '%'; };
  surumBagla(acilis); $('#acb').onclick = giris; if (K) $('#acd').onclick = karDevam;
  P.forEach((q, k) => yer(q, -4, 50 + (k - 5) * 3));   // tünelden çıkarlar
  const diz = n => { const [s, u] = EFSANE[n % EFSANE.length], sonra = () => setTimeout(() => A.isConnected && diz(n + 1), 7500);
    yukle(s).then(() => { if (!A.isConnected) return; A.classList.add('gec');
      setTimeout(() => { if (!A.isConnected) return; const L = KD[s][u].map(M.oyuncu), o = M.otoDiz(L), r = forma(u)[0];
        M.DIZ[o.diz].forEach((g, k) => { const f = L[o.ilk[k]], q = P[k]; yer(q, g.x, g.y); q.style.transitionDelay = k * 45 + 'ms'; q.firstChild.textContent = f.no; q.firstChild.style.background = r; q.firstChild.style.color = ustyazi(r); q.lastChild.textContent = innerWidth < 860 && f.kisa.length > 12 && f.kisa !== 'Roberto Carlos' ? f.kisa.split(' ').pop() : f.kisa; });
        $('b', T).textContent = u; $('span', T).textContent = DIZIN.find(d => d[0] === s)[1]; A.classList.remove('gec'); }, 350); sonra(); }, sonra); };
  diz(Math.floor(Math.random() * 3)); // ilk üçünden biri: en tanıdık kadrolar
}
acilis();
