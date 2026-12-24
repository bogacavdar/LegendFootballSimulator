'use strict';
/* Yönetmen: motorun verdiği hücum adımlarını kesintisiz bir sahneye çevirir.
   Kural: topu alacak ya da vuracak oyuncu önceden koşmaya başlar, top ona yetişecek zamanda çıkar. Kimse yerinde değilken kafa ya da vole vurmaz.
   sh: SAHA, mac: MOTOR.Mac, hedef(hucum, null, x, y): dizilişteki yerler, ui: { adim, sonuc, gol } ekrandaki yazılar */
const YONETMEN = (sh, mac, hedef, ui) => {
  const kis = MOTOR.kis, R_ = (a, b) => a + Math.random() * (b - a), bekle = s => sh.bekle(s * 1000);
  /* Havadan vuruşlar: topun yüksekliği, hareketin vuruştan kaç saniye önce başladığı, süresi */
  const HAVA = { kafa: [2.5, .3, .62], ucankafa: [1.3, .24, 1.35], vole: [1.05, .3, 1], rovesata: [2.2, .42, 1.5] };
  const git = (o, x, y) => { const d = sh.uzaklik(o, x, y); return d < 1 ? 0 : d / 7.6 + .4; }, topX = () => sh.top.x / 1.05, topY = () => sh.top.y / .68;
  let olc = null, sonSut = 0, brj = [], tekB = null;   // olc: pasın çıktığı andaki ofsayt ölçümü, brj: barajdakiler
  let vuran = null, olu = false, gs = { yas: 0, sur: 1, sah: 0 };   // vuran: duran topun başındaki

  /* İki adım arasının yaklaşık süresi; ilerideki koşuların zamanını bulmak için */
  const sure = (S, j) => { const a = S[j], o = S[j - 1]; if (!o) return .5; const m = Math.hypot((a.x - o.x) * 1.05, (a.y - o.y) * .68); return a.vurus ? .4 : a.tip === 'calim' ? m / 6.5 : m / 16 + .95; };
  /* Çalım yiyecek savunmacının duracağı yer: topla gidilecek yerin arasında, 3 metre önde */
  const karsiYer = (o, a, on = 3) => { const dx = (a.x - o.x) * 1.05, dy = (a.y - o.y) * .68, m = Math.hypot(dx, dy) || 1, k = Math.min(on, m * .5) / m; return [o.x + dx * k / 1.05, o.y + dy * k / .68]; };
  /* Şutun önüne girecek savunmacının yeri: şutun çekileceği nokta ile kale arasında */
  const blokYeri = (a, on) => { const kx = a.h ? 0 : 100, dx = (kx - a.x) * 1.05, dy = (50 - a.y) * .68, m = Math.hypot(dx, dy) || 1, k = Math.min(on, m * .5) / m; return [a.x + dx * k / 1.05, a.y + dy * k / .68]; };
  const kosular = (S, i, T) => { const K = [], g = new Set(); for (let j = i; j < Math.min(S.length, i + 4); j++) { const a = S[j]; if (j > i && a.karsi && a.tip === 'calim' && !g.has(a.karsi)) { const o = S[j - 1], n = karsiYer(o, a); g.add(a.karsi); K.push([a.karsi, n[0], n[1], Math.max(T, .3)]); } if (j > i) T += sure(S, j); { const b = S[j + 1]; if (a.vurus && b && b.tip === 'blok' && b.o && !b.brj && !g.has(b.o)) { const n = blokYeri(a, HAVA[a.stil] ? 1.9 : 3.4); g.add(b.o); K.push([b.o, n[0], n[1], Math.max(T, .3)]); } } if (!a.o || g.has(a.o) || S[j - 1] && S[j - 1].vurus || a.tip === 'tac' || a.tip === 'aut') { if (S[j - 1] && S[j - 1].vurus) break; continue; } g.add(a.o); if (j === i || git(a.o, a.x, a.y) > T - .5) K.push([a.o, a.x, a.y, Math.max(T, .3)]); } return K; };
  /* Korner yerleşimi. Hücum edenler ceza sahasının dışından koşuya kalkar (kos: 0 bekleyiş, 1 koşu); savunanların beşi adam tutar, biri ön direği, biri altı pasın ortasını, biri dönen topu bekler.
     Yerler: [kaleye doğru x, ön direk tarafı artı olmak üzere y farkı]. ky: köşenin tarafı */
  const KHUC = [[92, -4], [91, 6], [88, -12], [94.5, 2], [88, 1], [81, -2]], KBAS = [[83, -7], [82, 4], [81, -15], [91, 3], [80, -1], [77, -2]], KSAV = [[98, 6], [95.6, .5], [83.5, 3]];
  let bekci = null;   // kornerde dönen topu kollayan
  const kornerDiz = (R, h, top, ky, kos) => { const s = ky < 50 ? -1 : 1, koy = (o, x, y) => { if (R[o.t][o.i]) R[o.t][o.i] = { x: h ? 100 - x : x, y: 50 + y * s }; }, L = t => mac.sahadakiler(mac.tk[t]).filter(q => q[1] > 0 && q[0] !== top).map(q => q[0]).sort((p, q) => q.oz[5] - p.oz[5]), Y = kos ? KHUC : KBAS;
    L(h).filter(o => o !== bekci).slice(0, bekci && bekci.t === h ? 5 : 6).forEach((o, n) => koy(o, ...Y[n])); if (bekci && bekci.t === h && bekci !== top) koy(bekci, 79.5, -3); L(1 - h).slice(0, 8).forEach((o, n) => { if (n > 4) return koy(o, ...KSAV[n - 5]); const [x, y] = Y[n], dx = (100 - x) * 1.05, dy = -y * .68, m = Math.hypot(dx, dy) || 1; koy(o, x + dx / m * 1.5 / 1.05, y + dy / m * 1.5 / .68); }); };
  /* Ceza sahasına gönderilecek serbest vuruş: iki takım ofsayt çizgisinde dizilir, top çıkınca birlikte kaleye koşar (kos: 0 bekleyiş, 1 koşu). Topu karşılayacak oyuncu, topun geleceği yere en yakın sıradadır */
  const SBAS = [[-.5, -15], [-.9, -8.5], [-.4, -3], [-.7, 2.5], [-1.1, 8], [-.5, 14]], SKOS = [[90, -13], [92.5, -7], [90.5, -2], [93, 3], [90.5, 8], [91.5, 14]], serOrt = S => S[0].tip === 'serbest' && !!S[1] && S[1].tip === 'orta';
  const serDiz = (R, S, kos) => { const a = S[0], h = a.h, u = Math.hypot((h ? a.x : 100 - a.x) * 1.05, (a.y - 50) * .68), s = a.y < 50 ? 1 : -1, ky = Math.abs(a.y - 50) > 12 ? 3 : 0, cz = 100 - kis(9 + u * .2, 13.5, 19) / 1.05, hd = S[1].o, koy = (o, x, y) => { if (R[o.t][o.i]) R[o.t][o.i] = { x: h ? 100 - x : x, y: 50 + (y + ky) * s }; },
    L = (t, n) => mac.sahadakiler(mac.tk[t]).filter(q => q[1] > 0 && q[0] !== a.o).map(q => q[0]).sort((p, q) => (q === hd) - (p === hd) || q.oz[5] - p.oz[5]).slice(0, n), yh = (S[1].y - 50) * s - ky, n0 = SBAS.reduce((e, q, n) => Math.abs(q[1] - yh) < Math.abs(SBAS[e][1] - yh) ? n : e, 0), sr = n => n ? n <= n0 ? n - 1 : n : n0, H = L(h, 6), V = L(1 - h, 7);
    for (const t of [0, 1]) for (const i in R[t]) { const p = R[t][i], il = h ? 100 - p.x : p.x; if (+i !== mac.tk[t].ilk[0] && il > cz - 3) p.x = h ? 103 - cz : cz - 3; }
    H.forEach((o, n) => { const [x, y] = kos ? SKOS[sr(n)] : [cz + SBAS[sr(n)][0], SBAS[sr(n)][1]]; koy(o, x, y); }); V.forEach((o, n) => { const k = n < 6 ? sr(n) : -1; if (k < 0) koy(o, kos ? 95.5 : cz + .4, kos ? -1 : -19); else koy(o, kos ? SKOS[k][0] + 1.4 : cz + .5, SBAS[k][1] * (kos ? .9 : 1) + 1.5); }); };
  const penDiz = (R, h) => { for (const t of [0, 1]) for (const n in R[t]) if (+n !== mac.tk[t].ilk[0]) R[t][n].x = h ? Math.max(R[t][n].x, 19.5) : Math.min(R[t][n].x, 80.5); };
  /* Karşı karşıya kalınan pozisyonda savunmacılar forvetin önünde değil arkasındadır, peşinden koşarlar */
  const arkada = (R, a) => { const kl = mac.tk[1 - a.h].ilk[0], yn = a.h ? -1 : 1, D = R[1 - a.h]; let n = 0; for (const i in D) if (+i !== kl) { const p = D[i], on = (p.x - a.x) * yn; if (on > -2.5) { p.x = kis(a.x - yn * (3 + n * 1.6), 2, 98); p.y += (p.y >= a.y ? 1 : -1) * 3; n++; } } return R; };
  /* Top oyuna girene kadar rakip kurallardaki kadar uzak durur, santrada herkes kendi yarısında bekler */
  const acil = (R, a) => { if (a.tip === 'kale') for (const i in R[1 - a.h]) { const p = R[1 - a.h][i], u = a.h ? 100 - p.x : p.x; if (u < 18.4 && Math.abs(p.y - 50) < 32) p.x = a.h ? 81.6 - (p.y % 3) : 18.4 + (p.y % 3); } const uz = { serbest: 9.4, korner: 9.4, santra: 9.4, tac: 4 }[a.tip]; if (a.tip === 'santra') for (const t of [0, 1]) for (const i in R[t]) R[t][i].x = t ? Math.max(R[t][i].x, 51) : Math.min(R[t][i].x, 49); if (uz) for (const i in R[1 - a.h]) { const p = R[1 - a.h][i], dx = (p.x - a.x) * 1.05, dy = (p.y - a.y) * .68, m = Math.hypot(dx, dy); if (m < uz) { const kx = a.h ? -1 : 1, ux = m > 1 ? dx / m : kx, uy = m > 1 ? dy / m : 0; p.x = kis(a.x + ux * uz / 1.05, 1.5, 98.5); p.y = kis(a.y + uy * uz / .68, 2, 98); } } };
  const hiz = (S, i, T) => { const a = S[i], R = hedef(a.h, null, a.x, a.y, topX()); { const b = S[i].bire ? S[i] : S[i + 1] && S[i + 1].bire ? S[i + 1] : null; if (b) arkada(R, b); } if (a.tip === 'penalti') penDiz(R, a.h); if (S[0].tip === 'korner' && i < 2) kornerDiz(R, S[0].h, S[0].o, S[0].y, i); if (i < 2 && serOrt(S)) serDiz(R, S, vuran ? 0 : 1); const K = kosular(S, i, T), bek_ = vuran && i === 1 && S[0].tip !== 'korner'; if (bek_) { acil(R, S[0]); if (S[0].tip === 'santra') K.length = Math.min(K.length, 1); if (serOrt(S)) K.length = 0; } sh.hedefle(R, K); return R; };
  /* Topla ilerleme: kaleye doğru, sıradaki topun gideceği yana hafif açılarak */
  let yanY = [null, 1, -9];   // yana sürüşün yönü: kim, yön, ne zaman
  const surus = (v, h, sn, hx, hy, ust = 200) => { if (!v) return; const p = sh.yer(v), yon = h ? -1 : 1, kale = h ? p.x : 100 - p.x, kl = v === mac.kaleci(mac.tk[v.t]), m = Math.min((kl ? 1.2 : 4.9) * sn, Math.max(0, ust - 100 + kale) - 2); let dx = yon, dy = kis((hy - p.y) * .012, -.45, .45); const ilr = kl ? 99 : Math.max(0, (ust - 100 + kale) * 1.05), yol = kis(sn * 3, 2.2, 7); if (ilr < yol) { const k = rakipUz(v.t, p.x, p.y)[1], q = k && sh.yer(k), es = yanY[0] === v && sh.an() - yanY[2] < 2.5; let yn = es ? yanY[1] : q && Math.abs(hy - p.y) < 17 ? (q.y > p.y ? -1 : 1) : hy > p.y ? 1 : -1; const u = Math.sqrt(yol * yol - ilr * ilr) / .68; if (p.y + yn * u < 5 || p.y + yn * u > 95) yn = -yn; if (!es || yn !== yanY[1]) yanY = [v, yn, sh.an()]; sh.sur(v, p.x + yon * (kale < 9 ? -.8 : Math.max(.5, ilr / 1.05)), p.y + yn * u, 3); return; } if (kale < 13) { dx *= .25; dy = kis((50 - p.y) * .03, -.8, .8); } sh.sur(v, p.x + dx * (m + 2), p.y + dy * (m + 2) * 1.4, kl ? 1.6 : kis((m + 2) / Math.max(.3, sn) * 1.15, 1.8, 4.9)); };

  /* Bitiriş koşusu: forvet hızını kesmeden kaleye gider, hızını kendi özelliği belirler */
  const dal = (o, h) => { const p = sh.yer(o), yn = h ? -1 : 1, kale = h ? p.x : 100 - p.x, m = Math.hypot(kale * 1.05, (50 - p.y) * .68) || 1; sh.sur(o, p.x + yn * kale / m * 7, p.y + (50 - p.y) / m * 7, kis(6.4 + (o.oz[0] - 75) * .045, 5.6, 7.6) * (m < 8 ? .8 : 1)); };

  /* Topun yere ineceği yer; yerdeyse bulunduğu yer */
  const duser = () => { const T = sh.top; return T.mod === 'uc' ? [T.hx / 1.05, T.hy / .68] : [topX(), topY()]; };
  /* Sahipsiz topa oyuncu koşar; top kendiliğinden kimseye gitmez */
  const topla = async (o, t) => { let e = o; if (!e || sh.topaUzak(e) > 9) for (const [q, k] of mac.sahadakiler(mac.tk[t])) if (k > 0 && (!e || sh.topaUzak(q) < sh.topaUzak(e) - 1)) e = q; if (!e) return null; if (sh.ucuyor()) await sh.bekleK(() => { if (!sh.top.kim) sh.sur(e, ...duser(), 8); return !sh.ucuyor(); }, 1500); if (sh.tasiyan()) return sh.tasiyan(); await sh.bekleK(() => { if (sh.tasiyan()) return true; sh.sur(e, topX(), topY(), 8.2); return sh.topaUzak(e) < 1.3; }, 3200); if (sh.tasiyan()) return sh.tasiyan(); sh.tasi(e); return e; };
  /* Topu ayağında tutup duran oyuncu olmaz: sıradaki hamle gecikirse sürmeye devam eder. Ceza sahasında kaleye, dışarıda boşluğa */
  sh.bosta = v => { if (vuran || olu) return; const p = sh.yer(v), h = v.t, yn = h ? -1 : 1, kale = h ? p.x : 100 - p.x, yan = Math.abs(p.y - 50); if (kale < 17 && yan < 26) { if (kale > 6.5) return sh.sur(v, p.x + yn * 2.4, p.y + (50 - p.y) * .14, 3); const k = rakipUz(h, p.x, p.y)[1], q = k && sh.yer(k), s = yan > 9 ? (p.y > 50 ? -1 : 1) : q && q.y > p.y ? -1 : 1; return sh.sur(v, p.x - yn * .5, p.y + s * 4, 3); } surus(v, h, .9, 50, 50, 78); };
  /* Dönen top: kapacak oyuncu topun düşeceği yere koşar. Topu havada yakalayan gelişine vurur, yetişemeyen önüne alır */
  async function ikinciTop(S, i) {
    const a = S[i], nx = S[i + 1], kf = nx && nx.vurus && HAVA[nx.stil]; mac.akt = a.o; ui.adim(a); const T = sh.top, kal = T.mod === 'uc' ? (1 - Math.min(1, T.t)) * T.sn : 0;
    if (kf && kal > .15 && Math.abs(T.z1 - kf[0]) < .2 && sh.uzaklik(a.o, T.hx / 1.05, T.hy / .68) / 7.6 < kal + .3) { const x = T.hx / 1.05, y = T.hy / .68; sh.sur(a.o, x, y, 8.4); bekle(Math.max(.02, kal - kf[1])).then(() => { if (sh.uzaklik(a.o, x, y) < 3) sh.poz(a.o, nx.stil, kf[2]); }); await bekle(kal); return sh.uzaklik(a.o, x, y) < 3.4; }
    await sh.bekleK(() => { sh.sur(a.o, ...duser(), 8); return !sh.ucuyor(); }, 2400); await topla(a.o, a.h); return false;
  }
  /* Pas, orta, uzun top, araya giren savunmacı, taç ve aut: top bir yere gider.
     of: bu pasta ofsayt aranacak; forvet koşusunu son savunmacıya göre ayarlar ve topun çıktığı an ölçülür. uzak: savunmacı topu uzaklaştırır, kb: kendi kalesine çeler, itme: topsuz faul */
  async function pas(S, i) {
    const a = S[i], nx = S[i + 1]; if (a.o && (a.don || i && (S[i - 1].tip === 'kurtaris' || S[i - 1].tip === 'direk'))) return ikinciTop(S, i);
    if (!vuran && sh.yolda()) await sh.bekleK(() => !sh.yolda(), 2500); const v = vuran || sh.tasiyan() || await topla(S[i - 1] && S[i - 1].o, S[i - 1] && S[i - 1].o ? S[i - 1].o.t : a.h), disari = a.tip === 'tac' || a.tip === 'aut', al = disari ? null : a.o, m = sh.topUzak(a.x, a.y); if (v && sh.yerde(v)) await sh.bekleK(() => !sh.yerde(v), 2600);
    const uzk = a.uzak && (a.h ? [100 - a.uzak[0], 100 - a.uzak[1]] : a.uzak), st = uzk || a.kb ? 'kafa' : a.tip === 'orta' && nx && nx.vurus && HAVA[nx.stil] ? nx.stil : null, ofs = a.of != null && al && v && v !== al ? a.of : null; let kf = st && HAVA[st];
    const yuk = a.tip === 'orta', ge = al ? git(al, a.x, a.y) : 0; let tb = yuk ? kis(m / 18, .95, 1.75) : m > 29 ? kis(m / 20, 1.1, 2) : kis(m / 15.5, .38, 1.8);
    const dk = !!vuran && S[0].tip !== 'korner', enAz = vuran ? .55 : m < 9 && Math.random() < .35 ? .12 : R_(.4, .85); let tut = kis(ge - tb - .16, enAz, kf ? 3 : 1.7); hiz(S, i, tut + tb + .16);
    /* Pas çıkana kadar savunma çizgisini topa göre tutar, forvet çizginin dibinde koşusunu bekler */
    if (ofs != null) { const p = sh.yer(al); if (!vuran) sh.hedefle(hedef(a.h, null, topX(), topY()), [[al, a.x, p.y + (a.y - p.y) * .5, 9]]); else sh.sur(al, a.x, p.y + (a.y - p.y) * .5, 6); tut = kis(Math.max(tut, (sh.ofsUz(a.h, al) + ofs) / 6.2), enAz, 2.6); sh.ofsKur(a.h, al, ofs, tut + .16); }
    if (a.itme) { const [p, q] = a.itme, y = a.y + (a.y < 50 ? 1 : -1) * (p === al ? 1.6 : 6), x = a.x - (p === al ? 0 : a.h ? -3 : 3); sh.sur(q, x, y, 7); if (p !== al) sh.sur(p, x - (a.h ? -1.2 : 1.2), y, 7); }
    const el = sh.top.mod === 'el'; if (vuran) { const p = sh.yer(vuran); sh.hedefle({ 0: {}, 1: {} }, [[vuran, p.x, p.y, 1]]); }
    if (el) await bekle(Math.max(.1, tut - .6)); else if (vuran) { await bekle(Math.max(.1, tut - .42)); if (al && kf && ofs == null) await sh.bekleK(() => git(al, a.x, a.y) < tb + .65, 2600); const kos = () => sh.sur(vuran, topX() + (a.h ? .5 : -.5), topY(), 5.4); kos(); await bekle(.3); await sh.bekleK(() => { kos(); return sh.topaUzak(vuran) < 1.1; }, 2500); } else { surus(v, a.h, tut, a.x, a.y, i && S[i - 1].o === v ? Math.max(74, (a.h ? 100 - S[i - 1].x : S[i - 1].x) + 1.5) : 82);
      /* Savunmanın arkasına koşan oyuncuya top, o çizgiyi geçmeden oynanır ve koşusunun önüne düşer */
      const arka = () => al && al !== v && al.t === v.t && ofs == null && (a.h ? 100 - a.x : a.x) * 1.05 > sh.hiza(a.h) + .6; if (!arka()) await bekle(tut); else { await bekle(Math.min(tut, enAz)); await sh.bekleK(() => { const u = sh.ofsUz(a.h, al); return u > -.4 && u < .5; }, Math.max(tut - enAz, .5) * 1000); if (arka()) tb = Math.max(tb, Math.min(git(al, a.x, a.y) - .3, 2.3)); } }
    if (al && kf && ofs == null && !vuran) { let son = -1; await sh.bekleK(() => { if (git(al, a.x, a.y) < tb + .2) return true; if (v && sh.an() - son > .6) { son = sh.an(); surus(v, a.h, .9, a.x, a.y, 74); } return false; }, 1800); }
    if (ofs != null && a.tip !== 'ofsayt') tb = Math.max(tb, Math.min(sh.uzaklik(al, a.x, a.y) / 7, 2.5));
    if (kf && git(al, a.x, a.y) > tb + (ofs != null ? 1 : .7)) kf = null;   // yetişemediyse ayağıyla alır
    const cik = ofs == null ? null : () => { olc = sh.ofsAl(a.h, al, ofs); hiz(S, i, tb); };
    const ay = { gec: .16, kim: al, kay: disari ? .75 : .4, ay: yuk || m > 29 ? 0 : .32, yay: yuk ? 2.6 + m * .03 : m > 29 ? 3.2 : 0, z: kf ? kf[0] : 0, guclu: yuk || m > 24, cik };
    let gv = 0; el ? await taciAt(v, a.x, a.y, tb, al, kf ? kf[0] : 0) : !v ? sh.ucur(a.x, a.y, tb * 1000, { ...ay, gec: 0 }) : (gv = sh.vur(v, a.x, a.y, tb * 1000, ay)); vuran = null; sh.presYok = false; if (dk && a.tip !== 'ofsayt') hiz(S, i, tb + gv); const top = tb + gv;
    if (a.tip === 'ofsayt') { await bekle(gv + Math.min(tb * .85, 1.15)); sh.bayrak(a.h, 3); mac.akt = al; ui.adim(a); return false; }
    if (a.itme) bekle(Math.max(.05, top - .85)).then(() => { const [p, q] = a.itme, b = sh.yer(q); if (sh.uzaklik(p, b.x, b.y) < 2.8) sh.it(p, q); });
    if (kf) bekle(Math.max(.02, top - kf[1])).then(() => { if (sh.uzaklik(al, a.x, a.y) < 5) { sh.poz(al, st, kf[2]); if (st === 'rovesata') sh.agirCekim(1.3); } });
    if (a.bire) sh.bire = 1 - a.h; await bekle(top); if (al && !kf) await sh.bekleK(() => !sh.yolda(), 1600); mac.akt = disari ? null : a.o; ui.adim(a);
    if (uzk) return uzaklastir(S, i, uzk, !kf); return !!kf && !a.kb;
  }
  /* Savunmacı topu kafasıyla ya da ayağıyla uzaklaştırır; ikinci topu alacak oyuncu hemen topun düşeceği yere koşar */
  async function uzaklastir(S, i, [x, y], ayak) {
    const a = S[i], d = S[i + 1] && S[i + 1].don ? S[i + 1] : null, hv = d && S[i + 2] && S[i + 2].vurus && HAVA[S[i + 2].stil], m = sh.topUzak(x, y), R = hedef(d ? a.h : 1 - a.h, null, kis(x, 5, 95), kis(y, 5, 95)); let t = kis(m / 15, .7, 2.1); if (d) t = kis(Math.max(t, sh.uzaklik(d.o, x, y) / 7.4), .8, 2.5);
    sh.hedefle(R, d ? [[d.o, x, y, t]] : []); const ay = { yay: 2 + m * .035, z: hv ? hv[0] : 0, kay: .35, kim: d ? d.o : null, guclu: 1 }; if (ayak && sh.tasiyan() === a.o) sh.vur(a.o, x, y, t * 1000, ay); else sh.ucur(x, y, t * 1000, ay); if (!d) await bekle(Math.min(t, x > 99.5 || x < .5 ? 1.1 : .55)); return false;
  }
  /* Adam geçme: savunmacı karşıya çıkar, oyuncu üstüne sürer, yanından geçer. Savunmacı yetişemeyecek kadar uzaktaysa 0 döner, düz sürüş oynanır */
  async function adamGec(S, i) {
    const q = S[i], o = q.o, k = q.karsi, nx = S[i + 1]; if (sh.tasiyan() !== o) await sh.bekleK(() => sh.tasiyan() === o, 900); const p = sh.yer(o), u0 = sh.uzaklik(k, p.x, p.y); if (sh.tasiyan() !== o || u0 > 8.5 || sh.yerde(k)) return 0;
    const dx = (q.x - p.x) * 1.05, dy = (q.y - p.y) * .68, m = Math.hypot(dx, dy) || 1, ux = dx / m, uy = dy / m; if (m < 3) return 0; hiz(S, i, 1.2); mac.akt = o;
    const [bx, by] = karsiYer(p, q, 3.4); sh.sur(k, bx, by, 7.6); sh.sur(o, p.x + ux * 3 / 1.05, p.y + uy * 3 / .68, q.kos ? 6.4 : 5.2); await sh.bekleK(() => { const y = sh.yer(o); return sh.uzaklik(k, y.x, y.y) < (q.kos ? 2.6 : 2.1); }, 850);
    /* Geçeceği yan: hızıyla kaçan çizgi tarafına atar, çalım atan bir sonraki topun gideceği yana döner */
    const y = sh.yer(k), hy = q.kos ? (p.y < 50 ? -1 : 1) : Math.sign(((nx && nx.o ? nx.y : 50) - p.y) || 1), yan = (ux * hy >= 0 ? 1 : -1), px = -uy * yan, py = ux * yan;
    sh.sur(o, y.x + (px * 1.7 + ux * .8) / 1.05, kis(y.y + (py * 1.7 + uy * .8) / .68, 1.5, 98.5), q.kos ? 8 : 7); sh.gec(k); sh.poz(k, Math.random() < .4 ? 'kayma' : 'pas', .8); ui.adim(q); await sh.bekleK(() => { const a = sh.yer(o); return (a.x - y.x) * 1.05 * ux + (a.y - y.y) * .68 * uy > .4; }, 750);
    const T = kis(sh.uzaklik(o, q.x, q.y) / 6.8, .3, 2.2); sh.sur(o, q.x, q.y, q.kos ? 8.2 : 7); await sh.bekleK(() => sh.uzaklik(o, q.x, q.y) < 1.8, T * 1000); return 1;
  }
  /* Savunmacının kornere ya da taca çeldiği top gerçekten çizginin dışına çıkar */
  const celme = a => { const b = mac.bas, kr = b && b.tur === 'korner'; if (!b || b.t !== a.h || !kr && b.tur !== 'tac') return 0; const y = topY(), s = y < 50 ? -1 : 1, hx = kr ? (a.h ? -3 : 103) : kis(topX() + R_(-4, 4), 3, 97), hy = kr ? kis(50 + s * Math.max(9 + Math.random() * 5, Math.abs(y - 50) + R_(-3, 4)), 2, 98) : s < 0 ? -4.5 : 104.5, m = sh.topUzak(hx, hy), t = kis(m / 11.5, .35, 1.7); sh.poz(a.o, 'pas', .45); sh.ucur(hx, hy, t * 1000, { kay: .6, yay: m > 9 ? R_(.4, 1.8) : .2, gec: .06 }); return t + .06; };
  /* Sahne bağlanırken top başka ayakta kaldıysa: arkadaşı pas verir, rakipteyse oyuncu topu kapar. Kimse topsuz çalım atmaz, arkadaşının ayağındaki topa koşmaz */
  const ver = async (o, x, y) => { if (!o || vuran) return; if (sh.ucuyor()) await sh.bekleK(() => !sh.ucuyor(), 1800); const c = sh.tasiyan() || await topla(o, o.t); if (!c || c === o) return; if (c.t !== o.t) { for (let n = 0; n < 6 && sh.topaUzak(o) > 1.6; n++) { sh.sur(o, topX(), topY(), 8.2); await sh.bekleK(() => sh.topaUzak(o) < 1.6, 330); } sh.poz(o, 'pas', .35); sh.tasi(o); return bekle(.15); }
    const tb = kis(sh.topUzak(x, y) / 14, .3, 1.5); sh.sur(o, x, y, 7.6); sh.vur(c, x, y, tb * 1000, { kim: o, ay: .3, gec: .15 }); await bekle(tb + .15); await sh.bekleK(() => !sh.yolda(), 1400); };
  /* Rakip topu ayağa basarak alır */
  async function kap(S, i, faul) {
    const a = S[i], v = sh.tasiyan(); hiz(S, i, .8); if (v && v !== a.o) { surus(v, 1 - a.o.t, .9, a.x, a.y); const p = sh.yer(v); sh.sur(a.o, p.x + (v.t ? -1.6 : 1.6), p.y, 7.8); }
    for (let n = 0; n < 5 && sh.topaUzak(a.o) > 1.6; n++) { sh.sur(a.o, topX(), topY(), 8.2); await sh.bekleK(() => sh.topaUzak(a.o) < 1.6, 330); }
    ui.adim(a); mac.akt = a.o; if (!faul) { const t = i === S.length - 1 ? celme(a) : 0; if (t) return bekle(Math.min(t + .15, 1.7)); sh.poz(a.o, 'pas', .35); sh.tasi(a.o); return bekle(.2); }
    const yn = v ? Math.sign(topX() - sh.yer(a.o).x) || 1 : 1; sh.presYok = true; sh.poz(a.o, 'kayma', 1.15); await bekle(.14); if (v) sh.poz(v, 'yat', 1.9); sh.birak(yn * 3, R_(-2, 2)); return bekle(1.25);
  }
  /* Şut ve sonucu tek harekettir: gerilme, vuruş, topun uçuşu, kalecinin uzanışı */
  async function sut(S, i, havada) {
    const a = S[i], r = S[i + 1], G = r.gol || r.gol0, uzun = a.stil === 'ortasaha', kose = a.stil === 'olimpik', o = a.o, stil = havada && HAVA[a.stil] ? a.stil : null, yon = a.h ? -1 : 1, kl = mac.kaleci(mac.tk[1 - a.h]); mac.akt = o;
    const fr = !!vuran && a.tip === 'sut' && Math.abs(a.y - 50) + Math.abs((a.h ? 100 - a.x : a.x) - 89.5) > .5; if (vuran) { ui.adim(a); await bekle(.25); const kos = () => sh.sur(o, topX() - yon * .4, topY(), 6); kos(); await bekle(.3); await sh.bekleK(() => { kos(); return sh.topaUzak(o) < 1.05; }, 2000); }
    /* Kaleci ve şutun önüne girecek savunmacı, şutör topu sürerken yerini alır. Şutör onları durup beklemez */
    const kYer = () => { const kx = a.h ? 0 : 100, dx = (topX() - kx) * 1.05, dy = (topY() - 50) * .68, m = Math.hypot(dx, dy) || 1, of = uzun ? 15 : Math.min(2.2, m * .4); return [kx + dx / m * of / 1.05, 50 + dy / m * of / .68]; }, kHaz = !kl || r.tip === 'blok' || a.stil === 'bos' ? () => true : () => { if (sh.yerde(kl)) return false; const y = kYer(), d = sh.uzaklik(kl, ...y); if (d > 1.8) sh.sur(kl, ...y, 8.2); return d < (uzun ? 4 : 2.6); };
    const bYer = () => { const bx = topX(), by = topY(), L = Math.hypot((100 * (a.h ? 0 : 1) - bx) * 1.05, (50 - by) * .68) || 1; return [bx + yon * 3 * Math.abs(100 * (a.h ? 0 : 1) - bx) / L, by + (50 - by) * 3 / L]; }, bHaz = r.tip !== 'blok' || !r.o || r.brj ? () => true : () => { const c = bYer(), d = sh.uzaklik(r.o, c[0], c[1]); if (d > .8) sh.sur(r.o, c[0], c[1], 9); return d < 1.5; };
    const duran = !!vuran, hazirlan = () => { const x = kHaz(), y = bHaz(); return x && y; }; hazirlan();
    if (duran) await sh.bekleK(hazirlan, 1300);
    else if (!stil) { if (sh.topaUzak(o) > 1.3) { await sh.bekleK(() => { hazirlan(); sh.sur(o, topX(), topY(), 8); return sh.topaUzak(o) < 1.2; }, 3000); sh.tasi(o); } const u = (a.h ? topX() : 100 - topX()) * 1.05, kk = sh.bire >= 0, g = kk ? R_(.12, .28) : u > 15 ? R_(.25, .42) : .16, ilerle = () => kk || u > 9 ? dal(o, a.h) : surus(o, a.h, .7, 50, 50), t0 = sh.an(), ust = uzun ? 1.6 : r.tip === 'blok' ? .8 : kk ? .18 : u < 9 ? .25 : .35; ilerle(); await sh.bekleK(() => { const hz_ = hazirlan(), s = sh.an() - t0; ilerle(); if (s > g - .22) sh.bak(o, r.x, r.y, .2);   /* son adımda gövde kaleye döner */ return s >= g && hz_ || s >= g + ust; }, 3000); ui.adim(a); } else ui.adim(a);
    vuran = null; if (fr && brj.length) { const B = brj; brj = []; bekle(.1).then(() => B.forEach(q => sh.poz(q, 'zipla', 1))); }
    const gx = G ? r.x + yon * 1.5 : r.tip === 'aut' ? r.x + yon * 2 : r.x, m = sh.topUzak(gx, r.y), asir = a.stil === 'asirtma', bosK = a.stil === 'bos', t = uzun ? kis(m / 20, 1.8, 3) : kose ? kis(m / 17, 1.5, 2.2) : kis(m / (asir || bosK ? 14 : stil ? 19 : kis(25 + (o.oz[1] - 70) * .22, 21, 32)), asir ? .9 : .28, 1.35), gec = stil ? 0 : bosK || m < 8 ? .2 : .26;
    const z = r.z ?? .8, celdi = r.tip === 'kurtaris' && !!r.celdi, sek = r.tip === 'kurtaris' && S[i + 2] && S[i + 2].tip === 'pas', tut = r.tip === 'kurtaris' && !celdi && !sek && r.o === kl, as = sonSut = sh.an();
    /* Kalecinin topla buluşacağı yer: topun yolu üstünde, kalecinin durduğu derinlikte. Kurtarışta top oraya kadar gelir */
    let hx = gx, hy = r.y, hz = r.tip === 'blok' ? .4 : z, ht = t; const bx = topX(), by = topY(), yay = uzun ? 8.5 : kose ? 2.6 : asir ? 2.4 : fr ? (r.brj ? .3 : 1.5) : m > 17 && !stil ? .35 : 0, fal = stil || asir || uzun ? 0 : kose ? (r.y > by ? 1 : -1) * (a.h ? -1 : 1) * 3.4 : fr ? R_(1, 2.2) * (r.y > by ? -1 : 1) * (Math.abs(r.y - by) < 3 ? .5 : 1) * (r.brj ? .15 : 1) : Math.random() < ((o.yt && o.yt.f > 85) ? .5 : .2) && (Math.abs(a.y - 50) > 9 || m > 19) ? R_(.4, 1.3) * (Math.random() < .75 ? -1 : 1) * Math.sign((gx - bx) * (r.y - by) || 1) : 0;
    if (kl && r.tip !== 'blok' && !bosK) {
      if (r.bac) { const p = sh.yer(kl), k = (p.x - bx) * yon, e = k > .8 ? (p.y - by) / k : 99, yy = q => by + e * (q - bx) * yon; if (Math.abs(yy(gx - yon * 1.5) - 50) < 4.4 && Math.abs(yy(gx) - 50) < 4.8) hy = r.y = yy(gx); }   /* top kalecinin durduğu yerden geçer; oradan kaleye girmiyorsa kaleci topun yoluna adım atar */
      if (!uzun && !(asir && G)) { const q = sh.yer(kl); sh.sur(kl, q.x, q.y, 1.4); }   // vuruş anında kaleci yerleşmiş olur, geri geri gitmez
      const p = sh.yer(kl), ux = (gx - bx) * 1.05, uy = (r.y - by) * .68, w = kis((((p.x - bx) * 1.05) * ux + ((p.y - by) * .68) * uy) / (ux * ux + uy * uy || 1), .35, 1), kurt = r.tip === 'kurtaris', c0 = [bx + (gx - bx) * w, by + (r.y - by) * w], u0 = Math.hypot((c0[0] - p.x) * 1.05, (c0[1] - p.y) * .68), er = kurt && !uzun ? Math.min(1, (t * w > .4 ? 2.75 : 2.35) / u0) : 1, cx = p.x + (c0[0] - p.x) * er, cy = p.y + (c0[1] - p.y) * er, cz = Math.max(.12, kis(z, 0, 2.5) * w + yay * 4 * w * (1 - w)), uz = u0 * er, dis = r.tip === 'aut' ? Math.max(Math.abs(r.y - 50) - 5.4, 0) * .68 + Math.max(0, z - 2.44) : 0;
      if (kurt) { hx = cx; hy = cy; hz = cz; ht = t * w; }
      /* Uzak topa önce yan adımla yaklaşır, son anda uzanır. Çok açıktan giden topu gözüyle izler, bazen yetişemeyeceği topa kıpırdamaz */
      const pn = !!S[i - 1] && S[i - 1].tip === 'penalti', ters = pn && G && Math.random() < .35, top2 = gec + t * w, uzanir = kurt || pn || r.dok ||   // penaltıda kaleci hep bir köşe seçer, bazen yanlış köşeyi
         dis < 1.4 && (!G || uz < 3.4 || Math.random() < .55) && !(asir && G) && !uzun && !r.bac, h2 = Math.min(cz, 2.35), on = kis((uz > 1.6 ? .4 : .3) * (G ? R_(.55, .95) : 1), .12, Math.max(.14, Math.min(top2, t * w - .1)));   // golde kaleci bir an geç kalır
      if (!pn && uz > .4 && top2 > .55) bekle(Math.max(.05, top2 - on - .5)).then(() => { const q = sh.yer(kl); sh.sur(kl, q.x, q.y + (cy - q.y) * (uz > 1.6 ? .55 : .3), 3.4); });
      if (uzanir) bekle(Math.max(.02, top2 - on)).then(() => sh.uzan(kl, cx, ters ? 100 - cy + (Math.abs(cy - 50) < 2 ? 5 : 0) : cy, ters ? .8 : h2, on, { iyi: kurt, tut, eksik: kurt ? 0 : r.dok ? R_(.3, .5) : G ? R_(.35, .8) : .2 }));
      else if (r.bac) { if (uz > .25) sh.sur(kl, cx, cy, 5); bekle(Math.max(.05, top2 - .1)).then(() => sh.uzan(kl, cx, cy, .12, .34, {})); }   // bacaklarını kapatmakta geç kalır
      else if (uzun) { const geri = () => sh.sur(kl, a.h ? 1.2 : 98.8, r.y, 8.4); bekle(gec + .25).then(async () => { await sh.bekleK(() => { geri(); return sh.an() - as > gec + t - .42; }, 3200); sh.uzan(kl, a.h ? .6 : 99.4, r.y, kis(z + .9, .3, 2.3), .36, { eksik: G ? .5 : 0, iyi: kurt, tut }); }); }
      /* Yetişemeyeceği golde de donup kalmaz: ağırlığını topa verir, bir adım atar, geç kalır */
      else if (G) bekle(gec + R_(.1, .18)).then(() => { const q = sh.yer(kl); sh.bak(kl, bx, by, .25); sh.sur(kl, q.x, q.y + kis(cy - q.y, -4.5, 4.5), asir ? 3 : 4.6); });
    }
    if (r.brj) { let e = null, n = 9; const L = Math.hypot((r.x - bx) * 1.05, (r.y - by) * .68) || 1, ux = (r.x - bx) * 1.05 / L, uy = (r.y - by) * .68 / L; for (const [q, k] of mac.sahadakiler(mac.tk[1 - a.h])) if (k) { const p = sh.yer(q), dx = (p.x - bx) * 1.05, dy = (p.y - by) * .68, il = dx * ux + dy * uy, yn = Math.abs(dy * ux - dx * uy); if (il > 6 && il < 11.5 && yn < n) { n = yn; e = p; } } hx = e ? e.x : r.x; hy = e ? e.y : r.y; hz = 1.5; ht = kis(sh.topUzak(hx, hy) / 24, .2, .6); }
    else if (r.tip === 'blok' && r.o) { const p = sh.yer(r.o), c = bYer(), on = (p.x - bx) * yon * 1.05 > .8 && Math.hypot((p.x - c[0]) * 1.05, (p.y - c[1]) * .68) < 3; hx = on ? p.x : c[0]; hy = on ? p.y : c[1]; if (!on && sh.uzaklik(r.o, c[0], c[1]) > 2) { let e = null, n = 1e9; const kx = a.h ? 0 : 100, L = Math.hypot((kx - bx) * 1.05, (50 - by) * .68) || 1, ux = (kx - bx) * 1.05 / L, uy = (50 - by) * .68 / L; for (const [q, k] of mac.sahadakiler(mac.tk[1 - a.h])) if (k) { const f = sh.yer(q), dx = (f.x - bx) * 1.05, dy = (f.y - by) * .68, il = dx * ux + dy * uy, yn = Math.abs(dy * ux - dx * uy), g = yn < .7 ? 1 : .6 / yn; if (il > .9 && il < L - 2.5 && (yn - .6) / 8 < il / 24 + .1 && il + yn * 3 < n) { n = il + yn * 3; e = [q, bx + (ux * il + (dx - ux * il) * g) / 1.05, by + (uy * il + (dy - uy * il) * g) / .68]; } } if (e) { r.o = e[0]; r.metin = `${e[0].kisa} araya girdi.`; hx = e[1]; hy = e[2]; } }   /* beklenen savunmacı uzaktaysa topun yoluna yetişebilen en yakın savunmacı girer */ ht = kis(sh.topUzak(hx, hy) / 24, .1, .9); sh.sur(r.o, hx, hy, on ? 5 : 9.5); }   // savunmacı yetişemediyse top yine öne gider, savunmacı oraya kayar
    const dirG = G && r.dr, ay = { gec, kim: r.tip === 'blok' && !r.brj ? r.o : null, z: hz, yay, kay: G ? .03 : r.tip === 'aut' ? .55 : .05, ay: asir || fr ? 0 : .12, fal, guclu: 1 }; if (dirG) hx = a.h ? 0 : 100; stil ? sh.ucur(hx, hy, ht * 1000, ay) : sh.vur(o, hx, hy, ht * 1000, ay); bekle(gec).then(() => ui.vur(a)); await bekle(gec + ht); if (r.tip === 'kurtaris' || r.tip === 'direk' || r.tip === 'blok') sh.temas(hx, hy);
    if (dirG) { sh.ucur(gx, 50 + (r.y - 50) * .55, 190, { z: Math.max(.2, z - .4), kay: .03 }); await bekle(.19); } if (G) sh.ag(dirG ? 50 + (r.y - 50) * .55 : r.y); if (r.byr) sh.bayrak(a.h, 3.4); ui.sonuc(r); sh.bire = -1;
    if (r.gol0) return golDegil(S, i + 1);
    if (r.gol) { if (kl) bekle(R_(1.5, 2.8)).then(() => { if (!sh.yerde(kl)) sh.poz(kl, 'uzul', 1.7); }); await bekle(.45); sh.sutK = null; await ui.gol(r, as, r.hata ? olc : null); olc = null; return; }
    if (tut) sh.tasi(kl, true);
    else if (celdi) { const yn = Math.sign(r.y - 50) || 1, ustn = hz > 1.8 && Math.abs(r.y - 50) < 4.5; sh.ucur(a.h ? -4 : 104, ustn ? hy + yn * 2 : 50 + yn * R_(9, 17), 620, { yay: ustn ? .5 : .4, z: ustn ? 2.9 : .3, kay: .35 }); }
    else if (sek) sh.ucur(S[i + 2].x, S[i + 2].y, 480, { yay: .5, kay: .3, kim: S[i + 2].o });
    else if (r.tip === 'direk') { const d = r.don; d ? sh.ucur(d[0], d[1], kis(sh.topUzak(d[0], d[1]) / 17, .4, 1) * 1000, { yay: z > 2.2 ? .9 : .3, kay: .35, kim: S[i + 2] ? S[i + 2].o : null }) : sh.ucur(a.h ? -5 : 105, 50 + (r.y - 50) * 1.7, 420, { yay: .4, kay: .4 }); }
    else if (r.tip === 'blok') { const d = S[i + 2] && S[i + 2].don ? S[i + 2] : null, hv = d && S[i + 3] && S[i + 3].vurus && HAVA[S[i + 3].stil]; if (d) { const T = kis(Math.max(sh.topUzak(d.x, d.y) / 11, sh.uzaklik(d.o, d.x, d.y) / 7.4), .7, 2.2); sh.ucur(d.x, d.y, T * 1000, { yay: 1.6, z: hv ? hv[0] : 0, kay: .3, kim: d.o }); sh.sur(d.o, d.x, d.y, 8.2); } else if (mac.bas && mac.bas.tur === 'korner' && mac.bas.t === a.h) { const s = topY() < 50 ? -1 : 1, hy_ = kis(50 + s * Math.max(Math.abs(topY() - 50) + R_(2, 12), 9.5), 1, 99), T = kis(sh.topUzak(a.h ? -3 : 103, hy_) / 13, .4, 1.5); sh.ucur(a.h ? -3 : 103, hy_, T * 1000, { yay: R_(.6, 2.6), kay: .5 }); await bekle(Math.min(T + .1, 1.4)); } else { sh.birak(-yon * R_(2, 5), R_(-5, 5)); await bekle(.2); const e = await topla(null, 1 - a.h); surus(e, 1 - a.h, 1.6, 50, 50); } }
    if (S[i + 2]) return bekle(.12); if (r.tip !== 'blok') sh.poz(o, 'uzul', 1.5); const R = hedef(a.h, null, a.h ? 24 : 76, a.y); sh.hedefle(R); await bekle(r.tip === 'blok' ? .7 : 1.25);
  }

  /* Forvet kaleciyle karşı karşıya: kaleci çıkar, ayaklara kapanır. Çalım tutarsa forvet yanından geçer, tutmazsa top kalecide kalır */
  async function kaleciyle(S, i) {
    const q = S[i], f = S[i - 1].o, kl = mac.kaleci(mac.tk[1 - q.h]), yn = q.h ? -1 : 1; sh.hedefle(arkada(hedef(q.h, null, q.x, q.y), S[i - 1])); mac.akt = f; if (!kl) return ui.adim(q);
    const git_ = () => { const p = sh.yer(kl), b = sh.yer(f); sh.sur(kl, p.x + (b.x - p.x) * .5, p.y + (b.y - p.y) * .6, 5.2); sh.sur(f, b.x + yn * 6, b.y + (p.y - b.y) * .4, 5.6); const d = Math.hypot((p.x - b.x) * 1.05, (p.y - b.y) * .68); return d < 3.7; };
    await sh.bekleK(git_, 2600); const b = sh.yer(f), p = sh.yer(kl), ys = (q.y - b.y || 1) > 0 ? 1 : -1;
    if (q.kc) { sh.sur(f, b.x + yn * 2, b.y + ys * 5, 6.6); await bekle(.12); sh.uzan(kl, (b.x + p.x) / 2, b.y - ys * 1.2, .2, .3, { eksik: .5 }); sh.gec(); await bekle(.32); ui.adim(q); sh.sur(f, q.x, q.y, 7); await sh.bekleK(() => sh.uzaklik(f, q.x, q.y) < 1.6, 1700); return; }
    sh.sur(f, b.x + yn * 2.4, b.y + ys * 2, 5.4); await sh.bekleK(() => { sh.sur(kl, topX() + yn * .3, topY() + ys * .3, 6.6); return sh.topaUzak(kl) < 2.2; }, 700); { const T = sh.top; sh.uzan(kl, topX() + kis((T.hizx || 0) * .26, -1.7, 1.7) / 1.05, topY() + kis((T.hizy || 0) * .26, -1.7, 1.7) / .68, .2, .28, { iyi: true, tut: true }); } await bekle(.28); sh.tasi(kl, true); ui.adim(q); mac.akt = kl; sh.poz(f, 'uzul', 1.5); await bekle(1);
  }

  /* ---- hakem ---- */
  const VARAD = { ofsayt: 'Ofsayt kontrolü', el: 'Elle oynama kontrolü', faul: 'Faul kontrolü', pen: 'Penaltı kontrolü' }, NDAD = { ofsayt: 'Ofsayt', el: 'Elle oynama', faul: 'Hücum faulü', pen: 'Temas yok' };
  /* Ağlara giden ama henüz sayılmayan top. Bayrak kalktıysa kimse sevinmez; kalkmadıysa sevinç başlar, sonra VAR ya da yardımcı hakem araya girer */
  async function golDegil(S, i) {
    const r = S[i], o = r.o; await bekle(.35); tekB = null; sh.sutK = null; sh.presYok = true; sh.hedefle(hedef(1 - r.h, null, r.h ? 30 : 70, 50));
    if (r.byr) { sh.hakemPoz('duduk', 1.6, r.h ? 60 : 40, 50); ui.duduk(); await bekle(.35); sh.poz(o, 'uzul', 1.6); await bekle(.6); sh.odak(r.h, 1.2); return bekle(1.15); }
    ui.sevin(r); await bekle(r.gec ? 1.7 : 2); tekB = sh.kesit(sonSut - 2.6, sonSut + 1.9); if (r.gec) { sh.bayrak(r.h, 3.4); sh.hakemPoz('duduk', 1.6, r.h ? 60 : 40, 50); ui.duduk(); sh.odak(r.h, 1.4); await bekle(1.35); }
  }
  /* Golden önce topsuz faul: iten rakibine yanaşır, iter */
  const itele = async ([p, k]) => { const y = sh.yer(p); if (sh.uzaklik(k, y.x, y.y) > 2.2) sh.sur(k, y.x + (k.t ? .9 : -.9), y.y + 1.2, 7.5); await sh.bekleK(() => { const b = sh.yer(k); return sh.uzaklik(p, b.x, b.y) < 1.9; }, 1400); if (!sh.yerde(p)) sh.it(p, k); };
  async function varBak(S, i) {
    const q = S[i], nd = q.k === 'pen' ? 'pen' : q.nd, hizli = sh.hiz > 3; sh.presYok = true; mac.akt = null; ui.adim(q); sh.hakemPoz('kulak', 2.6); sh.odak('h', 1.9); sh.tabela('VAR', VARAD[nd]); await bekle(1.7);
    if (nd === 'ofsayt' && olc) { await sh.donuk(olc, 3.2); olc = null; }
    else { const s = nd === 'pen' ? sh.an() - 1.1 : sonSut + 1, B = hizli ? [] : sh.kesit(s - (nd === 'pen' ? 2.8 : 3.4), s); if (B.length > 30) await sh.anTekrar(B); else await bekle(1.3); }
    sh.hakemPoz('varG', 2.4); sh.odak('h', 2.6); await bekle(1.5); sh.tabela('VAR', nd === 'pen' ? (q.ok ? 'PENALTI' : 'PENALTI YOK') : q.ok ? 'GOL GEÇERLİ' : 'GOL İPTAL', q.ok ? '#1d9a54' : '#d92f2f'); await bekle(.8); bekle(2.4).then(() => sh.tabela());
  }
  async function iptalEt(S, i) {
    const q = S[i]; sh.presYok = true; mac.akt = q.o; const ciz = async () => { if (!q.vr && olc && q.nd === 'ofsayt') { const o = olc; olc = null; await sh.donuk(o, 2.8, { hata: q.hata }); } }; if (!q.hata) await ciz();
    ui.adim(q); if (!q.vr) { sh.tabela('GOL İPTAL', NDAD[q.nd], '#d92f2f'); bekle(2.2).then(() => sh.tabela()); } if (!q.vr) { sh.hakemPoz('duduk', 1.6, q.h ? 65 : 35, 50); sh.odak('h', 1.4); await bekle(1.35); }
    if (q.o && !sh.yerde(q.o)) { sh.poz(q.o, q.hata ? 'itiraz' : 'uzul', 2); sh.cosku(1.5, q.o); } await bekle(1.5); if (q.hata) await ciz();
  }
  /* Hakem oyuncunun yanına gelir, kartını kaldırır. İtiraz edende önce oyuncu hakemin üstüne yürür */
  async function kartGoster(S, i) {
    const q = S[i], uz = () => { const a = sh.hakemYer(); return sh.uzaklik(q.o, a.x, a.y); }; sh.presYok = true; mac.akt = q.o; if (sh.yerde(q.o)) await sh.bekleK(() => !sh.yerde(q.o), 1500);
    const yak = (d, sn, kos) => sh.bekleK(() => { const p = sh.yer(q.o), a = sh.hakemYer(), dx = (p.x - a.x) * 1.05, dy = (p.y - a.y) * .68, m = Math.hypot(dx, dy) || 1; sh.hakem(p.x - dx / m * (d - .3) / 1.05, p.y - dy / m * (d - .3) / .68, 7); if (kos) sh.sur(q.o, a.x + dx / m * (d - .3) / 1.05, a.y + dy / m * (d - .3) / .68, 5.6); return m < d; }, sn);
    if (q.itiraz) { await yak(2, 3600, 1); const a = sh.hakemYer(), p = sh.yer(q.o); sh.sur(q.o, p.x, p.y, .5); sh.bak(q.o, a.x, a.y, 2.6); sh.poz(q.o, 'itiraz', 2.4); sh.hakem(a.x, a.y, .5); ui.adim({ sn: q.sn }); await bekle(1.5); } else if (!q.kavga || uz() > 5) await yak(2.6, q.kavga ? 900 : 2200);
    const p = sh.yer(q.o), a = sh.hakemYer(); sh.hakem(a.x, a.y, .5); sh.sur(q.o, p.x, p.y, .5); sh.bak(q.o, a.x, a.y, 1.6); sh.hakemPoz('kartG', 1.7, p.x, p.y, q.kart); sh.odakKart(q.o, q.kavga ? 1.7 : 1.9); await bekle(.5); sh.kart(q.o, q.kart); ui.adim(q); if (q.kart === 'k') bekle(.5).then(() => { sh.poz(q.o, 'uzul', 1.5); sh.sur(q.o, p.x + (50 - p.x) * .3, p.y < 50 ? 2 : 98, 2.2); }); await bekle(q.kavga ? 1.1 : 1.3); if (!(S[i + 1] && S[i + 1].tip === 'kart')) sh.hakem();
  }
  /* Kavga: iki oyuncu burun buruna gelir, yakındakiler araya girer, itişme sürer, hakem koşar */
  async function kavgaCikar(S, i) {
    const q = S[i], d = q.o, o = q.karsi, c0 = sh.yer(o), c = { x: kis(c0.x, 6, 94), y: kis(c0.y, 8, 92) }; ui.adim(q); sh.presYok = true; sh.kavga = true; mac.akt = null; await sh.bekleK(() => !sh.yerde(o) && !sh.yerde(d), 1700);
    const yan = d.t ? 1 : -1, yakin = t => mac.sahadakiler(mac.tk[t]).filter(k => k[1] > 0 && k[0] !== d && k[0] !== o).map(k => k[0]).sort((a, b) => sh.uzaklik(a, c.x, c.y) - sh.uzaklik(b, c.x, c.y)).slice(0, 4), kg = S.slice(i + 1).filter(k => k.kavga && k.o && k.o !== d && k.o !== o).map(k => k.o), T = [d.t, o.t].map(t => [...new Set([...kg.filter(k => k.t === t), ...yakin(t)])].slice(0, 5)), yer = new Map([[d, [yan * .48, 0]], [o, [-yan * .48, 0]]]);
    T.forEach((L, n) => L.forEach((k, j) => yer.set(k, [(n ? -yan : yan) * (.55 + (j % 2) * .85), (j < 2 ? -1 : j > 3 ? 0 : 1) * (.95 + (j % 2) * .7)]))); const git_ = (v = 6.6) => { for (const [k, [x, y]] of yer) if (!sh.yerde(k)) sh.sur(k, c.x + x / 1.05, c.y + y / .68, v); }; git_(); sh.hakem(c.x, c.y - 4.2, 7.4); sh.odakYer(c.x, c.y, 9, 14); await sh.bekleK(() => sh.uzaklik(d, c.x, c.y) < 1.4 && sh.uzaklik(o, c.x, c.y) < 1.4, 2200);
    const son = sh.an() + 3.6; let n = 0; while (sh.an() < son) { const A = n % 2 ? [o, ...T[1]] : [d, ...T[0]], B = n % 2 ? [d, ...T[0]] : [o, ...T[1]], j = n < 2 ? 0 : Math.floor(Math.random() * Math.min(A.length, 4)), p = A[j]; let e = null, m = 2.1; for (const k of B) { const y = sh.yer(k), u = sh.uzaklik(p, y.x, y.y); if (u < m) { m = u; e = k; } } if (e) { sh.it(p, e); } else if (p) sh.poz(p, 'itiraz', 1.4); n++; await bekle(R_(.32, .5)); git_(2.6); if (n === 3) { ui.duduk(); sh.hakemPoz('duduk', 1.5, c.x, c.y); } }
    for (const [k, [x, y]] of yer) sh.sur(k, c.x + x * 3 / 1.05, c.y + y * 2.2 / .68, 2); await bekle(.5); sh.kavga = false;
  }

  /* Önemli an. bas: ilk gösterilecek adım */
  async function an(h, tam) {
    const S = h.adim; { const q = S[0].tip === 'korner' && S.find(q => q.don && q.o && q.o.t === S[0].h); bekci = q ? q.o : null; } sh.konuk = [...new Set(S.map(q => q.o).filter(Boolean))]; const K_ = q => ['faul', 'kart', 'var', 'iptal', 'kavga', 'gol0'].includes(q.tip) || q.don || !!q.o && q.o.t !== q.h, oi = S.findIndex(q => q.of != null || q.itme); olc = null; if (!YENI[S[0].tip] && sh.ucuyor()) await sh.bekleK(() => !sh.ucuyor(), 2400); let bas = tam ? 0 : Math.max(0, S.length - (h.onem >= 3 ? 8 : h.onem >= 2 ? 6 : 5)); if (oi > 0) bas = Math.min(bas, oi - 1); while (bas && (S[bas].vurus || S[bas - 1].vurus || K_(S[bas]))) bas--;
    /* Hücum son topun yerinden başlar: top yakındaysa sahneyi kesmeden oradan sürdür */
    const yk = j => sh.topUzak(S[j].x, S[j].y); if (!tam) for (let j = bas, e = 15; j >= Math.max(0, S.length - 12); j--) if (yk(j) < e && !S[j].vurus && !(j && S[j - 1].vurus) && !K_(S[j])) { e = yk(j); bas = j; }
    const dt = YENI[S[0].tip]; if (dt && (bas < 3 || S[0].tip === 'korner' || olu && S.length < 10)) bas = 0; const kopuk = olu && bas > 0; if (dt && !bas) { await basla(S); }
    else { olu = false; vuran = null; sh.presYok = false;
      const a = S[bas], v0 = sh.tasiyan(), bag = !kopuk && v0 && v0 !== a.o && v0.t === a.h && a.o && a.o.t === a.h && yk(bas) < 42, R = hedef(a.h, null, a.x, a.y); let uz = 0, n = 0; for (const t of [0, 1]) for (const i in R[t]) { uz += sh.uzaklik(mac.tk[t].L[i], R[t][i].x, R[t][i].y); n++; }
      const kur = () => { ui.yeni && ui.yeni(); let T = .4; const g = new Set(); for (let j = bas; j < S.length; j++) { const q = S[j]; if (j > bas) T += sure(S, j); if (!q.o || g.has(q.o) || j && S[j - 1].vurus) continue; g.add(q.o); const p = R[q.o.t][q.o.i]; if (!p) continue; const dx = (p.x - q.x) * 1.05, dy = (p.y - q.y) * .68, m = Math.hypot(dx, dy), en = j === bas ? 0 : T * 4.6; if (m > en) { p.x = q.x + (p.x - q.x) * en / m; p.y = q.y + (p.y - q.y) * en / m; } } sh.yerlestir(R); sh.koy(a.x, a.y); sh.tasi(a.o); surus(a.o, a.h, 1, 50, 50); sh.isit(.35); mac.akt = a.o; ui.adim(a); };
      if (kopuk || !bag && sh.topUzak(a.x, a.y) > 16 || uz / n > 15) await sh.kes(kur, mac.tk[a.h].renk, mac.dakikaYazi(a.sn) + "'"); else if (bag) await pas(S, bas);
      else if (v0 && v0.t !== a.h && a.o.t === a.h && sh.topaUzak(a.o) < 16) await kap(S, bas);
      else { hiz(S, bas, .6); if (!v0) { const e = await topla(a.o, a.h); if (e && e !== a.o && a.o) await ver(a.o, a.x, a.y); } else if (v0 !== a.o) { const m = sh.topaUzak(a.o), tb = kis(m / 14, .25, 1.1); sh.vur(v0, a.x, a.y, tb * 1000, { kim: a.o, ay: .3, gec: .15 }); await bekle(tb + .15); } mac.akt = a.o; ui.adim(a); } }
    let havada = false; for (let i = bas + 1; i < S.length; i++) { const q = S[i], o = S[i - 1]; if (q.itme && q.tip !== 'pas' && q.tip !== 'orta') itele(q.itme);
      if (q.vurus) { sh.sutK = q.h; await sut(S, i, havada); sh.sutK = null; havada = false; i++; continue; } havada = false;
      if (q.kc || q.kk) { await kaleciyle(S, i); continue; }
      if (q.tip === 'calim' && vuran) { vuran = null; sh.presYok = false; sh.tasi(q.o); } if (q.tip === 'calim' || q.vurus) await ver(q.o, o.x, o.y);
      if (q.tip === 'calim' && q.karsi && await adamGec(S, i)) continue;
      if (q.tip === 'calim') { if (q.bire) sh.bire = 1 - q.h; hiz(S, i, 1); const T = kis(sh.uzaklik(q.o, q.x, q.y) / 6.6, .5, 2.3); sh.sur(q.o, q.x, q.y, 6.9); await bekle(Math.min(.28, T * .3)); q.tas || sh.gec(); ui.adim(q); mac.akt = q.o; await sh.bekleK(() => { if (!sh.yolda()) sh.sur(q.o, q.x, q.y, 6.9); return sh.uzaklik(q.o, q.x, q.y) < 1.8; }, T * 1000); }
      else if (q.tip === 'kap' && Math.hypot(q.x - o.x, q.y - o.y) < 1.5) await kap(S, i); else if (q.tip === 'faul') await kap(S, i, 1);
      else if (q.tip === 'kart') await kartGoster(S, i); else if (q.tip === 'var') await varBak(S, i); else if (q.tip === 'iptal') await iptalEt(S, i); else if (q.tip === 'kavga') await kavgaCikar(S, i);
      else if (q.gol) { /* VAR'ın onayladığı gol ya da kendi kalesine */ if (q.kendi) { const yn = q.h ? -1 : 1, m = sh.topUzak(q.x, q.y), t = kis(m / 13, .25, .8); sonSut = sh.an(); sh.ucur(q.x + yn * 1.5, q.y, t * 1000, { z: q.z, kay: .03 }); const kl = mac.kaleci(mac.tk[1 - q.h]); if (kl) bekle(Math.min(.15, t * .4)).then(() => sh.uzan(kl, q.x - yn, q.y, .8, .3, { eksik: .7 })); await bekle(t); sh.ag(q.y); bekle(.4).then(() => sh.poz(q.o, 'uzul', 1.7)); } ui.sonuc(q); await bekle(.4); sh.sutK = null; await ui.gol(q, sonSut, null, q.onay ? tekB : undefined); }
      else { havada = await pas(S, i); if (q.tip === 'kap' && i === S.length - 1) { const t = celme(q); if (t) await bekle(Math.min(t + .15, 1.7)); } if (q.tip === 'ofsayt') { const R = hedef(1 - q.h, null, topX(), topY()); sh.hedefle(R); sh.birak(); bekle(.25).then(() => q.o && sh.poz(q.o, 'uzul', 1.4)); sh.hakemPoz('duduk', 1.6, q.h ? 70 : 30, 50); await bekle(.8); if (olc) { await sh.donuk(olc, 2.6); olc = null; } } if (q.tip === 'ofsayt' || q.tip === 'tac' || q.tip === 'aut') await bekle(.6); } }
    if (S[0].tip === 'korner' && !S.some(q => q.gol)) { const v = sh.tasiyan(); if (v) surus(v, v.t, 1.6, 50, 50); await bekle(1.3); }   // kornerin sonu görünsün, sahne hemen kesilmesin
    sh.presYok = false; sh.bire = -1; vuran = null; sh.hakem(); const sn = S[S.length - 1], gol = S.some(q => q.gol); olu = gol || !sn.devam && ['tac', 'aut', 'faul', 'kart', 'ofsayt', 'iptal', 'var', 'kavga'].includes(sn.tip) || !!(mac.bas && YENI[mac.bas.tur === 'aut' ? 'kale' : mac.bas.tur]); gs = { yas: 0, sur: R_(.5, 1.1), sah: 0 };
  }

  /* Oyun durduysa yeniden başlatma: topu kullanacak oyuncu yerine yürür, top oraya konur (taçta eline alır). Oyuncu yerinde değilken vuruş yapılmaz */
  const YENI = { tac: 1, kale: 1, serbest: 1, santra: 1, korner: 1, penalti: 1 };
  const yeri = a => { const tac = a.tip === 'tac', kr = a.tip === 'korner', y = tac ? (a.y < 50 ? -.9 : 100.9) : a.y, ys = a.h ? 1 : -1; return tac ? [a.x, y, a.x, y] : [a.x, a.y, a.x + (kr ? 1.2 : 2.6) * ys, a.y + (kr ? 1.5 : 1) * (a.y < 50 ? -1 : 1)]; };
  /* Kaleye yakın serbest vuruşta baraj kurulur */
  const barajDiz = (R, a, vurus) => { brj = []; const kx = a.h ? 0 : 105, x = a.x * 1.05, y = a.y * .68, m = Math.hypot(kx - x, 34 - y); if (a.tip !== 'serbest' || m > (vurus ? 44 : 32)) return R; const ux = (kx - x) / m, uy = (34 - y) / m, sv = 1 - a.h, L = mac.sahadakiler(mac.tk[sv]).filter(q => q[1] > 0).map(q => q[0]).sort((p, q) => q.oz[5] - p.oz[5]).slice(0, m < 25 ? 5 : m < 33 ? 4 : 2); brj = L; L.forEach((o, n) => { const k = (n - (L.length - 1) / 2) * .62; if (R[sv][o.i]) R[sv][o.i] = { x: (x + ux * 9.3 - uy * k) / 1.05, y: (y + uy * 9.3 + ux * k) / .68 }; }); return R; };
  const duranDiz = (a, vurus, S) => { const R = hedef(a.h, null, a.x, a.y), y = yeri(a); if (S && serOrt(S)) serDiz(R, S, 0); if (a.tip === 'penalti') penDiz(R, a.h); if (a.tip === 'korner') kornerDiz(R, a.h, a.o, a.y, 0); acil(R, a);
    barajDiz(R, a, vurus); R[a.o.t][a.o.i] = { x: y[2], y: y[3] }; return R; };
  async function basla(S) {
    const a = S[0], o = a.o; let [tx, ty, ox, oy] = yeri(a); if (a.tip === 'serbest' && !sh.ucuyor() && sh.topUzak(tx, ty) < 5) { const qx = topX(), qy = topY(); if (qx > 1 && qx < 99 && qy > 1 && qy < 99) { ox += qx - tx; oy += qy - ty; tx = qx; ty = qy; } } const R = S.diz || duranDiz(a, S[1] && S[1].vurus, S), tac = a.tip === 'tac', m = sh.uzaklik(o, ox, oy); olu = false; sh.presYok = true; mac.akt = null; ui.adim({ sn: a.sn }); gs.sah = 0;
    const kur = () => { ui.yeni && ui.yeni(); sh.yerlestir(R); sh.koy(tx, ty); };
    /* Ceza sahasına gönderilecek toplarda oyuncular uzaktaysa yerleşmeleri beklenmez, görüntü kesilir */
    const gelen = serOrt(S) && S[1].o && R[S[1].o.t][S[1].o.i], dag = gelen ? Math.max(sh.uzaklik(S[1].o, gelen.x, gelen.y) - 5, [0, 1].reduce((n, t) => n + mac.sahadakiler(mac.tk[t]).reduce((n, [q]) => n + sh.uzaklik(q, R[t][q.i].x, R[t][q.i].y), 0), 0) / 22) : 0;
    if (m > 17 || dag > 9 || sh.topUzak(tx, ty) > 26 || a.tip === 'kale' && m > 5) await sh.kes(kur, mac.tk[a.h].renk, mac.dakikaYazi(a.sn) + "'");
    else {
      sh.hedefle(R, [[o, ox, oy, m / 8 + .3]]); const tm = sh.topUzak(tx, ty); await sh.bekleK(() => sh.uzaklik(o, ox, oy) < 11, 1500);
      if (tm > .3) { sh.yeniTop(tx, ty); await bekle(.3); } else sh.koy(tx, ty);
      await sh.bekleK(() => sh.uzaklik(o, ox, oy) < .9, 3500); if (sh.uzaklik(o, ox, oy) > 2.5) await sh.kes(kur, mac.tk[a.h].renk);
    }
    vuran = o; mac.akt = o; ui.adim(a); if (tac) { sh.elde(o); await bekle(.2); } else await bekle(a.tip === 'penalti' ? 1.1 : a.tip === 'korner' ? 2.4 : a.tip === 'serbest' && Math.abs((a.h ? 0 : 100) - a.x) < 30 ? 1.4 : .1);
  }

  /* Oyunun içinden pas seçimi: boştaki, öndeki ve pas yolu açık olan arkadaş aranır; geriye yalnızca baskı altında oynanır */
  const rakipUz = (t, x, y) => { let e = 99, k = null; for (const [o] of mac.sahadakiler(mac.tk[1 - t])) { const p = sh.yer(o), d = Math.hypot((p.x - x) * 1.05, (p.y - y) * .68); if (d < e) { e = d; k = o; } } return [e, k]; };
  const pasSec = (v, kx, ky, bas) => {
    const b = sh.yer(v), yn = v.t ? -1 : 1, D = mac.sahadakiler(mac.tk[1 - v.t]).map(q => sh.yer(q[0])), kl = mac.kaleci(mac.tk[v.t]); let en = null, ep = -1e9;
    for (const [o, k] of mac.sahadakiler(mac.tk[v.t])) { if (o === v || k === 0 && !(bas && (v.t ? 100 - b.x : b.x) < 26)) continue; const p = sh.yer(o), ux = (p.x - b.x) * 1.05, uy = (p.y - b.y) * .68, m = Math.hypot(ux, uy), il = ux * yn; if (m < 5 || m > 38) continue;
      let yol = 9, ac = 9; for (const d of D) { const dx = (d.x - b.x) * 1.05, dy = (d.y - b.y) * .68, w = kis((dx * ux + dy * uy) / m / m, .08, 1), q = Math.hypot(dx - ux * w, dy - uy * w); if (q < yol) yol = q; const r = Math.hypot(dx - ux, dy - uy); if (r < ac) ac = r; }
      const pu = kis(il, -14, 17) * .55 + Math.min(ac, 7) * 1.1 + Math.min(yol, 3) * 3 - Math.abs(m - 15) * .3 - Math.hypot(p.x - kx, p.y - ky) * .12 - (il < -3 ? (bas ? 3 - il * .25 : 16) : 0) - kis(((v.t ? 100 - p.x : p.x) - 66) * 1.2, 0, 24) - (o === gs.onceki ? 5 : 0) + (v.oz[2] - 60) * .02 * Math.min(yol, 3) + R_(0, 3.5); if (pu > ep) { ep = pu; en = [o, p, m]; } }
    return [en, ep]; };
  /* Önemsiz bölüm: saat hızlı akar ama top ayaktan ayağa gerçek hızda dolaşır. Top takımlar arasında ancak kapılarak el değiştirir */
  async function gecis(h) {
    const S = h.adim, a = S[S.length - 1], b = S[0], DT = .32; mac.akt = null; sh.konuk = [b.o];
    if (olu) { if (YENI[b.tip]) await basla(S); else { olu = false; if (!sh.tasiyan() && !sh.ucuyor() && (topX() < 0 || topX() > 100 || topY() < 0 || topY() > 100)) await sh.kes(() => { ui.yeni && ui.yeni(); const R = hedef(b.h, null, b.x, b.y); if (b.o && R[b.o.t][b.o.i]) R[b.o.t][b.o.i] = { x: b.x, y: b.y }; sh.yerlestir(R); sh.koy(b.x, b.y); sh.tasi(b.o); }, mac.tk[b.h].renk, mac.dakikaYazi(b.sn) + "'"); } }
    ui.adim({ sn: a.sn }); if (sh.ucuyor()) { const k = sh.top.kim; sh.hedefle(hedef(k ? k.t : h.t, null, kis(sh.top.hx / 1.05, 8, 92), kis(sh.top.hy / .68, 6, 94)), k ? [[mac.tk[k.t].L[k.i], sh.top.hx / 1.05, sh.top.hy / .68, .6]] : []); gs.yas = 0; return bekle(DT); }
    let v = vuran || sh.tasiyan(); const duruk = !!vuran, elde = sh.top.mod === 'el';
    if (!v) { let e = null, m = 1e9; for (const t of [0, 1]) for (const [o] of mac.sahadakiler(mac.tk[t])) { const d = sh.topaUzak(o); if (d < m) { m = d; e = o; } } sh.presYok = false; if (e) { sh.sur(e, topX(), topY(), 7.6); await sh.bekleK(() => { if (sh.tasiyan()) return true; sh.sur(e, topX(), topY(), 7.6); return sh.topaUzak(e) < 1.3; }, 2500); if (!sh.tasiyan()) sh.tasi(e); gs = { yas: 0, sur: R_(.4, 1), sah: 0 }; } return; }
    if (sh.yerde(v)) { sh.hedefle(hedef(v.t, null, kis(topX(), 20, 80), 50)); gs = { yas: 0, sur: R_(.6, 1.2), sah: 0 }; return bekle(DT); }
    const t = v.t, bx = topX(), by = topY(), il = t ? 100 - bx : bx, kl = v === mac.kaleci(mac.tk[t]), hx = t === h.t ? (t ? 100 - a.x : a.x) : il + 8, ilH = kis(Math.max(hx, il + 4), 8, 66), kx = kis(t ? 100 - ilH : ilH, 8, 92), ky = kis(by + kis(a.y - by, -16, 16), 8, 92), R = hedef(t, null, kis(bx + (kx - bx) * .6, 8, 92), ky, bx), [ru, rk] = rakipUz(t, bx, by), baskiVar = ru < 2.8;
    if (duruk && YENI[b.tip]) acil(R, b);
    gs.yas += DT; gs.sah = (gs.sah || 0) + DT; sh.hedefle(R);
    /* top el değiştirir: ayağa müdahale ya da araya girme */
    if (!duruk && !kl && (h.t !== t && gs.sah > 2.2 || il > 68 && gs.sah > .2)) { if (rk && (ru < 7 || il > 72)) { surus(v, t, .7, kx, ky, 66); for (let n = 0; n < (il > 72 ? 12 : 4) && sh.topaUzak(rk) > 1.5; n++) { sh.sur(rk, topX(), topY(), 8.2); await sh.bekleK(() => sh.topaUzak(rk) < 1.5, 280); } if (sh.topaUzak(rk) < 2.4) { sh.poz(rk, 'pas', .35); sh.tasi(rk); gs = { yas: 0, sur: R_(.5, 1), sah: 0 }; return; } }
      const [en] = pasSec(v, kx, ky, false); if (en) { const [, k] = rakipUz(t, en[1].x, en[1].y), p = k && sh.yer(k); if (p) { const x = (p.x + en[1].x) / 2, y = (p.y + en[1].y) / 2, m = Math.hypot((x - bx) * 1.05, (y - by) * .68), tb = kis(m / 15, .4, 1.8); sh.hedefle(R, [[k, x, y, tb + .15]]); sh.vur(v, x, y, tb * 1000, { kim: k, ay: .32, gec: .15, yay: m > 29 ? 3 : 0 }); gs = { yas: 0, sur: R_(.5, 1), sah: 0 }; return bekle(DT); } } }
    if (!duruk && gs.yas < gs.sur * (baskiVar ? .4 : 1)) { surus(v, t, 1.4, kx, ky, 66); return bekle(DT); }
    const [en, pu] = pasSec(v, kx, ky, baskiVar || kl); if (!duruk && (!en || pu < 7 && !baskiVar && gs.yas < 3.2)) { surus(v, t, 1.4, kx, ky, 66); return bekle(DT); }
    if (!en) { if (duruk) { vuran = null; sh.presYok = false; sh.tasi(v); } return bekle(DT); }
    const [o, p, m] = en, ile = kl || elde ? 0 : t ? -2.5 : 2.5, x = duruk && b.tip === 'kale' && mac.yl < 2019 && Math.abs(p.y - 50) < 31 ? (t ? Math.min(p.x, 82) : Math.max(p.x, 18)) : kis(p.x + ile, 3, 97), tb = kis(m / 15, .35, 2), top = elde ? .45 : .15; sh.hedefle(R, [[o, x, p.y, tb + top]]);
    if (duruk && !elde) { sh.sur(v, bx + (t ? .5 : -.5), by, 5); await sh.bekleK(() => sh.topaUzak(v) < 1.1, 1400); }
    if (elde) { await taciAt(v, x, p.y, tb, o); } else sh.vur(v, x, p.y, tb * 1000, { kim: o, ay: .32, yay: m > 27 ? 3 : 0, gec: .15, guclu: m > 27 });
    vuran = null; sh.presYok = false; gs = { yas: 0, sur: R_(.7, 1.8), sah: gs.sah, onceki: v }; return bekle(DT);
  }
  const taciAt = async (v, x, y, tb, o, z = 0) => { sh.bak(v, x, y, .9); await bekle(.22); sh.poz(v, 'tac', 1.05); await bekle(.45); sh.ucur(x, y, tb * 1000, { kim: o, yay: .5 + tb * .5, z }); };
  /* kip 0: kısa özet (goller ve büyük fırsatlar, yaklaşık 4 dakika), 1: geniş özet, 2: tüm maç.
     Kısa özette önemsiz hücumların yarısı oynatılmaz, saat ilerler; top oyunda kalır */
  let say = 0, gorOnce = false; const oynat = (h, kip = 0) => { sh.sutK = null; h.goruldu = true; if (kip === 2) return an(h, true); if (h.onem >= (kip ? 1 : 2) || h.adim[0].tip === 'korner' && (kip || olu && gorOnce || h.adim.some(a => a.vurus)) || h.onem && olu && h.adim[0].tip === 'serbest' && h.adim.some(a => a.vurus)) { say = 0; gorOnce = true; return an(h); } h.goruldu = gorOnce = false; if (!kip && !olu && say++ % 2) return null; return gecis(h); };
  return { an, gecis, oynat };
};
