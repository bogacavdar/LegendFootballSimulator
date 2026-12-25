'use strict';
/* Ana ekran, ilk açılış, geri tuşu ve yarım kalan tek maç */
const TTK = 'lfs-takim', tuttugun = () => oku(TTK);
/* İlk soruda görünen takımlar ve onların unutulmaz maçı */
const TUT = DIL.en ? [['Liverpool', 'istanbul'], ['Manchester United', 'barselona'], ['Real Madrid', 'lizbon'], ['Barcelona', 'campnou']] : [['Galatasaray', 'kopenhag'], ['Fenerbahçe', 'sevilla'], ['Beşiktaş', 'stamford'], ['Trabzonspor', 'trabzon']];
/* İlk kez oynayanın kazanabileceği anlar (ölçülen kazanma payı %40 ve üstü). Takımınınki bunlardan biri değilse ilk maç sondaki olur, takımın gecesi hemen ardından gelir */
const KOLAY = ['stamford', 'lizbon', 'manchester', DIL.en ? 'sarria' : 'osaka'];
/* Sıradaki an: önce tuttuğun takımınki, sonra henüz çevrilmemiş olanlar kolaydan zora */
function siradakiAn(son) {
  const K = oku(KIRK) || {}, t = tuttugun(), bit = m => K[m.id] && K[m.id].b, L = [...KIR].filter(m => m.id !== son).sort((a, b) => (b.t[0].ad === t) - (a.t[0].ad === t) || !!bit(a) - !!bit(b) || a.zor - b.zor);
  const o = TUT.find(x => x[0] === t), ilk = o && KIR.find(m => m.id === o[1]);
  /* İlk maç hemen bitmesin: 20 dakikadan az kalmışsa aynı an daha erken dakikadan başlar */
  if (!son && !Object.keys(K).length) { const u = [ilk, ...KIR.filter(m => m.t[0].ad === t)].find(m => m && KOLAY.includes(m.id)) || KIR.find(m => m.id === KOLAY[KOLAY.length - 1]); if (u) return kirKalan(u) < 20 ? kirErken(u) : u; }
  return ilk && ilk.id !== son && !K[ilk.id] ? ilk : L.find(m => !K[m.id]) || L.find(m => !bit(m)) || L[0];   // oynanmamış an, kaybedilenden önce gelir
}
/* Unutulmaz maçı yazılmamış takım: ligde en iyi bitirdiği sezon, o yılın en yakın rakibine karşı */
async function enIyiYil(t) {
  const Y = takimYil('k', t).filter(x => x.r && x.k).sort((a, b) => !!SEZON.ligOz(a.k.slice(0, 2)).ust - !!SEZON.ligOz(b.k.slice(0, 2)).ust || a.r - b.r || b.y - a.y)[0]; if (!Y) return false; const [l, y] = [Y.k.slice(0, 2), Y.k.slice(3)], R = Object.entries(LIGLER[l][y].t).filter(([a]) => a !== t[1]).sort((a, b) => Math.abs(a[1][1] - Y.r) - Math.abs(b[1][1] - Y.r))[0]; if (!R) return false;
  const H = await Promise.all([t[1], R[0]].map(a => yilKadro([0, a], Y))), r = renkAyar([t[1], R[0]]); D.iki = false; D.secme = false; D.sz = null;
  D.tk = H.map((h, n) => { const L = h.L.map(M.oyuncu), o = M.otoDiz(L, Y.y); return { ad: n ? R[0] : t[1], tur: n ? 'Bilgisayar' : 'Senin takımın', yil: Y.ad, renk: r[n], oyuncular: L, diz: o.diz, ilk: o.ilk, anlayis: 0, pas: 1, pres: 1, sert: 1 }; }); return true;
}
async function hemen(b) {
  const t = tuttugun(); if (!t) return tutSor(1); if (b) b.disabled = true;
  if (!KIR.some(m => m.t[0].ad === t) && !oku('lfs-ilkmac')) { const T = TAKIM.k.find(x => x[1] === t && x[3]); try { if (T && await enIyiYil(T)) { yazKayit('lfs-ilkmac', 1); return macEkrani(); } } catch (h) { console.error(h); } }
  kirMac(siradakiAn());
}
/* İlk açılış: tek soru, sonra doğrudan maç */
function tutSor(oyna) {
  let acik = false; const sec = (ad, b) => { yazKayit(TTK, ad); oyna ? hemen(b) : giris(); };
  const ciz = () => { kok.innerHTML = `<div class="sar gir"><h1>Hangi takımı tutuyorsun?</h1><p class="soluk">${oyna ? 'Unutulmaz bir geceyle başlıyorsun.' : 'Ana ekran onun renklerini giyer.'}</p><div class="tut">${TUT.map(([a]) => `<button data-a="${e(a)}">${formaSvg(...forma(a), '')}<b>${e(a)}</b></button>`).join('')}</div><div class="pn tutb" ${acik ? '' : 'hidden'}><input type="search" placeholder="Takım ara" aria-label="Takım ara"><div class="liste"></div></div><div class="kum">${acik ? '' : '<button id="tb">Başka bir takım</button>'}<button id="g">${oyna ? 'Şimdi değil' : 'Geri'}</button></div></div>`;
    kok.querySelectorAll('[data-a]').forEach(b => b.onclick = () => sec(b.dataset.a, b)); $('#g').onclick = giris; if ($('#tb')) $('#tb').onclick = () => { acik = true; ciz(); $('.tutb input').focus(); };
    if (acik) { const nr = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'), l = () => { const q = nr($('.tutb input').value), L = TAKIM.k.filter(t => t[3] && (q ? SEZON.kulAdlar(t[1]).some(a => nr(a).includes(q)) : t[3] === (DIL.en ? 'EN' : 'TR'))).slice(0, 80); $('.tutb .liste').innerHTML = L.map(t => `<button data-b="${e(t[1])}"><span>${e(t[1])}</span></button>`).join('') || '<p class="soluk" style="padding:12px">Bu adla takım yok.</p>'; }; $('.tutb input').oninput = l; l(); $('.tutb .liste').onclick = v => { const b = v.target.closest('button'); if (b) sec(b.dataset.b, b); }; } };
  ciz(); scrollTo(0, 0);
}
/* Yarım kalan tek maç */
async function tekDevam(b) {
  if (b) b.disabled = true; const k = await YARIM.getir('tek'); if (!k) { YARIM.sil('tek'); return giris(); }
  Z.gun = null; Z.gunS = 0; D.sz = null; if (k.kir) { const m = kirBul(k.kir, k.mac && k.mac.durum && k.mac.durum.dk); if (m) await kirKur(m); }
  D.tk = k.tk; D.iki = k.iki; D.secme = k.secme; D.uzatma = k.uzatma; D.kod = k.kod; if (k.gun != null) { Z.gun = gunluk(k.gun); Z.gunS = 1; } macEkrani(k.mac);
}
/* ---------- ana ekran ---------- */
const satirB = (id, ad, alt, ek = '') => `<button class="mnb" id="${id}">${ek}<span><b>${ad}</b><small>${alt}</small></span></button>`;
function giris() {
  if (iptal) { iptal(); iptal = null; } D.sz = null; Z.bitir = null; Z.gun = null; Z.gunS = 0; document.title = 'Legend Football Simulator';
  const t = tuttugun(), R = t ? forma(t) : null, K = bolum(() => oku(KAR)) || null, y = YARIM.var_('tek'), an = siradakiAn(), g = bolum(gunluk), gk = oku(GUNK), gb = g && gk && gk.n === g.n && gk.s, Y = ['kupa', 'lig'].map(x => oku(KYT[x])).filter(c => c && !c.bitti);
  kok.innerHTML = `<div class="sar gir mnu" ${R ? `style="--k1:${R[0]};--k2:${R[1]}"` : ''}><div class="mnt"><button class="mrkd" id="mrk" lang="en" title="Açılış ekranı"><i>Legend</i> Football Simulator</button>${t ? `<button id="tkD" aria-label="Takımını değiştir">${formaSvg(R[0], R[1], '')}<span>${e(t)}</span></button>` : ''}</div>
  ${y ? `<div class="pn yrm"><p>Yarım kalan maçın: <b>${e(y.ad[0])} ${y.g.join('-')} ${e(y.ad[1])}</b>, ${y.dk}. dakika.</p><button id="tekD">Kaldığın yerden sür</button></div>` : ''}
  <button class="ana hmn" id="hmn"><b>Hemen oyna</b><small>${t ? `${e(an.ad)}. ${e(an.t[0].ad)} - ${e(an.t[1].ad)}, ${kirDk(an).toLocaleLowerCase('tr')}, ${kirSkor(an)}` : 'Takımını seç, unutulmaz bir gecesine gir'}</small></button>
  ${satirB('mKar', 'Kariyer', K ? `${e(SEZON.kulAd(K.klp, K.y))}, ${KY.sezonAd(K.y, K.l)}. Kaldığın yerden sürer.` : 'Bir kulübün başına geç, futbol tarihini değiştir.', K ? formaSvg(...forma(K.klp), '') : '')}
  ${satirB('mKl', 'Kupa ve lig', Y.length ? `${Y.map(c => e(c.ad)).join(', ')} sürüyor.` : 'Dünya Kupası ya da gerçek bir lig sezonu oyna.')}
  ${g ? satirB('mGun', 'Günün maçı', gb ? `Bugünkü sonucun ${gk.s.join('-')}.` : `${e(g.t[1])} kadrosunu kur, ${e(g.R[0][1])} ${e(g.R[1].ad)} ile oyna.`) : ''}
  ${satirB('mHf', 'Haftanın kulübü', haftaAlt())}
  <details class="dgm" ${giris.acik ? 'open' : ''}><summary>Diğer modlar</summary><div>
  ${satirB('kirB', 'Kırılma anları', `${KIR.length} gerçek maç, gerçek dakikasında. Gerisini sen yaz.`)}
  ${satirB('m1', 'Tek maç: kadronu seç', 'Her bölge için 5 futbolcudan birini al ya da bir yılın kadrosuyla oyna.')}
  ${satirB('m2', 'Arkadaşına karşı', 'Aynı ekranda iki kişi.')}
  ${satirB('m0', 'Turnuva kadroları', '2002 Türkiye, 1986 Arjantin... Olduğu gibi oynar.')}
  ${satirB('hylB', 'Hayal kadrosu', 'Maradona ile Messi aynı takımda. Kendi karmanı kur.')}
  <label class="uzl"><input type="checkbox" ${D.uzatma ? 'checked' : ''}> Berabere biterse uzatma ve penaltılar</label>
  <details class="pn kod"><summary>Arkadaşının kadro kodu mu var?</summary><p>Kodu ya da bağlantıyı yapıştır, onun kurduğu kadroya karşı oyna.</p><div class="kum"><input type="text" id="kodG" aria-label="Kadro kodu" placeholder="Kadro kodu" autocomplete="off"><button id="kodB">Kadroyu getir</button></div><p class="uyari" role="alert"></p></details></div></details>
  <div class="kum mna">${bolum(kurGiris)}</div>${surumDugme()}</div>`;
  const tek = m => () => { D.iki = m === 2; D.secme = m > 0; if (!m) return secim(); Z.o = [{ n: 0, ad: m === 2 ? '1. oyuncu' : 'Sen' }, { n: 1, ad: m === 2 ? '2. oyuncu' : 'Bilgisayar', yz: m === 1 }]; takimSec(0); };
  $('#mrk').onclick = acilis; if ($('#tkD')) $('#tkD').onclick = () => tutSor(0); if (y) $('#tekD').onclick = v => tekDevam(v.currentTarget); $('#hmn').onclick = v => hemen(v.currentTarget); $('#mKar').onclick = () => altMenu('kar'); $('#mKl').onclick = () => altMenu('kl'); $('#mHf').onclick = () => altMenu('hf'); if ($('#mGun')) $('#mGun').onclick = () => altMenu('gun');
  $('.dgm').ontoggle = v => { if (v.target === $('.dgm')) giris.acik = v.target.open; }; [0, 1, 2].forEach(m => $('#m' + m).onclick = tek(m)); $('#hylB').onclick = hayal; $('#kirB').onclick = kirilma; $('#kodB').onclick = () => kodOyna($('#kodG').value, m => $('.kod .uyari').textContent = m);
  bolum(kurBagla); surumBagla(giris); $('.uzl input').onchange = v => D.uzatma = v.target.checked; scrollTo(0, 0);
}
function altMenu(a) {
  const B = { kar: ['Kariyer', karGiris, karBagla], kl: ['Kupa ve lig', sezonGiris, sezonBagla], gun: ['Günün maçı', gunGiris, gunBagla], hf: ['Haftanın kulübü', haftaGiris, haftaBagla] }[a];
  kok.innerHTML = `<div class="sar gir"><div class="ust"><h1>${B[0]}</h1><button id="g">Geri</button></div>${bolum(B[1])}<p class="uyari" role="alert"></p></div>`; bolum(B[2]); $('#g').onclick = giris; scrollTo(0, 0);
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
