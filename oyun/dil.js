'use strict';
/* Dil. Oyun Türkçe yazılır; İngilizcede ekrana çıkan her yazı burada çevrilir, kurallar ve kayıtlar Türkçe kalır.
   Tablo dil_en.js içindedir (araclar/ceviri). Eksik kalanlar DIL.eksik kümesinde toplanır. */
const DIL = (() => {
  let d = 'tr'; try { d = localStorage.getItem('lfs-dil') || ([...(navigator.languages || []), navigator.language].some(x => /^tr/i.test(x)) ? 'tr' : 'en'); localStorage.setItem('lfs-dil', d); } catch { }
  const D = { d, en: d === 'en', eksik: new Set(), sec(x) { try { localStorage.setItem('lfs-dil', x); } catch { } location.reload(); }, cev: s => s, var_: () => true };
  if (!D.en) return D;
  document.write('<script src="dil_en.js"><\/script><script src="dil_ad.js"><\/script>'); document.documentElement.lang = 'en';
  const TAM = new Map(), KAL = [], ON = new Map(), kac = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), MV = { KL: 'GK', STP: 'CB', BEK: 'FB', DOS: 'DM', OS: 'CM', OOS: 'AM', KNT: 'W', SF: 'ST' };
  let AD, hazir = 0, ust = ''; const AD_ = { has: q => { const a = q.replace(AD, ''); return a !== q && harf(a) < 3; } };
  const kur = () => { hazir = 1; for (const [t, e] of DIL_AD) TAM.set(t, e); for (const [t, e] of DIL_EN) if (/\{\d/.test(t)) { const n = [], tp = [], p = t.split(/\{(\d)\}/), r = p.map((x, i) => i % 2 ? (n.push(x), tp[n.length] = e.includes(`{${x}o}`) || /^\. \p{Ll}/u.test(p[i + 1]) ? '(\\d+)' : t.includes(`Rakip: {${x - 1}} {${x}}`) ? '(\\d.*?)' : '(.*?)') : kac(x)).join('').replace(/^((?:\(\.\*\?\))+) /, '(?:$1 )?').replace(/ ((?:\(\.\*\?\))+)$/, '(?: $1)?'), l = p.filter((_, i) => !(i % 2)); KAL.push({ y: p.some((x, i) => i && !(i % 2) && i < p.length - 1 && x === ' ') && p, tp, r: new RegExp(`^${r}$`, 's'), n, e, a: l.slice().sort((a, b) => b.length - a.length)[0].trim(), u: l.join('').replace(/[^\p{L}]/gu, '').length + t.split("}'{").length / 10 }); } else TAM.set(t, e);
    KAL.sort((a, b) => b.u - a.u); AD = new RegExp(`(?<![\\p{L}\\d])(${DIL_AD.map(x => x[0]).sort((a, b) => b.length - a.length).map(kac).join('|')})(?![\\p{L}])`, 'gu'); };
  const sira = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), eksiz = s => s.replace(/^(.+)['’](?:n?[ıiuü]n|y?[ıiuü]|[yn]?[ae]|n?[dt][ae]n?|y?l[ae])$/u, '$1');
  D.sira = sira;
  const harf = s => s.replace(/[^\p{L}]/gu, '').length;
  const ters = q => { const b = q[0].toLocaleUpperCase('tr'); return (b === q[0] ? q[0].toLocaleLowerCase('tr') : b) + q.slice(1); };
  /* Kalıbın boşluğu iki cümleyi birden yutmasın: "GOOOL! Tekke affetmedi! 2 farktan döndüler" tek parça sayılmaz */
  const yut = m => m.some((v, i) => i && v && (/(?:[!?]|\p{Ll}{3}\.) [\p{Lu}\d%]/u.test(v) && !/["“]/.test(v) || /^(?:, )?\p{L}[^\s:]*(?: (?:v[ao]n|der?|d[aoi]s?|el|al|bin|ten?))*(?: \p{Lu}[^\s:]*){1,3}: ./u.test(v) /* "Hoca Adı: 2-1 kazandık" sözünde ad boşluğa girmez */));
  /* Yan yana iki boşlukta ("{0} {1} geldi") sınır yazıdan anlaşılmaz: bilinen futbolcu, kulüp ve kupa adları ile sayılar bütün olarak denenir. Hiçbiri tanınmazsa ilk sözcükten bölünür. Yüklenen kadrolar değişince ad listesi yenilenir */
  /* OY: yüklü kadrolardaki tam adlar, SY: soyadlar. "Sarı", "Karadağ" gibi arayüzde ya da ülkelerde de geçen soyadlar yalnızca kalıbın boşluğunda, ad öğelerinde (translate="no") ve sahaya yazılan adlarda korunur; tek başına duran arayüz sözü çevrilir */
  let OY = new Set(), SY = new Set(); const adEkle = a => { if (typeof a !== 'string' || !a) return; BN.add(a); OY.add(a); SY.add(typeof M !== 'undefined' && M.soy ? M.soy(a) : a.split(' ').pop()); };
  let BN = new Set(), bnK = '', bnV; const adTopla = O => { for (const B of Object.values(O || {})) if (B && typeof B === 'object') for (const [u, L] of Object.entries(B)) if (Array.isArray(L)) { BN.add(u); for (const o of L) if (o) adEkle(o[0]); } };
  const tazele = () => { const L = typeof LY === 'undefined' ? 0 : LY, K = typeof KD === 'undefined' ? 0 : KD, V = typeof KV === 'undefined' ? 0 : KV, R = typeof KR === 'undefined' ? 0 : KR, k = [Object.keys(L).length, Object.keys(K).length, R ? R.y + R.klp + R.P.length : ''].join(); if (k !== bnK || V !== bnV) { bnK = k; bnV = V; BN = new Set(); OY = new Set(); SY = new Set(); ON.clear(); adTopla(L); adTopla(K); adTopla(V); for (const p of R ? R.P : []) adEkle(p.ad); if (R && R.rh) adEkle(R.rh.ad); } };
  const kimse = v => { tazele(); if (BN.has(v)) return true; kisi(''); return !!KT && KT.has(v); };
  /* Boşluğa düşen değer futbolcu adı mı: "Sarı", "Veysel Sarı", "Sarı, Öner ve Uzun". u: ülkeden söz eden kalıpta ülke adı olan soyadı (Karadağ, Fas) ülke sayılır */
  const kisiMi = (v, u) => { tazele(); const P = v.split(/, | ve | · /); return P.every(a => OY.has(a) && a.includes(' ') || SY.has(a) && !(u && TAM.has(a))); };
  /* Ülke, kulüp ve kupa adları yerine konur, tam oyuncu adının içine dokunulmaz (Gana Kane) */
  const adYaz = q => { if (!q.match(AD)) return q; tazele(); const w = q.split(' '), R = []; let B = []; const at = () => { if (B.length) R.push(B.join(' ').replace(AD, x => TAM.get(x))); B = []; }; for (let i = 0; i < w.length;) { let j = Math.min(w.length, i + 5); for (; j > i + 1; j--) if (OY.has(w.slice(i, j).join(' ').replace(/[.,!?:;]$|['’]\p{Ll}+[.,!?]?$/gu, ''))) break; if (j > i + 1) { at(); R.push(w.slice(i, j).join(' ')); i = j; } else B.push(w[i++]); } at(); return R.join(' '); };
  const taninan = v => /^\d+([-:]\d+)*$/.test(v) || TAM.has(v) || kimse(v);
  const bol = (x, m) => { const p = x.y, N = (p.length - 1) / 2; for (let i = 0; i < N;) { let j = i; while (j + 1 < N && !p[2 * j + 2].trim() && p[2 * j + 2].length < 2) j++; const B = []; for (let k = i; k <= j; k++) k > i && !p[2 * k] ? B[B.length - 1].push(k + 1) : B.push([k + 1]);
      i = j + 1; if (B.length < 2 || B.flat().some(k => m[k] == null || x.tp[k] !== '(.*?)')) continue;
      const W = B.map(b => b.map(k => m[k]).join('')).join(' ').split(' '); if (kimse(W.join(' '))) return null; if (W.length > 14 || W.length <= B.length) continue;
      let en = null, ep = 0; const dene = (b, w, a, L) => { if (b === B.length - 1) { const v = W.slice(w).join(' '), s = a + (taninan(v) ? 1 : 0); if (s > ep) { ep = s; en = [...L, v]; } return; } for (let n = 1; w + n <= W.length - (B.length - 1 - b); n++) { const v = W.slice(w, w + n).join(' '); dene(b + 1, w + n, a + (taninan(v) ? 1 : 0), [...L, v]); } }; dene(0, 0, 0, []);
      if (en) B.forEach((b, n) => b.forEach((k, z) => { m[k] = z === b.length - 1 ? en[n] : ''; })); } return m; };
  const bul = q => { for (const x of KAL) if (q.includes(x.a)) { let m = q.match(x.r); if (m && !yut(m) && (!x.y || (m = bol(x, m)))) return [x, m]; } return null; };
  /* Aynı kalıbın küçük harfle başlayan, noktalı ya da virgüllü yazılışı da denenir. Dönen: [kalıp, eşleşme, düzeltme] */
  const guclu = q => { const h = harf(q), n = q[0] === q[0].toLocaleUpperCase('tr'); for (const [v, f] of [[q, x => x], [ters(q), x => (n ? x[0].toUpperCase() : x[0].toLowerCase()) + x.slice(1)], [q + '.', x => x.replace(/\.$/, '')], [q.includes(', ') ? q : ', ' + q, x => x.replace(/^, /, '')]]) { const c = bul(v), k = c ? c[1].reduce((t, x, i) => t + (i && x && x.length > 5 && kimse(eksiz(x)) ? harf(x) : 0), 0) : 0; /* boşluktaki bilinen ad ölçüye katılmaz */ if (c && (c[0].u >= (h - k) * .5 || c[0].u > 12)) return [...c, f]; } return null; };
  /* Parça tek başına güvenle çevrilebiliyor mu */
  const iyi = q => { if (!/\p{L}{2}/u.test(q) || TAM.has(q) || TAM.has(ters(q)) || TAM.has(', ' + q)) return true; return !!guclu(q); };
  /* Cümlelere bölünen yazıda birlikte çevrilen komşular ("GOOOL! Tekke affetmedi!") ayrılmaz */
  const kume = P => { const R = []; for (let i = 0; i < P.length;) { let j = Math.min(P.length, i + 4); while (j > i + 1 && (j - i === P.length || !iyi(P.slice(i, j).join(' ')))) j--; R.push(P.slice(i, j).join(' ')); i = j; } return R; };
  const ic = (s, k) => {
    if (!/\p{L}{2}/u.test(s)) return s; const bas = s.match(/^\s*/)[0], son = s.slice(bas.length).match(/\s*$/)[0], q = s.slice(bas.length, s.length - son.length).replace(/\s+/g, ' '), t = TAM.get(q); if (t != null) return bas + t + son; if (/[:.,!?)]$/.test(q) && TAM.has(q.slice(0, -1))) return bas + TAM.get(q.slice(0, -1)) + q.slice(-1) + son;
    if (q.includes(' ')) { tazele(); if (OY.has(q)) return s; if (BN.has(q)) return bas + adYaz(q) + son; }   // tam ad ve kulüp adı kalıba girmez (Yeni Malatyaspor)
    if (TAM.has(', ' + q)) return bas + TAM.get(', ' + q).slice(2) + son;
    const B = q[0].toLocaleUpperCase('tr') + q.slice(1); if (B !== q && TAM.has(B)) { const v = TAM.get(B); return bas + v[0].toLowerCase() + v.slice(1) + son; }
    if (!q.includes(' ')) { tazele(); if (SY.has(q)) return s; }   // tek başına soyadı kalıba girmez: "Sarı", "{0} sarı" sayılmaz
    const g = k < 7 ? guclu(q) : null, c = !g && k < 7 ? bul(q) : null;
    const yer = ([x, m]) => x.e.trim().replace(/\{(\d)(o?)\}/g, (_, i, o) => { const v = m[x.n.indexOf(i) + 1] ?? ''; if (o && /^\d+$/.test(v)) return sira(+v); const y = eksiz(v); return y && kisiMi(y, x.e.includes(`{${i}} national`)) ? y.replace(/ ve /g, ' and ') : ic(y, k + 1); }).replace(/ {2,}/g, ' ').trim();
    if (g) return bas + g[2](yer(g)) + son;
    if (k < 7 && /[^.][.:!]$/.test(q) && iyi(q.slice(0, -1))) return bas + ic(q.slice(0, -1), k + 1) + q.slice(-1) + son;
    if (k < 7) { const P = q.split(/(?<=[.!?:]["”]?) (?=[\p{Lu}\d"“%])/u); if (P.length > 1) return bas + kume(P).map(x => ic(x, k + 1)).join(' ') + son; }
    const V = q.split(/(, |: | \/ | \| | - |\()/); if (k < 7 && V.length > 1 && V.every(iyi)) return bas + V.map(x => ic(x, k + 1)).join('') + son;
    if (c && !AD_.has(q)) return bas + yer(c) + son;
    if (k < 7) { const P = V; if (P.length > 1) return bas + P.map(x => ic(x, k + 1)).join('') + son; }
    const a = adYaz(q); if (a === q && /[ğışİĞŞ]|\b(ve|bir|için|ile|maç|gol)\b/.test(q)) D.eksik.add(q + (q === ust ? '' : ' <- ' + ust)); return bas + a + son;
  };
  /* İngilizce artikel: yer tutucuya sesli harfle başlayan söz ya da 8, 11, 18 düşerse "a" yerine "an" (uni-, one, use, eur hariç). Büyük "A" yalnız cümle başındaki sayıda: "Serie A" bozulmasın */
  const artikel = s => s.replace(/(?<![\p{L}\d'’.-])a (?=(?:8\d*|1[18])(?!\d|[.,]\d)|(?![Uu]ni(?![nm])|one(?!\p{L})|once|[Uu]se|[Uu]sual|[Ee]ur|U[\d-]|UEFA)[aeiouAEIOU]\p{Ll})/gu, 'an ').replace(/(^|[.!?] )A (?=(?:8\d*|1[18])-)/g, '$1An ');
  const bicim = s => artikel(s).replace(/%(\d+)-(\d+)/g, '$1-$2%').replace(/%(\d+(?:[.,]\d+)?)/g, '$1%').replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').replace(/(\d)\s?bin\s€/g, '$1k €').replace(/(\d[\d.,]*)\s?(M|k)?\s€/g, (_, n, b) => '€' + n + (b || '')).replace(/(?<![\d.,\/-]|\p{L})(1|one) (rating points|league goals|seasons|goals|points|weeks|players|years|times|attempts|cups|titles|wins|losses|draws|attacks|shots|offers|days|assists|yellows|picks|places|changes|runners-up)\b/gu, (_, n, x) => n + ' ' + (x === 'runners-up' ? 'runner-up' : x === 'losses' ? 'loss' : x.slice(0, -1))).replace(/(?<![\d.,\/-])1 matches\b/g, '1 match').replace(/(?<![\d.,\/-])1 (more )?matches\b/g, '1 $1match').replace(/(?<![\d.,\/-])1 more (point|week)s\b/g, '1 more $1').replace(/(?<![\p{L}\d])(KL|STP|BEK|DOS|OS|OOS|KNT|SF)(?![\p{L}])/gu, x => MV[x]).replace(/\b((?:[A-Z]{1,2}\/)*(?:FB|W)(?:\/[A-Z]{1,2})*) (sol|sağ)(?!\p{L})/gu, (_, k, y) => `${k} (${y === 'sol' ? 'L' : 'R'})`);
  /* Türkçe okunuşla yazılmış yabancı adlar (Şevçenko) İngilizce yazılır (Shevchenko): önce tam ad, sonra tek sözcük. Yalnızca ekranda; kayıt ve arama Türkçe adla sürer. Liste araclar/ad_en.py'den gelir, Türk oyuncuların adı içinde yoktur */
  let KS, KT; const cift = s => { const a = s.split('|'), m = new Map(); for (let i = 0; i + 1 < a.length; i += 2) m.set(a[i], a[i + 1]); return m; };
  const tekAd = w => { let v = KS.get(w); if (v) return v; const k = w.search(/['’]/); if (k > 0 && (v = KS.get(w.slice(0, k)))) return v + w.slice(k); if (w.length > 2 && w === w.toLocaleUpperCase('tr') && (v = KS.get(w[0] + w.slice(1).toLocaleLowerCase('tr')))) return v.toUpperCase(); return w; };
  const kisi = s => { if (typeof DIL_KISI === 'undefined') return s; if (!KS) { KS = cift(DIL_KISI.s); KT = cift(DIL_KISI.t); } return s.replace(/\p{L}[\p{L}'’-]*(?: \p{L}[\p{L}'’-]*)*/gu, q => { const w = q.split(' '), o = []; for (let i = 0; i < w.length;) { let j = Math.min(w.length, i + 5), v; for (; j > i + 1; j--) { const a = w.slice(i, j).join(' '), e = a.match(/['’]s?$/), n = e ? a.slice(0, e.index) : a; if ((v = KT.get(n))) { v += e ? e[0] : ''; break; } } o.push(v || tekAd(w[i])); i = v ? j : i + 1; } return o.join(' '); }); };
  D.kisi = s => typeof s === 'string' ? kisi(s) : s;
  D.cev = s => { if (typeof s !== 'string' || !s) return s; let o = ON.get(s); if (o == null) { if (!hazir) kur(); ust = s.trim(); o = kisi(bicim(ic(s, 0))); if (ON.size > 6000) ON.clear(); ON.set(s, o); } return o; };
  /* Sahaya yazılan tek sözcüklük ad: yüklü kadrolardan birinin soyadı */
  const adMi = s => { tazele(); return SY.has(s) || OY.has(s) && s.includes(' '); };
  D.var_ = s => { if (!hazir) kur(); return TAM.has(s); };
  /* Ekrana eklenen her yazı boyanmadan önce çevrilir */
  /* Oyuncu kartındaki özellik adı, istatistik satırındaki aynı sözden ayrı çevrilir (Şut: Shots / Shooting) */
  const OZE = { 'Şut': 'Shooting', Savunma: 'Defending' }, TB = { O: 'P', G: 'W', B: 'D', M: 'L', P: 'Pts' }, yaz = new WeakMap(), OZ = ['aria-label', 'placeholder', 'title', 'alt'];
  const metin = n => { const v = n.nodeValue; if (yaz.get(n) === v || !v.trim()) return; const p = n.parentNode; if (p && TB[v] && (p.nodeName === 'TH' || p.nodeName === 'I' && p.className === v)) { yaz.set(n, TB[v]); return void (n.nodeValue = TB[v]); } if (p && OZE[v] && p.nodeName === 'SMALL' && p.closest('.oz')) { yaz.set(n, OZE[v]); return void (n.nodeValue = OZE[v]); } if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return; if (p && p.nodeName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.textContent.trim()); const o = p && p.closest && p.closest('[translate="no"]') ? kisi(v) : D.cev(v); yaz.set(n, o); if (o !== v) n.nodeValue = o; };
  const oz = el => { for (const a of OZ) { const v = el.getAttribute(a); if (v) { const o = D.cev(v), k = 'dil' + a; if (el[k] !== v && o !== v) { el[k] = o; el.setAttribute(a, o); } } } };
  const gez = n => { if (n.nodeType === 3) return metin(n); if (n.nodeType !== 1) return; oz(n); for (const e of n.querySelectorAll('[aria-label],[placeholder],[title],[alt]')) oz(e); const w = document.createTreeWalker(n, 4); let t; while ((t = w.nextNode())) metin(t); };
  const ob = new MutationObserver(L => { for (const m of L) if (m.type === 'childList') m.addedNodes.forEach(gez); else if (m.type === 'characterData') metin(m.target); else oz(m.target); ob.takeRecords(); });
  ob.observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: OZ });
  for (const f of ['fillText', 'strokeText', 'measureText']) { const e = CanvasRenderingContext2D.prototype[f]; CanvasRenderingContext2D.prototype[f] = function (s, ...a) { return e.call(this, typeof s === 'string' && s && adMi(s) ? kisi(s) : D.cev(s), ...a); }; }
  return D;
})();
/* Türk kulübü: iki Türk liginde oynamış olan, dönem adlarıyla */
let TRKUL = null; const turkMu = ad => { if (!TRKUL) { if (typeof LIGLER === 'undefined' || typeof SEZON === 'undefined') return false; TRKUL = new Set(); for (const l of ['TR', 'T2']) for (const y in LIGLER[l]) for (const u in LIGLER[l][y].t) for (const a of SEZON.kulAdlar(u)) TRKUL.add(a); } return TRKUL.has(ad); };
/* Kulüp adını büyük harfe çevirir. Türk kulübünde ve Türkçeleşmiş sözcükte i, İ olur (GALATASARAY, DİNAMO MOSKOVA, BAYERN MÜNİH), öbür adlarda I kalır (INTER, OLYMPIAKOS). İngilizcede ad önce çevrilir */
function buyukAd(ad) {
  if (DIL.en) return DIL.cev(ad).toUpperCase(); if (/^Türkiye$|spor(?!t)|gücü|birliği/u.test(ad) || turkMu(ad)) return ad.toLocaleUpperCase('tr');
  return ad.split(' ').map(w => /[ğışİĞŞ]/.test(w) || /^(Münih|Lizbon|Marsilya|Kiev|Tiflis|Dinamo|Atina)$/.test(w) ? w.toLocaleUpperCase('tr') : w.toUpperCase()).join(' ');
}
/* Cümleyi büyük harfe çevirir, içindeki kulüp adlarını buyukAd ile yazar */
function buyukYazi(s, ...adlar) { let o = s; const A = adlar.filter(a => a && s.includes(a)).sort((a, b) => b.length - a.length); A.forEach((a, i) => { o = o.split(a).join(`\u0001${i}\u0002`); }); return o.toLocaleUpperCase('tr').replace(/\u0001(\d+)\u0002/g, (_, i) => buyukAd(A[i])); }
