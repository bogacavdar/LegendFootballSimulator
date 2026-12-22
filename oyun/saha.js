'use strict';
/* Maç sahnesi: hareket ve çizim. Maç motoru ne olacağını söyler, burası oyuncuları kesintisiz hareket ettirir.
   Tek çizim döngüsü vardır, oyuncular bekleme anlarında da yürür. İki görünüm: toplar (kuşbakışı) ve canlı (koşan futbolcular).
   Dışarıya saha yüzdesi (0-100) alınır, içeride metre kullanılır (105 x 68). */
const SAHA = (() => {
  const kis = (v, a, b) => v < a ? a : v > b ? b : v, SX = 1.05, SY = .68, YZ = 'Bahnschrift,"Roboto Condensed",sans-serif-condensed,"Arial Narrow",Arial';
  const karart = (h, k) => '#' + rgb(h).map(v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)).toString(16).padStart(2, '0')).join('');
  const TEN = '#c79270', SAC = '#2a1c14', EGIM = .52, CA = Math.cos(EGIM), SA = Math.sin(EGIM), UZAK = 72, KL = ['#8fe06a', '#e78bd0'];

  const YERDE = { yat: 1, dal: 1, rovesata: 1, vole: 1, ucankafa: 1 };
  function kur(cv, mac, canli) {
    const cx = cv.getContext('2d'), O = new Map(), bek = []; let raf = 0, son = 0, bitti = false, saat = 0, fon = null, tribun = null, perde = 0, perdeH = 0, cos = 0, izle = null, agir = 0, kart = null;
    const top = { x: 52.5, y: 34, z: 0, mod: 'dur', kim: null, don: 0 }, kam = { x: 52.5, y: 34, v: 0 };
    const S = { hiz: 1, dur: false, canli, top };
    const al = (t, i) => { const k = t * 100 + i; let p = O.get(k); if (!p) O.set(k, p = { t, i, x: 52.5, y: t ? 68 : 0, vx: 0, vy: 0, hx: 52.5, hy: 34, yon: t ? Math.PI : 0, faz: i * 1.7, ek: 0, poz: null }); return p; };
    const saha = () => { const r = []; mac.tk.forEach((T, t) => T.ilk.forEach(i => { if (i >= 0) r.push(al(t, i)); })); return r; };
    const kisi = o => o && al(o.t, o.i);

    /* ---- komutlar ---- */
    S.hedefle = (R, kim, ms) => { [0, 1].forEach(t => { for (const i in R[t]) { const p = al(t, +i); p.hx = R[t][i].x * SX; p.hy = R[t][i].y * SY; p.ek = 0; } }); const p = kisi(kim); if (p && ms) p.ek = Math.hypot(p.hx - p.x, p.hy - p.y) / (ms / 1000); };
    S.yerlestir = R => { S.hedefle(R); for (const p of O.values()) { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; } };
    S.poz = (o, tip, sn = .45, yon = 1) => { const p = kisi(o); if (!p) return; p.poz = { tip, t: 0, sn, yon }; const g = Math.atan2(34 - p.y, (p.t ? 0 : 105) - p.x); if (tip === 'rovesata') p.yon = g + Math.PI; else if (tip === 'vole' || tip === 'ucankafa') p.yon = g; };
    S.agirCekim = sn => { agir = sn; };
    S.ucur = (x, y, ms, { yay = 0, z = 0, kim = null, kay = 0 } = {}) => { const v = top.mod === 'tasi' ? top.kim : null; if (v && canliMi() && !v.poz) v.poz = { tip: 'vur', t: 0, sn: .4, yon: 1 }; Object.assign(top, { mod: 'uc', x0: top.x, y0: top.y, z0: top.z, hx: x * SX, hy: y * SY, z1: z, yay, t: 0, sn: ms / 1000, kim: kisi(kim), kay }); };
    S.tasi = o => { const p = kisi(o); if (p) { top.mod = 'tasi'; top.kim = p; } };
    S.birak = () => { if (top.mod !== 'uc') top.mod = 'dur'; };
    S.koy = (x, y) => Object.assign(top, { x: x * SX, y: y * SY, z: 0, mod: 'dur', kim: null });
    S.tasiyan = () => top.kim && mac.tk[top.kim.t].L[top.kim.i];
    S.uzaklik = (o, x, y) => { const p = kisi(o); return p ? Math.hypot(p.x - x * SX, p.y - y * SY) : 0; };
    S.topUzak = (x, y) => Math.hypot(top.x - x * SX, top.y - y * SY);
    S.ucuyor = () => top.mod === 'uc';
    S.kart = (o, renk) => { kart = { p: kisi(o), renk, sn: 1.5 }; };
    S.cosku = (sn, o) => { cos = sn; izle = kisi(o); };
    S.bekle = ms => new Promise(ok => { if (!bitti) bek.push({ k: ms, ok }); });
    S.kes = async is => { perdeH = 1; await S.bekle(170); is(); kam.x = top.x; kam.y = top.y; perdeH = 0; };
    S.bitir = () => { bitti = true; cancelAnimationFrame(raf); };
    const canliMi = () => S.canli;

    /* ---- hareket ---- */
    const adimla = dt => {
      saat += dt; cos = Math.max(0, cos - dt); if (kart && (kart.sn -= dt) <= 0) kart = null;
      const C = S.canli, L = saha(), vm = C ? 8.4 : 28, k = C ? 2.4 : 5.5, iv = C ? 16 : 150;
      for (const p of L) {
        if (p.poz && (p.poz.t += dt / p.poz.sn) >= 1) p.poz = null;
        const yat = p.poz && YERDE[p.poz.tip], s = p.i * 1.9 + p.t * 3, gx = p.hx + Math.sin(saat * .7 + s) * 1.1, gy = p.hy + Math.cos(saat * .55 + s * 1.3) * 1.2;
        let ax = (gx - p.x) * k, ay = (gy - p.y) * k; const h = Math.hypot(ax, ay), m = yat ? (p.poz.tip === 'ucankafa' && p.poz.t < .4 ? 4 : .01) : Math.max(vm, C ? Math.min(p.ek * 1.35, 11.5) : p.ek * 2); if (h > m) { ax *= m / h; ay *= m / h; }
        let dx = ax - p.vx, dy = ay - p.vy; const g = Math.hypot(dx, dy), q = iv * dt * (yat ? 1.5 : 1); if (g > q) { dx *= q / g; dy *= q / g; } p.vx += dx; p.vy += dy; p.x += p.vx * dt; p.y += p.vy * dt;
        const v = Math.hypot(p.vx, p.vy), yn = v > 1.1 ? Math.atan2(p.vy, p.vx) : Math.atan2(top.y - p.y, top.x - p.x); let f = yn - p.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); if (!yat) p.yon += f * Math.min(1, dt * 9); p.faz += v * dt * 1.55; p.v = v;
      }
      if (C) for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = L[a], q = L[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < 1.5 && d > .001) { const i = (1.5 - d) / d * .5 * Math.min(1, dt * 8); p.x -= dx * i; p.y -= dy * i; q.x += dx * i; q.y += dy * i; } }
      const ox = top.x, oy = top.y;
      if (top.mod === 'uc') { top.t += dt / Math.max(.05, top.sn); const w = Math.min(1, top.t); if (C && top.kim) { const hv = top.z1 > 1 ? .15 : 1, e = Math.min(1, dt * (6 + 40 * Math.max(0, w - .5))); top.hx += (top.kim.x + Math.cos(top.kim.yon) * .7 * hv - top.hx) * e; top.hy += (top.kim.y + Math.sin(top.kim.yon) * .5 * hv - top.hy) * e; }
        top.x = top.x0 + (top.hx - top.x0) * w; top.y = top.y0 + (top.hy - top.y0) * w; top.z = top.z0 + (top.z1 - top.z0) * w + top.yay * 4 * w * (1 - w);
        if (w >= 1) { if (top.kim && C && top.z1 < 1) { top.mod = 'tasi'; } else { top.mod = 'kay'; top.vx = (top.hx - top.x0) / top.sn * top.kay; top.vy = (top.hy - top.y0) / top.sn * top.kay; } } }
      else if (top.mod === 'kay') { top.x += top.vx * dt; top.y += top.vy * dt; const s = Math.exp(-dt * 3.2); top.vx *= s; top.vy *= s; if (C) top.z = Math.max(0, top.z - dt * 5); else top.z = 0; }
      else if (top.mod === 'tasi') { const p = top.kim, e = Math.min(1, dt * 14), u = C ? .75 + Math.max(0, Math.sin(p.faz * 2)) * .06 * (p.v || 0) : 1; top.x += (p.x + Math.cos(p.yon) * u - top.x) * e; top.y += (p.y + Math.sin(p.yon) * u - top.y) * e; top.z = Math.max(0, top.z - dt * 7); }
      else top.z = Math.max(0, top.z - dt * 5);
      top.don += Math.hypot(top.x - ox, top.y - oy) * 3;
    };

    /* ---- çizim: toplar ---- */
    const boyut = () => { const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2); if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); fon = null; } cx.setTransform(r, 0, 0, r, 0, 0); return [w, h, r]; };
    const CIZGI = [[0, 0, 100, 100], [0, 20.4, 15.7, 79.6], [84.3, 20.4, 100, 79.6], [0, 36.5, 5.2, 63.5], [94.8, 36.5, 100, 63.5]];
    const toplar = () => {
      const [w, h, r] = boyut(), mx = w * .035, my = h * .045, X = v => mx + v / 105 * (w - 2 * mx), Y = v => my + v / 68 * (h - 2 * my);
      if (!fon) { fon = document.createElement('canvas'); fon.width = cv.width; fon.height = cv.height; const c = fon.getContext('2d'); c.scale(r, r); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#2b7143' : '#2f7a48'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); }
        c.strokeStyle = '#ffffff70'; c.lineWidth = Math.max(1, w / 520); for (const [a, b, d, f] of [...CIZGI, [-1.8, 44.6, 0, 55.4], [100, 44.6, 101.8, 55.4]]) c.strokeRect(X(a * SX), Y(b * SY), X(d * SX) - X(a * SX), Y(f * SY) - Y(b * SY)); c.beginPath(); c.moveTo(X(52.5), Y(0)); c.lineTo(X(52.5), Y(68)); c.moveTo(X(52.5) + (w - 2 * mx) * .087, Y(34)); c.arc(X(52.5), Y(34), (w - 2 * mx) * .087, 0, 7); c.stroke(); }
      cx.drawImage(fon, 0, 0, w, h); const R = Math.max(8, w / 62); cx.textAlign = 'center'; cx.textBaseline = 'middle'; let ak = null;
      mac.tk.forEach((T, t) => T.ilk.forEach((i, n) => { if (i < 0) return; const o = T.L[i], p = al(t, i), x = X(p.x), y = Y(p.y), rn = n ? T.renk : KL[t]; cx.beginPath(); cx.arc(x, y + 1.5, R, 0, 7); cx.fillStyle = '#0005'; cx.fill(); cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.fillStyle = rn; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#0009'; cx.stroke(); cx.fillStyle = ustyazi(rn); cx.font = `700 ${R * 1.05}px ${YZ}`; cx.fillText(o.no, x, y + .5); if (mac.akt === o) ak = [o, x, y + R + 9]; if (kart && kart.p === p) kartCiz(x + R, y - R * 2, R); }));
      if (ak) ad(ak[0].kisa, ak[1], ak[2], w); cx.beginPath(); cx.arc(X(top.x), Y(top.y), Math.max(4, w / 150), 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#111'; cx.stroke();
    };
    const ad = (s, x, y, w) => { cx.font = `600 ${Math.max(12, w / 58)}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.strokeStyle = '#000b'; const yg = cx.measureText(s).width / 2 + 4, nx = kis(x, yg, w - yg); cx.strokeText(s, nx, y); cx.fillStyle = '#fff'; cx.fillText(s, nx, y); };
    const kartCiz = (x, y, b) => { cx.fillStyle = kart.renk === 'k' ? '#e02b2b' : '#ffd22e'; cx.strokeStyle = '#0008'; cx.lineWidth = 1; cx.fillRect(x, y, b * .8, b * 1.15); cx.strokeRect(x, y, b * .8, b * 1.15); };

    /* ---- çizim: canlı. Yayın kamerası gibi yandan ve yukarıdan bakar, topu izler ---- */
    const seyirci = () => { const c = document.createElement('canvas'); c.width = 1100; c.height = 120; const g = c.getContext('2d'); g.fillStyle = '#0c1420'; g.fillRect(0, 0, 1100, 120); let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647;
      for (let s = 0; s < 12; s++) for (let i = 0; i < 158; i++) { const a = r(); if (a < .06) continue; const x = i * 7 + (s % 2) * 3.5, y = 6 + s * 9.6; g.fillStyle = karart(a < .6 ? mac.tk[0].renk : a < .74 ? mac.tk[1].renk : ['#8d97a8', '#56627f', '#c9cdd6', '#3b4560'][i % 4], .45 + r() * .35); g.fillRect(x - 2.4, y + 2.5, 5, 6); g.fillStyle = ['#a77d62', '#8c674f', '#b98f74'][i % 3]; g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } return c; };
    const canliCiz = dt => {
      const [w, h] = boyut(), V = w < 560 ? 31 : 40, o_ = cos && izle || top, hv = V * (o_ !== top ? .62 : top.x < 20 || top.x > 85 ? .88 : 1); if (!kam.v) kam.v = V; const e = 1 - Math.exp(-dt * 2.3); kam.v += (hv - kam.v) * e * .6; const uy = h / w * kam.v / 2 / SA;
      kam.x += (kis(o_.x, kam.v * .40, 105 - kam.v * .40) - kam.x) * e; kam.y += (kis(o_.y - 2, uy - 11, Math.max(uy - 11, 70 - uy)) - kam.y) * e;
      const f = w * UZAK / kam.v, KY = kam.y + UZAK * CA, KH = UZAK * SA, D = (y, z) => (KY - y) * CA + (KH - z) * SA, U = (y, z) => (KY - y) * SA - (KH - z) * CA;
      const P = (x, y, z = 0) => { const d = Math.max(4, D(y, z)); return [w / 2 + f * (x - kam.x) / d, h / 2 - f * U(y, z) / d, f / d]; };
      const yol = (L, kapa) => { cx.beginPath(); L.forEach((n, i) => { const q = P(n[0], n[1], n[2] || 0); i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); }); if (kapa) cx.closePath(); };
      cx.lineCap = 'butt'; cx.lineJoin = 'round'; cx.fillStyle = '#0a1410'; cx.fillRect(0, 0, w, h);
      // tribün ve reklam panosu
      tribun ||= seyirci(); { const a = P(-32, -9, .8), b = P(137, -9, .8), u = P(-32, -9, 15), zp = cos ? Math.abs(Math.sin(saat * 11)) * .35 * a[2] : 0; cx.drawImage(tribun, a[0], u[1] - zp, b[0] - a[0], a[1] - u[1]); }
      cx.fillStyle = '#24583a'; yol([[-5, -5], [110, -5], [110, 73], [-5, 73]], 1); cx.fill();
      for (let i = 0; i < 14; i++) { const a = i * 7.5; if (Math.abs(a + 3.75 - kam.x) > kam.v) continue; cx.fillStyle = i % 2 ? '#2b7143' : '#328150'; yol([[a, 0], [a + 7.55, 0], [a + 7.55, 68], [a, 68]], 1); cx.fill(); }
      { const a = P(-5, -5.5, 0), b = P(110, -5.5, 1.1); cx.fillStyle = '#101b33'; cx.fillRect(a[0], b[1], b[0] - a[0], a[1] - b[1]); const by = (a[1] - b[1]) * .72; if (by > 5) { cx.font = `700 ${by}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; for (let i = 0; i < 6; i++) { const q = P(5 + i * 19, -5.5, .52); if (q[0] < -120 || q[0] > w + 120) continue; cx.fillStyle = i % 2 ? '#fff' : '#ffd84d'; cx.fillText(i % 2 ? 'FOOTBALL SIMULATOR' : 'LEGEND', q[0], q[1]); } } }
      for (const x of [-5, 110]) { cx.fillStyle = '#101b33'; yol([[x, -5.5, 0], [x, -5.5, 1.1], [x, 73, 1.1], [x, 73, 0]], 1); cx.fill(); }
      // çizgiler
      cx.strokeStyle = '#ffffffb0'; cx.lineWidth = Math.max(1, f / UZAK * .13); for (const [a, b, c, d] of CIZGI) { yol([[a * SX, b * SY], [c * SX, b * SY], [c * SX, d * SY], [a * SX, d * SY]], 1); cx.stroke(); } yol([[52.5, 0], [52.5, 68]]); cx.stroke();
      const yay = (x, r, a, b) => { const L = []; for (let i = 0; i <= 28; i++) { const t = a + (b - a) * i / 28; L.push([x + Math.cos(t) * r, 34 + Math.sin(t) * r]); } yol(L); cx.stroke(); }; yay(52.5, 9.15, 0, 6.2832); yay(11, 9.15, -.93, .93); yay(94, 9.15, Math.PI - .93, Math.PI + .93);
      cx.fillStyle = '#ffffffb0'; for (const x of [11, 52.5, 94]) { const q = P(x, 34); cx.beginPath(); cx.ellipse(q[0], q[1], q[2] * .14, q[2] * .07, 0, 0, 7); cx.fill(); }
      const kale = x => { const s = x ? 1 : -1, a = 30.2, b = 37.8, g = 2.9, d = x + s * 2.1; if (Math.abs(x - kam.x) > kam.v) return; cx.strokeStyle = '#ffffff40'; cx.lineWidth = 1; for (let i = 0; i <= 8; i++) { const y = a + (b - a) * i / 8; yol([[x, y, g], [d, y, g * .75], [d, y, 0]]); cx.stroke(); } for (let i = 1; i < 5; i++) { const z = g * .75 * i / 4; yol([[x, a, z], [d, a, z], [d, b, z], [x, b, z]]); cx.stroke(); } cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(2, f / UZAK * .2); cx.lineCap = 'round'; yol([[x, a, 0], [x, a, g], [x, b, g], [x, b, 0]]); cx.stroke(); cx.lineCap = 'butt'; }; kale(0); kale(105);
      // oyuncular: uzaktakinden yakındakine
      const L = saha().map(p => [p.y, p]); L.push([top.y - (top.mod === 'tasi' ? -Math.sin(top.kim.yon) * .1 : 0), null]); L.sort((a, b) => a[0] - b[0]); const BY = 1.8; let ak = null;
      cx.fillStyle = '#0000004d'; for (const [, p] of L) if (p) { const q = P(p.x, p.y); cx.beginPath(); cx.ellipse(q[0] + q[2] * .25, q[1], q[2] * .62 * BY * .7, q[2] * .26 * BY * .7, 0, 0, 7); cx.fill(); }
      for (const [, p] of L) { if (!p) { topCiz(P); continue; } const q = P(p.x, p.y); if (q[0] < -60 || q[0] > w + 60 || q[1] < -20 || q[1] > h + 110) continue; const T = mac.tk[p.t], o = T.L[p.i]; adam(p, q[0], q[1], q[2] * BY, p.i === T.ilk[0] ? KL[p.t] : T.renk, o.no); if (mac.akt === o) ak = [o, q[0], q[1] + 11, q[1] - q[2] * BY * 1.95]; if (kart && kart.p === p) kartCiz(q[0] - q[2] * .4, q[1] - q[2] * BY * 2.6, q[2] * 1.1); }
      if (ak) { cx.fillStyle = '#ffd84d'; cx.beginPath(); cx.moveTo(ak[1], ak[3] + 5); cx.lineTo(ak[1] - 5, ak[3] - 3); cx.lineTo(ak[1] + 5, ak[3] - 3); cx.fill(); ad(ak[0].kisa, ak[1], ak[2], w); }
      perde += (perdeH - perde) * Math.min(1, dt * 16); if (perde > .02) { cx.fillStyle = `rgba(6,10,20,${perde.toFixed(2)})`; cx.fillRect(0, 0, w, h); }
    };
    const topCiz = P => { const g = P(top.x, top.y), q = P(top.x, top.y, top.z * 1.15 + .2), r = Math.max(2.6, q[2] * .24); cx.fillStyle = '#00000059'; cx.beginPath(); cx.ellipse(g[0] + top.z * q[2] * .25, g[1], r * 1.05, r * .5, 0, 0, 7); cx.fill(); cx.beginPath(); cx.arc(q[0], q[1], r, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.lineWidth = 1; cx.strokeStyle = '#1118'; cx.stroke(); cx.fillStyle = '#222'; for (let i = 0; i < 3; i++) { const a = top.don + i * 2.09, z = Math.cos(a); if (z > 0) { cx.beginPath(); cx.arc(q[0] + Math.sin(a) * r * .75, q[1] + (i - 1) * r * .45, r * .27 * z, 0, 7); cx.fill(); } } };
    /* Eklemli futbolcu: kalça, diz, omuz ve dirsek üç boyutta hesaplanır, kameraya göre çizilir */
    const adam = (p, X0, Y0, B, renk, no) => {
      const v = p.v || 0, g = Math.min(1, v / 7), A = v < .4 ? .04 : .28 + g * .72, z = p.poz, t = z ? z.t : 0, cy = Math.cos(p.yon), sy = Math.sin(p.yon); let yatis = 0, kalk = 0, on = 0, ters = 0, egil = .06 + g * .24, kol = null; const bc = [Math.sin(p.faz), Math.sin(p.faz + Math.PI)], dz = [Math.cos(p.faz), Math.cos(p.faz + Math.PI)], th = bc.map(s => s * A * .95 + g * .12), kn = dz.map(c => .12 + Math.max(0, c) * (v < .4 ? .05 : .35 + g * 1.25));
      if (z) { if (z.tip === 'vur') { const u = t < .35 ? t / .35 : 1, s = t < .35 ? 0 : Math.min(1, (t - .35) / .3); th[1] = -.95 * u + s * 2.1; kn[1] = 1.3 * u * (1 - s) + .1; th[0] = -.1; kn[0] = .15; egil = .05 - s * .15; } else if (z.tip === 'dal') { const u = Math.min(1, t / .3), s = t > .8 ? (1 - t) / .2 : 1; yatis = z.yon * 1.45 * u * s; kalk = Math.sin(Math.min(1, t / .55) * Math.PI) * .75; kol = 2.9; th[0] = .25; th[1] = -.2; kn[0] = .7; kn[1] = .2; } else if (z.tip === 'yat') { const u = Math.min(1, t / .15), s = t > .85 ? (1 - t) / .15 : 1; on = 1.4 * u * s; kn[0] = .9; kn[1] = .4; } else if (z.tip === 'sevin') { kol = 2.55 + Math.sin(saat * 9) * .25; kalk = Math.abs(Math.sin(saat * 6)) * .22; } else if (z.tip === 'rovesata') { const u = Math.min(1, t / .32), s = t > .8 ? (1 - t) / .2 : 1, i = t < .5 ? Math.sin(t / .5 * Math.PI) * .62 : 0, v2 = kis((t - .18) / .16, 0, 1); ters = 1.62 * u * s; kalk = i - (t > .42 ? .68 * Math.min(1, (t - .42) / .12) * s : 0); th[1] = .1 + 1.5 * v2 * s; kn[1] = .9 * (1 - v2) + .05; th[0] = 1.1 * u * (1 - v2 * .7) * s; kn[0] = 1.2 * s; kol = -1.1; egil = .02; } else if (z.tip === 'vole') { const u = Math.min(1, t / .3), s = t > .7 ? (1 - t) / .3 : 1, v2 = kis((t - .22) / .16, 0, 1); yatis = -.62 * u * s; kalk = Math.sin(Math.min(1, t / .6) * Math.PI) * .14; th[1] = (-.6 * u + v2 * 2.05) * s; kn[1] = (1.3 * u * (1 - v2) + .08) * s; th[0] = .05; kn[0] = .25; kol = 1.35 * s; } else if (z.tip === 'ucankafa') { const u = Math.min(1, t / .25), s = t > .8 ? (1 - t) / .2 : 1; ters = -1.42 * u * s; kalk = t < .45 ? Math.sin(t / .45 * Math.PI) * .18 : 0; kalk -= t > .38 ? .72 * Math.min(1, (t - .38) / .12) * s : 0; th[0] = -.15; th[1] = .1; kn[0] = .5; kn[1] = .25; kol = 2.2; egil = -.1; } else if (z.tip === 'kafa') { kalk = Math.sin(t * Math.PI) * .75; kol = .9; egil = -.15 + t * .5; } }
      const J = []; let en = 9; [0, 1].forEach(k => { const l = k ? .11 : -.11, dx = Math.sin(th[k]) * .46, du = -Math.cos(th[k]) * .46, b = th[k] - kn[k], ax = dx + Math.sin(b) * .46, au = du - Math.cos(b) * .46; J[k] = [[0, l, 0], [dx, l, du], [ax, l, au], [ax + Math.cos(b) * .2, l, au + Math.sin(b) * .2 - .02]]; en = Math.min(en, au - .06); });
      const hk = -en, om = [Math.sin(egil) * .54, Math.cos(egil) * .54], cr = Math.cos(yatis), sr = Math.sin(yatis), co = Math.cos(on), so = Math.sin(on);
      const ct = Math.cos(ters), st = Math.sin(ters), N = (a, l, u) => { u += hk; if (ters) { const b = u - .95; u = .95 + a * st + b * ct; a = a * ct - b * st; } if (on) { const a2 = a * co + u * so * -1, u2 = u * co + Math.abs(a * so) * .15 + .12 * so; a = a2; u = u2; } const l2 = l * cr + u * sr, u3 = u * cr - l * sr * .3 + (yatis ? .1 : 0) + kalk; return [X0 + (a * cy - l2 * sy) * B, Y0 - u3 * B * CA + (a * sy + l2 * cy) * B * SA]; };
      const ciz = (L, k, r) => { cx.strokeStyle = r; cx.lineWidth = k * B; cx.beginPath(); L.forEach((q, i) => i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])); cx.stroke(); };
      cx.lineCap = 'round'; cx.lineJoin = 'round'; const sort = karart2(renk), onde = cy > 0 ? [0, 1] : [1, 0]; // yakındaki uzuv sonra çizilir
      const bacak = k => { const q = J[k].map(j => N(...j)), y = [(q[0][0] + q[1][0] * 1.6) / 2.6, (q[0][1] + q[1][1] * 1.6) / 2.6]; ciz([q[0], q[1]], .15, TEN); ciz([q[1], q[2]], .125, renk); ciz([q[2], q[3]], .11, '#15161c'); ciz([q[0], y], .2, sort); };
      const kolu = k => { const l = k ? .23 : -.23, s = kol != null ? kol : -bc[k] * A * .8 + .05, b = kol != null ? s + .15 : s + .5 + g * 1, o = [om[0], l, om[1]], d = [om[0] + Math.sin(s) * .28, l * 1.18, om[1] - Math.cos(s) * .28], el = [d[0] + Math.sin(b) * .27, l * 1.1, d[2] - Math.cos(b) * .27], q = [o, d, el].map(j => N(...j)); ciz([q[1], q[2]], .085, TEN); ciz([q[0], q[1]], .125, renk); };
      kolu(onde[0]); bacak(onde[0]); bacak(onde[1]);
      const g1 = N(0, -.1, .02), g2 = N(0, .1, .02), g3 = N(om[0], .17, om[1]), g4 = N(om[0], -.17, om[1]); cx.beginPath(); cx.moveTo(...g1); cx.lineTo(...g2); cx.lineTo(...g3); cx.lineTo(...g4); cx.closePath(); cx.lineWidth = .2 * B; cx.strokeStyle = '#0003'; cx.stroke(); cx.fillStyle = renk; cx.fill(); cx.lineWidth = .15 * B; cx.strokeStyle = renk; cx.stroke();
      if (sy < -.35 && B > 15 && !yatis && !on && !ters) { cx.fillStyle = ustyazi(renk); cx.font = `700 ${B * .34}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(no, (g1[0] + g2[0] + g3[0] + g4[0]) / 4, (g1[1] + g2[1] + g3[1] + g4[1]) / 4 - B * .05); }
      kolu(onde[1]); const b = N(om[0] * 1.25, 0, om[1] + .25), en2 = N(om[0] * 1.1, 0, om[1] + .06); ciz([en2, b], .1, TEN); cx.beginPath(); cx.arc(b[0], b[1], .135 * B, 0, 7); cx.fillStyle = TEN; cx.fill(); const s2 = N(om[0] * 1.25 - .045, 0, om[1] + .3); cx.beginPath(); cx.arc(s2[0], s2[1], .125 * B, 0, 7); cx.fillStyle = SAC; if (sy < -.2) cx.fill(); else { cx.save(); cx.beginPath(); cx.rect(b[0] - B * .2, b[1] - B * .25, B * .4, B * .21); cx.clip(); cx.beginPath(); cx.arc(s2[0], s2[1], .13 * B, 0, 7); cx.fill(); cx.restore(); }
    };
    const kz = {}, karart2 = r => kz[r] ||= ustyazi(r) === '#fff' ? karart(r, 1.85) : karart(r, .28);

    /* ---- döngü ---- */
    const kare = z => { if (bitti) return; raf = requestAnimationFrame(kare); const g = Math.min(Math.max(0, z - son), 60) / 1000; son = z; let dt = S.dur ? 0 : g * S.hiz * (agir > 0 && S.canli ? .38 : 1); if (!S.dur) agir -= g * S.hiz;
      try { for (let n = 0, d = dt; d > 0 && n < 12; n++) { const a = Math.min(d, .03); adimla(a); d -= a; } S.canli ? canliCiz(dt) : toplar(); } catch (h) { console.error(h); }
      if (dt) for (let i = bek.length - 1; i >= 0; i--) if ((bek[i].k -= dt * 1000) <= 0) bek.splice(i, 1)[0].ok(); };
    S.gorunum = c => { S.canli = c; fon = null; kam.x = top.x; kam.y = top.y; if (!c) top.z = 0; }; S.O = O;
    S.basla = () => { son = performance.now(); raf = requestAnimationFrame(kare); };
    return S;
  }
  return { kur };
})();
