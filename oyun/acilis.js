'use strict';
/* Açılış ekranı: gerçek turnuva kadroları sahaya dizilir, birkaç saniyede bir takım değişir. */
/* Sahaya gerçekten çıkmış on birler: yarı final ve finaller. Sıra, dizilişteki yer sırasıdır (soldan sağa) */
const EFSANE = [['2002-dunya-kupasi', 'Türkiye', '4-2-3-1', 'Rüştü Reçber,Ergün Penbe,Bülent Korkmaz,Alpay Özalan,Fatih Akyel,Tugay Kerimoğlu,Emre Belözoğlu,Hasan Şaş,Yıldıray Baştürk,Ümit Davala,Hakan Şükür'],
  ['1986-dunya-kupasi', 'Arjantin', '3-5-2', 'Nery Pumpido,Oscar Ruggeri,José Luis Brown,José Luis Cuciuffo,Julio Olarticoechea,Sergio Batista,Héctor Enrique,Jorge Burruchaga,Ricardo Giusti,Diego Maradona,Jorge Valdano'],
  ['2002-dunya-kupasi', 'Brezilya', '3-4-3', 'Marcos,Roque Júnior,Edmílson,Lúcio,Roberto Carlos,Gilberto Silva,Kléberson,Cafu,Rivaldo,Ronaldo,Ronaldinho'],
  ['1988-avrupa-sampiyonasi', 'Hollanda', '4-4-2', 'Hans van Breukelen,Adri van Tiggelen,Ronald Koeman,Frank Rijkaard,Berry van Aerle,Erwin Koeman,Arnold Mühren,Jan Wouters,Gerald Vanenburg,Ruud Gullit,Marco van Basten'],
  ['1998-dunya-kupasi', 'Fransa', '4-1-2-1-2', "Fabien Barthez,Bixente Lizarazu,Marcel Desailly,Frank Leboeuf,Lilian Thuram,Didier Deschamps,Emmanuel Petit,Christian Karembeu,Zinedine Zidane,Youri Djorkaeff,Stéphane Guivarc'h"],
  ['2022-dunya-kupasi', 'Arjantin', '4-3-3', 'Emiliano Martínez,Nicolás Tagliafico,Nicolás Otamendi,Cristian Romero,Nahuel Molina,Enzo Fernández,Alexis Mac Allister,Rodrigo De Paul,Ángel Di María,Julián Alvarez,Lionel Messi'],
  ['1994-dunya-kupasi', 'İtalya', '4-4-2', 'Gianluca Pagliuca,Antonio Benarrivo,Paolo Maldini,Franco Baresi,Roberto Mussi,Roberto Donadoni,Demetrio Albertini,Dino Baggio,Nicola Berti,Roberto Baggio,Daniele Massaro'],
  ['2008-avrupa-sampiyonasi', 'Türkiye', '4-4-2', 'Rüştü Reçber,Hakan Balta,Emre Aşık,Gökhan Zan,Sabri Sarıoğlu,Arda Turan,Mehmet Topal,Hamit Altıntop,Colin Kazim-Richards,Tuncay Şanlı,Nihat Kahveci'],
  ['2014-dunya-kupasi', 'Almanya', '4-2-3-1', 'Manuel Neuer,Benedikt Höwedes,Mats Hummels,Jérôme Boateng,Philipp Lahm,Bastian Schweinsteiger,Christoph Kramer,Mesut Özil,Toni Kroos,Thomas Müller,Miroslav Klose']];
function acilis() {
  const K = oku(KAR); document.title = 'Legend Football Simulator';
  kok.innerHTML = `<main class="acl ${K ? 'kyt' : ''}"><div class="acs" aria-hidden="true"><div class="acz"><div class="acc"><i class="orta"></i><i class="yuv"></i><i class="cz1"></i><i class="cz2"></i><i class="cz3"></i></div>${Array.from({ length: 11 }, () => '<div class="aco"><b></b><span></span></div>').join('')}</div></div>
  <div class="acy"><h1 lang="en"><span>Legend</span> <span>Football</span> <span>Simulator</span></h1><p>1975'ten bugüne gerçek futbolcular. Teknik direktör sensin.</p>
  <div class="kum">${K ? `<button class="ana" id="acd">Kariyerine devam et<small>${e(K.klp)}, ${KY.sezonAd(K.y, K.l)}</small></button>` : ''}<button class="${K ? '' : 'ana'}" id="acb">${K ? 'Ana menü' : 'Başla'}</button></div>${surumDugme()}</div>
  <p class="act" aria-hidden="true"><b></b><span></span></p></main>`;
  const A = $('.acl'), P = [...kok.querySelectorAll('.aco')], T = $('.act'), yer = (q, x, y) => { q.style.left = 13 + y * .74 + '%'; q.style.top = 92 - x + '%'; };
  surumBagla(acilis); $('#acb').onclick = () => K || tuttugun() || !hicYok() || (oku(MUZE) || []).length ? giris() : anSec(); if (K) $('#acd').onclick = karDevam;
  /* Saha başlığın hemen üstünde biter: kaleci yazının altında kalmaz */
  const Y = $('.acy'), H1 = $('h1', Y), /* Dar yazı tipi olmayan cihazda başlık sütununa sığana kadar küçülür */ bas_ = () => { H1.style.fontSize = ''; const st = getComputedStyle(Y), g = Math.min(H1.clientWidth, A.clientWidth - Y.offsetLeft - parseFloat(st.paddingLeft) - Math.max(16, parseFloat(st.paddingRight))), en = Math.max(...[...H1.children].map(q => { q.style.display = 'inline-block'; const v = q.offsetWidth; q.style.display = ''; return v; })); if (g && en > g) H1.style.fontSize = Math.floor(parseFloat(getComputedStyle(H1).fontSize) * g / en * .99) + 'px'; }, ust = () => { bas_(); A.style.setProperty('--ab', Math.round(A.getBoundingClientRect().bottom - $('h1', Y).getBoundingClientRect().top - 2) + 'px'); }; ust(); if (window.ResizeObserver) new ResizeObserver(() => A.isConnected && ust()).observe(Y);
  /* Yan yana iki ad sığmıyorsa önce uzun olanın, yetmezse ikisinin bilinen adı yazılır, son çare yazı küçülür. K_: [oyuncu, dizilişteki yeri, yazısı] */
  let K_ = []; const sig = () => { const W = $('.acz').offsetWidth * .0074, S = P.map(q => q.lastChild); K_.forEach(([, , y], k) => { S[k].textContent = y; S[k].style.fontSize = ''; });
    const dar = (a, b) => Math.abs(K_[a][1].x - K_[b][1].x) < 7 && (S[a].offsetWidth + S[b].offsetWidth) * .54 + 6 > Math.abs(K_[a][1].y - K_[b][1].y) * W;
    K_.forEach((_, a) => K_.forEach((_, b) => { if (b <= a || !dar(a, b)) return; for (const i of S[a].offsetWidth >= S[b].offsetWidth ? [a, b] : [b, a]) if (dar(a, b)) S[i].textContent = M.soy(K_[i][0].ad); for (let f = parseFloat(getComputedStyle(S[a]).fontSize) - 1; f >= 10 && dar(a, b); f--) S[a].style.fontSize = S[b].style.fontSize = f + 'px'; })); };
  if (window.ResizeObserver) new ResizeObserver(() => A.isConnected && sig()).observe($('.acz'));
  P.forEach((q, k) => yer(q, -4, 50 + (k - 5) * 3));   // tünelden çıkarlar
  const diz = n => { const [s, u, dz, ad] = EFSANE[n % EFSANE.length], sonra = () => setTimeout(() => A.isConnected && diz(n + 1), 7500);
    yukle(s).then(() => { if (!A.isConnected) return; A.classList.add('gec');
      setTimeout(() => { if (!A.isConnected) return; const L = KD[s][u].map(M.oyuncu), o = { diz: dz, ilk: ad.split(',').map(a => L.findIndex(f => f.ad === a)) }, r = forma(u)[0];
        M.DIZ[o.diz].forEach((g, k) => { const f = L[o.ilk[k]], q = P[k]; yer(q, g.x, g.y); q.style.transitionDelay = k * 45 + 'ms'; q.firstChild.textContent = f.no; q.firstChild.style.background = r; q.firstChild.style.color = ustyazi(r); const sk = innerWidth < 860 && f.ad.length > 11 && M.DIZ[o.diz].some((v, n) => n !== k && Math.abs(v.x - g.x) < 7 && Math.abs(v.y - g.y) < 26); q.lastChild.textContent = sk ? M.soy(f.ad).split(' ').pop() : (innerWidth < 860 || g.x > 75) && f.ad.length > 11 ? M.soy(f.ad) : f.kisa; });
        K_ = M.DIZ[o.diz].map((g, k) => [L[o.ilk[k]], g, P[k].lastChild.textContent]); sig();
        $('b', T).textContent = u; $('span', T).textContent = DIZIN.find(d => d[0] === s)[1]; A.classList.remove('gec'); }, 350); sonra(); }, sonra); };
  diz(Math.floor(Math.random() * 3)); // ilk üçünden biri: en tanıdık kadrolar
}
kodluGiris() || acilis();
