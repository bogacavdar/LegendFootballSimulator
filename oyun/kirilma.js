'use strict';
/* ruh: o günün inancı; şutların gol olma şansını büyütür, atılan her golle artar, öne geçince biter. hak: maçtaki TOPLAM değişiklik hakkı (çıkmış olanlar dahil). ag: altın gol kuralı, uzatmada ilk gol bitirir */
/* erken: aynı maçın daha erken başlayan hâli, o dakikada sahada olanlarla. Yalnızca ilk açılışta, takımın en az 20 dakika oynanacak bir anı yoksa kullanılır */
/* Kırılma anları: gerçek maçlar, gerçek dakikasında ve gerçek skoruyla başlar. O andan sonrası oyuncunun elinde.
   fr: takımın o gün giydiği forma [ana, ikinci renk, desen, şort], yalnızca giydir'in seçtiği doğru değilse yazılır
   Kadro: k = lig sezonu, s = turnuva. on: o dakikada sahada olanlar (diziliş sırasıyla), cik: oyundan çıkmış olanlar, kir: kırmızı kart görenler */
/* Gün ışığında oynanan anlar (yerel başlama saati: Azteca 12.00, Barselona 1982 17.15, Manchester 2012 15.00). Ötekiler gece */
const GUNDUZ = ['azteca', 'sarria', 'manchester'];
const KIR = [
  { id: 'istanbul', kupa: 'Şampiyonlar Ligi', ruh: 0.75, ad: 'İstanbul, 2005', alt: 'Şampiyonlar Ligi finali, Atatürk Olimpiyat Stadı', dk: 45, gol: [0, 3], hak: 3, uz: 1, zor: 2,
    oyku: 'Devre arası. Milan 3-0 önde, tribündeki Liverpool taraftarı yine de şarkı söylüyor. Soyunma odasındasın.', ger: 'Gerçekte Liverpool altı dakikada üç gol attı, kupayı penaltılarla aldı.',
    t: [{ ad: 'Liverpool', k: 'EN-2004', diz: '4-2-3-1', on: 'Jerzy Dudek,Djimi Traoré,Sami Hyypiä,Jamie Carragher,Steve Finnan,Xabi Alonso,Steven Gerrard,John Arne Riise,Luis García,Vladimír Šmicer,Milan Baroš', cik: 'Harry Kewell' },
      { ad: 'Milan', k: 'IT-2004', diz: '4-1-2-1-2', on: 'Dida,Paolo Maldini,Jaap Stam,Alessandro Nesta,Cafu,Andrea Pirlo,Clarence Seedorf,Gennaro Gattuso,Kaká,Andriy Şevçenko,Hernán Crespo' }],
    ol: [[1, 'Paolo Maldini', 1], [1, 'Hernán Crespo', 39], [1, 'Hernán Crespo', 44]] },
  { id: 'kopenhag', kupa: 'UEFA Kupası', ruh: 0.1, ad: 'Kopenhag, 2000', alt: 'UEFA Kupası finali, Parken', dk: 93.4, gol: [0, 0], hak: 3, uz: 1, ag: 1, zor: 2,
    oyku: 'Uzatmanın dördüncü dakikası. Hagi az önce kırmızı kart gördü, Galatasaray on kişi. Karşında Henry, Kanu ve Overmars var.', ger: 'Gerçekte Galatasaray on kişi dayandı, kupayı penaltılarla Türkiye\'ye getirdi.',
    t: [{ ad: 'Galatasaray', k: 'TR-1999', diz: '4-4-2', on: 'Cláudio Taffarel,Ergün Penbe,Bülent Korkmaz,Gheorghe Popescu,Capone,Hakan Ünsal,Suat Kaya,Ümit Davala,Gheorghe Hagi,Arif Erdem,Hakan Şükür', cik: 'Okan Buruk', kir: 'Gheorghe Hagi' },
      { ad: 'Arsenal', k: 'EN-1999', diz: '4-4-2', on: 'David Seaman,Sylvio Mendes Campos Júnior,Tony Adams,Martin Keown,Lee Dixon,Marc Overmars,Emmanuel Petit,Patrick Vieira,Ray Parlour,Thierry Henry,Nwankwo Kanu', cik: 'Dennis Bergkamp' }], ol: [] },
  { id: 'cenevre', ruh: 1.05, ad: 'Cenevre, 2008', alt: 'Avrupa Şampiyonası, son grup maçı', dk: 62, gol: [0, 2], hak: 3, pen: 1, zor: 2,
    oyku: 'Çekya 2-0 önde, kalede Čech var. Kazanan çeyrek finale çıkar, beraberlikte doğrudan penaltılara gidilir.', ger: 'Gerçekte Arda 75\'te, Nihat 87 ve 89\'da attı, Türkiye 3-2 kazandı.',
    t: [{ ad: 'Türkiye', s: '2008-avrupa-sampiyonasi', diz: '4-3-3', on: 'Volkan Demirel,Hakan Balta,Emre Güngör,Servet Çetin,Hamit Altıntop,Mehmet Aurélio,Arda Turan,Sabri Sarıoğlu,Tuncay Şanlı,Nihat Kahveci,Colin Kazim-Richards', cik: 'Semih Şentürk,Mehmet Topal' },
      { ad: 'Çekya', s: '2008-avrupa-sampiyonasi', diz: '4-5-1', on: 'Petr Čech,Marek Jankulovski,David Rozehnal,Tomáš Ujfaluši,Zdeněk Grygera,Jaroslav Plašil,David Jarolím,Tomáš Galásek,Jan Polák,Libor Sionko,Jan Koller', cik: 'Marek Matějovský' }],
    ol: [[1, 'Jan Koller', 34], [1, 'Jaroslav Plašil', 62]] },
  { id: 'viyana', ruh: 1.2, ad: 'Viyana, 2008', alt: 'Avrupa Şampiyonası çeyrek finali', dk: 118.6, gol: [0, 1], hak: 3, uz: 1, zor: 3,
    oyku: 'Uzatmanın bitmesine bir dakika var. Klasnić az önce attı, Hırvatistan kulübesi sahaya döküldü. Son bir topun var.', ger: 'Gerçekte Semih 120+2\'de tavana astı, Türkiye penaltılarla yarı finale çıktı.',
    t: [{ ad: 'Türkiye', s: '2008-avrupa-sampiyonasi', diz: '4-4-2', on: 'Rüştü Reçber,Hakan Balta,Emre Aşık,Gökhan Zan,Sabri Sarıoğlu,Uğur Boral,Hamit Altıntop,Arda Turan,Gökdeniz Karadeniz,Tuncay Şanlı,Semih Şentürk', cik: 'Nihat Kahveci,Colin Kazim-Richards,Mehmet Topal' },
      { ad: 'Hırvatistan', s: '2008-avrupa-sampiyonasi', diz: '4-4-2', on: 'Stipe Pletikosa,Danijel Pranjić,Josip Šimunić,Robert Kovač,Vedran Ćorluka,Ivan Rakitić,Niko Kovač,Luka Modrić,Darijo Srna,Ivan Klasnić,Mladen Petrić', cik: 'Ivica Olić,Niko Kranjčar' }],
    ol: [[1, 'Ivan Klasnić', 119]] },
  { id: 'barselona', kupa: 'Şampiyonlar Ligi', kpt: 'Peter Schmeichel', ruh: 0.55, ad: 'Barselona, 1999', alt: 'Şampiyonlar Ligi finali, Camp Nou', dk: 67, gol: [0, 1], hak: 3, uz: 1, ag: 1, zor: 2,
    oyku: 'Bayern Münih altıncı dakikadan beri önde. Keane ve Scholes cezalı. Kulübende Sheringham ve Solskjær bekliyor.', ger: 'Gerçekte iki yedek, Sheringham ve Solskjær, uzatma dakikalarında iki gol attı.',
    t: [{ ad: 'Manchester United', k: 'EN-1998', diz: '4-4-2', on: 'Peter Schmeichel,Denis Irwin,Ronny Johnsen,Jaap Stam,Gary Neville,Jesper Blomqvist,Nicky Butt,David Beckham,Ryan Giggs,Dwight Yorke,Andrew Cole', yok: 'Roy Keane,Paul Scholes' },
      { ad: 'Bayern Münih', k: 'DE-1998', diz: '3-4-3', on: 'Oliver Kahn,Samuel Kuffour,Lothar Matthäus,Thomas Linke,Michael Tarnat,Stefan Effenberg,Jens Jeremies,Markus Babbel,Alexander Zickler,Carsten Jancker,Mario Basler', yok: 'Bixente Lizarazu,Élber Giovane' }],
    ol: [[1, 'Mario Basler', 6]] },
  { id: 'manchester', kupa: 'Premier Lig', ruh: 0.8, ad: 'Manchester, 2012', alt: 'Premier Lig, son hafta', dk: 80, gol: [1, 2], hak: 3, zor: 2, ev: 1,
    oyku: 'Şampiyonluk için kazanman gerekiyor, on kişilik Queens Park Rangers 2-1 önde. Beraberlik yetmez.', ger: 'Gerçekte Džeko 90+2\'de, Agüero 90+4\'te attı, 44 yıl sonra şampiyonluk geldi.',
    t: [{ ad: 'Manchester City', k: 'EN-2011', diz: '4-4-2', on: 'Joe Hart,Gaël Clichy,Joleon Lescott,Vincent Kompany,Pablo Zabaleta,Samir Nasri,Nigel de Jong,David Silva,Mario Balotelli,Edin Džeko,Sergio Agüero', cik: 'Yaya Touré,Gareth Barry,Carlos Tévez' },
      { ad: 'Queens Park Rangers', k: 'EN-2011', diz: '4-5-1', on: 'Paddy Kenny,Taye Taiwo,Clint Hill,Anton Ferdinand,Nedum Onuoha,Armand Traoré,Joey Barton,Shaun Derry,Jamie Mackie,Shaun Wright-Phillips,Jay Bothroyd', kir: 'Joey Barton', cik: 'Djibril Cissé', ek: 'Djibril Cissé:IT-2011:Lazio' }],
    ol: [[0, 'Pablo Zabaleta', 39], [1, 'Djibril Cissé', 48], [1, 'Jamie Mackie', 66]],
    erken: { dk: 66, ruh: 0.3, zor: 1, oyku: 'Şampiyonluk için kazanman gerekiyor, on kişilik Queens Park Rangers az önce 2-1 öne geçti. Beraberlik yetmez.',
      t: [{ on: 'Joe Hart,Gaël Clichy,Joleon Lescott,Vincent Kompany,Pablo Zabaleta,Samir Nasri,Nigel de Jong,Gareth Barry,David Silva,Carlos Tévez,Sergio Agüero', cik: 'Yaya Touré' },
        { on: 'Paddy Kenny,Taye Taiwo,Clint Hill,Anton Ferdinand,Nedum Onuoha,Armand Traoré,Joey Barton,Shaun Derry,Jamie Mackie,Shaun Wright-Phillips,Bobby Zamora', ek: 'Djibril Cissé:IT-2011:Lazio,Bobby Zamora:EN-2011:Fulham' }] } },
  { id: 'campnou', ruh: 2.1, ad: 'Camp Nou, 2017', alt: 'Şampiyonlar Ligi son 16, rövanş', dk: 85, gol: [3, 1], hak: 3, uz: 1, zor: 3, ev: 1, ilk: [0, 4],
    oyku: 'İlk maç 4-0 kaybedildi, burada 3-1 öndesin. Deplasman golü yüzünden üç gol daha lazım.', ger: 'Gerçekte Neymar 88 ve 90+1\'de, Sergi Roberto 90+5\'te attı: 6-1.',
    t: [{ ad: 'Barcelona', k: 'ES-2016', diz: '3-4-3', on: 'Marc-André ter Stegen,Samuel Umtiti,Gerard Piqué,Javier Mascherano,Arda Turan,Sergio Busquets,André Gomes,Sergi Roberto,Neymar,Luis Suárez,Lionel Messi', cik: 'Ivan Rakitić,Andrés Iniesta,Rafael Alcântara' },
      { ad: 'Paris Saint-Germain', k: 'FR-2016', diz: '4-3-3', on: 'Kevin Trapp,Layvin Kurzawa,Thiago Emiliano da Silva,Marcos Aoás Corrêa,Thomas Meunier,Adrien Rabiot,Marco Verratti,Blaise Matuidi,Ángel Di María,Edinson Cavani,Serge Aurier', cik: 'Lucas Moura,Julian Draxler' }],
    ol: [[0, 'Luis Suárez', 3], [1, 'Layvin Kurzawa', 40, 'kendi kalesine attı'], [0, 'Lionel Messi', 50, 'penaltı'], [1, 'Edinson Cavani', 62]],
    erken: { dk: 65, ruh: 1.6, zor: 2, oyku: 'İlk maç 4-0 kaybedildi, burada 3-1 öndesin. Cavani\'nin deplasman golü yüzünden üç gol daha lazım.',
      t: [{ on: 'Marc-André ter Stegen,Samuel Umtiti,Gerard Piqué,Javier Mascherano,Arda Turan,Sergio Busquets,Ivan Rakitić,Rafael Alcântara,Neymar,Luis Suárez,Lionel Messi', cik: 'Andrés Iniesta' },
        { on: 'Kevin Trapp,Layvin Kurzawa,Thiago Emiliano da Silva,Marcos Aoás Corrêa,Thomas Meunier,Adrien Rabiot,Marco Verratti,Blaise Matuidi,Julian Draxler,Edinson Cavani,Ángel Di María', cik: 'Lucas Moura' }] } },
  { id: 'trabzon', tut: 'Trabzonspor', ruh: 0.5, ad: 'Trabzon, 1976', alt: 'Şampiyon Kulüpler Kupası, Avni Aker', dk: 61, gol: [0, 0], hak: 2, zor: 2, ev: 1,
    oyku: 'Rakip Liverpool, o yılın sonunda Avrupa şampiyonu olacak takım. Bir saattir gol yok, tribünler taşıyor.', ger: 'Gerçekte Cemil Usta 62\'de penaltıyı attı, Trabzonspor Liverpool\'u 1-0 yendi.',
    t: [{ ad: 'Trabzonspor', k: 'TR-1976', diz: '4-4-2', on: 'Şenol Güneş,Cemil Usta,Kadir Özcan,Necati Özçağlayan,Turgay Semercioğlu,Ahmet Ceyhan,Bekir Barçın,Güngör Şahinkaya,Ali Kemal Denizci,Hüseyin Tok,Necmi Perekli' },
      { ad: 'Liverpool', k: 'EN-1976', diz: '4-4-2', on: 'Ray Clemence,Joey Jones,Emlyn Hughes,Phil Thompson,Tommy Smith,Ray Kennedy,Terry McDermott,Ian Callaghan,Steve Heighway,Kevin Keegan,John Benjamin Toshack' }], ol: [] },
  { id: 'stamford', tut: 'Beşiktaş', ruh: 0.3, ad: 'Londra, 2003', alt: 'Şampiyonlar Ligi grup maçı, Stamford Bridge', dk: 51, gol: [2, 0], hak: 3, zor: 1, sahaR: 1,
    oyku: 'Sergen iki tane attı, Chelsea şaşkın. Ama İlhan az önce kırmızı kart gördü. Bu farkı on kişiyle koruman gerekiyor.', ger: 'Gerçekte Beşiktaş on kişi gol yemedi, Stamford Bridge\'den 2-0\'la döndü.',
    t: [{ ad: 'Beşiktaş', k: 'TR-2003', diz: '4-4-2', on: 'Óscar Córdoba,İbrahim Üzülmez,Ronaldo Guiaro,Antônio Carlos Zago,Emre Aşık,Okan Koç,Tayfur Havutçu,Federico Giunti,Sergen Yalçın,Daniel Gabriel Pancu,İlhan Mansız', kir: 'İlhan Mansız' },
      { ad: 'Chelsea', k: 'EN-2003', diz: '4-4-2', on: 'Carlo Cudicini,Wayne Bridge,Marcel Desailly,John Terry,William Gallas,Damien Duff,Claude Makelélé,Frank Lampard,Geremi Njitap,Juan Sebastián Verón,Jimmy Floyd Hasselbaink', cik: 'Celestine Babayaro,Adrian Mutu,Hernán Crespo' }],
    ol: [[0, 'Sergen Yalçın', 24], [0, 'Sergen Yalçın', 29]] },
  { id: 'sevilla', tut: 'Fenerbahçe', ruh: 0.7, ad: 'Sevilla, 2008', alt: 'Şampiyonlar Ligi son 16, rövanş', dk: 70, gol: [1, 3], hak: 3, uz: 1, zor: 2, sahaR: 1, ilk: [3, 2],
    oyku: 'İstanbul\'da 3-2 kazandın, burada 3-1 geridesin. Bir gol daha maçı uzatmaya götürür.', ger: 'Gerçekte Deivid 79\'da attı, Volkan üç penaltı kurtardı, Fenerbahçe çeyrek finale çıktı.',
    t: [{ ad: 'Fenerbahçe', k: 'TR-2007', diz: '4-2-3-1', on: 'Volkan Demirel,Gökçek Vederson,Edu Dracena,Diego Lugano,Gökhan Gönül,Mehmet Aurelio,Alexsandro de Souza,Uğur Boral,Semih Şentürk,Deivid de Souza,Mateja Kežman', cik: 'Selçuk Şahin' },
      { ad: 'Sevilla', k: 'ES-2007', diz: '4-4-2', on: 'Andrés Palop,Adriano Correia,Ivica Dragutinović,Julien Escudé,Dani Alves,Diego Capel,Seydou Keita,Christian Poulsen,Jesús Navas,Luís Fabiano,Frédéric Kanouté' }],
    ol: [[1, 'Dani Alves', 5], [1, 'Seydou Keita', 9], [0, 'Deivid de Souza', 20], [1, 'Frédéric Kanouté', 41]] },
  { id: 'alisamiyen', ruh: 0.8, ad: 'İstanbul, 2001', alt: 'Şampiyonlar Ligi çeyrek finali, Ali Sami Yen', dk: 45, gol: [0, 2], hak: 3, zor: 1, ev: 1,
    oyku: 'Devre arası. Real Madrid iki farkla önde, Ali Sami Yen susmuş. Fatih ile Bülent\'in takım arkadaşları soyunma odasında seni dinliyor.', ger: 'Gerçekte Ümit, Hasan ve Jardel attı, Galatasaray 2-0\'dan 3-2 kazandı.',
    t: [{ ad: 'Galatasaray', k: 'TR-2000', diz: '4-2-3-1', on: 'Cláudio Taffarel,Ergün Penbe,Bülent Korkmaz,Gheorghe Popescu,Fatih Akyel,Okan Buruk,Bülent Akın,Hasan Şaş,Gheorghe Hagi,Ümit Davala,Mário Jardel', cik: 'Capone,Suat Kaya' },
      { ad: 'Real Madrid', k: 'ES-2000', diz: '4-4-2', on: 'Iker Casillas,Roberto Carlos,Aitor Karanka,Fernando Hierro,Míchel Salgado,Steve McManaman,Iván Helguera,Claude Makelélé,Luís Figo,Raúl González Blanco,Fernando Morientes' }],
    ol: [[1, 'Iván Helguera', 33], [1, 'Claude Makelélé', 43]] },
  { id: 'osaka', ruh: 0.4, ad: 'Osaka, 2002', alt: 'Dünya Kupası çeyrek finali', dk: 90, gol: [0, 0], hak: 3, uz: 1, ag: 1, zor: 1,
    oyku: 'Doksan dakika bitti, gol yok. Rakip, açılışta Fransa\'yı deviren Senegal. Yarı final bir gol uzakta.', ger: 'Gerçekte İlhan Mansız 94\'te altın golü attı, Türkiye yarı finale çıktı.',
    t: [{ ad: 'Türkiye', s: '2002-dunya-kupasi', diz: '4-4-2', on: 'Rüştü Reçber,Ergün Penbe,Alpay Özalan,Bülent Korkmaz,Fatih Akyel,Emre Belözoğlu,Tugay Kerimoğlu,Yıldıray Baştürk,Ümit Davala,Hasan Şaş,İlhan Mansız', cik: 'Hakan Şükür' },
      { ad: 'Senegal', s: '2002-dunya-kupasi', diz: '4-4-2', on: 'Tony Sylva,Omar Daf,Lamine Diatta,Pape Malick Diop,Ferdinand Coly,Khalilou Fadiga,Salif Diao,Aliou Cissé,Papa Bouba Diop,Henri Camara,El Hadji Diouf' }], ol: [] },
  { id: 'anfield', ruh: 1.0, ad: 'Liverpool, 2019', alt: 'Şampiyonlar Ligi yarı finali, rövanş', dk: 45, gol: [1, 0], hak: 3, uz: 1, zor: 1, ev: 1, ilk: [0, 3],
    oyku: 'Barselona\'da 3-0 yenildin, Salah ve Firmino yok. Origi erken attı, devre 1-0. İki gol daha maçı uzatır.', ger: 'Gerçekte Wijnaldum iki dakikada iki gol attı, Origi bitirdi: 4-0.',
    t: [{ ad: 'Liverpool', k: 'EN-2018', diz: '4-3-3', on: 'Alisson,James Milner,Virgil van Dijk,Joël Matip,Trent Alexander-Arnold,Fábio Tavares,Jordan Henderson,Georginio Wijnaldum,Sadio Mané,Divock Origi,Xherdan Shaqiri', cik: 'Andrew Robertson', yok: 'Muhammed Salah,Roberto Firmino' },
      { ad: 'Barcelona', k: 'ES-2018', diz: '4-3-3', on: 'Marc-André ter Stegen,Jordi Alba,Clément Lenglet,Gerard Piqué,Sergi Roberto,Sergio Busquets,Arturo Vidal,Ivan Rakitić,Philippe Coutinho,Luis Suárez,Lionel Messi' }],
    ol: [[0, 'Divock Origi', 7]] },
  { id: 'belohorizonte', ruh: 0.9, ad: 'Belo Horizonte, 2014', alt: 'Dünya Kupası yarı finali', dk: 22, gol: [0, 1], hak: 3, uz: 1, zor: 1, ev: 1,
    oyku: 'Brezilya kendi evinde, Neymar sakat, kaptan cezalı. Müller attı, Almanya 1-0 önde. Sonraki yedi dakikayı durdurabilir misin?', ger: 'Gerçekte Almanya altı dakikada dört gol daha attı, maç 7-1 bitti.',
    t: [{ ad: 'Brezilya', s: '2014-dunya-kupasi', diz: '4-2-3-1', on: 'Júlio César,Marcelo,Dante,David Luiz,Maicon,Luiz Gustavo,Fernandinho,Hulk,Oscar,Bernard,Fred', yok: 'Neymar,Thiago Silva' },
      { ad: 'Almanya', s: '2014-dunya-kupasi', diz: '4-3-3', on: 'Manuel Neuer,Benedikt Höwedes,Mats Hummels,Jérôme Boateng,Philipp Lahm,Bastian Schweinsteiger,Sami Khedira,Toni Kroos,Mesut Özil,Miroslav Klose,Thomas Müller' }],
    ol: [[1, 'Thomas Müller', 11]] },
  { id: 'rotterdam', kupa: 'Avrupa Şampiyonası', ruh: 1.1, ad: 'Rotterdam, 2000', alt: 'Avrupa Şampiyonası finali', dk: 88, gol: [0, 1], hak: 3, uz: 1, ag: 1, zor: 2,
    oyku: 'İtalya yedek kulübesinde kol kola, kupayı bekliyor. Üç değişikliğini de yaptın. İki dakika ve uzatmalar kaldı.', ger: 'Gerçekte Wiltord 90+4\'te eşitledi, Trezeguet altın golü attı.',
    t: [{ ad: 'Fransa', s: '2000-avrupa-sampiyonasi', diz: '4-2-3-1', on: 'Fabien Barthez,Robert Pires,Marcel Desailly,Laurent Blanc,Lilian Thuram,Didier Deschamps,Patrick Vieira,Thierry Henry,Zinedine Zidane,Sylvain Wiltord,David Trezeguet', cik: 'Bixente Lizarazu,Youri Djorkaeff,Christophe Dugarry' },
      { ad: 'İtalya', s: '2000-avrupa-sampiyonasi', diz: '5-3-2', on: 'Francesco Toldo,Paolo Maldini,Mark Iuliano,Alessandro Nesta,Fabio Cannavaro,Gianluca Pessotto,Massimo Ambrosini,Demetrio Albertini,Alessandro Del Piero,Vincenzo Montella,Francesco Totti', cik: 'Luigi Di Biagio,Stefano Fiore,Marco Delvecchio' }],
    ol: [[1, 'Marco Delvecchio', 55]] },
  { id: 'doha', kupa: 'Dünya Kupası', ruh: 1.3, ad: 'Lusail, 2022', alt: 'Dünya Kupası finali', dk: 79, gol: [0, 2], hak: 6, uz: 1, zor: 3,
    oyku: 'Messi ve Di María attı, Fransa seksen dakikadır kaleyi bulamadı. Mbappé sahada. On dakika kaldı.', ger: 'Gerçekte Mbappé 97 saniyede iki gol attı. Maç 3-3 bitti, kupayı penaltılarla Arjantin aldı.',
    t: [{ ad: 'Fransa', s: '2022-dunya-kupasi', diz: '4-3-3', on: 'Hugo Lloris,Eduardo Camavinga,Dayot Upamecano,Raphaël Varane,Jules Koundé,Aurélien Tchouaméni,Adrien Rabiot,Kingsley Coman,Marcus Thuram,Kylian Mbappé,Randal Kolo Muani', cik: 'Théo Hernandez,Antoine Griezmann,Olivier Giroud,Ousmane Dembélé' },
      { ad: 'Arjantin', s: '2022-dunya-kupasi', diz: '4-4-2', on: 'Emiliano Martínez,Nicolás Tagliafico,Nicolás Otamendi,Cristian Romero,Nahuel Molina,Marcos Acuña,Enzo Fernández,Alexis Mac Allister,Rodrigo De Paul,Julián Alvarez,Lionel Messi', cik: 'Ángel Di María' }],
    ol: [[1, 'Lionel Messi', 23, 'penaltı'], [1, 'Ángel Di María', 36]] },
  { id: 'sarria', ruh: 0.4, ad: 'Barselona, 1982', alt: 'Dünya Kupası, ikinci tur grubu', dk: 69, gol: [2, 2], hak: 2, zor: 1,
    oyku: 'Zico, Sócrates ve Falcão\'lu Brezilya\'ya beraberlik yetiyor, Falcão az önce eşitledi. Yarı final için bir gol lazım.', ger: 'Gerçekte Paolo Rossi 74\'te üçüncü golünü attı, İtalya kupaya kadar gitti.',
    t: [{ ad: 'İtalya', s: '1982-dunya-kupasi', diz: '4-4-2', on: 'Dino Zoff,Antonio Cabrini,Gaetano Scirea,Giuseppe Bergomi,Claudio Gentile,Giancarlo Antognoni,Marco Tardelli,Gabriele Oriali,Bruno Conti,Francesco Graziani,Paolo Rossi', cik: 'Fulvio Collovati' },
      { ad: 'Brezilya', s: '1982-dunya-kupasi', diz: '4-4-2', on: 'Waldir Peres,Júnior,Luizinho,Oscar,Leandro,Falcão,Toninho Cerezo,Zico,Sócrates,Éder,Serginho' }],
    ol: [[0, 'Paolo Rossi', 5], [1, 'Sócrates', 12], [0, 'Paolo Rossi', 25], [1, 'Falcão', 68]] },
  { id: 'sevilla82', ruh: 1.3, ad: 'Sevilla, 1982', alt: 'Dünya Kupası yarı finali', dk: 98.5, gol: [1, 3], hak: 2, uz: 1, zor: 2,
    oyku: 'Uzatmalar. Platini ve Giresse\'li Fransa 3-1 önde. Sakat Rummenigge az önce oyuna girdi, son kozun o.', ger: 'Gerçekte Rummenigge ve Fischer eşitledi, Almanya penaltılarla finale çıktı.',
    t: [{ ad: 'Batı Almanya', s: '1982-dunya-kupasi', diz: '4-4-2', on: 'Harald Schumacher,Bernd Förster,Karlheinz Förster,Uli Stielike,Manfred Kaltz,Karl-Heinz Rummenigge,Paul Breitner,Wolfgang Dremmler,Pierre Littbarski,Horst Hrubesch,Klaus Fischer', cik: 'Hans-Peter Briegel,Felix Magath' },
      { ad: 'Fransa', s: '1982-dunya-kupasi', diz: '4-4-2', on: 'Jean-Luc Ettori,Maxime Bossis,Marius Trésor,Gérard Janvion,Manuel Amoros,Christian Lopez,Jean Tigana,Michel Platini,Alain Giresse,Didier Six,Dominique Rocheteau', cik: 'Bernard Genghini,Patrick Battiston' }],
    ol: [[0, 'Pierre Littbarski', 17], [1, 'Michel Platini', 27, 'penaltı'], [1, 'Marius Trésor', 92], [1, 'Alain Giresse', 98]] },
  { id: 'azteca', ruh: 0.4, ad: 'Meksiko, 1986', alt: 'Dünya Kupası çeyrek finali, Azteca', dk: 50, gol: [0, 0], hak: 2, uz: 1, zor: 1,
    oyku: 'Maradona topu istiyor, İngiltere ona yer bırakmıyor. Kilidi açacak hamleyi sen yapacaksın.', ger: 'Gerçekte Maradona dört dakikada önce eliyle, sonra yedi kişiyi geçip attı: 2-1.',
    t: [{ ad: 'Arjantin', s: '1986-dunya-kupasi', diz: '4-4-2', on: 'Nery Pumpido,Julio Olarticoechea,José Luis Brown,Oscar Ruggeri,José Luis Cuciuffo,Héctor Enrique,Sergio Batista,Jorge Burruchaga,Ricardo Giusti,Diego Maradona,Jorge Valdano' },
      { ad: 'İngiltere', s: '1986-dunya-kupasi', diz: '4-4-2', on: 'Peter Shilton,Kenny Sansom,Terry Butcher,Terry Fenwick,Gary M. Stevens,Steve Hodge,Glenn Hoddle,Peter Reid,Trevor Steven,Peter Beardsley,Gary Lineker' }], ol: [] },
  { id: 'amsterdam', ruh: 1.2, ad: 'Amsterdam, 2019', alt: 'Şampiyonlar Ligi yarı finali, rövanş', dk: 45, gol: [0, 2], hak: 3, uz: 1, zor: 2, sahaR: 1, ilk: [0, 1],
    oyku: 'Ajax ilk maçı kazandı, burada da 2-0 önde. Finale üç gol uzaktasın ve önünde tek bir devre var.', ger: 'Gerçekte Lucas Moura üç gol attı, sonuncusu 90+6\'da geldi.',
    t: [{ ad: 'Tottenham Hotspur', k: 'EN-2018', diz: '4-4-2', on: 'Hugo Lloris,Danny Rose,Jan Vertonghen,Toby Alderweireld,Kieran Trippier,Dele Alli,Moussa Sissoko,Christian Eriksen,Son Heung-min,Lucas Moura,Fernando Llorente', cik: 'Victor Wanyama', yok: 'Harry Kane' },
      { ad: 'Ajax', k: 'NL-2018', diz: '4-2-3-1', on: 'André Onana,Nicolás Tagliafico,Daley Blind,Matthijs de Ligt,Noussair Mazraoui,Frenkie de Jong,Lasse Schøne,Dušan Tadić,Donny van de Beek,Hakim Ziyech,Kasper Dolberg' }],
    ol: [[1, 'Matthijs de Ligt', 5], [1, 'Hakim Ziyech', 35]] },
  { id: 'lizbon', kupa: 'Şampiyonlar Ligi', ruh: 0.9, ad: 'Lizbon, 2014', alt: 'Şampiyonlar Ligi finali', dk: 88, gol: [0, 1], hak: 3, uz: 1, zor: 3,
    oyku: 'Atlético Madrid kupaya iki dakika uzakta. Real Madrid on iki yıldır onuncu kupasını bekliyor. Son kornerler senin.', ger: 'Gerçekte Sergio Ramos 90+3\'te kafayı vurdu, Real Madrid uzatmada 4-1 kazandı.',
    t: [{ ad: 'Real Madrid', k: 'ES-2013', diz: '4-3-3', on: 'Iker Casillas,Marcelo Vieira,Sergio Ramos,Raphaël Varane,Dani Carvajal,Luka Modrić,Isco Suarez,Ángel Di María,Cristiano Ronaldo,Álvaro Morata,Gareth Bale', cik: 'Fábio Coentrão,Sami Khedira,Karim Benzema', yok: 'Xabi Alonso' },
      { ad: 'Atlético Madrid', k: 'ES-2013', fr: ['#c8202f', '#f4f4f2', 'c', '#1f3f8f'], diz: '4-4-2', on: 'Thibaut Courtois,Toby Alderweireld,Diego Godín,Miranda,Juan Francisco Torres,Koke Resurrección,Gabriel Fernández Arenas,Tiago Mendes,José Sosa,David Villa,Adrián López Álvarez', cik: 'Filipe Luís Kasmirski,Raúl García,Diego Costa', yok: 'Arda Turan' }],
    ol: [[1, 'Diego Godín', 36]],
    erken: { dk: 45, ruh: 0.2, zor: 1, oyku: 'Devre arası. Godín\'in kafasıyla Atlético Madrid 1-0 önde. Real Madrid on iki yıldır onuncu kupasını bekliyor, soyunma odası seni dinliyor.',
      t: [{ on: 'Iker Casillas,Fábio Coentrão,Sergio Ramos,Raphaël Varane,Dani Carvajal,Luka Modrić,Sami Khedira,Ángel Di María,Cristiano Ronaldo,Karim Benzema,Gareth Bale', cik: '' },
        { on: 'Thibaut Courtois,Filipe Luís Kasmirski,Diego Godín,Miranda,Juan Francisco Torres,Koke Resurrección,Gabriel Fernández Arenas,Tiago Mendes,Raúl García,David Villa,Adrián López Álvarez', cik: 'Diego Costa' }] } },
  { id: 'bernabeu', ruh: 2.1, ad: 'Madrid, 2022', alt: 'Şampiyonlar Ligi yarı finali, rövanş', dk: 88, gol: [0, 1], hak: 5, uz: 1, zor: 3, ev: 1, ilk: [3, 4], dg: 0,
    oyku: 'City toplamda iki farkla önde, tribünlerin bir kısmı çıkışa yürüyor. Rodrygo oyuna gireli yirmi dakika oldu.', ger: 'Gerçekte Rodrygo 90 ve 90+1\'de attı, Benzema uzatmada penaltıyla turu getirdi.',
    t: [{ ad: 'Real Madrid', k: 'ES-2021', diz: '4-3-3', on: 'Thibaut Courtois,Ferland Mendy,Nacho,Éder Militão,Dani Carvajal,Eduardo Camavinga,Federico Valverde,Marco Asensio,Vinicius Júnior,Karim Benzema,Rodrygo', cik: 'Toni Kroos,Luka Modrić,Casemiro' },
      { ad: 'Manchester City', k: 'EN-2021', diz: '4-3-3', on: 'Ederson Santana de Moraes,João Cancelo,Aymeric Laporte,Rúben Dias,Oleksandr Zinçenko,Rodri,Fernando Luiz Roza,İlkay Gündoğan,Jack Grealish,Phil Foden,Bernardo Silva', cik: 'Kyle Walker,Kevin De Bruyne,Gabriel Jesus,Riyad Mahrez' }],
    ol: [[1, 'Riyad Mahrez', 73]] },
];
/* Kesin oynanacak süre (altın gollü uzatma her an bitebilir, sayılmaz) ve aynı anın erken başlayan hâli. Kayıtta kimliği aynıdır, oynanan hâli başlangıç dakikasından anlaşılır */
const kirKalan = m => m.dk < 90 ? 90 - m.dk : m.ag ? 0 : 120 - m.dk, kirErken = m => m.erken ? { ...m, ...m.erken, t: m.t.map((t, n) => ({ ...t, ...m.erken.t[n] })) } : m, kirBul = (id, dk) => { const m = KIR.find(x => x.id === id); return m && m.erken && m.erken.dk === dk ? kirErken(m) : m; };
/* Anı oynadığın kulüple o sezondan kariyer açılabilir mi: { l, y, u }. Milli takımda ve kayıt yeri doluyken yoktur */
const kirKar = id => { const t = (KIR.find(x => x.id === id) || { t: [{}] }).t[0], [l, y] = (t.k || '').split('-'), S = l && (LIGLER[l] || {})[y]; return S && S.t[t.ad] && YUVA.some(k => !oku(k)) ? { l, y: +y, u: t.ad } : null; };
const KIRK = 'lfs-kirilma', kirSkor = (m, s = m.gol) => `${s[0]}-${s[1]}`, kirDk = m => m.dk === 45 ? 'Devre arası' : `${Math.floor(m.dk) + 1}. dakika`;
const ZORLUK = ['', 'Zor', 'Çok zor', 'Neredeyse imkânsız'];
const kirGiris = () => { const K = oku(KIRK) || {}, n = KIR.filter(m => K[m.id] && K[m.id].b).length; return `<div class="pn"><h2>Kırılma anları</h2><p>İstanbul 2005, devre arası, 3-0 gerideyiz. Gerçek maçlara gerçek dakikasında gir, gerisini sen yaz.</p>${n ? `<p class="kay1">${KIR.length} maçın ${n} tanesini çevirdin.</p>` : ''}<div class="kum"><button id="kirB">Maçını seç</button></div></div>`; };
function kirilma() {
  if (iptal) { iptal(); iptal = null; } D.sz = null; const K = oku(KIRK) || {};
  const n = KIR.filter(m => K[m.id] && K[m.id].b).length;
  kok.innerHTML = `<div class="yol asc"><div class="asu"><b class="aca" lang="en"><i>Legend</i> Football Simulator</b><button id="g">Ana menü</button></div><div class="asb"><h1>Kırılma anları</h1>${n ? `<p class="asa">${KIR.length} maçın ${n} tanesini çevirdin.</p>` : '<p class="asa">Gerçek maç, gerçek kadrolar. Kalan dakikalar senin.</p>'}</div><div class="kir">${KIR.map((m, i) => { const k = K[m.id]; return `<button data-i="${i}" class="${k && k.b ? 'ok' : ''}">${kirImg(m, i > 3 ? 'loading="lazy"' : '')}<strong>${kirSkor(m)}</strong><span><b>${e(m.ad)}</b><span>${e(m.t[0].ad)} - ${e(m.t[1].ad)}</span><small><em>${kirDk(m)}</em><i>${k ? k.b ? `${k.b}. denemede çevirdin` : `${k.d} kez denedin` : ZORLUK[m.zor]}</i></small></span></button>`; }).join('')}</div></div>`;
  $('#g').onclick = giris; kok.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const y = scrollY; gorselGec($('img', b), () => kirMac(KIR[+b.dataset.i], 0, null, () => { kirilma(); scrollTo(0, y); })); }); scrollTo(0, 0);
}
/* Anın sahnesi: gorsel/an-<kimlik>.webp, oyunun kendi motorundan, o maçın formalarıyla. Görseli olmayan anda gece ya da gündüz çekilmiş ortak sahne görünür */
const kirImg = (m, ek = '') => `<img src="gorsel/an-${m.id}.webp" alt="" ${ek} onerror="this.onerror=null;this.src='gorsel/an-${GUNDUZ.includes(m.id) ? 'gun' : 'gece'}.webp'">`;
/* Kalan süre ekrandaki dakikayla tutar: 51. dakikada 39. Sona iki dakika kala gerçek süre yazılır */
const kirSure = m => { if (m.dk >= 90 && m.ag) return 'İlk golü atan kazanır.'; const r = (m.dk < 90 ? 90 : 120) - m.dk, n = m.dk === 45 ? 45 : r < 3 ? Math.round(r) : Math.ceil(r) - 1; return n > 1 ? `${n} dakikan var.` : 'Son dakikan.'; };
/* İki takımın gücü aynı 0-100 ölçeğinde: beş puanlık fark beş puan kadar görünür */
function kirGuc(T) {
  const H = T.map(t => { const v = t.ilk.filter(i => i >= 0).length || 11; return { v, g: Math.round(M.guc(t.oyuncular, t.ilk, t.diz) * 11 / v), h: YARDIMCI.hat(t.oyuncular, t.ilk, t.diz) }; }), [A, B] = H, sat = ([x, a, b], i) => `<div class="gks${i ? ' ht' : ''}"><b>${a}</b><i><u style="width:${a}%"></u></i><span>${x}</span><i><u style="width:${b}%"></u></i><b>${b}</b></div>`, S = [['Güç', A.g, B.g], ...(A.h && B.h ? ['Savunma', 'Orta saha', 'Hücum'].map((x, i) => [x, A.h[i], B.h[i]]) : [])];
  return `<div class="gkb"><b>${e(T[0].ad)}</b><b>${e(T[1].ad)}</b></div>${S.map(sat).join('')}${A.h && B.h && A.v === B.v ? `<p>${e(YARDIMCI.esles(A.h, B.h))}</p>` : ''}`;
}
/* ark: arkadaşının paylaştığı sonuç { s: skor, k: kazandı mı }. gel: Geri'nin açacağı ekran; verilmezse en son nereden gelindiyse orası */
let kirGel = () => giris();
function kirMac(m, hizli, ark, gel) {
  if (gel) kirGel = gel;
  const [A, B] = m.t;
  kok.innerHTML = `<div class="yol kirm"><div class="kmg">${kirImg(m, 'fetchpriority="high"')}<button id="g">Geri</button><p class="kmy"><b>${e(m.ad)}</b><span>${e(m.alt)}</span></p><div class="kmb"><div class="kmk"><span><b>${e(A.ad)}</b><small>Senin takımın</small></span><strong>${kirSkor(m)}</strong><span><b>${e(B.ad)}</b><small>Bilgisayar</small></span></div><p class="kmd">${kirDk(m)}</p></div></div><div class="kmi"><div class="kmc"><h1>${kirSure(m)}</h1>${ark ? `<div class="kma"><p>${ark.k ? `Arkadaşın bu maçı ${ark.s} ile çevirdi.` : `Arkadaşının maçı ${ark.s} bitti, yetmedi.`}</p><p>Sıra sende.</p></div>` : ''}<p class="kmh">${e(m.oyku)}</p><section class="gkr" id="kirH" aria-label="Takımların gücü"></section><details><summary>Gerçekte ne oldu?</summary><p>${e(m.ger)}</p></details><details><summary>Kadro ve kurallar</summary><p>${e(A.ad)} senin. Kadro, yedekler ve kalan değişiklik hakkı o günkü gibi. O günün havası da öyle: takımın her zamankinden inançlı, attığın her gol bu inancı büyütür.</p><div id="kirK"></div></details></div><div class="kmt"><p class="uyari" role="alert"></p><button class="ana" id="bas">Sahaya çık</button></div></div></div>`;
  $('#g').onclick = () => kirGel(); $('#bas').onclick = async () => { const b = $('#bas'); b.disabled = true; try { await kirKur(m); } catch (h) { console.error(h); b.disabled = false; $('.uyari').textContent = 'Kadrolar yüklenemedi. Bağlantını kontrol edip yeniden dokun.'; return; } macEkrani(); }; scrollTo(0, 0); if (hizli) return $('#bas').click();
  const k = $('#kirH'); kirTk(m).then(T => { if (!k.isConnected) return; k.innerHTML = kirGuc(T.map((t, n) => ({ ...t, ilk: t.ilk.map(i => i >= 0 && kirAy(m.t[n].kir).includes(t.oyuncular[i].ad) ? -1 : i) }))); $('#kirK').append(...[...k.querySelectorAll('.ht')].map(x => x.cloneNode(true))); }).catch(() => k.remove());
}
/* Anın iki takımı: kadro, diziliş ve sahadakiler o günkü gibi */
const kirAy = s => (s || '').split(',').filter(Boolean);
async function kirTk(m) {
  const ay = kirAy, H = await Promise.all(m.t.map(t => yilKadro([0, t.ad], { ...t, y: +(t.k || t.s).match(/\d{4}/)[0] }))); 
  for (const [n, t] of m.t.entries()) for (const x of ay(t.ek)) { const [ad, k, u] = x.split(':'), q = (await yilKadro([0, u], { k, y: +k.slice(3) })).L.find(o => o[0] === ad); if (q && !H[n].L.some(o => o[0] === ad)) H[n].L.push(q); }   // ek: devre arasında gelenler, ligin öteki takımının listesinden
  const TK = m.t.map((t, n) => { const L = H[n].L.map(M.oyuncu); return { ad: t.ad, tur: n ? 'Bilgisayar' : 'Senin takımın', yil: '', oyuncular: L, diz: t.diz, ilk: ay(t.on).map(a => L.findIndex(p => p.ad === a)), anlayis: n && m.gol[1] > m.gol[0] ? -1 : 0, pas: 1, pres: 1, sert: 1 }; }); giydir(TK, m.t.map(t => [t.ad, (t.k || t.s).match(/\d{4}/)[0]])); m.t.forEach((t, n) => { if (t.fr) { const [r, s, d, sort] = t.fr; TK[n].renk = r; TK[n].fr = { r, s, d, sort }; } }); return TK;
}
async function kirKur(m) {
  const ay = kirAy, T = await kirTk(m); D.iki = false; D.secme = false; D.tk = T;
  D.sz = { kir: m.id, an: m, hava: { gece: !GUNDUZ.includes(m.id), yag: false }, yazi: m.ad + '.', kural: { lg: 'X', yl: +(m.t[0].k || m.t[0].s).match(/\d{4}/)[0], hak: m.hak, altin: !!m.ag, saha: m.ev ? 0 : m.sahaR ? 1 : -1, uzatma: !!m.uz, ...(m.ilk ? { ilk: m.ilk, dis: m.dg !== 0, ev: m.sahaR ? 1 : 0 } : {}), durum: { ruh: m.ruh, dk: m.dk, gol: m.gol, ol: m.ol, pen: m.pen, tk: m.t.map(t => ({ cik: ay(t.cik), kir: ay(t.kir), yok: ay(t.yok) })) } },
    geri: () => kirMac(m), taktik() {}, not: m.ilk ? ' ' : '' /* maç ekranı doldurur: YARDIMCI.turNotu */, devam: kirilma,
    bitti: q => { const K = oku(KIRK) || {}, k = K[m.id] || (K[m.id] = { d: 0, b: 0 }); if (!k.b) { k.d++; if (q.kazanan === 0) k.b = k.d; } yazKayit(KIRK, K); },
    sonNot: q => q.kazanan === 0 ? `Başardın. ${m.ger}` : `Bu kez olmadı. ${m.ger}`,
    toren: m.kupa ? (q, dv) => { const A = q.tk[0], L = q.sahadakiler(A).map(([o]) => o), k = L.find(o => o.ad === m.kpt) || kaptan({ ad: m.t[0].ad, ilk: L.map((_, i) => i), L: L.map(o => [o.ad, 0, 0, o.yas, o.ov]) }); torenCiz({ r: forma(m.t[0].ad, +(m.t[0].k || m.t[0].s).match(/\d{4}/)[0]), ust: 'Tarihi sen yazdın', ad: m.t[0].ad, alt: m.kupa, kpt: k.ad || k[0], yazi: `${e(m.t[1].ad)} karşısında ${kirSkor(m)} iken aldın, ${A.gol}-${q.tk[1].gol} bitti.${q.penalti ? ` Penaltılar ${q.penalti.g.join('-')}.` : ''}`, L: L.map(o => o.ad) }, dv); } : null,
    ekBtn: 'Paylaş', ekYap: q => paylas({ url: anKod(m, q), ust: m.ad, baslik: q.kazanan === 0 ? 'Tarihi ben yazdım' : 'Tarihe yetişemedim', sol: [kirDk(m), kirSkor(m)], sag: ['Maç sonu', `${q.tk[0].gol}-${q.tk[1].gol}`], yazi: `${m.ad}: ${kirDk(m).toLocaleLowerCase('tr')} ${kirSkor(m)} iken aldım, ${q.tk[0].gol}-${q.tk[1].gol} bitti. ${q.kazanan === 0 ? 'Sen de çevirebilir misin?' : 'Sen çevirebilir misin?'}`, satir: [`${m.t[0].ad} - ${m.t[1].ad}`, q.penalti ? `Penaltılar ${q.penalti.g.join('-')}` : '', ...q.olay.filter(o => o.tur === 'gol' && o.t === 0 && !m.ol.some(z => z[1] === o.o.ad && '' + z[2] === o.dk)).slice(0, 5).map(o => `${o.dk}' ${o.o.ad}${o.kendi ? ' (kendi kalesine)' : ''}`)].filter(Boolean), renk: D.tk[0].renk }) };
}
