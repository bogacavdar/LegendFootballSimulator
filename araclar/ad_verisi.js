// Altyapıdan çıkan (gerçekte olmayan) gençlerin adları: node araclar/ad_verisi.js -> oyun/ad.js
// Her ülkenin milli takım havuzundan ad ve soyadlar ayrı ayrı toplanır. Tanınan oyuncuların soyadları alınmaz ki uydurma genç gerçek bir yıldızla karışmasın.
// Elde ad.js varsa ad, soyad ve ek soyadların listesi ve sırası korunur (kurgu dünyaları adları sıra numarasından seçer, eski kayıtlardaki oyuncuların adı değişmesin), yalnızca yıllar yenilenir. YENI=1 listeyi baştan kurar.
// Çıktı: { ülke: [adlar, soyadlar, adların ilk yılı, soyadların ilk yılı, 1985'ten önceki ek soyadlar, gerçek birinin adı olan birleşimler] }. Yıl: 1970'ten beri geçen süre, iki basamak, 36 tabanında; oyundaki lig ve milli takım kayıtlarında ilk görüldüğü sezon. Hiç görülmeyen 2026 sayılır.
const fs = require('fs'), K = __dirname + '/../oyun/'; global.window = global; const HV = {}; global.HAVUZ = (s, d) => HV[s] = d; const ev = f => (0, eval)(fs.readFileSync(K + f, 'utf8'));
ev('havuz/dizin.js'); const S = require(K + 'sezon.js'), R = {}; let t = 7; const rs = () => (t = (t * 48271) % 2147483647) / 2147483647, kar = a => a.map(x => [rs(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
let ESKI = {}; if (!process.env.YENI && fs.existsSync(K + 'ad.js')) { ev('ad.js'); ESKI = ADLAR; }
// Kaynaktaki yazım hataları: yerine aynı sıraya doğrusu girer
const DUZ = { DiFlorio: 'Di Florio', Espositon: 'Esposito', Germany: 'Germain', 'Fatupua-Lecaill': 'Lecaille' };
// oyuncuların ülkesi ve lig kayıtlarındaki ilk yılı
const KM = {}; global.KIMLIK = (k, o) => { for (const i in o) KM[i] = o[i][0]; }; for (const f of fs.readdirSync(K + 'kimlik')) ev('kimlik/' + f);
const G = new Map(), HEP = new Map(), GUC = new Map(); const gor = (M_, a, y) => { if (!(M_.get(a) <= y)) M_.set(a, y); };
const yaz = (ad, u, y, ov) => { const w = ad.split(' '); if (w.length < 2) return; const s = w.slice(1).join(' '); for (const [n, x] of [['a', w[0]], ['s', w[w.length - 1]], ['s', s]]) { gor(HEP, n + x, y); for (const q of (u || '').split('/')) { gor(G, q + '|' + n + x, y); if (n === 's') GUC.set(q + '|' + x, Math.max(ov, GUC.get(q + '|' + x) || 0)); } } };
global.LIGYIL = (k, V) => { const y = +k.split('-').pop(); for (const u in V) for (const o of V[u]) yaz(o[0], KM[o[8]], y, o[4]); }; for (const f of fs.readdirSync(K + 'sezon').filter(f => /^\w+-\d+\.js$/.test(f)).sort()) ev('sezon/' + f);
// Gerçek futbolcu ve hocaların tam adları: uydurma ad bunlardan biri olamaz (kariyer.js adUydur). Tamamlama oyuncuları (kimliği 2e10 ve üstü) gerçek değildir
const GERCEK = new Set(); global.LIGYIL = (k, V) => { for (const u in V) for (const o of V[u]) if (o[8] < 2e10) GERCEK.add(o[0]); }; global.KADRO = (k, V) => { for (const u in V) for (const o of V[u]) GERCEK.add(o[0]); }; global.KULUP = (k, V) => { for (const u in V) for (const h of V[u].h || []) GERCEK.add(h[0]); };
{ const hv = global.HAVUZ; global.HAVUZ = (s, d) => { for (const r of d) GERCEK.add(r[0]); }; for (const k of ['sezon', 'kadro', 'kulup', 'havuz']) for (const f of fs.readdirSync(K + k)) if (f !== 'dizin.js') ev(k + '/' + f); global.HAVUZ = hv; }
const cakisan = (A, S_) => { const L = []; let o = 0; A.forEach((a, i) => S_.forEach((s, j) => { if (GERCEK.has(a + ' ' + s)) { const n = i * S_.length + j; L.push((n - o).toString(36)); o = n; } })); return L.join(' '); };
const kod = y => (Math.min(y ?? 2026, 2026) - 1970).toString(36).padStart(2, '0');
for (const u of new Set([...Object.values(S.LIGA).map(l => l[1]), 'Çekoslovakya', 'Yugoslavya', 'Sovyetler Birliği'])) {
  const m = TAKIM.m.find(x => x[1] === u); if (!m) { console.log('yok', u); continue; } ev(`havuz/${m[0]}.js`); const A = {}, Y = {}, un = new Set();
  for (const r of HV[m[0]]) { const w = r[0].split(' '); if (w.length < 2) continue; yaz(r[0], u, r[5][0][0], Math.max(...r[5].map(x => x[1]))); const s = w[w.length - 1]; if (Math.max(...r[5].map(x => x[1])) >= 79) un.add(s); if (w.length === 2 && r[0].length < 24 && !/[.\d(]/.test(r[0]) && w.every(x => x.length > 2)) { A[w[0]] = (A[w[0]] || 0) + 1; Y[s] = 1; } }
  let ad = Object.entries(A).sort((a, b) => b[1] - a[1]).slice(0, 60).map(x => x[0]), sy = kar(Object.keys(Y).filter(s => !un.has(s) && !A[s])).slice(0, 90); if (ESKI[u]) { ad = ESKI[u][0].split(','); sy = ESKI[u][1].split(','); } if (ad.length < 10 || sy.length < 15) { console.log('az', u, ad.length, sy.length); continue; } ad = ad.map(x => DUZ[x] || x); sy = sy.map(x => DUZ[x] || x);
  const ilk = (n, x) => G.get(u + '|' + n + x) ?? HEP.get(n + x), var_ = new Set([...sy, ...ad]), ek = ESKI[u]?.[4] ? ESKI[u][4].split(',') : kar([...G].filter(([k, y]) => y <= 1985 && k.startsWith(u + '|s')).map(([k]) => k.slice(u.length + 2)).filter(x => /^\p{Lu}[\p{Ll}'’-]{2,13}$/u.test(x) && !var_.has(x) && !G.has(u + '|a' + x) && (GUC.get(u + '|' + x) || 0) < 77).sort()).slice(0, 45);
  R[u] = [ad.join(','), sy.join(','), ad.map(x => kod(ilk('a', x))).join(''), sy.map(x => kod(ilk('s', x))).join(''), ek.join(','), cakisan(ad, [...sy, ...ek])];
}
fs.writeFileSync(K + 'ad.js', 'ADLAR=' + JSON.stringify(R) + ';\n'); console.log(Object.keys(R).length, 'ülke', fs.statSync(K + 'ad.js').size); global.ADLAR = R; const D = require(K + 'kariyer.js');
for (const u of process.argv[2] ? process.argv.slice(2) : ['Türkiye', 'İngiltere', 'İtalya', 'Fransa', 'Brezilya', 'Suudi Arabistan']) if (R[u]) for (const y of [1976, 1985, 1995]) { const [a, s] = D.adlar(u, y); console.log(u, y, a.length, 'ad', s.length, 'soyad |', s.slice(0, 4).join(', '), '...', s.slice(-6).join(', ')); }
