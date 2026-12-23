/* Kırılma anlarının kadroları veride var mı: node araclar/an_dene.js */
const fs = require('fs'), D = __dirname + '/../oyun/', k = fs.readFileSync(D + 'kirilma.js', 'utf8'), KIR = eval(k.slice(k.indexOf('const KIR = [') + 12, k.indexOf('\n];') + 2)), O = {}; let h = 0;
const oku = f => O[f] ||= JSON.parse((s => s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1))(fs.readFileSync(D + f, 'utf8')));
const nor = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i');
for (const m of KIR) for (const [n, t] of m.t.entries()) { const L = oku(t.k ? `sezon/${t.k}.js` : `kadro/${t.s}.js`)[t.ad]; if (!L) { h++; console.log(m.id, 'takım yok', t.ad, Object.keys(oku(t.k ? `sezon/${t.k}.js` : `kadro/${t.s}.js`)).join('|')); continue; } const A = L.map(p => p[0]), on = t.on.split(','); if (on.length !== 11) { h++; console.log(m.id, t.ad, on.length, 'kişi'); }
  for (const a of [...on, ...['cik', 'kir', 'yok'].flatMap(x => (t[x] || '').split(',').filter(Boolean)), ...m.ol.filter(o => o[0] === n).map(o => o[1])]) if (!A.includes(a)) { h++; const p = nor(a).split(/[ -]/).filter(x => x.length > 3 || a.length < 5); console.log(m.id, t.ad, '|', a, '->', A.filter(x => p.some(q => nor(x).includes(q))).join(', ') || 'YOK'); } }
console.log(KIR.length, 'an,', h, 'eksik');
