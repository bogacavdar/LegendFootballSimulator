// Taktikler işe yarıyor mu? node araclar/taktik_dene.js [durum|fark] [deneme sayısı] [yıl]
//  durum: 60. dakikada geride / önde / berabere iken her anlayışın sonucu (eşit takımlar)
//  fark : zayıf takım güçlüye karşı en iyi taktikle ne yapıyor
const fs = require('fs'), K = __dirname + '/../oyun/'; global.window = global; const LY = {}; global.LIGYIL = (k, d) => LY[k] = d;
const M = require(process.env.MOTOR || K + 'motor.js'), ev = f => (0, eval)(fs.readFileSync(K + f, 'utf8')), [tip = 'durum', N = '1500', yil = '2010'] = process.argv.slice(2), n = +N, SUZ = process.argv[5];
const kadro = (l, u, kond) => { const k = l + '-' + yil; if (!LY[k]) ev(`sezon/${k}.js`); const L = LY[k][u].map(o => ({ ...M.oyuncu(o.slice(0, 6)), kond0: kond ?? 100 })), o = M.otoDiz(L); return { ad: u, oyuncular: L, ...o, anlayis: 0, pas: 1, pres: 1, sert: 1, guc: M.guc(L, o.ilk, o.diz) }; };
const yz = (a, b) => Math.round(a / b * 1000) / 10;
if (tip === 'durum') {
  const [l, u, v] = [process.argv[5] || 'TR', process.argv[6] || 'Fenerbahçe', process.argv[7] || 'Trabzonspor'], A = kadro(l, u, 74), B = kadro(l, v, 74); console.log(u, A.guc.toFixed(1), v, B.guc.toFixed(1));
  for (const [ad, g] of [['1-0 geride', [0, 1]], ['berabere', [0, 0]], ['1-0 önde', [1, 0]]]) for (const [ta, t] of [['çok savunmacı', { anlayis: -2 }], ['savunmacı', { anlayis: -1 }], ['dengeli', {}], ['hücumcu', { anlayis: 1 }], ['her şey hücuma', { anlayis: 2 }], ['hücumcu + pres', { anlayis: 1, pres: 2 }], ['savunmacı + geride', { anlayis: -1, pres: 0 }]]) {
    let G = 0, Be = 0, a = 0, y = 0; for (let i = 0; i < n; i++) { const m = new M.Mac({ ...A, yz: false }, B); m.faz = 2; m.sn = 3600; m.sonDk = 60; m.tk[0].gol = g[0]; m.tk[1].gol = g[1]; Object.assign(m.tk[0], t); let k = 0; while (!m.bitti && k++ < 5000) m.ilerle(); const [p, q] = m.tk.map(x => x.gol); p > q ? G++ : p === q && Be++; a += p - g[0]; y += q - g[1]; }
    console.log(ad.padEnd(11), ta.padEnd(19), 'galibiyet %' + yz(G, n), 'beraberlik %' + yz(Be, n), 'yenilgi %' + yz(n - G - Be, n), 'gol', (a / n).toFixed(2), 'yenen', (y / n).toFixed(2)); }
} else {
  const E = [['TR', 'Eskişehirspor', 'ES', 'Real Madrid'], ['TR', 'Eskişehirspor', 'TR', 'Galatasaray'], ['TR', 'Eskişehirspor', 'TR', 'Fenerbahçe'], ['ES', 'Getafe', 'ES', 'Real Madrid'], ['TR', 'Galatasaray', 'ES', 'Real Madrid']];
  for (const [l, u, a, v] of E) { if (tip === 'fark' && SUZ && SUZ !== u + '-' + v) continue; let A, B; try { A = kadro(l, u); B = kadro(a, v); } catch { console.log('yok', u, v); continue; } for (const [ta, t, akil] of [['dengeli', {}], ['savunmacı', { anlayis: -2, pres: 0 }], ['akıllı', { anlayis: -1 }, 1]]) { let G = 0, Be = 0, x = 0, y = 0; for (let i = 0; i < n; i++) { const m = new M.Mac({ ...A, yz: !!akil, ...t }, B); let k = 0; while (!m.bitti && k++ < 5000) m.ilerle(); const [p, q] = m.tk.map(z => z.gol); p > q ? G++ : p === q && Be++; x += p; y += q; } console.log(`${u} ${A.guc.toFixed(1)} - ${v} ${B.guc.toFixed(1)}`.padEnd(42), ta.padEnd(10), 'galibiyet %' + yz(G, n), 'beraberlik %' + yz(Be, n), 'gol', (x / n).toFixed(2), '-', (y / n).toFixed(2)); } }
}
