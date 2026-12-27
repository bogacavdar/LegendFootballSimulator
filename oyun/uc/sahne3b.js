/* Üç boyutlu maç görüntüsü. Hareketin kendisi saha.js'tedir; burası her karede oyuncuların yerini alıp çizer.
   Saha metre cinsinden: x 0-105 (sağa), z 0-68 (kameraya doğru), y yukarı. Model +z'ye bakar.
   Futbolcu tek modeldir (futbolcu.glb, üreten araclar/futbolcu3b/yap.py): uv.x = bölge * 2 + u, renkler bölgeye göre verilir. Kafalar ayrı parçadır, dokuları kafa.webp. */
import * as T from 'three';
import { GLTFLoader } from './loaders/GLTFLoader.js';
import { clone } from './utils/SkeletonUtils.js';

const kis = (v, a, b) => v < a ? a : v > b ? b : v, tuval = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let zar = 7; const r = () => (zar = zar * 16807 % 2147483647) / 2147483647;
/* Vuruş anı: hareketin kaçıncı saniyesinde topa değiliyor */
const VURUS = { vur: .4, pas: .333, kafa: .3, ucankafa: .24, vole: .3, rovesata: .42, tac: .45, itis: .17, elat: .3, kayma: .18, dalAL: .36, dalAR: .36, dalOL: .38, dalOR: .38, dalYL: .4, dalYR: .4, uzanL: .28, uzanR: .28, tutA: .3, tutG: .25, tutY: .34 };
const ADIM = { yuru: 1.38, kosY: 2.1, kosO: 2.4, kosH: 3.98, surY: 2.1, surO: 2.4, surH: 3.98 }, HIZ = [['dur', .15], ['yuru', 1.3], ['kosY', 2.9], ['kosO', 4.2], ['kosH', 6.8]];
/* İkili mücadele: p.mh sürdükçe oynar. Son harf rakibin yanı (L solda, R sağda; saklayanda arkada kalan omuz, baskı yapanda rakibin sırtına değen kol). Ad: [duran ya da yavaş, hızlı, ikisi arasında geçişin hızı, adım boyları] */
const IKILI = { omuz: ['omuzO', 'omuzH', 4.2, 6.8, 2.4, 3.98], sakla: ['sakla', 'saklaY', .1, .5, .6, .6], baski: ['baski', 'baskiY', .1, .5, .6, .6] }; for (const s of 'LR') Object.assign(ADIM, { ['omuzO' + s]: 2.4, ['omuzH' + s]: 3.98, ['saklaY' + s]: .6, ['baskiY' + s]: .6 });
/* Dosyada yalnızca sol hali olan hareketin sağ hali aynalanarak kurulur */
const ayna = ad => { const k = ad.endsWith('R') && T.AnimationClip.findByName(model.animations, ad.slice(0, -1) + 'L'); if (!k) return null; const c = k.clone(); c.name = ad; for (const t of c.tracks) { t.name = t.name.replace(/_([lr])\./, (_, s) => s === 'l' ? '_r.' : '_l.'); const V = t.values, q = t.name.endsWith('quaternion'); for (let i = 0; i < V.length; i += q ? 4 : 3) if (q) { V[i + 1] *= -1; V[i + 2] *= -1; } else V[i] *= -1; } model.animations.push(c); return c; };
let cizer = null, model = null, ortak = null, yuz = null; const ince = { value: 1 };   // ince iş (kumaş kıvrımı, saç teli): yalnız yakın kamerada 1, uzakta ve yavaş cihazda hesaplanmaz

/* Ağızların ters üçgenleri dizinin sonundadır: yalnız yakın kamerada çizilir, gölgeye hiç girmez */
const TERS = [], dizi = (g, hep) => { g.drawRange.count = hep ? Infinity : g.userData.dis; };
/* Forma ve şort bedene boya gibi yapışmasın: köşeler yükleme anında bir kez dışa alınır, gömlek beli ve şort paçası boru gibi düşer. Karede ek iş yoktur. Desenler köşenin ilk yerine göre çizildiği için o da saklanır (ilk) */
function bolla(g, kem) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, S = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ka = (a, b, k) => a + (b - a) * k, ilk = new Float32Array(P.count * 3), n = new T.Vector3(), h = new T.Vector3(), Z = .024;
  /* Gömleğin eteği kalçadan sarkar: uyluğun payı azaltılıp soldan sağa yumuşak dağıtılır, bacak kalkınca kumaş sivrilip yırtılmaz */
  const J = g.attributes.skinIndex, A = g.attributes.skinWeight, [pe, sl, sg] = ['pelvis', 'thigh_l', 'thigh_r'].map(n => kem.findIndex(b => b.name === n)), etek = (i, x, y) => { let top = 0, bj = pe, ba = 0; for (let k = 0; k < 4; k++) { const j = J.getComponent(i, k), a = A.getComponent(i, k); if (j === pe || j === sl || j === sg) top += a; else if (a > ba) { bj = j; ba = a; } } if (!top) return; const t = top + ba, u = top / t * .42 * S(1.08, .92, y), so = S(-.13, .13, x); J.setXYZW(i, pe, sl, sg, bj); A.setXYZW(i, top / t - u, u * so, u * (1 - so), ba / t); };
  /* c merkezli, r yarıçaplı elipste noktanın yönü */
  const yon = (x, z, cx, cz, rx, rz) => { const a = (x - cx) / rx + 1e-5, b = (z - cz) / rz + 1e-5, l = Math.hypot(a, b); return [a / l, b / l]; };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), bo = Math.floor(U.getX(i) / 2 + .001); ilk.set([x, y, z], i * 3); if (bo !== 1 && bo !== 2) continue; n.set(N.getX(i), N.getY(i), N.getZ(i)); let X = x, Y = y, W = z;
    if (bo === 1) {
      const k = S(1.4, 1.22, y) * S(.235, .215, Math.abs(x)), rx = ka(.182, .206, S(1.22, .93, y)), rz = ka(.138, .15, S(1.2, .95, y)), q = yon(x, z, 0, Z, rx, rz); q[0] = Math.sign(q[0]) * Math.abs(q[0]) ** .86; X = ka(x, q[0] * rx, k); W = ka(z, Z + q[1] * rz, k); ilk[i * 3] = X; /* çubuklar düz insin */
      { const e = .014 * S(.2, .26, Math.abs(x)); X += n.x * e; Y += n.y * e; W += n.z * e; } Y -= .035 * k * S(1, .93, y); if (y < 1.08) etek(i, X, y); h.set(q[0] / rx, .4, q[1] / rz).normalize(); h.y = -.12; n.lerp(h.normalize(), k * .85).normalize();
    } else {
      const u = S(.83, .93, y), ic = 1 - .4 * S(.93, 1, y) /* gömleğin altında kalan bel içeri çekilir, eğilince dışarı taşmaz */, f = S(.95, .7, y), s = x < 0 ? -1 : 1, a = yon(x, z, 0, Z, .174, .114), rx = ka(.098, .112, f), rz = ka(.118, .124, f), cz = ka(.028, .034, f), b = yon(x, z, s * .11, cz, rx, rz);
      X = ka(s * .11 + b[0] * rx, a[0] * .174 * ic, u); W = ka(cz + b[1] * rz, Z + a[1] * .114 * ic, u); Y -= .045 * S(.78, .7, y); h.set(ka(b[0] / rx, a[0] / .174, u), -.6, ka(b[1] / rz, a[1] / .114, u)).normalize(); n.lerp(h, .85).normalize();
    }
    P.setXYZ(i, X, Y, W); N.setXYZ(i, n.x, n.y, n.z);
  }
  g.setAttribute('ilk', new T.BufferAttribute(ilk, 3));
  /* Kumaşın iç yüzü yalnızca ağızlarda (etek, paça, kol) görünür: bütün gövdeyi çift yüzlü çizmek yavaş cihazda karenin onda birini yiyordu, onun yerine ağızdaki üçgenlerin tersi eklenir. Kat yerinde ters dönen üçgen de düzeltilir */
  const D = Array.from(g.index.array), ek = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), m = new T.Vector3();
  for (let i = 0; i < D.length; i += 3) {
    const t = [D[i], D[i + 1], D[i + 2]], bo = Math.floor(U.getX(t[0]) / 2 + .001); if (bo !== 1 && bo !== 2) continue; a.fromBufferAttribute(P, t[0]); b.fromBufferAttribute(P, t[1]).sub(a); c.fromBufferAttribute(P, t[2]).sub(a); b.cross(c); m.set(0, 0, 0); for (const q of t) m.add(c.fromBufferAttribute(N, q)); if (b.dot(m) < 0) { D[i + 1] = t[2]; D[i + 2] = t[1]; }
    if (t.every(q => { const x = Math.abs(ilk[q * 3]), y = ilk[q * 3 + 1]; return bo === 2 ? y < .9 : x > .19 && y > 1.2 || y < 1.1; })) ek.push(D[i], D[i + 2], D[i + 1]);
  }
  g.setIndex(D.concat(ek)); g.userData.dis = D.length; TERS.push(g);
}

async function hazirla() {
  if (model) return;
  const [g, y] = await Promise.all([new GLTFLoader().loadAsync(new URL('./futbolcu.glb?v=27', import.meta.url).href), new T.TextureLoader().loadAsync(new URL('./kafa.webp', import.meta.url).href)]); y.flipY = false; y.colorSpace = T.SRGBColorSpace; y.anisotropy = 4; yuz = y;
  cizer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); cizer.shadowMap.enabled = true; cizer.shadowMap.type = T.PCFShadowMap; cizer.toneMapping = T.ACESFilmicToneMapping; cizer.toneMappingExposure = 1.12;
  cizer.domElement.className = 'uc'; g.scene.traverse(o => { if (o.isMesh && !o.name.startsWith('kafa')) bolla(o.geometry, o.skeleton.bones); }); model = g; ortak = stat();
}

/* ---- saha, kaleler, tribün: bütün maçlarda aynı ---- */
function stat() {
  const S = new T.Scene(), ekle = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); S.add(o); return o; }, dok = (c, t = 1) => { const d = new T.CanvasTexture(c); d.colorSpace = T.SRGBColorSpace; d.anisotropy = 8; if (t) d.wrapS = d.wrapT = T.RepeatWrapping; return d; };
  S.background = new T.Color('#9fc0dc'); S.fog = new T.Fog('#9fc0dc', 120, 330);
  const gok = new T.HemisphereLight('#dcebff', '#4d6b3a', .62); S.add(gok);
  // gökten ve çimden gelen yumuşak ışık: formalar ve yüzler düz boya gibi durmasın
  { const E = new T.Scene(), k = new T.Mesh(new T.SphereGeometry(10, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 y; void main() { y = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 y; void main() { vec3 g = mix(vec3(.82, .9, 1.), vec3(.3, .5, .85), smoothstep(0., .8, y.y)); g = mix(vec3(.08, .16, .05), g, smoothstep(-.06, .06, y.y)); g += vec3(5., 4.4, 3.4) * smoothstep(.93, .99, dot(y, normalize(vec3(-.38, .84, .36)))); gl_FragColor = vec4(g, 1.); }' })); E.add(k); const P = new T.PMREMGenerator(cizer); S.environment = P.fromScene(E, .03).texture; S.environmentIntensity = .62; P.dispose(); k.geometry.dispose(); k.material.dispose(); } const gun = new T.DirectionalLight('#fff3dc', 3); gun.castShadow = true; gun.shadow.mapSize.set(2048, 2048); gun.shadow.bias = -.0006; gun.shadow.normalBias = .03; const k = gun.shadow.camera; k.near = 10; k.far = 160; S.add(gun, gun.target);
  // çim: küçük doku tekrarlanır, biçme şeritleri gölgelendiricide
  const [c, x] = tuval(512, 512); x.fillStyle = '#8f8f8f'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { const p = r() * 512, q = r() * 512, u = 3 + r() * 6; x.strokeStyle = r() < .5 ? `rgba(40,40,40,${.12 + r() * .2})` : `rgba(235,235,205,${.1 + r() * .2})`; x.beginPath(); x.moveTo(p, q); x.lineTo(p + r() * 3 - 1.5, q - u); x.stroke(); }
  const cd = dok(c); cd.colorSpace = T.NoColorSpace; const cim = new T.MeshLambertMaterial({ color: '#ffffff' }); cim.onBeforeCompile = s => { s.uniforms.cd = { value: cd }; s.vertexShader = 'varying vec2 yer;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nyer = (modelMatrix * vec4(position, 1.)).xz;'); s.fragmentShader = 'varying vec2 yer; uniform sampler2D cd;\n' + s.fragmentShader.replace('#include <color_fragment>', `float ic = step(0., yer.x) * step(yer.x, 105.) * step(0., yer.y) * step(yer.y, 68.);
    float a = yer.x / 5.25, w = fwidth(a) + .02, f = abs(fract(a * .5) - .5) * 2., s = smoothstep(.5 - w, .5 + w, f), b = smoothstep(.45, .55, abs(fract(yer.y / 15.12) - .5) * 2.);
    vec3 k = mix(vec3(.034, .108, .02), vec3(.05, .148, .027), s * .85 + b * .15); k = mix(vec3(.03, .09, .02), k, ic);
    float d = texture2D(cd, yer / 2.6).r * .62 + texture2D(cd, yer / 11.3).r * .38, g = texture2D(cd, yer / 61.).r; diffuseColor.rgb = k * (.3 + d * 1.3) * (.72 + g * .55);`); };
  const yr = ekle(new T.PlaneGeometry(190, 150), cim, 52.5, 0, 34); yr.rotation.x = -Math.PI / 2; yr.receiveShadow = true;
  // çizgiler
  const bz = new T.MeshLambertMaterial({ color: '#f2f5ee', transparent: true, opacity: .86, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cz = (x0, z0, x1, z1) => { const m = ekle(new T.PlaneGeometry(Math.abs(x1 - x0) + .12, Math.abs(z1 - z0) + .12), bz, (x0 + x1) / 2, .012, (z0 + z1) / 2); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; }, kutu = (a, b, d, e) => { cz(a, b, d, b); cz(a, e, d, e); cz(a, b, a, e); cz(d, b, d, e); };
  kutu(0, 0, 105, 68); cz(52.5, 0, 52.5, 68); for (const s of [0, 1]) { const X = v => s ? 105 - v : v; kutu(X(0), 13.84, X(16.5), 54.16); kutu(X(0), 24.84, X(5.5), 43.16); }
  const hal = (x, z, i, d, a = 0, u = 6.2832, mz = bz) => { const m = ekle(new T.RingGeometry(i, d, 64, 1, a, u), mz, x, .012, z); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; }; hal(52.5, 34, 9.09, 9.21); hal(52.5, 34, 0, .16); { const pn = bz.clone(); pn.color.set('#dbe6c8'); pn.opacity = .45; for (const x of [11, 94]) hal(x, 34, 0, .14, 0, 6.2832, pn); } /* top beyaz noktayla karışmasın */ hal(11, 34, 9.09, 9.21, -.925, 1.85); hal(94, 34, 9.09, 9.21, Math.PI - .925, 1.85);
  for (const [x, z, a] of [[0, 0, -Math.PI / 2], [105, 0, Math.PI], [0, 68, 0], [105, 68, Math.PI / 2]]) { hal(x, z, .94, 1.06, a, Math.PI / 2); const d = ekle(new T.CylinderGeometry(.03, .03, 1.5, 6), new T.MeshLambertMaterial({ color: '#f4e24a' }), x, .75, z); d.castShadow = true; const f = ekle(new T.PlaneGeometry(.45, .3), new T.MeshLambertMaterial({ color: '#d8232a', side: 2 }), x + .23, 1.35, z); f.castShadow = true; }
  // kaleler
  const dm = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .35 }), am = new T.LineBasicMaterial({ color: '#f4f7fa', transparent: true, opacity: .42 }), KALE = [0, 1].map(s => {
    const X = s ? 105 : 0, y = s ? 1 : -1, bo = (l, px, py, pz, rx) => { const m = ekle(new T.CylinderGeometry(.065, .065, l, 10), dm, px, py, pz); if (rx) m.rotation.x = Math.PI / 2; m.castShadow = true; }; bo(2.5, X, 1.25, 30.28); bo(2.5, X, 1.25, 37.72); bo(7.57, X, 2.5, 34, 1);
    const NZ = 30, NY = 11, NK = 7, N = [], arka = (i, j) => [X + y * (1.95 - j / NY * .75), j / NY * 2.44, 30.34 + i / NZ * 7.32], ust = (i, k) => [X + y * k / NK * 1.2, 2.47, 30.34 + i / NZ * 7.32], yan_ = (q, j, k) => [X + y * (1.95 - j / NY * .75) * k / NK, j / NY * 2.44, q ? 37.66 : 30.34], P = (a, b) => N.push(...a, ...b);
    for (let i = 0; i <= NZ; i++) { for (let j = 0; j < NY; j++) P(arka(i, j), arka(i, j + 1)); for (let q = 0; q < NK; q++) P(ust(i, q), ust(i, q + 1)); } for (let j = 0; j <= NY; j++) { for (let i = 0; i < NZ; i++) P(arka(i, j), arka(i + 1, j)); for (const q of [0, 1]) for (let k = 0; k < NK; k++) P(yan_(q, j, k), yan_(q, j, k + 1)); } for (let q = 1; q <= NK; q++) for (let i = 0; i < NZ; i++) P(ust(i, q), ust(i + 1, q)); for (const q of [0, 1]) for (let k = 0; k <= NK; k++) for (let j = 0; j < NY; j++) P(yan_(q, j, k), yan_(q, j + 1, k));
    const g = new T.BufferGeometry(), ilk = new Float32Array(N); g.setAttribute('position', new T.BufferAttribute(ilk.slice(), 3)); const l = new T.LineSegments(g, am); l.frustumCulled = false; S.add(l); return { g, ilk, y, X, oyn: 0 }; });
  // reklam panoları
  const [rc, rx] = tuval(2048, 64); [['#0d1a35', '#ffffff', 'LEGEND'], ['#f2c230', '#141414', 'FOOTBALL SIMULATOR'], ['#a3182a', '#ffffff', 'LEGEND'], ['#0f5a3c', '#ffffff', 'FOOTBALL SIMULATOR']].forEach(([a, b, s], i) => { rx.fillStyle = a; rx.fillRect(i * 512, 0, 512, 64); rx.fillStyle = b; rx.font = '700 46px Bahnschrift,"Roboto Condensed",sans-serif-condensed,"Arial Narrow",Arial'; rx.textAlign = 'center'; rx.textBaseline = 'middle'; rx.fillText(s, i * 512 + 256, 35, 470); });
  const PN = [], pano = (u, x, z, a) => { const d = dok(rc); d.repeat.x = Math.max(1, Math.round(u / 36)); /* yazı panonun ucunda bölünmez */ const m = ekle(new T.BoxGeometry(u, .95, .12), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? (PN[PN.length] = new T.MeshLambertMaterial({ map: d, emissive: '#ffffff', emissiveMap: d, emissiveIntensity: .22 })) : new T.MeshLambertMaterial({ color: '#1a1d24' })), x, .48, z); m.rotation.y = a; m.castShadow = true; }; pano(112, 52.5, -4.6, 0); pano(34, -4.8, 13, Math.PI / 2); pano(34, -4.8, 55, Math.PI / 2); pano(34, 109.8, 13, -Math.PI / 2); pano(34, 109.8, 55, -Math.PI / 2);
  // tribünler: basamaklı eğim ve seyirci dokusu
  const TR = [], tribun = (u, x, z, a) => { const G = new T.Group(); G.position.set(x, 0, z); G.rotation.y = a; const bt = new T.MeshLambertMaterial({ color: '#59616d' }), kat = (y0, z0, sira, ad) => { const n = sira * .8, h = sira * .46, g = new T.PlaneGeometry(u, Math.hypot(n, h)), m = new T.Mesh(g, new T.MeshLambertMaterial({ color: '#ffffff' })); m.position.set(0, y0 + h / 2, z0 - n / 2); m.rotation.x = -Math.PI / 2 + Math.atan2(h, n); m.userData.bo = [u, sira, ad]; G.add(m); TR.push(m); const du = new T.Mesh(new T.BoxGeometry(u, 1.6, .3), bt); du.position.set(0, y0 - .5, z0 + .1); G.add(du); return [y0 + h, z0 - n]; };
    const [y1, z1] = kat(1.5, 0, 17, 0), [y2, z2] = kat(y1 + 2.6, z1 + 1.5, 20, 1); const ar = new T.Mesh(new T.PlaneGeometry(u, 3), new T.MeshLambertMaterial({ color: '#20242c' })); ar.position.set(0, y1 + 1, z1 + .4); G.add(ar); const ca = new T.Mesh(new T.BoxGeometry(u + 4, .5, 24), new T.MeshLambertMaterial({ color: '#d5dae0' })); ca.position.set(0, y2 + 8, z2 + 9); ca.rotation.x = .07; G.add(ca); const dv = new T.Mesh(new T.PlaneGeometry(u, 10), new T.MeshLambertMaterial({ color: '#39414e' })); dv.position.set(0, y2 + 4, z2); G.add(dv); S.add(G); };
  tribun(128, 52.5, -9, 0); tribun(92, -10.5, 34, Math.PI / 2); tribun(92, 115.5, 34, -Math.PI / 2);
  // top
  const [tc, tx] = tuval(512, 256); tx.fillStyle = '#fbfbfb'; tx.fillRect(0, 0, 512, 256); tx.fillStyle = '#15171c'; const f = (1 + Math.sqrt(5)) / 2; for (const a of [-1, 1]) for (const b of [-f, f]) for (const v of [[0, a, b], [a, b, 0], [b, 0, a]]) { const n = Math.hypot(...v), la = Math.acos(v[1] / n), lo = Math.atan2(v[2], v[0]); for (const e of [-512, 0, 512]) { tx.beginPath(); for (let i = 0; i < 5; i++) { const q = i * 1.2566; tx.lineTo((lo + Math.PI) / 6.2832 * 512 + e + Math.cos(q) * 30 / Math.max(.3, Math.sin(la)), la / Math.PI * 256 + Math.sin(q) * 30); } tx.fill(); } }
  const top = ekle(new T.SphereGeometry(.115, 24, 16), new T.MeshStandardMaterial({ map: dok(tc, 0), roughness: .4 })); top.castShadow = true;
  // ayak altı gölgesi: oyuncu çimin üstünde yüzmesin
  const [gc, gx] = tuval(64, 64), gg = gx.createRadialGradient(32, 32, 2, 32, 32, 31); gg.addColorStop(0, 'rgba(0,0,0,.75)'); gg.addColorStop(.5, 'rgba(0,0,0,.32)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64); const golge = new T.MeshBasicMaterial({ map: dok(gc, 0), transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), golgeG = new T.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2);
  // topun hemen altı: topla aynı boyda koyu temas gölgesi, top yükseldikçe silinir
  const [hc, hx] = tuval(64, 64), hg = hx.createRadialGradient(32, 32, 2, 32, 32, 32); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(.7, 'rgba(0,0,0,.85)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); hx.fillStyle = hg; hx.fillRect(0, 0, 64, 64); const topG = ekle(new T.PlaneGeometry(.25, .25).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: dok(hc, 0), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); topG.renderOrder = 1;
  /* Gece ve yağmur: karşı köşeden ikinci projektör, çatıda lamba kümeleri, kameranın önünde yağmur */
  const gun2 = new T.DirectionalLight('#dbe6ff', 0); gun2.target = gun.target; S.add(gun2);
  const [lc, lx] = tuval(64, 64), lg = lx.createRadialGradient(32, 32, 1, 32, 32, 32); lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(.18, 'rgba(255,250,232,.95)'); lg.addColorStop(.4, 'rgba(220,232,255,.28)'); lg.addColorStop(1, 'rgba(200,220,255,0)'); lx.fillStyle = lg; lx.fillRect(0, 0, 64, 64);
  const lam = new T.Group(), lm = new T.SpriteMaterial({ map: dok(lc, 0), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); for (const [x, z, dx, dz] of [...[8, 30, 75, 97].map(x => [x, -27, 1, 0]), ...[14, 54].flatMap(z => [[-29, z, 0, 1], [134, z, 0, 1]])]) for (let i = -3; i <= 3; i++) { const s = new T.Sprite(lm); s.position.set(x + dx * i * 1.7, 25.5, z + dz * i * 1.7); s.scale.setScalar(4.6); lam.add(s); } S.add(lam);
  const YN = 1500, yp = new Float32Array(YN * 6), yh = new Float32Array(YN); for (let i = 0; i < YN; i++) { const x = r() * 56 - 28, y = r() * 20, z = r() * 46 - 23; yh[i] = 19 + r() * 7; yp.set([x, y, z, x + .06, y + .8, z], i * 6); } const yg = new T.BufferGeometry(); yg.setAttribute('position', new T.BufferAttribute(yp, 3)); const yag = new T.LineSegments(yg, new T.LineBasicMaterial({ color: '#dfe9f7', transparent: true, opacity: .3, depthWrite: false })); yag.frustumCulled = false; S.add(yag);
  const hava = h => { const g = !!h.gece, y = !!h.yag, k = g ? '#0a1122' : y ? '#8d9aa8' : '#9fc0dc'; S.background.set(k); S.fog.color.set(k); S.fog.near = y ? 70 : 120; S.fog.far = y ? 260 : 330; gok.intensity = g ? .2 : y ? .8 : .62; S.environmentIntensity = g ? .26 : y ? .5 : .62; gun.color.set(g ? '#eef3ff' : y ? '#dfe6ee' : '#fff3dc'); gun.intensity = g ? 2.1 : y ? 1.15 : 3; gun2.intensity = g ? .8 : 0; lam.visible = g; yag.visible = y; for (const m of TR) m.material.color.set(g ? '#4c5468' : y ? '#c3cad4' : '#ffffff'); for (const p of PN) p.emissiveIntensity = g ? .75 : .22; cim.color.set(y ? '#c4ccd2' : '#ffffff'); };
  /* Damlalar bakılan yerin çevresinde döner, yere değince yukarıdan yeniden başlar */
  const damla = (dt, x, z) => { if (!yag.visible) return; yag.position.set(x, 0, z); for (let i = 0; i < YN; i++) { const n = i * 6, d = yh[i] * dt; let a = yp[n + 1] - d; if (a < 0) a += 20; yp[n + 1] = a; yp[n + 4] = a + .8; } yg.attributes.position.needsUpdate = true; };
  return { S, gun, gun2, KALE, TR, top, topG, dok, golge, golgeG, hava, damla };
}
/* Seyirci dokusu takım renkleriyle boyanır */
function seyirci(A, B) {
  const [c, g] = tuval(2048, 512); g.fillStyle = '#23272f'; g.fillRect(0, 0, 2048, 512); const RG = ['#e8eaee', '#aeb6c4', '#5c6b8c', '#33405c', '#8c5a44', '#c9b79a', '#23262e', '#d9d2c4'], TN = ['#d6a583', '#b98263', '#8d5f45'], SC = ['#2a1d15', '#4b3524', '#15120f', '#8a6a42'], K = []; zar = 99;
  // kişiler farklı boyda, aralıkta ve gölgede: yakından dokuma kumaş gibi durmaz, sıralar yine seçilir. Doku iki yönde de eksiz tekrarlanır
  for (let s = 0; s < 16; s++) { g.fillStyle = '#00000059'; g.fillRect(0, s * 32 + 27, 2048, 5); for (let i = 0; i < 136; i++) { const x = i * 15.06 + (r() - .5) * 15, y = s * 32 + 8 + (r() - .5) * 9, k = { a: r(), b: r(), kol: r() < .18, kl: r() * .42, f: r(), o: .86 + r() * .3 }; if (k.f > .05) for (const u of [-512, 0, 512]) for (const v of [-2048, 0, 2048]) if (x + v > -16 && x + v < 2064 && y + u > -36 && y + u < 526) K.push({ ...k, x: x + v, y: y + u }); } }
  K.sort((p, q) => p.y - q.y); for (const { x, y, a, b, kol, kl, f, o } of K) {
    g.fillStyle = a < .5 ? A : a < .58 ? B : RG[Math.floor(b * 8)]; g.beginPath(); g.ellipse(x, y + 14 * o, 6.6 * o, 11 * o, 0, 0, 7); g.fill(); if (kol) { g.lineWidth = 3.4 * o; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x - 5, y + 9); g.lineTo(x - 9, y - 8); g.moveTo(x + 5, y + 9); g.lineTo(x + 9, y - 8); g.stroke(); }
    g.fillStyle = TN[Math.floor(f * 97 % 3)]; g.beginPath(); g.arc(x, y, 4.3 * o, 0, 7); g.fill(); g.fillStyle = SC[Math.floor(f * 53 % 4)]; g.beginPath(); g.arc(x, y - 1.3, 4.3 * o, Math.PI, 0); g.fill(); g.fillStyle = `rgba(8,12,20,${kl})`; g.beginPath(); g.ellipse(x, y + 12 * o, 7.4 * o, 16 * o, 0, 0, 7); g.fill(); }
  return c;
}

/* ---- futbolcu ---- */
/* Yüz: beş kafa, ten tonu, saç rengi ve sakal oyuncunun adına göre seçilir; aynı oyuncu her maçta aynı yüzle çıkar */
const KAFA = { '07': '#85593e', '08': '#a27154', '20': '#865f4a', '13': '#9a6951', '03': '#a06650' }, SACR = [[.9, .85, .8], [.75, .7, .68], [1.5, 1.15, .85], [2.3, 1.6, 1], [5, 3.5, 1.9], [1.2, .95, .8]], TON = ['#dcae90', '#d3a182', '#c89270', '#d8a98a'], KOYU = ['#5d3b2a', '#452a1e', '#7a5039'];
/* Kafa dokusunun kendi ten rengi hedef tona yaklaştırılır, yüzün kendisi boyundan parlak olduğu için biraz kısılır */
const tonla = (k, h) => { const a = new T.Color(KAFA[k]), b = new T.Color(h); return ['r', 'g', 'b'].map((c, i) => Math.pow(b[c] / a[c], .8) * [1.02, .96, .84][i]); };
function yuzSec(ad, yas, koyu) {
  let q = 11; for (let i = 0; i < ad.length; i++) q = q * 33 + ad.charCodeAt(i) | 0; const h = (n, k) => (Math.imul(q ^ n * 7919, 2654435761) >>> 8) % k; const yasli = yas > 30 && h(1, 10) < 4; const kd = koyu && h(2, 20) > 0;
  const Y = { kafa: yas < 0 ? '03' : yasli ? '13' : kd ? ['20', '07', '13'][h(3, 3)] : ['20', '07', '08', '20', '07'][h(3, 5)], ton: kd ? KOYU[h(4, 3)] : TON[h(4, 4)], sac: kd ? SACR[1] : SACR[[0, 0, 1, 2, 5, 3, 0, 4, 2, 5][h(5, 10)]], sakal: yas < 0 ? 0 : [0, 0, .2, .38, 0, .62, .28, 0][h(6, 8)] }; Y.koyu = kd; Y.ton = tonla(Y.kafa, Y.ton); return Y;
}
function kafaMalzeme(Y) {
  const m = new T.MeshStandardMaterial({ map: yuz, roughness: .62, alphaTest: .42, side: T.DoubleSide }), U = { ton: { value: new T.Vector3(...Y.ton) }, yz: { value: Y.koyu ? .92 : .62 }, sac: { value: new T.Vector3(...Y.sac) }, skl: { value: Y.sakal }, ince };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.fragmentShader = 'uniform vec3 ton; uniform vec3 sac; uniform float skl; uniform float yz; uniform float ince;\n' + s.fragmentShader.replace('#include <color_fragment>', `vec2 yu = fract(vMapUv * vec2(3., 2.)); float pl = dot(diffuseColor.rgb, vec3(.3, .59, .11)), ks = max(step(.667, vMapUv.x) * step(.5, vMapUv.y), smoothstep(.085, .03, pl) * step(yu.y, .5)); float a = abs(yu.x - .5), y0 = mix(.388, .33, smoothstep(.05, .15, a));
    float sm = smoothstep(y0 - .022, y0 + .022, yu.y) * smoothstep(.50, .455, yu.y) * smoothstep(.2, .11, a) * (1. - smoothstep(1.3, .8, length(vec2(a / .044, (yu.y - .407) / .011)))) * (1. - ks) * step(yu.y, .5);
    float kr = .7 + .3 * fract(sin(dot(floor(yu * 512.), vec2(12.98, 78.23))) * 43758.5); float yuzde = smoothstep(.49, .42, yu.y) * smoothstep(.24, .15, a) * step(yu.y, .5); vec3 te = diffuseColor.rgb * ton * mix(1., yz, yuzde), sa = diffuseColor.rgb * sac; if (ince < .5) sa *= 1.2; else { vec2 ti = floor(yu * vec2(420., 60.)); float tl = .5 + .25 * sin(yu.x * 330. + sin(yu.y * 60.) * 2.) + .5 * fract(sin(dot(ti, vec2(12.9, 78.2))) * 43758.5) - .25; sa *= mix(1.2, .75 + tl, 1. - smoothstep(.0015, .005, fwidth(yu.x))); } diffuseColor.rgb = mix(mix(te, sa, ks), vec3(.03, .021, .016) * sac, sm * skl * kr);`); }; m.customProgramCacheKey = () => 'kafa'; return m;
}
/* Hakemin forması: siyah, takımların rengine yakınsa sıradaki uzak renk. Listede çime karışan renk (yeşil) yoktur. Sahada iki kişi olan kaleciler için daha küçük bir uzaklık yeter. Uzaklık gözün gördüğüne yakın bir uzayda (OKLab) ölçülür */
const HKR = ['#16181e', '#ffd21f', '#ff6a1a', '#19b3c9', '#7a3fd0'], lab = h => { const c = new T.Color(h), f = (a, b, d) => Math.cbrt(a * c.r + b * c.g + d * c.b), l = f(.4122, .5363, .0515), m = f(.2119, .6807, .1074), s = f(.0883, .2817, .63); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; };
const hakemRengi = (takim, kaleci) => { const uz = (a, R) => Math.min(...R.map(h => { const b = lab(h); return Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.6, (a[2] - b[2]) * 1.6); })), U = HKR.map(h => { const a = lab(h); return Math.min(uz(a, takim), uz(a, kaleci) + .09); }), i = U.findIndex(u => u > .27); return HKR[i < 0 ? U.indexOf(Math.max(...U)) : i]; };
/* ds: [desen, ikinci renk]. c çubuklu, p parçalı, y yatay çizgili; yoksa düz */
function forma(renk, sort, corap, i, no, Y, ds) {
  const m = new T.MeshStandardMaterial({ roughness: .86 }), R = v => new T.Color(v), ten = R(KAFA[Y.kafa]); ten.r *= Y.ton[0]; ten.g *= Y.ton[1]; ten.b *= Y.ton[2]; let d = null;
  if (no !== '') { const [c, x] = tuval(128, 128); x.font = '700 104px Bahnschrift,"Roboto Condensed",sans-serif-condensed,"Arial Narrow",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(no, 64, 70, 118); d = new T.CanvasTexture(c); d.flipY = false; d.anisotropy = 4; }
  const A = R(renk), ac = .3 * A.r + .59 * A.g + .11 * A.b > .32, U = { pal: { value: [ten, A, R(sort), R(corap), R(['#e9e9e9', '#16171b', '#d9402c', '#16171b', '#2b6fd6'][(i * 7) % 5]), R('#111111'), R('#111111')] }, nd: { value: d }, nr: { value: new T.Vector4(...(ac ? [.03, .03, .04] : [.95, .95, .95]), d ? 1 : 0) }, ser: { value: R(ds ? ds[1] : sort) }, dsn: { value: ds ? { c: 1, p: 2, y: 3 }[ds[0]] : 0 }, ince }; m.userData.no = d;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 ilk; varying vec2 bu; varying vec3 yb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbu = uv; yb = ilk;'); s.fragmentShader = 'varying vec2 bu; varying vec3 yb; uniform vec3 pal[7]; uniform sampler2D nd; uniform vec4 nr; uniform vec3 ser; uniform float dsn; uniform float ince;\n' + s.fragmentShader.replace('#include <color_fragment>', `int bo = int(floor(bu.x / 2. + .001)); vec2 u = vec2(bu.x - 2. * float(bo), bu.y); vec3 re = pal[bo];
    if (bo == 1) { vec3 ana = re; float kol = step(.2, abs(yb.x)) * step(1.2, yb.y); if (dsn > 2.5) re = mix(re, ser, step(.5, fract(yb.y / .13)) * (1. - kol)); else if (dsn > 1.5) { float yr = step(0., yb.x); re = mix(re, ser, mix(yr, 1. - yr, kol)); } else if (dsn > .5) re = mix(re, ser, step(.5, fract(yb.x / .11 + .25)) * (1. - kol));
      if (dsn > .5 && nr.w > .5 && u.x > .5) { vec2 q = abs(vec2((u.x - .75) / .27, (u.y - .2) / .4)); if (max(q.x, q.y) < .52) re = ana; }
      if (nr.w > .5 && u.x > .5) { vec2 n = vec2((u.x - .75) / .27 + .5, (u.y - .2) / .4); if (n.x > 0. && n.x < 1. && n.y > 0. && n.y < 1.) re = mix(re, nr.rgb, texture2D(nd, n).a); } re = mix(re, ser, step(.26, abs(yb.x)) * step(-.621, dot(vec3(abs(yb.x), yb.yz), vec3(.7816, -.6221, .045)))); re *= .93 + .07 * sin(yb.y * 34. + sin(yb.x * 21.) * 2.2 + yb.z * 17.); }
    if (bo == 2) re *= .94 + .06 * sin(yb.x * 60. + yb.y * 11.);
    if (bo == 3) re = mix(re, ser, step(.44, yb.y) * step(yb.y, .465));
    if (bo == 1) re *= mix(.8, 1., smoothstep(0., .03, abs(yb.y - .94)));   // etek dikişi
    if (bo == 4) re = mix(re, vec3(dot(re, vec3(.33)) > .5 ? .05 : .9), max(smoothstep(.034, .026, yb.y), .92 * smoothstep(-.028, -.036, yb.z) * smoothstep(.03, .04, yb.y)));   // kramponun tabanı ve topuğu ayrı renk
    diffuseColor.rgb = re;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    /* Kumaş kıvrımı: yalnız kıvrım birkaç pikselden genişse hesaplanır; uzak kamerada hem titremez hem iş çıkarmaz */
    if (ince > .5) { int bk = int(floor(bu.x / 2. + .001)); vec3 px = dFdx(yb), py = dFdy(yb), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float ya = 1. - smoothstep(.008, .022, max(length(px), length(py)));
    if (ya > .01 && (bk == 1 || bk == 2)) { vec3 p = yb, w = sin(vec3(p.y * 9. + p.z * 7., p.x * 11. + p.y * 5., p.x * 8. - p.y * 6.)) * .55; float yn = p.x < 0. ? -1. : 1.;
      vec3 g = vec3(26. * yn, 34., 6.) * cos(p.y * 34. + p.x * 26. * yn + w.x * 3.2 + w.y * 2.) * .0085 + vec3(-38., 27., 9.) * cos(p.y * 27. - p.x * 38. + w.z * 3.6) * .0062; if (bk == 2) g += vec3(70., 9., 12.) * cos(p.x * 70. + w.y * 4. + p.y * 9.) * .0042;
      g *= ya * (bk == 1 ? .27 + .48 * smoothstep(1.32, 1.02, p.y) : .375 + .45 * smoothstep(.6, .95, p.y)); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dot(g, px) * r1 + dot(g, py) * r2)); } }`); }; m.customProgramCacheKey = () => 'futbolcu'; return m;
}
const E1 = new T.Vector3(), E2 = new T.Vector3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), V = Array.from({ length: 9 }, () => new T.Vector3()), yum = v => { v = kis(v, 0, 1); return v * v * (3 - 2 * v); };
/* İki kemikli kol ya da bacak: C kemiğindeki uc noktası (kemiğin kendi ekseninde) hedefe götürülür. Dirsek ve diz kendi düzleminde kırılır */
const ikiKemik = (A, B, C, uc, hedef) => {
  const a = V[0].setFromMatrixPosition(A.matrixWorld), b = V[1].setFromMatrixPosition(B.matrixWorld), c = V[2].copy(uc).applyMatrix4(C.matrixWorld), ab = V[3].subVectors(b, a), ac = V[4].subVectors(c, a), at = V[5].subVectors(hedef, a), cb = V[6].subVectors(c, b), lab = ab.length(), lcb = cb.length(), lac = ac.length() || 1e-4, lat = kis(at.length(), Math.abs(lab - lcb) + .02, (lab + lcb) * .995), ac_ = v => Math.acos(kis(v, -1, 1));
  const e0 = V[7].crossVectors(ac, ab); if (e0.lengthSq() < 1e-7) e0.set(ac.z, 0, -ac.x); if (e0.lengthSq() < 1e-7) e0.set(1, 0, 0); e0.normalize(); const e1 = V[8].crossVectors(ac, at), s1 = e1.lengthSq() > 1e-9; if (s1) e1.normalize();
  const p0 = ac_(ac.dot(ab) / lac / lab), q0 = ac_(-ab.dot(cb) / lab / lcb), r0 = ac_(ac.dot(at) / lac / (at.length() || 1)), p1 = ac_((lab * lab + lat * lat - lcb * lcb) / (2 * lab * lat)), q1 = ac_((lab * lab + lcb * lcb - lat * lat) / (2 * lab * lcb));
  B.getWorldQuaternion(Q1).invert(); B.quaternion.multiply(Q2.setFromAxisAngle(E1.copy(e0).applyQuaternion(Q1), q1 - q0)); A.getWorldQuaternion(Q1).invert(); const k0 = E1.copy(e0).applyQuaternion(Q1).clone(), k1 = s1 && E1.copy(e1).applyQuaternion(Q1); A.quaternion.multiply(Q2.setFromAxisAngle(k0, p1 - p0)); if (s1) A.quaternion.multiply(Q2.setFromAxisAngle(k1, r0)); A.updateMatrixWorld(true);
};
const EL_ = new T.Vector3(0, .1, 0), AYAK = { vur: 1, pas: 1, vole: 1, rovesata: 1, kayma: 1 }, BAS = { kafa: 1, ucankafa: 1 };
class Oyuncu {
  constructor(sahne, renk, sort, corap, i, no, Y, ds) {
    this.k = clone(model.scene); this.m = []; const sil = []; this.k.traverse(o => { if (!o.isMesh) return; const kf = o.name.startsWith('kafa'); if (kf && o.name !== 'kafa' + Y.kafa) return sil.push(o); this.m.push(o); o.material = kf ? kafaMalzeme(Y) : forma(renk, sort, corap, i, no, Y, ds); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (!kf) { o.onBeforeShadow = () => dizi(o.geometry, false); o.onAfterShadow = () => dizi(o.geometry, ince.value > 0); } }); for (const o of sil) o.removeFromParent(); this.k.scale.setScalar(.965 + (i * 37 % 11) * .007); sahne.add(this.k); this.gl = new T.Mesh(ortak.golgeG, ortak.golge); this.gl.renderOrder = 1; sahne.add(this.gl); this.k.rotation.order = 'YXZ'; this.by = ['neck_01', 'head'].map(n => { const b = this.k.getObjectByName(n); return b && { b, q: b.quaternion.clone() }; }).filter(Boolean); this.hv = [['spine_01', 0, .07], ['upperarm_l', 1, .16], ['upperarm_r', 2, .16]].map(([n, k, m]) => { const b = this.k.getObjectByName(n), h = Math.sin(i * 12.9 + k * (k ? 0 : 1) + 1) * m; return b && { b, q: b.quaternion.clone(), e: new T.Quaternion().setFromAxisAngle(k ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), k === 2 ? -h : h) }; }).filter(Boolean); this.bk = 0; this.ax = this.ay = 0;
    this.mx = new T.AnimationMixer(this.k); this.a = {}; this.f = i * .37 % 1; this.s = i * 1.3; this.v = 0; this.tek = null; this.tg = 0; this.tt = 0; this.i = i;
  }
  ey(ad) { let a = this.a[ad]; if (!a) { const c = T.AnimationClip.findByName(model.animations, ad) || ayna(ad) || T.AnimationClip.findByName(model.animations, 'dur'); a = this.a[ad] = this.mx.clipAction(c); a.play(); a.setEffectiveTimeScale(0); } return a; }
  gor(v) { if (!v && !this.k.visible) this.gz = 1; this.k.visible = v; this.gl.visible = v; }
  kur(p, dt, kaleci, elde, t, L) {
    this.k.position.set(p.x, 0, p.y); this.gl.position.set(p.x, .014, p.y); this.k.rotation.y = Math.PI / 2 - p.yon; if (this.kesN !== p.kes || this.gz) { this.kesN = p.kes; this.gz = 0; if (!p.poz) { this.tek = null; this.tg = 0; } }   // sahne kesildi ya da oyuncu kadraj dışındaydı: önceki sahnenin sevinci üstünde kalmasın
    this.v += ((p.v || 0) - this.v) * Math.min(1, dt * 9); const v = this.v, w = {}, z = p.poz; this.s += dt;
    // hıza göre iki komşu hareket karışır, adımlar aynı fazda tutulur
    let i = 0; while (i < 3 && v > HIZ[i + 1][1]) i++; const [a, va] = HIZ[i], [b, vb] = HIZ[i + 1], o = kis((v - va) / (vb - va), 0, 1); w[a] = 1 - o; w[b] = (w[b] || 0) + o; let by = (ADIM[a] || 1.1) * (1 - o) + ADIM[b] * o;
    // ikili mücadele duruşu yumuşak girip çıkar; adımları da kendi boyuna uyar
    if (p.mh) (this.mi ||= {})[p.mh] ??= 0; const mw = {}; let mk = 0; if (this.mi) for (const n in this.mi) { const k = this.mi[n] += ((n === p.mh ? 1 : 0) - this.mi[n]) * Math.min(1, dt * 8), d = IKILI[n.slice(0, -1)], s = n.slice(-1); if (!d || k < .004 && n !== p.mh) { delete this.mi[n]; continue; } const h = kis((v - d[2]) / (d[3] - d[2]), 0, 1), q = d === IKILI.omuz ? k * kis((v - 1.3) / 1.6, 0, 1) : k; mw[d[0] + s] = q * (1 - h); mw[d[1] + s] = q * h; mk += q; by += (d[4] + (d[5] - d[4]) * h - by) * q; } mk = Math.min(1, mk);
    // geri geri ve yana gitme: yüzü topa dönükken adımlar gittiği yöne uyar
    const cy = Math.cos(p.yon), sy_ = Math.sin(p.yon), vo = cy * (p.vx || 0) + sy_ * (p.vy || 0), vl = cy * (p.vy || 0) - sy_ * (p.vx || 0); this.ge = (this.ge ?? 1) + ((vo < -.25 ? -1 : 1) - (this.ge ?? 1)) * Math.min(1, dt * 7);
    this.f = (this.f + dt * v * this.ge / Math.max(mk ? .6 : .8, by) + 1) % 1;
    // kaleci: hazır duruş, yüzü topa dönük yan adım ve topu göğsünde tutma birbirine yumuşak geçer
    const yk = (a, b, h) => a + (b - a) * Math.min(1, dt * h); this.kh = yk(this.kh || 0, kaleci && !elde ? 1 : 0, 4); this.ke = yk(this.ke || 0, elde ? 1 : 0, 9);
    if (!kaleci && !elde && this.kh < .01) { const y = v < 4.2 ? kis((Math.abs(vl) - .5) / .8, 0, 1) * (Math.abs(vl) > Math.abs(vo) ? .85 : .25) : 0; this.yo = yk(this.yo || 0, y, 7); if (this.yo > .01) { for (const n in w) w[n] *= 1 - this.yo; w.yanS = this.yo; } }
    if (this.kh > .01 || this.ke > .01) { const c = Math.cos(p.yon), s = Math.sin(p.yon), lat = Math.abs(c * (p.vy || 0) - s * (p.vx || 0)), on = Math.abs(c * (p.vx || 0) + s * (p.vy || 0)), y = v < 4 ? kis((lat - .25) / .7, 0, 1) * (lat > on * .8 ? 1 : .35) : 0; this.ya = yk(this.ya || 0, y, 9);
      const k = this.kh * (1 - this.ya) * kis(1.5 - v * .55, 0, 1), q = this.kh * this.ya, e = this.ke * kis(1.6 - v * .6, 0, 1), kl = Math.max(0, 1 - k - q - e); for (const n in w) w[n] *= kl; w.kaleci = k; w.yan = q; w.topElde = e; }
    // topu süren öne eğilip kollarını açar; topa yakın duran dizlerini kırıp bekler, uzaktaki rahat durur
    this.su = yk(this.su || 0, L && L.surer ? 1 : 0, 5); if (this.su > .01) for (const [a, b] of [['kosY', 'surY'], ['kosO', 'surO'], ['kosH', 'surH']]) if (w[a]) { w[b] = w[a] * this.su; w[a] *= 1 - this.su; }
    this.cn = yk(this.cn || 0, L ? L.canli || 0 : 0, 1.6); if (w.dur > .002 && !kaleci) { const d = w.dur, c = kis(this.cn * 1.3, 0, 1), bl = this.i % 3 === 1 ? 1 : 0; w.bekle = d * c; w.dur = d * (1 - c) * (1 - bl); if (bl) w.belde = d * (1 - c); }
    if (mk) { for (const n in w) w[n] *= 1 - mk; Object.assign(w, mw); }
    // tek seferlik hareket: vuruş anı oyunun söylediği ana denk gelir
    if (z) { let ad = z.tip; if (ad.startsWith('dal') || ad === 'uzan') ad += z.yon > 0 ? 'R' : 'L'; if (ad === 'savrul') { if (!(this.tek || '').startsWith(ad)) { this.sb = this.f > .25 && this.f < .75 ? .5 : 0; this.sf = kis(this.f - this.sb, 0, .1) * .7333; } ad += (this.sb ? 'Y' : '') + (z.yon > 0 ? 'R' : 'L'); } /* yük gelirken hangi ayak yerdeyse oradan sendeler */ if (ad === 'sevin') ad = v > 2 ? 'sevK' : this.i % 2 ? 'sevin1' : 'sevin2'; const yn = this.tek !== ad, sv = ad.startsWith('savrul'); if (yn) { if (!(ad.startsWith('sev') && this.tg > .2)) this.tg = Math.min(this.tg, .25); this.tek = ad; } const e = z.t * z.sn; this.tt = sv && !yn ? this.tt + dt * kis(v / 3.27, .8, 1.6) : Math.max(0, e + (sv ? this.sf : VURUS[ad] != null && z.vt != null ? VURUS[ad] - z.vt : 0)); if (sv && this.tg > .9) this.f = (this.tt / .7333 + this.sb) % 1; /* sendeleyenin adımları gittiği yola uyar, bitince koşu aynı adımdan sürer */ this.tg = Math.min(1, this.tg + dt / (AYAK[ad] ? .075 : .11)); }
    else if (this.tek) { this.tt += dt; this.tg -= dt / .28; if (this.tg <= 0) { this.tg = 0; this.tek = null; } }
    const g = this.tek ? this.tg * this.tg * (3 - 2 * this.tg) : 0;
    for (const n in this.a) if (!(w[n] > .002) && n !== this.tek) this.a[n].setEffectiveWeight(0);
    for (const n in w) if (w[n] > .002) { const c = this.ey(n), s = c.getClip().duration; c.setEffectiveWeight(w[n] * (1 - g)); c.time = ADIM[n] ? this.f * s * .9999 : this.s % s; }
    if (g) { const c = this.ey(this.tek), s = c.getClip().duration; c.setEffectiveWeight(g); c.time = this.tek === 'sevK' ? this.f * s * .9999 : Math.min(this.tt, s * .9999); }
    for (const h of this.by) h.b.quaternion.copy(h.q); for (const h of this.hv) h.b.quaternion.copy(h.q); if (this.geri) { for (const [b, q] of this.geri) b.quaternion.copy(q); this.geri = null; }
    this.mx.update(0); for (const h of this.by) h.q.copy(h.b.quaternion);
    // herkesin kendi koşusu: gövdenin eğimi ve kolların açıklığı oyuncudan oyuncuya biraz değişir
    for (const h of this.hv) { h.q.copy(h.b.quaternion); if (g < .9 && mk < .9) h.b.quaternion.premultiply(Q1.identity().slerp(h.e, (1 - g) * (1 - mk) * kis(v / 3, .25, 1))); }
    // gövde ivmeye ve dönüşe doğru yatar
    if (dt > 0) { const x = ((p.vx || 0) - (this.vx0 ?? p.vx ?? 0)) / dt, y = ((p.vy || 0) - (this.vy0 ?? p.vy ?? 0)) / dt, e = Math.min(1, dt * 5); this.vx0 = p.vx || 0; this.vy0 = p.vy || 0; this.ax += (kis(cy * x + sy_ * y, -9, 9) - this.ax) * e; this.ay += (kis(cy * y - sy_ * x, -9, 9) - this.ay) * e; }
    this.k.rotation.x = kis(this.ax * .024, -.13, .2) * (1 - g) * (1 - mk * .8); this.k.rotation.z = kis(this.ay * .03, -.24, .24) * (1 - g) * (1 - mk * .8);
    // baş topu izler
    if (t) { let a = Math.atan2(t.y - p.y, t.x - p.x) - p.yon; a = Math.atan2(Math.sin(a), Math.cos(a)); const d = Math.hypot(t.y - p.y, t.x - p.x), he = Math.abs(a) > 2.3 ? 0 : kis(a, -1.15, 1.15) * (d < 1 ? .3 : 1) * (1 - g * .9) * (1 - mk * .85); this.bk += (he - this.bk) * Math.min(1, dt * 6); if (Math.abs(this.bk) > .02) { this.k.updateMatrixWorld(true); for (const h of this.by) { h.b.parent.getWorldQuaternion(Q1); Q2.setFromAxisAngle(E1.set(0, 1, 0), -this.bk * .5); h.b.quaternion.premultiply(Q1).premultiply(Q2).premultiply(Q1.invert()); h.b.updateMatrixWorld(true); } } }
    if (z && z.vt != null && (z.hd || z.eg || z.kz)) this.tem(z); else this.dokun(p.dk);
  }
  /* Bacağı topa götürür: s hangi ayak, hd değilecek nokta, w ne kadar, en gövdenin kapatabileceği en çok yol */
  bacak(s, hd, w, en) {
    const k = this.k, n = ad => this[ad] ||= k.getObjectByName(ad), A = n('thigh_' + s), B = n('calf_' + s), C = n('foot_' + s), uc = this['uc' + s] ||= n('ball_' + s).position.clone().multiplyScalar(.75), c = new T.Vector3(), d = hd.clone().sub(c.setFromMatrixPosition(A.matrixWorld)), uz = d.length() - .96;
    if (uz > 0) { d.setLength(Math.min(uz, en)); k.position.addScaledVector(d, w); k.updateMatrixWorld(true); } c.copy(uc).applyMatrix4(C.matrixWorld); for (const b of [A, B]) (this.geri ||= []).push([b, b.quaternion.clone()]); ikiKemik(A, B, C, uc, c.lerp(hd, w));
  }
  /* Pas alma ve top sürme: yakın olan ayak topu karşılar ya da öne iter, sonra adımına döner */
  dokun(d) {
    if (!d) { this.dks = null; return; } const w = yum(1 - Math.abs(d.k) / (d.al ? .2 : .15)) * (this.tek ? 1 - this.tg : 1); if (w < .004) return; const k = this.k; k.updateMatrixWorld(true); const r = k.rotation.y, hd = new T.Vector3(d.x - Math.sin(r) * .13, Math.max(.07, d.h - .02), d.y - Math.cos(r) * .13);
    if (!this.dks) { const u = ['l', 'r'].map(s => E1.setFromMatrixPosition((this['ball_' + s] ||= k.getObjectByName('ball_' + s)).matrixWorld).distanceTo(hd)); this.dks = u[0] < u[1] ? 'l' : 'r'; } this.bacak(this.dks, hd, w, d.al ? .5 : .3);
  }
  /* Temas: vuruş anı yaklaşınca el, ayak ya da baş topun değeceği noktaya (z.hd) götürülür. Yetmeyen fark gövdeyle kapanır, an geçince hareket kendi haline döner */
  tem(z) {
    const ad = this.tek, el = !AYAK[z.tip] && !BAS[z.tip], e = z.t * z.sn - z.vt, on = el ? .2 : AYAK[z.tip] ? .15 : .2, w = e < 0 ? yum(1 + e / on) : yum(1 - (e - .03) / (el ? .26 : .16)), k = this.k, kok = this.kok ||= k.getObjectByName('pelvis');
    /* kaleci: uçuşta gövde topun yüksekliğine göre yana yatar (z.eg), yukarı topta sıçrayış alçalıp yükselir (z.kz) */
    if (z.eg || z.kz) { k.updateMatrixWorld(true); const h = E1.setFromMatrixPosition(kok.matrixWorld).y - k.position.y, u = e < 0 ? yum(1 + e / .3) : yum(1 - e / .42); if (z.kz) k.position.y += z.kz * kis((h - .93) / .42, 0, 1); if (z.eg && u) { const a = z.eg * u * (z.yon > 0 ? -1 : 1), s = Math.sin(a), c = Math.cos(a), r = k.rotation.y; k.rotation.z += a; k.position.x += h * s * Math.cos(r); k.position.z -= h * s * Math.sin(r); k.position.y += h * (1 - c); } }
    if (w < .004 || !z.hd) return; k.updateMatrixWorld(true); const hd = E2.set(z.hd[0], z.hd[2], z.hd[1]).clone(), r = k.rotation.y, ix = Math.sin(r), iz = Math.cos(r), n = ad => this[ad] ||= k.getObjectByName(ad), it = (d, en) => { const l = d.length(); if (l > en) d.multiplyScalar(en / l); k.position.addScaledVector(d, w); k.updateMatrixWorld(true); }, sak = b => (this.geri ||= []).push([b, b.quaternion.clone()]);
    if (BAS[z.tip]) { const b = new T.Vector3(0, .1, 0).applyMatrix4(n('head').matrixWorld); hd.x -= ix * .17; hd.z -= iz * .17; hd.y -= .06; return it(hd.sub(b), .7); }
    if (el) {
      const c = ['l', 'r'].map(s => EL_.clone().applyMatrix4(n('hand_' + s).matrixWorld)), ar = c[0].clone().sub(c[1]); ar.y *= .6; ar.setLength(.115); const H = [hd.clone().add(ar), hd.clone().sub(ar)], om = ['l', 'r'].map(s => new T.Vector3().setFromMatrixPosition(n('upperarm_' + s).matrixWorld));
      const d = [0, 1].map(i => H[i].clone().sub(om[i])), uz = d.map(q => Math.max(0, q.length() - .6)), i = z.cift ? (uz[0] > uz[1] ? 0 : 1) : uz[0] < uz[1] ? 0 : 1; if (uz[i] > 0) it(d[i].setLength(uz[i]), .75);
      ['l', 'r'].forEach((s, i) => { const A = n('upperarm_' + s), B = n('lowerarm_' + s), C = n('hand_' + s), c = EL_.clone().applyMatrix4(C.matrixWorld); sak(B); if (!this.hv.some(h => h.b === A)) sak(A); ikiKemik(A, B, C, EL_, c.lerp(H[i], w)); }); return;
    }
    /* ayak: topun arkasından girer; röveşatada vuruş geriye, kaleye doğrudur */
    const y = z.tip === 'rovesata' ? -1 : 1, A = n('thigh_r'), B = n('calf_r'), C = n('foot_r'), uc = this.uca ||= n('ball_r').position.clone().multiplyScalar(.75), c = uc.clone().applyMatrix4(C.matrixWorld); hd.x -= ix * .13 * y; hd.z -= iz * .13 * y; hd.y = Math.max(.07, hd.y - .02); const d = hd.clone().sub(new T.Vector3().setFromMatrixPosition(A.matrixWorld)), uz = d.length() - .96; if (uz > 0) it(d.setLength(uz), .6); c.copy(uc).applyMatrix4(C.matrixWorld); sak(A); sak(B); ikiKemik(A, B, C, uc, c.lerp(hd, w));
  }
  /* Hakemin kartı ve yardımcının bayrağı sağ ele bağlı küçük parçalardır */
  ekle(tur) {
    const el = this.k.getObjectByName('hand_r'); if (!el) return; const kn = (g, r, x, y, z) => { const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: r, emissive: r, emissiveIntensity: .25, roughness: .7, side: T.DoubleSide })); m.position.set(x, y, z); m.castShadow = true; return m; };
    if (tur === 1) { this.krt = kn(new T.BoxGeometry(.1, .14, .006), '#ffd22e', 0, .17, 0); this.krt.visible = false; el.add(this.krt); }
    else { const g = new T.Group(); g.add(kn(new T.CylinderGeometry(.009, .009, .56, 6), '#15181f', 0, .3, 0)); for (const [r, x, y] of [['#ff7a1a', .1, .5], ['#ffe14a', .27, .5], ['#ffe14a', .1, .36], ['#ff7a1a', .27, .36]]) g.add(kn(new T.PlaneGeometry(.17, .14), r, x, y, 0)); el.add(g); this.ekp = g; }
  }
  /* iki elin arası: tutulan top burada durur */
  el() { this.els ||= ['hand_l', 'hand_r'].map(n => this.k.getObjectByName(n)); const a = E1.set(0, .1, 0).applyMatrix4(this.els[0].matrixWorld), b = E2.set(0, .1, 0).applyMatrix4(this.els[1].matrixWorld); return a.add(b).multiplyScalar(.5); }
  at() { for (const g of [this.krt, this.ekp]) if (g) g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.k.removeFromParent(); this.gl.removeFromParent(); this.mx.stopAllAction(); this.mx.uncacheRoot(this.k); for (const m of this.m) { m.material.userData.no?.dispose(); m.material.dispose(); m.skeleton.dispose(); } }
}

/* ---- bir maçın görüntüsü ---- */
export async function ac(ad) {   // ad: { renk: [ev, konuk], kaleci: [ev, konuk], sort: [ev, konuk], koyu: [ev, konuk] }
  await hazirla(); const { S, gun, KALE, TR, top } = ortak, O = new Map(), kam = new T.PerspectiveCamera(30, 1, .5, 500), v3 = new T.Vector3(), eks = new T.Vector3(), don = new T.Quaternion(); let W = 0, H = 0, ro = Math.min(devicePixelRatio || 1, 2), hz = 0, sy = 0, ys = 0, ss = 0, on = null;
  ortak.hava(ad.hava || {}); const sd = seyirci(ad.renk[0], ad.renk[1]), DK = TR.map(m => { const d = ortak.dok(sd), [u, si, n] = m.userData.bo; d.repeat.set(u / 64, si / 16); d.offset.set(n * .37, 0); m.material.map = d; m.material.emissive = new T.Color('#ffffff'); m.material.emissiveMap = d; m.material.emissiveIntensity = .22; m.material.needsUpdate = true; return d; });
  const hkr = hakemRengi([...ad.renk, ...(ad.desen || []).filter(Boolean).map(d => d[1])], ad.kaleci), oyuncu = (p, L) => { const k = p.hakem ? 'h' + p.hakem : p.t * 100 + p.i; let o = O.get(k); if (!o) { const kl = L && L.kl, rn = p.hakem ? hkr : kl ? ad.kaleci[p.t] : ad.renk[p.t]; o = new Oyuncu(S, rn, p.hakem || kl ? (p.hakem ? '#16181e' : '#1c2027') : ad.sort[p.t], p.hakem ? '#16181e' : rn, p.hakem ? 3 : p.t * 5 + p.i, p.hakem ? '' : L.no, p.hakem ? yuzSec('hakem' + p.hakem, -1) : yuzSec(L.ad, L.yas, ad.koyu && ad.koyu(L.ad)), p.hakem || kl || !ad.desen ? null : ad.desen[p.t]); O.set(k, o); if (p.hakem) o.ekle(p.hakem); } return o; };
  // ofsayt çizgileri: çimin üstünde iki ince şerit ve ayaktan yukarı inen dikmeler. Oyuncular önünde kalır
  const CZ = ['#3aa6ff', '#ff4b4b'].map(r => { const m = new T.MeshBasicMaterial({ color: r, transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, fog: false, toneMapped: false }), y = new T.Mesh(new T.PlaneGeometry(.13, 68).rotateX(-Math.PI / 2), m), d = new T.Mesh(new T.BoxGeometry(.035, 1.5, .035), new T.MeshBasicMaterial({ color: r, transparent: true, opacity: .8, depthTest: false, fog: false, toneMapped: false })); y.renderOrder = 2; d.renderOrder = 8; y.visible = d.visible = false; S.add(y, d); return { y, d, m }; });
  const cizgi = c => { CZ.forEach((k, n) => { const b = c ? yum(kis((c.t - .45 - n * .4) / .4, 0, 1)) : 0; k.y.visible = b > 0; k.d.visible = b > .5 && !(n === 0 && c.sy == null); if (!b) return; const x = n ? c.fx : c.x; k.y.scale.z = b; k.y.position.set(x, .022, 34 * b); k.d.position.set(x, .75, n ? c.y : c.sy ?? 0); if (n) { k.m.color.set(c.on ? '#ff4b4b' : '#2fd67a'); k.d.material.color.copy(k.m.color); } }); };
  // oyuncunun arkasında kalan top soluk görünür
  const iz = new T.Mesh(new T.SphereGeometry(.115, 14, 10), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthFunc: T.GreaterDepth, depthWrite: false })); iz.renderOrder = 9; S.add(iz);
  const U = { tuval: cizer.domElement };
  U.boyut = (w, h) => { if (w === W && h === H) return; W = w; H = h; cizer.setPixelRatio(ro); cizer.setSize(w, h, false); };
  /* D: { L: [[oyuncu, {no, kl}]], hakem, top, tek, ag, agY, cos, kam }. Kamera saha.js'te hesaplanır (kam.p yeri, kam.h baktığı nokta, kam.gen kadrajın eni), burada yalnızca uygulanır */
  U.ciz = (D, dt, gercek) => {
    const t = D.top, dar = W < 560, K = D.kam, yk = K.mod; kam.position.set(K.p[0], K.p[2], K.p[1]); v3.set(K.h[0], K.h[2], K.h[1]); kam.aspect = W / H; const uz = kam.position.distanceTo(v3); kam.fov = kis(2 * Math.atan(K.gen / kam.aspect / 2 / uz) * 57.3, 3, 70); kam.lookAt(v3); kam.updateProjectionMatrix(); kam.updateMatrixWorld(); ince.value = !hz && K.gen / (W * ro) < .03 ? 1 : 0; for (const g of TERS) dizi(g, ince.value > 0);
    // gölge kutusu görünen çimi örter
    { const eg = Math.max(.2, (K.p[2] - K.h[2]) / uz), der = K.gen / kam.aspect / eg, by = yk === 'genis' ? kis(der * .56, 17, 40) : 19, bx = yk === 'genis' ? K.gen * .62 + 3 : 19, z = yk === 'genis' ? kis(K.h[1], Math.min(34, by - 4), Math.max(34, 72 - by)) : K.h[1]; gun.target.position.set(K.h[0], 0, z); gun.position.set(K.h[0] - 26, 58, z + 24); ortak.gun2.position.set(K.h[0] + 34, 46, z - 30); ortak.damla(Math.min(.05, dt), K.h[0], K.h[1]); const k = gun.shadow.camera; if (Math.abs(k.right - bx) > .6 || Math.abs(k.top - by) > .6) { k.up.set(0, 0, -1); k.left = -bx; k.right = bx; k.top = by; k.bottom = -by; k.updateProjectionMatrix(); } }
    // oyuncular
    for (const o of O.values()) o.gor(false); const goster = (p, L) => { const o = oyuncu(p, L); if (p === t.el) elO = o; v3.set(p.x, .9, p.y).project(kam); if (Math.abs(v3.x) > 1.25 || v3.y < -1.5 || v3.y > 1.35 || v3.z > 1) return; o.gor(true); o.kur(p, dt, L && L.hazir, t.el === p && t.tuttu, t, L); }; let elO = null; for (const [p, L] of D.L) goster(p, L); if (!D.tek && !D.cz) for (const h of D.hakem) goster(h); { const h = O.get('h1'); if (h && h.krt) { h.krt.visible = !!D.krt && h.tek === 'kartG' && h.tt > .42; h.krt.material.color.set(D.krt === 'k' ? '#e02b2b' : '#ffd22e'); h.krt.material.emissive.copy(h.krt.material.color); } } cizgi(D.cz);
    // top
    eks.set(t.x, t.z + .115, t.y); if (elO && t.eg > .01 && elO.k.visible) { elO.k.updateMatrixWorld(true); const q = t.eg * t.eg * (3 - 2 * t.eg); eks.lerp(elO.el(), q); } if (on) { const dx = eks.x - on.x, dz = eks.z - on.z, d = Math.hypot(dx, dz); if (d > .0005 && d < 4) { v3.set(dz / d, 0, -dx / d); don.setFromAxisAngle(v3, Math.min(d / .115, 1.1)); top.quaternion.premultiply(don); } } (on ||= new T.Vector3()).copy(eks); top.position.copy(eks); top.scale.setScalar((yk === 'genis' ? dar ? 1.2 : 1.1 : 1) * Math.max(.001, t.gor ?? 1)); { const G = ortak.topG, y = kis(1 - (eks.y - .115) / 1.1, 0, 1); G.visible = y > .02; G.material.opacity = .72 * y * y * (t.gor ?? 1); G.position.set(eks.x, .016, eks.z); G.scale.copy(top.scale); } iz.position.copy(eks); iz.scale.copy(top.scale); iz.visible = yk === 'genis' && !t.tuttu && t.z < 3;
    // ağ ve seyirci
    const ks = t.x > 52.5 ? 1 : 0; KALE.forEach((k, i) => { const a = i === ks ? D.ag : 0; if (!a && !k.oyn) return; k.oyn = a; const q = k.g.attributes.position, P = q.array; for (let n = 0; n < P.length; n += 3) { const x = k.ilk[n], y = k.ilk[n + 1], z = k.ilk[n + 2], de = Math.abs(x - k.X), b = a * (1 + .3 * Math.sin(sy * 24)) * Math.exp(-(((z - D.agY) / 1.5) ** 2)) * Math.exp(-(((y - 1.1) / 1.1) ** 2)) * kis(de / 1.2, 0, 1); P[n] = x + k.y * b * .95; } q.needsUpdate = true; }); sy += dt;
    /* Tribün hiç donmaz: maç boyunca hafif dalgalanır, top kaleye yaklaşınca ayaklanır, golde zıplar */
    { const yn = kis((Math.abs(t.x - 52.5) - 24) / 24, 0, 1); DK.forEach((d, i) => { d.offset.y = D.cos ? Math.abs(Math.sin(sy * 9 + i)) * .012 : Math.sin(sy * (1.6 + yn * 4) + i * 1.7) * (.0022 + yn * .0034); }); }
    // yavaş cihazda önce çözünürlük, sonra gölge düşer
    if (gercek > 0 && gercek < .2) { ys += gercek; ss++; if (ss === 50) { const o = ys / ss; if (o > .03 && hz < 4) { hz++; if (hz < 4) { ro = Math.max(.75, ro * .75); W = 0; } else { gun.shadow.mapSize.set(1024, 1024); gun.shadow.map && gun.shadow.map.dispose(); gun.shadow.map = null; } } ys = ss = 0; } }
    cizer.render(S, kam);
  };
  U.ekran = (x, y, z) => { v3.set(x, z, y).project(kam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; };
  U.bilgi = () => ({ ...cizer.info.render, oran: ro, dus: hz }); U.kam = kam;
  U.kapat = () => { for (const o of O.values()) o.at(); O.clear(); iz.removeFromParent(); iz.geometry.dispose(); iz.material.dispose(); for (const k of CZ) { k.y.removeFromParent(); k.d.removeFromParent(); k.y.geometry.dispose(); k.d.geometry.dispose(); k.m.dispose(); k.d.material.dispose(); } for (const d of DK) d.dispose(); cizer.domElement.remove(); };
  return U;
}
