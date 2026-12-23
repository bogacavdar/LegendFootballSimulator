'use strict';
/* Kariyer boyu hikâyeler: aynı anda en çok biri sürer, üç dört tek dokunuşluk andan oluşur ve verdiğin sözü sonra hatırlatır.
   K.hik: { t: tür, id, a: an, h: an geldiği hafta, bek: cevap bekliyor, s: verilen cevaplar, o, g, b: başladığı hafta, x: rakip } ; K.hikB: anlatılmış hikâyeler */
(function (g) {
const M = g.MOTOR || require('./motor.js'), KY = g.KARIYER || require('./kariyer.js'), kis = KY.kis;
const oyn = (K, id) => { const t = K.c.takimlar[0], i = t.L.findIndex((o, j) => o[10] === id && !t.d[j].st), d = t.d[i]; return d ? { o: d.o + (d.ko || 0), g: d.g + (d.kg || 0), sk: d.sk, cz: d.cz, d } : null; };
const mor = (K, id, n) => KY.moralOyna(K, id, n), hep = (K, n) => K.c.takimlar[0].d.forEach(d => { if (!d.st) d.m = kis(d.m + n, 15, 92); });
const mac = (K, h) => { const T = K.c.tur[h], m = T && T.m.find(x => x[0] === 0 || x[1] === 0); return m ? { r: K.c.takimlar[m[0] === 0 ? m[1] : m[0]].ad, ev: m[0] === 0, m } : null; };
/* Son maçında sakat ya da cezalı mı */
const yokMu = o => o.sk > 0 || o.cz > 0;
/* Oyuncuyu ilk 11'e koyar ya da kenara alır; yeri mevkisine göre bulunur */
function dizi(K, p, gir) {
  const t = K.c.takimlar[0], S = M.DIZ[t.diz], i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st), v = (n, k) => t.L[n] && !t.d[n].st && !t.d[n].sk && !t.d[n].cz ? t.L[n][4] * M.uyum(S[k].m, { mv: t.L[n][2] }) : 0; if (i < 0 || !Array.isArray(t.ilk)) return; const k0 = t.ilk.indexOf(i);
  if (gir && k0 < 0) { const k = S.map((s, k) => [k, M.uyum(s.m, { mv: p.mv }), v(t.ilk[k], k)]).sort((a, b) => b[1] - a[1] || a[2] - b[2])[0][0]; t.ilk = t.ilk.slice(); t.ilk[k] = i; }
  if (!gir && k0 >= 0) { const y = t.L.map((_, n) => n).filter(n => !t.ilk.includes(n)).sort((a, b) => v(b, k0) - v(a, k0))[0]; if (y != null && v(y, k0)) { t.ilk = t.ilk.slice(); t.ilk[k0] = y; } }
}
const soy = p => M.soy(p.ad), yas = (K, p) => KY.yasi(p.dog, K.y), KART_ = () => typeof KC !== 'undefined' ? KC : g.KC_ || {};
/* Gerçekte o sezonun sonunda bırakan oyuncu; kurguda 36 yaşını geçen */
const sonu = (K, p) => { if (p.krl || p.pot) return false; const y = yas(K, p); if (y < 33) return false; if (KY.kurguMu(K.y + 1)) return y > 36; const k = KART_()[p.id]; return !!k && KY.emekli(k, p.dog, K.y + 1); };

const TUR = {
  veda: {
    bul: (K, h, N) => h >= 2 && h < N * .4 && K.P.filter(p => sonu(K, p) && p.ov >= KY.guc11(K.P.map(q => KY.satir(q, K.y))) - 5).sort((a, b) => b.ov - a.ov)[0],
    an: [
      (K, p) => ({ u: `${p.ad} kapını kapatıp oturdu`, s: '"Hocam, bu benim son sezonum. Kimseye söylemedim, önce sen bil."', c: ['Son sezonunda her hafta sahada olacaksın', 'Seni büyük maçlara saklayacağım', 'Kararına saygım var, formayı yine kazanman gerek'] }),
      (K, p, H, o) => { const n = K.c.i - H.b, m = o.o - H.o, oz = m >= n * .6; return { u: `${p.ad}, devre arası`, s: H.s[0] === 0 ? oz ? '"Her hafta sahada olacaksın demiştin. Sözünü tuttun hocam, bacaklarım yirmi yaşında gibi."' : '"Her hafta sahada olacaksın demiştin. Tribünden izlemeye alıştım artık."' : H.s[0] === 1 ? oz ? '"Büyük maçlara saklayacaktın, neredeyse her hafta oynadım. Şikâyetim yok hocam."' : m ? '"Büyük maçlara sakladın beni hocam. Bacaklarım hâlâ taze."' : '"Beni büyük maçlara saklayacaktın. Hâlâ bekliyorum hocam."' : oz ? '"Formayı kazan demiştin. Kazandım galiba hocam."' : '"Formayı kazan demiştin. Biraz daha şans ver hocam."', a: `O konuşmadan beri ${n} haftada ${m} maç oynadı.`, c: ['Gençler seni izliyor, bildiğini onlara öğret', 'Kalan maçlarda sana daha çok ihtiyacım var', 'Bir yıl daha kalmayı düşünür müsün?'] }; },
      (K, p, H, o) => { const x = mac(K, K.c.i); if (yokMu(o)) return { u: `Son maç: ${x ? x.r : ''}`, s: `${p.ad} son maçında ${o.sk ? 'sakat' : 'cezalı'}, forma giyemiyor. Tribünler yine de pankart hazırladı.`, a: `Bu sezon ${o.o} maç, ${o.g} gol.`, c: ['Maçtan önce sahaya çık, alkışını al', 'Yanımda, kulübede otur', 'Bugün tribünden izle'] }; return { u: `Son maç: ${x ? x.r : ''}`, s: `Tribünler ${p.ad} için pankart hazırladı.`, a: `Bu sezon ${o.o} maç, ${o.g} gol.`, c: ['Pazubandı tak, ilk 11\'desin', 'Son yarım saatte gireceksin, herkes ayakta alkışlasın', 'Önce puan. Oynatamam'] }; },
    ],
    ne: (K, H, N, o) => H.a === 1 ? K.c.i >= Math.max(H.b + 6, Math.floor(N * .52)) : K.c.i >= N - 1,
    ce: [
      (K, p, i) => (mor(K, p.id, [12, 7, -3][i]), i < 2 && (p.gor = 1), [`${soy(p)} gülümsedi. "Söz mü hocam?"`, `${soy(p)} başını salladı. Dinlenmek ona da iyi gelecek.`, `${soy(p)} ayağa kalktı. "Başka türlüsünü beklemezdim."`][i]),
      (K, p, i) => { if (i === 0) { hep(K, 3); for (const q of K.P) if (q.pot) q.gp = (q.gp || 0) + .3; return `${soy(p)} antrenmandan sonra gençlerle kalıyor. Bütün takımın morali yükseldi.`; } if (i === 1) { mor(K, p.id, 9); return `${soy(p)} botlarını parlattı. "Beni son düdüğe kadar oynat."`; } if (Math.random() < .4) { p.kal1 = K.y; K.hik.son = 1; mor(K, p.id, 14); KY.haber(K, `${p.ad} bırakmaktan vazgeçti, bir yıl daha kalıyor.`); KY.ani(K, `${p.ad} bırakmaktan vazgeçti, bir yıl daha kalıyor.`); return `Uzun uzun sustu. "Peki hocam. Bir yıl daha."`; } return `"Keşke hocam. Dizlerim izin vermiyor."`; },
      (K, p, i, o) => { const yok = yokMu(o); if (!yok) dizi(K, p, i === 0); mor(K, p.id, [15, 8, -20][i]); KY.tarOyna(K, [6, 4, -7][i], [`${soy(p)} için gözyaşı döktüler.`, yok ? `${soy(p)} kulübeye yürürken stat ayaktaydı.` : `${soy(p)} çıkarken stat ayaktaydı.`, `${soy(p)} veda edemeden gittiği için kırgınlar.`][i]); hep(K, [3, 2, -4][i]); KY.haber(K, i < 2 ? `${p.ad} futbola veda ediyor. Tribünler adını dakikalarca söyledi.` : yok ? `${p.ad} son maçını tribünden izledi.` : `${p.ad} son maçını kulübeden izledi.`); return yok ? [`Orta yuvarlakta durdu, uzun uzun el salladı.`, `"Buradan da maç oynanır hocam."`, `Hiçbir şey söylemeden çıktı. Takım gördü.`][i] : [`Pazubandı takarken elleri titredi.`, `"Yarım saat bana yeter hocam."`, `Hiçbir şey söylemeden çıktı. Takım gördü.`][i]; },
    ],
  },
  genc: {
    bul: (K, h, N) => h >= 5 && h < N * .55 && K.P.filter(p => !p.krl && yas(K, p) <= 19 && p.ov >= KY.guc11(K.P.map(q => KY.satir(q, K.y))) - 13 && (oyn(K, p.id) || { o: 9 }).o === 0).sort((a, b) => (b.pot || b.ov + 6) - (a.pot || a.ov + 6))[0],
    an: [
      (K, p) => ({ u: 'Altyapı hocan aradı', s: `"${p.ad} hazır. ${yas(K, p)} yaşında ama korkusu yok. Ona bir maç ver."`, c: ['İlk fırsatta oynatacağım', 'Önce benimle antrenmana çıksın', 'Daha erken, acele etmeyelim'] }),
      (K, p, H, o) => o.o > H.o ? { u: `${p.ad} ilk maçına çıktı`, s: H.s[0] === 2 ? '"Daha erken demiştin hocam. Yine de beni oynattın, bunu unutmam."' : '"Soyunma odasında bacaklarım titriyordu. Çimlere basınca geçti."', c: ['Artık buralısın, forman hazır', 'Üç hatan vardı, gel birlikte izleyelim', 'Bugün eve git, annenle babanla kutla'] } : { u: `${p.ad} kapıda bekliyor`, s: H.s[0] === 0 ? '"İlk fırsatta demiştin hocam. Ben hâlâ bekliyorum."' : '"Arkadaşlarım başka takımlarda oynuyor. Ben ne zaman?"', c: ['Haklısın, bu ay oynayacaksın', 'Sabret, seni harcamak istemiyorum', 'Yazın kiraya gidip oynaman daha iyi'] },
      (K, p, H, o) => o.o === H.o ? { u: `Gazeteler ${p.ad} için yazıyor`, s: H.s[1] === 0 ? '"Bu ay oynayacaksın denmiş ama hâlâ forma giymedi."' : '"Bu yetenek neden oynatılmıyor?"', c: ['Haklılar, bu hafta kadroda', 'Yazın onu oynayacağı bir kulübe göndereceğim', 'Basına "onu rahat bırakın" de'] } : ({ u: o.g > H.g ? `${p.ad} ilk golünü attı` : `Gazeteler ${p.ad} için yazıyor`, s: o.g > H.g ? 'Gol sonrası sana koştu. Bütün kulübe üstünüze atladı.' : `"Geleceğin yıldızı mı?" Genç oyuncun ${o.o} maçta göründü, herkes onu konuşuyor.`, c: ['Manşetleri odasına as, hak etti', 'Gazete okumasını yasakla', 'Basına "onu rahat bırakın" de'] }),
    ],
    ne: (K, H, N, o) => H.a === 1 ? o.o > H.o || K.c.i >= H.b + 9 : o.g > H.g || K.c.i >= H.h + 7,
    ce: [
      (K, p, i) => { mor(K, p.id, [12, 6, -6][i]); if (i === 1) p.gp = (p.gp || 0) + .5; return [`Altyapıdaki çocuklar duvara ${soy(p)} adını yazdı bile.`, `${soy(p)} ilk antrenmanda kimseye pas vermedi. Beğendin.`, `Altyapı hocan bir şey demedi ama yüzü düştü.`][i]; },
      (K, p, i, o, H) => { const oy = o.o > H.o; mor(K, p.id, oy ? [10, 3, 8][i] : [8, -2, 0][i]); p.gp = (p.gp || 0) + (oy ? [.3, .8, .4][i] : [.1, .2, .2][i]); return oy ? [`Dolabına kendi adının yazılı olduğunu görünce ağladı.`, `Kaydı üç kez başa sardı. Çabuk öğreniyor.`, `Ertesi gün herkesten önce tesisteydi.`][i] : [`Gözleri parladı. Bu sözü unutmayacak.`, `Anladığını söyledi. Pek anlamış görünmüyordu.`, `"Nereye olursa hocam, yeter ki oynayayım."`][i]; },
      (K, p, i, o, H) => { if (o.o === H.o) { mor(K, p.id, [7, 3, 1][i]); return [`${soy(p)} bu sefer inanmak istiyor.`, `"Teşekkür ederim hocam. Dönünce burada oynarım."`, `Haberler kesildi. ${soy(p)} yine bekliyor.`][i]; } mor(K, p.id, [9, 2, 6][i]); p.gp = (p.gp || 0) + [0, .6, .3][i]; if (i === 2) KY.tarOyna(K, 1.5); KY.haber(K, `${p.ad} artık herkesin bildiği bir isim.`); KY.ani(K, `${p.ad} artık herkesin bildiği bir isim.`); return [`Bir hafta boyunca yürüyüşü değişti.`, `Telefonunu masana bıraktı. Ayakları yerde.`, `${soy(p)} sana mesaj attı: "Sağ ol hocam."`][i]; },
    ],
  },
  eski: {
    bul: (K, h) => { const x = mac(K, h); if (!x || x.m[2]) return null; return K.P.filter(p => p.esk && p.esk === x.r && !p.krl && (oyn(K, p.id) || {}).o > 0).sort((a, b) => b.ov - a.ov)[0]; },
    kur: (K, p, H) => { H.x = p.esk; },
    an: [
      (K, p, H) => ({ u: `Sıradaki rakip ${H.x}`, s: `"Orada yıllarım geçti hocam. Gol atarsam sevinmem, bunu bil." ${p.ad} eski takımıyla karşılaşıyor.`, c: ['Onlara neyi bıraktıklarını göster', 'Sıradan bir maç, öyle oyna', 'İstersen bu maçta dinlen'] }),
      (K, p, H, o) => { const x = mac(K, H.b), r = x && x.m[2], bz = r ? r[x.ev ? 0 : 1] : 0, on = r ? r[x.ev ? 1 : 0] : 0; return { u: `${H.x} maçının ardından`, s: o.g > H.g ? `${p.ad} attı ve elini kaldırıp özür diledi. Deplasman tribünü bile alkışladı.` : o.o === H.o ? `${p.ad} maçı kenardan izledi, sonra eski arkadaşlarına sarıldı.` : bz > on ? `"Kazandık ama içim buruk hocam." ${p.ad} formasını eski takımına bıraktı.` : `"En çok bu maçı kazanmak istiyordum." ${p.ad} soyunma odasından en son çıktı.`, c: ['Yanına otur, bir şey söyleme', 'Artık senin evin burası', 'Geçti, gelecek haftaya bak'] }; },
    ],
    ne: (K, H) => K.c.i > H.b,
    ce: [
      (K, p, i) => { mor(K, p.id, [9, 3, -4][i]); return [`${soy(p)} dişlerini sıktı. Bu hafta kimse ona yaklaşmasın.`, `"Sıradan bir maç" dedi kendi kendine, üç kez.`, `"Kaçtı derler hocam." Yine de sana kırılmadı.`][i]; },
      (K, p, i) => { mor(K, p.id, [6, 8, 1][i]); if (i === 1) p.sad = 1; return [`Uzun süre konuşmadınız. Bazen yetiyor.`, `"Evet hocam," dedi, "burası."`, `Başını salladı. Çantasını topladı.`][i]; },
    ],
  },
  oruc: {
    bul: (K, h) => h >= 6 && K.P.filter(p => !p.krl && p.mv[0] === 'SF' && (x => x && x.o >= 6 && !x.g)(oyn(K, p.id))).sort((a, b) => b.ov - a.ov)[0],
    an: [
      (K, p, H, o) => ({ u: `${p.ad} gol atamıyor`, s: `"${o.o} maç oldu hocam. Kale küçülüyor sanki."`, c: ['Senden vazgeçmem, forma senin', 'Birkaç hafta kenarda nefes al', 'Antrenmandan sonra her gün elli şut'] }),
      (K, p, H, o) => o.g > H.g ? { u: `${p.ad} sonunda attı`, s: H.s[0] === 0 ? '"Senden vazgeçmem demiştin. O gol senindi hocam."' : H.s[0] === 1 ? '"Kenarda çok düşündüm. İyi geldi."' : '"Elli şutun hangisiydi bilmiyorum ama biri tuttu."', c: ['Zinciri kırdın, arkası gelir', 'Rakip artık senden korksun', 'Golü sana yakıştı, savunman da'] } : { u: `${p.ad} hâlâ suskun`, s: `${o.o} maç, gol yok. Tribünden ıslıklar geliyor.`, c: ['Tribünlere dön, onu alkışla', 'Bu yaz başka bir golcü bakacağız', 'Penaltıları sen atacaksın'] },
    ],
    ne: (K, H, N, o) => o.g > H.g || K.c.i >= H.b + 7,
    ce: [
      (K, p, i) => { mor(K, p.id, [12, -2, 5][i]); if (i === 2) p.gp = (p.gp || 0) + .3; return [`${soy(p)} ilk kez gözünün içine baktı.`, `Bir şey demedi. Belki de o da bunu istiyordu.`, `Tesis görevlisi ışıkları artık geç söndürüyor.`][i]; },
      (K, p, i, o, H) => { const at = o.g > H.g; mor(K, p.id, at ? [12, 10, 7][i] : [10, -10, 7][i]); if (!at && i === 0) KY.tarOyna(K, -1); return at ? [`Gülerken gözleri doldu.`, `Kaleciler artık onu izliyor.`, `"Savunmayı da mı hocam?" Herkes güldü.`][i] : [`Islıklar bir an sustu. ${soy(p)} bunu gördü.`, `Duydu. Herkes duydu.`, `Topu alıp beyaz noktaya koydu, antrenmanda bile.`][i]; },
    ],
  },
};
const ARA = 4, EN = 3;   // iki hikâye arası en az dört hafta, sezonda en çok üç hikâye
function hafta(K) {
  const c = K.c; if (K.kov || c.bitti) { K.hik = null; return; } const h = c.i, N = c.tur.length; let H = K.hik; K.hikB ||= [];
  if (H) {
    const p = K.P.find(x => x.id === H.id), o = p && oyn(K, H.id); if (!p || p.krl || !o) { K.hik = null; K.hikH = h; return; }
    if (H.bek) { if (h - H.h < 3) return; cevap(K, p, H, 1, o, 1); H = K.hik; if (!H) return; }   // cevap gelmezse orta yol
    if (!H.bek && TUR[H.t].ne(K, H, N, o)) { H.bek = 1; H.h = h; } return;
  }
  if (h - (K.hikH ?? -9) < ARA || K.hikB.filter(x => x[2] === K.y).length >= EN) return;
  for (const t of ['veda', 'eski', 'genc', 'oruc']) { if (K.hikB.some(x => x[0] === t && (x[2] === K.y || t !== 'veda' && x[2] > K.y - 2))) continue; const p = TUR[t].bul(K, h, N); if (!p || K.hikB.some(x => x[0] === t && x[1] === p.id)) continue;
    const o = oyn(K, p.id) || { o: 0, g: 0 }; K.hik = { t, id: p.id, a: 0, h, b: h, bek: 1, s: [], o: o.o, g: o.g }; if (TUR[t].kur) TUR[t].kur(K, p, K.hik); K.hikB.push([t, p.id, K.y]); return; }
}
function oku(K) { const H = K.hik; if (!H || !H.bek) return null; const p = K.P.find(x => x.id === H.id), o = p && oyn(K, H.id); if (!o) { K.hik = null; return null; } return { p, ...TUR[H.t].an[H.a](K, p, H, o) }; }
function cevap(K, p, H, i, o, oto) { const t = TUR[H.t].ce[H.a](K, p, i, o, H); H.s.push(i); H.bek = 0; H.a++; if (H.a >= TUR[H.t].an.length || H.son) { K.hik = null; K.hikH = K.c.i; } if (!oto) return { t, e: [] }; }
const yanit = (K, i) => { const H = K.hik, p = K.P.find(x => x.id === H.id); return cevap(K, p, H, i, oyn(K, H.id)); };
/* ---- Yaz istekleri: sezon açılmadan iki üç oyuncu ne beklediğini söyler, verdiğin cevabın karşılığı haftalar sonra gelir.
   plan.dlk: [{ id, t, n, c }] ekrandaki istekler; K.dlk: [{ id, t, c, n, b }] süren sözler; K.dlkS: bu hafta sonuçlanan sözlerin cümleleri */
const DLK = {
  forma: { yaz: x => x.n ? `"Geçen sezon ${x.n} maç oynadım. Bu yıl daha çoğunu istiyorum."` : '"Geçen sezon hiç oynamadım. Bu yıl formayı istiyorum."', c: ['Bu yıl oynayacaksın', 'Formayı kazanman gerek', 'Sana oynayacağın bir kulüp bulalım'], no: 'Söz verirsen sezonun ilk yarısında en az altı maç oynatmalısın.' },
  gol: { yaz: x => `"Geçen sezon ${x.g} gol attım. Bu yıl ${x.n} gol atacağım, yaz bir kenara."`, c: ['Takım sana oynayacak', 'Önce takım, sonra gol', `Yetmez, daha fazlasını isterim`], no: 'Devre arasında nerede olduğuna birlikte bakarsınız.' },
  kupa: { yaz: () => '"Bana kalan yıllar belli. Bir kupa kaldırmadan gitmek istemiyorum."', c: ['Bu yıl kaldıracağız', 'Adım adım gideceğiz', 'Kupa sözü vermem, emek sözü veririm'], no: 'Kupa sözü verirsen sezon sonunda hatırlayacak.' },
};
function dilekler(K, pl) {
  if (pl.dlk) return pl.dlk; const git = new Set([...pl.giden.filter(x => x.git).map(x => x.id), ...pl.biten.filter(x => !x.kal).map(x => x.id), ...pl.birakan.map(x => x.id)]), G = Object.fromEntries(pl.gelisim.map(x => [x.id, x.ov])), P = K.P.filter(p => !p.krl && !git.has(p.id) && !p.lis && !p.bv && !p.mut), ov = p => G[p.id] || p.ov, S_ = P.map(ov).sort((a, b) => b - a), b11 = S_[Math.min(10, S_.length - 1)] || 0, L = [], ist = id => oyn(K, id) || { o: 0, g: 0 }, al = (t, p, e) => { if (p && !L.some(x => x.id === p.id)) L.push({ t, id: p.id, ad: p.ad, ...e }); };
  const f = P.map(p => [p, ist(p.id)]).filter(([p, i]) => i.o < 12 && ov(p) >= b11 - 6 && ov(p) <= b11 + 4 && p.gel !== K.y + 1).sort((x, y) => ov(y[0]) - ov(x[0]) + (yas(K, y[0]) < 24 ? 2 : 0) - (yas(K, x[0]) < 24 ? 2 : 0))[0]; if (f) al('forma', f[0], { n: f[1].o });
  const s = P.map(p => [p, ist(p.id)]).filter(([p, i]) => i.g >= 6 && ['SF', 'KNT', 'OOS'].includes(p.mv[0])).sort((x, y) => y[1].g - x[1].g)[0]; if (s) al('gol', s[0], { g: s[1].g, n: s[1].g >= 25 ? s[1].g + 2 : Math.max(8, Math.round(s[1].g * 1.15)) });
  const u = P.filter(p => yas(K, p) >= 29 && ov(p) >= b11 + 2 && !p.kpi).sort((x, y) => ov(y) - ov(x))[0]; if (u && K.hedef <= 6) al('kupa', u, {});
  return pl.dlk = L;
}
const dilekYaz = (x) => ({ ad: x.ad, s: DLK[x.t].yaz(x), c: DLK[x.t].c, no: DLK[x.t].no });
/* Yeni sezon kurulurken: cevaplar söze dönüşür */
function dilekKur(K, L) {
  K.dlk = []; K.dlkS = null; for (const x of L || []) { const p = K.P.find(q => q.id === x.id); if (!p || x.c == null) continue; if (x.t === 'kupa') p.kpi = 1;
    mor(K, p.id, { forma: [8, 0, 0], gol: [6, -2, 0], kupa: [7, 2, -2] }[x.t][x.c]); if (x.t === 'forma' && x.c === 2) { p.lis = 1; continue; } if (x.t === 'gol' && x.c === 2) { x.n = Math.min(x.n + 4, Math.round(x.n * 1.2)); p.gp = (p.gp || 0) + .3; } K.dlk.push({ id: x.id, t: x.t, c: x.c, n: x.n }); } }
function dilekBak(K) {
  K.dlkS = null; if (!K.dlk || !K.dlk.length || K.kov) return; const h = K.c.i, N = K.c.tur.length, S_ = [], kal = [];
  for (const x of K.dlk) { const p = K.P.find(q => q.id === x.id), o = p && oyn(K, x.id); if (!o) continue; const sk = o.sk > 4 && x.t !== 'kupa'; let m = null;
    if (x.t === 'forma') { if (o.o >= 6) { mor(K, p.id, x.c ? 8 : 10); m = x.c ? `${p.ad} formayı kazandı: ${o.o} maç. "Sen istedin, ben çalıştım hocam."` : `${p.ad} ${o.o}. maçına çıktı. "Yazın verdiğin sözü tuttun hocam."`; } else if (h >= Math.floor(N / 2)) { if (x.c || sk) m = x.c ? '' : null; else { mor(K, p.id, -16); p.kir = (p.kir || 0) + 1; m = `${p.ad} devre arasında ${o.o} maçta kaldı. "Yazın bana oynayacaksın demiştin."`; } if (!m) continue; } }
    else if (x.t === 'gol') { if (o.g >= x.n) { mor(K, p.id, 12); m = `${p.ad} sözünü tuttu: ${o.g} gol. "Yaz bir kenara demiştim hocam."`; } else if (!x.y && h >= Math.floor(N / 2)) { x.y = 1; const iyi = o.g >= x.n * .45; mor(K, p.id, iyi ? 5 : x.c === 1 ? 0 : -5); S_.push(iyi ? `${p.ad} ilk yarıda ${o.g} gol attı, yazın söylediği ${x.n} gole doğru gidiyor.` : x.c === 1 ? `${p.ad} ${o.g} golde. "Önce takım demiştin hocam, ben de öyle oynuyorum."` : `${p.ad} ilk yarıda ${o.g} golde kaldı, yazın ${x.n} demişti. Kendine kızıyor.`); } }
    else { const sm = (K.kup || []).some(q => q.bitti && q.sampiyon === 0); if (sm) { mor(K, p.id, 15); hep(K, 3); m = x.c === 0 ? `${p.ad} kupayı kaldırırken seni işaret etti. "Söz verdi, tuttu."` : `${p.ad} sonunda bir kupa kaldırdı. Soyunma odasında en son o kaldı.`; } else if (h >= N - 1) { const s = g.SEZON.derece(K.c, 0); if (s === 1) m = `${p.ad} son haftaya lider giriyor. "Hocam, bu sefer olacak."`; else if (x.c === 0) { mor(K, p.id, -10); m = `${p.ad} sessiz. "Bu yıl kaldıracağız demiştin hocam. Belki seneye."`; } else continue; } }
    if (m) S_.push(m); else kal.push(x); }
  K.dlk = kal; if (S_.length) { K.dlkS = S_; S_.forEach(m => { KY.haber(K, m); KY.ani(K, m); }); }
}
const D = { dilekler, dilekYaz, dilekKur, dilekBak, hafta, oku, yanit, yeniSezon(K) { K.hik = null; K.hikH = -9; }, sonu, TUR };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.HIKAYE = D;
})(typeof window !== 'undefined' ? window : globalThis);
