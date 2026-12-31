'use strict';
/* Üç dakikalık rehber ve ekranların ilk açılışında bir kez çıkan ipuçları */
const REHBER = [
  ['Takımını seç', 'Kariyerde bir yıl ve bir kulüp seçersin. Kadro, lig, rakipler ve transferler o yılın gerçeğidir. Sen karışmazsan tarih olduğu gibi akar.'],
  ['Maça hazırlan', 'Yardımcın rakibi anlatır ve bir öneri verir, tek dokunuşla uygularsın. İstersen dizilişi ve oyuncuları kendin değiştir: iki oyuncuya sırayla dokun, yer değiştirirler.'],
  ['Maçı yönet', 'Gerideysen hücumcu ol, öndeysen kapan. Hücumcu oyun daha çok pozisyon bulur ama arkanda boşluk kalır. Yorulanı değiştir, devre arasında takımına uygun olanı söyle.'],
  ['Kadronu kur', 'Transfer dönemi yaz ve kış açılır. Paran kadar oyuncu alırsın, maaşları da düşün. Sözleşmesi biten bedelsiz gider, gençler oynadıkça gelişir.'],
  ['Yönetimi memnun et', 'Sezon başında sana bir hedef verilir. Hedefin üstünde kalırsan itibarın büyür, daha büyük kulüplerden ve milli takımdan teklif gelir. Uzun süre altında kalırsan kovulursun.'],
  ['Tarihi değiştir', 'Kulüp sekmesinde gerçekle farkın birikir: gerçekte dördüncü olan takım seninle şampiyon olduysa orada yazar. Kartını arkadaşına gönderebilirsin.'],
];
function rehber() {
  kok.innerHTML = `<div class="sar gir"><div class="ust"><h1>Nasıl oynanır?</h1><button id="g">Geri</button></div><ol class="rhb">${REHBER.map(([a, m]) => `<li><b>${e(a)}</b><p>${e(m)}</p></li>`).join('')}</ol><p class="soluk" style="margin-top:16px">${Object.keys(MVA).map(k => `<span>${MVA[k]}</span> <span>${MAD[k].toLocaleLowerCase('tr')}</span>`).join(', ')}.</p><p style="margin-top:16px">Öğrenmenin en kısa yolu bir maç: Türkiye 2002 kadrosuyla başla, yardımcının önerisini uygula.</p><div class="kum"><button class="ana" id="ilkm">Deneme maçı oyna</button></div></div>`;
  $('#g').onclick = giris; $('#ilkm').onclick = async v => { v.target.disabled = true; D.iki = false; D.secme = false; D.sec = [['2002-dunya-kupasi', 'Türkiye'], ['2002-dunya-kupasi', 'Senegal']].map(([s, u]) => ({ s, u, ad: DIZIN.find(d => d[0] === s)[1] })); await yukle('2002-dunya-kupasi'); hazirla(); taktikEkrani(); }; scrollTo(0, 0);
}
/* İpucu, oyuncu "Tamam" diyene kadar o ekranda durur, sonra bir daha gelmez */
const IPK = 'lfs-ipucu', ipucu = (a, m) => { const G = oku(IPK) || {}; return G[a] ? '' : `<p class="ipc" role="note"><span>${e(m)}</span><button data-ipc="${a}">Tamam</button></p>`; };
document.addEventListener('click', v => { const b = v.target.closest && v.target.closest('[data-ipc]'); if (!b) return; const G = oku(IPK) || {}; G[b.dataset.ipc] = 1; yazKayit(IPK, G); b.parentNode.remove(); });
const KIPUC = { kkad: 'Üstte sahaya çıkacak on birin ve yedeklerin durur, yerlerini buradan değiştirirsin. Alttaki listede bir oyuncuya dokununca kartı açılır: geçmişi, sözleşmesi, satışı ve kiralığı oradadır.', ktra: 'Mevki seçersen o mevkideki kendi oyuncuların da yazar. Teklif verince kulüp hemen cevap verir.', kkup: 'Avrupa ve yerel kupa maçların lig haftalarının arasına kendiliğinden girer.', kmil: 'Milli takımının kadrosunu ve maçlarını burada bulursun.', kkul: 'Gerçek tarihle farkın burada birikir. Tesislere para koyarsan gençler daha çabuk gelişir.' };

/* ---------- beklenmedik hata ---------- */
/* Oyun sessizce takılmaz: oyuncu ne olduğunu ve ne yapacağını görür. Yalnızca programın kendi hataları, bir kez */
let hataG = 0; const hataKutu = h => {
  if (hataG || !(h instanceof TypeError || h instanceof ReferenceError || h instanceof RangeError) || /fetch|import|load failed|network/i.test(h.message)) return; hataG = 1;
  const yz = `Legend Football Simulator ${SURUM[0][0]}\n${String(h.stack || h.message).replace(/https?:\/\/[^\s)]*\//g, '').slice(0, 600)}`;
  kutu(`<h2>Bir şey ters gitti</h2><p>Kaydın duruyor. Sayfayı yenileyip yeniden dene. Yine olursa bu yazıyı kopyalayıp oyunu sana gönderene ilet.</p><pre class="hty"></pre><div class="kum"><button class="ana" id="htY">Sayfayı yenile</button><button id="htK">Yazıyı kopyala</button></div>`, d => { $('.hty', d).textContent = yz; $('#htY', d).onclick = () => location.reload(); $('#htK', d).onclick = v => kopyala(yz, v.target); });
};
addEventListener('error', v => hataKutu(v.error)); addEventListener('unhandledrejection', v => hataKutu(v.reason));

/* ---------- uygulama olarak kurma ve internetsiz oynama ---------- */
let kurIste = null; addEventListener('beforeinstallprompt', v => { v.preventDefault(); kurIste = v; const b = $('#kurB'); if (b) b.hidden = false; });
const kurGiris = () => `<button id="rhbB">Nasıl oynanır?</button><button id="kurB" ${kurIste ? '' : 'hidden'}>Telefona ya da bilgisayara kur</button>`;
const kurBagla = () => { $('#rhbB').onclick = rehber; $('#kurB').onclick = async () => { if (!kurIste) return; kurIste.prompt(); await kurIste.userChoice; kurIste = null; const b = $('#kurB'); if (b) b.hidden = true; }; };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
/* Kariyerin bu ve gelecek yılı arkada indirilir, bağlantı kopsa da sezon devam eder */
let onY = 0; const onIndir = y => { if (onY === y || !navigator.serviceWorker || !navigator.serviceWorker.controller) return; onY = y; setTimeout(async () => { for (const l in LIGLER) for (const q of [y, y + 1]) if (q <= KY.SON && LIGLER[l][q]) await fetch(veriYolu(`sezon/${l}-${q}.js`)).catch(() => {}); }, 8000); };
