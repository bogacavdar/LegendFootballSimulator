'use strict';
/* Kariyer boyu hikâyeler: aynı anda en çok biri sürer, üç dört tek dokunuşluk andan oluşur ve verdiğin sözü sonra hatırlatır.
   K.hik: { t: tür, id, a: an, h: an geldiği hafta, bek: cevap bekliyor, s: verilen cevaplar, o, g, b: başladığı hafta, x: rakip } ; K.hikB: anlatılmış hikâyeler */
(function (g) {
const M = g.MOTOR || require('./motor.js'), KY = g.KARIYER || require('./kariyer.js');
const oyn = (K, id) => { const t = K.c.takimlar[0], i = t.L.findIndex((o, j) => o[10] === id && !t.d[j].st), d = t.d[i]; return d ? { o: d.o + (d.ko || 0), g: d.g + (d.kg || 0), sk: d.sk, cz: d.cz, d } : null; };
const kpl = o => o && o.d.kg ? 'kupalarla ' : '';   // gol sayısında kupa golü de varsa söylenir
const mor = (K, id, n) => KY.moralOyna(K, id, n), hep = (K, n) => KY.hepMoral(K, n);
const mac = (K, h) => { const T = K.c.tur[h], m = T && T.m.find(x => x[0] === 0 || x[1] === 0); return m ? { r: K.c.takimlar[m[0] === 0 ? m[1] : m[0]].ad, ev: m[0] === 0, m } : null; };
/* Şu an ilk 11'de mi */
const ilkte = (K, id) => { const t = K.c.takimlar[0]; return Array.isArray(t.ilk) && t.ilk.some(i => t.L[i] && t.L[i][10] === id && !t.d[i].st); };
const dpl = K => { const x = mac(K, K.c.i); return !!x && !x.ev; };   // bu haftaki maç deplasmanda mı
/* Son maçında sakat ya da cezalı mı */
const yokMu = o => o.sk > 0 || o.cz > 0;
/* Oyuncuyu ilk 11'e koyar ya da kenara alır; yeri mevkisine göre bulunur */
function dizi(K, p, gir) {
  const t = K.c.takimlar[0], S = M.DIZ[t.diz], i = t.L.findIndex((o, j) => o[10] === p.id && !t.d[j].st), v = (n, k) => t.L[n] && !t.d[n].st && !t.d[n].sk && !t.d[n].cz ? t.L[n][4] * M.uyum(S[k].m, { mv: t.L[n][2] }) : 0; if (i < 0 || !Array.isArray(t.ilk)) return; const k0 = t.ilk.indexOf(i);
  if (gir && k0 < 0) { const k = S.map((s, k) => [k, M.uyum(s.m, { mv: p.mv }), v(t.ilk[k], k)]).sort((a, b) => b[1] - a[1] || a[2] - b[2])[0][0]; t.ilk = t.ilk.slice(); t.ilk[k] = i; }
  if (!gir && k0 >= 0) { const y = t.L.map((_, n) => n).filter(n => !t.ilk.includes(n)).sort((a, b) => v(b, k0) - v(a, k0))[0]; if (y != null && v(y, k0)) { t.ilk = t.ilk.slice(); t.ilk[k0] = y; } }
}
/* Oyuncunun kimliğindeki kulüpleri (kimlik/): transferle geldiği kulüpte kaç yıl geçirdi. Dosya inmemişse ya da kayıt yoksa 0: konuşma o zaman süre söylemez */
const KIM_ = () => typeof KM !== 'undefined' ? KM : g.KM_ || {}, duz = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function kacYil(p) {
  const k = KIM_()[p.id]; if (!k || !p.esk || KY.dolgu(p.id)) return 0; const a = duz(p.esk), B = k[1].map(x => x[1]); let n = 0;
  for (const [u, b, s] of k[1]) { const q = duz(u); if (b > p.gel || !(q === a || q.includes(a) || a.includes(q))) continue; n += Math.max(1, Math.min(s || Math.min(...B.filter(x => x > b), p.gel), p.gel) - b); } return n;
}
const gor_ = p => p.mv[0] === 'KL' ? 'k' : ['STP', 'BEK', 'DOS'].includes(p.mv[0]) ? 's' : 'h';
/* Eski takımına karşı: söz mevkisine ve orada geçirdiği süreye göre. [üç yıl ve üstü, daha kısa, bilinmiyor] */
const ESKI = { k: ['O kaleyi yıllarca korudum hocam. Bu kez karşılarındayım.', 'O kaleyi kısa süre korudum hocam. Bu kez karşılarındayım.', 'Eski takımıma karşı kaledeyim hocam. Bu hafta gol yemek istemiyorum.'],
  s: ['Orada yıllarım geçti hocam. Beni iyi tanırlar ama bu hafta kimseyi geçirmem.', 'Orada az kaldım ama unutmadım hocam. Bu hafta kimseyi geçirmem.', 'Eski formama karşı oynayacağım hocam. Bu hafta kimseyi geçirmem.'],
  h: ['Orada yıllarım geçti hocam. Gol atarsam sevinmem, bunu bil.', 'Orada az kaldım ama unutmadım hocam. Gol atarsam sevinmem.', 'Eski formama karşı oynayacağım hocam. Gol atarsam sevinmem, bunu bil.'] };
/* Genç oyuncunun ilk maçı ve ilk golü hangi maçtaydı: { r: rakip, k: kupanın adı, h: hafta }. H.lo, H.lg ligdeki, H.kx kupalardaki son sayıları */
function izle(K, H, o) {
  const d = o.d, kx = Object.fromEntries(Object.entries(d.kx || {}).map(([a, x]) => [a, [x.o || 0, x.g || 0]])), nerede = (lig, j) => { if (lig) { const x = mac(K, K.c.i - 1); if (x) return { r: x.r, h: K.c.i }; } for (const a in kx) if (kx[a][j] > ((H.kx || {})[a] || [0, 0])[j]) { const q = (K.kup || []).find(q => q.ad === a), m = q && q.tur.flatMap(t => t.m).filter(m => m[2] && (m[0] === 0 || m[1] === 0)).pop(); if (m) return { r: q.takimlar[m[0] ? m[0] : m[1]].ad, k: a, h: K.c.i }; } return null; };
  if (H.lo == null) { if (o.o > H.o) H.mm = null; if (o.g > H.g) H.gm = null; } else { if (H.mm === undefined && o.o > H.o) H.mm = nerede(d.o > H.lo, 0); if (H.gm === undefined && o.g > H.g) H.gm = nerede(d.g > H.lg, 1); } H.lo = d.o; H.lg = d.g; H.kx = kx;
}
const macAd = x => x.k ? `${x.k} maçında ${x.r} karşısında` : `${x.r} maçında`;
const soy = p => M.soy(p.ad), yas = (K, p) => KY.yasi(p.dog, K.y), KART_ = () => typeof KC !== 'undefined' ? KC : g.KC_ || {};
/* Gerçekte o sezonun sonunda bırakan oyuncu; kurguda 36 yaşını geçen */
const sonu = (K, p) => { if (p.krl || p.pot) return false; const y = yas(K, p); if (y < 33) return false; if (KY.kurguMu(K.y + 1)) return y > 36; const k = KART_()[p.id]; return !!k && KY.emekli(k, p.dog, K.y + 1); };

/* Aynı konuşma oyuncunun kayıtlı geçmişine göre başka cümleyle açılır (DERT.sec). Seçeneklerin anlamı ve sonradan anılan sözler değişmez */
const DR = () => g.DERT || require('./dert.js');
const VEDA = {
  s: [v => `${v.z} ${v.x} maçında şampiyonluk golünü attım. Bu benim son sezonum hocam, önce sen bil.`, ['O golü atan adam son sezonunda her hafta sahada olacak', 'O golü unutmadım. Seni büyük maçlara saklayacağım', 'Kararına saygım var ama formayı yine kazanman gerek']],
  f: [v => `${v.z} kupa finalini benim golümle kazandık. Bundan güzelini yaşamam, bu son sezonum.`, ['Bir kez daha yaşarsın, her hafta sahada olacaksın', 'Final oyuncususun, seni büyük maçlara saklayacağım', 'Güzel bir son için formayı yine kazanman gerek']],
  k: [v => `${v.z} ${v.x} golle gol kralı oldum. Zirveye yakınken bırakmak istiyorum, bu son sezonum.`, ['Gollerin sürsün, her hafta sahada olacaksın', 'Seni büyük maçlara saklayacağım, golün orada lazım', 'Kararına saygım var, formayı yine kazanman gerek']],
  p: [v => `${v.z} kupayı kaptan olarak kaldırdım. Bu son sezonum hocam, takıma söylemeden sana geldim.`, ['Kaptan son sezonunda her hafta sahada olacak', 'Kaptanı büyük maçlara saklayacağım', 'Kaptan da olsan formayı yine kazanman gerek']],
  '-': [v => `${v.z} oynayacağıma söz verip tutmamıştın. Kırgın değilim, ama bu benim son sezonum.`, ['Bu kez tutacağım: her hafta sahada olacaksın', 'Seni büyük maçlara saklayacağım, bu kez gerçekten', 'Haklısın, ama formayı yine kazanman gerek']],
  '+': [v => `${v.z} bana verdiğin sözü tuttun. O yüzden ilk sana söylüyorum, bu benim son sezonum.`, ['Bir söz daha: her hafta sahada olacaksın', 'Seni büyük maçlara saklayacağım', 'Teşekkür ederim. Ama formayı yine kazanman gerek']],
  m: [v => `${v.z} seninle şampiyon oldum. Bu benim son sezonum hocam, iyi bitirmek istiyorum.`, ['İyi bitireceğiz, her hafta sahada olacaksın', 'Bir şampiyonluk daha için seni büyük maçlara saklayacağım', 'İyi bitirmek için formayı yine kazanman gerek']],
  a: [() => 'Bu kulübün altyapısından çıktım, burada bitirmek istiyorum. Bu benim son sezonum.', ['Kendi evinde, her hafta sahada olacaksın', 'Seni büyük maçlara saklayacağım, tribün seni orada görsün', 'Evin burası ama formayı yine kazanman gerek']],
  n: [v => `${v.x} sezondur birlikteyiz hocam. Bu benim sonuncum, senden duysunlar istedim.`, ['O zaman her hafta sahada olacaksın', 'Yılların hatırına seni büyük maçlara saklayacağım', 'Beni tanırsın, formayı yine kazanman gerek']],
  0: [() => 'Hocam, bu benim son sezonum. Kimseye söylemedim, önce sen bil.', ['Son sezonunda her hafta sahada olacaksın', 'Seni büyük maçlara saklayacağım', 'Kararına saygım var, formayı yine kazanman gerek']],
  1: [() => 'Yaz boyunca düşündüm. Bu sezonun sonunda futbolu bırakıyorum hocam.', ['Son sezonunda seni her hafta sahada istiyorum', 'Son sezonunda seni büyük maçlara saklayacağım', 'Bırakacağın güne kadar formayı yine kazanman gerek']],
  2: [() => 'Vücudum artık yeter diyor. Bu son sezonum, hakkıyla bitirmek istiyorum.', ['Bitirene kadar her hafta sahada olacaksın', 'Vücudunu koruruz, seni büyük maçlara saklayacağım', 'Hakkıyla bitirmek için formayı yine kazanman gerek']],
};
const TUR = {
  veda: {
    kur: (K, p, H) => { H.v = DR().sec(K, p, 'v', VEDA); },
    bul: (K, h, N) => h >= 2 && h < N * .4 && K.P.filter(p => sonu(K, p) && p.ov >= KY.guc11(K.P.map(q => KY.satir(q, K.y))) - 5).sort((a, b) => b.ov - a.ov)[0],
    an: [
      (K, p, H) => { const v = H.v || { k: 0 }, [f, c] = VEDA[v.k] || VEDA[0]; return { u: `${p.ad} sezon sonunda bırakmak istiyor`, s: `"${f(v)}"`, c }; },
      (K, p, H, o) => { const n = K.c.i - H.b, m = o.o - H.o, oz = m >= n * .6; return { u: `${p.ad} seninle bir daha konuşmak istiyor`, s: H.s[0] === 0 ? oz ? '"Her hafta sahada olacaksın demiştin. Sözünü tuttun hocam, bacaklarım yirmi yaşında gibi."' : '"Her hafta sahada olacaksın demiştin. Tribünden izlemeye alıştım artık."' : H.s[0] === 1 ? oz ? '"Büyük maçlara saklayacaktın, neredeyse her hafta oynadım. Şikâyetim yok hocam."' : m ? '"Büyük maçlara sakladın beni hocam. Bacaklarım hâlâ taze."' : '"Beni büyük maçlara saklayacaktın. Hâlâ bekliyorum hocam."' : oz ? '"Formayı kazan demiştin. Kazandım galiba hocam."' : '"Formayı kazan demiştin. Biraz daha şans ver hocam."', a: `O konuşmadan beri ${n} haftada ${m} maç oynadı.`, c: ['Gençler seni izliyor, bildiğini onlara öğret', o.sk ? 'Önce iyileş, sonra konuşalım' : 'Kalan maçlarda sana daha çok ihtiyacım var', 'Bir yıl daha kalmayı düşünür müsün?'] }; },
      (K, p, H, o) => { const x = mac(K, K.c.i); if (yokMu(o)) return { u: `Son maç: ${x ? x.r : ''}`, s: `${p.ad} son maçında ${o.sk ? 'sakat' : 'cezalı'}, forma giyemiyor. ${dpl(K) ? 'Seninle gelen taraftarlar yine de pankart açtı' : 'Tribünler yine de pankart hazırladı'}.`, a: `Bu sezon ${o.o} maç${o.g ? `, ${o.g} gol` : ''}.`, c: ['Maçtan önce sahaya çık, alkışını al', 'Yanımda, kulübede otur', 'Bugün tribünden izle'] }; return { u: `Son maç: ${x ? x.r : ''}`, s: dpl(K) ? `Seninle gelen taraftarlar ${p.ad} için pankart açtı.` : `Tribünler ${p.ad} için pankart hazırladı.`, a: `Bu sezon ${o.o} maç${o.g ? `, ${o.g} gol` : ''}.`, c: ['Pazubandı tak, ilk 11\'desin', gor_(p) === 'k' ? 'Son on dakikada gireceksin, herkes ayakta alkışlasın' : 'Son yarım saatte gireceksin, herkes ayakta alkışlasın', 'Önce puan. Oynatamam'] }; },
    ],
    ne: (K, H, N, o) => H.a === 1 ? K.c.i >= Math.max(H.b + 6, Math.floor(N * .52)) && DR().oynayabilir(K, o, 3) : K.c.i >= N - 1,
    ce: [
      (K, p, i) => (mor(K, p.id, [12, 7, -3][i]), i < 2 && (p.gor = 1), [`${soy(p)} gülümsedi. "Söz mü hocam?"`, `${soy(p)} başını salladı. Dinlenmek ona da iyi gelecek.`, `${soy(p)} ayağa kalktı. "Başka türlüsünü beklemezdim."`][i]),
      (K, p, i, o) => { if (i === 0) { hep(K, 3); for (const q of K.P) if (q.pot) q.gp = (q.gp || 0) + .3; return `${soy(p)} antrenmandan sonra gençlerle kalıyor. Bütün takımın morali yükseldi.`; } if (i === 1) { mor(K, p.id, 9); return o.sk ? `${soy(p)} başını salladı. "Dönünce konuşuruz hocam."` : `${soy(p)} botlarını parlattı. "Beni son düdüğe kadar oynat."`; } if (Math.random() < .4) { p.kal1 = K.y; K.hik.son = 1; mor(K, p.id, 14); KY.haber(K, `${p.ad} bırakmaktan vazgeçti, bir yıl daha kalıyor.`); KY.ani(K, `${p.ad} bırakmaktan vazgeçti, bir yıl daha kalıyor.`); return `Uzun uzun sustu. "Peki hocam. Bir yıl daha."`; } return `"Keşke hocam. Dizlerim izin vermiyor."`; },
      (K, p, i, o) => { const yok = yokMu(o); if (!yok) dizi(K, p, i === 0); mor(K, p.id, [15, 8, -20][i]); KY.tarOyna(K, [6, 4, -7][i], [`${soy(p)} için gözyaşı döktüler.`, `${soy(p)} ${yok ? 'kulübeye yürürken' : 'sahaya girerken'} ${dpl(K) ? 'deplasman tribünü' : 'stat'} ayaktaydı.`, `${soy(p)} veda edemeden gittiği için kırgınlar.`][i]); hep(K, [3, 2, -4][i]); KY.haber(K, i < 2 ? `${p.ad} futbola veda ediyor. Tribünler adını dakikalarca söyledi.` : yok ? `${p.ad} son maçını tribünden izledi.` : `${p.ad} son maçını kulübeden izledi.`); KY.ani(K, `${p.ad} ${yok ? ['son maçtan önce sahaya çıkıp alkışını aldı', 'son maçını kulübede yanında izledi', 'son maçını tribünden izledi'][i] : ['son maçına pazubandıyla çıktı', 'son maçına yedek başladı', 'son maçında oynayamadı'][i]}.`); return yok ? [`${soy(p)} orta yuvarlakta durdu, uzun uzun el salladı.`, `${soy(p)}: "Buradan da maç oynanır hocam."`, `${soy(p)} hiçbir şey söylemeden çıktı. Takım gördü.`][i] : [`${soy(p)} pazubandı takarken elleri titredi.`, `${soy(p)}: "${gor_(p) === 'k' ? 'On dakika' : 'Yarım saat'} bana yeter hocam."`, `${soy(p)} hiçbir şey söylemeden çıktı. Takım gördü.`][i]; },
    ],
  },
  genc: {
    /* Daha önce aynı hocanın önerdiği ve hâlâ oynayan genç varsa anılır */
    kur: (K, p, H) => { const e_ = (K.hikB || []).filter(x => x[0] === 'genc' && x[1] !== p.id).map(x => K.P.find(q => q.id === x[1] && !q.krl)).find(q => q && (oyn(K, q.id) || {}).o > 0); H.v = e_ ? { k: 'q', x: e_.ad } : { k: p.pot && !p.esk ? 'a' : 0 }; },
    bul: (K, h, N) => h >= 5 && h < N * .55 && K.P.filter(p => !p.krl && yas(K, p) <= 19 && p.ov >= KY.guc11(K.P.map(q => KY.satir(q, K.y))) - 13 && (o => o && o.o === 0 && DR().oynayabilir(K, o, 3))(oyn(K, p.id))).sort((a, b) => (b.pot || b.ov + 6) - (a.pot || a.ov + 6))[0],
    an: [
      (K, p, H) => { const v = H.v || { k: 0 }, y = yas(K, p) - 1; return { u: 'Altyapı hocan aradı', ...(v.k === 'q' ? { s: `"${v.x} için de seni aramıştım, bugün oynuyor. Şimdi sırada ${p.ad} var, ${y} yaşında."`, c: ['Sana güvenirim, ilk fırsatta oynatacağım', 'Öncekinde de haklıydın. Önce benimle antrenmana çıksın', 'Herkesin zamanı ayrı. Bunun için daha erken'] } : v.k === 'a' ? { s: `"${p.ad} bizim altyapıdan çıktı, ${y} yaşında. Hazır olduğunu düşünüyorum, ona bir maç ver."`, c: ['Kendi çocuğumuzu ilk fırsatta oynatacağım', 'Önce benimle antrenmana çıksın', 'Daha erken, acele etmeyelim'] } : { s: `"${p.ad} hazır. ${y} yaşında ama korkusu yok. Ona bir maç ver."`, c: ['İlk fırsatta oynatacağım', 'Önce benimle antrenmana çıksın', 'Daha erken, acele etmeyelim'] }) }; },
      (K, p, H, o) => o.o > H.o ? { u: `${p.ad} ilk maçına çıktı`, s: H.s[0] === 2 ? '"Daha erken demiştin hocam. Yine de beni oynattın, bunu unutmam."' : '"Soyunma odasında bacaklarım titriyordu. Çimlere basınca geçti."', a: H.mm ? `${macAd(H.mm)} forma giydi.` : '', c: ['Artık buralısın, forman hazır', 'Üç hatan vardı, gel birlikte izleyelim', 'Bugün eve git, annenle babanla kutla'] } : { u: `${p.ad} kapıda bekliyor`, s: H.s[0] === 0 ? '"İlk fırsatta demiştin hocam. Ben hâlâ bekliyorum."' : '"Arkadaşlarım başka takımlarda oynuyor. Ben ne zaman?"', c: ['Haklısın, bu ay oynayacaksın', 'Sabret, seni harcamak istemiyorum', 'Yazın kiraya gidip oynaman daha iyi'] },
      (K, p, H, o) => o.o === H.o ? { u: `Gazeteler ${p.ad} için yazıyor`, s: H.s[1] === 0 ? '"Bu ay oynayacaksın denmiş ama hâlâ forma giymedi."' : '"Bu yetenek neden oynatılmıyor?"', c: ['Haklılar, bu hafta kadroda', 'Yazın onu oynayacağı bir kulübe göndereceğim', 'Basına "onu rahat bırakın" de'] } : ({ u: o.g > H.g ? `${p.ad} ilk golünü attı` : `Gazeteler ${p.ad} için yazıyor`, a: o.g > H.g && H.gm ? `Golü ${macAd(H.gm)} attı.` : '', s: o.g > H.g ? H.gm && H.gm.h === K.c.i ? 'Gol sonrası sana koştu. Bütün kulübe üstünüze atladı.' : 'O golden beri yüzü gülüyor. Bütün kulüp onu konuşuyor.' : `"Geleceğin yıldızı mı?" Genç oyuncun ${o.o} maçta göründü, herkes onu konuşuyor.`, c: ['Manşetleri odasına as, hak etti', 'Gazete okumasını yasakla', 'Basına "onu rahat bırakın" de'] }),
    ],
    ne: (K, H, N, o) => H.a === 1 ? o.o > H.o || K.c.i >= H.b + 9 && DR().oynayabilir(K, o, 3) : o.g > H.g || K.c.i >= H.h + 7,
    ce: [
      (K, p, i) => { mor(K, p.id, [12, 6, -6][i]); if (i === 1) p.gp = (p.gp || 0) + .5; return [`Altyapıdaki çocuklar duvara ${soy(p)} adını yazdı bile.`, { k: `${soy(p)} ilk antrenmanda her topa atladı. Beğendin.`, s: `${soy(p)} ilk antrenmanda kimseye geçit vermedi. Beğendin.`, h: `${soy(p)} ilk antrenmanda kimseye pas vermedi. Beğendin.` }[gor_(p)], `Altyapı hocan bir şey demedi ama yüzü düştü.`][i]; },
      (K, p, i, o, H) => { const oy = o.o > H.o; mor(K, p.id, oy ? [10, 3, 8][i] : [8, -2, 0][i]); p.gp = (p.gp || 0) + (oy ? [.3, .8, .4][i] : [.1, .2, .2][i]); return oy ? [`Dolabına kendi adının yazılı olduğunu görünce ağladı.`, `Kaydı üç kez başa sardı. Çabuk öğreniyor.`, `Ertesi gün herkesten önce tesisteydi.`][i] : [`Gözleri parladı. Bu sözü unutmayacak.`, `Anladığını söyledi. Pek anlamış görünmüyordu.`, `"Nereye olursa hocam, yeter ki oynayayım."`][i]; },
      (K, p, i, o, H) => { if (o.o === H.o) { mor(K, p.id, [7, 3, 1][i]); return [`${soy(p)} bu sefer inanmak istiyor.`, `"Teşekkür ederim hocam. Dönünce burada oynarım."`, `Haberler kesildi. ${soy(p)} yine bekliyor.`][i]; } mor(K, p.id, [9, 2, 6][i]); p.gp = (p.gp || 0) + [0, .6, .3][i]; if (i === 2) KY.tarOyna(K, 1.5); KY.haber(K, `${p.ad} artık herkesin bildiği bir isim.`); KY.ani(K, `${p.ad} artık herkesin bildiği bir isim.`); return [`Bir hafta boyunca yürüyüşü değişti.`, `Telefonunu masana bıraktı. Ayakları yerde.`, `${soy(p)} sana mesaj attı: "Sağ ol hocam."`][i]; },
    ],
  },
  eski: {
    bul: (K, h) => { const x = mac(K, h); if (!x || x.m[2]) return null; return K.P.filter(p => p.esk && p.esk === x.r && !p.krl && (K.c.takimlar[0].ilk || []).some(i => i >= 0 && K.c.takimlar[0].L[i][10] === p.id) && (o => o && o.o > 0 && !yokMu(o))(oyn(K, p.id))).sort((a, b) => b.ov - a.ov)[0]; },
    kur: (K, p, H) => { const o = oyn(K, p.id); H.x = p.esk; H.n = kacYil(p); H.lo = o.d.o; H.lg = o.d.g; },
    /* Maçta ne olduğu o hafta yazılır: sonraki haftaların golü bu maça sayılmaz */
    don: (K, p, H, o) => { H.sn = { g: o.d.g > (H.lg ?? o.d.g), o: o.d.o > (H.lo ?? 0) }; },
    an: [
      (K, p, H) => ({ u: `Sıradaki rakip ${H.x}`, s: `"${ESKI[gor_(p)][H.n > 2 ? 0 : H.n ? 1 : 2]}" ${p.ad} eski takımıyla karşılaşıyor.`, c: ['Onlara neyi bıraktıklarını göster', 'Sıradan bir maç, öyle oyna', 'İstersen bu maçta dinlen'] }),
      (K, p, H, o) => { const x = mac(K, H.b), r = x && x.m[2], bz = r ? r[x.ev ? 0 : 1] : 0, on = r ? r[x.ev ? 1 : 0] : 0; const sn = H.sn || { g: o.g > H.g, o: o.o > H.o }; return { u: K.c.i === H.b + 1 ? `${H.x} maçının ardından` : `${p.ad} hâlâ ${H.x} maçını düşünüyor`, s: sn.g ? `${p.ad} attı ve elini kaldırıp özür diledi. ${x && x.ev ? 'Deplasman' : 'Ev sahibi'} tribünü bile alkışladı.` : !sn.o ? `${p.ad} maçı kenardan izledi, sonra eski arkadaşlarına sarıldı.` : bz > on ? `"Kazandık ama içim buruk hocam." ${p.ad} maçtan sonra formasını eski takım arkadaşına verdi.` : `"En çok bu maçı kazanmak istiyordum." ${p.ad} soyunma odasından en son çıktı.`, c: ['Yanına otur, bir şey söyleme', 'Artık senin evin burası', 'Geçti, gelecek haftaya bak'] }; },
    ],
    ne: (K, H) => K.c.i > H.b,
    ce: [
      (K, p, i) => { mor(K, p.id, [9, 3, -4][i]); return [`${soy(p)} dişlerini sıktı. Bu hafta kimse ona yaklaşmasın.`, `"Sıradan bir maç" dedi kendi kendine, üç kez.`, `"Kaçtı derler hocam." Yine de sana kırılmadı.`][i]; },
      (K, p, i) => { mor(K, p.id, [6, 8, 1][i]); if (i === 1) p.sad = 1; return [`Uzun süre konuşmadınız. Bazen yetiyor.`, `"Evet hocam," dedi, "burası."`, `Başını salladı. Çantasını topladı.`][i]; },
    ],
  },
  oruc: {
    bul: (K, h) => h >= 6 && K.P.filter(p => !p.krl && p.mv[0] === 'SF' && (x => x && x.o >= 6 && !x.g && DR().oynayabilir(K, x, 3))(oyn(K, p.id))).sort((a, b) => b.ov - a.ov)[0],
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
const BEKLE = 5;   // cevap kaç hafta beklenir: ilerleme çoğunlukla kendi biter, hikâye onu yarıda kesmez
function hafta(K) {
  const c = K.c; if (K.kov || c.bitti) { K.hik = null; return; } if (typeof kimlikYukle === 'function') for (const p of K.P) if (p.esk && p.id > 0 && !KIM_()[p.id]) kimlikYukle(p.id).catch(() => {}); const h = c.i, N = c.tur.length; let H = K.hik; K.hikB ||= [];
  if (H) {
    const p = K.P.find(x => x.id === H.id), o = p && oyn(K, H.id); if (!p || p.krl || !o) { K.hik = null; K.hikH = h; return; }
    if (H.bek && !H.a && (H.t === 'oruc' && o.g > H.g || H.t === 'genc' && o.o > H.o)) { K.hik = null; K.hikH = h; K.hikB.pop(); return; }   // cevap beklerken konu kendiliğinden kapandı: forvet attı, genç oynadı. Anlatılmış sayılmaz
    if (H.t === 'genc') { izle(K, H, o); if (H.gm && H.gm.h === h && H.a === 1) { H.s[1] ??= 1; H.a = 2; H.bek = 1; H.h = h; return; } }   // gol o hafta anlatılır, araya giren kart atlanır
    if (H.t === 'eski' && H.bek && (H.a ? h - H.h > 2 : h > H.b)) { K.hik = null; K.hikH = h; return; }   // maça bağlı konu maçla birlikte geçer, cevapsız kalması kimseyi kırmaz
    if (H.bek) { if (h - H.h < BEKLE) return; cevap(K, p, H, 1, o, 1); H = K.hik; if (!H) return; }   // cevap gelmezse orta yol
    if (H.t === 'veda' && H.a === 1 && !H.bek && h >= N - 1) { H.s[1] ??= 1; H.a = 2; }   // ortadaki konuşma sakatlık yüzünden hiç açılmadıysa son maç yine anlatılır
    if (!H.bek && TUR[H.t].ne(K, H, N, o)) { H.bek = 1; H.h = h; if (TUR[H.t].don) TUR[H.t].don(K, p, H, o); } return;
  }
  if (h - (K.hikH ?? -9) < ARA || K.hikB.filter(x => x[2] === K.y).length >= EN) return;
  for (const t of ['veda', 'eski', 'genc', 'oruc']) { if (K.hikB.some(x => x[0] === t && (x[2] === K.y || t !== 'veda' && x[2] > K.y - 2))) continue; const p = TUR[t].bul(K, h, N); if (!p || K.hikB.some(x => x[0] === t && x[1] === p.id)) continue;
    const o = oyn(K, p.id) || { o: 0, g: 0 }; K.hik = { t, id: p.id, a: 0, h, b: h, bek: 1, s: [], o: o.o, g: o.g }; if (TUR[t].kur) TUR[t].kur(K, p, K.hik); if (t === 'genc') izle(K, K.hik, oyn(K, p.id) || { o: 0, g: 0, d: { o: 0, g: 0 } }); K.hikB.push([t, p.id, K.y]); return; }
}
function oku(K) { const H = K.hik; if (!H || !H.bek) return null; const p = K.P.find(x => x.id === H.id), o = p && oyn(K, H.id); if (!o) { K.hik = null; return null; } if (H.t === 'oruc' && !H.a && o.g > H.g) { K.hik = null; K.hikH = K.c.i; K.hikB.pop(); return null; } /* kart beklerken kupada da olsa gol attı: konu kapandı */ return { p, ...TUR[H.t].an[H.a](K, p, H, o) }; }
function cevap(K, p, H, i, o, oto) { const t = TUR[H.t].ce[H.a](K, p, i, o, H); H.s.push(i); H.bek = 0; H.a++; if (H.a >= TUR[H.t].an.length || H.son) { K.hik = null; K.hikH = K.c.i; } if (!oto) return { t, e: [] }; }
const yanit = (K, i) => { const H = K.hik, p = K.P.find(x => x.id === H.id); return cevap(K, p, H, i, oyn(K, H.id)); };
/* ---- Yaz istekleri: sezon açılmadan iki üç oyuncu ne beklediğini söyler, verdiğin cevabın karşılığı haftalar sonra gelir.
   plan.dlk: [{ id, t, n, c }] ekrandaki istekler; K.dlk: [{ id, t, c, n, b }] süren sözler; K.dlkS: bu hafta sonuçlanan sözlerin cümleleri */
/* t: { geçmişin türü ya da 0: [cümle(x, v), seçenekler] } */
const DLK = {
  forma: { t: {
    '-': [(x, v) => `${v.z} oynayacağıma söz vermiştin ama ${x.n ? `${x.n} maçta kaldım` : 'hiç oynamadım'}. Bu yıl ne diyorsun?`, ['Bu kez sözümü tutacağım, bu yıl oynayacaksın', 'Söz vermiyorum, formayı kazanman gerek', 'Haklısın, sana oynayacağın bir kulüp bulalım']],
    '+': [(x, v) => `${v.z} bana verdiğin sözü tuttun. Bu yıl daha çok oynamak istiyorum.`, ['Yine söz, bu yıl oynayacaksın', 'Bu kez söz yok, formayı kazanman gerek', 'Daha çok oynayacağın bir kulüp bulalım']],
    a: [x => `${x.n ? `Geçen sezon ${x.n} maç oynadım` : 'Geçen sezon hiç oynamadım'}. Altyapısından çıktığım kulüpte forma giymek istiyorum.`, ['Kendi çocuğumuzsun, bu yıl oynayacaksın', 'Altyapı yetmez, formayı kazanman gerek', 'Büyümen için oynayacağın bir kulüp bulalım']],
    n: [(x, v) => `${v.x} sezondur seninleyim. ${x.n ? `Geçen sezon ${x.n} maç oynadım, bu yıl daha çoğunu istiyorum` : 'Geçen sezon hiç oynamadım, bu yıl formayı istiyorum'}.`, ['Sabrının karşılığı, bu yıl oynayacaksın', 'Beni tanırsın, formayı kazanman gerek', 'Belki de sana oynayacağın bir kulüp bulmalıyız']],
    0: [x => x.n ? `Geçen sezon ${x.n} maç oynadım. Bu yıl daha çoğunu istiyorum.` : 'Geçen sezon hiç oynamadım. Bu yıl formayı istiyorum.', ['Bu yıl oynayacaksın', 'Formayı kazanman gerek', 'Sana oynayacağın bir kulüp bulalım']] }, no: 'Söz verirsen sezonun ilk yarısında en az altı maç oynatmalısın.' },
  gol: { t: {
    s: [(x, v) => `${v.z} şampiyonluk golünü ben attım, ${x.kg ? 'kupalarla ' : ''}toplam ${x.g} gol. Bu yıl ${x.n} gol atacağım, yaz bir kenara.`, ['Yenisi için takım sana oynayacak', 'O gol takımın golüydü. Önce takım, sonra gol', 'Yetmez, daha fazlasını isterim']],
    k: [(x, v) => `${v.z} gol kralı oldum. Bu yıl ${x.n} gol atacağım, yaz bir kenara.`, ['Tacını koru, takım sana oynayacak', 'Taç güzel ama önce takım, sonra gol', 'Gol kralından daha fazlasını isterim']],
    0: [x => `Geçen sezon ${x.kg ? 'kupalarla ' : ''}${x.g} gol attım. Bu yıl ${x.n} gol atacağım, yaz bir kenara.`, ['Takım sana oynayacak', 'Önce takım, sonra gol', 'Yetmez, daha fazlasını isterim']] }, no: 'Devre arasında nerede olduğuna birlikte bakarsınız.' },
  kupa: { t: {
    p: [(x, v) => `${v.z} kupayı kaptan olarak kaldırdım. Bana kalan yıllar belli, bir kez daha istiyorum.`, ['Bu yıl bir daha kaldıracağız', 'Adım adım gideceğiz kaptan', 'Kupa sözü vermem, emek sözü veririm']],
    m: [(x, v) => `${v.z} şampiyon olduk. Bana kalan yıllar belli, o günü bir kez daha yaşamak istiyorum.`, ['Bu yıl yine kaldıracağız', 'Adım adım gideceğiz, yine oluruz', 'Kupa sözü vermem, emek sözü veririm']],
    c: [(x, v) => `${v.z} kupayı birlikte kaldırdık. Bana kalan yıllar belli, bir kupa daha istiyorum.`, ['Bu yıl yine kaldıracağız', 'Adım adım gideceğiz, yine oluruz', 'Kupa sözü vermem, emek sözü veririm']],
    f: [(x, v) => `${v.z} kupa finalini benim golümle kazandık. Bir final daha oynamadan gitmek istemiyorum.`, ['Bu yıl yine kaldıracağız', 'Adım adım gideceğiz', 'Kupa sözü vermem, emek sözü veririm']],
    0: [() => 'Bana kalan yıllar belli. Bir kupa kaldırmadan gitmek istemiyorum.', ['Bu yıl kaldıracağız', 'Adım adım gideceğiz', 'Kupa sözü vermem, emek sözü veririm']], }, no: 'Kupa sözü verirsen sezon sonunda hatırlayacak.' },
};
/* Şampiyonluk ve gol krallığı yalnızca geçen sezonunkiyse yaz sözüne girer */
const dlkSec = (K, p, t) => DR().gecmis(K, p, K.y + 1).find(v => DLK[t].t[v.k] && (t !== 'gol' || v.z === 'Geçen sezon') && (v.k !== '+' && v.k !== '-' || v.z === 'Geçen sezon')) || { k: 0 };
function dilekler(K, pl) {
  if (pl.dlk) return pl.dlk; DR().izKupa(K); const git = new Set([...pl.giden.filter(x => x.git).map(x => x.id), ...pl.biten.filter(x => !x.kal).map(x => x.id), ...pl.birakan.map(x => x.id)]), G = Object.fromEntries(pl.gelisim.map(x => [x.id, x.ov])), P = K.P.filter(p => !p.krl && !git.has(p.id) && !p.lis && !p.bv && !p.mut), ov = p => G[p.id] || p.ov, S_ = P.map(ov).sort((a, b) => b - a), b11 = S_[Math.min(10, S_.length - 1)] || 0, L = [], ist = id => oyn(K, id) || { o: 0, g: 0 }, al = (t, p, e) => { if (p && !L.some(x => x.id === p.id)) L.push({ t, id: p.id, ad: p.ad, ...e, v: dlkSec(K, p, t) }); };
  const f = P.map(p => [p, ist(p.id)]).filter(([p, i]) => i.o < 12 && ov(p) >= b11 - 6 && ov(p) <= b11 + 4 && p.gel !== K.y + 1).sort((x, y) => ov(y[0]) - ov(x[0]) + (yas(K, y[0]) < 24 ? 2 : 0) - (yas(K, x[0]) < 24 ? 2 : 0))[0]; if (f) al('forma', f[0], { n: f[1].o });
  const s = P.map(p => [p, ist(p.id)]).filter(([p, i]) => i.g >= 6 && ['SF', 'KNT', 'OOS'].includes(p.mv[0])).sort((x, y) => y[1].g - x[1].g)[0]; if (s) al('gol', s[0], { g: s[1].g, ...(s[1].d.kg ? { kg: 1 } : {}), n: s[1].g >= 25 ? s[1].g + 2 : Math.max(8, Math.round(s[1].g * 1.15)) });
  const u = P.filter(p => yas(K, p) >= 29 && ov(p) >= b11 + 2 && !p.kpi).sort((x, y) => ov(y) - ov(x))[0]; if (u && K.hedef <= 6) al('kupa', u, {});
  return pl.dlk = L;
}
const dilekYaz = (x) => { const v = x.v || { k: 0 }, [f, c] = DLK[x.t].t[v.k] || DLK[x.t].t[0]; return { ad: x.ad, s: `"${f(x, v)}"`, c, no: DLK[x.t].no }; };
/* Yeni sezon kurulurken: cevaplar söze dönüşür */
function dilekKur(K, L) {
  K.dlk = []; K.dlkS = null; for (const x of L || []) { const p = K.P.find(q => q.id === x.id); if (!p || x.c == null) continue; if (x.t === 'kupa') p.kpi = 1;
    mor(K, p.id, { forma: [8, 0, 0], gol: [6, -2, 0], kupa: [7, 2, -2] }[x.t][x.c]); if (x.t === 'forma' && x.c === 2) { p.lis = 1; continue; } if (x.t === 'gol' && x.c === 2) { x.n = Math.min(x.n + 4, Math.round(x.n * 1.2)); p.gp = (p.gp || 0) + .3; } K.dlk.push({ id: x.id, t: x.t, c: x.c, n: x.n }); } }
/* son: sezon kapanırken (lig ve play-off bitti) yarım kalan gol sözü de sonuca bağlanır */
function dilekBak(K, son) {
  K.dlkS = null; if (!K.dlk || !K.dlk.length || K.kov) return; const h = K.c.i, N = K.c.tur.length, S_ = [], kal = [];
  for (const x of K.dlk) { const p = K.P.find(q => q.id === x.id), o = p && oyn(K, x.id), sil = () => { if (K.ani && x.t === 'gol') K.ani = K.ani.filter(a => x.ara ? a.m !== x.ara : !p || !a.m.startsWith(`${p.ad} ilk yarıda `) && !(a.m.startsWith(`${p.ad} `) && a.m.endsWith('golde. "Önce takım demiştin hocam, ben de öyle oynuyorum."'))); }; if (!o) { sil(); continue; } const sk = o.sk > 4 && x.t !== 'kupa'; let m = null;
    if (x.t === 'forma') { if (o.o >= 6) { mor(K, p.id, x.c ? 8 : 10); if (!x.c) DR().izYaz(K, p, '+'); m = x.c ? `${p.ad} ${ilkte(K, p.id) ? `formayı kazandı: ${o.o} maç.` : `${o.o} maça çıktı.`} "Sen istedin, ben çalıştım hocam."` : `${p.ad} ${o.o}. maçına çıktı. "Yazın verdiğin sözü tuttun hocam."`; } else if (h >= Math.floor(N / 2)) { if (x.c || sk) m = x.c ? '' : null; else { mor(K, p.id, -16); DR().izYaz(K, p, '-'); p.kir = (p.kir || 0) + 1; m = `${p.ad} devre arasında ${o.o} maçta kaldı. "Yazın bana oynayacaksın demiştin."`; } if (!m) continue; } }
    else if (x.t === 'gol') { if (o.g >= x.n) { sil(); mor(K, p.id, 12); m = `${p.ad} sözünü tuttu: ${kpl(o)}${o.g} gol. "Yaz bir kenara demiştim hocam."`; } else if (son) { sil(); m = `${p.ad} ${x.c === 2 ? `için ${x.n} gol istemiştin` : `yazın ${x.n} gol demişti`}, sezonu ${o.g ? `${kpl(o)}${o.g} golle bitirdi` : 'gol atamadan bitirdi'}.`; } else if (!x.y && h >= Math.floor(N / 2)) { x.y = 1; const iyi = o.g >= x.n * .45; mor(K, p.id, iyi ? 5 : x.c === 1 ? 0 : -5); S_.push(x.ara = iyi ? `${p.ad} ilk yarıda ${kpl(o)}${o.g} gol attı, yazın ${x.c === 2 ? 'istediğin' : 'söylediği'} ${x.n} gole doğru gidiyor.` : x.c === 1 ? `${p.ad} ${kpl(o)}${o.g} golde. "Önce takım demiştin hocam, ben de öyle oynuyorum."` : `${p.ad} ilk yarıda ${kpl(o)}${o.g} golde kaldı, yazın ${x.n} ${x.c === 2 ? 'istemiştin' : 'demişti'}. Kendine kızıyor.`); } }
    else { const sm = (K.kup || []).some(q => q.bitti && q.sampiyon === 0 && q.kod !== 'sk'); if (sm) { mor(K, p.id, 15); hep(K, 3); m = x.c === 0 ? `${p.ad} kupayı kaldırırken seni işaret etti. "Söz verdi, tuttu."` : `${p.ad} sonunda bir kupa kaldırdı. Soyunma odasında en son o kaldı.`; } else if (h >= N - 1) { const s = g.SEZON.derece(K.c, 0); if (s === 1) m = `${p.ad} son haftaya lider giriyor. "Hocam, bu sefer olacak."`; else if (x.c === 0) { mor(K, p.id, -10); m = `${p.ad} sessiz. "Bu yıl kaldıracağız demiştin hocam. Belki seneye."`; } else continue; } }
    if (m) S_.push(m); else kal.push(x); }
  K.dlk = kal; if (S_.length) { K.dlkS = S_; S_.forEach(m => { KY.haber(K, m); KY.ani(K, m); }); }
}
const D = { dilekler, dilekYaz, dilekKur, dilekBak, hafta, oku, yanit, yeniSezon(K) { K.hik = null; K.hikH = -9; }, sonu, TUR, /* son hafta mı: süre bu maçtan sonra doluyor ya da konu sıradaki maçın kendisi */ son: K => { const H = K.hik; return !!H && (H.t === 'eski' ? !H.a : K.c.i - H.h >= BEKLE - 1); }, /* cevap için kaç hafta kaldı, maça bağlı konuda yok */ kal: K => { const H = K.hik; return !H || H.t === 'eski' ? null : Math.min(BEKLE - (K.c.i - H.h), K.c.tur.length - K.c.i); } };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else g.HIKAYE = D;
})(typeof window !== 'undefined' ? window : globalThis);
