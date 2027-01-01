'use strict';
/* Kupa ve lig: fikstür, puan durumu, eleme ağacı, maçlar arası yorgunluk / ceza / sakatlık. Ekrandan bağımsızdır.
   Oyuncu: [ad, no, mevkiler, yaş, güç, özellikler, takım yazısı, 0, yıl]. Durum (d): k kondisyon, m moral, sk sakat maç sayısı, cz ceza, sr sarı, o maç, g gol, a asist, n not toplamı */
(function (g) {
const M = g.MOTOR || require('./motor.js'), kis = M.kis, R = Math.random;
const karistir = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SATIS = .6;
/* Fiyat, milyon €. 60 güç 2,5; 70 güç 8; 80 güç 25; 90 güç 79. */
const fiyat = ov => { const p = 25 * Math.exp((ov - 80) * .115); return p < 10 ? Math.max(.1, Math.round(p * 10) / 10) : Math.round(p); };
const para = v => v.toLocaleString('tr', { maximumFractionDigits: v < 10 ? 1 : 0 }) + ' M €';
const durum = () => ({ k: 100, m: 55, sk: 0, cz: 0, sr: 0, o: 0, g: 0, a: 0, n: 0 });
/* yl ya da yil: takımın yılı. Diziliş seçilirken döneminin alışkanlığına da bakılır */
function takim(t) { const L = t.L.map(M.oyuncu), o = t.diz && !t.ilk ? { diz: t.diz, ilk: M.yerlestir(L, L.map((_, i) => i), t.diz) } : M.otoDiz(L, t.yl || t.yil); return { anlayis: 0, pas: 1, pres: 1, sert: 1, yon: 0, terc: 0, insan: null, ...t, diz: t.diz || o.diz, ilk: t.ilk || o.ilk, d: t.L.map(durum), guc: M.guc(L, t.ilk || o.ilk, t.diz || o.diz) }; }

/* ---------- fikstür ---------- */
/* Ligler. kod: [ad, ülke, yerel kupa, { ust: yükselinen lig, tak: tek takvim yılında oynanan yıllar, avr: 0 ise Avrupa kupası yok, eski: [yıl, o yıla kadarki ad] }] */
const LIGA = {
  TR: ['Türkiye', 'Türkiye', 'Türkiye Kupası'], EN: ['İngiltere', 'İngiltere', 'FA Cup'], ES: ['İspanya', 'İspanya', 'Kral Kupası'], IT: ['İtalya', 'İtalya', 'İtalya Kupası'], DE: ['Almanya', 'Almanya', 'Almanya Kupası'], FR: ['Fransa', 'Fransa', 'Fransa Kupası'],
  D2: ['Almanya 2.', 'Almanya', 'Almanya Kupası', { ust: 'DE', avr: 0 }], D3: ['Almanya 3.', 'Almanya', 'Almanya Kupası', { ust: 'D2', avr: 0 }],
  NL: ['Hollanda', 'Hollanda', 'Hollanda Kupası'], PT: ['Portekiz', 'Portekiz', 'Portekiz Kupası'], BE: ['Belçika', 'Belçika', 'Belçika Kupası'], SC: ['İskoçya', 'İskoçya', 'İskoçya Kupası'], GR: ['Yunanistan', 'Yunanistan', 'Yunanistan Kupası'], CH: ['İsviçre', 'İsviçre', 'İsviçre Kupası'], AT: ['Avusturya', 'Avusturya', 'Avusturya Kupası'],
  SE: ['İsveç', 'İsveç', 'İsveç Kupası', { tak: 9999 }], NO: ['Norveç', 'Norveç', 'Norveç Kupası', { tak: 9999 }], DK: ['Danimarka', 'Danimarka', 'Danimarka Kupası', { tak: 1991 }], PL: ['Polonya', 'Polonya', 'Polonya Kupası'], CZ: ['Çekya', 'Çekya', 'Çekya Kupası', { eski: [1993, 'Çekoslovakya'] }], RO: ['Romanya', 'Romanya', 'Romanya Kupası'],
  RS: ['Sırbistan', 'Sırbistan', 'Sırbistan Kupası', { eski: [2006, 'Yugoslavya'] }], HR: ['Hırvatistan', 'Hırvatistan', 'Hırvatistan Kupası'], RU: ['Rusya', 'Rusya', 'Rusya Kupası', { tak: 2011, eski: [1992, 'Sovyetler Birliği'] }], UA: ['Ukrayna', 'Ukrayna', 'Ukrayna Kupası', { tak: 1992 }],
  BR: ['Brezilya', 'Brezilya', 'Brezilya Kupası', { tak: 9999, avr: 0 }], SA: ['Suudi Arabistan', 'Suudi Arabistan', 'Kral Kupası', { avr: 0 }],
  E2: ['İngiltere 2.', 'İngiltere', 'FA Cup', { ust: 'EN', avr: 0 }], E3: ['İngiltere 3.', 'İngiltere', 'FA Cup', { ust: 'E2', avr: 0 }], S2: ['İspanya 2.', 'İspanya', 'Kral Kupası', { ust: 'ES', avr: 0 }], I2: ['İtalya 2.', 'İtalya', 'İtalya Kupası', { ust: 'IT', avr: 0 }], F2: ['Fransa 2.', 'Fransa', 'Fransa Kupası', { ust: 'FR', avr: 0 }], T2: ['Türkiye 2.', 'Türkiye', 'Türkiye Kupası', { ust: 'TR', avr: 0 }] };
/* Şampiyonun ligin ilk sırasındaki takım olmadığı sezonlar: çoğunda şampiyonu sezon sonundaki eleme maçları belirledi. null: unvan geri alındı, kimseye verilmedi */
const SAMPX = {
  BE: { 2010: 'Genk', 2013: 'Anderlecht', 2014: 'KAA Gent', 2021: 'Club Brugge', 2022: 'Antwerp', 2023: 'Club Brugge', 2024: 'Union Saint-Gilloise', 2025: 'Club Brugge' },
  CH: { 1989: 'Grasshoppers', 1990: 'Grasshoppers', 1991: 'Sion', 1992: 'Aarau', 1993: 'Servette', 1996: 'Sion', 2000: 'Grasshoppers' },
  AT: { 1986: 'Rapid Wien', 1990: 'Austria Wien', 1991: 'Austria Wien', 1992: 'Austria Wien', 2023: 'Sturm Graz', 2025: 'LASK' },
  SE: { 1983: 'Göteborg', 1985: 'Örgryte IS', 1987: 'Göteborg', 1989: 'IFK Norrköping', 1992: 'AIK' },
  DK: { 1991: 'Lyngby', 1994: 'Aalborg', 2017: 'Midtjylland', 2022: 'Kopenhag', 2024: 'Kopenhag' },
  PL: { 2001: 'Legia Varşova', 2014: 'Lech Poznań', 2016: 'Legia Varşova', 2017: 'Legia Varşova', 2018: 'Piast Gliwice' },
  SA: { 2003: 'Al-Shabab', 2004: 'Al Hilal', 2006: 'Al Ittihad' },
  CZ: { 2021: 'Viktoria Plzeň' },
  RS: { 1994: 'Kızılyıldız', 2016: 'Partizan' },
  GR: { 2022: 'AEK Atina' },
  RO: { 2020: 'CFR Cluj' },
  HR: { 2000: 'Hajduk Split' },
  IT: { 2004: null },
  FR: { 1992: null },
  NL: { 2019: null },
  UA: { 2021: null } };
/* Bir ligin o yılki gerçek şampiyonu */
const sampiyonu = (l, y) => { const x = (SAMPX[l] || {})[y]; if (x !== undefined) return x; const t = ((g.LIGLER || {})[l] || {})[y]; return t ? Object.keys(t.t).find(u => t.t[u][1] === 1) || null : null; };
const ligOz = l => LIGA[l][3] || {}, BUYUK = ['TR', 'EN', 'ES', 'IT', 'DE', 'FR'];
/* Ülkenin birinci ligi. ZINCIR: bir ülkenin ligleri yukarıdan aşağıya */
const birinci = l => { while (ligOz(l).ust) l = ligOz(l).ust; return l; }, ZINCIR = ['DE', 'EN', 'ES', 'IT', 'FR', 'TR'].map(l => { const z = [l]; for (let a; (a = Object.keys(LIGA).find(x => ligOz(x).ust === z[z.length - 1]));) z.push(a); return z; });
/* İkinci takımlar (Barcelona Atlètic, Bayern II) üst lige çıkamaz */
const yedekMi = u => / (B|II|2)$|Castilla$|Barcelona Atlètic$|^Bilbao Athletic$|^Sevilla Atlético$|Amateure?$/.test(u);
/* p: son bileti play-off'la alan kulüp. undefined: o yıl play-off yok; null: play-off'u üst ligin takımı kazandı, üçüncü bilet boşa gitti */
const cikan = (T, c, p) => { const L = T.filter(u => !yedekMi(u)); return p === undefined ? L.slice(0, c) : [...L.slice(0, c - 1), ...(p ? [p] : [])]; };
/* Alt lig play-off'u: [o yıldan başlayarak, bu ligden kaç takım, üst ligden kaç takım]. İngiltere'de 1986-87'de başladı, ilk iki yıl dördüncü takım üst ligin düşme hattının hemen üstündeydi. 2026-27'den beri ikinci ligde altı takım (Vikipedi, EFL play-offs) */
const PLAYOF = { E2: [[1986, 3, 1], [1988, 4, 0], [2026, 6, 0]], E3: [[1986, 3, 1], [1988, 4, 0]] };
/* { oto: doğrudan çıkan, n, ust }. c: o yaz gerçekte çıkan kulüp sayısı */
const playof = (l, y, c) => { const x = (PLAYOF[l] || []).filter(x => x[0] <= y).pop(); return x ? { oto: x[2] ? 2 : Math.max(1, c - 1), n: x[1], ust: x[2] } : null; };
const ligAd = (l, y) => { const o = ligOz(l).eski; return (o && y < o[0] ? o[1] : LIGA[l][0]) + ' Ligi'; };
const sezonAd = (y, l) => l && y < (ligOz(l).tak || 0) ? String(y) : `${y}-${y === 1999 ? 2000 : String((y + 1) % 100).padStart(2, '0')}`;
const tekrar = n => n <= 10 ? 4 : n <= 13 ? 3 : 2;   // küçük ligler gerçekte de aynı rakiple 3-4 kez oynar
/* cift: false tek devre, true iki devre, sayı ise o kadar devre */
function fikstur(ids, cift) {
  const a = ids.slice(); if (a.length % 2) a.push(-1); const n = a.length, T = [];
  for (let h = 0; h < n - 1; h++) { const m = []; for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x >= 0 && y >= 0) m.push((i ? i % 2 : h % 2) ? [y, x, null] : [x, y, null]); } T.push(m); a.splice(1, 0, a.pop()); }
  const R = []; for (let k = 0; k < (cift === true ? 2 : cift || 1); k++) R.push(...T.map(m => m.map(([x, y]) => k % 2 ? [y, x, null] : [x, y, null]))); return R;
}
/* ---------- kulübün o yılki adı ---------- */
/* Kulübün oyundaki adı kimliğidir: kayıtlar, renkler, veri dosyaları hep onu kullanır. Ekranda sezonun yılındaki adı görünür. Satır: "oyundaki ad:yıl=ad,yıl=ad", o yıl dahil o ada kadar. Boş ad oyundaki addır, son yıldan sonrası da öyle. 2100: her yıl.
   Kaynak o sezonların Vikipedi lig sayfalarındaki yazılış, emin olunmayan yazılmadı. Yalnızca sponsor adı değişenler alınmadı. Tüzel sözcüklü uzun adlar (Club Deportivo, Futebol Clube) 2100 satırıyla kısalır; kısası başka bir kulübün adıysa (Politehnica Iași) uzun ad kalır. araclar/denetim.js 9 ikisine de bakar */
const DONEM = Object.fromEntries(`
  İstanbul Başakşehir:2013=İstanbul BB|Ankaraspor:2003=BB Ankaraspor,2013=,2019=Osmanlıspor|Hacettepe:2007=Gençlerbirliği OFTAŞ|Akhisar Belediyespor:2017=,2100=Akhisarspor|Erzurumspor F.K.:2021=BB Erzurumspor|
  Gaziantep:2016=Gaziantep BB,2018=Gazişehir Gaziantep|Bodrum:2022=Bodrumspor|İstanbul Güngörenspor:2009=Güngören Belediyespor|Siirtspor:2000=Siirt Jetpaspor|Yimpaş Yozgatspor:2001=,2100=Yozgatspor|
  Dardanel Spor:2100=Çanakkale Dardanelspor|Zonguldak Kömürspor:2000=Zonguldakspor|Aydınspor 1923:2005=Aydınspor|Salzburg:2004=Austria Salzburg|Linz:1990=VÖEST Linz,1992=Stahl Linz,2100=FC Linz|
  SKN St. Pölten:1993=VSE St. Pölten|FC Wacker Innsbruck:2006=Wacker Tirol|Kärnten:1995=Austria Klagenfurt|Genk:1987=Winterslag|Beerschot:1998=Germinal Ekeren,2010=Germinal Beerschot|
  Waasland-Beveren:2021=,2100=SK Beveren|Royal Excel Mouscron:2015=Mouscron-Péruwelz|Zuid-West-Vlaanderen:2100=Racing Harelbeke|RWDM Brussels:2100=RWD Molenbeek|Club Athletico Paranaense:2018=Atlético Paranaense,2100=Athletico Paranaense|
  Grêmio Barueri Futebol:2009=Grêmio Barueri,2010=Grêmio Prudente,2100=Grêmio Barueri|Zbrojovka Brno:1991=,1998=Boby Brno|Viktoria Plzeň:1988=Škoda Plzeň|Zlín:1995=Svit Zlín,2001=,2008=Tescoma Zlín,2014=,2021=Fastav Zlín,2022=Trinity Zlín|SFC Opava:1997=Kaučuk Opava|
  Příbram:1997=,1999=Dukla Příbram,2006=Marila Příbram|1. FC Slovácko:2003=Synot|Hvězda Cheb:1989=RH Cheb,2100=Union Cheb|KFC Uerdingen 05:1994=Bayer 05 Uerdingen|SpVgg Greuther Fürth:1995=SpVgg Fürth|
  Paderborn 07:1984=TuS Schloß Neuhaus|Remscheid:1986=BV Lüttringhausen|Rot Weiss Ahlen:2005=LR Ahlen|Lokomotive Leipzig:1990=,2003=VfB Leipzig|SCC Berlin:2100=SC Charlottenburg|
  Nordsjælland:2002=Farum BK|Sønderjyske Fodbold:2001=Haderslev FK|Leyton Orient:1986=Orient|Chester City:1982=Chester|Espanyol:1993=Español|
  Deportivo de A Coruña:2025=Deportivo La Coruña|Real Madrid Castilla:1990=Castilla,1996=Real Madrid B|Atlético Madrid B:1989=Atlético Madrileño|Barcelona Atlètic:1990=,2007=Barcelona B,2009=,2021=Barcelona B|Real Zaragoza B:1990=Deportivo Aragón|
  Puertollano:1990=Calvo Sotelo|Dinamo Zagreb:1991=,1998=Croatia Zagreb|NK Inter Zaprešić:2002=Inker Zaprešić|NK Varteks:2009=,2100=Varaždin|NK Istra 1961:2004=Pula 1856,2006=Pula|
  AZ Alkmaar:1985=AZ '67|ADO Den Haag:1991=FC Den Haag|Dordrecht:1988=DS '79,1991=SVV/Dordrecht '90,2001=Dordrecht '90|PEC Zwolle:1981=,1989=PEC Zwolle '82,2011=FC Zwolle|Odds:2012=Odd Grenland|
  GKS Tychy:1994=,1996=Sokół Tychy|Wisła Płock:1999=Petrochemia Płock,2001=Orlen Płock|LKS Nieciecza:2015=Termalica Bruk-Bet Nieciecza,2100=Bruk-Bet Termalica Nieciecza|B-SAD:2019=Belenenses SAD|Steaua Bükreş:2016=,2100=FCSB|
  U Craiova 1948:2011=FC Universitatea Craiova,2100=FCU 1948 Craiova|Progresul București:1993=,2006=Național București|Caracal:1994=Electroputere Craiova,2100=Extensiv Craiova|Astra Giurgiu:2011=Astra Ploiești|CSM Unirea Alba Iulia:2004=Apulum Alba Iulia,2100=Unirea Alba Iulia|
  CS Mioveni:2007=Dacia Mioveni|CSM Politehnica Iași:2015=CSMS Iași|Politehnica Timișoara:2001=,2003=Politehnica AEK Timișoara|Bihor Oradea:2001=,2003=FC Oradea|Daco-Getica:2017=Juventus București|
  CS Inter Ilfov:2021=Academica Clinceni|Smederevo 1924:2003=Sartid,2100=Smederevo|Radnički 1923:2001=Radnički Kragujevac|Spartak Subotica:2008=,2012=Spartak Zlatibor Voda|Mladost Novi Sad:2022=Mladost GAT|
  Zorya Luhansk:1989=Zaria Voroshilovgrad,1994=Zorya-MALS Luhansk|Krylia Sovetov Samara:1990=Krylia Sovetov Kuybyshev|Zimbru Chișinău:1990=Nistru Kishinev|Akhmat Grozny:2016=Terek Grozny|Spartak Vladikavkaz:1994=,1995=Spartak-Alania Vladikavkaz,2002=Alania Vladikavkaz,2003=Spartak-Alania Vladikavkaz,2100=Alania Vladikavkaz|
  Rostov:2002=Rostselmash|Ural Yekaterinburg:1996=Uralmash Yekaterinburg|Tyumen:1995=Dynamo-Gazovik Tyumen|Luch-Energiya Vladivostok:1993=Luch Vladivostok|Nizhny Novgorod:2021=,2025=Pari Nizhny Novgorod|
  Zirka Kropyvnytskyi:2003=Zirka Kirovohrad|Arsenal Kyiv:1995=CSKA-Borysfen Kyiv,2000=CSKA Kyiv|Mariupol:2001=Metalurh Mariupol,2016=Illichivets Mariupol|Hoverla Uzhhorod:2009=Zakarpattia Uzhhorod|Oleksandriya:2001=Polihraftekhnika Oleksandriya|
  Stal Kamianske:2015=Stal Dniprodzerzhynsk|Metalist 1925 Kharkiv:2008=FC Kharkiv|Vorskla Poltava:2002=,2004=Vorskla-Naftohaz Poltava|Ars et Labor Ferrara:2024=SPAL|Livorno 1915:2020=Livorno|
  Treviso 1993:2008=Treviso|Delfino Pescara 1936:2008=Pescara|Avellino 1912:2008=Avellino|Foggia 1920:2018=Foggia|Parma 1913:2014=Parma|Reggiana 1919:2018=Reggiana|Salernitana 1919:2010=Salernitana|Reggina 1914:2018=Reggina|
  Gütersloh 2000:1999=Gütersloh|Elista:2100=Uralan Elista|Leon Saturn:2100=Saturn Ramenskoye|AlzanoCene:2100=Alzano Virescit|Gümüşhanespor:2100=Gümüşhane Doğanspor|
  Racing Club de France Football:1986=,1988=Matra Racing|R. Jet Wavre:1987=Racing Jet Bruxelles|Boldklubben:2100=B 1909|DSV Leoben:1984=Donawitzer SV Alpine|Benešov:1994=Švarc Benešov|
  Club Atlético Osasuna:2100=Osasuna|Sociedad Deportiva Compostela:2100=Compostela|Club Deportivo Numancia de Soria:2100=Numancia|Unión Deportiva Almería:2100=Almería|Sociedad Deportiva Huesca:2100=Huesca|Racing de Santander:2100=Racing Santander|Sporting de Gijón:2100=Sporting Gijón|Recreativo de Huelva:2100=Recreativo|Centre d'Esports Sabadell:2100=Sabadell|Cultural y Deportiva Leonesa:2100=Cultural Leonesa|Sestao Sport Club:2100=Sestao|
  Unione Sportiva Catanzaro:2100=Catanzaro|Montpellier Hérault Sport Club:2100=Montpellier|Sporting Toulon Var:2100=Toulon|Stade Malherbe Caen:2100=Caen|En Avant de Guingamp:2100=Guingamp|Sochaux-Montbéliard:2100=Sochaux|Nîmes Olympique:2100=Nîmes|Stade Brestois 29:2100=Brest|Stade Lavallois:2100=Laval|Stade Rennais:2100=Rennes|Stade de Reims:2100=Reims|Evian Thonon Gaillard:2100=Evian|
  Schiedamse Voetbal Vereniging:2100=SVV|Associação Académica de Coimbra –:2100=Académica|Clube Desportivo das Aves:2100=Aves|Associação Naval 1º de Maio:2100=Naval|AVS Futebol SAD:2100=AVS|Lokeren Oost-Vlaanderen:2100=Lokeren|K. Waterschei Thor Genk:2100=Waterschei Thor|Racing White Daring Molenbeek:2100=RWDM|Molenbeek Brussels Strombeek:2100=FC Brussels|Verbroedering Dender Eendracht Hekelgem:2100=Dender|Royale Union Tubize-Braine:2100=Tubize|K. Beringen-Heusden-Zolder:2100=Heusden-Zolder|Verbroedering Geel:2100=Geel|
  Inverness Caledonian Thistle:2100=Inverness|Athlitiki Enosi Larissa:2100=Larissa|Iraklis Thessalonikis:2100=Iraklis|Ethnikos Asteras Kaisarianis:2100=Ethnikos Asteras|Akratitos Ano Liosia:2100=Akratitos|Proodeftiki Neolaia:2100=Proodeftiki|Pierikos Katerinis:2100=Pierikos|Neusiedl am See 1919:2100=Neusiedl am See|
  Skeid Fotball:2100=Skeid|Mjøndalen Fotball:2100=Mjøndalen|Kongsvinger IL Toppfotball:2100=Kongsvinger|Fyllingen Fotball:2100=Fyllingen|Sandefjord Fotball:2100=Sandefjord|Ranheim Fotball:2100=Ranheim|KFUM-Kameratene Oslo:2100=KFUM Oslo|
  Dyskobolia Grodzisk Wielkopolski:2100=Dyskobolia|KSZO Ostrowiec Świętokrzyski:2100=KSZO Ostrowiec|Świt Nowy Dwór Mazowiecki:2100=Świt Nowy Dwór|GKS 1962 Jastrzębie:2100=GKS Jastrzębie|Podbeskidzie Bielsko-Biała:2100=Podbeskidzie|Slovácká Slavia Uherské Hradiště:2100=Slovácká Slavia|AFK Atlantic Lázně Bohdaneč:2100=Lázně Bohdaneč|1. FC Tatran Prešov:2100=Tatran Prešov|DAC 1904 Dunajská Streda:2100=Dunajská Streda|
  CSM Ceahlăul Piatra Neamț:2100=Ceahlăul|Sportul Studențesc București:2100=Sportul Studențesc|CS Gaz Metan Mediaș:2100=Gaz Metan Mediaș|CS Pandurii Târgu Jiu:2100=Pandurii|Internațional Curtea de Argeș:2100=Curtea de Argeș|ASA 2013 Târgu Mureș:2100=ASA Târgu Mureș|CS Concordia Chiajna:2100=Concordia Chiajna|Olimpia MCMXXI Satu Mare:2100=Olimpia Satu Mare|ASC Corona 2010 Brașov:2100=Corona Brașov|Sepsi OSK Sfântu Gheorghe:2100=Sepsi|
  Metalac Gornji Milanovac:2100=Metalac|NK Hrvatski Dragovoljac:2100=Hrvatski Dragovoljac|NK Pomorac Kostrena:2100=Pomorac|KAMAZ Naberezhnye Chelny:2100=KAMAZ|PFC Spartak Nalchik:2100=Spartak Nalchik|MFC Kremin Kremenchuk:2100=Kremin|FSC Bukovyna Chernivtsi:2100=Bukovyna|PFC Nyva Vinnytsia:2100=Nyva Vinnytsia|Naftovyk-Ukrnafta Okhtyrka:2100=Naftovyk Okhtyrka|Epitsentr Kamianets-Podilskyi:2100=Epitsentr|
  SSV Ulm 1846 Fußball:2100=SSV Ulm 1846|1. FC Heidenheim 1846:2100=1. FC Heidenheim|SG Sonnenhof Großaspach:2100=Großaspach|Associação Desportiva São Caetano:2100=São Caetano|Guarani Futebol Clube:2100=Guarani|Associação Atlética Ponte Preta:2100=Ponte Preta|Paysandu Sport Club:2100=Paysandu|Brasiliense Futebol Clube:2100=Brasiliense|Santa Cruz Futebol Clube:2100=Santa Cruz|Sport Club do Recife:2100=Sport Recife|Associação Portuguesa de Desportos:2100=Portuguesa|Ipatinga Futebol Clube:2100=Ipatinga|Esporte Clube Santo André:2100=Santo André|Ceará Sporting Club:2100=Ceará|Atlético Clube Goianiense:2100=Atlético Goianiense|Centro Sportivo Alagoano:2100=CSA|Clube do Remo:2100=Remo|
  Ohod Club:2100=Ohod|Hajer Club:2100=Hajer|Damac Club:2100=Damac|Al Okhdood Club:2100=Al Okhdood|Al-Diriyah Club:2100=Al-Diriyah|TKİ Tavşanlı Linyitspor:2100=Tavşanlı Linyitspor|
  MKE Kırıkkalespor:1980=Kırıkkalespor|Bayern Munich II:2100=Bayern Münih II|SV Werder Bremen II:2100=Werder Bremen II`.replace(/\n\s*/g, '').split('|').map(s => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1).split(',').map(x => x.split('=')).map(([y, ad]) => [+y, ad])]; }));
/* Yıl bilinmiyorsa yalnızca her yıl geçerli olan ad kullanılır */
const kulAd = (u, y) => { const L = DONEM[u]; if (!L) return u; const x = y ? L.find(x => y <= x[0]) : L.length < 2 && L[0][0] === 2100 && L[0]; return x && x[1] || u; };
/* Kulübün oyundaki adı ve bilinen bütün öteki adları: arama hepsini dener */
const kulAdlar = u => [...new Set([u, ...(DONEM[u] || []).map(x => x[1]).filter(Boolean)])];
/* Türkçe ek yeni ada uyar: Başakşehir'i -> Belediyespor'u */
const ekUydur = (ad, k) => {
  const s = ad.split(/[ /-]/).pop().replace(/^II$/, 'iki').replace(/.*(\d)$/, (_, n) => ['doksan', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'][n]).toLocaleLowerCase('tr').normalize('NFC'), V = s.match(/[aeıioöuüáéíóúăâîěý]/g), h = V ? V[V.length - 1] : 'e', unlu = !V || /[aeıioöuüáéíóúăâîěý]$/.test(s), kalin = /[aıouáóúăâ]/.test(h), a = kalin ? 'a' : 'e', i = /[oóuú]/.test(h) ? 'u' : /[öü]/.test(h) ? 'ü' : kalin ? 'ı' : 'i', t = !unlu && /[fstkçşhp]$/.test(s) ? 't' : 'd';
  if (/^y?[ıiuü]$/.test(k)) return (unlu ? 'y' : '') + i; if (/^n?[ıiuü]n$/.test(k)) return (unlu ? 'n' : '') + i + 'n'; if (/^y?[ae]$/.test(k)) return (unlu ? 'y' : '') + a; if (/^y?l[ae]$/.test(k)) return (unlu ? 'y' : '') + 'l' + a;
  const m = k.match(/^[dt][ae](n|ki)?$/); return m ? t + a + (m[1] || '') : /^l[ıiuü]$/.test(k) ? 'l' + i : k;
};
/* Yazının içindeki kulüp adlarını o yılki adına çevirir. Adı içinde başka kulübün adı geçen kulüpler (Rostov, SKA Rostov-on-Don) ve çevrilmiş adlar olduğu gibi kalır. Şehir ve stat adına kulupYer'in koyduğu görünmez işaret onları korur */
let donemR = null; const BUYUK_ = {}, kac = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), isaret = '\u2060';
const donemKur = () => {
  const K = Object.keys(DONEM), kok = new RegExp(`(?<![\\p{L}\\d])(${K.map(kac).join('|')})(?![\\p{L}])`, 'u'), H = new Set(K); for (const u of K) for (const x of DONEM[u]) if (x[1]) H.add(x[1]);
  const bak = u => { if (!DONEM[u] && kok.test(u)) H.add(u); }; for (const l in g.LIGLER || {}) for (const y in g.LIGLER[l]) for (const u in g.LIGLER[l][y].t) bak(u); if (g.TAKIM) for (const t of g.TAKIM.k) bak(t[1]);
  for (const u of [...H]) if (u.length > 3) for (const b of [u.toLocaleUpperCase('tr'), u.toUpperCase()]) if (b !== u && !H.has(b)) { H.add(b); if (DONEM[u]) BUYUK_[b] = u; }
  return donemR = new RegExp(`(?<![\\p{L}\\d])(${[...H].sort((a, b) => b.length - a.length).map(kac).join('|')})(?![\\p{L}${isaret}]| şehri)(?:(['’])(\\p{L}+))?`, 'gu'); };
const donemYaz = (s, y) => typeof s !== 'string' || s.length < 3 ? s : s.replace(donemR || donemKur(), (q, u, k, ek) => { const b = BUYUK_[u], a = b || u, ad = kulAd(a, y); if (ad === a) return q; const s = ad + (k ? k + ekUydur(ad, b ? ek.toLocaleLowerCase('tr') : ek) : ''); return b ? s.toLocaleUpperCase('tr') : s; });
const kulupYer = s => s.replace(donemR || donemKur(), (q, u, k, ek) => u + isaret + (k ? k + ek : ''));

/* O yılın kuralları. c.yl: yıl, c.lg: lig (X: uluslararası). Galibiyet eskiden 2 puandı, değişiklik hakkı 1995'e kadar 2, 2020'ye kadar 3'tü */
const UCPUAN = { EN: 1981, TR: 1987, IT: 1994, FR: 1994, X: 1994 };
const hakY = c => !c.yl ? 5 : c.yl < 1995 ? 2 : c.yl < 2020 ? 3 : 5, puanY = c => c.yl && c.yl < (UCPUAN[c.lg] || 1995) ? 2 : 3;
/* İkili averaj: puanı eşit takımları önce kendi aralarındaki maçlar ayırır. Lig ve ilk yıl, Vikipedi lig sayfaları: İspanya tabloları 1975-76'da da böyle (Las Palmas -4 ile Zaragoza'nın üstünde), İtalya 2005-06 (ikinci lig bir yıl önce), Türkiye 2001-02. Kaynağı bulunmayan ligde genel averaj sayılır */
const IKILI = { ES: 1975, S2: 1975, IT: 2005, I2: 2004, TR: 2001, T2: 2001 }, ikili = c => c.tip === 'lig' && !!c.yl && c.yl >= (IKILI[c.lg] || 9999);
/* Kaçıncı sarı kart bir maç ceza getirir. Lig: [o yıldan başlayarak, sayı], alt lig ülkesininkini kullanır. AVR: UEFA kupaları. İtalya 2015-16'ya kadar dört, UEFA 2026-27'ye kadar üç, Almanya'da beş 1993-94'ten beri (DFB), Fransa'da 2025-26'dan beri (önceki kural on maçta üçtü, sayı dört kaldı). Yazılmayan ülkede dört */
const SARI = { EN: [[0, 5]], ES: [[0, 5]], DE: [[1993, 5]], IT: [[2015, 5]], FR: [[2025, 5]], AVR: [[0, 3], [2026, 4]] };
const sariSinir = c => { const kk = c.kar && c.tip === 'kupa'; if (c.tip !== 'lig' && !kk) return 2; const k = kk ? c.kod === 'cl' || c.kod === 'uefa' ? 'AVR' : '' : c.lg && LIGA[c.lg] ? birinci(c.lg) : '', x = c.yl && SARI[k] && SARI[k].filter(x => x[0] <= c.yl).pop(); return x ? x[1] : 4; };
/* sonuç: [gol, gol, penaltı, penaltı, kazanan (0/1/-1), uzatma mı, galibiyetin puanı (yoksa 3), ikili averaj sayılan ligde 1] */
function tablo(ids, maclar) {
  const S = {}; ids.forEach(i => S[i] = { i, o: 0, g: 0, b: 0, m: 0, a: 0, y: 0, p: 0, f: [] });
  for (const [x, y, s] of maclar) if (s && S[x] && S[y]) { const f = (z, a, b) => { z.o++; z.a += a; z.y += b; a > b ? (z.g++, z.p += s[6] || 3, z.f.push('G')) : a < b ? (z.m++, z.f.push('M')) : (z.b++, z.p++, z.f.push('B')); }; f(S[x], s[0], s[1]); f(S[y], s[1], s[0]); }
  const avr = (a, b) => (b.a - b.y) - (a.a - a.y) || b.a - a.a || a.i - b.i, T = Object.values(S).sort((a, b) => b.p - a.p || avr(a, b)); if (!maclar.some(m => m[2] && m[2][7])) return T;
  /* Puanı eşit takımlar aralarındaki bütün maçları oynadıysa sırayı o maçlar belirler. ik: averajı daha iyi olanın üstünde */
  for (let i = 0, j; i < T.length; i = j) { for (j = i + 1; j < T.length && T[j].p === T[i].p;) j++; if (j - i < 2 || !T[i].o) continue; const G = T.slice(i, j), id = new Set(G.map(x => x.i)), H = maclar.filter(m => id.has(m[0]) && id.has(m[1])); if (H.length < G.length * (G.length - 1) || H.some(m => !m[2])) continue;
    const K = Object.fromEntries(tablo([...id], H.map(m => [m[0], m[1], m[2].slice(0, 7)])).map(x => [x.i, x])); G.sort((a, b) => { const x = K[a.i], y = K[b.i]; return y.p - x.p || (y.a - y.y) - (x.a - x.y) || y.a - x.a || avr(a, b); }); G.forEach((x, n) => { T[i + n] = x; if (G.slice(n + 1).some(y => avr(x, y) > 0)) x.ik = 1; }); }
  return T;
}

/* ---------- kurulum ---------- */
function ligKur(ad, takimlar, cift) { return { v: 1, tip: 'lig', ad, cift, sezon: 1, takimlar, tur: fikstur(karistir(takimlar.map((_, i) => i)), cift).map((m, i) => ({ ad: `${i + 1}. hafta`, m })), i: 0, odul: {}, son: {}, bitti: false }; }
const bicim = n => n >= 40 ? [12, 32] : n >= 28 ? [8, 16] : n >= 20 ? [6, 16] : n >= 12 ? [4, 8] : n >= 6 ? [2, 4] : [0, 4];
/* ger: takımların gerçek kura sırası (dörder dörder gruplar). Yoksa ya da eksikse kura çekilir */
function kupaKur(ad, takimlar, ger) {
  let [G, K] = bicim(takimlar.length); const c = { v: 1, tip: 'kupa', ad, takimlar, gruplar: [], K, tur: [], i: 0, odul: {}, son: {}, bitti: false };
  const s = takimlar.map((t, i) => i).sort((a, b) => takimlar[b].guc - takimlar[a].guc);
  if (!G) { const ins = s.filter(i => takimlar[i].insan != null), dig = s.filter(i => takimlar[i].insan == null).slice(0, 4 - ins.length); elemeEkle(c, karistir([...ins, ...dig])); return c; }
  if (ger && ger.length === takimlar.length && ger.length === G * 4 && ger.every(i => i >= 0)) { for (let i = 0; i < ger.length; i += 4) c.gruplar.push(ger.slice(i, i + 4)); c.gerG = 1; }
  else { c.gruplar = Array.from({ length: G }, () => []); // torbalar: her torbadan her gruba bir takım; iki insan aynı gruba düşmez
  for (let p = 0; p < s.length; p += G) { let tor = karistir(s.slice(p, p + G)), yer = karistir([...Array(G).keys()]).sort((a, b) => c.gruplar[a].length - c.gruplar[b].length).slice(0, tor.length); const ins = i => takimlar[i].insan != null;
    for (let d = 0; d < 20 && tor.some((t, n) => ins(t) && c.gruplar[yer[n]].some(ins)); d++) yer = karistir(yer); tor.forEach((t, n) => c.gruplar[yer[n]].push(t)); } }
  const F = c.gruplar.map(x => fikstur(karistir(x), false)), h = Math.max(...F.map(f => f.length));
  for (let i = 0; i < h; i++) c.tur.push({ ad: `Grup maçları, ${i + 1}. hafta`, grup: 1, m: F.flatMap(f => f[i] || []) });
  return c;
}
const TURAD = { 32: 'Son 32', 16: 'Son 16', 8: 'Çeyrek final', 4: 'Yarı final', 2: 'Final' };
/* c.kar: kariyer kupası (takım durumu ligle ortak). c.cift: finalden önceki turlar iki maçlı */
function elemeEkle(c, ids) { const m = []; for (let i = 0; i < ids.length; i += 2) m.push([ids[i], ids[i + 1], null]); const ad = TURAD[ids.length], ik = c.cift && (ids.length > 2 || c.cf); c.tur.push({ ad: ik ? ad + ', ilk maç' : ad, tad: ad, eleme: ids.length, m, ...(ik ? { ayak: 1 } : {}), ...(c.kar && (ids.length === 2 && !ik || c.notr) ? { notr: 1 } : {}) }); if (ids.length === 4 && !c.kar) c.takimlar.forEach(t => t.d.forEach(d => d.sr = 0)); }
function grupMac(c) { return c.tur.filter(t => t.grup).flatMap(t => t.m); }
/* Gerçek turnuva ağaçları: sırayla eşleşmeler. A1 A grubunun birincisi, T en iyi üçüncülerden biri. Yan yana iki eşleşmenin galipleri bir sonraki turda karşılaşır */
const AGAC4 = 'A1B2 C1D2 B1A2 D1C2', AGAC24 = 'B1T A1C2 F1T D2E2 E1T D1F2 C1T A2B2', AGAC8 = 'A1B2 C1D2 E1F2 G1H2 B1A2 D1C2 F1E2 H1G2';
const AGAC = { D1998: 'A1B2 D1C2 E1F2 H1G2 B1A2 C1D2 F1E2 G1H2', D2002: 'E1B2 G1D2 B1E2 D1G2 A1F2 C1H2 F1A2 H1C2', D1986: 'D1T A2C2 F1E2 B1T A1T F2B2 E1D2 C1T', D1990: 'C1T E1D2 F2B2 A1T D1T A2C2 B1T F1E2', D1994: 'D1T C2A2 E1D2 C1T F2B2 A1T F1E2 B1T', A2008: 'A1B2 B1A2 C1D2 D1C2', A2016: 'A2C2 D1T B1T F1E2 C1T E1D2 A1T B2F2', D2026: 'E1T I1T A2B2 F1C2 K2L2 H1J2 D1T G1T C1F2 E2I2 A1T L1T J1H2 D2G2 B1T K1T' };
/* Q: çıkanlar (gi grup, n sıra). Üçüncüler kendi grubundan biriyle eşleşmeyecek biçimde dağıtılır */
function agacDiz(c, Q) {
  const y = (c.ad.match(/\d{4}/) || [])[0], A = (AGAC[(/Avrupa/.test(c.ad) ? 'A' : 'D') + y] || { 4: AGAC4, 6: AGAC24, 8: AGAC8 }[c.gruplar.length] || '').split(' '); if (A.length * 2 !== c.K) return null;
  const bul = k => Q.find(s => s.gi === k.charCodeAt(0) - 65 && s.n === k[1] - 1), P = A.map(p => p.match(/T|[A-L]\d/g)), uc = P.filter(p => p[1] === 'T'), U = karistir(Q.filter(s => s.n === 2)), yer = []; if (uc.length !== U.length) return null;
  const dene = i => i === uc.length || U.some(u => { if (yer.includes(u) || u.gi === uc[i][0].charCodeAt(0) - 65) return false; yer[i] = u; if (dene(i + 1)) return true; yer.length = i; return false; }); if (!dene(0)) return null;
  const S = P.flatMap(p => [bul(p[0]), p[1] === 'T' ? yer[uc.indexOf(p)] : bul(p[1])]); return S.every(Boolean) ? S.map(s => s.i) : null;
}
function gruptanCik(c) {
  const mac = grupMac(c), H = []; c.gruplar.forEach((x, gi) => tablo(x, mac).forEach((s, n) => H.push({ ...s, gi, n })));
  H.sort((a, b) => a.n - b.n || b.p / b.o - a.p / a.o || (b.a - b.y) / b.o - (a.a - a.y) / a.o || b.a / b.o - a.a / a.o);
  const Q = H.slice(0, c.K), ag = c.gerG && agacDiz(c, Q); if (ag) return elemeEkle(c, ag); let o = [0]; while (o.length < c.K) { const n = o.length * 2; o = o.flatMap(x => [x, n - 1 - x]); }
  for (let i = 0; i < o.length; i += 2) if (Q[o[i]].gi === Q[o[i + 1]].gi) for (let j = 0; j < o.length; j += 2) if (Q[o[j]].gi !== Q[o[i + 1]].gi && Q[o[i]].gi !== Q[o[j + 1]].gi) { [o[i + 1], o[j + 1]] = [o[j + 1], o[i + 1]]; break; }
  elemeEkle(c, o.map(x => Q[x].i));
}

/* ---------- maç hazırlığı ---------- */
/* Oynayabilecekler. Kadro çok azalırsa en hafif sakat iğneyle döner; kaleci hiç kalmazsa kaleci de öyle. */
/* Kart cezası hangi yarışmada görüldüyse orada çekilir. Kariyerde lig ve kupalar aynı oyuncu kaydını paylaşır, kupaların cezası d.kc içinde durur */
const cezaK = (c, d) => c && c.kar && c.tip === 'kupa' ? (d.kc && d.kc[c.ad]) || { cz: 0, sr: 0 } : d;
function hazir(t, c) {
  const u = () => t.L.map((_, i) => i).filter(i => !t.d[i].st && !t.d[i].sk && !cezaK(c, t.d[i]).cz), kl = i => t.L[i][2].includes('KL');
  const don = f => { const s = t.L.map((_, i) => i).filter(i => !t.d[i].st && (t.d[i].sk || cezaK(c, t.d[i]).cz) && f(i)).sort((a, b) => (cezaK(c, t.d[a]).cz * 20 + t.d[a].sk) - (cezaK(c, t.d[b]).cz * 20 + t.d[b].sk))[0]; if (s == null) return false; const d = t.d[s]; if (d.sk) d.k = Math.min(d.k, 60); d.sk = cezaK(c, d).cz = 0; return true; };
  if (!u().some(kl)) don(kl); while (u().length < Math.min(13, t.d.filter(d => !d.st).length) && don(() => true)); return u();
}
/* Sakatın ve cezalının boşalttığı yerlere yedek. Önce o yerin adamı (komşu mevkinin adamı ancak 12 güç daha iyiyse onun önüne geçer): kendi mevkisi, orta alanda uyumu .95 ve üstü olan komşu mevki de (ofansif orta sahanın orta sahada oynaması gibi). Yoksa en uygunu; yabancı (.90 altı) ancak başka kimse kalmayınca girer.
   Birden çok eksik varsa hepsi birlikte dağıtılır: D[küme] o yerleri dolduran en iyi dağılımdır. Menajerin yerleştirdiği sağlam oyuncular yerinde kalır */
/* kal: bu on bir sahada kalır, yerleri değişebilir. Gerekmedikçe kimse yerinden oynamaz */
function eksikDoldur(L, ilk, diz, kal) {
  const S = M.DIZ[diz], E = ilk.map((i, k) => i < 0 ? k : -1).filter(k => k >= 0), n = 1 << E.length; if (n < 2) return ilk; let D = Array(n); D[0] = [0, null];
  L.forEach((o, j) => { if (ilk.includes(j)) return; const V = E.map(k => { const u = M.uyum(S[k].m, o); return 1e6 + (kal ? (kal.includes(j) ? 1e5 : 0) + (kal[k] === j ? 3 : 0) : 0) + (u >= .95 ? 12 : u < .9 ? -1e3 : 0) + o.ov * M.yerUy(S[k], o) - (/^(KNT|SF)$/.test(S[k].m) && /^(BEK|STP)$/.test(o.mv ? o.mv[0] : o[2][0]) ? 4 : 0); }), Z = D.slice(); for (let q = 0; q < n; q++) if (D[q]) for (let b = 0; b < V.length; b++) if (!(q >> b & 1)) { const h = q | 1 << b, v = D[q][0] + V[b]; if (!Z[h] || v > Z[h][0]) Z[h] = [v, [E[b], j, D[q][1]]]; } D = Z; });
  const r = ilk.slice(); for (let z = D.filter(Boolean).sort((a, b) => b[0] - a[0])[0][1]; z; z = z[2]) r[z[0]] = z[1]; return r;
}
/* Maç oynatılmadan geçilirken biri yerini yadırgıyorsa aynı diziliş, seçilen oyuncularla yeniden kurulur. Yalnızca yabancı yerde oynayan azalıyorsa kabul edilir; menajerin kaydettiği düzen değişmez */
function yerBul(L, sec, ilk, diz) { const S = M.DIZ[diz], yb = q => q.filter((i, k) => i >= 0 && M.uyum(S[k].m, L[i]) < .9).length, n = yb(ilk); if (!n) return ilk; const r = eksikDoldur(L, ilk.map(() => -1), diz, sec); return yb(r) < n ? r : ilk; }
/* t.gec: { yer: [asıl oyuncu, ... yerine giren] }. Asıl oyuncu oynayabilir olunca yerine döner. Yalnız yardımcının koyduğu yedek yazılır: menajer o yere kendi birini seçtiyse, dizilişi ya da kadroyu değiştirdiyse dokunulmaz */
function gecDon(t, id) { for (const k in t.gec || {}) { const z = t.gec[k], n = z.length - 1; if (t.gecD !== t.diz || t.ilk[k] !== z[n]) { delete t.gec[k]; continue; } const j = z.findIndex((i, q) => q < n && id.includes(i) && !t.ilk.includes(i)); if (j < 0) continue; t.ilk = t.ilk.slice(); t.ilk[k] = z[j]; if (j) t.gec[k] = z.slice(0, j + 1); else delete t.gec[k]; } }
/* Kariyerde maçı yardımcı yönetirken yorgun oyuncu o maçlık dinlenir: aynı yerde oynayabilen dinç yedek bugün en az DINF puan iyiyse ve yorgunluk farkı da en az DINF puansa girer. Rakipler de her maç yorgunluğa bakar. Kayıtlı ilk 11 değişmez; dinlenmişken de 5 puan güçlü olan yedek (gucluYedek) burada değil masada sorulur.
   H: menajerin sözü ve seçimi (kariyer.js, hocaKor). Dönüş: { yer: [dinlenen, giren] } ya da null. L: yorgunluğu gücüne işlenmiş oyuncular, G: aynı oyuncuların tam gücü */
const DINF = 1;
function dinlendir(L, G, ilk, diz, H, dn) {   // dn: bugün dinlensin denenler, başkasının yerine de girmez
  const S = M.DIZ[diz], A = [], din = {}; let n = 0;
  ilk.forEach((i, k) => { if (i < 0 || S[k].m === 'KL' || H.kalir(G[i].asil)) return; const y = M.yerV(G[i], S[k]); L.forEach((o, j) => { const v = ilk.includes(j) || dn.has(G[j].asil) || H.kesik(G[j].asil) ? 0 : M.yerUy(S[k], o), z = M.yerV(G[j], S[k]), f = z * o.ov / G[j].ov - y * L[i].ov / G[i].ov, h = z - y; if (v >= .95 && f >= DINF && f - h >= DINF && h < 5 && !H.ikili(G[i].asil, G[j].asil)) A.push([f, k, j, i]); }); });
  for (const [, k, j, i] of A.sort((a, b) => b[0] - a[0])) if (din[k] == null && !ilk.includes(j)) { din[k] = [G[i].asil, G[j].asil]; ilk[k] = j; n++; } return n ? din : null;
}
/* Kariyerde ilk 11'in tek kurucusu, maç hazırlığındaki 'Böyle diz' ile aynı ölçü (M.ata, M.yerV, yerinde kalana 1 puan): yardımcının kurduğu yerler her maç en iyi on birle dolar, hocanın seçtiği yer kalır.
   t.hs[i]: 1 hocanın oynattığı, yerinden kıpırdamaz; 0 hocanın kestiği: yerin asıl oyuncusu hazırken giremez, o bugün yoksa öbür adaylar gibi bakılır (KESP puan geriden). Oynama sözü verilen de yerinde kalır. id: seçilebilecekler, bas: eldeki on bir, din: bugün dinlenen → yerine giren.
   Eksik olan günde yerinde kalana 6 puan: 'Böyle diz' de birkaç kişiyi birden kaydırmayı ancak 6 puan kazandırıyorsa önerir */
const KESP = 5;
function yrdKur(t, id, bas, H, din) {
  if (id.length < 11) return null; const hs = t.hs, O = id.map(i => M.oyuncu(t.L[i])), dn = new Map(din), va = bas.map(y => id.includes(y) && !dn.has(y));
  return M.ata(M.DIZ[t.diz].map((s, k) => O.map((o, n) => { const i = id[n], y = bas[k]; return M.yerV(o, s) + (y === i ? hs[i] || H.soz.has(t.L[i][10]) ? 1e3 : din ? 6 : 1 : 0) - (hs[i] === 0 && y !== i ? va[k] ? 300 : KESP : 0) - (dn.has(i) ? 1500 : 0) + (dn.get(y) === i ? 1200 : 0); }))).map(n => n < 0 ? -1 : id[n]);
}
/* Yardımcının son kurduğu (t.yk) ile kayıtlı on bir ayrıysa aradaki değişikliği hoca yapmıştır: masadaki soru, 'İlk 11'e koy', veda maçı. Elle konanı bilmeyen eski kayıtta t.el sayılır */
function elIsle(t, H) {
  if (!t.hs) { t.hs = {}; t.ilk.forEach(i => { if (i >= 0 && t.L[i][10] in (t.el || {})) t.hs[i] = 1; }); }
  if (t.yk) t.ilk.forEach((i, k) => { const y = t.yk[k]; if (i === y || i < 0 || t.yk.includes(i) || H.soz.has(t.L[i][10])) return; t.hs[i] = 1; if (y >= 0 && !t.ilk.includes(y)) t.hs[y] = 0; });
}
/* t.dnl: [dinlenen, yarışma, tur, yerine giren]. 'Dinlensin' yalnız o maç içindir (yarışma '*': o lig haftasının bütün maçları) */
const dinVar = (c, H) => x => x[1] === '*' ? x[2] === H.h : x[1] === c.ad && x[2] === c.i;
function kadro(c, ti, ev, oto) {
  const t = c.takimlar[ti], id = hazir(t, c); if (t.insan != null) gecDon(t, id); const HK = t.insan != null && c.kar && D.hocaKor && Array.isArray(t.ilk) ? D.hocaKor(t) : null; let bug = null;
  /* Önce asıl on bir (sakat ve cezalı da sayılır, onun yeri durur), sonra aynı kurucuyla bugün oynayacaklar */
  const dn = HK ? (t.dnl || []).filter(dinVar(c, HK)).map(x => [x[0], x[3]]) : [];
  if (HK) { elIsle(t, HK); const a = yrdKur(t, t.L.map((_, i) => i).filter(i => !t.d[i].st), t.ilk, HK); if (a) t.ilk = a; t.yk = t.ilk.slice(); bug = yrdKur(t, id, t.ilk, HK, dn); }
  const oy = id.map(i => { const o = M.oyuncu(t.L[i]), d = t.d[i]; return { ...o, yil: t.L[i][8] || '', asil: i, kond0: d.k, mor0: kis(d.m + (ev && (c.tip === 'lig' || c.kar && !c.tur[c.i].notr) ? 2 + (t.sey || 0) : 0), 15, 92) }; });
  let diz = t.diz, ilk, yed, din = null; const yor = oy.map(o => ({ ...o, ov: o.ov * (1 - (100 - o.kond0) * .0036) }));
  if (t.insan == null) { const o = M.otoDiz(yor, t.yil || c.yl /* rakip, döneminin dizilişini yeğler */, t.dz /* son dizilişi: ancak belirgin biçimde iyisi varsa değişir */); diz = t.dz = o.diz; ilk = o.ilk; }
  else { const sec = t.ilk.map(i => id.indexOf(i)); ilk = bug ? bug.map(i => id.indexOf(i)) : eksikDoldur(yor, sec, diz); yed = ilk.map((i, k) => sec[k] < 0 && i >= 0 ? oy[i].asil : -1) /* yardımcının doldurduğu yerler, taktikSakla bakar */; if (oto) { if (!bug) ilk = yerBul(yor, sec, ilk, diz); const H = HK; if (H) { ilk = ilk.slice(); din = dinlendir(yor, oy, ilk, diz, H, new Set(dn.map(x => x[0]))); } } }
  return { ti, ad: t.ad, tur: t.insan == null ? t.alt : t.insan, yil: t.yil || '', renk: t.renk, oyuncular: oy, diz, ilk, yed, anlayis: t.anlayis, pas: t.pas, pres: t.pres, sert: t.sert, yon: t.yon || 0, terc: t.terc || 0, huy: t.huy, mark: -1, tz: t.insan == null ? null : t.tz, ...(HK ? { hs: { ...t.hs } } : {}), ...(din ? { din } : {}) };
}
/* İnsanın taktik ekranında kurduğu düzeni sakla (cezalı/sakat yerine giren geçici oyuncular dahil). K.oz: yardımcının yalnız bu maç için kurduğu ayarların eski hâli, takımda o kalır */
function taktikSakla(c, K) {
  const t = c.takimlar[K.ti], es = t.ilk || [], ilk = K.ilk.map(i => i < 0 ? -1 : K.oyuncular[i].asil), gec = {}, H = c.kar && D.hocaKor && D.hocaKor(t);
  for (const k in K.din || {}) { const [a, b] = K.din[k]; if (ilk[k] === b && !ilk.includes(a)) ilk[k] = a; }   // yardımcının dinlendirdiği yerine döner
  if (H && K.hs) { t.hs = K.hs;   // hocanın bu ekranda oynattığı ve kestiği (oyun.js, tik)
    /* Yalnız bugün olmayanın ve dinlenenin yeri asıl on birde durur. Dinlenmesi istenen on birde kaldıysa hoca vazgeçmiştir */
    es.forEach((i, k) => { if (i >= 0 && !ilk.includes(i) && K.yed && K.yed[k] >= 0 && K.yed[k] === ilk[k] && !t.d[i].st) ilk[k] = i; });
    t.dnl = (t.dnl || []).filter(x => dinVar(c, H)(x) && !ilk.includes(x[0])); for (const a in K.dinlen || {}) { const e = es.indexOf(+a), k = e < 0 && K.yed ? K.yed.indexOf(+a) : e; if (k < 0 || ilk.includes(+a)) continue; t.dnl.push([+a, c.ad, c.i, ilk[k]]); if (es.includes(ilk[k])) continue; if (e >= 0) ilk[k] = +a; else if (es[k] >= 0 && !ilk.includes(es[k]) && !t.d[es[k]].st) ilk[k] = es[k]; /* dinlenen de yedekse yer asıl oyuncusunda durur */ } }
  /* t.el: menajerin elle ilk 11'e koyduğu oyuncu ve haftası, yardımcı onu bir süre dinlendirmez */
  if (H) for (const i of ilk) if (i >= 0 && !es.includes(i) && !(K.yed && K.yed.includes(i))) (t.el ??= {})[t.L[i][10]] = H.h;
  if (t.diz === K.diz) ilk.forEach((y, k) => { const z = t.gec && t.gec[k], q = z && z[z.length - 1] === es[k] ? z : [es[k]], a = q[q.length - 1]; if (y < 0 || !(a >= 0) || t.d[q[0]].st || ilk.includes(q[0]) || K.oyuncular.some(o => o.asil === q[0])) return; if (y === a) { if (q.length > 1) gec[k] = q; } else if (K.yed && K.yed[k] === y) gec[k] = [...q, y]; });
  t.gec = gec; t.gecD = K.diz; if (t.diz !== K.diz) t.dzE = 1; /* dizilişi menajer seçti, yeni sezonda da durur */ t.diz = K.diz; t.ilk = ilk; if (H && K.hs) t.yk = ilk.slice(); for (const a of ['anlayis', 'pas', 'pres', 'sert', 'yon', 'terc']) t[a] = K.oz && a in K.oz ? K.oz[a] : K[a];
}

/* ---------- maç sonucu ---------- */
/* Sakatlık kaç maç sürer: çoğu birkaç gün, birkaçı bir iki ay, pek azı sezonun yarısı */
const sakSure = () => { const r = R(), a = (n, k) => n + Math.floor(R() * k); return r < .46 ? a(1, 2) : r < .8 ? a(3, 3) : r < .965 ? a(6, 5) : a(12, 14); };
/* Antrenmanda sakatlanma: iki maç arasında oyuncu başına ihtimal. Yaşlı ve dayanıksız oyuncuda biraz artar, bütün kulüplerde aynıdır */
const ANTSAK = .0105, antSak = o => ANTSAK * kis(1 + ((o[3] || 26) - 27) * .04 + (72 - ((o[5] || [])[5] || 72)) * .012, .5, 2);
/* Bir iki farklı yenilginin tek nedeni, maçta sayılanlardan: önce oyunun bütünü (belirgin fırsat farkı), sonra o golü ya da kişiyi çıkarınca sonucu değiştiren şey, en son küçük farklar. Sonucu belirleyen golden önce kırmızı kart gördüysek boş döner, onu kart haberi söyler. Yalnızca yazıdır, rastgele sayı çekmez */
const YSAY = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi'];
function yenNeden(c, mac, KS, n) {
  const T = mac.tk[n], R = mac.tk[1 - n], a = T.ist, b = R.ist, f = R.gol - T.gol, t = c.takimlar[KS[n].ti], G = mac.olay.filter(o => o.tur === 'gol'), on = G.filter(o => o.t !== n), son = on[T.gol], kr = mac.olay.find(o => o.tur === 'kirmizi' && o.t === n);
  if (!son || kr && mac.olay.indexOf(kr) < mac.olay.indexOf(son)) return '';
  const v = x => x.toFixed(1).replace('.', ','), gb = ` (gol beklentisi ${v(a.xg)}-${v(b.xg)})`, iki = (a.pas + b.pas) % 2, say = q => YSAY[q] || q, bs = q => say(q)[0].toLocaleUpperCase('tr') + say(q).slice(1), cik = new Set(KS[n].ilk.map(i => (KS[n].oyuncular[i] || {}).asil)), eks = (Array.isArray(t.ilk) ? t.ilk : []).filter(i => i >= 0 && !cik.has(i) && !t.d[i].st && (t.d[i].sk || cezaK(c, t.d[i]).cz)).length;
  const pen = on.filter(o => o.pen).length, ken = on.filter(o => o.kendi).length, kor = b.kgol || 0, fark = b.xg - a.xg, dk = parseInt(son.dk), kac = ((mac.gz || {}).p || []).find(p => p[1] === n), esit = G.slice(0, G.indexOf(son)).filter(o => o.t === n).length === T.gol;
  const ust = () => !a.sut ? 'Kaleye hiç şut çekemedik.' : !a.isabet ? 'Kaleyi bulan şutumuz olmadı.' : a.sut < 6 && a.xg < .7 && b.sut > a.sut ? `Yalnızca ${a.sut} şut çekebildik, pozisyona giremedik.` : b.sut >= a.sut + 6 ? iki && fark > 0 ? `Rakip çok geldi, şutlar ${a.sut}-${b.sut}.` : `Rakip ${b.sut} kez vurdu, biz ${a.sut} kez.` : iki ? `Rakip daha iyi fırsatlar buldu${gb}.` : `Arkada çok boşluk verdik${gb}.`;
  if (eks > 4) return `İlk 11'den ${eks} oyuncumuz yoktu.`; if (fark >= 1) return ust();
  if (kac && f === 1) return 'Kaçan penaltı pahalıya patladı.'; if (ken >= f) return f > 1 ? `${bs(ken)} golü kendi kalemize attık.` : 'Bir golü kendi kalemize attık.';
  if (pen >= f) return pen > 1 ? `${bs(pen)} golü penaltıdan yedik.` : 'Penaltıdan yediğimiz gol farkı yarattı.'; if (kor >= f) return kor > 1 ? `${bs(kor)} golü kornerden yedik.` : iki ? 'Kornerden yediğimiz gol farkı yarattı.' : 'Kornerden yediğimiz golün altından kalkamadık.';
  const bol = T.gol >= a.xg - .3, az_ = () => on.length - ken > 1 && on.length - ken - b.xg >= .5 ? `Rakip ${v(b.xg)} gol beklentisinden ${say(on.length - ken)} gol çıkardı.` : 'Başa baş bir maçtı, bitiren onlar oldu.'; if (fark <= -.3 && bol) return az_(); if (fark <= -.3) return a.sut > 9 && a.isabet * 4 <= a.sut ? `${a.sut} şut çektik, ${a.isabet ? `yalnızca ${a.isabet} tanesi kaleyi buldu` : 'hiçbiri kaleyi bulmadı'}.` : b.kurt > 5 ? `Kalecileri ${b.kurt} kurtarış yaptı.` : iki ? `Daha iyi fırsatlar bizdeydi, atamadık${gb}.` : `Bulduğumuz fırsatları harcadık${gb}.`;
  if (fark >= .5) return ust(); if (esit && f === 1 && dk > 84) return `Beraberlik giderken golü ${dk}. dakikada yedik.`; const gf = c.takimlar[KS[1 - n].ti].guc - t.guc; if (gf >= 5) return `Rakip kâğıtta daha güçlüydü, güçler ${Math.round(t.guc)}-${Math.round(t.guc + gf)}.`; if (eks > 2) return `İlk 11'den ${eks} oyuncumuz yoktu.`;
  if (b.sut >= a.sut + 6) return ust(); if (a.sut >= b.sut + 6) return a.xg / a.sut < .11 ? `${a.sut} şut çektik, çoğu zor yerlerden.` : fark < 0 ? bol ? az_() : `Bulduğumuz fırsatları harcadık${gb}.` : `Rakip daha iyi fırsatlar buldu${gb}.`;
  return R.gol - b.xg >= 1.2 && b.sut < 10 ? `Rakip ${b.sut} şutta ${say(R.gol)} gol buldu.` : iki ? 'Başa baş bir maçtı, bitiren onlar oldu.' : `Oyun dengeliydi, şutlar ${a.sut}-${b.sut}.`;
}
function isle(c, mac, KS, m, eleme) {   // KS: motora verilen iki kadro; m: fikstür satırı
  const g = mac.tk.map(t => t.gol), haber = [], kk = c.kar && c.tip === 'kupa', donme = c.tip === 'lig' ? (m[4] ? .75 : .85) : kk ? .75 : .7, sinir = sariSinir(c);
  /* Ağır yenilginin nedeni: yardımcının cümlesi ve ilk 11'den o gün olmayanlar. Cezalar ve sakatlıklar aşağıda azalmadan önce bakılır */
  const nd = KS.map((K, n) => { const t = c.takimlar[K.ti]; if (!c.kar || t.insan == null || g[1 - n] - g[n] < 3 || !globalThis.YARDIMCI) return ''; const s = globalThis.YARDIMCI.agir(mac, n), cik = new Set(K.ilk.map(i => (K.oyuncular[i] || {}).asil)), Y = Array.isArray(t.ilk) ? t.ilk.filter(i => i >= 0 && !cik.has(i) && !t.d[i].st && (t.d[i].sk || cezaK(c, t.d[i]).cz)).map(i => t.L[i][0]) : []; return [s, Y.length > 2 ? `İlk 11'den ${Y.length} oyuncumuz yoktu.` : Y.length ? `${Y.join(' ve ')} yoktu.` : ''].filter(Boolean).join(' '); });
  /* Kötü gidişin nedeni için maçın izi (dert.js, neden): rakip, attığımız, yediğimiz, kornerden ve penaltıdan yediğimiz, kırmızı kartımız, ilk 11'den eksik. Beklenen puanı tur kapanınca payYaz ekler */
  if (c.kar && c.tip === 'lig') KS.forEach((K, n) => { const t = c.takimlar[K.ti]; if (t.insan == null) return; const cik = new Set(K.ilk.map(i => (K.oyuncular[i] || {}).asil)); (c.ned ||= []).push([KS[1 - n].ti, g[n], g[1 - n], mac.tk[1 - n].ist.kgol || 0, mac.olay.filter(o => o.tur === 'gol' && o.pen && o.t === 1 - n).length, mac.tk[n].L.filter(o => o.kirmizi).length, (t.ilk || []).filter(i => i >= 0 && !cik.has(i) && !t.d[i].st && (t.d[i].sk || cezaK(c, t.d[i]).cz)).length]); });
  const yn = KS.map((K, n) => c.kar && c.takimlar[K.ti].insan != null && g[n] < g[1 - n] && !nd[n] ? yenNeden(c, mac, KS, n) : '');
  KS.forEach((K, n) => { const t = c.takimlar[K.ti], f = g[n] - g[1 - n], z = mac.kazanan < 0 ? 0 : mac.kazanan === n ? 1 : -1;
    if (t.btc) t.para = +(t.para + t.btc * (z > 0 ? (c.tip === 'lig' ? .015 : .03) : z ? 0 : (c.tip === 'lig' ? .005 : .01))).toFixed(1);
    t.d.forEach(d => { const q = cezaK(c, d); if (d.sk) d.sk--; if (q.cz) q.cz--; });
    const oyn = new Set(); mac.tk[n].L.forEach(o => { const d = t.d[o.asil]; if (!o.dk && !o.kirmizi) return; oyn.add(o.asil); if (kk) { d.ko = (d.ko || 0) + 1; d.kg = (d.kg || 0) + o.gol; d.ka = (d.ka || 0) + o.asist; const x = (d.kx ??= {})[c.ad] ??= { o: 0, g: 0, a: 0, n: 0 }; x.o++; x.g += o.gol; x.a += o.asist; x.n = +(x.n + o.not).toFixed(1); } else { d.o++; d.g += o.gol; d.a += o.asist; d.n = +(d.n + o.not).toFixed(2); } d.k = o.kond; d.m = o.mor;
      if (o.kirmizi || o.sari) { const q = kk ? (d.kc ??= {})[c.ad] ??= { cz: 0, sr: 0 } : d;   // kupada cezanın nerede çekileceği tur kapanınca yazılır (kupalar.js, cezaYaz)
        if (o.kirmizi) { q.cz = o.sari >= 2 ? 1 : 2; haber.push([K.ti, `${o.ad} kırmızı kart gördü, ${q.cz} maç cezalı.`]); }
        else { q.sr += o.sari; if (q.sr >= sinir) { q.sr = 0; q.cz = 1; haber.push([K.ti, `${o.ad} sarı kart sınırını doldurdu, 1 maç cezalı.`]); } } }
      if (o.sakat) { d.sk = sakSure(); const kal = o.sahada && mac.sn - (o.sakSn || 0) > 240, zr = mac.tk[n].deg >= mac.hak; if (kal) d.sk += 1 + Math.floor(R() * 3); haber.push([K.ti, `${o.ad} sakatlandı, ${d.sk} maç yok.${kal ? (zr ? ' Değişiklik hakkı kalmadığı için sahada kaldı, iyileşmesi uzadı.' : ' Sakat sakat oynadığı için iyileşmesi uzadı.') : ''}`]); } });
    const bos_ = c.kar && t.insan != null && D.sonMac && D.sonMac(c, t);   // sezonun son maçı oynandı, kaçıracak maç kalmadı
    if (c.tip === 'lig' || kk) t.d.forEach((d, i) => { if (d.st || d.sk || R() > antSak(t.L[i]) || bos_) return; d.sk = sakSure(); haber.push([K.ti, `${t.L[i][0]} antrenmanda sakatlandı, ${d.sk} maç yok.`]); });
    t.d.forEach((d, i) => { const fz = t.L[i][5][5], ys = t.L[i][3]; if (c.kar && t.insan != null) d.k0 = d.k; /* gün gün toplanma ekranda buradan başlar (gun.js) */ d.k = Math.round(kis(d.k + (100 - d.k) * kis(donme + (fz - 70) * .002 - Math.max(0, ys - 30) * .008, .45, .95), 20, 100));
      d.m = Math.round(kis(55 + (d.m - 55) * (oyn.has(i) ? .6 : .85) + z * (eleme ? 6 : 4) + (Math.abs(f) > 2 ? Math.sign(f) * 3 : 0) - (oyn.has(i) ? 0 : 1), 22, 88)); }); });
  const ters = KS[0].ti !== m[0], y = a => ters ? [a[1], a[0]] : a, p = mac.penalti ? y(mac.penalti.g) : [null, null];
  m[2] = [...y(g), ...p, mac.kazanan < 0 ? -1 : ters ? 1 - mac.kazanan : mac.kazanan, mac.faz > 2 ? 1 : 0, ...sonEk(c)];
  if (c.kar) KS.forEach(K => { const t = c.takimlar[K.ti]; if (t.insan == null) return; const s = M.imza(t); t.tz = s ? { s, n: t.tz && t.tz.s === s ? t.tz.n + 1 : 1 } : null; });
  const gol = n => mac.olay.filter(o => o.tur === 'gol' && o.t === n).map(M.golYaz).join(', ');
  KS.forEach((K, n) => { const t = c.takimlar[K.ti]; if (t.insan != null) c.son[K.ti] = { m: m.slice(), gol: ters ? [gol(1), gol(0)] : [gol(0), gol(1)], tur: turAdi(c.tur[c.i], m), haber: haber.filter(h => h[0] === K.ti).map(h => h[1]), ...(nd[n] ? { nd: nd[n] } : {}), ...(yn[n] ? { yn: yn[n] } : {}), ...(c.kar ? { ry: mac.tk[1 - n].tac.s.slice() /* rakibin solundan, göbekten, sağından gelen şutları */, sa: mac.tk[n].ist.sut } : {}) }; if (c.kar && t.insan != null && g[n] > g[1 - n]) { /* galibiyet golünü atan: rakibin sayısını geçen gol */ const o = mac.olay.filter(o => o.tur === 'gol' && o.t === n)[g[1 - n]]; if (o && o.o && o.o.t === n && t.L[o.o.asil]) c.son[K.ti].kz = t.L[o.o.asil][10]; } });
}
/* Gol bolluğu: lig ve beşer yıllık dönem (1975'ten başlar), yüzde. Gerçek ortalamaya yaklaştırır, üreten araclar/gol_ayari.js */
const GOLK = {AT: '112 110 108 110 112 107 103 103 102 101 102', SE: '101 103 109 116 120 119 116 114 111 107 107', HR: '100 100 100 113 113 111 109 107 105 104 106', BE: '105 106 108 113 118 116 110 106 103 103 104', SC: '119 114 109 110 115 112 104 102 105 110 113', UA: '100 100 124 124 122 119 114 109 108 108 108', DE: '118 121 120 117 113 109 107 103 104 110 113', FR: '106 103 97 95 96 95 93 96 101 104 107', BR: '100 100 100 100 118 113 105 96 93 91 90', ES: '101 102 106 108 105 100 98 99 100 100 102', IT: '88 85 85 91 96 98 98 99 99 97 94', SA: '100 100 100 100 107 107 107 108 107 104 101', GR: '100 87 91 99 109 111 104 98 94 92 92', CH: '106 103 102 108 115 115 110 105 102 105 109', RU: '109 107 105 112 115 106 96 94 95 97 98', NL: '120 121 121 125 126 121 114 108 105 107 108', PT: '100 100 99 99 103 106 103 102 99 97 98', D2: '123 123 125 126 119 111 106 104 106 111 117', NO: '115 117 120 122 119 112 107 105 105 105 104', DK: '100 100 125 120 114 111 109 106 105 106 107', RS: '100 100 114 118 123 120 112 110 109 104 99', PL: '111 114 119 125 127 121 110 105 106 107 106', CZ: '110 112 112 115 124 122 112 108 108 106 103', RO: '100 100 122 120 117 111 105 98 93 92 96', TR: '96 98 106 111 111 113 113 106 101 102 102', EN: '101 103 103 102 100 97 99 101 100 100 101', D3: '100 100 100 100 100 114 111 108 105 106 108', E2: '101 104 108 113 111 106 104 106 104 99 97', E3: '108 112 115 121 128 117 108 106 106 104 102', I2: '92 92 94 101 107 106 103 102 102 101 100', S2: '100 97 98 101 103 104 103 100 95 91 94', F2: '100 100 100 102 102 99 97 101 104 102 101', T2: '100 100 100 100 100 118 113 106 101 99 100'};
/* Sonuca eklenen kurallar: galibiyetin puanı ve ikili averaj. İkisi de yoksa eklenmez, kayıt büyümez */
const sonEk = c => ikili(c) ? [puanY(c), 1] : puanY(c) === 2 ? [2] : [];
const golK = c => { const k = GOLK[c.lg]; return k && c.yl ? +k.split(' ')[Math.min(10, Math.max(0, Math.floor((c.yl - 1975) / 5)))] / 100 : 1; };
/* VAR hangi kupada hangi yıl başladı: Şampiyonlar Ligi 2018-19 elemeleri, Avrupa Ligi 2019-20 elemeleri (gruplar 2021), milli elemeler 2021. Ligler motor.js VARY içinde */
const varK = (c, T) => { const y = c.yl; if (!y) return {}; const v = c.eleme ? y > 2020 : c.kod === 'cl' ? y > 2018 || y === 2018 && !T.grup : c.kod === 'uefa' ? y > (T.grup ? 2020 : 2018) : c.kod === 'yk' ? y > 2018 : null; return v == null ? {} : { vr: v }; };
/* Turnuvaların ev sahipleri. Kendi ülkesinde oynayan takım ev sahibi sayılır, öteki maçlar tarafsız sahadadır */
const EVLER = {
  'Dünya Kupası': '1978:Arjantin|1982:İspanya|1986:Meksika|1990:İtalya|1994:Amerika Birleşik Devletleri|1998:Fransa|2002:Güney Kore,Japonya|2006:Almanya|2010:Güney Afrika|2014:Brezilya|2018:Rusya|2022:Katar|2026:Amerika Birleşik Devletleri,Kanada,Meksika',
  'Avrupa Şampiyonası': '1976:Yugoslavya|1980:İtalya|1984:Fransa|1988:Batı Almanya|1992:İsveç|1996:İngiltere|2000:Hollanda,Belçika|2004:Portekiz|2008:Avusturya,İsviçre|2012:Polonya,Ukrayna|2016:Fransa|2024:Almanya',
  'Copa América': '1987:Arjantin|1989:Brezilya|1991:Şili|1993:Ekvador|1995:Uruguay|1997:Bolivya|1999:Paraguay|2001:Kolombiya|2004:Peru|2007:Venezuela|2011:Arjantin|2015:Şili|2016:Amerika Birleşik Devletleri|2019:Brezilya|2021:Brezilya|2024:Amerika Birleşik Devletleri',
  'Afrika Uluslar Kupası': '1978:Gana|1980:Nijerya|1984:Fildişi Sahili|1986:Mısır|1988:Fas|1990:Cezayir|1992:Senegal|1994:Tunus|1996:Güney Afrika|1998:Burkina Faso|2000:Gana,Nijerya|2002:Mali|2004:Tunus|2006:Mısır|2008:Gana|2010:Angola|2012:Gabon,Ekvator Ginesi|2013:Güney Afrika|2015:Ekvator Ginesi|2017:Gabon|2019:Mısır|2021:Kamerun|2023:Fildişi Sahili|2025:Fas',
  'Asya Kupası': '1976:İran|1980:Kuveyt|1984:Singapur|1992:Japonya|1996:Birleşik Arap Emirlikleri|2000:Lübnan|2004:Çin|2007:Endonezya,Malezya,Tayland,Vietnam|2011:Katar|2015:Avustralya|2019:Birleşik Arap Emirlikleri'
};
/* Maçın ev sahibi: 0 ya da 1, yoksa -1. c.ad '2002 Dünya Kupası' biçimindedir */
const evSah = (c, m) => { if (c.tip !== 'kupa') return -1; const [, y, a] = /^(\d{4}) (.+)$/.exec(c.ad) || [], L = ((EVLER[a] || '').split('|').find(x => x.startsWith(y + ':')) || '').slice(5).split(','), v = [0, 1].map(i => L.includes(c.takimlar[m[i]].ad)); return v[0] === v[1] ? -1 : v[0] ? 0 : 1; };
/* Maçın kuralları. ev: ev sahibi motora kaçıncı takım olarak veriliyor. Rövanşta m[3] = ilk maçın golleri, [m[0], m[1]] sırasıyla */
function kural(c, m, ev = 0) { const T = c.tur[c.i], es = evSah(c, m); return { ...(c.kar ? { duvar: ev || c.takimlar[m[0]].insan != null ? 0 : 1 } : {}), hak: hakY(c), gk: golK(c), lg: c.lg, yl: c.yl, ...varK(c, T), saha: es >= 0 ? (es + ev) % 2 : T.notr || c.tip === 'kupa' && !c.kar ? -1 : ev, uzatma: !!T.eleme && T.ayak !== 1, ...(T.ayak === 2 ? { ilk: ev ? [m[3][1], m[3][0]] : m[3], dis: !!c.dis, ev } : {}) }; }
const yrdK = (c, K) => c.takimlar[K.ti].insan != null ? { ...K, yrd: 1 } : K;   // oynatılmadan geçilen maçta yardımcı son değişiklik hakkını 80'e kadar olası sakatlığa saklar
function simule(c, m) { const el = !!c.tur[c.i].eleme, mac_ = (KS, ku) => M.hizli(KS[0], KS[1], { ...ku, fark: ku.saha < 0 || evSah(c, m) >= 0 ? .5 : 1 }), KS = [kadro(c, m[0], true, true), kadro(c, m[1], false, true)].map(K => yrdK(c, K)), ku = kural(c, m), mac = mac_(KS, ku); isle(c, mac, KS, m, el); return mac; }
/* Yardımcının yönettiği maç, verilen dakikada durup menajere sorulabilsin diye iki parçada oynanır. bitir: bırakılırsa aynı maç aynı rastlantıyla sürer, sonucu sorulmamış hâlinden ayrılmaz. Kadro sırası menajerin maç ekranındaki gibidir: 0 bizim takım */
function yarila(c, m, dk) { const sira = c.takimlar[m[0]].insan != null ? [m[0], m[1]] : [m[1], m[0]], KS = sira.map((i, n) => yrdK(c, kadro(c, i, i === m[0], !n))), ku = kural(c, m, sira[0] === m[0] ? 0 : 1), mac = new M.Mac(KS[0], KS[1], { ...ku, fark: ku.saha < 0 || evSah(c, m) >= 0 ? .5 : 1 }), sur = f => { let k = 0; while (!mac.bitti && f() && k++ < 5000) mac.ilerle(); }; sur(() => mac.sn < dk * 60); return { mac, KS, bitir() { sur(() => 1); isle(c, mac, KS, m, !!c.tur[c.i].eleme); return mac; } }; }
const insanMac = c => c.bitti ? [] : c.tur[c.i].m.filter(m => !m[2] && [m[0], m[1]].some(i => c.takimlar[i].insan != null));

/* Kar: karlı bir kış haftasında bazı maçlar oynanamaz, birkaç hafta sonra hafta arasına kalır.
   [kış haftasının karlı olma olasılığı, karlı haftada bir maçın ertelenme olasılığı, 1995 öncesi çarpanı, uzun kış arası var mı]. Bilinen kış ertelemelerinden tahmin: ısıtmalı sahalardan önce daha sıktı */
const KAR = { E2: [.035, .3, 3], E3: [.035, .3, 3], S2: [.02, .25, 1], I2: [.03, .2, 1.5], F2: [.05, .2, 1.5], T2: [.08, .17, 1], TR: [.08, .17, 1], EN: [.035, .3, 3], SC: [.12, .3, 1.5], DE: [.02, .2, 4], D2: [.05, .2, 2], D3: [.08, .25, 1], IT: [.03, .2, 1.5], FR: [.05, .2, 1.5], ES: [.02, .25, 1], NL: [.04, .25, 2], BE: [.07, .25, 1.5], GR: [.02, .25, 1], AT: [.1, .2, 1.5, 1], CH: [.1, .2, 1.5, 1], DK: [.08, .2, 1, 1], CZ: [.1, .2, 1.5, 1], PL: [.1, .2, 1.5, 1], RO: [.1, .2, 1, 1], RS: [.08, .2, 1, 1], HR: [.06, .2, 1, 1], UA: [.08, .2, 1, 1], RU: [.08, .2, 1, 1] };
/* Karın maç durdurmadığı şehirler (ya da yalnızca durdurduğu şehirler) */
const KARSIZ = { TR: /^(Adana|Alanya|Altay|Antalya|Bodrum|Bucaspor|Göztepe|Hatay|Mersin|Denizli|Akhisar|Manisa)/, IT: /Cagliari|Catania|Catanzaro|Crotone|Lecce|Bari|Livorno|Messina|Napoli|Palermo|Reggina|Salernitana|Roma|Lazio|Pisa|Spezia|Sampdoria|Genoa/, FR: /Ajaccio|Arles|Avignon|Bastia|Cannes|Istres|Marsilya|Martigues|Monaco|Montpellier|Nice|Nîmes|Toulon/, HR: /Split|Šibenik|Zadar|Rijeka|Istra|Pomorac/ };
const KARLI = { ES: /Alavés|Albacete|Atlético Madrid|Burgos|Eibar|Getafe|Huesca|Leganés|Lleida|Logroñés|Numancia|Osasuna|Rayo|Real Madrid|Salamanca|Valladolid|Zaragoza/, GR: /Kalamarias|Aris|Iraklis|PAOK|Larissa|Doxa|Edessaikos|Kavala|Giannina|Panserraikos|Panthrakikos|Veria|Xanthi|Trikala|Pierikos/ };
/* Sıradaki haftaya bakar. T.kar: [ev, deplasman, yeni haftanın sırası]; ertelenen maç yeni haftasında m[4] ile eskisini taşır. dolu(j): kulübün kupa maçı olan haftalar */
function karBak(c, dolu) {
  const k = KAR[c.lg], n = c.tur.length, T = c.tur[c.i], o = c.i / n, y = c.yl; if (!k || c.tip !== 'lig' || !y || c.bitti || T.kar || y < (ligOz(c.lg).tak || 0) || o < (k[3] ? .44 : .38) || o > (k[3] ? .6 : .68) || R() > k[0] * (y < 1995 ? k[2] : 1)) return [];
  T.kar = []; for (const m of T.m.slice()) {
    const ad = c.takimlar[m[0]].ad, P = [m[0], m[1]]; if (m[2] || m[4] || KARLI[c.lg] && !KARLI[c.lg].test(ad) || KARSIZ[c.lg] && KARSIZ[c.lg].test(ad) || R() > k[1]) continue;
    const J = [2, 3, 4, 5, 6].map(a => c.i + a).filter(j => j < n - 1 && !c.tur[j].m.some(x => x[4] && P.some(p => x[0] === p || x[1] === p)) && !(dolu && P.some(p => c.takimlar[p].insan != null) && dolu(j))); if (!J.length) continue;
    const j = J[Math.floor(R() * J.length)]; T.m.splice(T.m.indexOf(m), 1); m[3] = null; m[4] = c.i + 1; c.tur[j].m.unshift(m); T.kar.push([m[0], m[1], j]); }
  return T.kar;
}

/* ---------- maçın anlamı ---------- */
/* Takımımız (0) ligi ilk k sıra içinde bitiriyor mu: 1 kesin, -1 artık olanaksız, 0 belli değil. ks: bakılacak sıralar, V: [[maç, ev sahibi açısından 1, 0, -1]] varsayılan sonuçlar.
   Kesin denen her zaman doğrudur: puan eşitliği, aramızdaki iki maç oynanıp bizim lehimize bitmedikçe aleyhimize sayılır, averajdan söz verilmez. Kuşkulu durumda 0 döner */
function kesin(c, ks, V = []) {
  const N = c.takimlar.length; if (c.bitti) { const s = derece(c, 0); return ks.map(k => s <= k ? 1 : -1); }
  const w = puanY(c), va = new Map(V), P = Array(N).fill(0), R_ = Array(N).fill(0), kal = [], ara = {};
  for (const T of c.tur) for (const m of T.m) { const [h, a, s] = m, z = s ? Math.sign(s[0] - s[1]) : va.has(m) ? va.get(m) : null; if (z == null) { R_[h]++; R_[a]++; kal.push(m); continue; } const g = s && s[6] || w; P[h] += z > 0 ? g : z ? 0 : 1; P[a] += z < 0 ? g : z ? 0 : 1; if (!h || !a) (ara[h || a] ||= []).push(s ? (h ? -1 : 1) * (s[0] - s[1]) : (h ? -1 : 1) * z * .01); }
  /* aramızdaki iki maçın üstünlüğü bizde mi. Varsayılan maçın farkı bilinmez, en az bir gol sayılmaz: yalnızca puana bakılır */
  const ust = i => { const L = ara[i] || []; if (!ikili(c) || L.length !== 2) return false; const p = L.reduce((q, f) => q + Math.sign(f), 0), var_ = L.some(f => f && Math.abs(f) < 1); return p > 0 || p === 0 && !var_ && L[0] + L[1] > 0; };
  const U = P[0], X = U + w * R_[0], O = P.map((_, i) => i).slice(1), en = i => P[i] + w * R_[i], esit = O.filter(i => en(i) >= U && P[i] <= U), tek = esit.length === 1 && en(esit[0]) === U && ust(esit[0]) ? esit[0] : -1, say = (i, p) => p > U || p === U && i !== tek ? 1 : 0;
  let kotu = O.reduce((q, i) => q + say(i, en(i)), 0); const K2 = kal.filter(m => m[0] && m[1]); if (O.every(i => R_[i] < 2)) { /* son hafta: birbiriyle oynayan iki rakip birden kazanamaz */ const g = new Set(K2.flatMap(m => [m[0], m[1]])); kotu = O.filter(i => !g.has(i)).reduce((q, i) => q + say(i, en(i)), 0) + K2.reduce((q, [h, a]) => q + Math.max(say(h, P[h] + w) + say(a, P[a]), say(h, P[h] + 1) + say(a, P[a] + 1), say(h, P[h]) + say(a, P[a] + w)), 0); }
  const iyi = O.filter(i => P[i] > X).length; return ks.map(k => kotu < k ? 1 : iyi >= k ? -1 : 0);
}
/* Bu maçın lig sonucuna etkisi. H: [{ t: ad, k: sıra }] önem sırasıyla. İlk belirleyici olanı döner: { t, k, n: 'gal' kazanırsa kesin | 'ber' beraberlik de yeter | 'zor' kazanmazsa biter | 'kay' kaybederse biter | 'ek' kazanır ve r takımı puan kaybederse (r2: kaybederse) kesin. f: r ile puanlar eşitse ve genel averaj sayılıyorsa bizim gol averajımızın farkı } ya da null */
function anlam(c, m, H) {
  if (!m || m[2] || c.bitti || c.tip !== 'lig' || m[0] && m[1]) return null; const ev = m[0] === 0 ? 1 : -1, ks = H.map(h => h.k), s0 = kesin(c, ks), G = kesin(c, ks, [[m, ev]]), B = kesin(c, ks, [[m, 0]]), Y = kesin(c, ks, [[m, -ev]]), son = c.tur.slice(c.i).every((T, i) => !i || !T.m.some(x => x[0] === 0 || x[1] === 0)) && c.i === c.tur.length - 1;
  const avr = r => { if (ikili(c)) return {}; const T = tablo(c.takimlar.map((_, j) => j), c.tur.flatMap(t => t.m)), b = T.find(x => !x.i), q = T.find(x => x.i === r); return q.p === b.p ? { f: (b.a - b.y) - (q.a - q.y) } : {}; };
  for (const [i, h] of H.entries()) {
    if (s0[i]) continue; const d = n => ({ ...h, n }); if (B[i] > 0) return d('ber'); if (G[i] > 0) return { ...d('gal'), y: Y[i] < 0 ? 1 : 0 };
    if (son && G[i] === 0) for (const x of c.tur[c.i].m) { if (x[2] || !x[0] || !x[1]) continue; for (const [z, q] of [[[1, 0], 0], [[-1, 0], 1]]) { const r = x[q]; if (kesin(c, [h.k], [[m, ev], [x, -z[0]]])[0] > 0) return kesin(c, [h.k], [[m, ev], [x, 0]])[0] > 0 ? { ...d('ek'), r, ...avr(r) } : { ...d('ek'), r, r2: 1 }; } }
    if (B[i] < 0) return d('zor'); if (Y[i] < 0) return d('kay'); }
  return null;
}
/* Son haftada öbür maçların sonucu, bizim maçımız başlarken bir kez hesaplanır ve maç sırasında dakikasıyla gösterilir (kupa.js, sonHafta). c.onc: { i: hafta, L: [[ev, dep, sonuç, [[dakika, 0 ya da 1]]]] }. turBitir tabloya aynı sonucu yazar */
function onceOyna(c) {
  if (c.onc && c.onc.i === c.i) return c.onc.L; const L = c.tur[c.i].m.filter(m => !m[2] && c.takimlar[m[0]].insan == null && c.takimlar[m[1]].insan == null).map(m => { const x = m.slice(), mac = simule(c, x); return [m[0], m[1], x[2], mac.olay.filter(o => o.tur === 'gol').map(o => [o.dk, o.t])]; }); c.onc = { i: c.i, L }; return L;
}
/* İnsan maçları bitince: kalan maçlar oynanır, tur kapanır, ödüller dağıtılır */
function turBitir(c) {
  const T = c.tur[c.i]; if (c.onc) { if (c.onc.i === c.i) for (const [h, a, s] of c.onc.L) { const m = T.m.find(m => !m[2] && m[0] === h && m[1] === a); if (m) m[2] = s; } delete c.onc; } T.m.forEach(m => m[2] || simule(c, m)); const ins = c.takimlar.map((t, i) => i).filter(i => c.takimlar[i].insan != null), ver = (i, n) => { const t = c.takimlar[i]; if (t.t) c.odul[i] = (c.odul[i] || 0) + n; if (t.btc && c.tip === 'kupa') t.para = +(t.para + t.btc * .1).toFixed(1); };
  if (c.tip === 'lig') { /* bu hafta maçı olmayan takım dinlenir */ const oy = new Set(T.m.flatMap(m => [m[0], m[1]])); if (oy.size < c.takimlar.length) c.takimlar.forEach((t, i) => oy.has(i) || t.d.forEach(d => { if (d.sk) d.sk--; d.k = Math.round(d.k + (100 - d.k) * .9); })); }
  c.i++;
  if (c.tip === 'lig') { if (c.i === Math.floor(c.tur.length / 2)) ins.forEach(i => ver(i, c.cift ? 3 : 2)); if (c.i === c.tur.length) { c.bitti = true; c.sampiyon = tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m))[0].i; } return; }
  if (T.grup) { if (c.i < c.tur.length) return; gruptanCik(c); const v = c.tur[c.i].m.flat(); ins.forEach(i => v.includes(i) && ver(i, 1)); return; }
  if (T.ayak === 1) { c.tur.push({ ad: T.tad + ', rövanş', tad: T.tad, eleme: T.eleme, ayak: 2, m: T.m.map(([x, y, s]) => [y, x, null, [s[1], s[0]]]), ...(T.bay ? { bay: T.bay } : {}) }); return; }
  let k = (T.uc ? T.m.slice(0, 1) : T.m).map(m => m[m[2][4]]); if (T.sb) { /* play-off: 3. en alttaki galiple, 4. ötekiyle; ilk maç alttakinin sahasında */ k.sort((a, b) => T.sb.indexOf(b) - T.sb.indexOf(a)); k = [k[0], T.bay[0], k[1], T.bay[1]]; } else if (T.bay) k = karistir(k.concat(T.bay)); if (c.kura) k = karistir(k); if (k.length === 1) { c.bitti = true; c.sampiyon = k[0]; return; }
  elemeEkle(c, k); if (c.ucl && T.eleme === 4) { const F = c.tur[c.i]; F.uc = 1; F.m.push([...T.m.map(m => m[1 - m[2][4]]), null]); } ins.forEach(i => k.includes(i) && ver(i, 1));
}
/* İnsanın kupada nereye kadar geldiği */
function derece(c, ti) {
  if (c.tip === 'lig') return tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)).findIndex(s => s.i === ti) + 1;
  if (c.sampiyon === ti) return 'Şampiyon'; const e = c.tur.filter(t => t.eleme && t.m.some(m => m[0] === ti || m[1] === ti)).pop(); if (e && e.uc) { const m = e.m[1]; if (m[0] === ti || m[1] === ti) return m[2] ? m[m[2][4]] === ti ? 'Üçüncü' : 'Dördüncü' : 'Üçüncülük maçı'; } return e ? e.tad || e.ad : 'Grup aşaması';
}
/* Turun adı; final gününün ikinci maçı üçüncülük maçıdır */
const turAdi = (T, m) => m && m[4] ? `${m[4]}. hafta (erteleme)` : T.uc && m && m[0] === T.m[1][0] ? 'Üçüncülük maçı' : T.ad;
const elendi = (c, ti) => c.tip === 'kupa' && !c.bitti && !!c.tur[c.i].eleme && !c.tur[c.i].m.some(m => m[0] === ti || m[1] === ti);
/* Kariyerde lig ve kupalar aynı oyuncu kaydını paylaşır; kupanın kendi golü d.kx[kupa adı] içindedir */
function istatistik(c) { const kx = c.kar && c.tip === 'kupa', P = c.takimlar.flatMap((t, ti) => t.L.map((o, i) => ({ ad: o[0], yil: o[8], ti, ...(kx ? (t.d[i].kx || {})[c.ad] || { o: 0, g: 0, a: 0, n: 0 } : t.d[i]) }))).filter(p => p.o), en = Math.max(1, ...P.map(p => p.o)); const G = P.filter(p => p.g).sort((a, b) => b.g - a.g || a.o - b.o); return { enGol: ti => G.find(p => p.ti === ti) || null, gol: G.slice(0, 15), asist: P.filter(p => p.a).sort((a, b) => b.a - a.a || a.o - b.o).slice(0, 15), not: P.filter(p => p.o >= en * .5).sort((a, b) => b.n / b.o - a.n / a.o).slice(0, 15) }; }
/* Lig bitince aynı takımlarla yeni sezon */
function yeniSezon(c) { c.takimlar.forEach(t => t.d = t.d.map(d => ({ ...durum(), ...(d.st ? { st: 1 } : {}) }))); const y = ligKur(c.ad, c.takimlar, c.cift); y.sezon = c.sezon + 1; y.yl = c.yl; y.lg = c.lg; c.takimlar.forEach((t, i) => { if (t.insan != null && t.t) y.odul[i] = 3; }); return y; }

/* Oyuncu satışı: kayıtları kalsın diye silinmez, st ile işaretlenir */
function satilir(t, i) { const k = t.L.map((_, j) => j).filter(j => !t.d[j].st && j !== i); return !t.d[i].st && k.length >= 14 && k.some(j => t.L[j][2].includes('KL')); }
function sat(t, i) { if (!satilir(t, i)) return false; t.d[i].st = 1; t.para = +(t.para + fiyat(t.L[i][4]) * SATIS).toFixed(1); return true; }

const D = { evSah, sakSure, sampiyonu, cezaK, hakY, puanY, ikili, sonEk, sariSinir, LIGA, BUYUK, ZINCIR, birinci, yedekMi, cikan, playof, DONEM, kulAd, kulAdlar, donemYaz, kulupYer, ligOz, ligAd, sezonAd, tekrar, fiyat, para, SATIS, satilir, sat, durum, takim, fikstur, tablo, ligKur, kupaKur, hazir, kadro, taktikSakla, kural, elemeEkle, isle, simule, yarila, insanMac, kesin, anlam, onceOyna, turBitir, karBak, turAdi, derece, elendi, istatistik, yeniSezon, grupMac, karistir };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.SEZON = D;
})(typeof window !== 'undefined' ? window : globalThis);
