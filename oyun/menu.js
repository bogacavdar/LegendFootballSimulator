'use strict';
/* Ana ekran, ilk açılış, geri tuşu ve yarım kalan tek maç */
const TTK = 'lfs-takim', tuttugun = () => oku(TTK);
/* Renk ayarında önde duran takımlar ve onların unutulmaz maçı. Liste her dilde aynıdır */
const TUT = [['Real Madrid', 'lizbon'], ['Barcelona', 'campnou'], ['Liverpool', 'istanbul'], ['Manchester United', 'barselona'], ['Galatasaray', 'kopenhag'], ['Fenerbahçe', 'sevilla'], ['Beşiktaş', 'stamford'], ['Trabzonspor', 'trabzon']];
/* İlk kez oynayana sunulan dört maç: dünyanın dört yanından, hepsi yeni başlayanın kazanabileceği anlar. Her dilde aynı */
const ILKAN = ['azteca', 'lizbon', 'osaka', 'sarria'], ilkHal = m => kirKalan(m) < 20 ? kirErken(m) : m, hicYok = () => !Object.keys(oku(KIRK) || {}).length;
/* İlk kez oynayanın kazanabileceği anlar (ölçülen kazanma payı %40 dolayı ve üstü). Takımınınki bunlardan biri değilse ilk maç sondaki olur, takımın gecesi hemen ardından gelir */
const KOLAY = ['stamford', 'lizbon', 'manchester', 'azteca'];
/* Sıradaki an: önce tuttuğun takımınki, sonra henüz kazanılmamış olanlar kolaydan zora */
function siradakiAn(son) {
  const K = oku(KIRK) || {}, t = tuttugun(), bit = m => K[m.id] && K[m.id].b, L = [...KIR].filter(m => m.id !== son).sort((a, b) => (b.t[0].ad === t) - (a.t[0].ad === t) || !!bit(a) - !!bit(b) || a.zor - b.zor);
  const o = TUT.find(x => x[0] === t), ilk = o && KIR.find(m => m.id === o[1]);
  /* İlk maç hemen bitmesin: 20 dakikadan az kalmışsa aynı an daha erken dakikadan başlar */
  if (!son && !Object.keys(K).length) { const u = [ilk, ...KIR.filter(m => m.t[0].ad === t)].find(m => m && KOLAY.includes(m.id)) || KIR.find(m => m.id === KOLAY[KOLAY.length - 1]); if (u) return ilkHal(u); }
  return ilkHal(ilk && ilk.id !== son && !K[ilk.id] ? ilk : L.find(m => !K[m.id]) || L.find(m => !bit(m)) || L[0]);   // oynanmamış an, kaybedilenden önce gelir
}
/* Unutulmaz maçı yazılmamış takım: ligde en iyi bitirdiği sezon, o yılın en yakın rakibine karşı */
async function enIyiYil(t) {
  const Y = takimYil('k', t).filter(x => x.r && x.k).sort((a, b) => !!SEZON.ligOz(a.k.slice(0, 2)).ust - !!SEZON.ligOz(b.k.slice(0, 2)).ust || a.r - b.r || b.y - a.y)[0]; if (!Y) return false; const [l, y] = [Y.k.slice(0, 2), Y.k.slice(3)], R = Object.entries(LIGLER[l][y].t).filter(([a]) => a !== t[1]).sort((a, b) => Math.abs(a[1][1] - Y.r) - Math.abs(b[1][1] - Y.r))[0]; if (!R) return false;
  const H = await Promise.all([t[1], R[0]].map(a => yilKadro([0, a], Y))); D.iki = false; D.secme = false; D.sz = null;
  D.tk = H.map((h, n) => { const L = h.L.map(M.oyuncu), o = M.otoDiz(L, Y.y); return { ad: n ? R[0] : t[1], tur: n ? 'Bilgisayar' : 'Senin takımın', yil: Y.ad, oyuncular: L, diz: o.diz, ilk: o.ilk, anlayis: 0, pas: 1, pres: 1, sert: 1 }; }); giydir(D.tk, [[t[1], y], [R[0], y]]); return true;
}
async function hemen(b) {
  const t = tuttugun(); if (!t && hicYok()) return anSec(); if (b) b.disabled = true;
  if (t && !KIR.some(m => m.t[0].ad === t) && !oku('lfs-ilkmac')) { const T = TAKIM.k.find(x => x[1] === t && x[3]); try { if (T && await enIyiYil(T)) { yazKayit('lfs-ilkmac', 1); return macEkrani(); } } catch (h) { console.error(h); } }
  kirMac(siradakiAn(), 0, null, giris);
}
/* İlk açılış: dört unutulmaz maçtan biri, sonra doğrudan maç */
/* Dokunulan kartın görüntüsü maç önü ekranına büyüyerek geçer. Desteklemeyen tarayıcıda ekran doğrudan açılır */
const gorselGec = (g, f) => { if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return f(); g.style.viewTransitionName = 'an'; const v = document.startViewTransition(() => { f(); const y = $('.kmg img'); if (y) y.style.viewTransitionName = 'an'; }); for (const p of [v.ready, v.finished]) p.catch(() => {}); /* art arda dokunuşta yarım kalan geçiş hata sayılmaz */ };
function anSec() {
  const L = ILKAN.map(id => ilkHal(KIR.find(m => m.id === id)));
  kok.innerHTML = `<div class="yol asc"><div class="asu">${LOGO()}<button id="g">Ana menü</button></div><div class="asb"><h1>Hangi maçı değiştireceksin?</h1><p class="asa ass">Üstteki takımı sen yönetirsin.</p></div><div class="ans mkr">${L.map((m, i) => macKart(m, `data-n="${i}"`, '', 2, i > 1 ? 'loading="lazy"' : '')).join('')}</div><button id="hps">${KIR.length} maçın hepsini gör</button></div>`;
  kok.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { b.disabled = true; const y = scrollY; gorselGec($('img', b), () => kirMac(L[+b.dataset.n], 0, null, () => { anSec(); scrollTo(0, y); })); }); $('#hps').onclick = kirilma; $('#g').onclick = giris; scrollTo(0, 0);
}
/* İsteyenin açtığı ayar: ana ekran bir takımın renklerini giyer */
function takimRenk() {
  let acik = false; const sec = ad => { if (ad) yazKayit(TTK, ad); else localStorage.removeItem(TTK); giris(); };
  const ciz = () => { kok.innerHTML = `<div class="sar gir"><h1>Takım renkleri</h1><p class="soluk">Ana ekran seçtiğin takımın renklerini giyer.</p><div class="tut">${TUT.map(([a]) => `<button data-a="${e(a)}">${formaSvg(...forma(a), '')}<b>${e(a)}</b></button>`).join('')}</div><div class="pn tutb" ${acik ? '' : 'hidden'}><input type="search" placeholder="Takım ara" aria-label="Takım ara"><div class="liste"></div></div><div class="kum">${acik ? '' : '<button id="tb">Başka bir takım</button>'}${tuttugun() ? '<button id="tyk">Takım renklerini kaldır</button>' : ''}<button id="g">Geri</button></div></div>`; if ($('#tyk')) $('#tyk').onclick = () => sec('');
    kok.querySelectorAll('[data-a]').forEach(b => b.onclick = () => sec(b.dataset.a)); $('#g').onclick = giris; if ($('#tb')) $('#tb').onclick = () => { acik = true; ciz(); $('.tutb input').focus(); };
    if (acik) { const nr = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'), l = () => { const q = nr($('.tutb input').value), L = TAKIM.k.filter(t => t[3] && (q ? SEZON.kulAdlar(t[1]).some(a => nr(a).includes(q)) : SEZON.birinci(t[3]) === t[3] && t[4] >= 78)).slice(0, 80); $('.tutb .liste').innerHTML = L.map(t => `<button data-b="${e(t[1])}"><span>${e(t[1])}</span></button>`).join('') || '<p class="soluk" style="padding:12px">Bu adla takım yok.</p>'; }; $('.tutb input').oninput = l; l(); $('.tutb .liste').onclick = v => { const b = v.target.closest('button'); if (b) sec(b.dataset.b); }; } };
  ciz(); scrollTo(0, 0);
}
/* Yarım kalan tek maç */
async function tekDevam(b) {
  if (b) b.disabled = true; const k = await YARIM.getir('tek'); if (!k) { YARIM.sil('tek'); return giris(); }
  Z.gun = null; Z.gunS = 0; D.sz = null; D.evs = k.evs ?? -1; D.bas = k.bas || null; D.don = k.don ? ikiTakim : null; if (k.kir) { const m = kirBul(k.kir, k.mac && k.mac.durum && k.mac.durum.dk); if (m) await kirKur(m); }
  D.tk = k.tk; D.iki = k.iki; D.secme = k.secme; D.uzatma = k.uzatma; D.kod = k.kod; if (k.gun != null) { Z.gun = gunluk(k.gun); Z.gunS = 1; } macEkrani(k.mac);
}
/* ---------- ana ekran ---------- */
/* Skor satır sonunda tireden bölünmesin: görünmeyen birleştirici */
const bolunmez = s => s.replace(/-/g, '\u2060-\u2060');
/* Her mod kendi kutusunda, hepsi ilk bakışta görünür (Boğaç, 30.12.2026). Kariyer ilk sırada ve iki kutu genişliğinde, öbürleri eşit */
const kartB = (id, ad, alt, gor, ek = '') => `<button class="mkb" id="${id}">${gor}<b>${ad}</b><small>${alt}</small>${ek}</button>`, krtR = k => `<img src="gorsel/mod-${k}.webp?v=1" alt=""${k === 'kar' ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
/* Açılışta karesi olan maç ana ekranda da o kareyle durur */
const aclImg = m => ACP.some(x => x[0] === m.id) ? `<img src="${ACG(m.id, 0)}" alt="" class="ack" fetchpriority="high">` : kirImg(m, 'fetchpriority="high"');
function giris() {
  if (iptal) { iptal(); iptal = null; } D.sz = null; D.don = null; D.evs = -1; D.bas = null; Z.bitir = null; Z.gun = null; Z.gunS = 0; document.title = 'Legend Football Simulator';
  const t = tuttugun(), R = t ? forma(t) : null, K = bolum(() => oku(KAR)) || null, y = YARIM.var_('tek'), an = siradakiAn(), g = bolum(gunluk), gk = oku(GUNK), gb = g && gk && gk.n === g.n && gk.s, Y = ['kupa', 'lig'].map(x => oku(KYT[x])).filter(c => c && !c.bitti);
  kok.innerHTML = `<div class="sar gir mnu" ${R ? `style="--k1:${R[0]};--k2:${R[1]}"` : ''}><div class="mnt"><button class="mrkd" id="mrk" lang="en" title="Açılış ekranı">${LOGO()}</button><div class="mns"><button id="tkD" aria-label="Takım renkleri">${R ? formaSvg(...R, '') : formaSvg('#94a59b', '#4d6157', '')}<span>${t ? e(t) : 'Takım renkleri'}</span></button><button id="ayR" aria-label="Ayarlar" title="Ayarlar">${CARK}<span>Ayarlar</span></button></div></div>
  ${y ? `<div class="pn yrm"><p>Yarım kalan maçın: <b>${e(y.ad[0])} ${bolunmez(y.g.join('-'))} ${e(y.ad[1])}</b>, ${y.dk}. dakika.</p><button id="tekD">Kaldığın yerden sür</button></div>` : ''}
  <div class="mnk">
  ${kartB('mKar', 'Kariyer', K ? `${e(SEZON.kulAd(K.klp, K.y))}, ${KY.sezonAd(K.y, K.l)}. Kaldığın yerden sürer.` : 'Bir kulübün başına geç, futbol tarihini değiştir.', krtR('kar'), K ? formaSvg(...forma(K.klp, K.y), '') : '')}
  ${kartB('hmn', 'Hemen oyna', t || !hicYok() ? `${e(an.ad)}. ${e(an.t[0].ad)} - ${e(an.t[1].ad)}` : 'Unutulmaz bir maç seç, gerisini sen yaz.', aclImg(t || !hicYok() ? an : { id: 'azteca' }))}
  ${kartB('mIki', 'İki takım seç', 'Hoca sen ol: istediğin takımlar, istediğin sezon.', `<span class="mnf" aria-hidden="true">${ikiSon().map(x => formaSvg(...forma(x.t[1], x.x.y), '')).join('')}</span>`)}
  ${kartB('mKl', 'Kupa ve lig', Y.length ? `${Y.map(c => e(c.ad)).join(', ')} sürüyor.` : 'Dünya Kupası ya da gerçek bir lig sezonu.', krtR('kup'))}
  ${g ? kartB('mGun', 'Günün maçı', gb ? `Bugünkü sonucun ${bolunmez(gk.s.join('-'))}.` : `${e(g.t[1])} kadrosunu kur, ${e(g.R[0][1])} ${e(g.R[1].ad)} ile oyna.`, krtR('gun')) : ''}
  ${kartB('mHf', 'Haftanın kulübü', haftaAlt(), krtR('hft'))}
  ${kartB('kirB', 'Kırılma anları', `${KIR.length} gerçek maç, gerçek dakikasında.`, `<img src="${ACG('kopenhag', 0)}" alt="" class="ack" loading="lazy">`)}
  ${kartB('m1', 'Kadronu kur', 'Her bölge için 5 futbolcudan birini al.', krtR('tek'))}
  ${kartB('m2', 'Arkadaşına karşı', 'Aynı ekranda iki kişi.', krtR('ark'))}
  ${kartB('m0', 'Turnuva kadroları', '2002 Türkiye, 1986 Arjantin... Olduğu gibi oynar.', krtR('trn'))}
  ${kartB('hylB', 'Hayal kadrosu', 'Maradona ile Messi aynı takımda.', krtR('hyl'))}</div>
  <label class="uzl"><input type="checkbox" ${D.uzatma ? 'checked' : ''}> Berabere biterse uzatma ve penaltılar</label>
  <details class="pn kod"><summary>Arkadaşının kadro kodu mu var?</summary><p>Kodu ya da bağlantıyı yapıştır, onun kurduğu kadroya karşı oyna.</p><div class="kum"><input type="text" id="kodG" aria-label="Kadro kodu" placeholder="Kadro kodu" autocomplete="off"><button id="kodB">Kadroyu getir</button></div><p class="uyari" role="alert"></p></details>
  <div class="kum mna">${bolum(kurGiris)}</div>${surumDugme()}</div>`;
  const tek = m => () => { D.iki = m === 2; D.secme = m > 0; if (!m) return secim(); Z.o = [{ n: 0, ad: m === 2 ? '1. oyuncu' : 'Sen' }, { n: 1, ad: m === 2 ? '2. oyuncu' : 'Bilgisayar', yz: m === 1 }]; takimSec(0); };
  $('#mrk').onclick = acilis; $('#tkD').onclick = takimRenk; $('#ayR').onclick = ayarlar; if (y) $('#tekD').onclick = v => tekDevam(v.currentTarget); $('#hmn').onclick = v => hemen(v.currentTarget); $('#mKar').onclick = () => altMenu('kar'); $('#mIki').onclick = ikiTakim; $('#mKl').onclick = () => altMenu('kl'); $('#mHf').onclick = () => altMenu('hf'); if ($('#mGun')) $('#mGun').onclick = () => altMenu('gun');
  [0, 1, 2].forEach(m => $('#m' + m).onclick = tek(m)); $('#hylB').onclick = hayal; $('#kirB').onclick = kirilma; $('#kodB').onclick = () => kodOyna($('#kodG').value, m => $('.kod .uyari').textContent = m);
  bolum(kurBagla); surumBagla(giris); $('.uzl input').onchange = v => D.uzatma = v.target.checked; scrollTo(0, 0);
}
/* Bölüm başlığının arkasındaki sahne */
const SAHNE = { kar: 'istanbul', kl: 'campnou', gun: 'sarria', hf: 'gece' };
function altMenu(a) {
  const B = { kar: ['Kariyer', karGiris, karBagla], kl: ['Kupa ve lig', sezonGiris, sezonBagla], gun: ['Günün maçı', gunGiris, gunBagla], hf: ['Haftanın kulübü', haftaGiris, haftaBagla] }[a];
  kok.innerHTML = `<div class="sar gir grs"><div class="ust bnr b-${a}">${kirImg({ id: SAHNE[a] })}<h1>${B[0]}</h1><button id="g">Geri</button></div>${bolum(B[1])}<p class="uyari" role="alert"></p></div>`; bolum(B[2]); $('#g').onclick = giris; scrollTo(0, 0);
}
/* ---------- geri tuşu ---------- */
/* Telefonun geri tuşu oyundan atmaz: açık pencereyi kapatır, maçta sorar, öteki ekranlarda ekrandaki geri düğmesine basar */
let macCik = null; const geriKur = () => { if (!history.state || !history.state.oyun) history.pushState({ oyun: 1 }, ''); };
addEventListener('pointerdown', geriKur, true); addEventListener('keydown', geriKur, true);
addEventListener('popstate', () => {
  if (history.state && history.state.oyun) return; if ($('.acl')) return history.back();
  const p = [...document.querySelectorAll('.pen')].pop(), ilk = (k, s) => s.split(',').map(x => k.querySelector(x)).find(b => b && !b.hidden && !b.disabled);
  if (p) { const b = ilk(p, '#vz,#ckD,#pyK,[data-kpt],.kpt,#kp,#g'); if (b) b.click(); }
  else if ($('.macg') && iptal) macCik && macCik(); else { const b = ilk(kok, '#g,#geri,#an,#yen,#ana,#mrk'); if (b) b.click(); }
  history.pushState({ oyun: 1 }, '');
});
