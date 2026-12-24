/* Bek ve kanat oyuncularının tarafı: veri/taraf.tsv (kimlik<TAB>L|R|LR) ve araclar/elle_taraf.txt -> oyun/taraf.js
   Kaynak: 17 dilin Vikipedi bilgi kutuları ve giriş paragrafları ("left-back", "sol bek", "Linksaußen"...), 24.12.2026.
   Tarafı bilinmeyen oyuncuya tahmin yazılmaz, oyunda iki tarafta da cezasız oynar.   node araclar/taraf_verisi.js */
const fs = require('fs'), T = new Map(), V = { L: [], R: [], LR: [] };
for (const l of fs.readFileSync('veri/taraf.tsv', 'utf8').split(/\r?\n/)) { const [a, b] = l.split('\t'); if (V[b]) T.set(+a, b); }
for (const l of fs.readFileSync('araclar/elle_taraf.txt', 'utf8').split(/\r?\n/)) { const m = /^(\d+) (LR|L|R) /.exec(l); if (m) T.set(+m[1], m[2]); }
for (const [i, t] of T) V[t].push(i);
const yaz = L => { let o = 0; return L.sort((a, b) => a - b).map(i => { const f = i - o; o = i; return f.toString(36); }).join(' '); };
fs.writeFileSync('oyun/taraf.js', `/* Bek ve kanat oyuncularının tarafı (araclar/taraf_verisi.js üretir, elle değiştirme). taraf(kimlik): 'L' sol, 'R' sağ, 'B' iki taraf, '' bilinmiyor */
const TARAF = new Map();
for (const [t, s] of [['L', '${yaz(V.L)}'], ['R', '${yaz(V.R)}'], ['B', '${yaz(V.LR)}']]) { let n = 0; for (const f of s.split(' ')) TARAF.set(n += parseInt(f, 36), t); }
const taraf = i => TARAF.get(+i) || '';
`);
console.log(`sol ${V.L.length}, sağ ${V.R.length}, iki taraf ${V.LR.length}, ${(fs.statSync('oyun/taraf.js').size / 1024).toFixed(0)} KB`);
