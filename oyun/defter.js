'use strict';
/* Kariyerin üç defteri. Hepsi kayıtta küçük yer tutar, eski kayıtta yoksa kendiliğinden kurulur.
   Genç defteri: K.gnc = [{ id, ad, mv, dog, b: takibe alındığı yıl, L: [[yıl, güç, kulüp]] }], en çok üç genç. Gerçekteki gücü kayda yazılmaz, ekranda kart verisinden ve yalnızca oynanan yıla kadar okunur.
   Ezeli rakip: K.rh = { ad, ul, b: başladığı yıl, kl: [[kulüp, ilk, son]], g, b_, m, mac: [[yıl, yarışma, tur, bizim, onun, evde mi]], yl: [[yıl, kulüp, onun sırası, bizim sıramız]], t: hava (-2 dost, 2 kavgalı), sz: { h, y, k, s, c }, son: söylenen sözler, kul: söylenmiş cümleler } ; K.rhE: eskiler. Hoca da adı da kurgudur.
   Albüm: K.alb = [[yıl, tür, yazı, alt yazı]]. Türler: g gazete manşeti, v veda, r rekor. Kupalar, transferler ve görev değişiklikleri zaten kayıttadır, buraya yazılmaz */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), zar = KY.zar;

/* ---------- genç defteri ---------- */
const GENC = 3, GYAS = 22;   // oyunun içinde yaş sezonun bittiği yıla göredir, ekranda 21 yazar
const gencOlur = (K, dog) => KY.yasi(dog, K.y) <= GYAS, izli = (K, id) => (K.gnc || []).find(x => x.id === id) || null;
const satirYaz = (x, y, ov, klp) => { const s = x.L[x.L.length - 1]; if (s && s[0] === y) { s[1] = ov; s[2] = klp; } else { x.L.push([y, ov, klp]); if (x.L.length > 16) x.L.shift(); } };
/* p: { id, ad, mv, dog, ov }, klp: şu anki kulübü */
function gencAl(K, p, klp) { const L = K.gnc ||= []; if (izli(K, p.id) || L.length >= GENC) return false; const x = { id: p.id, ad: p.ad, mv: p.mv[0], dog: p.dog, b: K.y, L: [] }; satirYaz(x, K.y, p.ov, klp || ''); L.push(x); return true; }
const gencBirak = (K, id) => { K.gnc = (K.gnc || []).filter(x => x.id !== id); };
/* Oyuncu şu an nerede: [güç, kulüp]. W yoksa yalnızca kendi kadron ve sattıkların bilinir */
function gencYer(K, id, W) {
  const p = K.P.find(q => q.id === id); if (p) return [p.ov, K.klp]; const k = (K.kira || []).find(q => q.p.id === id); if (k) return [k.p.ov, k.u]; const d = K.dis && K.dis[id];
  if (W) for (const l in W) for (const u in W[l]) { const o = W[l][u].find(q => q[8] === id); if (o) return [o[4], u]; }
  return d ? [d.kart ? KY.kartP(d.kart, K.y)[0] : d.ov, d.klp] : null;
}
function gencBak(K, V) { if (!(K.gnc || []).length) return; const W = V ? KY.dunya(K, V) : null; for (const x of K.gnc) { const s = gencYer(K, x.id, W); if (s) satirYaz(x, K.y, s[0], s[1]); } }
/* Gerçekte o sezonki gücü. k: kart verisi. 0: henüz ya da artık oynamıyordu, null: bilinmiyor. Oyunda yaşanmamış yıl sorulmaz */
function gercekGuc(K, k, y) { if (!k || y > K.y || KY.kurguMu(y)) return null; const n = y + 1 - k[0]; return n < 0 || n > k.length - 2 ? 0 : KY.kartP(k, y)[0]; }

/* ---------- ezeli rakip ---------- */
const EN = 5, ARA = 3, ulke = l => S.LIGA[l][1], sec_ = (L, ...a) => L[Math.floor(zar(...a) * L.length)];
const nerede = R => R.kl[R.kl.length - 1][0], tk = (K, u) => K.c.takimlar.findIndex((t, i) => i && t.ad === u);
/* Kurgusal hoca adları: hiçbir birleşimi oyundaki gerçek bir hocanın ya da oyuncunun adı değildir, soyadlar da gerçek hocalarda yoktur. [adlar, soyadlar] */
const HAD = {
  'Türkiye': ['Adem,Ziya,Zafer,Orhan,Onur,Volkan,Cenk,Metin,Serhat,Tolga,Ümit,Hakan', 'Gümüşdere,Uzel,Çakmak,Ocak,Bayar,Yardımcı,Aksöz,İpek,İncedemir,Güner,Kulbilge,Sinecek,Çukur,Nukan'],
  'İngiltere': ['Terry,Dominic,Gary,Nigel,Kieran,Conor,Stuart,Ray,Mick,Lee,Jordan,Gareth', 'Jenkinson,Flanagan,Kirkland,Ruddy,Redmond,Shawcross,Knight,Godfrey,Cresswell,Nketiah,Colwill,Sterland,Hinchcliffe,Chambers'],
  'İspanya': ['Quique,Dani,Paco,Agustín,Luis,Andrés,Ignacio,Mikel,Sergio,Manuel,Pablo,Enrique', 'Sotelo,Guayre,Oubiña,Lago,Campaña,Pozo,Téllez,Capel,Etxeita,Vales,Bernal,Etxebarria,Fresneda,Imaz'],
  'İtalya': ['Giacomo,Ciro,Gaetano,Riccardo,Federico,Andrea,Domenico,Aldo,Tommaso,Alessandro,Luigi,Cristiano', 'Mariotti,Fanesi,Fini,Dagasso,Corti,Terlizzi,Fortini,Baselli,Lipani,Statuto,Camarda,Maini,Brescianini,Miretti'],
  'Almanya': ['Jonathan,Mario,Holger,Jörg,Benjamin,Wolfgang,Herbert,Felix,Frank,Helmut,Jan,Jens', 'Jeltsch,Sinkiewicz,Trinks,Scherhant,Hertzsch,Reinartz,Janelt,Haber,Holtby,Pflipsen,Heldt,Träsch,Ouédraogo,Hochstätter'],
  'Fransa': ['Georges,Laurent,Éric,Christian,Alain,François,Ludovic,Franck,Pascal,Olivier,Patrice,Steve', 'Kakou,Appriou,Dedebant,Quintin,Vincensini,Lossec,Latouchent,Citony,Sabin,Grondin,Beaumont,Carole,Longue,Poggi'],
  'Hollanda': ['Adick,Erik,André,Luciano,Andries,Michael,Joey,Hans,Rob,Adam,Wim,Theo', 'Wentzel,Koenders,Denneboom,Hofs,Brama,Marcellis,Vormer,Velthuizen,Roefs,Zechiël,Reuser,Opdam,Hendrix,Tiendalli'],
  'Portekiz': ['Joaquim,Ariza,Carlos,Custódio,César,Nuno,Danny,Agostinho,Cristiano,Delfim,Francisco,Hugo', 'Moinhos,Vale,Velho,Godinho,Palhares,Bandeirinha,Plácido,Mercês,Baio,Taira,Pesqueira,Espinha,Sereno,Paris'],
  'Belçika': ['Jean,Johan,David,Maarten,Killian,Walter,Nathan,Guy,Sven,Kevin,René,Pascal', 'Schollen,Peersman,Foguenne,Hofmans,Collen,Legear,Cavens,Beheydt,Heynen,Bettagno,Blondel,Tanghe,Mulemo,Swerts'],
  'İskoçya': ['Allan,George,Tommy,Eamonn,Charlie,Alex,Robbie,Matt,Bobby,Willie,Billy,Liam', 'McGeouch,Wilkie,Rhodes,Galloway,Kingsley,McNaughton,Bryson,Irving,Cooke,Clarkson,McCrorie,Greer,Nisbet,McNiven'],
  'Yunanistan': ['Grigoris,Ilias,Sakis,Apostolos,Anestis,Achilleas,Theodoros,Thanasis,Markos,Stavros,Alexis,Stratos', 'Chatzizisis,Intzoglou,Kotsiras,Tsiftsis,Leontiou,Gioukoudis,Deligiannis,Zaradoukas,Mirtsekis,Ntoi,Durmishaj,Vaitsis,Kapouranis,Chiotis'],
  'İsviçre': ['Fabio,Alexander,Alexandre,Urs,Stephan,Sascha,Christoph,Marc,Adrian,Claude,Admir,Fabian', 'Heer,Dietlin,Lubamba,Jaquet,Bernaschina,Rietmann,Wittwer,Gartenmann,Rutschmann,Stohler,Borer,Barmettler,Matthey,Halter'],
  'Avusturya': ['Reinhold,Christopher,Gerhard,Peter,Jürgen,Johann,Paul,Josef,Florian,Erwin,Roland,Karl', 'Kobleder,Leitert,Walzer,Lukse,Salmutter,Strebinger,Mörz,Arzberger,Gretschnig,Hieblinger,Gspurning,Türmer,Schnegg,Ortlechner'],
  'İsveç': ['Viktor,Adam,Jesper,Gustaf,Michael,Christoffer,Victor,Anton,Samuel,Magnus,Simon,Benjamin', 'Zätterström,Rönningberg,Anttonen,Lundén,Thylander,Mårtensson,Rahmberg,Dagerstål,Truedsson,Evesson,Dahlberg,Brorsson,Irandust,Efraimsson'],
  'Norveç': ['Christer,Henrik,Henning,Roger,Daniel,Frank,Arne,Hans,Fredrik,Alexander,Jonas,Stein', 'Drage,Øren,Bjørtuft,Tunheim,Høie,Skjønsberg,Danielsen,Ulfstein,Klepp,Ludvigsen,Engerbakk,Riisnæs,Kjølø,Husby'],
  'Danimarka': ['Klaus,Mogens,Kim,Jens,Torben,Jan,Oliver,Christian,Tommy,Ole,Adam,Flemming', 'Albek,Erfurt,Randrup,Bernburg,Høegh,Borring,Kaus,Fredgaard,Kadrii,Birkedal,Juelsgård,Røll,Kirkeskov,Sviatchenko'],
  'Polonya': ['Przemysław,Jakub,Jerzy,Marek,Bartosz,Damian,Sławomir,Włodzimierz,Sebastian,Ryszard,Roman,Waldemar', 'Modelski,Piechniak,Magdoń,Cetnarski,Bledzewski,Lisowski,Szwed,Marczuk,Piechna,Stencel,Tuszynskı,Kaliszan,Cierzniak,Masłowski'],
  'Çekya': ['Aleš,Alex,Pavel,Milan,Erich,Bořek,Zdeněk,Petr,Jakub,Radoslav,Edvard,Roman', 'Simerský,Sláma,Chramosta,Houska,Jedlička,Cedidla,Grigar,Hovorka,Zahustel,Chaluš,Budínský,Droppa,Kaša,Ladra'],
  'Romanya': ['Alin,Costel,Petre,Dennis,Cristian,Ovidiu,Ianis,Vlad,Florin,Constantin,Vasile,Romulus', 'Bozeșan,Corbu,Zotincă,Nicoară,Leahu,Trofin,Sburlea,Răduț,Mutică,Cioloboc,Tameș,Goanță,Galamaz,Crețu'],
  'Sırbistan': ['Slobodan,Alen,Ognjen,Filip,Luka,Branislav,Danijel,Aleksa,Danko,Boško,Budimir,Dimitrije', 'Vitorović,Jevremović,Milikić,Klisura,Beljić,Vukadinović,Đenić,Davidov,Nišić,Poletanović,Gordić,Sukačev,Rosić,Vulićević'],
  'Hırvatistan': ['Saša,Anthony,Marijan,Robert,Stjepan,Miroslav,Željko,Goran,Ardian,Dominik,Darko,Bojan', 'Matas,Romić,Linić,Prskalo,Perošević,Ješe,Marčić,Sabolčki,Ježina,Pavličević,Miloš,Bulat,Hrman,Turina'],
  'Rusya': ['Alexei,Arsen,Arseniy,Gennady,Ruslan,Andrey,Marat,Roman,Denis,Vyaçeslav,Kirill,Bahva', 'Burmistrov,Shipitsin,Balyaikin,Golyshev,Bendz,Latyshonok,Stotsky,Makarchuk,Rykov,Khozin,Olenikov,Sheshukov,Sorokin,Dyupin'],
  'Ukrayna': ['Yevhen,Ivan,Andrei,Aleksandr,Ruslan,Oleksiy,Anton,Akhrik,Borys,Heorhiy,Vladyslav,Oleh', 'Ksyonz,Putivtsev,Bohdanov,Pylyavskyi,Musin,Kozhanov,Matyukhin,Kulakov,Polyovyi,Veleten,Volosyanko,Perkhun,Hrytsay,Lysytskyi'],
  'Brezilya': ['Igor,Argélico,Marcelo,David,Bruno,Jorge,Fernando,Andreas,Juninho,Alessandro,Gilberto,Ricardo', 'Benedito,Zilles,Morisco,Pastor,Isidoro,Felão,Scheidt,Bidon,Scarpa,Gabiru,Germano,Manoel,Maravilha,Dracena'],
  'Suudi Arabistan': ['Mustafa,Abdulaziz,Salih,Rashed,Abdullah,Eymen,Halid,Yahya,Abdulrahman,Suud,Hamza,Saleh', 'Rishani,Hazzazi,Awagi,Abousaban,Assiri,Derviş,Sharahili,Alolayan,Masoud,Halil,Mendash,Şerahili,Marran,Bakshween'] };
/* Bizim güce yakın bir kulüp: başa baş oynanacak rakip */
function kulupSec(K, R) { const c = K.c, b = c.takimlar[0].guc, e = R && nerede(R), A = c.takimlar.slice(1).filter(t => t.ad !== e).map(t => [t.ad, Math.abs(t.guc - b) - (KY.derbi(K.klp, t.ad) ? 4 : 0)]).sort((x, y) => x[1] - y[1]).slice(0, 5); return A.length ? sec_(A, K.klp, K.y, K.kg, 'rkl')[0] : null; }
function rakipSec(K) {
  const ul = ulke(K.l), Q = HAD[ul], klp = kulupSec(K, null); if (!Q || !klp) return; const [A, B] = Q.map(x => x.split(',')), yok = new Set([...(K.rhE || []).map(x => x.ad), ...K.P.map(p => p.ad)]); let ad = '';
  for (let i = 0; i < 20 && (!ad || yok.has(ad)); i++) ad = `${sec_(A, K.kg, K.y, i, 'ra')} ${sec_(B, K.kg, K.y, i, 'rs')}`;
  K.rh = { ad, ul, b: K.y, kl: [[klp, K.y, null]], g: 0, b_: 0, m: 0, mac: [], yl: [], t: 0, sz: null, son: [], kul: [], hs: -9, n: 0 };
  KY.haber(K, `Basın bu sezon seni ${klp} hocası ${ad} ile karşılaştırıyor.`);
}
function rakipGit(K, neden) { const R = K.rh; R.kl[R.kl.length - 1][2] = Math.max(R.kl[R.kl.length - 1][1], K.y - 1); (K.rhE ||= []).push({ ad: R.ad, b: R.b, s: K.y - 1, kl: R.kl, g: R.g, b_: R.b_, m: R.m }); if (K.rhE.length > 6) K.rhE.shift(); K.rh = null; if (neden) KY.haber(K, neden); }
function rakipTasin(K, soz) { const R = K.rh, e = nerede(R), u = kulupSec(K, R); if (!u) return; const s = R.kl[R.kl.length - 1]; if (s[1] >= K.y) R.kl.pop(); else s[2] = K.y - 1; R.kl.push([u, K.y, null]); R.tas = K.y; KY.haber(K, soz === 1 ? `Ezeli rakibin ${R.ad} peşinden geldi, artık ${u} takımının başında.` : `Ezeli rakibin ${R.ad} kulüp değiştirdi: ${e} takımından ${u} takımına geçti.`); }
/* Yeni sezon: hoca kalır, kulüp değiştirir ya da hikâyesi biter */
function rakipSezon(K) {
  const R = K.rh; if (!R) return rakipSec(K); R.sz = null; R.n = 0; R.hs = -9; R.idd = 0; const s = K.y - R.b, e = nerede(R), z = zar(R.ad, K.y, 'rn');
  if (ulke(K.l) !== R.ul) { if (z < .4) { R.ul = ulke(K.l); return rakipTasin(K, 1); } rakipGit(K); return rakipSec(K); }
  if (s >= 3 + Math.floor(zar(R.ad, 'omur') * 4)) { rakipGit(K, z < .5 ? `Ezeli rakibin ${R.ad} hocalığı bıraktı.` : `Ezeli rakibin ${R.ad} başka bir ülkeye gitti.`); return rakipSec(K); }
  if (e === K.klp || tk(K, e) < 0 || K.y - R.kl[R.kl.length - 1][1] >= 2 && z < .4) rakipTasin(K);
}
/* Bu sezon ikinizin oynadığı maçlar: lig ve kupalar */
function karsi(K) {
  const u = nerede(K.rh), L = []; for (const c of [K.c, ...(K.kup || [])]) { const r = c.takimlar.findIndex((t, i) => i && t && t.ad === u); if (r > 0) c.tur.forEach((T, i) => { for (const m of T.m) if (m[2] && (m[0] === 0 && m[1] === r || m[1] === 0 && m[0] === r)) { const n = m[0] ? 1 : 0; L.push([K.y, c === K.c ? '' : c.ad, i, m[2][n], m[2][1 - n], n ? 0 : 1]); } }); } return L;
}
function rakipMac(K) {
  const R = K.rh; let son = null; for (const x of karsi(K)) if (!R.mac.some(q => q[0] === x[0] && q[1] === x[1] && q[2] === x[2])) { R.mac.push(x); if (R.mac.length > 24) R.mac.shift(); const f = x[3] - x[4]; R[f > 0 ? 'g' : f ? 'm' : 'b_']++; son = x;
    /* Basında verdiğin cevabın karşılığı sonraki maçta gelir, beraberlikte konu kapanır */
    if (R.idd) { R.idd = 0; if (f) KY.tarOyna(K, f > 0 ? 3 : -3, f > 0 ? `${R.ad} için söylediklerini sahada gösterdin, tribün bunu konuşuyor.` : `${R.ad} karşısında büyük konuşup kaybettiğin için huzursuzlar.`); } } return son;
}
const seriS = (T, i) => { const f = T.find(x => x.i === i).f; let n = 0; const h = f[f.length - 1]; for (let k = f.length - 1; k >= 0 && f[k] === h; k--) n++; return [h, n]; };
/* Sözler. Koşul tutan ilk türden, daha önce söylenmemiş bir cümle seçilir. x: o haftanın durumu */
const SOZ = {
  yendi3: [x => x.sm && x.sm[3] - x.sm[4] <= -3, ['Skoru konuşmayalım, ayıp olur.', 'Üçüncü golden sonra oyuncularıma sakin olun dedim. Dinlemediler.', x => `${x.b} takımının daha iyi günleri olmuştur. Ben denk gelmedim.`]],
  yendi: [x => x.sm && x.sm[3] < x.sm[4], ['İyi bir rakipti, ilk yarım saat.', 'Planımızı ezberden oynadık. Karşı kulübe hâlâ ne olduğunu soruyordur.', 'Üç puanı aldık, dönüş yolu kısa sürer.', 'Maçtan önce çok konuşuldu. Maçtan sonra konuşan çıkmadı.', x => `Tabelada ${x.sm[4]}-${x.sm[3]} yazıyordu. Yorumu tabelaya bıraktım.`, x => `${x.sm[4]}-${x.sm[3]} kazandık. Hatırlatmayayım, skoru o da biliyordur.`]],
  kayip3: [x => x.sm && x.sm[3] - x.sm[4] >= 3, ['Böyle bir akşamı hak ettik. Ama unutmayacağım, oyuncularım da unutmayacak.', 'Bu gece uyumam. Yarın sabah da kimse uyumasın.']],
  kayip: [x => x.sm && x.sm[3] > x.sm[4], ['Kaybettik, bahanem yok. Bir sonrakinde görüşürüz.', 'Tebrik ettim. Elini biraz fazla sıkmış olabilirim.', 'Maçı onlar kazandı, topu biz oynadık. Tabelaya bunu yazmıyorlar.', 'Bugün iyi olan kazandı. Bir daha sormayın, ikinci kez söylemem.', x => `${x.sm[3]}-${x.sm[4]} kaybettik. Bir dahaki maçta o rakamlar yer değiştirir.`, x => `Tabelada ${x.sm[3]}-${x.sm[4]} yazıyordu. Oyun o kadar farklı değildi.`]],
  golsuz: [x => x.sm && !x.sm[3] && !x.sm[4], ['Golsüz maç kötü maç değildir. Bu gece iki hoca da rahat uyur.', 'Gol yok diye üzülmeyin. İki takım da birbirini iyi tanıyor.']],
  berabere: [x => x.sm, ['Bir puan iyi. Karşı taraf da sevindi, gördünüz.', 'İkimiz de kazandığımızı anlatacağız. İkimiz de haksızız.', 'Berabere bitti ama hesap kapanmadı.']],
  bekle: [x => x.R.idd && x.on, ['Bana sahada cevap verecekmiş. İşte saha, işte ben.', 'Söz vermek kolay. Bu hafta tutma zamanı.']],
  derbi: [x => x.on && x.db, ['Derbinin favorisi olmaz derler. Ben olduğunu düşünüyorum.', 'Derbiyi kazanan bir hafta başka yürür. Bu hafta biz yürüyeceğiz.', 'Bu maçın kenarında ter soğumaz. Hazırım.']],
  rovansK: [x => x.on && x.ilk && x.ilk[3] > x.ilk[4], ['İlk maçın skorunu soyunma odasında duvara astım. Hâlâ orada.', 'İlk maçı unutmadım. Kimseye de unutturmadım.', x => `İlk maçta ${x.ilk[3]}-${x.ilk[4]} kaybettik. Bu hafta hesabı kapatmak istiyoruz.`, x => `İlk maçın ${x.ilk[3]}-${x.ilk[4]} bittiğini herkes hatırlatıyor. Bu haftadan sonra hatırlatmazlar.`]],
  rovansG: [x => x.on && x.ilk && x.ilk[3] < x.ilk[4], ['İlk maçta ne yaptıysak yine onu yaparız. Bozulmayan şey tamir edilmez.', 'İlk maçtan sonra bir şeyler değiştirmişlerdir. Umarım.', x => `İlk maçı ${x.ilk[4]}-${x.ilk[3]} kazandık. Aynı skora yine imza atarım.`, x => `${x.ilk[4]}-${x.ilk[3]} kazandığımız ilk maçı oyuncularıma yeniden izlettim. Keyifleri yerinde.`]],
  onceEv: [x => x.on && !x.ev, [x => `Haftaya bizim sahamızdayız. ${x.b} için uzun bir yolculuk olacak.`, 'Kendi seyircimizin önünde kimseye çiçek vermeyiz. Maçtan sonra bakarız.', 'Çimleri kısa kestirdim. Gerisi oyuncularımda.']],
  onceDep: [x => x.on && x.ev, ['Deplasmana puan almaya gidiyoruz, şehri gezmeye değil.', x => `${x.b} tribünü bizi ıslıklasın. Oyuncularım sesi seviyor.`, 'Büyük maç diyorlar. Benim için takvimde bir hafta.']],
  kupa: [x => x.kupa, ['Kupayı tebrik ederim. Lig ise uzun bir yoldur.', 'Kupa kazanmak güzeldir. Şimdi herkes onları yenmek isteyecek, ben de.']],
  transfer: [x => x.al, [x => `${x.al} iyi oyuncu. O paraya ben üç oyuncu alırdım.`, x => `${x.al} transferini duydum. Umarım sahada da bu kadar konuşulur.`, 'Transferle şampiyon olunsaydı kupayı her yıl bankalar alırdı.']],
  satis: [x => x.sat, [x => `${x.sat} gidince işimiz kolaylaştı diyorlar. Ben demiyorum, diyorlar.`, x => `${x.sat} gibi oyuncu satılmaz. Ama hesabı bana sormadılar.`]],
  yeniK: [x => x.R.tas === x.K.y && x.h < 9, [x => `Yeni forma, yeni şehir. ${x.b} karşısında iştahım aynı.`, 'Kulüp değiştirdim, fikir değiştirmedim.']],
  bizY: [x => x.yeniB && x.h < 9, ['Kulüp değiştirmiş. Demek özlemişim, sevindim.', 'Yeni kulübünde ona başarılar. Bize karşı oynayana kadar.']],
  gecenU: [x => x.gy && x.h < 7 && x.gy[2] < x.gy[3], ['Geçen sezonu onların üstünde bitirdik. Güzel alışkanlık, bozmayalım.', 'Geçen yılki tabloyu saklıyorum. Bakınca iyi geliyor.']],
  gecenA: [x => x.gy && x.h < 7 && x.gy[2] > x.gy[3], ['Geçen sezon onlar önde bitirdi. Bir sezon herkese nasip olur.', 'Geçen yıl arkalarındaydık. Oradan zayıf yerlerini iyi gördüm.']],
  seriB: [x => x.bs[0] === 'G' && x.bs[1] >= 4, [x => `${x.bs[1]} maçtır kazanıyorlar. Fikstüre de bir bakın, sonra konuşalım.`, 'Seri güzel şeydir. Bir gün biter, umarım bize denk gelir.', 'İyi gidiyorlar. İyi giderken herkes iyi hocadır.']],
  kotuB: [x => x.bs[0] === 'M' && x.bs[1] >= 3, ['Zor günler geçiriyor. Aradım, açmadı.', 'Koltuğu sallanıyor diyorlar. Benimki rahat, sorduğunuz için sağ olun.', 'Üst üste yenilgi hepimizin başına gelir. Bu ara onun başına geliyor.']],
  seriO: [x => x.os[0] === 'G' && x.os[1] >= 4, [x => `${x.os[1]} maçtır kazanıyoruz. Karşı tarafta puan tablosuna bakmayı bırakanlar olmuş.`, 'Formdayız. Bunu benden değil, tablodan okuyun.']],
  kotuO: [x => x.os[0] === 'M' && x.os[1] >= 3, [x => `Evet, kötü gidiyoruz. ${x.b} tarafında sevinenler varmış, duyuyorum.`, 'Üç yenilgi hocayı bitirmez. Dördüncüyü konuşmayalım.']],
  lider: [x => x.s === 1 && x.h > x.N * .4, ['Lider olmak başka, lider kalmak başka. Bunu son haftalarda konuşuruz.', 'Zirvede hava incedir. Nefesleri yetecek mi, göreceğiz.']],
  yaris: [x => x.o < x.s && x.s < 5 && x.h > x.N * .4, ['Yarışta arkama bakmıyorum. Ayak sesleri uzaktan geliyor.', 'Bizi yakalamaları için önce bizim durmamız gerek.']],
  dip: [x => x.s > x.N_ - 5 && x.o > x.N_ - 5 && x.h > x.N * .4, ['Aşağıda herkes birbirinin koluna yapışır. Ben kolumu veremem.', 'Bu ligde bize de yer var. İkimize birden var mı, bilmiyorum.']],
  altta: [x => x.s > x.N_ - 5 && x.h > x.N * .3, ['Tabloda onları ararken gözüm yoruldu.', 'Kimsenin düşmesini istemem. Ama birileri düşecek.']],
  alisB: [x => x.R.g - x.R.m >= 4, ['Beni yenmeyi alışkanlık edindi. Kötü alışkanlıklar bırakılır.', 'Aramızdaki maçları sayıyormuş. Ben de sayıyorum, merak etmesin.']],
  alisO: [x => x.R.m - x.R.g >= 4, ['Aramızdaki maçların hesabını siz tutuyorsunuz. Ben yalnızca kazanıyorum.', 'Bana karşı her yolu denedi. Bir de iyi oynamayı denesin.']],
  tribun: [x => x.K.tar < 32, ['Kendi tribünü bile ona kızgın. Bana söz düşmez.', 'Taraftarı küstürmek zor iştir. Başarmış.']],
  son: [x => x.h > x.N - 4, ['Sezon bitiyor. Kimin daha iyi hoca olduğunu seneye yine tartışırız.', 'Son haftalarda futbolu bacaklar değil sinirler oynar. Benimki sağlam.']],
  dost: [x => x.R.t < 0, ['Kendisiyle uğraşmayı seviyorum, çünkü işini iyi yapıyor.', 'Maçtan sonra kahvemizi içeriz. Hesabı kaybeden öder.', 'Bu ligin en çalışkan hocası. Bunu benden duyduğunuzu yazmayın.', 'Bana karşı hep dürüst oldu. Keşke biraz da kötü oynatsa.']],
  kavga: [x => x.R.t > 1, ['Bana laf yetiştirmeye ayırdığı zamanı antrenmana ayırsın.', 'Konuşmayı seviyor. Ben kazanmayı seviyorum.', 'Söyledikleri kulağıma geldi. Orada da kaldı.']],
  tanir: [x => x.R.g + x.R.b_ + x.R.m > 0, ['Onu tanıyorum. Oyuncu değişikliğini hangi dakikada yapacağını bile biliyorum.']],
  genel: [() => true, ['Ben hocaları değil, maçları ciddiye alırım.', 'İkimizi kavga ettirmek istiyorsunuz. Zahmet etmeyin, biz hallederiz.', 'Herkes bana onu soruyor. Bizim takımın da maçı vardı, fark ettiniz mi?', x => `${x.b} güzel kulüp. Yanlış anlamayın, hocasından söz etmiyorum.`]],
};
const CVP = ['Cevabı sahada veririm', 'İşini iyi yapıyor, saygı duyarım', 'Ben takımıma bakarım'];
/* Cevaplar sözün türüne göre değişir, sırası ve etkisi hep aynıdır: iddia, saygı, geçiştirme */
const CVPT = { yen: ['Bir dahaki maçta da kazanırız', 'İyi mücadele ettiler, tebrik ederim', 'Kazandık, önümüze bakıyoruz'], kay: ['Bir dahaki maçta karşılığını veririz', 'Haklı, o gün bizden iyiydiler', 'O maç bitti, ben takımıma bakarım'], tra: ['Transferimin değerini sahada görür', 'Fikrine saygı duyarım', 'Kadromu ben kurarım'], der: ['Derbiyi biz kazanacağız', 'Güçlü bir rakip, saygı duyarım', 'Bizim için üç puanlık bir maç'], mac: ['Bu hafta sahada görüşürüz', 'İyi bir takımları var, saygı duyarım', 'Biz kendi oyunumuza bakarız'], tab: ['Sezon sonunda tabloya yine bakarız', 'İyi bir sezon geçiriyorlar, tebrik ederim', 'Puan hesabı yapmıyorum'] };
const CVPK = { kayip3: 'yen', kayip: 'yen', yendi3: 'kay', yendi: 'kay', transfer: 'tra', satis: 'tra', derbi: 'der', bekle: 'mac', rovansK: 'mac', rovansG: 'mac', onceEv: 'mac', onceDep: 'mac', lider: 'tab', yaris: 'tab', gecenU: 'tab', altta: 'tab' };
const KARS = [['Tribünler cevabını sevdi. Sonraki maçta hatırlayacaklar.', 'Manşet hazır. Taraftar sonraki maçı iple çekiyor.', 'Sözün gazetelerde. Artık o maçı kazanman bekleniyor.'], ['Basın kavga bekliyordu, bulamadı.', 'Sözlerin ona ulaştı. Teşekkür etmiş.', 'Gazeteciler not defterlerini erken kapattı.'], ['Konu kapandı.', 'Kimse üstelemedi.', 'Soru havada kaldı, toplantı bitti.']];
function durum(K, son) {
  const c = K.c, R = K.rh, u = nerede(R), r = tk(K, u), h = c.i, T = S.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), m = r > 0 && !c.bitti && c.tur[h].m.find(q => !q[2] && (q[0] === 0 && q[1] === r || q[1] === 0 && q[0] === r)), yakin = (t, n) => (K.islem || []).filter(q => q.y === K.y && q.t === t && q.ov >= n).sort((a, b) => b.ov - a.ov)[0], ort = KY.guc11(K.P.map(p => [0, 0, 0, 0, p.ov]));
  const tr = KY.donem(K) || h < 9 || Math.abs(h - KY.orta(K)) < 8, al = tr && yakin('al', ort + 1), st = tr && yakin('sat', ort + 1), G = (K.gecmis || [])[0];
  return { K, R, h, b: K.klp, o_: u, sm: son, on: !!m, ev: !!m && m[0] === 0, db: KY.derbi(K.klp, u) === 1, ilk: R.mac.filter(q => q[0] === K.y && !q[1]).pop(), s: T.findIndex(q => q.i === 0) + 1, o: T.findIndex(q => q.i === r) + 1, N: c.tur.length, N_: T.length, bs: seriS(T, 0), os: r > 0 ? seriS(T, r) : ['', 0], gy: R.yl.find(q => q[0] === K.y - 1), kupa: (K.kup || []).some(q => q.bitti && q.sampiyon === 0), al: al && al.ad, sat: st && st.ad, yeniB: G && G.klp !== K.klp };
}
/* Her hafta: maçınız olduysa kayda geçer, söyleyecek bir şeyi varsa basına konuşur. Sezonda en çok beş söz, sıradan sözler arasında en az üç hafta */
function rakipHafta(K) {
  const c = K.c; if (K.kov) { if (K.rh) K.rh.sz = null; return; } const ilk = !K.rh; if (ilk && !c.bitti) rakipSec(K); const R = K.rh; if (!R) return; R.sz = null; /* Sezon ortasında gelen rakibin eski maçları sayılır ama konuşulmaz */ const eskiM = rakipMac(K), son = ilk ? null : eskiM, u = nerede(R), r = tk(K, u);
  if (c.bitti) { if (r > 0 && !R.yl.some(x => x[0] === K.y)) { R.yl.push([K.y, u, S.derece(c, r), S.derece(c, 0)]); if (R.yl.length > 8) R.yl.shift(); } return; }
  if (r < 0 || R.n >= EN || c.i < 2) return; const x = durum(K, son); if (!x.sm && !(x.on && c.i - R.hs > 1) && c.i - R.hs <= ARA) return; if (!x.sm && !x.on && zar(R.ad, K.y, c.i, 'soz') > .3) return;
  for (const k in SOZ) { if (!SOZ[k][0](x)) continue; const L = SOZ[k][1].map((_, i) => i).filter(i => !R.kul.includes(k + i)); if (!L.length) continue; const i = sec_(L, R.ad, K.y, c.i, k), s = SOZ[k][1][i], t = typeof s === 'function' ? s(x) : s;
    R.kul.push(k + i); if (R.kul.length > 40) R.kul.shift(); R.sz = { h: c.i, y: K.y, s: t, k: x.db && x.on && CVPK[k] === 'mac' ? 'derbi' : k }; R.son.push([K.y, c.i, t]); if (R.son.length > 6) R.son.shift(); R.hs = c.i; R.n++; KY.haber(K, `${R.ad}: ${t}`); return; }
}
const rakipOku = K => { const R = K.rh, s = R && R.sz; return s && !K.kov && !K.c.bitti && s.y === K.y && s.h === K.c.i ? { ad: R.ad, klp: nerede(R), s: s.s, c: CVPT[CVPK[s.k]] || CVP } : null; };
/* Cevabın etkisi küçüktür: iddia taraftarı heyecanlandırır ve sonraki maçta sınanır, övgü aranızı yumuşatır */
function rakipYanit(K, i) { const R = K.rh; if (!R || !R.sz) return { t: '', e: [] }; R.sz = null; if (i === 0) { R.t = Math.min(2, R.t + 1); R.idd = 1; KY.tarOyna(K, 1); } else if (i === 1) R.t = Math.max(-2, R.t - 1); return { t: KARS[i][Math.floor(zar(R.ad, K.y, K.c.i, i) * 3)], e: [] }; }
/* Kulüp sayfası için: bu kariyerde o kulübün başında geçen yıllar. { yıl: ad } */
function hocaYil(K, u) { const O = {}; for (const R of [...(K.rhE || []), ...(K.rh ? [K.rh] : [])]) for (const [k, a, b] of R.kl) if (k === u) for (let y = a; y <= (b ?? K.y); y++) O[y] = R.ad; return O; }

/* ---------- albüm ---------- */
const ALBB = 8000, NE = { g: 4, v: 2, r: 2 };
/* Aynı şey iki kez yazılmaz, bir sezona en çok dört gazete, öteki türlerden iki satır girer. Yer dolunca en eski yılların alt yazıları silinir, başlıkları kalır */
function albYaz(K, t, m, a) { if (!m) return; const A = K.alb ||= [], S_ = A.filter(x => x[0] === K.y && x[1] === t); if ((t === 'r' ? A : S_).some(x => x[1] === t && x[2] === m)) return; if (S_.length >= NE[t]) A.splice(A.indexOf(S_[t === 'g' ? 1 : 0]), 1); A.push(a ? [K.y, t, m, a] : [K.y, t, m]); let n = JSON.stringify(A).length; for (const x of A) { if (n <= ALBB) break; if (x[3]) { n -= x[3].length + 3; x.length = 3; } } while (n > ALBB) { n -= JSON.stringify(A[0]).length + 1; A.shift(); } }
/* Manşeti saklanmamış eski sezonun başlığı bilinen sonuçtan yazılır */
function albManset(x) {
  const B = u => typeof buyukAd === 'function' ? buyukAd(u) : SEZON.birinci(x.l) === 'TR' ? u.toLocaleUpperCase('tr') : u.toUpperCase(), k = (x.kup || []).filter(q => q[1] === 'Şampiyon'); if (x.son === 'Görevden alındı') return 'YOLLAR AYRILDI'; if (x.alt) return x.son === 'Yükseldi' ? `${B(x.klp)} GERİ DÖNDÜ` : 'BİR YIL DAHA ALT LİGDE';
  return x.s === 1 ? k.length ? 'ÇİFTE ZAFER' : `${B(x.klp)} ŞAMPİYON` : k.length ? `KUPA ${B(x.klp)} MÜZESİNDE` : x.son === 'Küme düştü' ? 'ACI VEDA' : x.s === 2 ? 'KUPANIN KIYISINDAN DÖNÜLDÜ' : x.ger && x.ger - x.s >= 4 ? `${B(x.klp)} HERKESİ ŞAŞIRTTI` : '';
}
/* Albümün sayfaları, yeniden eskiye: { y, l, klp, s, n, ger, m: manşet, a, kup, not: [[tür, yazı]], son, sur: süren sezon } */
function album(K) {
  const G = K.gecmis || [], P = G.map((x, i) => ({ x, once: G[i + 1] })); if (!G[0] || G[0].y !== K.y) P.unshift({ x: { y: K.y, l: K.l, klp: K.klp, kup: (K.kup || []).filter(c => c.bitti && c.sampiyon === 0).map(c => [c.ad, 'Şampiyon']) }, once: G[0], sur: 1 });
  return P.map(({ x, once, sur }) => {
    const A = (K.alb || []).filter(q => q[0] === x.y), gz = A.filter(q => q[1] === 'g').pop(), I = (K.islem || []).filter(q => q.y === x.y), en = t => I.filter(q => q.t === t && q.b > 0).sort((a, b) => b.b - a.b)[0], N = [], al = en('al'), st = en('sat'), ml = (K.mil || []).filter(q => q.y === x.y + 1 && q.s);
    if (!once) N.push(['is', `İlk kulübün ${x.klp}.`]); else if (once.klp !== x.klp) N.push(['is', once.son === 'Görevden alındı' ? `${once.klp} kapısı kapandı, ${x.klp} kapısı açıldı.` : `${once.klp} takımından ayrılıp ${x.klp} takımına geldin.`]);
    if (al) N.push(['al', `En büyük transferin: ${al.ad}, ${KY.para(al.b, x.y)}.`]); if (st) N.push(['sat', `En pahalı satışın: ${st.ad}, ${KY.para(st.b, x.y)}.`]); for (const q of A) if (q !== gz) N.push([q[1], q[2]]);
    for (const q of ml) N.push(['mil', `${q.u}, ${q.ad}: ${q.s === 'Şampiyon' ? 'şampiyon' : q.s.toLocaleLowerCase('tr')}.`]); if (x.yen && x.s && x.son !== 'Görevden alındı') N.push(['r', 'Ligi yenilmeden bitirdin.']); if (x.son === 'Görevden alındı') N.push(['kov', 'Görevden alındın.']);
    return { y: x.y, l: x.l, klp: x.klp, s: x.s, n: x.n, ger: x.ger, as: x.as, alt: x.alt, son: x.son, sur, m: gz ? gz[2] : albManset(x), a: gz ? gz[3] || '' : '', kup: [...(x.s === 1 && !x.alt && x.son !== 'Görevden alındı' ? [S.ligAd(x.l, x.y)] : []), ...(x.kup || []).filter(q => q[1] === 'Şampiyon').map(q => q[0])], not: N };
  });
}

/* Rakip hocayla bu sezon oynanmamış maç kaldı mı (ligde, ya da süren kupada karşına çekilmişse). Ekran 'cevabı sahada' cümlesini yalnızca o zaman yazar */
const macKaldi = K => { const R = K.rh, c = K.c; if (!R || !c || c.bitti) return false; const i = tk(K, nerede(R)), u = nerede(R); return i > 0 && c.tur.some(t => t.m.some(m => !m[2] && (m[0] === 0 && m[1] === i || m[1] === 0 && m[0] === i))) || (K.kup || []).some(q => !q.bitti && q.tur && q.tur.some(t => t.m.some(m => !m[2] && (m[0] === 0 || m[1] === 0) && (q.takimlar[m[0] || m[1]] || {}).ad === u))); };
const D = { macKaldi, GENC, gencOlur, izli, gencAl, gencBirak, gencBak, gercekGuc, nerede, rakipOku, rakipYanit, hocaYil, albYaz, album, SOZ,
  hafta(K) { gencBak(K); rakipHafta(K); const r = K.rek || {}, y = K.yeniRek; if (y) albYaz(K, 'r', y.sr ? `Yenilmezlik serisi ${y.no} maça ulaştı.` : r.fark && r.fark.y === K.y ? `${r.fark.r} karşısında ${r.fark.f} farklı galibiyet.` : ''); },
  /* Yeni lig kurulunca. Satılan genç nerede başlıyorsa haber olur */
  yeniSezon(K, V) { gencBak(K, V); rakipSezon(K); for (const x of K.gnc || []) { const s = x.L[x.L.length - 1]; if (s && s[0] === K.y && s[2] !== K.klp) KY.haber(K, `Defterindeki ${x.ad} sezona ${s[2]} formasıyla başlıyor, gücü ${s[1]}.`); } } };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.DEFTER = D;
})(typeof window !== 'undefined' ? window : globalThis);
