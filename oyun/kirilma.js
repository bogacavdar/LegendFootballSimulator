'use strict';
/* ruh: o günün inancı; şutların gol olma şansını büyütür, atılan her golle artar */
/* Kırılma anları: gerçek maçlar, gerçek dakikasında ve gerçek skoruyla başlar. O andan sonrası oyuncunun elinde.
   Kadro: k = lig sezonu, s = turnuva. on: o dakikada sahada olanlar (diziliş sırasıyla), cik: oyundan çıkmış olanlar, kir: kırmızı kart görenler */
const KIR = [
  { id: 'istanbul', ruh: 0.75, ad: 'İstanbul, 2005', alt: 'Şampiyonlar Ligi finali, Atatürk Olimpiyat Stadı', dk: 45, gol: [0, 3], hak: 3, uz: 1, zor: 2,
    oyku: 'Devre arası. Milan 3-0 önde, tribündeki Liverpool taraftarı yine de şarkı söylüyor. Soyunma odasındasın.', ger: 'Gerçekte Liverpool altı dakikada üç gol attı, kupayı penaltılarla aldı.',
    t: [{ ad: 'Liverpool', k: 'EN-2004', diz: '4-2-3-1', on: 'Jerzy Dudek,Djimi Traoré,Sami Hyypiä,Jamie Carragher,Steve Finnan,Xabi Alonso,Steven Gerrard,John Arne Riise,Luis García,Vladimír Šmicer,Milan Baroš', cik: 'Harry Kewell' },
      { ad: 'Milan', k: 'IT-2004', diz: '4-1-2-1-2', on: 'Dida,Paolo Maldini,Jaap Stam,Alessandro Nesta,Cafu,Andrea Pirlo,Clarence Seedorf,Gennaro Gattuso,Kaká,Andriy Şevçenko,Hernán Crespo' }],
    ol: [[1, 'Paolo Maldini', 1], [1, 'Hernán Crespo', 39], [1, 'Hernán Crespo', 44]] },
  { id: 'kopenhag', ruh: 0.1, ad: 'Kopenhag, 2000', alt: 'UEFA Kupası finali, Parken', dk: 93.4, gol: [0, 0], hak: 3, uz: 1, zor: 1,
    oyku: 'Uzatmanın dördüncü dakikası. Hagi az önce kırmızı kart gördü, Galatasaray on kişi. Karşında Henry, Kanu ve Overmars var.', ger: 'Gerçekte Galatasaray on kişi dayandı, kupayı penaltılarla Türkiye\'ye getirdi.',
    t: [{ ad: 'Galatasaray', k: 'TR-1999', diz: '4-4-2', on: 'Cláudio Taffarel,Ergün Penbe,Bülent Korkmaz,Gheorghe Popescu,Carlos Alberto de Oliveira Capone,Hakan Ünsal,Suat Kaya,Ümit Davala,Gheorghe Hagi,Arif Erdem,Hakan Şükür', cik: 'Okan Buruk', kir: 'Gheorghe Hagi' },
      { ad: 'Arsenal', k: 'EN-1999', diz: '4-4-2', on: 'David Seaman,Sylvio Mendes Campos Júnior,Tony Adams,Martin Keown,Lee Dixon,Marc Overmars,Emmanuel Petit,Patrick Vieira,Ray Parlour,Thierry Henry,Nwankwo Kanu', cik: 'Dennis Bergkamp' }], ol: [] },
  { id: 'cenevre', ruh: 1.05, ad: 'Cenevre, 2008', alt: 'Avrupa Şampiyonası, son grup maçı', dk: 62, gol: [0, 2], hak: 3, pen: 1, zor: 2,
    oyku: 'Son yarım saat. Çekya 2-0 önde, kalede Čech var. Kazanan çeyrek finale çıkar, beraberlikte doğrudan penaltılara gidilir.', ger: 'Gerçekte Arda 75\'te, Nihat 87 ve 89\'da attı, Türkiye 3-2 kazandı.',
    t: [{ ad: 'Türkiye', s: '2008-avrupa-sampiyonasi', diz: '4-3-3', on: 'Volkan Demirel,Hakan Balta,Emre Güngör,Servet Çetin,Hamit Altıntop,Mehmet Aurélio,Arda Turan,Sabri Sarıoğlu,Tuncay Şanlı,Nihat Kahveci,Colin Kazim-Richards', cik: 'Semih Şentürk,Mehmet Topal' },
      { ad: 'Çekya', s: '2008-avrupa-sampiyonasi', diz: '4-5-1', on: 'Petr Čech,Marek Jankulovski,David Rozehnal,Tomáš Ujfaluši,Zdeněk Grygera,Jaroslav Plašil,David Jarolím,Tomáš Galásek,Jan Polák,Libor Sionko,Jan Koller', cik: 'Marek Matějovský' }],
    ol: [[1, 'Jan Koller', 34], [1, 'Jaroslav Plašil', 62]] },
  { id: 'viyana', ruh: 1.2, ad: 'Viyana, 2008', alt: 'Avrupa Şampiyonası çeyrek finali', dk: 118.6, gol: [0, 1], hak: 3, uz: 1, zor: 3,
    oyku: 'Uzatmanın bitmesine bir dakika var. Klasnić az önce attı, Hırvatistan kulübesi sahaya döküldü. Son bir topun var.', ger: 'Gerçekte Semih 120+2\'de tavana astı, Türkiye penaltılarla yarı finale çıktı.',
    t: [{ ad: 'Türkiye', s: '2008-avrupa-sampiyonasi', diz: '4-4-2', on: 'Rüştü Reçber,Hakan Balta,Emre Aşık,Gökhan Zan,Sabri Sarıoğlu,Uğur Boral,Hamit Altıntop,Arda Turan,Gökdeniz Karadeniz,Tuncay Şanlı,Semih Şentürk', cik: 'Nihat Kahveci,Colin Kazim-Richards,Mehmet Topal' },
      { ad: 'Hırvatistan', s: '2008-avrupa-sampiyonasi', diz: '4-4-2', on: 'Stipe Pletikosa,Danijel Pranjić,Josip Šimunić,Robert Kovač,Vedran Ćorluka,Ivan Rakitić,Niko Kovač,Luka Modrić,Darijo Srna,Ivan Klasnić,Mladen Petrić', cik: 'Ivica Olić,Niko Kranjčar' }],
    ol: [[1, 'Ivan Klasnić', 119]] },
  { id: 'barselona', ruh: 0.55, ad: 'Barselona, 1999', alt: 'Şampiyonlar Ligi finali, Camp Nou', dk: 67, gol: [0, 1], hak: 3, uz: 1, zor: 1,
    oyku: 'Bayern Münih altıncı dakikadan beri önde. Keane ve Scholes cezalı. Kulübende Sheringham ve Solskjær bekliyor.', ger: 'Gerçekte iki yedek, Sheringham ve Solskjær, uzatma dakikalarında iki gol attı.',
    t: [{ ad: 'Manchester United', k: 'EN-1998', diz: '4-4-2', on: 'Peter Schmeichel,Denis Irwin,Ronny Johnsen,Jaap Stam,Gary Neville,Jesper Blomqvist,Nicky Butt,David Beckham,Ryan Giggs,Dwight Yorke,Andrew Cole', yok: 'Roy Keane,Paul Scholes' },
      { ad: 'Bayern Münih', k: 'DE-1998', diz: '3-4-3', on: 'Oliver Kahn,Samuel Kuffour,Lothar Matthäus,Thomas Linke,Michael Tarnat,Stefan Effenberg,Jens Jeremies,Markus Babbel,Alexander Zickler,Carsten Jancker,Mario Basler', yok: 'Bixente Lizarazu,Élber Giovane' }],
    ol: [[1, 'Mario Basler', 6]] },
  { id: 'manchester', ruh: 0.8, ad: 'Manchester, 2012', alt: 'Premier Lig, son hafta', dk: 80, gol: [1, 2], hak: 3, zor: 1, ev: 1,
    oyku: 'On dakika kaldı. Şampiyonluk için kazanman gerekiyor, on kişilik Queens Park Rangers 2-1 önde. Beraberlik yetmez.', ger: 'Gerçekte Džeko 90+2\'de, Agüero 90+4\'te attı, 44 yıl sonra şampiyonluk geldi.',
    t: [{ ad: 'Manchester City', k: 'EN-2011', diz: '4-4-2', on: 'Joe Hart,Gaël Clichy,Joleon Lescott,Vincent Kompany,Pablo Zabaleta,Samir Nasri,Nigel de Jong,David Silva,Mario Balotelli,Edin Džeko,Sergio Agüero', cik: 'Yaya Touré,Gareth Barry,Carlos Tévez' },
      { ad: 'Queens Park Rangers', k: 'EN-2011', diz: '4-5-1', on: 'Paddy Kenny,Taye Taiwo,Clint Hill,Anton Ferdinand,Nedum Onuoha,Armand Traoré,Joey Barton,Shaun Derry,Jamie Mackie,Shaun Wright-Phillips,Jay Bothroyd', kir: 'Joey Barton' }],
    ol: [[0, 'Pablo Zabaleta', 39], [1, 'Djibril Cissé', 48], [1, 'Jamie Mackie', 66]] },
  { id: 'campnou', ruh: 1.9, ad: 'Camp Nou, 2017', alt: 'Şampiyonlar Ligi son 16, rövanş', dk: 85, gol: [3, 1], hak: 3, uz: 1, zor: 3, ev: 1, ilk: [0, 4],
    oyku: 'İlk maç 4-0 kaybedildi, burada 3-1 öndesin. Deplasman golü yüzünden üç gol daha lazım, beş dakika var.', ger: 'Gerçekte Neymar 88 ve 90+1\'de, Sergi Roberto 90+5\'te attı: 6-1.',
    t: [{ ad: 'Barcelona', k: 'ES-2016', diz: '3-4-3', on: 'Marc-André ter Stegen,Samuel Umtiti,Gerard Piqué,Javier Mascherano,Arda Turan,Sergio Busquets,André Gomes,Sergi Roberto,Neymar,Luis Suárez,Lionel Messi', cik: 'Ivan Rakitić,Andrés Iniesta,Rafael Alcântara' },
      { ad: 'Paris Saint-Germain', k: 'FR-2016', diz: '4-3-3', on: 'Kevin Trapp,Layvin Kurzawa,Thiago Emiliano da Silva,Marcos Aoás Corrêa,Thomas Meunier,Adrien Rabiot,Marco Verratti,Blaise Matuidi,Ángel Di María,Edinson Cavani,Serge Aurier', cik: 'Lucas Moura,Julian Draxler' }],
    ol: [[0, 'Luis Suárez', 3], [1, 'Layvin Kurzawa', 40, 'kendi kalesine attı'], [0, 'Lionel Messi', 50, 'penaltı'], [1, 'Edinson Cavani', 62]] },
];
const KIRK = 'lfs-kirilma', kirSkor = (m, s = m.gol) => `${s[0]}-${s[1]}`, kirDk = m => m.dk === 45 ? 'Devre arası' : `${Math.floor(m.dk) + 1}. dakika`;
const ZORLUK = ['', 'Zor', 'Çok zor', 'Neredeyse imkânsız'];
const kirGiris = () => { const K = oku(KIRK) || {}, n = KIR.filter(m => K[m.id] && K[m.id].b).length; return `<div class="pn"><h2>Kırılma anları</h2><p>İstanbul 2005, devre arası, 3-0 gerideyiz. Gerçek maçlara gerçek dakikasında gir, gerisini sen yaz.</p>${n ? `<p class="kay1">${KIR.length} maçın ${n} tanesini çevirdin.</p>` : ''}<div class="kum"><button id="kirB">Maçını seç</button></div></div>`; };
function kirilma() {
  if (iptal) { iptal(); iptal = null; } D.sz = null; const K = oku(KIRK) || {};
  kok.innerHTML = `<div class="sar gir"><div class="ust"><h1>Kırılma anları</h1><button id="g">Geri</button></div><div class="kir">${KIR.map((m, i) => { const k = K[m.id]; return `<button data-i="${i}" class="${k && k.b ? 'ok' : ''}"><span class="ks"><b>${kirSkor(m)}</b><small>${kirDk(m)}</small></span><span><b>${e(m.ad)}</b><small>${e(m.t[0].ad)} - ${e(m.t[1].ad)}</small><small>${ZORLUK[m.zor]}${k ? k.b ? `, ${k.b}. denemede çevirdin` : `, ${k.d} kez denedin` : ''}</small></span></button>`; }).join('')}</div></div>`;
  $('#g').onclick = giris; kok.querySelectorAll('[data-i]').forEach(b => b.onclick = () => kirMac(KIR[+b.dataset.i])); scrollTo(0, 0);
}
function kirMac(m) {
  kok.innerHTML = `<div class="sar gir"><p class="soluk">${e(m.alt)}</p><h1>${e(m.ad)}</h1><div class="pn sonuc kirs"><h2>${e(m.t[0].ad)} - ${e(m.t[1].ad)}</h2><b>${kirSkor(m)}</b><p>${kirDk(m)}</p></div><div class="pn"><p>${e(m.oyku)}</p><p class="soluk">${e(m.ger)}</p><p>${e(m.t[0].ad)} senin. Kadro, yedekler ve kalan değişiklik hakkı o günkü gibi. O günün havası da öyle: takımın her zamankinden inançlı, attığın her gol bu inancı büyütür.</p></div><p class="uyari" role="alert"></p><div class="kum"><button id="g">Geri</button><button class="ana" id="bas">Sahaya çık</button></div></div>`;
  $('#g').onclick = kirilma; $('#bas').onclick = async () => { const b = $('#bas'); b.disabled = true; try { await kirKur(m); } catch (h) { console.error(h); b.disabled = false; $('.uyari').textContent = 'Kadrolar yüklenemedi. Bağlantını kontrol edip yeniden dokun.'; return; } macEkrani(); }; scrollTo(0, 0);
}
async function kirKur(m) {
  const ay = s => (s || '').split(',').filter(Boolean), H = await Promise.all(m.t.map(t => yilKadro([0, t.ad], { ...t, y: +(t.k || t.s).match(/\d{4}/)[0] }))), R = renkAyar(m.t.map(t => t.ad));
  D.iki = false; D.secme = false; D.tk = m.t.map((t, n) => { const L = H[n].L.map(M.oyuncu); return { ad: t.ad, tur: n ? 'Bilgisayar' : 'Senin takımın', yil: '', renk: R[n], oyuncular: L, diz: t.diz, ilk: ay(t.on).map(a => L.findIndex(p => p.ad === a)), anlayis: n && m.gol[1] > m.gol[0] ? -1 : 0, pas: 1, pres: 1, sert: 1 }; });
  D.sz = { hava: { gece: m.id !== 'manchester', yag: false }, yazi: m.ad + '.', kural: { hak: m.hak, saha: m.ev ? 0 : -1, uzatma: !!m.uz, ...(m.ilk ? { ilk: m.ilk, dis: true, ev: 0 } : {}), durum: { ruh: m.ruh, dk: m.dk, gol: m.gol, ol: m.ol, pen: m.pen, tk: m.t.map(t => ({ cik: ay(t.cik), kir: ay(t.kir), yok: ay(t.yok) })) } },
    geri: () => kirMac(m), taktik() {}, not: m.ilk ? 'İlk maç 4-0 bitti. Tur için 6-1 gerekiyor.' : '', devam: kirilma,
    bitti: q => { const K = oku(KIRK) || {}, k = K[m.id] || (K[m.id] = { d: 0, b: 0 }); if (!k.b) { k.d++; if (q.kazanan === 0) k.b = k.d; } yazKayit(KIRK, K); },
    sonNot: q => q.kazanan === 0 ? `Başardın. ${m.ger}` : `Bu kez olmadı. ${m.ger}`,
    ekBtn: 'Paylaş', ekYap: q => paylas({ ust: m.ad, baslik: q.kazanan === 0 ? 'Tarihi ben yazdım' : 'Tarihe yetişemedim', sol: [kirDk(m), kirSkor(m)], sag: ['Maç sonu', `${q.tk[0].gol}-${q.tk[1].gol}`], satir: [`${m.t[0].ad} - ${m.t[1].ad}`, q.penalti ? `Penaltılar ${q.penalti.g.join('-')}` : '', ...q.olay.filter(o => o.tur === 'gol' && o.t === 0 && !m.ol.some(z => z[1] === o.o.ad && '' + z[2] === o.dk)).slice(0, 5).map(o => `${o.dk}' ${o.o.ad}`)].filter(Boolean), renk: D.tk[0].renk }) };
}
