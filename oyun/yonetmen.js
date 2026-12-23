'use strict';
/* Yönetmen: motorun verdiği hücum adımlarını kesintisiz bir sahneye çevirir.
   Kural: topu alacak ya da vuracak oyuncu önceden koşmaya başlar, top ona yetişecek zamanda çıkar. Kimse yerinde değilken kafa ya da vole vurmaz.
   sh: SAHA, mac: MOTOR.Mac, hedef(hucum, null, x, y): dizilişteki yerler, ui: { adim, sonuc, gol } ekrandaki yazılar */
const YONETMEN = (sh, mac, hedef, ui) => {
  const kis = MOTOR.kis, R_ = (a, b) => a + Math.random() * (b - a), bekle = s => sh.bekle(s * 1000);
  /* Havadan vuruşlar: topun yüksekliği, hareketin vuruştan kaç saniye önce başladığı, süresi */
  const HAVA = { kafa: [2.5, .3, .62], ucankafa: [1.3, .24, 1.35], vole: [1.05, .3, 1], rovesata: [2.2, .42, 1.5] };
  const git = (o, x, y) => { const d = sh.uzaklik(o, x, y); return d < 1 ? 0 : d / 7.6 + .4; }, topX = () => sh.top.x / 1.05, topY = () => sh.top.y / .68;
  let vuran = null, olu = false, gs = { yas: 0, sur: 1, sah: 0 };   // vuran: duran topun başındaki

  /* İki adım arasının yaklaşık süresi; ilerideki koşuların zamanını bulmak için */
  const sure = (S, j) => { const a = S[j], o = S[j - 1]; if (!o) return .5; const m = Math.hypot((a.x - o.x) * 1.05, (a.y - o.y) * .68); return a.vurus ? .4 : a.tip === 'calim' ? m / 6.5 : m / 16 + .95; };
  const kosular = (S, i, T) => { const K = [], g = new Set(); for (let j = i; j < Math.min(S.length, i + 4); j++) { const a = S[j]; if (j > i) T += sure(S, j); if (!a.o || g.has(a.o) || S[j - 1] && S[j - 1].vurus || a.tip === 'tac' || a.tip === 'aut') { if (S[j - 1] && S[j - 1].vurus) break; continue; } g.add(a.o); if (j === i || git(a.o, a.x, a.y) > T - .5) K.push([a.o, a.x, a.y, Math.max(T, .3)]); } return K; };
  /* Korner yerleşimi. Hücum edenler ceza sahasının dışından koşuya kalkar (kos: 0 bekleyiş, 1 koşu); savunanların beşi adam tutar, biri ön direği, biri altı pasın ortasını, biri dönen topu bekler.
     Yerler: [kaleye doğru x, ön direk tarafı artı olmak üzere y farkı]. ky: köşenin tarafı */
  const KHUC = [[92, -4], [91, 6], [88, -12], [94.5, 2], [88, 1], [81, -2]], KBAS = [[83, -7], [82, 4], [81, -15], [91, 3], [80, -1], [77, -2]], KSAV = [[98, 6], [95.6, .5], [83.5, 3]];
  const kornerDiz = (R, h, top, ky, kos) => { const s = ky < 50 ? -1 : 1, koy = (o, x, y) => { if (R[o.t][o.i]) R[o.t][o.i] = { x: h ? 100 - x : x, y: 50 + y * s }; }, L = t => mac.sahadakiler(mac.tk[t]).filter(q => q[1] > 0 && q[0] !== top).map(q => q[0]).sort((p, q) => q.oz[5] - p.oz[5]), Y = kos ? KHUC : KBAS;
    L(h).slice(0, 6).forEach((o, n) => koy(o, ...Y[n])); L(1 - h).slice(0, 8).forEach((o, n) => { if (n > 4) return koy(o, ...KSAV[n - 5]); const [x, y] = Y[n], dx = (100 - x) * 1.05, dy = -y * .68, m = Math.hypot(dx, dy) || 1; koy(o, x + dx / m * 1.5 / 1.05, y + dy / m * 1.5 / .68); }); };
  const penDiz = (R, h) => { for (const t of [0, 1]) for (const n in R[t]) if (+n !== mac.tk[t].ilk[0]) R[t][n].x = h ? Math.max(R[t][n].x, 19.5) : Math.min(R[t][n].x, 80.5); };
  /* Karşı karşıya kalınan pozisyonda savunmacılar forvetin önünde değil arkasındadır, peşinden koşarlar */
  const arkada = (R, a) => { const kl = mac.tk[1 - a.h].ilk[0], yn = a.h ? -1 : 1, D = R[1 - a.h]; let n = 0; for (const i in D) if (+i !== kl) { const p = D[i], on = (p.x - a.x) * yn; if (on > -2.5) { p.x = kis(a.x - yn * (3 + n * 1.6), 2, 98); p.y += (p.y >= a.y ? 1 : -1) * 3; n++; } } return R; };
  const hiz = (S, i, T) => { const a = S[i], R = hedef(a.h, null, a.x, a.y); { const b = S[i].bire ? S[i] : S[i + 1] && S[i + 1].bire ? S[i + 1] : null; if (b) arkada(R, b); } if (a.tip === 'penalti') penDiz(R, a.h); if (S[0].tip === 'korner' && i < 2) kornerDiz(R, S[0].h, S[0].o, S[0].y, i); sh.hedefle(R, kosular(S, i, T)); return R; };
  /* Topla ilerleme: kaleye doğru, sıradaki topun gideceği yana hafif açılarak */
  const surus = (v, h, sn, hx, hy, ust = 200) => { if (!v) return; const p = sh.yer(v), yon = h ? -1 : 1, kale = h ? p.x : 100 - p.x, kl = v === mac.kaleci(mac.tk[v.t]), m = Math.min((kl ? 1.2 : 4.9) * sn, Math.max(0, ust - 100 + kale) - 2); let dx = yon, dy = kis((hy - p.y) * .012, -.45, .45); if (100 - kale >= ust) { sh.sur(v, p.x + yon * .6, p.y + (hy > p.y ? 1 : -1) * 2.5, 2.4); return; } if (kale < 13) { dx *= .25; dy = kis((50 - p.y) * .03, -.8, .8); } sh.sur(v, p.x + dx * (m + 2), p.y + dy * (m + 2) * 1.4, kl ? 1.6 : kis((m + 2) / Math.max(.3, sn) * 1.15, 1.8, 4.9)); };

  /* Sahipsiz topa oyuncu koşar; top kendiliğinden kimseye gitmez */
  const topla = async (o, t) => { let e = o; if (!e || sh.topaUzak(e) > 9) for (const [q, k] of mac.sahadakiler(mac.tk[t])) if (k > 0 && (!e || sh.topaUzak(q) < sh.topaUzak(e) - 1)) e = q; if (!e) return null; if (sh.ucuyor()) await sh.bekleK(() => !sh.ucuyor(), 1500); if (sh.tasiyan()) return sh.tasiyan(); await sh.bekleK(() => { sh.sur(e, topX(), topY(), 8.2); return sh.topaUzak(e) < 1.3; }, 3200); sh.tasi(e); return e; };
  /* Pas, orta, uzun top, araya giren savunmacı, taç ve aut: top bir yere gider */
  async function pas(S, i) {
    const a = S[i], nx = S[i + 1]; const sek = i && (S[i - 1].tip === 'kurtaris' || S[i - 1].tip === 'direk'); if (sek && a.o) { mac.akt = a.o; await sh.bekleK(() => !sh.ucuyor(), 1700); await topla(a.o, a.h); ui.adim(a); return false; }
    if (!vuran && sh.yolda()) await sh.bekleK(() => !sh.yolda(), 2500); const v = vuran || sh.tasiyan() || await topla(S[i - 1] && S[i - 1].o, S[i - 1] && S[i - 1].o ? S[i - 1].o.t : a.h), disari = a.tip === 'tac' || a.tip === 'aut', al = disari ? null : a.o, m = sh.topUzak(a.x, a.y); if (v && sh.yerde(v)) await sh.bekleK(() => !sh.yerde(v), 2600);
    let kf = a.tip === 'orta' && nx && nx.vurus && HAVA[nx.stil]; const yuk = a.tip === 'orta', tb = yuk ? kis(m / 18, .95, 1.75) : m > 29 ? kis(m / 20, 1.1, 2) : kis(m / 15.5, .38, 1.8), ge = al ? git(al, a.x, a.y) : 0;
    const enAz = vuran ? .55 : m < 9 && Math.random() < .35 ? .12 : R_(.4, .85), tut = kis(ge - tb - .16, enAz, kf ? 3 : 1.7); hiz(S, i, tut + tb + .16);
    const el = sh.top.mod === 'el'; if (vuran) { const p = sh.yer(vuran); sh.hedefle({ 0: {}, 1: {} }, [[vuran, p.x, p.y, 1]]); }
    if (el) await bekle(Math.max(.1, tut - .6)); else if (vuran) { await bekle(Math.max(.1, tut - .42)); const kos = () => sh.sur(vuran, topX() + (a.h ? .5 : -.5), topY(), 5.4); kos(); await bekle(.3); await sh.bekleK(() => { kos(); return sh.topaUzak(vuran) < 1.1; }, 2500); } else { surus(v, a.h, tut, a.x, a.y, i && S[i - 1].o === v ? Math.max(74, (a.h ? 100 - S[i - 1].x : S[i - 1].x) + 1.5) : 82); await bekle(tut); }
    if (al && kf) await sh.bekleK(() => git(al, a.x, a.y) < tb + .2, 1800);
    if (kf && git(al, a.x, a.y) > tb + .7) kf = null;   // yetişemediyse ayağıyla alır
    const ay = { gec: .16, kim: al, kay: disari ? .75 : .4, ay: yuk || m > 29 ? 0 : .32, yay: yuk ? 2.6 + m * .03 : m > 29 ? 3.2 : 0, z: kf ? kf[0] : 0, guclu: yuk || m > 24 };
    let gv = 0; el ? await taciAt(v, a.x, a.y, tb, al, kf ? kf[0] : 0) : !v ? sh.ucur(a.x, a.y, tb * 1000, { ...ay, gec: 0 }) : (gv = sh.vur(v, a.x, a.y, tb * 1000, ay)); vuran = null; sh.presYok = false; const top = tb + gv;
    if (kf) { const st = nx.stil; bekle(Math.max(.02, top - kf[1])).then(() => { if (sh.uzaklik(al, a.x, a.y) < 5) { sh.poz(al, st, kf[2]); if (st === 'rovesata') sh.agirCekim(1.3); } }); }
    if (a.bire) sh.bire = 1 - a.h; await bekle(top); if (al && !kf) await sh.bekleK(() => !sh.yolda(), 1600); mac.akt = disari ? null : a.o; ui.adim(a); return !!kf;
  }
  /* Rakip topu ayağa basarak alır */
  async function kap(S, i, faul) {
    const a = S[i], v = sh.tasiyan(); hiz(S, i, .8); if (v && v !== a.o) { surus(v, 1 - a.o.t, .9, a.x, a.y); const p = sh.yer(v); sh.sur(a.o, p.x + (v.t ? -1.6 : 1.6), p.y, 7.8); }
    for (let n = 0; n < 5 && sh.topaUzak(a.o) > 1.6; n++) { sh.sur(a.o, topX(), topY(), 8.2); await sh.bekleK(() => sh.topaUzak(a.o) < 1.6, 330); }
    ui.adim(a); mac.akt = a.o; if (!faul) { sh.poz(a.o, 'pas', .35); sh.tasi(a.o); return bekle(.2); }
    const yn = v ? Math.sign(topX() - sh.yer(a.o).x) || 1 : 1; sh.presYok = true; sh.poz(a.o, 'kayma', 1.15); await bekle(.14); if (v) sh.poz(v, 'yat', 1.9); sh.birak(yn * 3, R_(-2, 2)); return bekle(1.25);
  }
  /* Şut ve sonucu tek harekettir: gerilme, vuruş, topun uçuşu, kalecinin uzanışı */
  async function sut(S, i, havada) {
    const a = S[i], r = S[i + 1], o = a.o, stil = havada && HAVA[a.stil] ? a.stil : null, yon = a.h ? -1 : 1, kl = mac.kaleci(mac.tk[1 - a.h]); mac.akt = o;
    const fr = !!vuran && a.tip === 'sut' && Math.abs(a.y - 50) + Math.abs((a.h ? 100 - a.x : a.x) - 89.5) > .5; if (vuran) { ui.adim(a); await bekle(.25); const kos = () => sh.sur(o, topX() - yon * .4, topY(), 6); kos(); await bekle(.3); await sh.bekleK(() => { kos(); return sh.topaUzak(o) < 1.05; }, 2000); }
    /* Kaleci ve şutun önüne girecek savunmacı, şutör topu sürerken yerini alır. Şutör onları durup beklemez */
    const kYer = () => { const kx = a.h ? 0 : 100, dx = (topX() - kx) * 1.05, dy = (topY() - 50) * .68, m = Math.hypot(dx, dy) || 1, of = Math.min(2.2, m * .4); return [kx + dx / m * of / 1.05, 50 + dy / m * of / .68]; }, kHaz = !kl || r.tip === 'blok' || a.stil === 'bos' ? () => true : () => { if (sh.yerde(kl)) return false; const y = kYer(), d = sh.uzaklik(kl, ...y); if (d > 1.8) sh.sur(kl, ...y, 8.2); return d < 2.6; };
    const bYer = () => { const bx = topX(), by = topY(), L = Math.hypot((100 * (a.h ? 0 : 1) - bx) * 1.05, (50 - by) * .68) || 1; return [bx + yon * 3 * Math.abs(100 * (a.h ? 0 : 1) - bx) / L, by + (50 - by) * 3 / L]; }, bHaz = r.tip !== 'blok' || !r.o ? () => true : () => { const c = bYer(), d = sh.uzaklik(r.o, c[0], c[1]); if (d > .8) sh.sur(r.o, c[0], c[1], 9); return d < 1.5; };
    const duran = !!vuran, hazirlan = () => { const x = kHaz(), y = bHaz(); return x && y; }; hazirlan();
    if (duran) await sh.bekleK(hazirlan, 1300);
    else if (!stil) { if (sh.topaUzak(o) > 1.3) { await sh.bekleK(() => { hazirlan(); sh.sur(o, topX(), topY(), 8); return sh.topaUzak(o) < 1.2; }, 3000); sh.tasi(o); } const u = (a.h ? topX() : 100 - topX()) * 1.05, g = u > 15 ? R_(.35, .6) : .18, t0 = sh.an(), ust = r.tip === 'blok' ? 1.1 : u < 9 ? .35 : .75; surus(o, a.h, g + .5, 50, 50); await sh.bekleK(() => { const hz_ = hazirlan(), s = sh.an() - t0; surus(o, a.h, .7, 50, 50); if (s > g - .22) sh.bak(o, r.x, r.y, .2);   /* son adımda gövde kaleye döner */ return s >= g && hz_ || s >= g + ust; }, 3000); ui.adim(a); } else ui.adim(a);
    vuran = null; const gx = r.gol ? r.x + yon * 1.5 : r.tip === 'aut' ? r.x + yon * 2 : r.x, m = sh.topUzak(gx, r.y), asir = a.stil === 'asirtma', bosK = a.stil === 'bos', t = kis(m / (asir || bosK ? 14 : stil ? 19 : kis(25 + (o.oz[1] - 70) * .22, 21, 32)), asir ? .9 : .28, 1.35), gec = stil ? 0 : bosK || m < 8 ? .2 : .26;
    const z = r.z ?? .8, celdi = r.tip === 'kurtaris' && !!r.celdi, sek = r.tip === 'kurtaris' && S[i + 2] && S[i + 2].tip === 'pas', tut = r.tip === 'kurtaris' && !celdi && !sek && r.o === kl, as = sh.an();
    /* Kalecinin topla buluşacağı yer: topun yolu üstünde, kalecinin durduğu derinlikte. Kurtarışta top oraya kadar gelir */
    let hx = gx, hy = r.y, hz = r.tip === 'blok' ? .4 : z, ht = t; const bx = topX(), by = topY(), yay = asir ? 2.4 : fr ? 1.5 : m > 17 && !stil ? .35 : 0, fal = stil || asir ? 0 : fr ? R_(1, 2.2) * (r.y > by ? -1 : 1) * (Math.abs(r.y - by) < 3 ? .5 : 1) : Math.random() < ((o.yt && o.yt.f > 85) ? .5 : .2) && (Math.abs(a.y - 50) > 9 || m > 19) ? R_(.4, 1.3) * (Math.random() < .75 ? -1 : 1) * Math.sign((gx - bx) * (r.y - by) || 1) : 0;
    if (kl && r.tip !== 'blok' && !bosK) {
      const p = sh.yer(kl), ux = (gx - bx) * 1.05, uy = (r.y - by) * .68, w = kis((((p.x - bx) * 1.05) * ux + ((p.y - by) * .68) * uy) / (ux * ux + uy * uy || 1), .35, 1), cx = bx + (gx - bx) * w, cy = by + (r.y - by) * w, cz = Math.max(.12, kis(z, 0, 2.5) * w + yay * 4 * w * (1 - w)), kurt = r.tip === 'kurtaris', uz = Math.hypot((cx - p.x) * 1.05, (cy - p.y) * .68), dis = r.tip === 'aut' ? Math.max(Math.abs(r.y - 50) - 5.4, 0) * .68 + Math.max(0, z - 2.44) : 0;
      if (kurt) { hx = cx; hy = cy; hz = cz; ht = t * w; }
      /* Uzak topa önce yan adımla yaklaşır, son anda uzanır. Çok açıktan giden topu gözüyle izler, bazen yetişemeyeceği topa kıpırdamaz */
      const pn = !!S[i - 1] && S[i - 1].tip === 'penalti', ters = pn && r.gol && Math.random() < .35, top2 = gec + t * w, uzanir = kurt || pn ||   // penaltıda kaleci hep bir köşe seçer, bazen yanlış köşeyi
         dis < 1.4 && (r.tip !== 'gol' || uz < 3.4 || Math.random() < .55) && !(asir && r.gol), h2 = Math.min(cz, 2.35), on = kis((uz > 1.6 ? .4 : .3) * (r.gol ? R_(.55, .95) : 1), .12, Math.max(.14, Math.min(top2, t * w - .1)));   // golde kaleci bir an geç kalır
      if (!pn && uz > .4 && top2 > .55) bekle(Math.max(.05, top2 - on - .5)).then(() => { const q = sh.yer(kl); sh.sur(kl, q.x, q.y + (cy - q.y) * (uz > 1.6 ? .55 : .3), 3.4); });
      if (uzanir) bekle(Math.max(.02, top2 - on)).then(() => sh.uzan(kl, cx, ters ? 100 - cy + (Math.abs(cy - 50) < 2 ? 5 : 0) : cy, ters ? .8 : h2, on, { iyi: kurt, tut, eksik: kurt ? 0 : r.gol ? R_(.35, .8) : .2 }));
      /* Yetişemeyeceği golde de donup kalmaz: ağırlığını topa verir, bir adım atar, geç kalır */
      else if (r.gol) bekle(gec + R_(.1, .18)).then(() => { const q = sh.yer(kl); sh.bak(kl, bx, by, .25); sh.sur(kl, q.x, q.y + kis(cy - q.y, -4.5, 4.5), asir ? 3 : 4.6); });
    }
    if (r.tip === 'blok' && r.o) { const p = sh.yer(r.o), c = bYer(), on = (p.x - bx) * yon * 1.05 > .8 && Math.hypot((p.x - c[0]) * 1.05, (p.y - c[1]) * .68) < 3; hx = on ? p.x : c[0]; hy = on ? p.y : c[1]; ht = kis(sh.topUzak(hx, hy) / 24, .1, .5); sh.sur(r.o, hx, hy, on ? 5 : 9.5); }   // savunmacı yetişemediyse top yine öne gider, savunmacı oraya kayar
    const dirG = r.gol && r.dr, ay = { gec, kim: r.tip === 'blok' ? r.o : null, z: hz, yay, kay: r.gol ? .03 : r.tip === 'aut' ? .55 : .05, ay: asir || fr ? 0 : .12, fal, guclu: 1 }; if (dirG) hx = a.h ? 0 : 100; stil ? sh.ucur(hx, hy, ht * 1000, ay) : sh.vur(o, hx, hy, ht * 1000, ay); bekle(gec).then(() => ui.vur(a)); await bekle(gec + ht); if (r.tip === 'kurtaris' || r.tip === 'direk' || r.tip === 'blok') sh.temas(hx, hy);
    if (dirG) { sh.ucur(gx, 50 + (r.y - 50) * .55, 190, { z: Math.max(.2, z - .4), kay: .03 }); await bekle(.19); } if (r.gol) sh.ag(dirG ? 50 + (r.y - 50) * .55 : r.y); ui.sonuc(r); sh.bire = -1;
    if (r.gol) { if (kl) bekle(R_(1.5, 2.8)).then(() => { if (!sh.yerde(kl)) sh.poz(kl, 'uzul', 1.7); }); await bekle(.45); sh.sutK = null; await ui.gol(r, as); return; }
    if (tut) sh.tasi(kl, true);
    else if (celdi) { const yn = Math.sign(r.y - 50) || 1, ustn = hz > 1.8 && Math.abs(r.y - 50) < 4.5; sh.ucur(a.h ? -4 : 104, ustn ? hy + yn * 2 : 50 + yn * R_(9, 17), 620, { yay: ustn ? .5 : .4, z: ustn ? 2.9 : .3, kay: .35 }); }
    else if (sek) sh.ucur(S[i + 2].x, S[i + 2].y, 480, { yay: .5, kay: .3, kim: S[i + 2].o });
    else if (r.tip === 'direk') { const d = r.don; d ? sh.ucur(d[0], d[1], kis(sh.topUzak(d[0], d[1]) / 17, .4, 1) * 1000, { yay: z > 2.2 ? .9 : .3, kay: .35, kim: S[i + 2] ? S[i + 2].o : null }) : sh.ucur(a.h ? -5 : 105, 50 + (r.y - 50) * 1.7, 420, { yay: .4, kay: .4 }); }
    else if (r.tip === 'blok') sh.birak(-yon * R_(3, 7), R_(-7, 7));
    if (S[i + 2]) return bekle(.12); if (r.tip !== 'blok') sh.poz(o, 'uzul', 1.5); const R = hedef(a.h, null, a.h ? 24 : 76, a.y); sh.hedefle(R); await bekle(r.tip === 'blok' ? .7 : 1.25);
  }

  /* Forvet kaleciyle karşı karşıya: kaleci çıkar, ayaklara kapanır. Çalım tutarsa forvet yanından geçer, tutmazsa top kalecide kalır */
  async function kaleciyle(S, i) {
    const q = S[i], f = S[i - 1].o, kl = mac.kaleci(mac.tk[1 - q.h]), yn = q.h ? -1 : 1; sh.hedefle(arkada(hedef(q.h, null, q.x, q.y), S[i - 1])); mac.akt = f; if (!kl) return ui.adim(q);
    const git_ = () => { const p = sh.yer(kl), b = sh.yer(f); sh.sur(kl, p.x + (b.x - p.x) * .5, p.y + (b.y - p.y) * .6, 5.2); sh.sur(f, b.x + yn * 6, b.y + (p.y - b.y) * .4, 5.6); const d = Math.hypot((p.x - b.x) * 1.05, (p.y - b.y) * .68); return d < 3.7; };
    await sh.bekleK(git_, 2600); const b = sh.yer(f), p = sh.yer(kl), ys = (q.y - b.y || 1) > 0 ? 1 : -1;
    if (q.kc) { sh.sur(f, b.x + yn * 2, b.y + ys * 5, 6.6); await bekle(.12); sh.uzan(kl, (b.x + p.x) / 2, b.y - ys * 1.2, .2, .3, { eksik: .5 }); sh.gec(); await bekle(.32); ui.adim(q); sh.sur(f, q.x, q.y, 7); await sh.bekleK(() => sh.uzaklik(f, q.x, q.y) < 1.6, 1700); return; }
    sh.sur(f, b.x + yn * 2, b.y + ys * 3, 5.4); await bekle(.1); sh.uzan(kl, topX() + yn * .5, topY() + ys * .8, .2, .32, { iyi: true, tut: true }); await bekle(.32); sh.tasi(kl, true); ui.adim(q); mac.akt = kl; sh.poz(f, 'uzul', 1.5); await bekle(1);
  }

  /* Önemli an. bas: ilk gösterilecek adım */
  async function an(h, tam) {
    const S = h.adim; sh.konuk = [...new Set(S.map(q => q.o).filter(Boolean))]; const K_ = q => q.tip === 'faul' || q.tip === 'kart'; let bas = tam ? 0 : Math.max(0, S.length - (h.onem >= 3 ? 8 : h.onem >= 2 ? 6 : 5)); while (bas && (S[bas].vurus || S[bas - 1].vurus || K_(S[bas]))) bas--;
    /* Hücum son topun yerinden başlar: top yakındaysa sahneyi kesmeden oradan sürdür */
    const yk = j => sh.topUzak(S[j].x, S[j].y); if (!tam) for (let j = bas, e = 15; j >= Math.max(0, S.length - 10); j--) if (yk(j) < e && !S[j].vurus && !(j && S[j - 1].vurus) && !K_(S[j])) { e = yk(j); bas = j; }
    const dt = YENI[S[0].tip]; if (dt && (bas < 3 || S[0].tip === 'korner' || olu && S.length < 10)) bas = 0; const kopuk = olu && bas > 0; if (dt && !bas) { await basla(S); }
    else { olu = false; vuran = null; sh.presYok = false;
      const a = S[bas], v0 = sh.tasiyan(), bag = !kopuk && v0 && v0 !== a.o && v0.t === a.h && a.o && a.o.t === a.h && yk(bas) < 42, R = hedef(a.h, null, a.x, a.y); let uz = 0, n = 0; for (const t of [0, 1]) for (const i in R[t]) { uz += sh.uzaklik(mac.tk[t].L[i], R[t][i].x, R[t][i].y); n++; }
      const kur = () => { ui.yeni && ui.yeni(); let T = .4; const g = new Set(); for (let j = bas; j < S.length; j++) { const q = S[j]; if (j > bas) T += sure(S, j); if (!q.o || g.has(q.o) || j && S[j - 1].vurus) continue; g.add(q.o); const p = R[q.o.t][q.o.i]; if (!p) continue; const dx = (p.x - q.x) * 1.05, dy = (p.y - q.y) * .68, m = Math.hypot(dx, dy), en = j === bas ? 0 : T * 4.6; if (m > en) { p.x = q.x + (p.x - q.x) * en / m; p.y = q.y + (p.y - q.y) * en / m; } } sh.yerlestir(R); sh.koy(a.x, a.y); sh.tasi(a.o); surus(a.o, a.h, 1, 50, 50); sh.isit(.35); mac.akt = a.o; ui.adim(a); };
      if (kopuk || !bag && sh.topUzak(a.x, a.y) > 16 || uz / n > 15) await sh.kes(kur, mac.tk[a.h].renk, mac.dakikaYazi(a.sn) + "'"); else if (bag) await pas(S, bas);
      else if (v0 && v0.t !== a.h && sh.topaUzak(a.o) < 12) await kap(S, bas);
      else { hiz(S, bas, .6); if (!v0) await topla(a.o, a.h); else if (v0 !== a.o) { const m = sh.topaUzak(a.o), tb = kis(m / 14, .25, 1.1); sh.vur(v0, a.x, a.y, tb * 1000, { kim: a.o, ay: .3, gec: .15 }); await bekle(tb + .15); } mac.akt = a.o; ui.adim(a); } }
    let havada = false; for (let i = bas + 1; i < S.length; i++) { const q = S[i], o = S[i - 1];
      if (q.vurus) { sh.sutK = q.h; await sut(S, i, havada); sh.sutK = null; havada = false; i++; continue; } havada = false;
      if (q.kc || q.kk) { await kaleciyle(S, i); continue; }
      if (q.tip === 'calim') { if (q.bire) sh.bire = 1 - q.h; hiz(S, i, 1); const T = kis(sh.uzaklik(q.o, q.x, q.y) / 6.6, .5, 2.3); sh.sur(q.o, q.x, q.y, 6.9); await bekle(Math.min(.28, T * .3)); sh.gec(); ui.adim(q); mac.akt = q.o; await sh.bekleK(() => sh.uzaklik(q.o, q.x, q.y) < 1.8, T * 1000); }
      else if (q.tip === 'kap' && Math.hypot(q.x - o.x, q.y - o.y) < 1.5) await kap(S, i); else if (q.tip === 'faul') await kap(S, i, 1);
      else if (q.tip === 'kart') { sh.kart(q.o, q.kart); ui.adim(q); await bekle(1.2); }
      else { havada = await pas(S, i); if (q.tip === 'ofsayt') { const R = hedef(1 - q.h, null, topX(), topY()); sh.hedefle(R); sh.birak(); bekle(.25).then(() => q.o && sh.poz(q.o, 'uzul', 1.4)); await bekle(.9); } if (q.tip === 'ofsayt' || q.tip === 'tac' || q.tip === 'aut') await bekle(.6); } }
    if (S[0].tip === 'korner' && !S.some(q => q.gol)) await bekle(1.3);   // kornerin sonu görünsün, sahne hemen kesilmesin
    sh.presYok = false; sh.bire = -1; vuran = null; const sn = S[S.length - 1], gol = S.some(q => q.gol); olu = gol || ['tac', 'aut', 'faul', 'kart', 'ofsayt'].includes(sn.tip) || !!(mac.bas && YENI[mac.bas.tur === 'aut' ? 'kale' : mac.bas.tur]); gs = { yas: 0, sur: R_(.5, 1.1), sah: 0 };
  }

  /* Oyun durduysa yeniden başlatma: topu kullanacak oyuncu yerine yürür, top oraya konur (taçta eline alır). Oyuncu yerinde değilken vuruş yapılmaz */
  const YENI = { tac: 1, kale: 1, serbest: 1, santra: 1, korner: 1, penalti: 1 };
  const yeri = a => { const tac = a.tip === 'tac', kr = a.tip === 'korner', y = tac ? (a.y < 50 ? -.9 : 100.9) : a.y, ys = a.h ? 1 : -1; return tac ? [a.x, y, a.x, y] : [a.x, a.y, a.x + (kr ? 1.2 : 2.6) * ys, a.y + (kr ? 1.5 : 1) * (a.y < 50 ? -1 : 1)]; };
  /* Kaleye yakın serbest vuruşta baraj kurulur */
  const barajDiz = (R, a) => { const kx = a.h ? 0 : 105, x = a.x * 1.05, y = a.y * .68, m = Math.hypot(kx - x, 34 - y); if (a.tip !== 'serbest' || m > 32) return R; const ux = (kx - x) / m, uy = (34 - y) / m, sv = 1 - a.h, L = mac.sahadakiler(mac.tk[sv]).filter(q => q[1] > 0).map(q => q[0]).sort((p, q) => q.oz[5] - p.oz[5]).slice(0, m < 25 ? 5 : 3); L.forEach((o, n) => { const k = (n - (L.length - 1) / 2) * .62; if (R[sv][o.i]) R[sv][o.i] = { x: (x + ux * 9.3 - uy * k) / 1.05, y: (y + uy * 9.3 + ux * k) / .68 }; }); return R; };
  const duranDiz = a => { const R = hedef(a.h, null, a.x, a.y), y = yeri(a); if (a.tip === 'penalti') penDiz(R, a.h); if (a.tip === 'korner') kornerDiz(R, a.h, a.o, a.y, 0); const uz = { serbest: 9.4, korner: 9.4, santra: 9.4, tac: 4 }[a.tip]; if (uz) for (const i in R[1 - a.h]) { const p = R[1 - a.h][i], dx = (p.x - a.x) * 1.05, dy = (p.y - a.y) * .68, m = Math.hypot(dx, dy); if (m < uz) { const kx = a.h ? -1 : 1, ux = m > 1 ? dx / m : kx, uy = m > 1 ? dy / m : 0; p.x = kis(a.x + ux * uz / 1.05, 1.5, 98.5); p.y = kis(a.y + uy * uz / .68, 2, 98); } }   // rakip kurallardaki kadar açılır
    barajDiz(R, a); R[a.o.t][a.o.i] = { x: y[2], y: y[3] }; return R; };
  async function basla(S) {
    const a = S[0], o = a.o; let [tx, ty, ox, oy] = yeri(a); if (a.tip === 'serbest' && !sh.ucuyor() && sh.topUzak(tx, ty) < 5) { const qx = topX(), qy = topY(); if (qx > 1 && qx < 99 && qy > 1 && qy < 99) { ox += qx - tx; oy += qy - ty; tx = qx; ty = qy; } } const R = S.diz || duranDiz(a), tac = a.tip === 'tac', m = sh.uzaklik(o, ox, oy); olu = false; sh.presYok = true; mac.akt = null; ui.adim({ sn: a.sn }); gs.sah = 0;
    const kur = () => { ui.yeni && ui.yeni(); sh.yerlestir(R); sh.koy(tx, ty); };
    if (m > 17 || sh.topUzak(tx, ty) > 26 || a.tip === 'kale' && m > 5) await sh.kes(kur, mac.tk[a.h].renk, mac.dakikaYazi(a.sn) + "'");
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
    if (olu) { if (YENI[b.tip]) await basla(S); else { olu = false; if (!sh.tasiyan() && !sh.ucuyor() && (topX() < 0 || topX() > 100 || topY() < 0 || topY() > 100)) await sh.kes(() => { ui.yeni && ui.yeni(); sh.yerlestir(hedef(b.h, null, b.x, b.y)); sh.koy(b.x, b.y); sh.tasi(b.o); }, mac.tk[b.h].renk, mac.dakikaYazi(b.sn) + "'"); } }
    ui.adim({ sn: a.sn }); if (sh.ucuyor()) { const k = sh.top.kim; sh.hedefle(hedef(k ? k.t : h.t, null, kis(sh.top.hx / 1.05, 8, 92), kis(sh.top.hy / .68, 6, 94)), k ? [[mac.tk[k.t].L[k.i], sh.top.hx / 1.05, sh.top.hy / .68, .6]] : []); gs.yas = 0; return bekle(DT); }
    let v = vuran || sh.tasiyan(); const duruk = !!vuran, elde = sh.top.mod === 'el';
    if (!v) { let e = null, m = 1e9; for (const t of [0, 1]) for (const [o] of mac.sahadakiler(mac.tk[t])) { const d = sh.topaUzak(o); if (d < m) { m = d; e = o; } } sh.presYok = false; if (e) { sh.sur(e, topX(), topY(), 7.6); await sh.bekleK(() => { sh.sur(e, topX(), topY(), 7.6); return sh.topaUzak(e) < 1.3; }, 2500); sh.tasi(e); gs = { yas: 0, sur: R_(.4, 1), sah: 0 }; } return; }
    if (sh.yerde(v)) { sh.hedefle(hedef(v.t, null, kis(topX(), 20, 80), 50)); gs = { yas: 0, sur: R_(.6, 1.2), sah: 0 }; return bekle(DT); }
    const t = v.t, bx = topX(), by = topY(), il = t ? 100 - bx : bx, kl = v === mac.kaleci(mac.tk[t]), hx = t === h.t ? (t ? 100 - a.x : a.x) : il + 8, ilH = kis(Math.max(hx, il + 4), 8, 66), kx = kis(t ? 100 - ilH : ilH, 8, 92), ky = kis(by + kis(a.y - by, -16, 16), 8, 92), R = hedef(t, null, kis(bx + (kx - bx) * .6, 8, 92), ky), [ru, rk] = rakipUz(t, bx, by), baskiVar = ru < 2.8;
    gs.yas += DT; gs.sah = (gs.sah || 0) + DT; sh.hedefle(R);
    /* top el değiştirir: ayağa müdahale ya da araya girme */
    if (!duruk && !kl && (h.t !== t && gs.sah > 2.2 || il > 68 && gs.sah > .2)) { if (rk && (ru < 7 || il > 72)) { surus(v, t, .7, kx, ky, 66); for (let n = 0; n < (il > 72 ? 12 : 4) && sh.topaUzak(rk) > 1.5; n++) { sh.sur(rk, topX(), topY(), 8.2); await sh.bekleK(() => sh.topaUzak(rk) < 1.5, 280); } if (sh.topaUzak(rk) < 2.4) { sh.poz(rk, 'pas', .35); sh.tasi(rk); gs = { yas: 0, sur: R_(.5, 1), sah: 0 }; return; } }
      const [en] = pasSec(v, kx, ky, false); if (en) { const [, k] = rakipUz(t, en[1].x, en[1].y), p = k && sh.yer(k); if (p) { const x = (p.x + en[1].x) / 2, y = (p.y + en[1].y) / 2, m = Math.hypot((x - bx) * 1.05, (y - by) * .68), tb = kis(m / 15, .4, 1.8); sh.hedefle(R, [[k, x, y, tb + .15]]); sh.vur(v, x, y, tb * 1000, { kim: k, ay: .32, gec: .15, yay: m > 29 ? 3 : 0 }); gs = { yas: 0, sur: R_(.5, 1), sah: 0 }; return bekle(DT); } } }
    if (!duruk && gs.yas < gs.sur * (baskiVar ? .4 : 1)) { surus(v, t, 1.4, kx, ky, 66); return bekle(DT); }
    const [en, pu] = pasSec(v, kx, ky, baskiVar || kl); if (!duruk && (!en || pu < 7 && !baskiVar && gs.yas < 3.2)) { surus(v, t, 1.4, kx, ky, 66); return bekle(DT); }
    if (!en) { if (duruk) { vuran = null; sh.presYok = false; sh.tasi(v); } return bekle(DT); }
    const [o, p, m] = en, ile = kl || elde ? 0 : t ? -2.5 : 2.5, x = kis(p.x + ile, 3, 97), tb = kis(m / 15, .35, 2), top = elde ? .45 : .15; sh.hedefle(R, [[o, x, p.y, tb + top]]);
    if (duruk && !elde) { sh.sur(v, bx + (t ? .5 : -.5), by, 5); await sh.bekleK(() => sh.topaUzak(v) < 1.1, 1400); }
    if (elde) { await taciAt(v, x, p.y, tb, o); } else sh.vur(v, x, p.y, tb * 1000, { kim: o, ay: .32, yay: m > 27 ? 3 : 0, gec: .15, guclu: m > 27 });
    vuran = null; sh.presYok = false; gs = { yas: 0, sur: R_(.7, 1.8), sah: gs.sah, onceki: v }; return bekle(DT);
  }
  const taciAt = async (v, x, y, tb, o, z = 0) => { sh.bak(v, x, y, .9); await bekle(.22); sh.poz(v, 'tac', 1.05); await bekle(.45); sh.ucur(x, y, tb * 1000, { kim: o, yay: .5 + tb * .5, z }); };
  /* kip 0: kısa özet (goller ve büyük fırsatlar, yaklaşık 4 dakika), 1: geniş özet, 2: tüm maç.
     Kısa özette önemsiz hücumların yarısı oynatılmaz, saat ilerler; top oyunda kalır */
  let say = 0; const oynat = (h, kip = 0) => { sh.sutK = null; h.goruldu = true; if (kip === 2) return an(h, true); if (h.onem >= (kip ? 1 : 2) || h.adim[0].tip === 'korner' || h.onem && olu && h.adim[0].tip === 'serbest' && h.adim.some(a => a.vurus)) { say = 0; return an(h); } h.goruldu = false; if (!kip && !olu && say++ % 2) return null; return gecis(h); };
  return { an, gecis, oynat };
};
