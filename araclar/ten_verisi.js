// Üç boyutlu maçta kimin koyu tenli çizileceği: Afrika ve Karayip milli takım kadrolarındaki adlar + bilinen futbolcuların elle yazılmış listesi. Çıktı: oyun/ten.js
const fs = require('fs'), K = __dirname + '/../oyun/', U = /^(Nijerya|Senegal|Kamerun|Gana|Fildişi|Togo|Angola|Mali|Burkina|Zambiya|Zaire|Kongo|Demokratik Kongo|Gine|Benin|Kenya|Uganda|Tanzanya|Zimbabve|Mozambik|Liberya|Sierra Leone|Gabon|Nijer|Gambiya|Ruanda|Burundi|Ekvator Ginesi|Yeşil Burun|Jamaika|Haiti|Trinidad)/;
global.window = global; const A = new Set(); global.KADRO = (k, d) => { for (const u in d) if (U.test(u)) d[u].forEach(o => A.add(o[0])); };
for (const f of fs.readdirSync(K + 'kadro')) if (f !== 'dizin.js') (0, eval)(fs.readFileSync(K + 'kadro/' + f, 'utf8'));
(0, eval)(fs.readFileSync(K + 'havuz/dizin.js', 'utf8')); global.HAVUZ = (k, L) => L.forEach(o => A.add(o[0]));
for (const g of Object.values(TAKIM)) if (Array.isArray(g)) for (const t of g) if (U.test(t[1])) { const f = `${K}havuz/${t[0]}.js`; if (fs.existsSync(f)) (0, eval)(fs.readFileSync(f, 'utf8')); }
const el = fs.readFileSync(__dirname + '/ten_elle.txt', 'utf8').split(/[\n,]/).map(s => s.trim()).filter(Boolean);
const V = new Set(), yok = new Set(el), KIM = new Map() /* tek adla bilinen (Edu, Alex, Jorginho) başka bir futbolcu da varsa o ad kimseyi boyamaz */; global.LIGYIL = (k, d) => { for (const u in d) for (const o of d[u]) { V.add(o[0]); if (!o[0].includes(' ')) KIM.set(o[0], (KIM.get(o[0]) || new Set()).add(o[8])); } };
for (const f of fs.readdirSync(K + 'sezon')) if (f !== 'dizin.js') (0, eval)(fs.readFileSync(K + 'sezon/' + f, 'utf8'));
global.KADRO = (k, d) => { for (const u in d) for (const o of d[u]) V.add(o[0]); }; for (const f of fs.readdirSync(K + 'kadro')) if (f !== 'dizin.js') (0, eval)(fs.readFileSync(K + 'kadro/' + f, 'utf8'));
const S = [...A].filter(a => V.has(a) && !(KIM.get(a)?.size > 1)); for (const a of el) if (V.has(a)) { yok.delete(a); S.push(a); }
fs.writeFileSync(K + 'ten.js', `/* araclar/ten_verisi.js üretir */\nwindow.TENK = new Set(${JSON.stringify([...new Set(S)].sort().join('|'))}.split('|'));\n`); console.log('ad', new Set(S).size, 'bulunamayan', [...yok].join(', '));
