'use strict';
/* Basın toplantısı, iş teklifleri ve milli takım ekranları. Kurallar basin.js, kariyer.js ve milli.js'te. */
/* ---------- milli takım hazırlığı ---------- */
const milHavuz = async (u, y) => { const q = MILLI.kod(u); await havuzYukle(q); const L = MILLI.havuzYil(HV[q], y); return MILLI.yeter(L) ? L : null; };
/* Sezon açılırken: teklif gelir ya da görevdeki takımın elemeleri kurulur. Yüklenemezse o sezon milli maç olmaz, kariyer durmaz */
async function milSezon() {
  const K = KR; K.mtT = []; try {
    if (!K.mt) { const en = K.itibar < 55 ? 1 : K.itibar <= 70 ? 2 : 3; for (const u of MILLI.adaylar(K)) if (K.mtT.length < en && await milHavuz(u, K.y + 1)) K.mtT.push(u); return; }
    K.mt.c = null; K.mt.as = 'bos'; K.mt.tr = null; await havuzYukle(K.mt.q); MILLI.sezonAc(K, HV[K.mt.q]); await milEleme();
  } catch (h) { console.error(h); if (K.mt) { K.mt.c = null; K.mt.as = 'bos'; K.mt.tr = null; } }
}
async function milEleme() {
  const K = KR; if (!K.mt || K.mt.as !== 'eleme') return; const gr = MILLI.gercekGrup(K), al = async u => { const L = await milHavuz(u, K.y + 1).catch(() => null); return L && [u, L]; };
  if (gr) { const R = (await Promise.all(gr.u.map(al))).filter(Boolean); if (R.length > 1) return MILLI.elemeKur(K, R, karForma, gr); }
  const R = []; for (const G of MILLI.elemeAday(K)) for (const u of G) { const r = await al(u); if (r) { R.push(r); break; } } if (R.length < 2) { K.mt.as = 'hazir'; return; } MILLI.elemeKur(K, R, karForma);
}
const milKabul = u => dene(async () => { await havuzYukle(MILLI.kod(u)); MILLI.goreve(KR, u, HV[MILLI.kod(u)]); await milEleme(); sekme = 'kmil'; karKaydet(); merkez(KR.c); milHos(u); }, 'Federasyonla imzalanıyor');
/* Görev alınınca yeni sekme sessizce açılmasın */
const milHos = u => kutu(`<h2>${e(u)} Milli Takımı artık senin</h2><p>${KR.mt.tr.ad} seni bekliyor. Kadroyu Kupa sekmesindeki Milli takım bölümünden sen seçersin.</p><div class="kum"><button class="ana" id="mhk">Kadroyu seç</button><button class="kpt">Sonra</button></div>`, (d, kapat) => { $('.kpt', d).onclick = kapat; $('#mhk', d).onclick = () => { kapat(); masada = false; sekme = 'kmil'; merkez(KR.c); ($('.mtk') || $('.skp')).scrollIntoView({ block: 'start' }); }; });
const milTurnuva = () => dene(async () => { const s = KR.mt.tr.s; await yukle(s); if (KR.mt.as === 'hazir') MILLI.turnuvaKur(KR, KD[s], karForma); sekme = 'kmil'; karKaydet(); merkez(KR.c); }, 'Turnuvaya gidiliyor');
const milBekliyor = K => !!K.mt && K.mt.as === 'hazir';

/* ---------- merkezdeki kutular ---------- */
/* Başarım bir kez görünür; hızlı oynatılan haftalarda kazanılanlar birikir */
const basUst = K => { if (K.c.bitti || !(K.yeniB || []).length) return ''; K.yeniG = 1; return `<details class="pn bsn bsm ayr_"><summary>Yeni başarım: ${K.yeniB.map(e).join(', ')}</summary>${K.yeniB.map(a => { const b = BASARI.B.find(x => x[1] === a); return b ? `<p>${e(b[2])}.</p>` : ''; }).join('')}</details>`; };
/* Cevaplanan kart yukarıdaysa karşılığı da yukarıda yazar */
let ustYanit = null;
/* { kon: cevap bekleyen konuşma { t: başlık, ic: gerisi, acil: süresi doldu }, on: aynı konuşma tam kart olarak (ilerleme özetinin içinde), is / mil: iş ve milli takım teklifi, snc: az önce verilen cevabın karşılığı, ek: isteğe bağlı kartlar } */
/* Bekleyen konuşma artık ilerlemeyi durduruyor mu: cevap süresinin ya da sezonun son haftası. Masadaki kart ile ilerletme (kupa.js) aynı kuralı kullanır */
const konSon = K => (K.dert ? DERT.son(K) : HIKAYE.son(K)) || K.c.tur.length - K.c.i < 2;
function gorevUst(sr, oz) {   // oz: ilerleme özeti ekranda, yeni başarım onun satırıdır
  /* aynı anda tek konu: önce bekleyen hikâye, sonra iş teklifi, sonra milli takım, sonra dertli oyuncu, sonra rakip hoca, sonra basın */
  const K = KR, hk0 = !K.c.bitti && K.hik && K.hik.bek && !K.dert ? HIKAYE.oku(K) : null, t = K.c.bitti || hk0 ? null : K.isT[0], M_ = !t && !hk0 && !K.mt && K.c.i === 0 && K.mtT && K.mtT.length ? K.mtT : null, dr = t || M_ || K.c.bitti ? null : DERT.oku(K), hk = hk0 || (t || M_ || dr || K.c.bitti ? null : HIKAYE.oku(K)), bh = t || M_ || dr || hk ? null : BAHIS.oku(K), rk_ = t || M_ || dr || hk || bh ? '' : rakipKart(), q = t || M_ || dr || hk || bh || rk_ || GUN.kala(K) > 1 /* basın toplantısı maçtan önceki gün */ ? null : BASIN.oku(K);
  /* İlerlemeyi durduran kart en üstte: iş teklifi geldiği hafta bir kez durdurur, hikâye varken önce hikâye görünür */
  const kt_ = (t, ic, x = {}) => ({ t, ic, ...x }), tam = x => x ? `<div class="pn bsn"><p class="soluk">${e(x.t)}</p>${x.ic}</div>` : '';
  const bs_ = K.bson ? `<div class="pn bsn"><p><b>${e(K.bson.t)}</b>${K.bson.e.length ? ` <span class="soluk">${K.bson.e.map(e).join(', ')}</span>` : ''}</p></div>` : '', bsUst = K.bson && K.bson === ustYanit;
  const bk_ = bh && bh.t === 'son' ? kt_('Yönetim koltuğunu tartışıyor.', `<h2>${BAHIS.ad(bh)}, arkanda duralım</h2><p class="kck soluk"><span>Tutturursan yönetimin güveni artar.</span> <span>Tutturamazsan biraz daha düşer.</span></p><div class="cvp"><button data-bh="1">Söz veriyorum</button><button data-bh="0">Puan sözü vermem</button></div>`, { acil: 1 }) : bh ? kt_('Yönetim sana bir iddia öneriyor.', `<h2>${BAHIS.ad(bh)}, bütçene ${kp(bh.od)} ekleyelim</h2><p class="kck soluk"><span>Şu an ${bh.f} puan öndesin.</span> <span>Kabul edip tutturamazsan yönetimin güveni biraz düşer.</span></p><div class="cvp"><button data-bh="1">Kabul ediyorum</button><button data-bh="0">Gerek yok</button></div>`, { acil: 1 }) : null;
  const tk_ = t ? kt_(`${t.u} seni istiyor.`, `<p>${SZ.ligAd(t.l, K.y)}, gücü ${t.s}. Transfer bütçesi ${KY.para(t.b, K.y + 1)}. Sezon sonunda göreve başlarsın.</p><div class="cvp"><button data-it="red">Reddet, burada mutluyum</button><button data-it="koz">Teklifi göster, yönetimden bütçe iste</button><button data-it="soz">Kabul et, yazın geleceğim</button></div>`, { acil: 1 }) : null;
  const dr_ = dr ? kt_(`${dr.p.ad} seninle konuşmak istiyor.`, `<h2>${e(dr.s)}</h2><p class="kck soluk">${dr.p.mv.map(m => mevAd(m, dr.p.id)).join(', ')}, gücü ${dr.p.ov}.</p><div class="cvp">${dr.c.map((x, i) => `<button data-dr="${i}">${e(x)}</button>`).join('')}</div><p class="kck soluk">${dr.not} Beş hafta içinde cevap vermezsen kırılır, son haftasında ilerleme durur.</p>`, { acil: konSon(K) }) : null;
  const hk_ = hk ? kt_(hk.u, `<h2>${e(hk.s)}</h2>${hk.a ? `<p class="kck soluk">${e(hk.a)}</p>` : ''}<div class="cvp">${hk.c.map((x, i) => `<button data-hk="${i}">${e(x)}</button>`).join('')}</div>`, { acil: konSon(K) }) : null;
  const mk_ = M_ ? kt_(M_.length > 1 ? `${M_.length} milli takım seni istiyor.` : `${M_[0]} Milli Takımı seni istiyor.`, `<p>Kulübünle birlikte yürütebilirsin. ${KR.y + 1} yazında turnuva var. Kadroyu sen seçersin, milli maçlar lig haftalarının arasına girer.</p><div class="cvp">${M_.map(u => `<button data-mk="${e(u)}">${e(u)} <span class="soluk">${MILLI.turnuva(u, KR.y + 1).ad}</span></button>`).join('')}<button data-mk="">Şimdilik istemiyorum</button></div>`) : null;
  /* iş teklifi yalnızca dertli oyuncu da bekliyorsa ilerlemeyi durdurur */
  const kon = bk_ || (K.dert || sr ? tk_ : null) || dr_ || hk_, ac_ = (k, t, ic) => `<details class="pn bsn ayr_" data-ay="${k}" data-isa="${k}"${ayrAc[k] ? ' open' : ''}><summary>${t}</summary>${ic}</details>`;
  return { kon, on: `${bsUst ? bs_ : ''}${tam(kon)}`, is: kon === tk_ ? null : tk_, mil: mk_, snc: bsUst ? bs_ : '',
    ek: `${oz ? '' : basUst(K)}${(K.dlkS || []).length && !K.c.bitti ? `<div class="pn bsn"><p class="soluk">Yazın konuştuğunuz</p>${K.dlkS.map(m => `<h2>${e(m)}</h2>`).join('')}</div>` : ''}${bsUst ? '' : bs_}${rk_ && ac_('rkk', `Rakip hoca ${e(KR.rh.ad)} seni konuştu`, rk_)}${q ? ac_('bsk', 'Basın soru soruyor', `<h2>${e(q.s)}</h2><div class="cvp">${q.c.map((x, i) => `<button data-bs="${i}">${e(x)}</button>`).join('')}</div>`) : ''}` };
}
function gorevBagla() {
  /* ilerleme bu cevabı bekliyorsa kendiliğinden sürer */
  const sur = (b, r) => { if (!surP || !b.closest('.srk')) return; surP.git = 1; if (r) { surP.cv = [r.t, r.e.join(', ')].filter(Boolean).join(' '); surP.cvh = surP.h; } }, yk_ = (b, r) => { KR.bson = r; sur(b, r); ustYanit = b.closest('#gnd0') ? r : null; yenile_(); };
  kok.querySelectorAll('[data-dr]').forEach(b => b.onclick = () => yk_(b, DERT.yanit(KR, +b.dataset.dr)));
  kok.querySelectorAll('[data-bh]').forEach(b => b.onclick = () => { BAHIS.yanit(KR, +b.dataset.bh); sur(b); yenile_(); });
  kok.querySelectorAll('[data-hk]').forEach(b => b.onclick = () => yk_(b, HIKAYE.yanit(KR, +b.dataset.hk)));
  kok.querySelectorAll('[data-rh]').forEach(b => b.onclick = () => yk_(b, DEFTER.rakipYanit(KR, +b.dataset.rh)));
  kok.querySelectorAll('[data-bs]').forEach(b => b.onclick = () => { BASIN.yanit(KR, +b.dataset.bs); yenile_(); });
  /* Söz vermeden önce sezon sonundaki özet açılır: lig, güç, geçen sezonki sıra, bütçe, beklenti */
  kok.querySelectorAll('[data-it]').forEach(b => b.onclick = async () => { const ver = () => yk_(b, { t: KY.isYanit(KR, b.dataset.it).m, e: [] }); if (b.dataset.it !== 'soz') return ver(); const t = KR.isT[0], y = KR.y + 1, don = () => merkez(KR.c); let V; b.disabled = true; try { V = await yilYukle(y); } catch (h) { console.error(h); return karHata(don, don); } b.disabled = false; /* yıl yüklenirken teklif düşmüş ya da ekran değişmiş olabilir */ if (!t || !b.isConnected || KR.isT[0] !== t) return; teklifKutu(t, V, y, ver, 'Sezon sonunda göreve başlarsın. Sözünü duyan yönetim ve taraftar sana kırılır.'); });
  kok.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { if (b.dataset.mk) return milKabul(b.dataset.mk); KR.mtT = []; yenile_(); });
}
const milKutu = () => `<div class="samp"><p>${e(KR.mt.u)} Milli Takımı</p><h2>${e(KR.mt.tr.ad)}</h2><p>Lig bitti, sıra turnuvada. Kadronu Kupa sekmesindeki Milli takım bölümünden son kez değiştirebilirsin.</p></div><div class="kum"><button class="ana" id="mtg">Turnuvaya git</button></div>`;

/* ---------- milli takım sekmesi ---------- */
let milSec = null;
function karMilli(k) {
  const m = KR.mt, gec = (KR.mil || []).length ? `<h3>Milli takım geçmişin</h3><ul class="hbr">${KR.mil.map(x => `<li><b>${e(x.ad)}</b> ${e(x.u)}: ${x.s === 'Şampiyon' ? '<b>şampiyon</b>' : e(x.s.toLocaleLowerCase('tr'))}</li>`).join('')}</ul>` : '';
  if (!m) { k.innerHTML = `<p class="soluk">Şu anda bir milli takımın yok. Turnuva olan sezonların başında teklif gelebilir.</p>${gec}`; return; }
  const c = m.c, T = c && c.takimlar[0], ac = MILLI.acik(m), t0 = m.as === 'bos' ? 'Bu sezon turnuva yok. Kadronu şimdiden kurabilirsin.' : m.as === 'eleme' ? `${m.tr.ad} için ${m.gec === 1 ? 'grup birincisi olman' : `ilk ${['iki', 'üç', 'dört', 'beş', 'altı'][m.gec - 2] || m.gec} içinde bitirmen`} gerekiyor.${m.gg ? ' Bu, o yılın gerçek eleme grubu.' : ''}` : m.as === 'hazir' ? `${m.tr.ad} biletin hazır. Turnuva lig bitince başlıyor.` : m.as === 'turnuva' ? `${m.tr.ad} sürüyor.` : `${m.tr.ad}: ${(KR.mil[0] || {}).s}.`;
  const sk = m.u + KR.y + m.as; if (!milSec || milSec.m !== sk || !ac) milSec = { m: sk, s: new Set(m.sec) };   // turnuva başlarken seçim gerçek kadroyla yenilenir
  const drm = i => { if (!T) return ''; const r = m.H[i], j = T.L.findIndex((o, n) => o[0] === r[0] && !T.d[n].st), d = T.d[j]; return !d ? '' : d.sk ? `, <span class="kt">sakat, ${d.sk} maç</span>` : d.cz ? `, <span class="kt">cezalı</span>` : ''; };
  const E = c ? c.tur.filter(t => t.eleme) : [], gr = c && c.gruplar.find(x => x.includes(0));
  k.innerHTML = `<h3>${e(m.u)} Milli Takımı</h3><p>${t0} ${MILLI.hedefYaz(m) && m.as !== 'bitti' ? `Federasyonun beklentisi: <b>${MILLI.hedefYaz(m)}</b>.` : ''}</p><p>Federasyon: ${cubuk(m.guven)} ${m.bitis ? 'Görevine son verdi' : guvenYaz(m.guven)}</p>
  ${gr ? `<div class="ikili" style="margin-top:10px"><div><h3>${c.eleme ? 'Eleme grubun' : 'Grubun'}</h3>${puanTablo(c, gr, SZ.grupMac(c), c.eleme ? m.gec : 2)}</div><div><h3>Maçların</h3><ul class="mc">${c.tur.filter(t => t.grup).map(t => KUPALAR.benim(c, t)).filter(Boolean).map(x => macSatir(c, x)).join('')}</ul></div></div>` : ''}${E.length ? `<div class="agac" style="margin-top:10px">${E.map(t => agacTur(c, t)).reverse().join('')}</div>` : ''}
  ${gec}<h3>Kadro</h3><p class="kck soluk">${ac ? '18 ile 26 arasında oyuncu çağır. Kendi kulübünden çağırdığın oyuncunun morali yükselir.' : 'Turnuva başladığı için kadro kilitli.'}</p>${ac ? '<div class="kum mtk"><button class="ana" id="mks">Kadroyu kaydet</button><button id="mko">En iyileri seç</button><b id="mkn"></b></div><p class="uyari" role="alert" id="mku"></p>' : ''}<div class="ikili">${BOLGE.map(([ad, mv]) => { const L = m.H.map((r, i) => [r, i]).filter(([r, i]) => mv.includes(r[1][0]) && (ac || m.sec.includes(i))); return L.length ? `<div><h3>${ad}</h3><ul class="pln">${L.map(([r, i]) => `<li><label>${ac ? `<input type="checkbox" data-mi="${i}" ${milSec.s.has(i) ? 'checked' : ''}>` : ''}<b class="ov">${r[3]}</b><span><b>${e(r[0])}</b> <span class="soluk">${r[1].join('/')}, ${yasG(KR.y + 1 - r[2])} yaş${KR.P.some(p => p.ad === r[0]) ? ', senin oyuncun' : ''}</span>${drm(i)}</span></label></li>`).join('')}</ul></div>` : ''; }).join('')}</div><div class="kum"><button id="mbr">Milli takımı bırak</button></div>`;
  const say = () => { const n = $('#mkn'); if (n) { n.textContent = `${milSec.s.size} oyuncu`; n.className = milSec.s.size < 18 || milSec.s.size > 26 ? 'kt' : ''; } }; say();
  k.querySelectorAll('[data-mi]').forEach(b => b.onchange = () => { milSec.s[b.checked ? 'add' : 'delete'](+b.dataset.mi); say(); });
  if ($('#mks')) { $('#mks').onclick = () => { const r = MILLI.kadroKur(KR, [...milSec.s]); if (r.hata) { $('#mku').textContent = r.hata; return; } milSec = null; yenile_(); mesaj('Kadro açıklandı', r.cg.length ? `${e(r.cg.join(', '))} milli takıma çağrıldığı için çok mutlu.` : 'Kadron kaydedildi. İlk 11\'i milli maça hazırlanırken kurarsın.'); }; $('#mko').onclick = () => { milSec.s = new Set(MILLI.oto(m.H)); k.querySelectorAll('[data-mi]').forEach(b => b.checked = milSec.s.has(+b.dataset.mi)); say(); }; }
  $('#mbr').onclick = v => { if (!v.target.dataset.em) { v.target.dataset.em = 1; v.target.textContent = 'Emin misin? Geri alınamaz'; return; } MILLI.birak(KR); milSec = null; yenile_(); };
}

/* ---------- sezon sonu ekleri ---------- */
/* Bu sezonun milli takım sonucu; görevi biten bırakılır */
function milSonu() { const x = (KR.mil || [])[0], b = KR.mt && KR.mt.bitis ? KR.mt.u : ''; MILLI.kapanis(KR); if (b) karKaydet(); return `${x && x.y === KR.y + 1 ? `<p>${e(x.u)}, ${e(x.ad)}: ${x.s === 'Şampiyon' ? '<b>şampiyon oldun</b>' : e(x.s.toLocaleLowerCase('tr'))}.</p>` : ''}${b ? `<p class="uyari">${e(b)} federasyonu görevine son verdi.</p>` : ''}`; }
const isKutu = () => KR.kov || !KR.isT.length || KR.y >= KY.SONK ? '' : `<div class="pn"><h2>Seni isteyen kulüpler</h2><p>Gidersen kadron ve kasan burada kalır.${KR.sadik ? ' Basına "buradayım" demiştin, gidersen itibarın düşer.' : ''}${KR.soz ? ` ${e(KR.soz.u)} takımına söz verdin, gitmezsen itibarın düşer.` : ''}</p><div class="liste" style="height:auto">${KR.isT.map((t, i) => `<button data-ig="${i}">${formaSvg(...forma(t.u, KR.y + 1), '')}<span><b>${e(t.u)}</b> <small class="soluk">${SZ.ligAd(t.l, KR.y + 1)}, gücü ${t.s}${t.soz ? ', söz verdin' : ''}</small></span><span class="soluk tkb"><small>Bütçe</small>${KY.para(t.b, KR.y + 1)}</span></button>`).join('')}</div></div>`;
/* Kulübe dokununca önce özet açılır, imza ayrı düğmede. not: düğmelerin üstündeki cümle */
const teklifKutu = (t, V, y, imzala, not, dug = 'İmzala', yeni) => { const b = KY.teklifBak(V, t.l, t.u, y, yeni), s = (a, d) => `<li><span>${a}</span><b>${d}</b></li>`;
  const LT = ((LIGLER[t.l] || {})[y] || {}).t, ks = LT && LT[t.u] ? b.ks : 0;
  kutu(`<div class="tkh" style="--kg:${renkTakim(t.u, y).kg}">${formaSvg(...forma(t.u, y), '')}<h2>${e(t.u)}</h2></div><ul class="mali tko">${s('Lig', SZ.ligAd(t.l, y))}${ks ? s('Takım gücü', `ligde ${ks}. sırada`) : s('Kadro gücü', t.s)}${b.bz ? s('Geçen sezon', `${b.bz.s}. sıra${b.bz.l === t.l ? '' : `, ${SZ.ligAd(b.bz.l, y - 1)}`}`) : b.son ? s('Geçen sezon gerçekte', `${b.son.s}. sıra${b.son.l === t.l ? '' : `, ${SZ.ligAd(b.son.l, y - 1)}`}`) : ''}${s('Transfer bütçesi', KY.para(b.butce, y))}${s('Yönetimin beklentisi', KY.hedefAd(b.hedef, b.n, b.dus))}</ul>${not ? `<p class="kck soluk" style="margin-top:10px">${not}</p>` : ''}<div class="kum"><button class="ana" id="imz">${dug}</button><button class="kpt">Vazgeç</button></div>`, (d, kapat) => { $('.kpt', d).onclick = kapat; $('#imz', d).onclick = () => { kapat(); imzala(); }; }); };
const isKutuBagla = () => kok.querySelectorAll('[data-ig]').forEach(b => b.onclick = async () => { const t = KR.isT[+b.dataset.ig], y = KR.y + 1; let V; b.disabled = true; try { V = await yilYukle(y); await KY.yazHazir(KR); } catch (h) { console.error(h); b.disabled = false; return karHata(() => b.click()); } b.disabled = false; if (!t || !KR || !(KR.isT || []).includes(t)) return; teklifKutu(t, V, y, () => dene(async () => { await isGec(t, V, await avrupaYukle(y), y); }, 'Yeni kulübüne gidiyorsun')); });
async function isGec(t, V, av, y) { KV = V; delete KR.yeniRek; KR.altG = 0; KR.alt = null; KY.isAl(KR, V, t.l, t.u, gercekSira(y), karForma); await kupaKurul(y, av); gazeteImza(); KR.asama = null; sekme = 'kkul'; karKaydet(); merkez(KR.c); }
