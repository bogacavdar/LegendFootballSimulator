// Avrupa dosyalarına altı büyük lig dışından o yıl gerçekten hak kazananları ekler: node araclar/avrupa_gercek.js
// Önceki sezonun sırası lig verisinden okunur. Kayıt: { kulüp: [ülke, güç, kadro, hak] }, hak 1 Şampiyonlar Ligi, 2 UEFA; hak yoksa o ülkenin verisi yok ya da takım hak kazanmadı (0)
const fs = require('fs'), O = __dirname + '/../oyun/'; global.window = global; let A = null, T = null; global.AVRUPA = (y, o) => A = o; global.LIGYIL = (k, o) => T = o; const S = require(O + 'sezon.js'); (0, eval)(fs.readFileSync(O + 'sezon/dizin.js', 'utf8'));
const oku = f => (0, eval)(fs.readFileSync(O + f, 'utf8')), kucuk = Object.keys(S.LIGA).filter(l => !S.BUYUK.includes(l) && !S.ligOz(l).ust && S.ligOz(l).avr !== 0), iyi = L => L && L.length >= 15 && L.some(o => o[2].includes('KL')); let ek = 0, isr = 0;
for (let y = 1975; y <= 2026; y++) {
  const f = `avrupa/${y}.js`; if (!fs.existsSync(O + f)) continue; oku(f); for (const u in A) { if (A[u][4]) { delete A[u]; continue; } A[u].length = 3; if (y > 2021 && A[u][0] === 'Rusya') delete A[u]; }   // Rus kulüpleri 2022'den beri UEFA'dan men
  for (const l of kucuk) { if (l === 'RU' && y > 2021) continue;
    const G = LIGLER[l] && LIGLER[l][y - 1]; if (!G) continue; const cl = y < 1997 ? 1 : 2, L = Object.entries(G.t).sort((a, b) => a[1][1] - b[1][1]).slice(0, cl + 2).map(x => x[0]), ulke = S.ligAd(l, y).replace(/ Ligi$/, ''); T = null; try { oku(`sezon/${l}-${y}.js`); } catch { }
    const say = Object.keys(G.t); for (const u in A) if (say.includes(u) && !L.includes(u)) A[u][3] = 0;
    L.forEach((u, i) => { const h = i < cl ? 1 : 2; if (A[u]) { A[u][3] = h; isr++; } else if (T && iyi(T[u])) { const K = T[u].slice().sort((a, b) => b[4] - a[4]), kl = K.filter(o => o[2].includes('KL')).slice(0, 2), R = [...kl, ...K.filter(o => !kl.includes(o)).slice(0, 18)].map(o => o.slice(0, 9)), g = R.slice().sort((a, b) => b[4] - a[4]).slice(0, 11).reduce((a, o) => a + o[4], 0) / 11; A[u] = [ulke, Math.round(g), R, h, 1]; ek++; } });
  }
  fs.writeFileSync(O + f, `AVRUPA(${y},${JSON.stringify(A)});\n`);
}
console.log('eklenen', ek, 'zaten vardı', isr);
