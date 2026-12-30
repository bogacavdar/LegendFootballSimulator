/* Süren sezonun kadroları: git'teki son hâl ile eldeki karşılaştırılır. node araclar/guncel_dene.js [yıl]
   Bakılanlar: kadro boyu, kaleci sayısı, aynı oyuncu iki takımda mı, tamamlama oyuncusu payı, lig gücü ve sırası, en çok değişen takımlar */
const fs = require('fs'), { execFileSync } = require('child_process'), K = __dirname + '/../', Y = process.argv[2] || '2026'; let D = {}; global.LIGYIL = (k, d) => D[k] = d;
const yeni = {}, eski = {}, L = fs.readdirSync(K + 'oyun/sezon').filter(f => f.endsWith(`-${Y}.js`)); let hata = 0; const H = s => { hata++; if (hata < 40) console.log('HATA', s); };
for (const f of L) { D = yeni; (0, eval)(fs.readFileSync(K + 'oyun/sezon/' + f, 'utf8')); D = eski; try { (0, eval)(execFileSync('git', ['show', 'HEAD:oyun/sezon/' + f], { cwd: K, maxBuffer: 1e8 }).toString()); } catch { } }
const g = T => { const v = T.map(o => o[4]).sort((a, b) => b - a).slice(0, 11); return v.reduce((a, b) => a + b, 0) / v.length; }, ort = v => v.reduce((a, b) => a + b, 0) / v.length, KIM = new Map(), F = [];
for (const k in yeni) {
  const N = yeni[k], E = eski[k] || {}, ad = Object.keys(N); let dol = 0, n = 0, ayni = 0;
  for (const u of ad) {
    const T = N[u], kl = T.filter(o => o[2].includes('KL')).length, no = new Set(T.map(o => o[1])); if (T.length < 16 || T.length > 34) H(`${k} ${u}: ${T.length} oyuncu`); if (kl < 1) H(`${k} ${u}: kaleci yok`); if (no.size < T.length) H(`${k} ${u}: aynı numara iki kez`);
    for (const m of [['STP', 'BEK'], ['OS', 'DOS', 'OOS'], ['SF', 'KNT']]) if (T.filter(o => o[2].some(x => m.includes(x))).length < 3) H(`${k} ${u}: ${m[0]} bölgesi zayıf`);
    for (const o of T) { n++; dol += o[8] >= 2e10; if (KIM.has(o[8])) H(`${o[0]}: ${KIM.get(o[8])} ve ${k} ${u}`); KIM.set(o[8], k + ' ' + u); if (E[u] && E[u].some(x => x[8] === o[8])) ayni++; if (o[3] < 15 || o[3] > 47) H(`${k} ${u} ${o[0]}: yaş ${o[3]}`); }
    if (E[u]) F.push([k, u, g(E[u]), g(T)]);
  }
  const s = X => Object.keys(X).sort((a, b) => g(X[b]) - g(X[a])).slice(0, 5).map(u => `${u} ${g(X[u]).toFixed(0)}`).join(', ');
  console.log(k.slice(0, 2), `kadro ${(n / ad.length).toFixed(1)}  tamamlama %${Math.round(100 * dol / n)}  aynı kalan %${Math.round(100 * ayni / n)}  güç ${ort(Object.values(E).map(g)).toFixed(1)} > ${ort(Object.values(N).map(g)).toFixed(1)}  | ${s(N)}`);
}
F.sort((a, b) => Math.abs(b[3] - b[2]) - Math.abs(a[3] - a[2])); console.log('en çok değişen', F.slice(0, 26).map(f => `${f[0].slice(0, 2)} ${f[1]} ${f[2].toFixed(0)}>${f[3].toFixed(0)}`).join(', ')); console.log(hata ? hata + ' sorun' : 'Kadrolar temiz.');
