/* Bek ve kanat oyuncularının tarafı: veri/taraf.tsv (kimlik<TAB>L|R|LR) ve araclar/elle_taraf.txt -> oyun/taraf.js
   Kaynak: 17 dilin Vikipedi bilgi kutuları ve giriş paragrafları ("left-back", "sol bek", "Linksaußen"...), 24.12.2026.
   Tarafı bilinmeyen oyuncuya tahmin yazılmaz, oyunda iki tarafta da cezasız oynar.   node araclar/taraf_verisi.js
   Kimliği yazmayan kadrolar için (turnuva, havuz, hayal kadrosu) aynı bilgi ad ve doğum yılıyla oyun/taraf_ad.js dosyasına da yazılır */
const fs = require('fs'), zlib = require('zlib'), T = new Map(), V = { L: [], R: [], LR: [] };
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

/* ---- ad ve doğum yılından taraf ---- */
const adN = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), bk = mv => mv.some(m => m === 'BEK' || m === 'KNT'), KOD = { L: -1, R: -2, LR: -3 };
const B = new Map(), Y = new Map(), HEPSI = new Map(), ekle = (m, k, v) => { const e = m.get(k); e ? e.push(v) : m.set(k, [v]); };
const KS = new Map(fs.readFileSync('araclar/ad_kisa.txt', 'utf8').split('\n').filter(l => l[0] === 'Q').map(l => l.split('|')));   // oyunda bilinen kısa adıyla geçenler
for (const f of fs.readdirSync('veri/oyuncular')) { const d = JSON.parse(zlib.gunzipSync(fs.readFileSync('veri/oyuncular/' + f))); for (const id in d) { const o = d[id]; if (!o.mevki || !o.dog) continue; const a = adN(o.ad), t = bk(o.mevki) ? T.get(+id.slice(1)) || '' : null; for (const u of o.uyruk || []) ekle(Y, u + '|' + o.dog, [a.split(' '), t]); if (t !== null) { ekle(B, a + '|' + o.dog, t); const k = KS.get(id) && adN(KS.get(id)); if (k && k !== a) ekle(B, k + '|' + o.dog, t); } } }
/* Aynı ad ve yılda birden çok bek ya da kanat varsa yalnızca hepsinin tarafı aynıysa yazılır */
for (const [k, L] of B) HEPSI.set(k, new Set(L).size === 1 ? L[0] : '');
/* Turnuva listelerinde kısa yazılan adlar ("Simão"): aynı ülkeden, aynı yıl doğmuş ve adı bu sözcükleri içeren tek futbolcu varsa odur */
let kisa = 0; global.KADRO = (s, d) => { const y = +s.slice(0, 4); for (const u in d) for (const o of d[u]) if (bk(o[2])) { const a = adN(o[0]), g = y - o[3], k = a + '|' + g, w = a.split(' '); if (HEPSI.has(k)) continue; const L = (Y.get(u + '|' + g) || []).filter(([p]) => w.every(x => p.includes(x))); HEPSI.set(k, L.length === 1 && L[0][1] || ''); if (HEPSI.get(k)) kisa++; } };
for (const f of fs.readdirSync('oyun/kadro')) if (f !== 'dizin.js') (0, eval)(fs.readFileSync('oyun/kadro/' + f, 'utf8'));
/* Ad yerine 32 bitlik özeti saklanır, dosya küçük kalır. Tarafı bilinmeyen kimse bir başkasının özetine denk gelmesin diye uygun tohum aranır */
const ozet = (s, t) => { let h = t; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
let tohum = 2166136261; for (;; tohum++) { const M_ = new Map(); let c = 0; for (const [k, t] of HEPSI) { const h = ozet(k, tohum), e = M_.get(h); if (e != null && e !== t) c++; else M_.set(h, t); } if (!c) break; }
const W = { L: [], R: [], LR: [] }; for (const [k, t] of HEPSI) if (t) W[t].push(ozet(k, tohum));
fs.writeFileSync('oyun/taraf_ad.js', `/* Kimliği yazmayan kadrolarda (turnuva, havuz, hayal kadrosu) bek ve kanadın tarafı: ad ve doğum yılından (araclar/taraf_verisi.js üretir, elle değiştirme).
   TARAF_AD(ad, doğum yılı): kimlik yerine kullanılan sayı, taraf() bunu tanır. Bilinmiyorsa 0. Adların kendisi değil özetleri durur */
TARAF.set(-1, 'L').set(-2, 'R').set(-3, 'B');
window.TARAF_AD = (() => {
  const T = new Map(), ozet = s => { let h = ${tohum}; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  for (const [t, s] of [${Object.entries(W).map(([t, L]) => `[${KOD[t]}, '${yaz([...new Set(L)])}']`).join(', ')}]) { let n = 0; for (const f of s.split(' ')) T.set(n += parseInt(f, 36), t); }
  return (ad, y) => T.get(ozet(ad.toLocaleLowerCase('tr').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/ı/g, 'i').replace(/[^\\p{L}\\p{N}]+/gu, ' ').trim() + '|' + y)) || 0;
})();
`);
/* Denetim: üretilen dosya bütün adlarda beklenen tarafı vermeli */
global.window = global; (0, eval)(fs.readFileSync('oyun/taraf.js', 'utf8') + fs.readFileSync('oyun/taraf_ad.js', 'utf8')); let yan = 0; for (const [k, t] of HEPSI) { const i = k.lastIndexOf('|'); if (TARAF_AD(k.slice(0, i), +k.slice(i + 1)) !== (KOD[t] || 0)) yan++; }
console.log(`ad ile: ${[...HEPSI.values()].filter(Boolean).length} oyuncu (${kisa} turnuva kısa adı), tohum ${tohum}, yanlış ${yan}, ${(fs.statSync('oyun/taraf_ad.js').size / 1024).toFixed(0)} KB`);
if (yan) process.exit(1);
