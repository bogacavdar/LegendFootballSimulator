'use strict';
/* Eskiden birlikte oynamış olanlar. Kaynak oyuncu kimlikleridir (kimlik/): iki oyuncu aynı kulüpte aynı yıllarda bulunduysa birbirini tanır.
   Kariyerde yalnızca transferle gelenlere bakılır: baştan aynı kadroda olanlar zaten bir takımdır, onlara ayrıca pay verilmez. Sonuç KR.es içinde saklanır: { 'küçük kimlik-büyük kimlik': sezon } */
let ESK = {}; const esAn = (a, b) => a < b ? a + '-' + b : b + '-' + a;
M.eskiKur((a, b) => a && b && !(a < 0) && !(b < 0) && ESK[esAn(a, b)] || 0);
/* En çok y yılına kadar aynı kulüpte geçen sezonlar: { n, u: kulüp } ya da null */
function birlikte(a, b, y = 9999) {
  let r = null; if (!a || !b) return r;
  for (const p of a[1]) for (const q of b[1]) if (p[0] === q[0]) { const s = x => Math.min(x[2] || y, y), b0 = Math.max(p[1], q[1]), n = Math.min(s(p), s(q)) - b0, tek = x => s(x) === x[1]; if (b0 >= y || n < 0 || !n && !(tek(p) && tek(q))) continue; const k = Math.max(1, n); if (!r || k > r.n) r = { n: k, u: p[0] }; }
  return r;
}
const esYukle = ids => Promise.all([...new Set(ids.filter(i => i > 0))].map(i => kimlikYukle(i).catch(() => 0))), gercekK = i => i > 0 && KM[i] && !KY.dolgu(i) ? KM[i] : null;
/* Kariyer: transferle gelen her oyuncunun kadrodakilerle geçmişi. Kadro değişmediyse iş yapmaz */
async function eskiKariyer() {
  const K = KR; if (!K || !K.P) return; ESK = K.es || {}; const G = K.P.filter(p => p.dnm && p.id > 0), iz = G.length ? K.y + ':' + K.P.map(p => p.id).join() : ''; if (iz === (K.esIz || '')) return;
  if (!G.length) { K.es = ESK = {}; K.esIz = iz; return; } await esYukle(K.P.map(p => p.id)); if (KR !== K || G.some(p => !KM[p.id])) return;
  const R = {}; for (const p of G) for (const q of K.P) if (q !== p) { const x = birlikte(gercekK(p.id), gercekK(q.id), Math.max(K.bas, p.gel)); if (x) R[esAn(p.id, q.id)] = x.n; } K.es = ESK = R; K.esIz = iz;
}
/* Hayal kadrosu: iki takımda da aynı kural. Geçmişler yildiz_gecmis.js içinde, kimlik yerine 'ad|doğum yılı' */
const ygYukle = () => window.YGECMIS ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = 'yildiz_gecmis.js?v=' + SURUM[0][0]; x.onload = ok; x.onerror = no; document.head.append(x); });
const ygBak = k => { const s = YGECMIS.o[k], n = x => 1900 + parseInt(x, 36); return s ? [0, s.split(' ').map(x => { const [u, a, b] = x.split('.'); return [YGECMIS.t[parseInt(u, 36)], n(a), b ? n(b) : 0]; })] : null; };
function eskiKarma(T) { ESK = {}; if (!window.YGECMIS) return; for (const t of T) for (const a of t.oyuncular) for (const b of t.oyuncular) if (a.kim < b.kim) { const x = birlikte(ygBak(a.kim), ygBak(b.kim), 2026); if (x) ESK[esAn(a.kim, b.kim)] = x.n; } }
/* Oyuncu kartına: kadrodaki eski takım arkadaşları */
async function eskiYaz(kt, id) {
  const K = KR; if (!K || !K.P || !(id > 0)) return; const ben = K.P.find(p => p.id === id), D_ = K.P.filter(p => p.id !== id && p.id > 0 && (!ben || ben.dnm || p.dnm)); if (!D_.length) return; await esYukle([id, ...D_.map(p => p.id)]); if (!kt.isConnected || KR !== K) return;
  const L = D_.map(p => [p, birlikte(gercekK(id), gercekK(p.id), Math.max(K.bas, ben && ben.dnm ? ben.gel : ben ? p.gel : K.y))]).filter(x => x[1]).sort((a, b) => b[1].n - a[1].n), n_ = L.length > 5 ? L.length - 4 : 0; if (n_) L.length = 4; if (L.length) kt.insertAdjacentHTML('beforeend', `<br>Eski takım ${L.length > 1 ? 'arkadaşları' : 'arkadaşı'}: ${L.map(([p, x]) => `<b>${e(p.ad)}</b> <span class="soluk">${e(x.u)}</span>`).join(', ')}${n_ ? ` ve ${n_} kişi daha` : ''}. Uyumları biraz daha iyi.`);
}
