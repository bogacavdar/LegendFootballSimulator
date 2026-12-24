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
function takim(t) { const L = t.L.map(M.oyuncu), o = M.otoDiz(L, t.yl || t.yil); return { anlayis: 0, pas: 1, pres: 1, sert: 1, yon: 0, terc: 0, insan: null, ...t, diz: t.diz || o.diz, ilk: t.ilk || o.ilk, d: t.L.map(durum), guc: M.guc(L, t.ilk || o.ilk, t.diz || o.diz) }; }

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
const cikan = (T, c) => T.filter(u => !yedekMi(u)).slice(0, c);
const ligAd = (l, y) => { const o = ligOz(l).eski; return (o && y < o[0] ? o[1] : LIGA[l][0]) + ' Ligi'; };
const sezonAd = (y, l) => l && y < (ligOz(l).tak || 0) ? String(y) : `${y}-${y === 1999 ? 2000 : String((y + 1) % 100).padStart(2, '0')}`;
const tekrar = n => n <= 10 ? 4 : n <= 13 ? 3 : 2;   // küçük ligler gerçekte de aynı rakiple 3-4 kez oynar
/* cift: false tek devre, true iki devre, sayı ise o kadar devre */
function fikstur(ids, cift) {
  const a = ids.slice(); if (a.length % 2) a.push(-1); const n = a.length, T = [];
  for (let h = 0; h < n - 1; h++) { const m = []; for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x >= 0 && y >= 0) m.push((i ? i % 2 : h % 2) ? [y, x, null] : [x, y, null]); } T.push(m); a.splice(1, 0, a.pop()); }
  const R = []; for (let k = 0; k < (cift === true ? 2 : cift || 1); k++) R.push(...T.map(m => m.map(([x, y]) => k % 2 ? [y, x, null] : [x, y, null]))); return R;
}
/* O yılın kuralları. c.yl: yıl, c.lg: lig (X: uluslararası). Galibiyet eskiden 2 puandı, değişiklik hakkı 1995'e kadar 2, 2020'ye kadar 3'tü */
const UCPUAN = { EN: 1981, TR: 1987, IT: 1994, FR: 1994, X: 1994 };
const hakY = c => !c.yl ? 5 : c.yl < 1995 ? 2 : c.yl < 2020 ? 3 : 5, puanY = c => c.yl && c.yl < (UCPUAN[c.lg] || 1995) ? 2 : 3;
/* sonuç: [gol, gol, penaltı, penaltı, kazanan (0/1/-1), uzatma mı, galibiyet 2 puansa 2] */
function tablo(ids, maclar) {
  const S = {}; ids.forEach(i => S[i] = { i, o: 0, g: 0, b: 0, m: 0, a: 0, y: 0, p: 0, f: [] });
  for (const [x, y, s] of maclar) if (s && S[x] && S[y]) { const f = (z, a, b) => { z.o++; z.a += a; z.y += b; a > b ? (z.g++, z.p += s[6] || 3, z.f.push('G')) : a < b ? (z.m++, z.f.push('M')) : (z.b++, z.p++, z.f.push('B')); }; f(S[x], s[0], s[1]); f(S[y], s[1], s[0]); }
  return Object.values(S).sort((a, b) => b.p - a.p || (b.a - b.y) - (a.a - a.y) || b.a - a.a || a.i - b.i);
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
function elemeEkle(c, ids) { const m = []; for (let i = 0; i < ids.length; i += 2) m.push([ids[i], ids[i + 1], null]); const ad = TURAD[ids.length], ik = c.cift && ids.length > 2; c.tur.push({ ad: ik ? ad + ', ilk maç' : ad, tad: ad, eleme: ids.length, m, ...(ik ? { ayak: 1 } : {}), ...(c.kar && (ids.length === 2 || c.notr) ? { notr: 1 } : {}) }); if (ids.length === 4 && !c.kar) c.takimlar.forEach(t => t.d.forEach(d => d.sr = 0)); }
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
function eksikDoldur(L, ilk, diz) {
  const S = M.DIZ[diz], E = ilk.map((i, k) => i < 0 ? k : -1).filter(k => k >= 0), n = 1 << E.length; if (n < 2) return ilk; let D = Array(n); D[0] = [0, null];
  L.forEach((o, j) => { if (ilk.includes(j)) return; const V = E.map(k => { const u = M.uyum(S[k].m, o); return 1e6 + (u >= .95 ? 12 : u < .9 ? -1e3 : 0) + o.ov * M.yerUy(S[k], o); }), Z = D.slice(); for (let q = 0; q < n; q++) if (D[q]) for (let b = 0; b < V.length; b++) if (!(q >> b & 1)) { const h = q | 1 << b, v = D[q][0] + V[b]; if (!Z[h] || v > Z[h][0]) Z[h] = [v, [E[b], j, D[q][1]]]; } D = Z; });
  const r = ilk.slice(); for (let z = D.filter(Boolean).sort((a, b) => b[0] - a[0])[0][1]; z; z = z[2]) r[z[0]] = z[1]; return r;
}
function kadro(c, ti, ev) {
  const t = c.takimlar[ti], id = hazir(t, c), oy = id.map(i => { const o = M.oyuncu(t.L[i]), d = t.d[i]; return { ...o, yil: t.L[i][8] || '', asil: i, kond0: d.k, mor0: kis(d.m + (ev && (c.tip === 'lig' || c.kar && !c.tur[c.i].notr) ? 2 + (t.sey || 0) : 0), 15, 92) }; });
  let diz = t.diz, ilk; const yor = oy.map(o => ({ ...o, ov: o.ov * (1 - (100 - o.kond0) * .0036) }));
  if (t.insan == null) { const o = M.otoDiz(yor, t.yil || c.yl /* rakip, döneminin dizilişini yeğler */); diz = o.diz; ilk = o.ilk; }
  else ilk = eksikDoldur(yor, t.ilk.map(i => id.indexOf(i)), diz);
  return { ti, ad: t.ad, tur: t.insan == null ? t.alt : t.insan, yil: t.yil || '', renk: t.renk, oyuncular: oy, diz, ilk, anlayis: t.anlayis, pas: t.pas, pres: t.pres, sert: t.sert, yon: t.yon || 0, terc: t.terc || 0, huy: t.huy, mark: -1, tz: t.insan == null ? null : t.tz };
}
/* İnsanın taktik ekranında kurduğu düzeni sakla (cezalı/sakat yerine giren geçici oyuncular dahil) */
function taktikSakla(c, K) { const t = c.takimlar[K.ti]; t.diz = K.diz; t.ilk = K.ilk.map(i => i < 0 ? -1 : K.oyuncular[i].asil); for (const a of ['anlayis', 'pas', 'pres', 'sert', 'yon', 'terc']) t[a] = K[a]; }

/* ---------- maç sonucu ---------- */
function isle(c, mac, KS, m, eleme) {   // KS: motora verilen iki kadro; m: fikstür satırı
  const g = mac.tk.map(t => t.gol), haber = [], kk = c.kar && c.tip === 'kupa', donme = c.tip === 'lig' ? (m[4] ? .75 : .85) : kk ? .75 : .7, sinir = c.tip === 'lig' || kk ? 4 : 2;
  KS.forEach((K, n) => { const t = c.takimlar[K.ti], f = g[n] - g[1 - n], z = mac.kazanan < 0 ? 0 : mac.kazanan === n ? 1 : -1;
    if (t.btc) t.para = +(t.para + t.btc * (z > 0 ? (c.tip === 'lig' ? .015 : .03) : z ? 0 : (c.tip === 'lig' ? .005 : .01))).toFixed(1);
    t.d.forEach(d => { const q = cezaK(c, d); if (d.sk) d.sk--; if (q.cz) q.cz--; });
    const oyn = new Set(); mac.tk[n].L.forEach(o => { const d = t.d[o.asil]; if (!o.dk && !o.kirmizi) return; oyn.add(o.asil); if (kk) { d.ko = (d.ko || 0) + 1; d.kg = (d.kg || 0) + o.gol; d.ka = (d.ka || 0) + o.asist; const x = (d.kx ??= {})[c.ad] ??= { o: 0, g: 0, a: 0, n: 0 }; x.o++; x.g += o.gol; x.a += o.asist; x.n = +(x.n + o.not).toFixed(1); } else { d.o++; d.g += o.gol; d.a += o.asist; d.n = +(d.n + o.not).toFixed(2); } d.k = o.kond; d.m = o.mor;
      if (o.kirmizi || o.sari) { const q = kk ? (d.kc ??= {})[c.ad] ??= { cz: 0, sr: 0 } : d, yr = kk ? ` Cezasını ${c.ad} maçlarında çekecek.` : '';
        if (o.kirmizi) { q.cz = o.sari >= 2 ? 1 : 2; haber.push([K.ti, `${o.ad} kırmızı kart gördü, ${q.cz} maç cezalı.${yr}`]); }
        else { q.sr += o.sari; if (q.sr >= sinir) { q.sr = 0; q.cz = 1; haber.push([K.ti, `${o.ad} sarı kart sınırını doldurdu, 1 maç cezalı.${yr}`]); } } }
      if (o.sakat) { const r = R(); d.sk = r < .5 ? 1 + Math.floor(R() * 2) : r < .85 ? 3 + Math.floor(R() * 3) : 6 + Math.floor(R() * 5); const kal = o.sahada && mac.sn - (o.sakSn || 0) > 240, zr = mac.tk[n].deg >= mac.hak; if (kal) d.sk += 1 + Math.floor(R() * 3); haber.push([K.ti, `${o.ad} sakatlandı, ${d.sk} maç yok.${kal ? (zr ? ' Değişiklik hakkı kalmadığı için sahada kaldı, iyileşmesi uzadı.' : ' Sakat sakat oynadığı için iyileşmesi uzadı.') : ''}`]); } });
    t.d.forEach((d, i) => { const fz = t.L[i][5][5], ys = t.L[i][3]; d.k = Math.round(kis(d.k + (100 - d.k) * kis(donme + (fz - 70) * .002 - Math.max(0, ys - 30) * .008, .45, .95), 20, 100));
      d.m = Math.round(kis(55 + (d.m - 55) * (oyn.has(i) ? .6 : .85) + z * (eleme ? 6 : 4) + (Math.abs(f) > 2 ? Math.sign(f) * 3 : 0) - (oyn.has(i) ? 0 : 1), 22, 88)); }); });
  const ters = KS[0].ti !== m[0], y = a => ters ? [a[1], a[0]] : a, p = mac.penalti ? y(mac.penalti.g) : [null, null];
  m[2] = [...y(g), ...p, mac.kazanan < 0 ? -1 : ters ? 1 - mac.kazanan : mac.kazanan, mac.faz > 2 ? 1 : 0, ...(puanY(c) === 2 ? [2] : [])];
  if (c.kar) KS.forEach(K => { const t = c.takimlar[K.ti]; if (t.insan == null) return; const s = M.imza(t); t.tz = s ? { s, n: t.tz && t.tz.s === s ? t.tz.n + 1 : 1 } : null; });
  const gol = n => mac.olay.filter(o => o.tur === 'gol' && o.t === n).map(M.golYaz).join(', ');
  KS.forEach((K, n) => { const t = c.takimlar[K.ti]; if (t.insan != null) c.son[K.ti] = { m: m.slice(), gol: ters ? [gol(1), gol(0)] : [gol(0), gol(1)], tur: turAdi(c.tur[c.i], m), haber: haber.filter(h => h[0] === K.ti).map(h => h[1]) }; });
}
/* Gol bolluğu: lig ve beşer yıllık dönem (1975'ten başlar), yüzde. Gerçek ortalamaya yaklaştırır, üreten araclar/gol_ayari.js */
const GOLK = {AT: '112 110 108 110 112 107 103 103 102 101 102', SE: '101 103 109 116 120 119 116 114 111 107 107', HR: '100 100 100 113 113 111 109 107 105 104 106', BE: '105 106 108 113 118 116 110 106 103 103 104', SC: '119 114 109 110 115 112 104 102 105 110 113', UA: '100 100 124 124 122 119 114 109 108 108 108', DE: '118 121 120 117 113 109 107 103 104 110 113', FR: '106 103 97 95 96 95 93 96 101 104 107', BR: '100 100 100 100 118 113 105 96 93 91 90', ES: '101 102 106 108 105 100 98 99 100 100 102', IT: '88 85 85 91 96 98 98 99 99 97 94', SA: '100 100 100 100 107 107 107 108 107 104 101', GR: '100 87 91 99 109 111 104 98 94 92 92', CH: '106 103 102 108 115 115 110 105 102 105 109', RU: '109 107 105 112 115 106 96 94 95 97 98', NL: '120 121 121 125 126 121 114 108 105 107 108', PT: '100 100 99 99 103 106 103 102 99 97 98', D2: '123 123 125 126 119 111 106 104 106 111 117', NO: '115 117 120 122 119 112 107 105 105 105 104', DK: '100 100 125 120 114 111 109 106 105 106 107', RS: '100 100 114 118 123 120 112 110 109 104 99', PL: '111 114 119 125 127 121 110 105 106 107 106', CZ: '110 112 112 115 124 122 112 108 108 106 103', RO: '100 100 122 120 117 111 105 98 93 92 96', TR: '96 98 106 111 111 113 113 106 101 102 102', EN: '101 103 103 102 100 97 99 101 100 100 101', D3: '100 100 100 100 100 114 111 108 105 106 108', E2: '101 104 108 113 111 106 104 106 104 99 97', E3: '108 112 115 119 121 115 108 106 106 104 102', I2: '92 92 94 101 107 106 103 102 102 101 100', S2: '100 97 98 101 103 104 103 100 95 91 94', F2: '100 100 100 102 102 99 97 101 104 102 101', T2: '100 100 100 100 100 118 113 106 101 99 100'};
const golK = c => { const k = GOLK[c.lg]; return k && c.yl ? +k.split(' ')[Math.min(10, Math.max(0, Math.floor((c.yl - 1975) / 5)))] / 100 : 1; };
/* VAR hangi kupada hangi yıl başladı: Şampiyonlar Ligi 2018-19 elemeleri, Avrupa Ligi 2019-20 elemeleri (gruplar 2021), milli elemeler 2021. Ligler motor.js VARY içinde */
const varK = (c, T) => { const y = c.yl; if (!y) return {}; const v = c.eleme ? y > 2020 : c.kod === 'cl' ? y > 2018 || y === 2018 && !T.grup : c.kod === 'uefa' ? y > (T.grup ? 2020 : 2018) : c.kod === 'yk' ? y > 2018 : null; return v == null ? {} : { vr: v }; };
/* Maçın kuralları. ev: ev sahibi motora kaçıncı takım olarak veriliyor. Rövanşta m[3] = ilk maçın golleri, [m[0], m[1]] sırasıyla */
function kural(c, m, ev = 0) { const T = c.tur[c.i]; return { ...(c.kar ? { duvar: ev || c.takimlar[m[0]].insan != null ? 0 : 1 } : {}), hak: hakY(c), gk: golK(c), lg: c.lg, yl: c.yl, ...varK(c, T), saha: T.notr || c.tip === 'kupa' && !c.kar ? -1 : ev, uzatma: !!T.eleme && T.ayak !== 1, ...(T.ayak === 2 ? { ilk: ev ? [m[3][1], m[3][0]] : m[3], dis: !!c.dis, ev } : {}) }; }
function simule(c, m) { const el = !!c.tur[c.i].eleme, KS = [kadro(c, m[0], true), kadro(c, m[1], false)], ku = kural(c, m); isle(c, M.hizli(KS[0], KS[1], { ...ku, fark: ku.saha < 0 ? .5 : 1 }), KS, m, el); }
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

/* İnsan maçları bitince: kalan maçlar oynanır, tur kapanır, ödüller dağıtılır */
function turBitir(c) {
  const T = c.tur[c.i]; T.m.forEach(m => m[2] || simule(c, m)); const ins = c.takimlar.map((t, i) => i).filter(i => c.takimlar[i].insan != null), ver = (i, n) => { const t = c.takimlar[i]; if (t.t) c.odul[i] = (c.odul[i] || 0) + n; if (t.btc && c.tip === 'kupa') t.para = +(t.para + t.btc * .1).toFixed(1); };
  if (c.tip === 'lig') { /* bu hafta maçı olmayan takım dinlenir */ const oy = new Set(T.m.flatMap(m => [m[0], m[1]])); if (oy.size < c.takimlar.length) c.takimlar.forEach((t, i) => oy.has(i) || t.d.forEach(d => { if (d.sk) d.sk--; d.k = Math.round(d.k + (100 - d.k) * .9); })); }
  c.i++;
  if (c.tip === 'lig') { if (c.i === Math.floor(c.tur.length / 2)) ins.forEach(i => ver(i, c.cift ? 3 : 2)); if (c.i === c.tur.length) { c.bitti = true; c.sampiyon = tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m))[0].i; } return; }
  if (T.grup) { if (c.i < c.tur.length) return; gruptanCik(c); const v = c.tur[c.i].m.flat(); ins.forEach(i => v.includes(i) && ver(i, 1)); return; }
  if (T.ayak === 1) { c.tur.push({ ad: T.tad + ', rövanş', tad: T.tad, eleme: T.eleme, ayak: 2, m: T.m.map(([x, y, s]) => [y, x, null, [s[1], s[0]]]) }); return; }
  let k = (T.uc ? T.m.slice(0, 1) : T.m).map(m => m[m[2][4]]); if (T.bay) k = k.concat(T.bay); if (c.kura) k = karistir(k); if (k.length === 1) { c.bitti = true; c.sampiyon = k[0]; return; }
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

const D = { sampiyonu, cezaK, hakY, puanY, LIGA, BUYUK, ZINCIR, birinci, yedekMi, cikan, ligOz, ligAd, sezonAd, tekrar, fiyat, para, SATIS, satilir, sat, durum, takim, fikstur, tablo, ligKur, kupaKur, hazir, kadro, taktikSakla, kural, elemeEkle, isle, simule, insanMac, turBitir, karBak, turAdi, derece, elendi, istatistik, yeniSezon, grupMac, karistir };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.SEZON = D;
})(typeof window !== 'undefined' ? window : globalThis);
