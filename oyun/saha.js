'use strict';
/* Maç sahnesi: hareket ve çizim. Maç motoru ne olacağını söyler, burası oyuncuları kesintisiz hareket ettirir.
   Tek çizim döngüsü vardır, oyuncular bekleme anlarında da yürür. İki görünüm: toplar (kuşbakışı) ve canlı (üç boyut, uc/sahne3b.js). Üç boyut açılamazsa canlı görünüm buradaki çizimle sürer.
   Dışarıya saha yüzdesi (0-100) alınır, içeride metre kullanılır (105 x 68). */
const SAHA = (() => {
  const kis = (v, a, b) => v < a ? a : v > b ? b : v, SX = 1.05, SY = .68, YZ = 'Bahnschrift,"Roboto Condensed",sans-serif-condensed,"Arial Narrow",Arial';
  const karart = (h, k) => '#' + rgb(h).map(v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)).toString(16).padStart(2, '0')).join('');
  const TEN = '#c79270', SAC = '#2a1c14', EGIM = .52, CA = Math.cos(EGIM), SA = Math.sin(EGIM), UZAK = 72, KL = ['#8fe06a', '#e78bd0'];

  const EL = { dalA: [1.04, .24, .36, 2.3], dalO: [1.05, .66, .38, 2.4], dalY: [1.02, 1.59, .4, 2.5], uzan: [.62, 1.3, .28, 1.15], tutA: [0, .15, .3, 1.7], tutG: [0, 1.05, .25, 1.3], tutY: [0, 2.4, .34, 1.35] };   // kalecinin hareketleri: elin yana uzandığı yer, yüksekliği, topa değdiği an, süre
  const YERDE = { dalA: 1, dalO: 1, dalY: 1, uzan: 1, tutA: 1, tutG: 1, tutY: 1, yat: 1, dal: 1, rovesata: 1, vole: 1, ucankafa: 1, kayma: 1 };
  function kur(cv, mac, canli) {
    const cx = cv.getContext('2d'), O = new Map(), bek = []; let raf = 0, son = 0, bitti = false, saat = 0, fon = null, tribun = null, perde = null, cos = 0, izle = null, agir = 0, tms = null, kart = null, bant = [], bantK = 0, tek = null, agS = 0, agY = 0, pres = null, gecilen = null, gecSn = 0, isik = null;
    const top = { x: 52.5, y: 34, z: 0, mod: 'dur', kim: null, don: 0, bek: null, ay: 0, vx: 0, vy: 0 }, HK = { x: 46, y: 30, vx: 0, vy: 0, yon: 0, faz: 0, v: 0, ek: 0, poz: null, hakem: 1 }, kam = { x: 52.5, y: 34, v: 0 };
    let U3 = null, u3 = 'yok'; const S = { hiz: 1, dur: false, canli, top, presYok: false, konuk: [], ters: false, bire: -1 };   // bire: karşı karşıya kalan kalecinin takımı, kaleci çıkıp açıyı kapatır   // konuk: bu sahnede oynayıp az sonra çıkacak olan (kırmızı kart)
    const al = (t, i) => { const k = t * 100 + i; let p = O.get(k); if (!p) O.set(k, p = { t, i, x: 52.5, y: t ? 68 : 0, vx: 0, vy: 0, hx: 52.5, hy: 34, yon: t ? Math.PI : 0, faz: i * 1.7, ek: 0, poz: null }); return p; };
    const saha = () => { const r = []; mac.tk.forEach((T, t) => T.ilk.forEach(i => { if (i >= 0) r.push(al(t, i)); })); for (const o of S.konuk) if (!mac.tk[o.t].ilk.includes(o.i)) r.push(al(o.t, o.i)); return r; };
    const kisi = o => o && al(o.t, o.i);

    /* ---- komutlar ---- */
    /* R: herkesin dizilişteki yeri. kosu: [[oyuncu, x, y, kaç saniyede]] belli bir yere yetişmesi gerekenler */
    S.hedefle = (R, kosu = []) => { for (const t of [0, 1]) for (const i in R[t]) { const p = al(t, +i); p.hx = R[t][i].x * SX; p.hy = R[t][i].y * SY; p.ek = 0; } for (const [o, x, y, sn] of kosu) { const p = kisi(o); if (!p) continue; p.hx = x * SX; p.hy = y * SY; p.ek = kis(Math.hypot(p.hx - p.x, p.hy - p.y) / Math.max(.25, sn - .3), 2.2, 9.2); } };
    S.sur = (o, x, y, hiz) => { const p = kisi(o); if (p) { p.hx = kis(x, .8, 99.2) * SX; p.hy = kis(y, 1, 99) * SY; p.ek = hiz; } };
    S.yerlestir = R => { S.hedefle(R); for (const p of O.values()) { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; p.poz = null; p.kes = (p.kes || 0) + 1; } pres = gecilen = null; };
    S.poz = (o, tip, sn = .45, yon = 1) => { const p = kisi(o); if (!p) return; p.poz = { tip, t: 0, sn: tip === 'pas' ? Math.max(sn, .6) : sn, yon, vt: tip === 'pas' ? .14 : tip === 'tac' ? .45 : undefined }; const g = Math.atan2(34 - p.y, (p.t ? 0 : 105) - p.x); if (tip === 'rovesata') p.yon = g + Math.PI; else if (tip === 'vole' || tip === 'ucankafa' || tip === 'kafa') p.yon = g; };
    S.temas = (x, y) => { tms = { x: x * SX, y: y * SY, t: 0 }; };
    S.agirCekim = sn => { agir = sn; };
    /* Top gec saniye sonra (ayak değdiği an) yola çıkar */
    S.ucur = (x, y, ms, { yay = 0, z = 0, z0 = null, kim = null, kay = 0, gec = 0, ay = 0, fal = 0 } = {}) => { if (top.mod === 'tasi' && top.kim) top.son = top.kim.t; top.bek = { gec, a: { fal, hx: x * SX, hy: y * SY, z1: z, zb: z0, yay, sn: ms / 1000, kim: kisi(kim), kay, ay } }; if (gec <= 0) firlat(); };
    const firlat = () => { const a = top.bek.a; top.bek = null; top.al = null; { const dx = a.hx - top.x, dy = a.hy - top.y, m = Math.hypot(dx, dy) || 1; top.ux = dx / m; top.uy = dy / m; top.um = m; } top.tuttu = false; top.mk = null; Object.assign(top, a, { mod: 'uc', x0: top.x, y0: top.y, z0: a.zb ?? top.z, t: 0 });
      /* Pas yolunda rakip varsa top yerden içinden geçmez, üstünden aşırtılır */
      if (a.kim && a.yay < 1 && a.z1 < 1 && top.um > 5) for (const p of O.values()) { if (p.t === a.kim.t || kalMi(p)) continue; const il = (p.x - top.x0) * top.ux + (p.y - top.y0) * top.uy, yn = Math.abs((p.y - top.y0) * top.ux - (p.x - top.x0) * top.uy); if (il > .9 && il < top.um - 2 && yn < .95) { top.yay = kis(1.7 + top.um * .035, 1.8, 2.8); break; } } };
    /* Oyuncu topa vurur: gövde hedefe döner, bacak savrulur, top temas anında çıkar */
    S.vur = (o, x, y, ms, ay = {}) => { const p = kisi(o), at = p && top.tuttu && top.kim === p && Math.hypot(x * SX - p.x, y * SY - p.y) < 36, gec = at ? .3 : ay.gec ?? .16; if (at) { p.poz = { tip: 'elat', t: 0, sn: .95, yon: 1, vt: .3 }; p.bak = Math.atan2(y * SY - p.y, x * SX - p.x); p.bakSn = .5; } else if (p) { p.poz = { tip: ay.guclu ? 'vur' : 'pas', t: 0, sn: gec + (ay.guclu ? .6 : .42), yon: 1, vt: gec }; p.bak = Math.atan2(y * SY - p.y, x * SX - p.x); p.bakSn = gec + .12; } S.ucur(x, y, ms, at ? { ...ay, gec, z0: 1.9, yay: .7 } : { ...ay, gec }); if (p) top.son = p.t;
      /* Kaleye giden şutun önüne en yakın iki savunmacı atılır */
      if (p && ay.guclu && !ay.kim && Math.abs(x * SX - 52.5) > 45 && !S.presYok) { const ux = x * SX - p.x, uy = y * SY - p.y, m = Math.hypot(ux, uy) || 1; saha().filter(q => q.t !== p.t && !q.ek && !kalMi(q) && !(q.poz && YERDE[q.poz.tip])).map(q => [q, (q.x - p.x) * ux / m + (q.y - p.y) * uy / m, Math.hypot(q.x - p.x, q.y - p.y)]).filter(q => q[1] > .4 && q[2] < 4.2).sort((a, b) => a[2] - b[2]).slice(0, 2).forEach(([q]) => { q.poz = { tip: 'kayma', t: 0, sn: 1.05, yon: 1 }; q.yon = Math.atan2(p.y + uy / m * 1.6 - q.y, p.x + ux / m * 1.6 - q.x); q.mdh = saat + 2; }); }
      return gec; };
    S.bak = (o, x, y, sn) => { const p = kisi(o); if (p) { p.bak = Math.atan2(y * SY - p.y, x * SX - p.x); p.bakSn = sn; } };
    S.tasi = (o, elle) => { const p = kisi(o); if (p && top.mod !== 'dur' && Math.hypot(p.x - top.x, p.y - top.y) > 1.6) { if (top.mod !== 'kay') top.vx = top.vy = 0; top.mod = 'kay'; top.kim = top.bek = null; top.al = p; top.alS = 0; return; } if (p) { top.al = null; top.mod = 'tasi'; top.kim = p; top.bek = null; top.tuttu = kalMi(p) && !!elle; } };
    const kalMi = p => !!p && p.i === mac.tk[p.t].ilk[0];
    S.yerde = o => { const p = kisi(o); return !!(p && p.poz && YERDE[p.poz.tip]); };
    /* Kaleci topun geçeceği noktaya uzanır. h: topun yüksekliği, sn: kaç saniye sonra, eksik: kaç metre yetişemeyecek, iyi: eli topa değecek */
    S.uzan = (o, x, y, h, sn, { eksik = 0, iyi = false, tut = false } = {}) => {
      const p = kisi(o); if (!p || p.poz && YERDE[p.poz.tip]) return; const dx = x * SX - p.x, dy = y * SY - p.y, c = Math.cos(p.yon), s = Math.sin(p.yon), lat = c * dy - s * dx, on = c * dx + s * dy, a = Math.abs(lat), yn = lat >= 0 ? 1 : -1;
      const tip = a < .5 ? (h < .7 ? 'tutA' : h > 1.95 ? 'tutY' : 'tutG') : a < 1.15 && h > .6 && h < 1.9 ? 'uzan' : h < .75 ? 'dalA' : h < 1.35 ? 'dalO' : 'dalY', E = EL[tip], k = yn * (kis(a - E[0], -.4, 1.55) - eksik), f = kis(on - (tip[0] === 't' ? .4 : .1), -.5, .8);
      p.poz = { tip, t: 0, sn: tip[0] === 't' && !tut ? .6 : E[3], yon: yn, vt: Math.min(E[2], Math.max(.12, sn)), kx: -s * k + c * f, ky: c * k + s * f, kt: 0 }; if (iyi) { top.mk = p; top.mt = sn; } return tip; };
    S.elde = o => { const p = kisi(o); if (p) { top.mod = 'el'; top.kim = p; top.bek = null; } };   // taç: top iki elin arasında
    S.birak = (vx = 0, vy = 0) => { top.al = null; top.mod = 'kay'; top.vx = vx; top.vy = vy; top.bek = null; };
    S.koy = (x, y) => Object.assign(top, { x: x * SX, y: y * SY, z: 0, mod: 'dur', kim: null, bek: null, tuttu: false, mk: null, al: null });
    S.yeniTop = (x, y) => { top.yeni = { t: 0, x, y }; };
    S.tasiyan = () => top.mod === 'tasi' && top.kim ? mac.tk[top.kim.t].L[top.kim.i] : null;
    S.uzaklik = (o, x, y) => { const p = kisi(o); return p ? Math.hypot(p.x - x * SX, p.y - y * SY) : 0; };
    S.yer = o => { const p = kisi(o); return { x: p.x / SX, y: p.y / SY }; };
    S.topUzak = (x, y) => Math.hypot(top.x - x * SX, top.y - y * SY);
    S.topaUzak = o => { const p = kisi(o); return p ? Math.hypot(p.x - top.x, p.y - top.y) : 0; };
    S.ucuyor = () => top.mod === 'uc' || !!top.bek || !!top.al;
    S.yolda = () => !!top.al;   // pas tam ayağa gelmedi, alacak oyuncu topa koşuyor
    S.gec = () => { if (pres) { gecilen = pres; gecSn = 1.1; pres = null; } };   // çalım yiyen savunmacı bir an geride kalır
    S.kart = (o, renk) => { kart = { p: kisi(o), renk, sn: 1.5 }; };
    S.cosku = (sn, o) => { cos = sn; izle = kisi(o); };
    S.ag = y => { agS = 1; agY = y * SY; };
    S.bekle = ms => new Promise(ok => { if (!bitti) bek.push({ k: ms, ok }); });
    S.bekleK = (kosul, ms) => new Promise(ok => { if (!bitti) bek.push({ k: ms, kosul, ok }); });
    /* Yayın geçişi: takım renginde bant ekranı süpürür, sahne bandın arkasında değişir */
    S.kes = (is, renk, yazi = '') => new Promise(ok => { if (!bitti) { if (perde) perde.is && perde.is(); perde = { t: 0, sn: .62, is, renk: renk || '#ffd84d', yazi, ok }; } });
    S.isit = sn => { for (let t = 0; t < sn; t += .03) adimla(.03); kamKoy(top.x, top.y); };
    S.an = () => saat;
    /* Golün tekrarı: kaydedilen son saniyeler yakından ve ağır çekimde oynar */
    S.kesit = (a, b) => bant.filter(k => k.s >= a && k.s <= b);
    /* Oyunun ortasında izlenen tekrar: oyuncular ve top bittiğinde tam bıraktıkları yere döner */
    S.anTekrar = async B => { const P = [...O.values()].map(p => [p, { ...p }]), t = { ...top }, a = agS; await S.tekrar(0, 0, B); for (const [p, q] of P) Object.assign(p, q); for (const k in top) if (!(k in t)) delete top[k]; Object.assign(top, t); agS = a; kamKoy(top.x, top.y); };
    S.tekrar = (a, b, B = S.kesit(a, b)) => new Promise(ok => { if (bitti || B.length < 10) return ok(); cos = 0; tek = { B, s: B[0].s, ok, yon: B[B.length - 1].top[0] > 52.5 ? 1 : -1 }; kamKoy(B[0].top[0], B[0].top[1]); });
    S.tekrarGec = () => { if (tek) tek.s = 1e9; };
    S.bitir = () => { bitti = true; if (U3) { U3.kapat(); U3 = null; } cancelAnimationFrame(raf); };

    /* ---- hareket ---- */
    const yuru = (p, gx, gy, dt, m, k, iv) => {
      let ax = (gx - p.x) * k, ay = (gy - p.y) * k; const h = Math.hypot(ax, ay); if (h > m) { ax *= m / h; ay *= m / h; }
      let dx = ax - p.vx, dy = ay - p.vy; const g = Math.hypot(dx, dy), v0 = Math.hypot(p.vx, p.vy), q = iv * dt * (v0 > 3 && dx * p.vx + dy * p.vy > 0 ? kis(1.25 - v0 * .085, .5, 1) : 1); if (g > q) { dx *= q / g; dy *= q / g; } p.vx += dx; p.vy += dy; p.x += p.vx * dt; p.y += p.vy * dt;
      const v = Math.hypot(p.vx, p.vy); p.v = (p.v || 0) + (v - (p.v || 0)) * Math.min(1, dt * 12); p.faz += p.v * dt * (1.2 + 2.2 / (p.v + 2.5));
      if (p.bakSn > 0) p.bakSn -= dt; const yn = p.bakSn > 0 ? p.bak : v > (p.kal ? 3.7 : p.ek ? 1.3 : (p.don = v > (p.don ? 2.1 : 2.9)) ? 0 : 99) ? Math.atan2(p.vy, p.vx) : Math.atan2(top.y - p.y, top.x - p.x); let f = yn - p.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); if (!(p.poz && YERDE[p.poz.tip])) { const h = p.bakSn > 0 ? 12 : kis(8.5 - v * .55, 4.2, 8.5); p.yon += kis(f * Math.min(1, dt * (p.bakSn > 0 ? 14 : 9)), -h * dt, h * dt); }
    };
    /* Topa sahip olana en yakın rakip baskı yapar, kalesiyle top arasında durur */
    const baski = (L, c, dt) => {
      if (gecSn > 0) gecSn -= dt; else gecilen = null; if (S.presYok || !c || c.i === mac.tk[c.t].ilk[0]) return pres = null; const u = p => Math.hypot(p.x - c.x, p.y - c.y); let e = null, m = 14;
      for (const p of L) if (p.t !== c.t && p !== gecilen && p.i !== mac.tk[p.t].ilk[0]) { const d = u(p); if (d < m) { m = d; e = p; } } if (!pres || pres.t === c.t || pres === gecilen || u(pres) > m + 3 || !L.includes(pres)) pres = e;
    };
    /* Topsuz oyuncular yerinde beklemez: savunan yakınındaki rakibi kalesine göre içeriden takip eder, hücumcu boşa çıkmak için gidip gelir.
       Takip edilen kişi saniyede birkaç kez yeniden seçilir, yer değiştirme küçüktür; diziliş bozulmaz */
    const canlan = (L, dt) => {
      const ht = top.kim ? top.kim.t : top.son; markS -= dt; const yeni = markS <= 0; if (yeni) markS = .35;
      if (yeni && ht != null) paylas(L, ht);
      for (const p of L) { let ox = 0, oy = 0; const u = Math.hypot(p.hx - top.x, p.hy - top.y);
        if (!p.ek && !kalMi(p) && u < 45 && top.mod !== 'dur') {
          if (ht != null && p.t !== ht) { const q = p.mrk; if (q) { const kx = p.t ? 105 : 0, a = Math.atan2(34 - q.y, kx - q.x), d = 1.7 + Math.min(3, u * .06); ox = kis((q.x + Math.cos(a) * d - p.hx) * .7, -7, 7); oy = kis((q.y + Math.sin(a) * d - p.hy) * .7, -7, 7); }
            else if (p.kdm) { ox = kis((p.kdm[0] - p.hx) * .75, -8, 8); oy = kis((p.kdm[1] - p.hy) * .75, -8, 8); } }
          else if (ht === p.t) { p.mrk = null; const s = p.i * 2.4 + p.t, g = kis(1.4 - u / 45, .4, 1) * 2.6; ox = Math.sin(saat * .9 + s) * g; oy = Math.cos(saat * .7 + s * 1.7) * g; } }
        const e = Math.min(1, dt * 2.2); p.ox = (p.ox || 0) + (ox - (p.ox || 0)) * e; p.oy = (p.oy || 0) + (oy - (p.oy || 0)) * e; }
    };
    let markS = 0;
    /* Savunmada iş bölümü: her rakibi tek kişi tutar, kaleye en yakın rakip önce. Boşta kalanın ilki topla kale arasında kademeye girer, ikincisi topa en yakın pas yolunu kapatır */
    const paylas = (L, ht) => {
      const D = L.filter(p => p.t !== ht && !kalMi(p)), H = L.filter(p => p.t === ht && p !== top.kim && !kalMi(p)), kx = ht ? 0 : 105; for (const p of D) p.mrk = p.kdm = null; const bos = new Set(D.filter(p => p !== pres && !p.ek));
      H.sort((a, b) => Math.hypot(a.x - kx, a.y - 34) - Math.hypot(b.x - kx, b.y - 34)); const acik = [];
      for (const q of H) { let e = null, m = 11; for (const p of bos) { const d = Math.hypot(q.x - p.hx, q.y - p.hy) - (p.once === q ? 1.5 : 0); if (d < m) { m = d; e = p; } } if (e) { e.mrk = e.once = q; bos.delete(e); } else acik.push(q); }
      const uz = (p, x, y) => Math.hypot(p.hx - x, p.hy - y), yak = (x, y) => [...bos].sort((a, b) => uz(a, x, y) - uz(b, x, y))[0], ver = (x, y) => { const p = yak(x, y); if (p && uz(p, x, y) < 16) { p.kdm = [x, y]; bos.delete(p); } };
      const m = Math.hypot(kx - top.x, 34 - top.y) || 1; if (m > 12) ver(top.x + (kx - top.x) / m * 7, top.y + (34 - top.y) / m * 7);
      const q = acik.sort((a, b) => Math.hypot(a.x - top.x, a.y - top.y) - Math.hypot(b.x - top.x, b.y - top.y))[0]; if (q) ver(top.x + (q.x - top.x) * .6, top.y + (q.y - top.y) * .6);
    };
    /* Savunanın aklı: sahipsiz topa en yakınlar koşar, yanından geçen pasa uzanır, dibindeki topa ayak sokar, kaleye yakınken ikinci adam da kapanır.
       Kendi görevi olan (p.ek) ve yerdeki oyuncuya karışmaz. Kimin topu kazandığını motor bilir; burada herkes elinden geleni yapar */
    const tepki = (L, c) => {
      const ht = c ? c.t : top.kim ? top.kim.t : top.son, bos = top.mod === 'kay', uc = top.mod === 'uc'; for (const p of L) p.te = null; if (ht == null || S.presYok || cos > 0 || top.mod === 'dur' || top.mod === 'el' || top.x < 0 || top.x > 105 || top.y < 0 || top.y > 68) return;
      const ben = p => !p.ek && !kalMi(p) && !(p.poz && YERDE[p.poz.tip]), uz = p => Math.hypot(p.x - top.x, p.y - top.y);
      if (bos && top.z < 1.2) for (const t of [0, 1]) { let e = null, m = 15; for (const p of L) if (p.t === t && p !== top.al && ben(p)) { const d = uz(p); if (d < m) { m = d; e = p; } } if (e) { const k = kis(m / 8, 0, 1.2); e.te = { x: top.x + top.vx * k, y: top.y + top.vy * k, v: 8 }; if (t !== ht && m < 1.5 && !(e.mdh > saat)) dokun(e, top.al); } }
      if (uc && top.kim && top.z1 < 1) for (const p of L) if (p.t !== ht && ben(p)) {   // pasın yoluna çıkar ya da alıcının dibine girer
        const w = Math.min(1, top.t), kal = (1 - w) * top.sn, dx = top.hx - top.x, dy = top.hy - top.y, m2 = dx * dx + dy * dy || 1, il = kis(((p.x - top.x) * dx + (p.y - top.y) * dy) / m2, 0, 1), x = top.x + dx * il, y = top.y + dy * il, d = Math.hypot(p.x - x, p.y - y); if (d > 5 || d > 2 + kal * 7) continue;
        p.te = { x, y, v: 7.8 }; if (uz(p) < 1.8 && top.z < 1.6 && !(p.mdh > saat)) dokun(p, null); }
      if (c && !kalMi(c)) { const kx = c.t ? 0 : 105, tehl = Math.hypot(c.x - kx, c.y - 34) < 34; let iki = null, m = 11;
        for (const p of L) if (p.t !== c.t && ben(p)) { const d = uz(p); if (d < 1.75 && p !== gecilen && !(p.mdh > saat) && (tehl || p === pres)) { dokun(p, null); if (p === pres) S.gec(); continue; } if (tehl && p !== pres && p !== gecilen && d < m) { m = d; iki = p; } }
        if (iki) { const a = Math.atan2(34 - c.y, kx - c.x); iki.te = { x: c.x + Math.cos(a) * 3.2 + c.vx * .3, y: c.y + Math.sin(a) * 3.2 + c.vy * .3, v: 7.4 }; } }
    };
    /* Müdahale denemesi: ayak uzatır ya da kayar; sahipsiz topta değerse top hücumcunun önüne düşer */
    const dokun = (p, al) => { const kay = Math.random() < .28; p.mdh = saat + (kay ? 2.6 : 1.5); p.poz = { tip: kay ? 'kayma' : 'pas', t: 0, sn: kay ? 1 : .6, yon: 1, vt: kay ? undefined : .14 }; p.yon = p.bak = Math.atan2(top.y - p.y, top.x - p.x); p.bakSn = .35; if (al && !top.bek) { const m = Math.hypot(al.x - top.x, al.y - top.y) || 1; top.vx = (al.x - top.x) / m * 4.5; top.vy = (al.y - top.y) / m * 4.5; } };
    const adimla = dt => {
      saat += dt; cos = Math.max(0, cos - dt); agS = Math.max(0, agS - dt * .8); if (kart && (kart.sn -= dt) <= 0) kart = null; const L = saha(), c = top.mod === 'tasi' ? top.kim : null; baski(L, c, dt); canlan(L, dt); tepki(L, c);
      for (const p of L) {
        if (p.poz && (p.poz.t += dt / p.poz.sn) >= 1) p.poz = null; const z = p.poz, yat = z && YERDE[z.tip];
        if (yat && z.kt != null) { const e = kis(z.t * z.sn / z.vt, 0, 1), q = e * e * (3 - 2 * e) * .9 + kis((z.t * z.sn - z.vt) / .35, 0, 1) * .1, d = q - z.kt; z.kt = q; p.x += z.kx * d; p.y += z.ky * d; p.vx = p.vy = 0; p.v *= .8; continue; }
        if (yat) { yuru(p, p.x + Math.cos(p.yon) * 3, p.y + Math.sin(p.yon) * 3, dt, (z.tip === 'ucankafa' || z.tip === 'kayma') && z.t < .45 ? 4.5 : .01, 3, 16); continue; }
        if (p.te && !p.ek) { yuru(p, p.te.x, p.te.y, dt, p.te.v, 3.2, 13); continue; }
        if (p === pres && !p.ek) { const kx = p.t ? 105 : 0, a = Math.atan2(34 - c.y, kx - c.x), d = Math.hypot(kx - c.x, 34 - c.y) < 34 ? 1.15 : 1.6; yuru(p, c.x + Math.cos(a) * d + c.vx * .25, c.y + Math.sin(a) * d + c.vy * .25, dt, 7.4, 3, 12); continue; }
        p.kal = false; if (!p.ek && kalMi(p)) {   // kaleci topla kale arasındaki açıyı kapatır, top yaklaştıkça çizgiye çekilir
          const kx = p.t ? 105 : 0, ux = top.x - kx, uy = top.y - 34, m = Math.hypot(ux, uy); if (m < 46 && top.kim !== p) { p.kal = true; const bi = S.bire === p.t, of = bi ? kis(m * .42, 1, 7.5) : kis((m - 4) * .11, .5, 3.4), gx = kis(kx + ux / m * of, .4, 104.6), gy = 34 + uy / m * of * 1.15, d = Math.hypot(gx - p.x, gy - p.y); yuru(p, gx, gy, dt, d < .12 ? .01 : kis(.4 + d * 1.5, 0, bi ? 6.8 : 5.5), 2.6, 9); continue; } }
        const s = p.i * 1.9 + p.t * 3, w = p.ek ? 0 : 1, gx = p.hx + (Math.sin(saat * .5 + s) * .9 + (p.ox || 0)) * w, gy = p.hy + (Math.cos(saat * .42 + s * 1.3) * .9 + (p.oy || 0)) * w, d = Math.hypot(gx - p.x, gy - p.y);
        yuru(p, gx, gy, dt, z && z.tip === 'vur' && z.t * z.sn < z.vt + .16 ? 4.3 : p.ek || kis(.7 + d * .62, 0, 7.2), p.ek ? 3.4 : 1.5, p.ek ? 14 : 6.2);
      }
      { const yx = top.x + (top.x > 52 ? -9 : 9), yy = top.y + (top.y > 34 ? -10 : 10), d = Math.hypot(yx - HK.x, yy - HK.y); yuru(HK, yx, yy, dt, kis(d * .55 - .8, 0, 6.8), 1.4, 7); }
      for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = L[a], q = L[b], dx = q.x - p.x, dy = q.y - p.y; const R = p === pres || q === pres || p.te || q.te || top.kim === p || top.kim === q || p.poz || q.poz ? 1.3 : 2.5; if (dx > R || dx < -R || dy > R || dy < -R) continue; const d = Math.hypot(dx, dy); if (d < R && d > .001) { const i = d < 1.3 ? (1.3 - d) / d * .5 * Math.min(1, dt * 8) : (R - d) / d * .5 * Math.min(1, dt * 2.4); p.x -= dx * i; p.y -= dy * i; q.x += dx * i; q.y += dy * i; } }
      if (top.yeni) { const n = top.yeni; n.t += dt; if (n.t > .22 && !n.ok) { n.ok = 1; S.koy(n.x, n.y); } top.gor = n.t < .22 ? 1 - n.t / .22 : Math.min(1, (n.t - .22) / .22); if (n.t > .44) { top.yeni = null; top.gor = 1; } }
      const ox = top.x, oy = top.y; if (top.bek && (top.bek.gec -= dt) <= 0) firlat();
      if (top.mod === 'uc') { top.t += dt / Math.max(.05, top.sn); const w = Math.min(1, top.t); if (top.kim) { const hv = top.z1 > 1 ? .1 : 1, e = Math.min(1, dt * (4 + 40 * Math.max(0, w - .5))); let tx = top.hx + (top.kim.x + Math.cos(top.kim.yon) * .6 * hv - top.hx) * e, ty = top.hy + (top.kim.y + Math.sin(top.kim.yon) * .6 * hv - top.hy) * e;
          if (top.z1 <= 1) { const dx = tx - top.x0, dy = ty - top.y0, il = kis(dx * top.ux + dy * top.uy, top.um * .85, top.um * 1.18), yn = kis(dy * top.ux - dx * top.uy, -.022 * top.um, .022 * top.um); tx = top.x0 + top.ux * il - top.uy * yn; ty = top.y0 + top.uy * il + top.ux * yn; } top.hx = tx; top.hy = ty; }   // yerden pas düz gider, oyuncu topa gelir
        const q = w * (1 + top.ay) - top.ay * w * w; top.x = top.x0 + (top.hx - top.x0) * q; top.y = top.y0 + (top.hy - top.y0) * q; if (top.fal) { const m = Math.hypot(top.hx - top.x0, top.hy - top.y0) || 1, f = top.fal * 4 * w * (1 - w) / m; top.x -= (top.hy - top.y0) * f; top.y += (top.hx - top.x0) * f; } top.z = top.z0 + (top.z1 - top.z0) * w + top.yay * 4 * w * (1 - w);
        if (w >= 1) { const uzk = top.kim ? Math.hypot(top.kim.x - top.x, top.kim.y - top.y) : 0; if (top.kim && top.z1 < 1 && uzk > 1.7) { top.mod = 'kay'; top.al = top.kim; top.alS = 0; const v = kis(top.um / top.sn * .3, 1.5, 5); top.vx = top.ux * v; top.vy = top.uy * v; } else if (top.kim && (top.z1 < 1 || kalMi(top.kim))) { top.mod = 'tasi'; top.tuttu = kalMi(top.kim) && top.son != null && top.son !== top.kim.t; } else { top.mod = 'kay'; top.vx = (top.hx - top.x0) / top.sn * top.kay; top.vy = (top.hy - top.y0) / top.sn * top.kay; } } }
      else if (top.mod === 'el') { const p = top.kim, z = p.poz && p.poz.tip === 'tac' ? p.poz.t * p.poz.sn : 0, g = z < .3 ? -.22 * z / .3 : -.22 + .5 * Math.min(1, (z - .3) / .15), h = p.poz && p.poz.tip === 'tac' ? 2.02 : 1.05, e = Math.min(1, dt * 12); top.x = p.x + Math.cos(p.yon) * (h > 2 ? g + .1 : .36); top.y = p.y + Math.sin(p.yon) * (h > 2 ? g + .1 : .36); top.z += (h - top.z) * e; }
      else if (top.mod === 'kay') { top.x += top.vx * dt; top.y += top.vy * dt; const s = Math.exp(-dt * (mac.hava && mac.hava.yag ? 1.35 : 1.9)); top.vx *= s; top.vy *= s; top.z = Math.max(0, top.z - dt * 5); if (top.al) { const p = top.al; top.alS += dt; p.hx = top.x + top.vx * .25; p.hy = top.y + top.vy * .25; p.ek = 8; if (Math.hypot(p.x - top.x, p.y - top.y) < 1.15 || top.alS > 4) { top.al = null; top.mod = 'tasi'; top.kim = p; top.tuttu = kalMi(p) && top.son != null && top.son !== p.t; } } }
      else if (top.mod === 'tasi') { const p = top.kim, el = top.tuttu, e = 1 - Math.exp(-dt * 13), u = top.bek ? .55 : .5 + (.5 + .5 * Math.sin(p.faz)) * .17 * (p.v || 0); top.x += (p.x + Math.cos(p.yon) * u - top.x) * e + p.vx * dt * .55; top.y += (p.y + Math.sin(p.yon) * u - top.y) * e + p.vy * dt * .55; top.z += ((el ? 1.15 : 0) - top.z) * Math.min(1, dt * 7); }
      else top.z = Math.max(0, top.z - dt * 5);
      { if (top.mk) { top.mt -= dt; if (top.mt < -.12) top.mk = null; } const tt = top.mod === 'tasi' && top.tuttu; top.el = tt ? top.kim : top.mk; top.eg = tt ? Math.min(1, (top.eg || 0) + dt * 9) : top.mk ? kis(1 - Math.abs(top.mt) / .13, 0, 1) : 0; }
      top.don += Math.hypot(top.x - ox, top.y - oy) * 3; top.hizx = (top.x - ox) / dt; top.hizy = (top.y - oy) / dt;
      if (S.canli && saat - bantK > .024) { bantK = saat; bant.push({ s: saat, L: L.map(p => [p, p.x, p.y, p.yon, p.faz, p.v, p.poz && { ...p.poz }]), top: [top.x, top.y, top.z, top.don], ag: agS }); if (bant.length > 420) bant.splice(0, 60); }
    };
    /* Tekrarın bir karesi: iki kayıt arasında ara değer alınır */
    const tekrarAdim = dt => {
      const T = tek; T.s += dt * .5; const B = T.B, n = B.findIndex(k => k.s > T.s); if (n < 0) { tek = null; T.ok(); return; } const a = B[Math.max(0, n - 1)], b = B[n], w = a === b ? 0 : (T.s - a.s) / (b.s - a.s), ar = (p, q) => p + (q - p) * w;
      b.L.forEach((q, i) => { const o = a.L[i] && a.L[i][0] === q[0] ? a.L[i] : q, p = q[0]; p.x = ar(o[1], q[1]); p.y = ar(o[2], q[2]); p.yon = q[3]; p.faz = ar(o[4], q[4]); p.v = q[5]; p.poz = q[6] && { ...q[6], t: o[6] && o[6].tip === q[6].tip && o[6].t < q[6].t ? ar(o[6].t, q[6].t) : q[6].t }; }); top.x = ar(a.top[0], b.top[0]); top.y = ar(a.top[1], b.top[1]); top.z = ar(a.top[2], b.top[2]); top.don = b.top[3]; agS = b.ag; top.mod = 'dur'; top.eg = 0; top.hizx = top.hizy = 0;
    };

    /* Devrelerde kaleler değişir (S.ters). Hareket hep aynı yöne hesaplanır, yalnızca çizilirken bütün saha yarım tur döner */
    const kamKoy = (x, y) => { kam.x = S.ters ? 105 - x : x; kam.y = S.ters ? 68 - y : y; };
    const cevir = () => { for (const p of [...O.values(), HK]) { p.x = 105 - p.x; p.y = 68 - p.y; p.vx = -p.vx; p.vy = -p.vy; p.yon += p.yon > 0 ? -Math.PI : Math.PI; } top.x = 105 - top.x; top.y = 68 - top.y; top.hizx = -(top.hizx || 0); top.hizy = -(top.hizy || 0); agY = 68 - agY; if (tek) tek.yon = -tek.yon; };
    const ciz = is => { if (!S.ters) return is(); cevir(); try { is(); } finally { cevir(); } };
    S.degis = () => { S.ters = !S.ters; kamKoy(top.x, top.y); };

    /* ---- çizim: toplar ---- */
    const boyut = () => { const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2); if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); fon = null; } cx.setTransform(r, 0, 0, r, 0, 0); return [w, h, r]; };
    const CIZGI = [[0, 0, 100, 100], [0, 20.4, 15.7, 79.6], [84.3, 20.4, 100, 79.6], [0, 36.5, 5.2, 63.5], [94.8, 36.5, 100, 63.5]];
    const toplar = () => {
      const [w, h, r] = boyut(), mx = w * .035, my = h * .045, X = v => mx + v / 105 * (w - 2 * mx), Y = v => my + v / 68 * (h - 2 * my);
      if (!fon) { fon = document.createElement('canvas'); fon.width = cv.width; fon.height = cv.height; const c = fon.getContext('2d'); c.scale(r, r); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#2b7143' : '#2f7a48'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); }
        c.strokeStyle = '#ffffff70'; c.lineWidth = Math.max(1, w / 520); for (const [a, b, d, f] of [...CIZGI, [-1.8, 44.6, 0, 55.4], [100, 44.6, 101.8, 55.4]]) c.strokeRect(X(a * SX), Y(b * SY), X(d * SX) - X(a * SX), Y(f * SY) - Y(b * SY)); c.beginPath(); c.moveTo(X(52.5), Y(0)); c.lineTo(X(52.5), Y(68)); c.moveTo(X(52.5) + (w - 2 * mx) * .087, Y(34)); c.arc(X(52.5), Y(34), (w - 2 * mx) * .087, 0, 7); c.stroke(); const hv = mac.hava || {}; if (hv.gece || hv.yag) { c.fillStyle = hv.gece ? '#04102a59' : '#1c2a3a40'; c.fillRect(0, 0, w, h); if (hv.gece) for (const [a, b] of [[0, 0], [w, 0], [0, h], [w, h]]) { const g = c.createRadialGradient(a, b, 0, a, b, w * .5); g.addColorStop(0, '#fff6d83d'); g.addColorStop(1, '#fff6d800'); c.fillStyle = g; c.fillRect(0, 0, w, h); } } }
      cx.drawImage(fon, 0, 0, w, h); const R = Math.max(8, w / 62); cx.textAlign = 'center'; cx.textBaseline = 'middle'; let ak = null;
      /* Üst üste binen toplar birbirini iter: isimler ve numaralar okunur kalır, topu taşıyan yerinden oynamaz */
      const TP = []; mac.tk.forEach((T, t) => T.ilk.forEach(i => { if (i < 0) return; const p = al(t, i); TP.push({ p, x: X(p.x), y: Y(p.y), a: 0, b: 0, s: top.kim === p ? 0 : 1 }); }));
      for (let k = 0; k < 3; k++) for (let i = 0; i < TP.length; i++) for (let j = i + 1; j < TP.length; j++) { const A = TP[i], B = TP[j], dx = B.x + B.a - A.x - A.a, dy = B.y + B.b - A.y - A.b, m = Math.hypot(dx, dy) || .01, g = R * 1.9 - m, s = A.s + B.s; if (g <= 0 || !s) continue; const ux = m > .02 ? dx / m : 1, uy = m > .02 ? dy / m : 0; A.a -= ux * g * A.s / s; A.b -= uy * g * A.s / s; B.a += ux * g * B.s / s; B.b += uy * g * B.s / s; }
      for (const q of TP) { q.p.ka = (q.p.ka || 0) + (q.a - (q.p.ka || 0)) * .18; q.p.kb = (q.p.kb || 0) + (q.b - (q.p.kb || 0)) * .18; }
      mac.tk.forEach((T, t) => T.ilk.forEach((i, n) => { if (i < 0) return; const o = T.L[i], p = al(t, i), x = X(p.x) + p.ka, y = Y(p.y) + p.kb, rn = n ? T.renk : KL[t]; cx.beginPath(); cx.arc(x, y + 1.5, R, 0, 7); cx.fillStyle = '#0005'; cx.fill(); cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.fillStyle = rn; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#0009'; cx.stroke(); cx.fillStyle = ustyazi(rn); cx.font = `700 ${R * 1.05}px ${YZ}`; cx.fillText(o.no, x, y + .5); if (mac.akt === o) ak = [o, x, y + R + 17 > h ? y - R - 9 : y + R + 9]; if (kart && kart.p === p) kartCiz(x + R, y - R * 2, R); }));
      if (tms) { tms.t += .045 * Math.max(1, S.hiz * .5); if (tms.t >= 1) tms = null; else { cx.beginPath(); cx.arc(X(S.ters ? 105 - tms.x : tms.x), Y(S.ters ? 68 - tms.y : tms.y), R * (.7 + tms.t * 1.7), 0, 7); cx.lineWidth = 3 * (1 - tms.t) + .5; cx.strokeStyle = `rgba(255,255,255,${.9 * (1 - tms.t)})`; cx.stroke(); } }   // el, direk ya da gövde teması
      if (ak) ad(ak[0].kisa, ak[1], ak[2], w); const tk = top.mod === 'tasi'; top.kn = (top.kn ?? 0) + ((tk ? 1 : 0) - (top.kn ?? 0)) * .2; let bx = X(top.x), by = Y(top.y); if (top.kim && top.kn > .02) { const p = top.kim, q = top.kn, r2 = R + 3; bx += (X(p.x) + Math.cos(p.yon) * r2 - bx) * q; by += (Y(p.y) + Math.sin(p.yon) * r2 - by) * q; }
      cx.globalAlpha = top.gor ?? 1; const br = Math.max(3.6, w / 190), yk = top.z * w / 260; { const V = Math.hypot(top.hizx || 0, top.hizy || 0), I = top.iz ||= []; if (top.yeni || I.length && Math.hypot(I[I.length - 1][0] - bx, I[I.length - 1][1] - (by - yk)) > w * .12) I.length = 0; I.push([bx, by - yk]); while (I.length > (V > 9 ? 13 : 1)) I.shift(); if (I.length > 2) { cx.lineCap = 'round'; for (let n = 1; n < I.length; n++) { cx.beginPath(); cx.moveTo(...I[n - 1]); cx.lineTo(...I[n]); cx.lineWidth = br * 1.7 * n / I.length; cx.strokeStyle = `rgba(255,255,255,${.42 * n / I.length})`; cx.stroke(); } } cx.beginPath(); cx.arc(bx, by - yk, br * 1.55, 0, 7); cx.fillStyle = '#ffe98a45'; cx.fill(); } cx.beginPath(); cx.ellipse(bx + yk * .6, by + 2, br, br * .7, 0, 0, 7); cx.fillStyle = '#0006'; cx.fill(); cx.beginPath(); cx.arc(bx, by - yk, br * (1 + top.z * .05), 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.lineWidth = 1; cx.strokeStyle = '#111'; cx.stroke(); cx.globalAlpha = 1;
      if (mac.hava && mac.hava.yag) { cx.strokeStyle = '#cfe0f540'; cx.lineWidth = 1; cx.beginPath(); for (let i = 0; i < 45; i++) { const a = (i * 137.5 + saat * 60) % (w + 40) - 20, b = (i * 71.3 + saat * (620 + i % 7 * 40)) % (h + 30) - 15; cx.moveTo(a, b); cx.lineTo(a + 2, b + 13); } cx.stroke(); }
      perdeCiz(w, h);
    };
    const perdeCiz = (w, h) => { if (!perde) return; const e = v => v * v * (3 - 2 * v), t = perde.t, g = w * 1.7, e_ = h * .35, x = w + e_ - e(kis(t, 0, 1)) * (w + g + 2 * e_), P_ = (a, b, r) => { cx.beginPath(); cx.moveTo(a + e_, 0); cx.lineTo(b + e_, 0); cx.lineTo(b - e_ * .2, h); cx.lineTo(a - e_ * .2, h); cx.closePath(); cx.fillStyle = r; cx.fill(); }; P_(x, x + g, '#0b1322'); P_(x, x + w * .045, perde.renk); P_(x + g - w * .045, x + g, perde.renk); if (perde.yazi) { cx.font = `700 ${Math.max(22, w / 13)}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText(perde.yazi, x + g / 2, h / 2); } };
    const ad = (s, x, y, w) => { cx.font = `600 ${Math.max(12, w / 58)}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.strokeStyle = '#000b'; const yg = cx.measureText(s).width / 2 + 4, nx = kis(x, yg, w - yg); cx.strokeText(s, nx, y); cx.fillStyle = '#fff'; cx.fillText(s, nx, y); };
    const kartCiz = (x, y, b) => { cx.fillStyle = kart.renk === 'k' ? '#e02b2b' : '#ffd22e'; cx.strokeStyle = '#0008'; cx.lineWidth = 1; cx.fillRect(x, y, b * .8, b * 1.15); cx.strokeRect(x, y, b * .8, b * 1.15); };

    /* ---- çizim: canlı. Yayın kamerası gibi yandan ve yukarıdan bakar, topu izler ---- */
    const seyirci = () => { const c = document.createElement('canvas'); c.width = 1100; c.height = 120; const g = c.getContext('2d'); g.fillStyle = '#0c1420'; g.fillRect(0, 0, 1100, 120); let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647;
      for (let s = 0; s < 12; s++) for (let i = 0; i < 158; i++) { const a = r(); if (a < .06) continue; const x = i * 7 + (s % 2) * 3.5, y = 6 + s * 9.6; g.fillStyle = karart(a < .6 ? mac.tk[0].renk : a < .74 ? mac.tk[1].renk : ['#8d97a8', '#56627f', '#c9cdd6', '#3b4560'][i % 4], .45 + r() * .35); g.fillRect(x - 2.4, y + 2.5, 5, 6); g.fillStyle = ['#a77d62', '#8c674f', '#b98f74'][i % 3]; g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } return c; };
    const canliCiz = dt => {
      const [w, h] = boyut(), V = w < 560 ? 31 : 40, o_ = cos && izle || top, ls = o_ === top && !tek ? .38 : 0, bkx = o_.x + kis((top.hizx || 0) * ls, -7, 7), bky = o_.y + kis((top.hizy || 0) * ls, -4, 4), hv = V * (tek ? .56 : o_ !== top ? .62 : kis(1.02 - Math.max(0, Math.abs(top.x - 52.5) - 22) * .008, .8, 1)); if (!kam.v) kam.v = V; const e = 1 - Math.exp(-dt * 2.3); kam.v += (hv - kam.v) * e * .6; const uy = h / w * kam.v / 2 / SA;
      kam.x += (kis(bkx, kam.v * .40, 105 - kam.v * .40) - kam.x) * e; kam.y += (kis(bky - 2, uy - 11, Math.max(uy - 11, 70 - uy)) - kam.y) * e;
      const f = w * UZAK / kam.v, KY = kam.y + UZAK * CA, KH = UZAK * SA, D = (y, z) => (KY - y) * CA + (KH - z) * SA, U = (y, z) => (KY - y) * SA - (KH - z) * CA;
      const P = (x, y, z = 0) => { const d = Math.max(4, D(y, z)); return [w / 2 + f * (x - kam.x) / d, h / 2 - f * U(y, z) / d, f / d]; };
      const yol = (L, kapa) => { cx.beginPath(); L.forEach((n, i) => { const q = P(n[0], n[1], n[2] || 0); i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); }); if (kapa) cx.closePath(); };
      cx.lineCap = 'butt'; cx.lineJoin = 'round'; cx.fillStyle = '#0a1410'; cx.fillRect(0, 0, w, h);
      // tribün ve reklam panosu
      tribun ||= seyirci(); { const a = P(-32, -9, .8), b = P(137, -9, .8), u = P(-32, -9, 15), zp = cos ? Math.abs(Math.sin(saat * 11)) * .35 * a[2] : 0; cx.drawImage(tribun, a[0], u[1] - zp, b[0] - a[0], a[1] - u[1]); }
      cx.fillStyle = '#24583a'; yol([[-5, -5], [110, -5], [110, 73], [-5, 73]], 1); cx.fill();
      for (let i = 0; i < 14; i++) { const a = i * 7.5; if (Math.abs(a + 3.75 - kam.x) > kam.v) continue; cx.fillStyle = i % 2 ? '#2a6c3b' : '#33803f'; yol([[a, 0], [a + 7.55, 0], [a + 7.55, 68], [a, 68]], 1); cx.fill(); }
      { const a = P(-5, -5.5, 0), b = P(110, -5.5, 1.1); cx.fillStyle = '#101b33'; cx.fillRect(a[0], b[1], b[0] - a[0], a[1] - b[1]); const by = (a[1] - b[1]) * .72; if (by > 5) { cx.font = `700 ${by}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; for (let i = 0; i < 6; i++) { const q = P(5 + i * 19, -5.5, .52); if (q[0] < -120 || q[0] > w + 120) continue; cx.fillStyle = i % 2 ? '#fff' : '#ffd84d'; cx.fillText(i % 2 ? 'FOOTBALL SIMULATOR' : 'LEGEND', q[0], q[1]); } } }
      for (const x of [-5, 110]) { cx.fillStyle = '#101b33'; yol([[x, -5.5, 0], [x, -5.5, 1.1], [x, 73, 1.1], [x, 73, 0]], 1); cx.fill(); }
      // çim dokusu: enine biçme izleri ve seyrek otlar
      for (let i = 0; i < 9; i += 2) { cx.fillStyle = '#ffffff09'; yol([[0, i * 7.56], [105, i * 7.56], [105, i * 7.56 + 7.56], [0, i * 7.56 + 7.56]], 1); cx.fill(); }
      cx.lineWidth = 1; for (const [r2, k0] of [['#0f3d1c66', 0], ['#8fce7a3d', 1]]) { cx.strokeStyle = r2; cx.beginPath(); for (let i = k0; i < OT.length; i += 2) { const o = OT[i]; if (Math.abs(o[0] - kam.x) > kam.v * .62) continue; const q = P(o[0], o[1]); if (q[1] > h + 4 || q[1] < 0) continue; cx.moveTo(q[0], q[1]); cx.lineTo(q[0] + o[2] * q[2] * .12, q[1] - q[2] * .13); } cx.stroke(); }
      // çizgiler
      cx.strokeStyle = '#ffffffb0'; cx.lineWidth = Math.max(1, f / UZAK * .13); for (const [a, b, c, d] of CIZGI) { yol([[a * SX, b * SY], [c * SX, b * SY], [c * SX, d * SY], [a * SX, d * SY]], 1); cx.stroke(); } yol([[52.5, 0], [52.5, 68]]); cx.stroke();
      const yay = (x, r, a, b) => { const L = []; for (let i = 0; i <= 28; i++) { const t = a + (b - a) * i / 28; L.push([x + Math.cos(t) * r, 34 + Math.sin(t) * r]); } yol(L); cx.stroke(); }; yay(52.5, 9.15, 0, 6.2832); yay(11, 9.15, -.93, .93); yay(94, 9.15, Math.PI - .93, Math.PI + .93);
      cx.fillStyle = '#ffffffb0'; for (const x of [11, 52.5, 94]) { const q = P(x, 34); cx.beginPath(); cx.ellipse(q[0], q[1], q[2] * .14, q[2] * .07, 0, 0, 7); cx.fill(); }
      const kale = x => { const s = x ? 1 : -1, a = 30.2, b = 37.8, g = 2.9, d = x + s * 2.1; if (Math.abs(x - kam.x) > kam.v) return; const vr = agS > 0 && (top.x > 52) === !!x ? agS : 0, B_ = (y, z) => d + s * vr * (1.1 + .35 * Math.sin(saat * 22)) * Math.exp(-(((y - agY) / 1.7) ** 2)) * Math.exp(-(((z - 1) / 1.3) ** 2)); cx.strokeStyle = '#ffffff55'; cx.lineWidth = 1; for (let i = 0; i <= 14; i++) { const y = a + (b - a) * i / 14; yol([[x, y, g], [B_(y, 2.2), y, g * .75], [B_(y, 1.6), y, 1.6], [B_(y, 1), y, 1], [B_(y, .5), y, .5], [d, y, 0]]); cx.stroke(); } for (let i = 1; i < 8; i++) { const z = g * .75 * i / 7, L = [[x, a, z], [d, a, z]]; for (let j = 1; j < 12; j++) { const y = a + (b - a) * j / 12; L.push([B_(y, z), y, z]); } L.push([d, b, z], [x, b, z]); yol(L); cx.stroke(); } cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(2, f / UZAK * .2); cx.lineCap = 'round'; yol([[x, a, 0], [x, a, g], [x, b, g], [x, b, 0]]); cx.stroke(); cx.lineCap = 'butt'; }; kale(0); kale(105);
      // oyuncular: uzaktakinden yakındakine
      const L = saha().map(p => [p.y, p]); if (!tek) L.push([HK.y, HK]); L.push([top.y - (top.mod === 'tasi' ? -Math.sin(top.kim.yon) * .1 : 0), null]); L.sort((a, b) => a[0] - b[0]); const BY = 1.8; let ak = null;
      cx.fillStyle = '#00000033'; for (const [, p] of L) if (p) { const q = P(p.x, p.y); for (const yn of [-1, 1]) { cx.beginPath(); cx.ellipse(q[0] + yn * q[2] * .62, q[1] - q[2] * .1, q[2] * .85, q[2] * .17, yn * -.12, 0, 7); cx.fill(); } }
      for (const [, p] of L) { if (!p) { topCiz(P); continue; } const q = P(p.x, p.y); if (q[0] < -60 || q[0] > w + 60 || q[1] < -20 || q[1] > h + 110) continue; if (p === HK) { adam(p, q[0], q[1], q[2] * BY, '#1b1d24', ''); continue; } const T = mac.tk[p.t], o = T.L[p.i]; adam(p, q[0], q[1], q[2] * BY, p.i === T.ilk[0] ? KL[p.t] : T.renk, o.no); if (mac.akt === o) ak = [o, q[0], q[1] + 11, q[1] - q[2] * BY * 1.95]; if (kart && kart.p === p) kartCiz(q[0] - q[2] * .4, q[1] - q[2] * BY * 2.6, q[2] * 1.1); }
      if (ak) { cx.fillStyle = '#ffd84d'; cx.beginPath(); cx.moveTo(ak[1], ak[3] + 5); cx.lineTo(ak[1] - 5, ak[3] - 3); cx.lineTo(ak[1] + 5, ak[3] - 3); cx.fill(); ad(ak[0].kisa, ak[1], ak[2], w); }
      if (!isik || isik.w !== w || isik.h !== h) { const g = cx.createRadialGradient(w / 2, h * .5, h * .3, w / 2, h * .5, Math.max(w, h) * .78); g.addColorStop(0, '#fff8dc12'); g.addColorStop(.55, '#00000000'); g.addColorStop(1, '#02081480'); isik = { w, h, g }; } cx.fillStyle = isik.g; cx.fillRect(0, 0, w, h);
      if (tek) tekrarYazi(w, h);
      perdeCiz(w, h);
    };
    /* Üç boyutlu görünüm: futbolcular ayrı tuvale çizilir, yazılar ve geçiş bandı bu tuvalde üstte durur */
    const uAc = () => { if (u3 !== 'yok' || typeof document === 'undefined' || !cv.parentElement) return; u3 = 'bekle'; const sr = r => ustyazi(r) === '#fff' ? '#f4f4f2' : '#1b2233'; Promise.all([import('./uc/sahne3b.js?v=' + SURUM[0][0]), window.TENK || new Promise(k => { const x = document.createElement('script'); x.src = 'ten.js?v=' + SURUM[0][0]; x.onload = x.onerror = k; document.head.append(x); })]).then(([m]) => m.ac({ renk: mac.tk.map(T => T.renk), kaleci: KL, sort: mac.tk.map(T => sr(T.renk)), hava: mac.hava, koyu: a => !!window.TENK && TENK.has(a) })).then(u => { if (bitti) return u.kapat(); const k = document.createElement('div'); k.className = 's3'; cv.before(k); k.append(u.tuval, cv); u.tuval.hidden = !S.canli; U3 = u; u3 = 'hazir'; }).catch(h => { console.warn('Üç boyut açılamadı, çizime dönülüyor.', h); u3 = 'hata'; }); };
    const ucCiz = (dt, g) => {
      const [w, h] = boyut(); U3.boyut(w, h); cx.clearRect(0, 0, w, h); const L = saha().map(p => { const T = mac.tk[p.t], kl = p.i === T.ilk[0]; return [p, { no: T.L[p.i].no, ad: T.L[p.i].ad, yas: T.L[p.i].yas || 25, kl, hazir: kl && Math.abs(top.x - p.x) < 34, surer: !kl && top.kim === p && top.mod === 'tasi', canli: kis(1.5 - Math.hypot(p.x - top.x, p.y - top.y) / 26, 0, 1) * (top.mod === 'dur' ? .3 : 1) }]; });
      U3.ciz({ L, hakem: HK, top, izle: cos && izle || null, tek: tek ? tek.yon : 0, ag: agS, agY, cos, sut: S.sutK == null || cos ? null : (S.sutK === 1) !== S.ters ? 0 : 105 }, dt, g);
      for (const [p] of L) { const o = mac.tk[p.t].L[p.i]; if (mac.akt === o && !tek) { const a = U3.ekran(p.x, p.y, 0), b = U3.ekran(p.x, p.y, 2.15); if (a[2]) { cx.fillStyle = '#ffd84d'; cx.beginPath(); cx.moveTo(b[0], b[1] + 5); cx.lineTo(b[0] - 5, b[1] - 3); cx.lineTo(b[0] + 5, b[1] - 3); cx.fill(); if (a[1] < h && a[0] > -8 && a[0] < w + 8) ad(o.kisa, a[0], a[1] + 11, w); } } if (kart && kart.p === p) { const b = U3.ekran(p.x, p.y, 2.5), n = Math.max(12, w / 60); kartCiz(b[0] - n * .4, b[1] - n * 1.2, n); } }
      if (tek) tekrarYazi(w, h); perdeCiz(w, h);
    };
    const tekrarYazi = (w, h) => { cx.fillStyle = '#000'; cx.fillRect(0, 0, w, h * .055); cx.fillRect(0, h * .945, w, h * .055 + 1); cx.font = `700 ${Math.max(15, w / 38)}px ${YZ}`; cx.textAlign = 'left'; cx.textBaseline = 'top'; cx.fillStyle = '#ffd84d'; cx.fillText('TEKRAR', w * .03, h * .08); };
    const hazirlik = () => { const [w, h] = boyut(); cx.fillStyle = '#0b1322'; cx.fillRect(0, 0, w, h); cx.font = `600 ${Math.max(15, w / 40)}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#c9d3e6'; cx.fillText('Stat hazırlanıyor', w / 2, h / 2); };
    const topCiz = P => { const g = P(top.x, top.y), q = P(top.x, top.y, top.z * 1.15 + .2), r = Math.max(1.9, q[2] * .14); cx.fillStyle = '#00000059'; cx.beginPath(); cx.ellipse(g[0] + top.z * q[2] * .25, g[1], r * 1.05, r * .5, 0, 0, 7); cx.fill(); cx.beginPath(); cx.arc(q[0], q[1], r, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.lineWidth = 1; cx.strokeStyle = '#1118'; cx.stroke(); cx.fillStyle = '#222'; for (let i = 0; i < 3; i++) { const a = top.don + i * 2.09, z = Math.cos(a); if (z > 0) { cx.beginPath(); cx.arc(q[0] + Math.sin(a) * r * .75, q[1] + (i - 1) * r * .45, r * .27 * z, 0, 7); cx.fill(); } } };
    /* Eklemli futbolcu: kalça, diz, omuz ve dirsek üç boyutta hesaplanır, kameraya göre çizilir */
    const adam = (p, X0, Y0, B, renk, no) => {
      const v = p.v || 0, g = Math.min(1, v / 7), A = v < .4 ? .04 : .28 + g * .72, z = p.poz, t = !z ? 0 : z.vt ? (z.t * z.sn < z.vt ? z.t * z.sn / z.vt * .4 : .4 + .6 * (z.t * z.sn - z.vt) / (z.sn - z.vt)) : z.t, cy = Math.cos(p.yon), sy = Math.sin(p.yon); let yatis = 0, kalk = 0, on = 0, ters = 0, egil = .06 + g * .24, kol = null; const bc = [Math.sin(p.faz), Math.sin(p.faz + Math.PI)], dz = [Math.cos(p.faz), Math.cos(p.faz + Math.PI)], th = bc.map(s => s * A * .95 + g * .12), kn = dz.map(c => .12 + Math.max(0, c) * (v < .4 ? .05 : .35 + g * 1.25));
      if (z) { if (z.tip === 'pas') { const u = t < .4 ? t / .4 : 1, s = t < .4 ? 0 : Math.min(1, (t - .4) / .3); th[1] = -.55 * u + s * 1.15; kn[1] = .75 * u * (1 - s) + .1; th[0] = -.05; kn[0] = .2; } else if (z.tip === 'kayma') { const u = Math.min(1, t / .2), s = t > .75 ? (1 - t) / .25 : 1; ters = 1.05 * u * s; kalk = -.42 * u * s; th[1] = .35; kn[1] = .05; th[0] = .9; kn[0] = 1.5; kol = -.9; } else if (z.tip === 'uzul') { kol = 2.75; egil = .22; } else if (z.tip === 'vur') { const u = t < .35 ? t / .35 : 1, s = t < .35 ? 0 : Math.min(1, (t - .35) / .3); th[1] = -.95 * u + s * 2.1; kn[1] = 1.3 * u * (1 - s) + .1; th[0] = -.1; kn[0] = .3; egil = .02 + s * .2; } else if (z.tip.startsWith('dal') || z.tip === 'uzan') { const u = Math.min(1, t / .3), s = t > .8 ? (1 - t) / .2 : 1; yatis = z.yon * 1.45 * u * s; kalk = Math.sin(Math.min(1, t / .55) * Math.PI) * .75; kol = 2.9; th[0] = .25; th[1] = -.2; kn[0] = .7; kn[1] = .2; } else if (z.tip === 'yat') { const u = Math.min(1, t / .15), s = t > .85 ? (1 - t) / .15 : 1; on = 1.4 * u * s; kn[0] = .9; kn[1] = .4; } else if (z.tip === 'sevin') { kol = 2.55 + Math.sin(saat * 9) * .25; kalk = Math.abs(Math.sin(saat * 6)) * .22; } else if (z.tip === 'rovesata') { const u = Math.min(1, t / .32), s = t > .8 ? (1 - t) / .2 : 1, i = t < .5 ? Math.sin(t / .5 * Math.PI) * .62 : 0, v2 = kis((t - .18) / .16, 0, 1); ters = 1.62 * u * s; kalk = i - (t > .42 ? .68 * Math.min(1, (t - .42) / .12) * s : 0); th[1] = .1 + 1.5 * v2 * s; kn[1] = .9 * (1 - v2) + .05; th[0] = 1.1 * u * (1 - v2 * .7) * s; kn[0] = 1.2 * s; kol = -1.1; egil = .02; } else if (z.tip === 'vole') { const u = Math.min(1, t / .3), s = t > .7 ? (1 - t) / .3 : 1, v2 = kis((t - .22) / .16, 0, 1); yatis = -.62 * u * s; kalk = Math.sin(Math.min(1, t / .6) * Math.PI) * .14; th[1] = (-.6 * u + v2 * 2.05) * s; kn[1] = (1.3 * u * (1 - v2) + .08) * s; th[0] = .05; kn[0] = .25; kol = 1.35 * s; } else if (z.tip === 'ucankafa') { const u = Math.min(1, t / .25), s = t > .8 ? (1 - t) / .2 : 1; ters = -1.42 * u * s; kalk = t < .45 ? Math.sin(t / .45 * Math.PI) * .18 : 0; kalk -= t > .38 ? .72 * Math.min(1, (t - .38) / .12) * s : 0; th[0] = -.15; th[1] = .1; kn[0] = .5; kn[1] = .25; kol = 2.2; egil = -.1; } else if (z.tip === 'kafa') { kalk = Math.sin(t * Math.PI) * .75; kol = .9; egil = -.15 + t * .5; } }
      const J = []; let en = 9; [0, 1].forEach(k => { const l = k ? .11 : -.11, dx = Math.sin(th[k]) * .46, du = -Math.cos(th[k]) * .46, b = th[k] - kn[k], ax = dx + Math.sin(b) * .46, au = du - Math.cos(b) * .46; J[k] = [[0, l, 0], [dx, l, du], [ax, l, au], [ax + Math.cos(b) * .2, l, au + Math.sin(b) * .2 - .02]]; en = Math.min(en, au - .06); });
      const hk = -en, om = [Math.sin(egil) * .54, Math.cos(egil) * .54], cr = Math.cos(yatis), sr = Math.sin(yatis), co = Math.cos(on), so = Math.sin(on);
      const ct = Math.cos(ters), st = Math.sin(ters), N = (a, l, u) => { u += hk; if (ters) { const b = u - .95; u = .95 + a * st + b * ct; a = a * ct - b * st; } if (on) { const a2 = a * co + u * so * -1, u2 = u * co + Math.abs(a * so) * .15 + .12 * so; a = a2; u = u2; } const l2 = l * cr + u * sr, u3 = u * cr - l * sr * .3 + (yatis ? .1 : 0) + kalk; return [X0 + (a * cy - l2 * sy) * B, Y0 - u3 * B * CA + (a * sy + l2 * cy) * B * SA]; };
      const ince = B > 22, ciz = (L, k, r) => { const c = (g, x, y) => { cx.strokeStyle = g; cx.beginPath(); L.forEach((q, i) => i ? cx.lineTo(q[0] + x, q[1] + y) : cx.moveTo(q[0] + x, q[1] + y)); cx.stroke(); }; cx.lineWidth = k * B + (ince ? 1.2 : .6); c(golge(r), 0, 0); cx.lineWidth = k * B * .82; c(r, -k * B * .1, -k * B * .06); if (ince) { cx.lineWidth = k * B * .24; c(isikli(r), -k * B * .24, -k * B * .1); } };
      cx.lineCap = 'round'; cx.lineJoin = 'round'; const sort = karart2(renk), onde = cy > 0 ? [0, 1] : [1, 0]; // yakındaki uzuv sonra çizilir
      const bacak = k => { const q = J[k].map(j => N(...j)), y = [(q[0][0] + q[1][0] * 1.6) / 2.6, (q[0][1] + q[1][1] * 1.6) / 2.6]; ciz([q[0], q[1]], .15, TEN); ciz([q[1], q[2]], .125, renk); ciz([q[2], q[3]], .11, '#15161c'); ciz([q[0], y], .2, sort); };
      const kolu = k => { const l = k ? .23 : -.23, s = kol != null ? kol : -bc[k] * A * .8 + .05, b = kol != null ? s + .15 : s + .5 + g * 1, o = [om[0], l, om[1]], d = [om[0] + Math.sin(s) * .28, l * 1.18, om[1] - Math.cos(s) * .28], el = [d[0] + Math.sin(b) * .27, l * 1.1, d[2] - Math.cos(b) * .27], q = [o, d, el].map(j => N(...j)); ciz([q[1], q[2]], .085, TEN); ciz([q[0], q[1]], .125, renk); };
      kolu(onde[0]); bacak(onde[0]); bacak(onde[1]);
      const g1 = N(0, -.1, .02), g2 = N(0, .1, .02), g3 = N(om[0], .17, om[1]), g4 = N(om[0], -.17, om[1]); cx.beginPath(); cx.moveTo(...g1); cx.lineTo(...g2); cx.lineTo(...g3); cx.lineTo(...g4); cx.closePath(); cx.lineWidth = .15 * B + (ince ? 1.6 : 1); cx.strokeStyle = golge(renk); cx.stroke(); cx.fillStyle = renk; cx.fill(); cx.lineWidth = .15 * B; cx.strokeStyle = renk; cx.stroke(); if (ince) { cx.save(); cx.clip(); const xs = [g1[0], g2[0], g3[0], g4[0]], a = Math.min(...xs) - B * .08, b = Math.max(...xs) + B * .08; cx.fillStyle = '#0000002e'; cx.fillRect(a + (b - a) * .62, 0, b - a, 9999); cx.fillStyle = '#ffffff24'; cx.fillRect(a, 0, (b - a) * .3, 9999); cx.restore(); }
      if (sy < -.35 && B > 15 && !yatis && !on && !ters) { cx.fillStyle = ustyazi(renk); cx.font = `700 ${B * .34}px ${YZ}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(no, (g1[0] + g2[0] + g3[0] + g4[0]) / 4, (g1[1] + g2[1] + g3[1] + g4[1]) / 4 - B * .05); }
      kolu(onde[1]); const b = N(om[0] * 1.25, 0, om[1] + .25), en2 = N(om[0] * 1.1, 0, om[1] + .06); ciz([en2, b], .1, TEN); cx.beginPath(); cx.arc(b[0], b[1], .135 * B, 0, 7); cx.fillStyle = TEN; cx.fill(); const s2 = N(om[0] * 1.25 - .045, 0, om[1] + .3); cx.beginPath(); cx.arc(s2[0], s2[1], .125 * B, 0, 7); cx.fillStyle = SAC; if (sy < -.2) cx.fill(); else { cx.save(); cx.beginPath(); cx.rect(b[0] - B * .2, b[1] - B * .25, B * .4, B * .21); cx.clip(); cx.beginPath(); cx.arc(s2[0], s2[1], .13 * B, 0, 7); cx.fill(); cx.restore(); }
    };
    const OT = (() => { let z = 11; const r = () => (z = z * 16807 % 2147483647) / 2147483647, L = []; for (let i = 0; i < 1500; i++) L.push([r() * 105, r() * 68, r() * 2 - 1]); return L; })();
    const gz_ = {}, iz_ = {}, golge = r => gz_[r] ||= karart(r, .56), isikli = r => iz_[r] ||= karart(r, 1.22);
    const kz = {}, karart2 = r => kz[r] ||= ustyazi(r) === '#fff' ? karart(r, 1.85) : karart(r, .28);

    /* ---- döngü ---- */
    const kare = z => { if (bitti) return; raf = requestAnimationFrame(kare); const g = Math.min(Math.max(0, z - son), 60) / 1000; son = z; if (S.canli && u3 === 'yok') uAc(); if (S.canli && u3 === 'bekle') return hazirlik(); const dt = S.dur ? 0 : g * S.hiz * (agir > 0 && S.canli ? .45 : 1); if (!S.dur) agir -= g * S.hiz;
      if (perde && !S.dur) { const p = perde; p.t += g * Math.max(1, S.hiz * .7) / p.sn; if (p.t >= .5 && p.is) { try { p.is(); } catch (h) { console.error(h); } p.is = null; p.ok(); } if (p.t >= 1) perde = null; }
      try { if (tek) { if (dt) tekrarAdim(g * Math.min(S.hiz, 2)); } else for (let n = 0, d = dt; d > 0 && n < 12; n++) { const a = Math.min(d, .03); adimla(a); d -= a; } ciz(() => S.canli ? (U3 ? ucCiz(tek ? dt * .5 : dt, g) : canliCiz(dt)) : toplar()); } catch (h) { console.error(h); }
      if (dt) for (let i = bek.length - 1; i >= 0; i--) if ((bek[i].k -= dt * 1000) <= 0 || bek[i].kosul && bek[i].kosul()) bek.splice(i, 1)[0].ok(); };
    S.gorunum = c => { S.canli = c; fon = null; if (U3) { U3.tuval.hidden = !c; cx.clearRect(0, 0, 9999, 9999); } kamKoy(top.x, top.y); if (tek) S.tekrarGec(); }; S.O = O;
    S.basla = () => { son = performance.now(); raf = requestAnimationFrame(kare); };
    return S;
  }
  return { kur };
})();
