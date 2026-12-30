/* Oyunun logosu: node araclar/logo.js -> oyun/index.html içindeki <svg id="lgs"> satırını yazar; node araclar/logo.js simge <dosya.html> simge ve paylaşım görselleri için sayfa üretir.
   Harfler yazı tipi değildir, burada çizgiyle kurulur: her cihazda aynı görünür. Amblem: geri dönen ok (tarihi değiştir) ve içinde top */
const fs = require('fs'), path = require('path'), r = x => +x.toFixed(1);
function harf(h, w, t, c) {
  const a = t / 2, b = w - a, u = a, y = 100 - a, P = (...d) => d.join(''), pol = d => ({ d: P(d), dolu: 1 });
  const ust = `L${a} ${u + c}L${a + c} ${u}H${b - c}L${b} ${u + c}`, alt = `L${b} ${y - c}L${b - c} ${y}H${a + c}L${a} ${y - c}`;
  return {
    L: [`M${a} 0V${y}H${w}`], E: [`M${w} ${u}H${a}V${y}H${w}`, `M${a} 50H${w - t * .35}`], F: [`M${w} ${u}H${a}V100`, `M${a} 52H${w - t * .4}`],
    G: [`M${b} 33V${u + c}L${b - c} ${u}H${a + c}L${a} ${u + c}V${y - c}L${a + c} ${y}H${b - c}L${b} ${y - c}V${50 + a * .8}H${w * .5}`],
    N: [`M${a} 100V0`, `M${b} 100V0`, pol(`M0 0H${t * 1.2}L${w} 100H${w - t * 1.2}Z`)], D: [`M${a} ${u}H${b - c}L${b} ${u + c}V${y - c}L${b - c} ${y}H${a}Z`],
    O: [`M${a} 50${ust}${alt}Z`], T: [`M0 ${u}H${w}`, `M${w / 2} ${u}V100`], U: [`M${a} 0V${y - c}L${a + c} ${y}H${b - c}L${b} ${y - c}V0`],
    A: [`M${a} 100${ust}V100`, `M${a} 64H${b}`], B: [`M${a} ${u}H${b - c}L${b} ${u + c}V${50 - c * .7}L${b - c * .7} 50L${b} ${50 + c * .7}V${y - c}L${b - c} ${y}H${a}Z`, `M${a} 50H${b - c * .6}`],
    S: [`M${b} 31V${u + c}L${b - c} ${u}H${a + c}L${a} ${u + c}V${50 - c}L${a + c} 50H${b - c}L${b} ${50 + c}V${y - c}L${b - c} ${y}H${a + c}L${a} ${y - c}V69`],
    I: [`M${a} 0V100`], M: [`M${a} 100V0`, `M${b} 100V0`, pol(`M0 0H${t * 1.15}L${w / 2} ${62 - t * .9}L${w - t * 1.15} 0H${w}L${w / 2} ${62 + t * .6}Z`)],
    R: [`M${a} 100V${u}H${b - c}L${b} ${u + c}V${55 - c}L${b - c} 55H${a}`, pol(`M${w * .42} 55H${w * .42 + t * 1.15}L${w} 100H${w - t * 1.15}Z`)],
  }[h];
}
/* Satırı kurar: genişlikler harfe göre, sonuç tek çizgi yolu ve tek dolgu yolu */
function satir(yazi, G, t, c, ara, bos) {
  let x = 0, cz = '', dl = ''; const kay = (d, dx) => d.replace(/([MLHV])([^MLHVZ]*)/g, (_, k, s) => { const n = s.trim().split(/[ ,]+/).map(Number); return k + (k === 'V' ? r(n[0]) : k === 'H' ? r(n[0] + dx) : r(n[0] + dx) + ' ' + r(n[1])); });
  for (const h of yazi) { if (h === ' ') { x += bos; continue; } const w = h === 'I' ? t : G * ({ M: 1.28, T: .94, L: .88, F: .9, E: .92 }[h] || 1); for (const p of harf(h, w, t, c)) p.dolu ? dl += kay(p.d, x) : cz += kay(p, x); x += w + ara; }
  return { cz, dl, en: x - ara };
}
const kut = (a, R, k = 0) => [r(50 + R * Math.sin(a) + k), r(50 - R * Math.cos(a))], D = Math.PI / 180;
/* Amblem 100x100: --lv sarı, --lb top, --lk koyu */
function amblem() {
  const b5 = (cx, cy, R, a0) => 'M' + [0, 1, 2, 3, 4].map(i => { const a = a0 + i * 72 * D; return r(cx + R * Math.sin(a)) + ' ' + r(cy - R * Math.cos(a)); }).join('L') + 'Z';
  const [x0, y0] = kut(-52 * D, 43), [x1, y1] = kut(-6 * D, 43); let dis = '', cz = '';
  for (let i = 0; i < 5; i++) { const a = i * 72 * D, [cx, cy] = kut(a, 32.5); dis += b5(cx, cy, 10.5, a + Math.PI); const [p, q] = kut(a, 11), [s, u] = kut(a, 24); cz += `M${p} ${q}L${s} ${u}`; }
  return `<circle cx="50" cy="50" r="30.7" fill="var(--lb,#f4f8f5)"/><g clip-path="url(#lgt)" fill="var(--lk,#07110d)" stroke="var(--lk,#07110d)" stroke-width="2.6"><path stroke="none" d="${b5(50, 50, 12.5, 0)}${dis}"/><path fill="none" d="${cz}"/></g><g transform="matrix(-1 0 0 1 100 0)"><path fill="none" stroke="var(--lv,#ffd84d)" stroke-width="10" d="M${x1} ${y1}A43 43 0 1 1 ${x0} ${y0}"/><path fill="var(--lv,#ffd84d)" d="${(() => { const a = -52 * D, g = [Math.cos(a), Math.sin(a)], [i, j] = kut(a, 33), [k, l] = kut(a, 54), [m, n] = [r(x0 + 21 * g[0]), r(y0 + 21 * g[1])]; return `M${i} ${j}L${k} ${l}L${m} ${n}Z`; })()}"/></g>`;
}
const A = satir('LEGEND', 66, 22, 13, 11, 0), B0 = satir('FOOTBALL SIMULATOR', 62, 17, 13, 17, 44), o = A.en / B0.en, yB = 100 * o, Y = 100 + 15 + yB, egim = Math.tan(8 * D);
const yaz = (s, renk, t) => `<path fill="none" stroke="${renk}" stroke-width="${t}" d="${s.cz}"/><path fill="${renk}" d="${s.dl}"/>`;
const soz = `<g clip-path="url(#lga)">${yaz(A, 'var(--lv,#ffd84d)', 22)}</g><g transform="translate(0 115) scale(${o.toFixed(4)})" clip-path="url(#lgb)">${yaz(B0, 'var(--ly,#f4f8f5)', 17)}</g>`;
const en = Math.ceil(A.en + Y * egim), boy = Math.ceil(Y), sozG = `<g transform="matrix(1 0 ${(-egim).toFixed(3)} 1 ${r(Y * egim)} 0)">${soz}</g>`;
const am = boy, tam = am + 14 + en;
const kirp = `<clipPath id="lgt"><circle cx="50" cy="50" r="31"/></clipPath><clipPath id="lga"><path d="M0 0H${r(A.en)}V100H0Z"/></clipPath><clipPath id="lgb"><path d="M0 0H${r(B0.en)}V100H0Z"/></clipPath>`;
const SVG = `<svg id="lgs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${kirp}</defs><symbol id="lg" viewBox="0 0 ${tam} ${boy}"><g transform="scale(${(am / 100).toFixed(3)})">${amblem()}</g><g transform="translate(${am + 14} 0)">${sozG}</g></symbol><symbol id="lgm" viewBox="0 0 100 100">${amblem()}</symbol></svg>`;
module.exports = { SVG, tam, boy };
if (require.main === module) {
  if (process.argv[2] === 'simge') fs.writeFileSync(process.argv[3], `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#07110d}</style>${SVG}<svg id="a" width="1000" height="${r(1000 * boy / tam)}"><use href="#lg"/></svg><svg id="m" width="300" height="300"><use href="#lgm"/></svg><svg width="180" height="${r(180 * boy / tam)}"><use href="#lg"/></svg><svg width="32" height="32"><use href="#lgm"/></svg>`);
  else { const f = path.join(__dirname, '../oyun/index.html'); let s = fs.readFileSync(f, 'utf8'); if (!/<svg id="lgs"[\s\S]*?<\/svg>/.test(s)) throw 'index.html içinde lgs yok'; s = s.replace(/<svg id="lgs"[\s\S]*?<\/svg>/, () => SVG); fs.writeFileSync(f, s); }
  console.log('logo', tam, 'x', boy, SVG.length, 'bayt');
}
