// Hayal kadrosu için dizin: her futbolcunun kulüpteki en iyi yılı, gücü 80 ve üstü olanlar. node araclar/yildiz_verisi.js -> oyun/yildiz.js
const fs = require('fs'), K = __dirname + '/../oyun/'; global.window = global; const ev = f => (0, eval)(fs.readFileSync(K + f, 'utf8')), H = {}; global.HAVUZ = (s, d) => H[s] = d;
ev('havuz/dizin.js'); const M = new Map();
for (const t of TAKIM.k) { if (t[4] < 78) continue; try { ev(`havuz/${t[0]}.js`); } catch { continue; } for (const r of H[t[0]]) for (const v of r[5]) if (v[1] >= 80) { const k = r[0] + '|' + r[2], e = M.get(k); if (!e || v[1] > e[4]) M.set(k, [r[0], r[1], r[2], v[0], v[1], v.slice(2), t[1]]); } delete H[t[0]]; }
const L = [...M.values()].sort((a, b) => b[4] - a[4] || a[0].localeCompare(b[0], 'tr')), T = [...new Set(L.map(x => x[6]))]; for (const x of L) x[6] = T.indexOf(x[6]);
fs.writeFileSync(K + 'yildiz.js', `YILDIZ=${JSON.stringify({ t: T, o: L })};\n`); console.log(L.length, 'oyuncu', T.length, 'kulüp', fs.statSync(K + 'yildiz.js').size, L.slice(0, 12).map(x => `${x[0]} ${x[3]} ${x[4]} ${T[x[6]]}`).join(', '));
