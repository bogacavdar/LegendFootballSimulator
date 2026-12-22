// Altyapıdan çıkan (gerçekte olmayan) gençlerin adları: node araclar/ad_verisi.js -> oyun/ad.js
// Her ülkenin milli takım havuzundan ad ve soyadlar ayrı ayrı toplanır. Tanınan oyuncuların soyadları alınmaz ki uydurma genç gerçek bir yıldızla karışmasın.
const fs = require('fs'), K = __dirname + '/../oyun/'; global.window = global; const HV = {}; global.HAVUZ = (s, d) => HV[s] = d; const ev = f => (0, eval)(fs.readFileSync(K + f, 'utf8'));
ev('havuz/dizin.js'); const S = require(K + 'sezon.js'), R = {}; let t = 7; const rs = () => (t = (t * 48271) % 2147483647) / 2147483647, kar = a => a.map(x => [rs(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
for (const u of new Set([...Object.values(S.LIGA).map(l => l[1]), 'Çekoslovakya', 'Yugoslavya', 'Sovyetler Birliği'])) {
  const m = TAKIM.m.find(x => x[1] === u); if (!m) { console.log('yok', u); continue; } ev(`havuz/${m[0]}.js`); const A = {}, Y = {}, un = new Set();
  for (const r of HV[m[0]]) { const w = r[0].split(' '); if (w.length < 2) continue; const s = w[w.length - 1]; if (Math.max(...r[5].map(x => x[1])) >= 79) un.add(s); if (w.length === 2 && r[0].length < 24 && !/[.\d(]/.test(r[0]) && w.every(x => x.length > 2)) { A[w[0]] = (A[w[0]] || 0) + 1; Y[s] = 1; } }
  const ad = Object.entries(A).sort((a, b) => b[1] - a[1]).slice(0, 60).map(x => x[0]), sy = kar(Object.keys(Y).filter(s => !un.has(s) && !A[s])).slice(0, 90); if (ad.length < 10 || sy.length < 15) { console.log('az', u, ad.length, sy.length); continue; } R[u] = [ad.join(','), sy.join(',')];
}
fs.writeFileSync(K + 'ad.js', 'ADLAR=' + JSON.stringify(R) + ';\n'); console.log(Object.keys(R).length, 'ülke', fs.statSync(K + 'ad.js').size); for (const u of ['Türkiye', 'İngiltere', 'Brezilya', 'Suudi Arabistan']) if (R[u]) console.log(u, R[u][0].slice(0, 150), '|', R[u][1].slice(0, 150));
