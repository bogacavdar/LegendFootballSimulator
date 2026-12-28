/* Dar yerde görünen kısa kulüp adları: node araclar/kulup_kisa.js. araclar/kulup_kisa.txt'yi denetler, oyun/kulup.js içindeki KULKISA satırını yazar */
const fs = require('fs'), D = __dirname + '/../oyun/', L = new Function('window', fs.readFileSync(D + 'sezon/dizin.js', 'utf8') + ';return typeof LIGLER === "undefined" ? window.LIGLER : LIGLER')({});
const A = new Map(); for (const l in L) for (const y in L[l]) for (const u in L[l][y].t || {}) (A.get(u) || A.set(u, new Set()).get(u)).add(l);
const K = fs.readFileSync(__dirname + '/kulup_kisa.txt', 'utf8').split(/\r?\n/).filter(s => s && s[0] !== '#').map(s => s.split('|')), g = new Set(); let h = 0; const hata = m => { h++; console.log(m); };
for (const [u, k] of K) { if (!A.has(u)) hata(`veride yok: ${u}`); if (u.length < 17) hata(`kısaltmak gerekmiyor: ${u}`); if (!k || k.length > 15) hata(`kısası uzun: ${u} -> ${k}`); if (A.has(k) || g.has(k)) hata(`kısası başka kulüple aynı: ${u} -> ${k}`); g.add(k); }
const y = [...A.keys()].filter(u => u.length > 16 && !K.some(x => x[0] === u)); console.log(`${K.length} kısa ad, ${y.length} uzun ad olduğu gibi: ${y.join('; ')}`); if (h) process.exit(1);
const f = D + 'kulup.js', s = fs.readFileSync(f, 'utf8'), t = s.replace(/^const KULKISA = .*$/m, () => `const KULKISA = ${JSON.stringify(Object.fromEntries(K))};`); if (t === s) console.log('değişiklik yok'); else fs.writeFileSync(f, t);
