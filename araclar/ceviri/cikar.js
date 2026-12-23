// Oyunun ekrana yazdığı bütün Türkçe parçaları çıkarır. node --expose-internals araclar/ceviri/cikar.js [cikti.json]
// Yer tutucular {0}, {1}... olur, HTML etiketleri parçaları böler. Çevirisi olanlar oyun/dil_en.js içindedir; eksikleri yazar.
const fs = require('fs'), K = __dirname + '/../../oyun/', A = require('internal/deps/acorn/acorn/dist/acorn');
const DIS = new Set(['eleme.js', 'yildiz.js', 'surum.js', 'dil.js', 'dil_en.js', 'sw.js']), P = new Map();
const ekle = (s, d) => { s = s.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); let i = 0; const m = {}; s = s.replace(/\x01(\d+)\x02/g, (_, n) => `{${m[n] ??= i++}}`); const h = s.replace(/\{\d+\}/g, ''); if (!/[A-Za-zÇĞİÖŞÜçğıöşü]{2}/.test(h)) return; if (!P.has(s)) P.set(s, d); };
const KC = new Set(), kucuk = (s, d) => { s = s.replace(/\x01\d+\x02/g, '{}').replace(/\s+/g, ' ').trim(); if (/[a-zçğıöşü]{3}/.test(s) && !P.has(s) && !/[=;$_<>]|\w\.\w/.test(s)) KC.add(s); };
const metin = s => /[çğıöşüÇĞİÖŞÜ]/.test(s) || /^[^a-z]*[A-Z][a-z]/.test(s) && !/^[A-Z][a-z]+[A-Z]/.test(s) || /[a-z]{2,} [a-z{\x01]{2,}/.test(s) || /[\x01-\x02] [a-z]{2,}/.test(s);
const kod = s => /[{}]\s*$|^\.|^#|^\[|=>|px|^[\w-]+:[\w-]|rgba?\(|^M[\d ]|^(use strict|round|center|bold|application|image|text|data)/.test(s) && !/[çğışöüÇĞİŞÖÜ]/.test(s);
function isle(s, d) { if (/</.test(s) || />/.test(s)) { for (const m of s.matchAll(/(?:aria-label|placeholder|title|alt)="([^"]*)"/g)) if (metin(m[1])) ekle(m[1], d); s = s.replace(/^[^<>]*"[^<>]*>/, '').replace(/<[^>]*$/, ''); for (const p of s.split(/<[^>]*>/)) if (/[A-Za-zÇĞİÖŞÜçğıöşü]{2}/.test(p.replace(/\x01\d+\x02/g, '')) && !kod(p)) metin(p) ? ekle(p, d) : kucuk(p, d); } else if (metin(s) && !kod(s)) ekle(s, d); else if (!kod(s)) kucuk(s, d); }
for (const f of fs.readdirSync(K).filter(f => f.endsWith('.js') && !DIS.has(f)).concat('uc/sahne3b.js')) {
  const T = A.parse(fs.readFileSync(K + f, 'utf8'), { ecmaVersion: 'latest', sourceType: f.startsWith('uc/') ? 'module' : 'script' });
  (function gez(n, ust) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(x => gez(x, ust)); if (n.type === 'Literal' && typeof n.value === 'string') isle(n.value, f); else if (n.type === 'TemplateLiteral') isle(n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `\x01${i}\x02` : '')).join(''), f); for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') gez(n[k], n); })(T);
}
if (process.argv[3]) fs.writeFileSync(process.argv[3], [...KC].join('\n'));
const L = [...P].map(([s, d]) => [d, s]); let C = {}; try { global.window = global; (0, eval)(fs.readFileSync(K + 'dil_en.js', 'utf8')); C = Object.fromEntries(DIL_EN.map(x => [x[0], 1])); } catch { }
const E = L.filter(x => !C[x[1]]); console.log(L.length, 'parça', L.reduce((t, x) => t + x[1].length, 0), 'harf, çevrilmemiş', E.length); if (process.argv[2]) fs.writeFileSync(process.argv[2], E.map(x => x.join('\t')).join('\n'));
