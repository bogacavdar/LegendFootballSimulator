'use strict';
/* Kulüpteki işle birlikte yürüyen milli takım görevi: teklif, kadro seçimi, elemeler, turnuva. Ekrandan bağımsızdır.
   K.mt: { u ülke, q havuz kodu, bas, guven, as: 'bos' | 'eleme' | 'hazir' | 'turnuva' | 'bitti', tr: { s, ad, y }, c: oynanan yarış, H: çağrılabilecek oyuncular, sec: seçilenlerin sırası, el: kadroyu oyuncu mu kurdu, hd: turnuva hedefi }
   H satırı: [ad, mevkiler, doğum, güç, özellikler, no]. Havuz satırı: [ad, mevkiler, doğum, ?, ağırlık, [[yıl, güç, 6 özellik]]] */
(function (g) {
const S = g.SEZON || require('./sezon.js'), KY = g.KARIYER || require('./kariyer.js'), KP = g.KUPALAR || require('./kupalar.js'), kis = KY.kis;
const KON = {
  A: 'Almanya,İtalya,Fransa,İngiltere,Hollanda,İspanya,Belçika,Portekiz,Türkiye,Danimarka,Hırvatistan,Galler,İrlanda,İskoçya,Polonya,İsveç,İsviçre,Avusturya,Kuzey İrlanda,Norveç,Yugoslavya,Çekya,Romanya,Sırbistan,Bulgaristan,Rusya,Sovyetler Birliği,Sırbistan-Karadağ,Doğu Almanya,Macaristan,Slovakya,Ukrayna,Yunanistan,Çekoslovakya,Bosna Hersek,Finlandiya,Slovenya,İzlanda,Arnavutluk,İsrail,Gürcistan,Kuzey Makedonya,Belarus,Letonya,Lüksemburg,Estonya,Karadağ,Kosova,Litvanya,Azerbaycan,Ermenistan,Malta,Kıbrıs,Moldova,Kazakistan,Faroe Adaları',
  G: 'Brezilya,Arjantin,Uruguay,Kolombiya,Şili,Paraguay,Peru,Ekvador,Venezuela,Bolivya',
  F: 'Fas,Fildişi Sahili,Kamerun,Nijerya,Gana,Senegal,Cezayir,Mısır,Tunus,Güney Afrika,Mali,Burkina Faso,Kongo Demokratik Cumhuriyeti,Gabon,Gine,Togo,Cabo Verde,Angola,Benin,Kongo,Zambiya,Zimbabve,Ekvator Ginesi,Gambiya,Gine-Bissau,Liberya,Madagaskar,Mozambik,Sierra Leone,Kenya,Uganda,Libya,Malavi,Etiyopya',
  Y: 'Japonya,Güney Kore,Avustralya,İran,Suudi Arabistan,Çin Halk Cumhuriyeti,Irak,Katar,Özbekistan,Birleşik Arap Emirlikleri,Kuveyt,Endonezya,Malezya,Tayland,Bahreyn,Kuzey Kore,Ürdün,Lübnan,Suriye,Hindistan,Singapur,Umman,Vietnam',
  K: 'Amerika Birleşik Devletleri,Meksika,Kosta Rika,Kanada,Jamaika,Honduras,Trinidad ve Tobago,Haiti,Panama,El Salvador,Guatemala,Küba',
}, KITA = { A: 'avrupa-sampiyonasi', G: 'copa-america', F: 'afrika-uluslar-kupasi', Y: 'asya-kupasi' };
const konf = Object.fromEntries(Object.entries(KON).flatMap(([k, t]) => t.split(',').map(u => [u, k])));
/* Turnuva dosyalarındaki eski ve yabancı adlar */
const ESAD = { Almanya: ['Batı Almanya'], 'Çin Halk Cumhuriyeti': ['Çin'], 'Sırbistan-Karadağ': ['FR Yugoslavia'], 'Sovyetler Birliği': ['Sovyet Sosyalist Cumhuriyetler Birliği', 'CIS'], 'Kongo Demokratik Cumhuriyeti': ['DR Congo', 'Congo DR', 'Zaire'], Gine: ['Guinea'], Gambiya: ['Gambia'], Kongo: ['Congo'], 'Fildişi Sahili': ["Cote d'Ivoire"], Kamerun: ['Cameroon CMR'], Fas: ['Morocco MAR'], Gana: ['Ghana GHA'], Zambiya: ['Zambia ZAM'], 'Mısır': ['Egypt EGY'] };
const YENI = Object.fromEntries(Object.entries(ESAD).flatMap(([u, L]) => L.map(x => [x, u]))), adDuz = u => YENI[u] || u;
const icinde = (T, u) => [u, ...(ESAD[u] || [])].find(x => T[x]);
const kod = (u) => (g.TAKIM.m.find(t => t[1] === u) || [])[0], kuvvet = u => g.TAKIM.m.find(t => t[1] === u)[4];
/* y yazında ülkenin kıtasındaki turnuva ya da Dünya Kupası */
function turnuva(u, y) { const D = g.DIZIN, b = s => { const d = D.find(x => x[0] === s); return d && Object.keys(d[2]).length >= 4 ? { s, ad: d[1], y, n: Object.keys(d[2]).length } : null; }; return b(`${y}-dunya-kupasi`) || (KITA[konf[u]] ? b(`${y}-${KITA[konf[u]]}`) : null); }
const dunyaMi = tr => /dunya/.test(tr.s), dogrudan = (u, tr) => konf[u] === 'G' && !dunyaMi(tr);   // Copa América elemesiz
/* Ülkenin o yıllardaki gücü: yakın turnuva kadrosundan, yoksa en iyi gücünden tahmin */
function donemGuc(u, y) { let e = 0; for (const d of g.DIZIN) { const Y = +d[0].slice(0, 4); if (Math.abs(Y - y) <= 4) { const a = icinde(d[2], u); if (a) e = Math.max(e, d[2][a]); } } return e || kuvvet(u) - 9; }
/* y yılında oynayabilecekler */
function havuzYil(H, y) {
  const R = []; for (const r of H) { let v = r[5].find(x => x[0] === y); if (!v) v = r[5].find(x => Math.abs(x[0] - y) === 1 && y - r[2] < 35 && y - r[2] > 18); if (v) R.push([r[0], r[1], r[2], v[1] - (v[0] === y ? 0 : 2), v.slice(2), 0]); } return R.sort((a, b) => b[3] - a[3]);
}
const yeter = R => R.length >= 18 && R.filter(r => r[1].includes('KL')).length > 0;
/* En iyi 23: her bölgeden yeterli oyuncu, kalanı güce göre */
function oto(H, on) {
  const sec = (on || []).slice(0, 26), al = (f, n) => { let v = sec.filter(i => f(H[i])).length; for (let i = 0; i < H.length && v < n && sec.length < 23; i++) if (!sec.includes(i) && f(H[i])) { sec.push(i); v++; } };
  const m = (...a) => r => a.includes(r[1][0]); al(m('KL'), 3); al(m('STP'), 4); al(m('BEK'), 4); al(m('DOS', 'OS', 'OOS'), 6); al(m('KNT'), 3); al(m('SF'), 3); al(r => r[1][0] !== 'KL', 23); return sec;
}
const nolar = L => { const d = new Set(), S_ = [1, 4, 5, 6, 2, 3, 8, 10, 7, 11, 9]; return L.map((r, i) => { let n = r[5] && !d.has(r[5]) ? r[5] : r[1][0] === 'KL' ? [1, 12, 23].find(x => !d.has(x)) : S_.slice(1).find(x => !d.has(x)); if (!n) { n = 13; while (d.has(n)) n++; } d.add(n); return n; }); };
const satirlar = (L, y) => { const N = nolar(L); return L.map((r, i) => [r[0], N[i], r[1], y - r[2], r[3], r[4], '', 0, '']); };

/* ---------- teklif ---------- */
/* Teklif edebilecek ülkeler, olasılık sırasıyla. Önce çalıştığın ülke */
function adaylar(K) {
  const G_ = (K.gecmis || [])[0], ad_ = K.itibar >= 80, iyi = G_ && G_.y === K.y - 1 && /Şampiyon|tuttu|Yükseldi/.test(G_.son); if (K.mt || K.itibar < 38 || KY.zar(K.klp, K.y, 'mt') > (K.itibar >= 65 ? .62 : .35)) return []; if (G_ && G_.y === K.y - 1 && G_.son === 'Görevden alındı') return [];   // kulübünden yeni kovulan hocayı federasyon aramaz
  if (!ad_ && !(G_ && (iyi || K.itibar >= 65))) return [];   // federasyon biten bir sezonu görmek ister: hedefini tutturmuş ya da adını duyurmuş hocaya gelir
  const T = K.y + 1, ust = 60 + K.itibar * .27, l = S.LIGA[K.l][1], es = S.ligOz(K.l).eski, ev = es && T < es[0] ? es[1] : l, A = [];
  for (const u in konf) { if (!kod(u) || !turnuva(u, T)) continue; const gc = donemGuc(u, T); if (gc <= ust + (u === ev ? 6 : 0) && gc >= ust - 14) A.push([u, gc + (u === ev ? 12 : 0) + Math.random() * 12]); }
  return A.sort((a, b) => b[1] - a[1]).slice(0, 7).map(a => a[0]);
}
function goreve(K, u, H) { K.mt = { u, q: kod(u), bas: K.y, guven: 60, as: 'bos', tr: null, c: null, H: [], sec: [], el: 0, mor: [] }; K.mtT = null; sezonAc(K, H); KY.haber(K, `${u} Milli Takımı'nın da başına geçtin.`); }
/* Yeni sezon: kadro havuzu yenilenir, bu yaz turnuva varsa yarış başlar */
function sezonAc(K, H) {
  const m = K.mt, T = K.y + 1, eski = m.el ? m.sec.map(i => m.H[i][0] + m.H[i][2]) : []; m.c = null; m.mor = []; m.tr = turnuva(m.u, T); m.H = havuzYil(H, T).slice(0, 70); if (!yeter(m.H)) { KY.haber(K, T > 2026 ? `${m.u} Milli Takımı ile sözleşmen bitti, görevin sona erdi.` : `${m.u} Milli Takımı dağıldı, görevin sona erdi.`); K.mt = null; return; }
  const e = m.H.map((r, i) => eski.includes(r[0] + r[2]) ? i : -1).filter(i => i >= 0); m.el = e.length > 10 ? m.el : 0; m.sec = oto(m.H, m.el ? e : []); m.as = !m.tr ? 'bos' : dogrudan(m.u, m.tr) ? 'hazir' : 'eleme';
  if (m.as === 'eleme' && ((g.ELEME || {})[m.tr.s] || { d: [] }).d.includes(m.u)) { m.as = 'hazir'; KY.haber(K, `${m.u}, ${m.tr.ad} turnuvasına eleme oynamadan katılıyor.`); }
}
const takimYap = (u, L, y, forma, insan) => S.takim({ ad: u, yl: y, alt: 'Milli takım', renk: forma(u, y), L: satirlar(L, y), ...(insan ? { insan: 'Milli takımın' } : {}) });
const kendi = (K, forma) => { const m = K.mt, t = takimYap(m.u, m.sec.map(i => m.H[i]), K.y + 1, forma, 1); const o = m.c && m.c.takimlar[0]; if (o) for (const x of ['anlayis', 'pas', 'pres', 'sert']) t[x] = o[x]; return t; };

/* ---------- elemeler ---------- */
/* Rakip adayları: güçlü, orta, zayıf sırayla; ekran bunları yükleyip o yıl kadrosu olanları alır */
function elemeAday(K) { const u = K.mt.u, T = K.y + 1, A = KON[konf[u]].split(',').filter(x => x !== u && kod(x)).map(x => [x, donemGuc(x, T)]).sort((a, b) => b[1] - a[1]), n = A.length / 3; return [0, 1, 2].map(i => S.karistir(A.slice(Math.floor(i * n), Math.floor((i + 1) * n))).map(a => a[0])); }
/* Gerçekte oynadığı eleme grubu: { u rakipler, n turnuvaya giden sayısı, cift iki maçlı mı }. Veride yoksa null, o zaman grup kurayla kurulur */
function gercekGrup(K) { const m = K.mt, E = (g.ELEME || {})[m.tr.s], G = E && E.g.filter(x => x[0].includes(m.u)).pop(); return G ? { u: G[0].filter(x => x !== m.u && kod(x)), n: G[1], cift: G[2] > 1 && G[0].length < 7 } : null; }
/* R: [[ülke, havuzYil satırları]] rakipler; gr: gercekGrup */
function elemeKur(K, R, forma, gr) {
  const m = K.mt, tk = [kendi(K, forma), ...R.map(([u, L]) => takimYap(u, oto(L).map(i => L[i]), K.y + 1, forma))], N = K.c.tur.length, dolu = new Set((K.kup || []).flatMap(c => c.h));
  m.gec = gr ? kis(gr.n, 1, tk.length - 1) : m.tr.n <= 8 ? 1 : 2; m.gg = gr ? 1 : 0; m.bek = tk.filter(t => t.guc > tk[0].guc).length + 1; const ids = tk.map((_, i) => i);
  m.c = { v: 1, tip: 'kupa', kar: 1, kod: 'mt', eleme: 1, ad: `${m.tr.ad} elemeleri`, takimlar: tk, gruplar: [ids], K: 0, i: 0, odul: {}, son: {}, bitti: false, tur: S.fikstur(S.karistir(ids), !gr || gr.cift).map((x, i) => ({ ad: `${i + 1}. maç günü`, grup: 1, m: x })) };
  const T_ = m.c.tur.length; m.c.h = KP.yay(T_ === 6 ? [.12, .2, .38, .5, .66, .8] : m.c.tur.map((_, i) => .08 + .76 * i / Math.max(1, T_ - 1)), N, dolu);
}
/* ---------- turnuva ---------- */
/* Gerçek kadronun H'deki sıraları. İki dosyada adı farklı yazılmış kişi (Emre Belözoğlu, Emre Belözoglu) özelliklerinden, mevkisinden ve doğum yılından tanınır, kadroya iki kez girmez */
function gercekSec(H, L, y) {
  const ad = new Map(H.map((r, i) => [r[0], i])), sec = [], al = L.slice(0, 26), adlar = new Set(al.map(o => o[0]));
  for (const o of al) { let i = ad.get(o[0]); if (i == null) { i = H.findIndex((r, n) => !adlar.has(r[0]) && !sec.includes(n) && r[1][0] === o[2][0] && Math.abs(r[2] - (y - o[3])) <= 1 && r[4].every((v, k) => Math.abs(v - o[5][k]) <= 2)); if (i < 0) { H.push([o[0], o[2], y - o[3], o[4], o[5], o[1]]); i = H.length - 1; } } H[i][5] = o[1]; if (!sec.includes(i)) sec.push(i); }
  return sec;
}
/* KD: turnuva dosyası { ülke: [satır] } */
function turnuvaKur(K, KD, forma) {
  const m = K.mt, D = g.DIZIN.find(d => d[0] === m.tr.s), ben = icinde(D[2], m.u); let U = Object.keys(D[2]).filter(u => KD[u]);
  if (ben && !m.el) {   // kadroya dokunmadıysan gerçekte gidenler gider
    m.sec = gercekSec(m.H, KD[ben], m.tr.y); if (m.sec.length < 18 || !m.sec.some(i => m.H[i][1].includes('KL'))) m.sec = oto(m.H, m.sec); }
  const SR = Object.keys(D[2]).filter(u => KD[u] && !(D[0].startsWith('1992-avrupa') && u === 'FR Yugoslavia' && ben !== u)); let yr = ben; if (!SR.includes('FR Yugoslavia')) U = U.filter(u => SR.includes(u));
  if (ben) U = U.filter(u => u !== ben); else { const ay = U.filter(u => konf[adDuz(u)] === konf[m.u]), z = (ay.length ? ay : U).sort((a, b) => D[2][a] - D[2][b])[0]; U = U.filter(u => u !== z); m.yer = adDuz(z); yr = z; }
  const tk = [kendi(K, forma), ...U.map(u => S.takim({ ad: adDuz(u), yl: K.y + 1, alt: m.tr.ad, renk: forma(adDuz(u), K.y + 1), L: KD[u].map(o => [...o.slice(0, 7), 0, '']) }))], c = S.kupaKur(m.tr.ad, tk, SR.map(u => u === yr ? 0 : U.indexOf(u) + (U.includes(u) ? 1 : 0))), n = tk.filter(t => t.guc > tk[0].guc).length + 1;
  Object.assign(c, { kar: 1, kod: 'mt', notr: 1, h: [0], ...(/Avrupa/.test(m.tr.ad) && m.tr.y > 1980 ? {} : { ucl: 1 }) }); c.tur.forEach(t => t.notr = 1); const b = c.gruplar.length ? c.K : 4; m.hd = n <= 2 && b >= 8 ? 4 : n <= 5 && b >= 16 ? 8 : n <= b * .8 ? b : 99; m.c = c; m.as = 'turnuva'; m.yeni = 1; return c;
}
const HAD = { 2: 'Finale çık', 4: 'Yarı finale çık', 8: 'Çeyrek finale çık', 16: 'Son 16\'ya kal', 32: 'Gruptan çık', 99: 'Ülkeni onurla temsil et' };
const hedefYaz = m => m.as === 'eleme' ? m.bek <= m.gec ? `${m.tr.ad} biletini al` : 'Elinden geleni yap' : HAD[m.hd] || '';

/* ---------- maçlardan sonra ---------- */
const sonuc = (K, s) => { const m = K.mt; (K.mil ??= []).unshift({ y: m.tr.y, u: m.u, ad: m.tr.ad, s }); };
const itb = KY.itb;
/* Kulüp takımındaki hali ile milli takımdaki hali eşlenir: f(milli durum, kulüp durumu, oyuncu) */
function ortak(K, c, f) { const t = c.takimlar[0], b = K.c && K.c.takimlar[0]; if (!b) return; t.L.forEach((o, j) => { if (t.d[j].st) return; const p = K.P.find(q => q.ad === o[0] && Math.abs(K.y + 1 - q.dog - o[3]) <= 1); if (!p) return; const i = b.L.findIndex((x, n) => x[10] === p.id && !b.d[n].st); if (i >= 0) f(t.d[j], b.d[i], p); }); }
/* Milli maçtan önce: kulüpte sakat ya da yorgun olan milli takıma da öyle gider */
const esitle = (K, c) => { if (c.bitti || c.es === c.i || !c.eleme && c.i) return; c.es = c.i; ortak(K, c, (d, b) => { d.sk = c.eleme ? b.sk : Math.max(d.sk, b.sk); d.k = Math.min(d.k, b.k); }); };
function kapat(K, c) { kapat_(K, c); KP.ozetle(K, c); }
function kapat_(K, c) {
  const m = K.mt, T = c.tur[c.i], mac = KP.benim(c, T); if (mac && c.eleme) { const ev = mac[0] === 0, f = (mac[2][0] - mac[2][1]) * (ev ? 1 : -1), r = c.takimlar[ev ? mac[1] : mac[0]]; m.guven = kis(m.guven + (f > 0 ? 5 : f ? (r.guc > c.takimlar[0].guc + 2 ? -2 : -7) : 0), 0, 100); }
  if (mac && c.eleme) ortak(K, c, (d, b, p) => { if (d.sk > b.sk) { b.sk = d.sk; KY.haber(K, `${p.ad} milli maçta sakatlandı, ${d.sk} maç yok.`); } b.k = Math.min(b.k, d.k); });
  if (c.eleme && c.i === c.tur.length - 1) { T.m.forEach(x => x[2] || S.simule(c, x)); c.i++; c.bitti = true; const s = S.tablo(c.gruplar[0], c.tur.flatMap(t => t.m)).findIndex(x => x.i === 0) + 1; m.sira = s;
    if (s <= m.gec) { m.as = 'hazir'; m.guven = kis(m.guven + 12, 0, 100); itb(K, 2); KY.haber(K, `${m.u} ile ${m.tr.ad} biletini aldın!`); }
    else { sonuc(K, 'Elemeleri geçemedi'); m.as = 'bitti'; KY.haber(K, `${m.u}, ${m.tr.ad} biletini alamadı.`); m.guven -= m.bek <= m.gec ? 32 : 4; itb(K, m.bek <= m.gec ? -3 : 0); kovar(K); } return; }
  if (c.eleme) { T.m.forEach(x => x[2] || S.simule(c, x)); c.i++; return; }
  S.turBitir(c); if (!c.bitti) return; K.milSk = {}; ortak(K, c, (d, b, p) => { if (d.sk > 2) K.milSk[p.id] = d.sk - 2; }); const d = S.derece(c, 0), e = c.tur.filter(t => t.eleme && KP.benim(c, t)).pop(), no = c.sampiyon === 0 ? 1 : e ? e.uc && KP.benim(c, e) === e.m[1] ? 4 : e.eleme : 99, dk = dunyaMi(m.tr) ? 1.4 : 1; m.as = 'bitti'; sonuc(K, d);
  const tut = no <= m.hd; if (no === 1) { itb(K, 12 * dk); m.guven = 100; KY.haber(K, `${m.u} ile ${m.tr.ad} şampiyonu oldun!`); KY.tarOyna(K, 8, `Hocalarının ${m.tr.ad} zaferiyle gurur duyuyorlar.`); } else { itb(K, tut ? (no < m.hd || m.hd < 99 ? 4 : 1) * dk : -3); m.guven = kis(m.guven + (tut ? 15 : -30), 0, 100); KY.haber(K, `${m.ad || m.tr.ad}: ${m.u} ile yolculuğun bitti (${d.toLocaleLowerCase('tr')}).`); } kovar(K);
}
function kovar(K) { const m = K.mt; if (m.guven >= 35) return; m.bitis = 1; KY.haber(K, `${m.u} federasyonu görevine son verdi.`); }
/* Sezon kapanınca: görevi biten bırakılır */
const kapanis = K => { if (K.mt && K.mt.bitis) K.mt = null; };
/* Kulüpten sezon ortasında kovulursan elemeler sensiz değil, hızlı oynanır */
function bitirEleme(K) { const c = K.mt && K.mt.c; while (c && c.eleme && !c.bitti) { S.insanMac(c).forEach(x => S.simule(c, x)); kapat(K, c); } }

/* ---------- kadro ---------- */
/* sec: H sıraları. Kalanların kondisyonu ve kartı korunur. Kulübünden çağırdığın oyuncunun morali yükselir */
function kadroKur(K, sec) {
  const m = K.mt, kl = sec.filter(i => m.H[i][1].includes('KL')).length; if (sec.length < 18 || sec.length > 26) return { hata: 'Kadroda 18 ile 26 arasında oyuncu olmalı.' }; if (!kl) return { hata: 'En az bir kaleci çağırmalısın.' };
  const yeni = sec.filter(i => !m.sec.includes(i)); m.sec = sec; m.el = 1; const cg = [];
  for (const i of yeni) { const r = m.H[i], p = K.P.find(q => q.ad === r[0] && Math.abs(q.dog - r[2]) <= 1); if (p && !m.mor.includes(p.id)) { m.mor.push(p.id); KY.moralOyna(K, p.id, 8); cg.push(p.ad); } }
  const c = m.c; if (c && !c.bitti) { const t = c.takimlar[0], ad = new Map(m.sec.map(i => [m.H[i][0] + (K.y + 1 - m.H[i][2]), i])); t.L.forEach((o, j) => { const k = o[0] + o[3]; if (ad.has(k)) { delete t.d[j].st; ad.delete(k); } else t.d[j].st = 1; });
    const dolu = new Set(t.L.map(o => o[1])); for (const i of ad.values()) { const o = satirlar([m.H[i]], K.y + 1)[0]; let n = m.H[i][5] || o[1]; while (dolu.has(n)) n++; dolu.add(n); o[1] = n; t.L.push(o); t.d.push(S.durum()); } const M = g.MOTOR || require('./motor.js'), id = t.L.map((_, i) => i).filter(i => !t.d[i].st), oy = id.map(i => M.oyuncu(t.L[i])); if (t.ilk.some(i => i < 0 || t.d[i].st)) { const o = M.otoDiz(oy, K.y + 1); t.diz = o.diz; t.ilk = o.ilk.map(i => id[i]); } t.guc = M.guc(t.L.map(M.oyuncu), t.ilk, t.diz); }
  return { ok: 1, cg };
}
const acik = m => !(m.as === 'turnuva' && m.c && (m.c.i > 0 || m.c.tur[0].m.some(x => x[2])));   // turnuva başlayınca kadro kilitlenir
const birak = K => { const m = K.mt; KY.haber(K, `${m.u} Milli Takımı görevini bıraktın.`); if (m.as === 'eleme' || m.as === 'turnuva' || m.as === 'hazir') itb(K, -3); K.mt = null; };
const D = { esitle, konf, kod, turnuva, donemGuc, gercekGrup, gercekSec, icinde, havuzYil, yeter, oto, adaylar, goreve, sezonAc, elemeAday, elemeKur, turnuvaKur, hedefYaz, kapat, kapanis, bitirEleme, kadroKur, acik, birak };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.MILLI = D;
})(typeof window !== 'undefined' ? window : globalThis);
