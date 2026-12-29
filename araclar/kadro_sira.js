// Kulüp listesindeki "kadrosu ligde N." sırası: oyun/sezon/dizin.js içindeki her kulübe üçüncü alan. Ölçü kariyerdekiyle aynıdır (SEZON.takim: dizilişe göre kurulmuş ilk 11'in gücü).
// node araclar/kadro_sira.js   (veri_yenile.sh havuz_verisi'nden sonra çağırır; diziliş ya da güç hesabı değişince de koşulmalı)
const fs = require('fs'), O = __dirname + '/../oyun/', Y = O + 'sezon/dizin.js'; global.window = global; const ev = f => (0, eval)(fs.readFileSync(O + f, 'utf8')); let V = null; global.LIGYIL = (k, d) => V = d;
ev('sezon/dizin.js'); global.taraf = (0, eval)(fs.readFileSync(O + 'taraf.js', 'utf8') + ';taraf'); global.MOTOR = require(O + 'motor.js'); const S = require(O + 'sezon.js'); let n = 0, yok = 0;
/* kariyer.js'teki lg ile aynı satır düzeni */
const lg = o => [...o.slice(0, 6), '', 0, '', null, o[8], o[7]];
for (const l in LIGLER) for (const y in LIGLER[l]) {
  const T = LIGLER[l][y].t, G = {}; ev(`sezon/${l}-${y}.js`); for (const u in T) if (V[u]) G[u] = S.takim({ ad: u, yl: +y, L: V[u].map(lg) }).guc; else yok++;
  for (const u in T) if (u in G) { T[u] = [T[u][0], T[u][1], 1 + Object.values(G).filter(g => g > G[u]).length]; n++; }
}
fs.writeFileSync(Y, 'LIGLER=' + JSON.stringify(LIGLER)); console.log('kulüp-sezon', n, 'kadrosu olmayan', yok);
