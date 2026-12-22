'use strict';
/* Kupa ve lig ekranları. Kurallar sezon.js'te, buradaki yalnızca görünüm, kurulum ve kayıt. */
const SZ = SEZON, KYT = { kupa: 'lfs-kupa', lig: 'lfs-lig' }, MUZE = 'lfs-muze';
const oku = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let kayitSorun = false;
const yazKayit = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); kayitSorun = false; } catch { kayitSorun = true; } };
const kaydet = c => c.kar ? karKaydet() : yazKayit(KYT[c.tip], c);
const tad = (c, i) => { const t = c.takimlar[i]; return `${e(t.ad)}${t.yil ? ` <span class="soluk">${t.yil}</span>` : ''}`; };
const insanlar = c => c.takimlar.map((_, i) => i).filter(i => c.takimlar[i].insan != null);
const AY = { iki: false, kad: 'sec', rakip: 'ayni', lig: '', cift: true, tb: [], ligt: 'yil', sl: 'TR', sy: 1999 };

/* ---------- ana ekrandaki bölüm ---------- */
function sezonGiris() {
  const p = (tip, ad, yazi) => { const c = oku(KYT[tip]), t = c && c.takimlar[insanlar(c)[0]]; return `<div class="pn"><h2>${ad}</h2><p>${yazi}</p>${c ? `<p class="kay1">${e(c.ad)}, ${e(t.ad)}${t.yil ? ' ' + t.yil : ''}. ${c.bitti ? 'Bitti, sonuçlara bakabilirsin.' : `Sırada: ${e(c.tur[c.i].ad)}.`}</p>` : ''}<div class="kum">${c ? `<button class="ana" data-dv="${tip}">Devam et</button>` : ''}<button class="${c ? '' : 'ana'}" data-yn="${tip}">Yeni ${ad.toLocaleLowerCase('tr')}</button></div></div>`; };
  const m = oku(MUZE) || [];
  return `${karGiris()}<div class="ikili">${p('kupa', 'Kupa', 'Gruplardan finale. Tur atladıkça kadrona yeni oyuncu katarsın.')}${p('lig', 'Lig', 'Gerçek bir sezonu o yılki kadrolarla ya da efsane kadronla oyna.')}</div>${m.length ? `<details class="pn"><summary>Geçmişin: ${m.filter(x => x.s === 'Şampiyon').length} şampiyonluk, ${m.length} turnuva ve sezon</summary><ul class="muze">${m.slice(0, 40).map(x => `<li><b>${e(x.s)}</b><span>${e(x.t)}</span><span class="soluk">${e(x.ad)}</span></li>`).join('')}</ul></details>` : ''}`;
}
function sezonBagla() {
  kok.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => merkez(oku(KYT[b.dataset.dv])));
  karBagla(); kok.querySelectorAll('[data-yn]').forEach(b => b.onclick = () => sezonKur(b.dataset.yn));
}

/* ---------- kurulum ---------- */
function sezonKur(tip) {
  const sc = (a, ad, L) => `<fieldset class="scm"><legend>${ad}</legend>${L.map(([v, m, k]) => `<label><input type="radio" name="${a}" value="${v}" ${String(AY[a]) === String(v) ? 'checked' : ''}><span><b>${m}</b>${k ? `<small>${k}</small>` : ''}</span></label>`).join('')}</fieldset>`;
  const eski = oku(KYT[tip]), gercek = tip === 'kupa' && AY.kad === 'gercek', yil = tip === 'lig' && AY.ligt === 'yil';
  kok.innerHTML = `<div class="sar gir"><p class="soluk">${tip === 'kupa' ? 'Yeni kupa' : 'Yeni lig'}</p><h1>Nasıl olsun?</h1><div class="pn">
  ${sc('iki', 'Kim oynuyor?', [[false, 'Tek başıma'], [true, 'Arkadaşımla', 'İkiniz de aynı turnuvadasınız, aynı ekranda sırayla oynarsınız.']])}
  ${tip === 'kupa' ? sc('kad', 'Takımın', [['sec', 'Kulüp ya da milli takım', 'Şansına çıkan 5 futbolcudan seçerek kurarsın ya da bir yılın kadrosunu alırsın.'], ['gercek', 'Gerçek turnuva kadrosu', '2002 Türkiye, 1986 Arjantin... O turnuvadaki kadronun tamamı.']]) : ''}
  ${gercek ? sc('rakip', 'Rakipler', [['ayni', 'O turnuvanın takımları', 'Turnuvayı yeniden oynarsın. Gruplar kurayla belirlenir.'], ['tum', 'Bütün zamanlar', 'Dünya Kupası ve Avrupa Şampiyonası tarihinden 31 kadro.']]) : ''}
  ${tip === 'lig' ? sc('ligt', 'Kadrolar', [['yil', 'Gerçek sezon', 'Ligi ve yılı sen seçersin. Takımlar o sezonki gerçek kadrolarıyla oynar.'], ['sec', 'Bütün zamanlar', 'Şansına çıkan 5 futbolcudan seçerek kurarsın ya da bir yılın kadrosunu alırsın. Rakipler de seninki gibi kurulur.']]) : ''}
  ${yil ? `<div class="scm"><b>Hangi sezon?</b><div class="arb"><select id="sl" aria-label="Lig">${ligSecenek(AY.sl)}</select><select id="sy" aria-label="Sezon">${sezonSecenek(AY.sl, AY.sy)}</select></div></div>` : ''}
  ${tip === 'lig' ? (yil ? '' : `<label class="scm">Hangi lig?<select id="lg"><option value="">Kulübümün kendi ligi</option>${Object.entries(BLIG).map(([a, b]) => `<option value="${a}" ${AY.lig === a ? 'selected' : ''}>${b}</option>`).join('')}<option value="X" ${AY.lig === 'X' ? 'selected' : ''}>Dünya karması</option></select><small class="soluk">Milli takım seçersen Milletler Ligi'nde oynarsın.</small></label>`) + sc('cift', 'Sezon', [[true, 'Tam sezon', 'Herkesle iki kez oynarsın, yaklaşık 34-38 maç.'], [false, 'Yarım sezon', 'Herkesle bir kez oynarsın, yaklaşık 17-19 maç.']]) : ''}
  </div>${eski && !eski.bitti ? `<p class="uyari">Devam eden ${tip === 'kupa' ? 'kupan' : 'ligin'} var. Yenisi başlayınca silinir.</p>` : ''}<div class="kum"><button id="g">Geri</button><button class="ana" id="il">Takımını seç</button></div></div>`;
  kok.querySelectorAll('input[type=radio]').forEach(b => b.onchange = () => { AY[b.name] = b.value === 'true' ? true : b.value === 'false' ? false : b.value; if (b.name === 'kad' || b.name === 'ligt') sezonKur(tip); });
  if (yil) { $('#sl').onchange = v => { AY.sl = v.target.value; AY.sy = yakinYil(AY.sl, AY.sy); $('#sy').innerHTML = sezonSecenek(AY.sl, AY.sy); }; $('#sy').onchange = v => AY.sy = +v.target.value; }
  if ($('#lg')) $('#lg').onchange = v => AY.lig = v.target.value;
  $('#g').onclick = giris; $('#il').onclick = () => { D.iki = AY.iki; if (yil) { AY.tb = []; yilTakim(0); } else if (gercek) { AY.tb = []; gercekSec(0); } else { D.secme = true; Z.o = [{ n: 0, ad: AY.iki ? '1. oyuncu' : 'Sen' }, ...(AY.iki ? [{ n: 1, ad: '2. oyuncu' }] : [])]; Z.geri = () => sezonKur(tip); Z.bitir = (T, al) => kurulum(tip, T, al); takimSec(0); } };
}
/* ---------- gerçek lig sezonu ---------- */
const szn = SEZON.sezonAd, LY = {};
window.LIGYIL = (k, d) => LY[k] = d;
const ligYukle = k => LY[k] ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = `sezon/${k}.js`; x.onload = ok; x.onerror = no; document.head.append(x); });
function yilTakim(n, not = '') {
  const S = LIGLER[AY.sl][AY.sy], var_ = Object.keys(S.t).length;
  kok.innerHTML = `<div class="sar gir"><p class="soluk">${AY.iki ? `${n + 1}. oyuncu, ` : ''}${SZ.ligAd(AY.sl, AY.sy)} ${szn(AY.sy, AY.sl)}</p><h1>Takımını seç</h1>${not ? `<p class="uyari">${e(not)}</p>` : ''}<div class="pn"><div class="liste uzn">${Object.entries(S.t).filter(([u]) => !(n && AY.tb[0] === u)).sort((a, b) => a[1][1] - b[1][1]).map(([u, [g, r]]) => `<button data-u="${e(u)}"><span>${e(u)} <small class="soluk">gerçekte ${r}.</small></span><span class="soluk">gücü ${g}</span></button>`).join('')}</div>${var_ < S.n ? `<p class="kck soluk" style="margin-top:8px">O sezonun ${S.n} takımından ${var_} tanesinin kadrosu bulunabildi. Lig bu takımlarla oynanır.</p>` : ''}</div><p class="uyari" role="alert"></p><div class="kum"><button id="g">Geri</button></div></div>`;
  $('#g').onclick = () => n ? yilTakim(0) : sezonKur('lig');
  $('.liste').onclick = v => { const b = v.target.closest('button'); if (!b) return; AY.tb[n] = b.dataset.u; if (AY.iki && !n) yilTakim(1); else yilKur().catch(() => { const u = kok.querySelector('.uyari[role]'); if (u) u.textContent = 'Kadrolar yüklenemedi. Bağlantını kontrol edip yeniden dokun.'; }); };
}
async function yilKur() {
  const k = `${AY.sl}-${AY.sy}`; await ligYukle(k); const S = LIGLER[AY.sl][AY.sy], ad = [...AY.tb, ...Object.keys(S.t).filter(u => !AY.tb.includes(u))];
  const c = SZ.ligKur(`${SZ.ligAd(AY.sl, AY.sy)} ${szn(AY.sy, AY.sl)}`, ad.map((u, i) => SZ.takim({ ad: u, alt: `Gerçekte ${S.t[u][1]}.`, ger: S.t[u][1], renk: forma(u)[0], L: LY[k][u].map(o => [...o.slice(0, 6), u, 0, o[6]]), insan: i < AY.tb.length ? (AY.iki ? `${i + 1}. oyuncu` : 'Senin takımın') : null })), AY.cift && SZ.tekrar(ad.length));
  c.yil = { l: AY.sl, y: AY.sy }; kaydet(c); merkez(c);
}
/* Aynı takımla bir sonraki gerçek sezon; takım ligde yoksa yeni takım seçtirir */
function sonrakiYil(c) {
  const I = insanlar(c).map(i => c.takimlar[i].ad), y = c.yil.y + 1; Object.assign(AY, { sl: c.yil.l, sy: y, iki: I.length > 1, cift: !!c.cift && c.cift !== 1, ligt: 'yil', tb: [] }); D.iki = AY.iki;
  const yok = I.filter(u => !LIGLER[AY.sl][y].t[u]); if (yok.length) return yilTakim(0, `${yok.join(' ve ')} ${szn(y, AY.sl)} sezonunda bu ligde yok. Yeni takımını seç.`);
  AY.tb = I; yilKur().catch(() => yilTakim(0, 'Kadrolar yüklenemedi. Bağlantını kontrol edip yeniden dene.'));
}

/* Gerçek turnuva kadrosu seçimi */
function gercekSec(n) {
  const L = DIZIN.filter(d => Object.keys(d[2]).length >= 4), kilit = n && AY.rakip === 'ayni'; let s = n ? AY.tb[0].s : '2002-dunya-kupasi';
  kok.innerHTML = `<div class="sar gir"><p class="soluk">${AY.iki ? `${n + 1}. oyuncu` : 'Yeni kupa'}</p><h1>Turnuva takımını seç</h1><div class="pn"><select aria-label="Turnuva" ${kilit ? 'disabled' : ''}>${L.map(d => `<option value="${d[0]}" ${d[0] === s ? 'selected' : ''}>${e(d[1])}</option>`).join('')}</select><div class="liste"></div></div><p class="uyari" role="alert"></p><div class="kum"><button id="g">Geri</button></div></div>`;
  const ciz = () => $('.liste').innerHTML = Object.entries(L.find(d => d[0] === s)[2]).filter(([u]) => !AY.tb.some((x, i) => i < n && x.s === s && x.u === u)).sort((a, b) => b[1] - a[1]).map(([u, g]) => `<button data-u="${e(u)}"><span>${e(u)}</span><span class="soluk">gücü ${g}</span></button>`).join('');
  ciz(); $('select').onchange = v => { s = v.target.value; ciz(); }; $('#g').onclick = () => n ? gercekSec(0) : sezonKur('kupa');
  $('.liste').onclick = v => { const b = v.target.closest('button'); if (!b) return; AY.tb[n] = { s, u: b.dataset.u }; if (AY.iki && !n) gercekSec(1); else kurulum('kupa', null, null); };
}
const gercekTakim = (s, u, insan) => { const ad = DIZIN.find(d => d[0] === s)[1]; return SZ.takim({ ad: u, alt: ad, yil: AY.rakip === 'ayni' && AY.kad === 'gercek' ? '' : ad.slice(0, 4), renk: forma(u)[0], L: KD[s][u].map(o => [...o.slice(0, 7), 0, '']), insan }); };
const secilmis = (o, insan) => o.hazir ? SZ.takim({ ad: o.t[1], yil: o.tur === 'm' ? String(o.hazir.y) : szn(o.hazir.y), alt: 'Bilgisayar', renk: forma(o.t[1])[0], L: o.hazir.L, insan, ...(insan ? { t: o.t } : {}) }) : SZ.takim({ ad: o.t[1], alt: 'Bilgisayar', renk: forma(o.t[1])[0], L: o.k.map(({ no, a }) => [a.r[0], no, a.r[1], a.y - a.r[2], a.ov, a.oz, `${o.t[1]} ${a.y}`, 0, a.y, a.yl]), insan, ...(insan ? { t: o.t, diz: o.diz, ilk: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] } : {}) });
/* Rakipleri yükler, kadrolarını kurdurur, turnuvayı başlatır */
async function kurulum(tip, T, alinan) {
  kok.innerHTML = `<div class="sar gir"><h1>Rakipler hazırlanıyor</h1><div class="pn"><p id="dr1" aria-live="polite">Kadrolar kuruluyor.</p><div class="ilr"><i></i></div></div></div>`;
  const say = (i, n) => { if ($('#dr1')) { $('#dr1').textContent = `${n} rakipten ${i} tanesi hazır.`; $('.ilr i').style.width = i / n * 100 + '%'; } };
  const isim = i => AY.iki ? `${i + 1}. oyuncu` : 'Senin takımın';
  try {
    let tk = [], ad, N, c;
    if (T) tk = T.map((o, i) => secilmis(o, isim(i)));
    const klp = async (aday, n) => { let i = 0, son = 0; aday = aday.filter(t => !T.some(o => o.t[0] === t[0]));
      // yılın kadrosuyla oynanıyorsa rakipler de rastgele bir yılın gerçek kadrosudur (iki yıldan güçlüsü)
      if (T.some(o => o.hazir)) { const tur = T[0].tur, S = []; for (const t of aday) { const Y = takimYil(tur, t); if (Y.length && S.length < n) S.push([t, [rs(Y), rs(Y)].sort((a, b) => b.g - a.g)[0]]); } if (S.length < n) for (const t of TAKIM[tur]) if (S.length < n && !S.some(s => s[0][0] === t[0]) && !T.some(o => o.t[0] === t[0])) { const Y = takimYil(tur, t); if (Y.length) S.push([t, rs(Y)]); }
        for (let j = 0; j < S.length; j += 6) { const h = await Promise.all(S.slice(j, j + 6).map(([t, x]) => yilKadro(t, x))); h.forEach((k, m) => { tk.push(secilmis({ t: S[j + m][0], tur, hazir: k }, null)); say(++i, n); }); } if (i < n) throw 0; return; }
      while (i < n && son < aday.length) { const g = aday.slice(son, son + Math.min(5, n - i)); son += g.length; const s = await Promise.allSettled(g.map(t => havuzYukle(t[0])));
      for (let j = 0; j < g.length; j++) { if (s[j].status === 'rejected') continue; const o = { t: g[j], k: [], diz: rs(Object.keys(M.DIZ)) }; for (let k = 0; k < 16; k++) yzAl(o, k, alinan); delete HV[g[j][0]]; if (o.k.length < 15) continue; tk.push(secilmis(o, null)); say(++i, n); } await new Promise(r => setTimeout(r)); } if (i < n) throw 0; };
    const tarih = async (n, yasak) => { const H = DIZIN.filter(d => /Dünya|Avrupa/.test(d[1])), ulke = {}; H.forEach(d => Object.entries(d[2]).forEach(([u, g]) => { if (g >= 74 && !yasak.includes(u)) (ulke[u] ??= []).push([d[0], g]); }));
      const U = SZ.karistir(Object.keys(ulke)).map(u => [u, rs(ulke[u])]).sort((a, b) => b[1][1] + Math.random() * 14 - a[1][1] - Math.random() * 14).slice(0, n); let i = 0; await Promise.all(U.map(async ([u, [s]]) => { await yukle(s); say(++i, n); })); U.forEach(([u, [s]]) => tk.push(gercekTakim(s, u, null))); };
    if (tip === 'lig') {
      if (T[0].tur === 'm') { ad = 'Milletler Ligi'; await klp(SZ.karistir(TAKIM.m.slice(0, 36)), 18 - tk.length); }
      else { const l = AY.lig || T[0].t[3] || 'X', X = l === 'X'; N = X || ['TR', 'DE', 'FR'].includes(l) ? 18 : 20; ad = X ? 'Dünya Karması Ligi' : `${LIG[l]} Ligi`; const h = X ? TAKIM.k.slice(0, 45) : TAKIM.k.filter(t => t[3] === l); await klp(X ? SZ.karistir(h) : h, N - tk.length); }
      c = SZ.ligKur(ad, tk, AY.cift);
    } else if (T) { if (T[0].tur === 'm') { ad = 'Efsaneler Dünya Kupası'; await tarih(32 - tk.length, T.map(o => o.t[1])); } else { ad = 'Efsaneler Kulüpler Kupası'; await klp(SZ.karistir(TAKIM.k.slice(0, 90)), 32 - tk.length); } c = SZ.kupaKur(ad, tk); }
    else { await Promise.all(AY.tb.map(x => yukle(x.s))); tk = AY.tb.map((x, i) => gercekTakim(x.s, x.u, isim(i))); if (AY.rakip === 'ayni') { const s = AY.tb[0].s, d = DIZIN.find(x => x[0] === s); ad = d[1]; Object.keys(d[2]).filter(u => !AY.tb.some(x => x.u === u)).forEach(u => tk.push(gercekTakim(s, u, null))); } else { ad = 'Efsaneler Dünya Kupası'; await tarih(32 - tk.length, AY.tb.map(x => x.u)); } c = SZ.kupaKur(ad, tk); }
    Z.bitir = null; kaydet(c); merkez(c);
  } catch (h) { console.error(h); kok.innerHTML = `<div class="sar gir"><h1>Rakipler yüklenemedi</h1><p>Bağlantını kontrol edip yeniden dene. Seçtiğin kadro duruyor.</p><div class="kum"><button id="g">Ana ekran</button><button class="ana" id="y">Yeniden dene</button></div></div>`; $('#g').onclick = giris; $('#y').onclick = () => kurulum(tip, T, alinan); }
}

/* ---------- merkez ---------- */
const skorYaz = s => `${s[0]} - ${s[1]}`, skorEk = s => s[2] != null ? `penaltılar ${s[2]} - ${s[3]}` : s[5] ? 'uzatmada' : '';
function macSatir(c, m) { const s = m[2], b = i => c.takimlar[i].insan != null ? 'ben' : '', kz = n => s && s[4] === n ? 'kz' : ''; return `<li class="${b(m[0]) || b(m[1])}"><span class="${kz(0)} ${b(m[0])}">${tad(c, m[0])}</span><b>${s ? skorYaz(s) : '-'}${s && skorEk(s) ? `<small>${skorEk(s)}</small>` : ''}</b><span class="${kz(1)} ${b(m[1])}">${tad(c, m[1])}</span></li>`; }
function puanTablo(c, ids, maclar, gec) { const T = SZ.tablo(ids, maclar), genis = c.tip === 'lig', gc = genis && c.takimlar.some(t => t.ger === 1); return `<div class="kayx"><table class="tbl pt"><thead><tr><th></th><th>Takım</th><th>O</th><th>G</th><th>B</th><th>M</th>${genis ? '<th>A</th><th>Y</th>' : ''}<th>Av</th><th>P</th>${genis ? '<th>Form</th>' : ''}${gc ? '<th>Gerçekte</th>' : ''}</tr></thead><tbody>${T.map((s, n) => `<tr class="${c.takimlar[s.i].insan != null ? 'ben' : ''} ${gec && n === gec - 1 ? 'cz' : ''}"><td>${n + 1}</td><td>${tad(c, s.i)}</td><td>${s.o}</td><td>${s.g}</td><td>${s.b}</td><td>${s.m}</td>${genis ? `<td>${s.a}</td><td>${s.y}</td>` : ''}<td>${s.a - s.y > 0 ? '+' : ''}${s.a - s.y}</td><td><b>${s.p}</b></td>${genis ? `<td class="frm">${s.f.slice(-5).map(f => `<i class="${f}">${f}</i>`).join('')}</td>` : ''}${gc ? `<td class="soluk">${c.takimlar[s.i].ger || '-'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`; }
function muzeYaz(c) { if (c.muze || c.eleme) return; c.muze = true; const m = oku(MUZE) || []; insanlar(c).forEach(i => { const d = SZ.derece(c, i); m.unshift({ s: d === 1 ? 'Şampiyon' : typeof d === 'number' ? `${d}. sıra` : d, t: `${c.takimlar[i].ad} ${c.takimlar[i].yil || ''}`.trim(), ad: c.ad + (c.sezon > 1 ? `, ${c.sezon}. sezon` : '') }); }); yazKayit(MUZE, m.slice(0, 200)); }
function turKapat(c) { if (c.kar) KR.sonM = c.kod || null; if (c.kar && c.tip === 'kupa') { if (!SZ.insanMac(c).length && !c.bitti) KUPALAR.kapat(KR, c); if (c.bitti) muzeYaz(c); return kaydet(c); }
  if (!SZ.insanMac(c).length && !c.bitti) { SZ.turBitir(c); if (c.kar) karHafta(); } if (c.bitti) muzeYaz(c); kaydet(c); }

/* Rakibin ligdeki durumu, yardımcının raporu için */
function ligDurum(c, i) { const T = SZ.tablo(c.takimlar.map((_, n) => n), c.tur.flatMap(t => t.m)), n = T.findIndex(x => x.i === i); return { sira: n + 1, form: T[n].f.slice(-5), gol: SZ.istatistik(c).gol.find(p => p.ti === i) || null }; }
/* Sezon sürerken gerçek tarihle karşılaştırma. ger: takımın o sezonu gerçekte bitirdiği sıra */
function tarihSu(c) {
  const g = c.takimlar.find(t => t.ger === 1), T = SZ.tablo(c.takimlar.map((_, i) => i), c.tur.flatMap(t => t.m)), o = T.length && Math.max(...T.map(x => x.o)); if (!g || !o || insanlar(c).length !== 1) return '';
  const sr = t => T.findIndex(x => c.takimlar[x.i] === t) + 1, ben = c.takimlar[insanlar(c)[0]], s = sr(ben), gs = sr(g), f = ben.ger ? ben.ger - s : 0;
  const soz = !ben.ger ? 'Takımın gerçekte bu ligde değildi.' : f > 0 ? `Gerçeğin ${f} sıra üstündesin.` : f < 0 ? `Gerçeğin ${-f} sıra gerisindesin.` : 'Gerçekteki sıranla aynı yerdesin.';
  const en = c.takimlar.filter(t => t.ger && t !== ben && t !== g).map(t => [t, t.ger - sr(t)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  return `<div class="trs"><p><b>${soz}</b>${en && o > 4 && Math.abs(en[1]) > 3 ? ` En büyük sürpriz ${e(en[0].ad)}: gerçekte ${en[0].ger}., şimdi ${sr(en[0])}.` : ''}</p><div><span></span><small>Gerçekte bitirdi</small><small>Şu an</small><span>${e(ben.ad)}</span><b>${ben.ger ? ben.ger + '.' : 'yok'}</b><b>${s}.</b>${g === ben ? '' : `<span>${e(g.ad)}</span><b>1.</b><b>${gs}.</b>`}</div></div>`;
}
function macaGit(c, m) {
  const el = !!c.tur[c.i].eleme, ins = i => c.takimlar[i].insan != null, sira = ins(m[0]) && !(ins(m[1]) && m[1] < m[0]) ? [m[0], m[1]] : [m[1], m[0]], KS = sira.map(i => SZ.kadro(c, i, i === m[0]));
  renkAyar(KS.map(k => k.ad)).forEach((r, i) => KS[i].renk = r); D.iki = ins(m[0]) && ins(m[1]); D.tk = KS; const rb = c.tip === 'lig' && !D.iki ? ligDurum(c, sira[1]) : null, T = c.tur[c.i], ters = sira[0] !== m[0], kk = c.kar && c.tip === 'kupa', geri = () => merkez(kk ? KR.c : c);
  D.sz = { rakip: rb, yazi: `${c.ad}, ${T.ad}${c.tip === 'lig' || kk && !T.notr ? (D.iki ? '' : sira[0] === m[0] ? ', iç saha' : ', deplasman') : ''}.${T.ayak === 2 ? ' ' + rovansYaz(c, m) : ''}`, uzatma: el, kural: SZ.kural(c, m, ters ? 1 : 0), not: T.ayak === 2 ? rovansYaz(c, m) : '', sonNot: mac => el && T.ayak !== 1 ? (T.eleme === 2 ? `Kupa ${mac.tk[mac.kazanan].ad} takımının!` : `Turu geçen: ${mac.tk[mac.kazanan].ad}.`) : '', geri, taktik: K => { SZ.taktikSakla(c, K); kaydet(c); }, bitti: mac => { SZ.isle(c, mac, KS, m, el); turKapat(c); }, devam: geri };
  taktikEkrani(0); scrollTo(0, 0);
}
let sekme = '';
/* Rövanştan önce: ilk maç ve ne gerektiği, oyuncunun gözünden */
function rovansYaz(c, m) { const n = m[1] === 0 ? 1 : 0, a = m[3][n], b = m[3][1 - n], f = a - b; return `İlk maç ${a} - ${b}. ${f > 0 ? 'Beraberlik yetiyor.' : f < 0 ? `Elenmemek için en az ${-f} farkla kazanmalısın.` : 'Kazanan turu geçer.'}${c.dis ? ' Toplam eşitse deplasmanda çok atan geçer.' : ''}`; }
function merkez(c) {
  if (iptal) { iptal(); iptal = null; } D.sz = null; document.title = c.ad; const kc = c.kar ? KUPALAR.sira(KR) : null, a = kc || c, sc = c.kar && KR.sonM && KUPALAR.tumu(KR).find(x => x.kod === KR.sonM) || c; if (c.kar) kaydet(c); const I = insanlar(c), bek = SZ.insanMac(a), lig = c.tip === 'lig', T = a.tur[Math.min(a.i, a.tur.length - 1)];
  const SK = lig ? [['puan', c.kar ? 'Puan' : 'Puan durumu'], ['fik', 'Fikstür'], ['kad', 'Kadro'], ['ist', 'İstatistik']] : [...(c.gruplar.length ? [['puan', 'Gruplar']] : []), ['ele', 'Eleme'], ['fik', 'Maçlar'], ['kad', 'Kadro'], ['ist', 'İstatistik']];
  if (c.kar) { if (karAra(c)) return; SK.splice(2, 1, ['kkad', 'Kadro'], ['ktra', `Transfer${KR.teklif.length ? ` (${KR.teklif.length})` : ''}`]); SK.splice(4, 0, ['kkup', 'Kupalar']); if (KR.mt || (KR.mil || []).length) SK.splice(5, 0, ['kmil', 'Milli takım']); SK.push(['kkul', 'Kulüp']); }
  if (!SK.some(s => s[0] === sekme)) sekme = SK[0][0];
  const od = I.find(i => c.odul[i] > 0), kim = i => I.length > 1 ? `${e(c.takimlar[i].insan)}: ` : '';
  const sonKutu = I.map(i => { const s = sc.son[i]; if (!s) return ''; return `<div class="sonm"><p class="soluk">${kim(i)}Son maçın, ${sc === c ? '' : e(sc.ad) + ' '}${e(s.tur.toLocaleLowerCase('tr'))}</p><p class="buyuk">${tad(sc, s.m[0])} <b>${skorYaz(s.m[2])}</b> ${tad(sc, s.m[1])}</p>${skorEk(s.m[2]) ? `<p>${skorEk(s.m[2])}</p>` : ''}<p class="kck soluk">${[s.gol[0], s.gol[1]].map(g => e(g) || 'gol yok').join(' | ')}</p>${s.haber.length ? `<ul class="haber">${s.haber.map(h => `<li>${e(h)}</li>`).join('')}</ul>` : ''}</div>`; }).join('');
  let ust;
  if (c.kar && c.bitti && milBekliyor(KR)) ust = milKutu();
  else if (c.bitti && !kc) { const S = SZ.istatistik(c), en = (ad, p, y) => p ? `<div><small>${ad}</small><b>${e(p.ad)}</b><span class="soluk">${tad(c, p.ti)}, ${y}</span></div>` : '';
    ust = `<div class="samp ${I.includes(c.sampiyon) ? 'biz' : ''}"><p>${I.includes(c.sampiyon) ? 'Kupa senin!' : 'Şampiyon'}</p><h2>${tad(c, c.sampiyon)}</h2>${I.map(i => { const d = SZ.derece(c, i); return i === c.sampiyon ? '' : `<p>${kim(i)}${tad(c, i)} ${typeof d === 'number' ? `ligi ${d}. sırada bitirdi.${c.takimlar[i].ger ? ` Gerçekte ${c.takimlar[i].ger}. olmuştu.` : ''}` : `yolculuğu burada bitti: ${e(d.toLocaleLowerCase('tr'))}.`}</p>`; }).join('')}${c.yil && I.includes(c.sampiyon) && c.takimlar[c.sampiyon].ger > 1 ? `<p>Gerçekte ${c.takimlar[c.sampiyon].ger}. olmuştu, tarihi değiştirdin.</p>` : ''}</div><div class="odl">${en('Gol kralı', S.gol[0], S.gol[0]?.g + ' gol')}${en('Asist kralı', S.asist[0], S.asist[0]?.a + ' asist')}${en('En iyi oyuncu', S.not[0], 'ortalama ' + (S.not[0] ? (S.not[0].n / S.not[0].o).toFixed(1) : ''))}</div><div class="kum">${c.kar ? '<button class="ana" id="kss">Sezonu kapat</button>' : c.yil ? (LIGLER[c.yil.l][c.yil.y + 1] ? `<button class="ana" id="sy1">${szn(c.yil.y + 1)} sezonuna geç</button>` : '') + '<button id="yl">Başka sezon seç</button>' : lig ? '<button class="ana" id="ys">Yeni sezona geç</button>' : `<button class="ana" id="yk">Yeni kupa</button>`}</div>`; }
  else if (bek.length) ust = bek.map((m, n) => { const x = i => { const t = a.takimlar[i], K = SZ.kadro(a, i, i === m[0]); return `<div><b>${tad(a, i)}</b><span class="soluk">${t.insan != null ? e(I.length > 1 ? t.insan : 'Sen') : e(kc && t.ulke ? t.ulke : t.alt)}, gücü ${M.guc(K.oyuncular, K.ilk, K.diz).toFixed(1)}</span></div>`; }; const eks = [m[0], m[1]].filter(i => a.takimlar[i].insan != null).map(i => a.takimlar[i].L.filter((_, j) => !a.takimlar[i].d[j].st && (a.takimlar[i].d[j].sk || a.takimlar[i].d[j].cz)).map(o => o[0])).flat();
    return `<div class="sm">${c.kar ? gundemYaz() : ''}<p class="soluk">Sıradaki maç: ${kc ? `<b style="color:var(--vurgu)">${e(kc.ad)}</b>, ` : ''}${e(T.ad)}${T.notr || !lig && !T.ayak ? ', tarafsız saha' : I.length > 1 ? '' : a.takimlar[m[0]].insan != null ? ', içeride' : ', deplasman'}</p><div class="krs">${x(m[0])}<i>-</i>${x(m[1])}</div>${T.ayak === 2 ? `<p>${rovansYaz(a, m)}</p>` : ''}${eks.length ? `<p class="kck">Oynayamayacaklar: ${eks.map(e).join(', ')}</p>` : ''}<div class="kum"><button class="ana" data-o="${n}" ${od != null ? 'disabled' : ''}>Maça hazırlan</button><button data-hz="${n}" ${od != null ? 'disabled' : ''}>Sonucu gör</button>${lig && I.length === 1 && !kc ? `<button id="bes" ${od != null ? 'disabled' : ''}>5 hafta ilerle</button>` : ''}</div>${od != null ? '<p class="uyari">Önce yeni oyuncunu seç.</p>' : ''}</div>`; }).join('');
  else ust = `<div class="sm"><p class="soluk">${e(T.ad)}</p><p>Turnuvaya veda ettin. Kalan maçları izleyebilirsin.</p><div class="kum"><button class="ana" id="tur1">Bu turu oynat</button><button id="hep">Finale kadar oynat</button></div></div>`;
  kok.innerHTML = `<div class="sar"><div class="ust"><div>${c.kar ? karBaslik(c) : `<h1 class="mb">${e(c.ad)}</h1>`}<p class="soluk">${lig && c.sezon > 1 ? `${c.sezon}. sezon, ` : ''}${c.bitti ? 'bitti' : e(c.tur[Math.min(c.i, c.tur.length - 1)].ad)}${kayitSorun ? '. Tarayıcın kayda izin vermiyor, sayfayı kapatırsan ilerlemen silinir.' : ''}</p></div><button id="an">Ana ekran</button></div>
  ${od != null ? `<div class="pn odul" id="od"></div>` : ''}<div class="mrk"><div class="pn">${ust}</div>${sonKutu ? `<div class="pn">${sonKutu}</div>` : ''}</div>${c.kar ? karUst() : ''}
  <div class="pn"><div class="sek${c.kar ? ' alt_' : ''}">${SK.map(([a, b]) => `<button data-s="${a}">${b}</button>`).join('')}</div><div id="ic"></div></div></div>`;
  scrollTo(0, 0); let hf = Math.min(c.i, c.tur.length - 1), kk = I[0]; if (hf && !c.bitti && !c.tur[hf].m.some(m => m[2])) hf--;
  const ic = () => { document.querySelectorAll('.sek button').forEach(b => b.classList.toggle('acik', b.dataset.s === sekme)); const k = $('#ic'), hep = c.tur.flatMap(t => t.m);
    if (sekme[0] === 'k' && sekme !== 'kad') karSekme(sekme, k, c);
    else if (sekme === 'puan') k.innerHTML = lig ? (c.bitti ? '' : tarihSu(c)) + puanTablo(c, c.takimlar.map((_, i) => i), hep) : `<div class="grp">${c.gruplar.map((x, n) => [x, n]).sort((a, b) => b[0].some(i => I.includes(i)) - a[0].some(i => I.includes(i)) || a[1] - b[1]).map(([x, n]) => `<div><h3>${String.fromCharCode(65 + n)} Grubu</h3>${puanTablo(c, x, SZ.grupMac(c), 2)}</div>`).join('')}</div>${c.K > c.gruplar.length * 2 ? `<p class="kck soluk">İlk ikiler ve en iyi ${c.K - c.gruplar.length * 2} üçüncü tur atlar.</p>` : ''}`;
    else if (sekme === 'ele') { const E = c.tur.filter(t => t.eleme); k.innerHTML = E.length ? `<div class="agac">${E.map(t => `<div><h3>${t.ad}</h3><ul class="mc">${t.m.map(m => macSatir(c, m)).join('')}</ul></div>`).join('')}</div>` : `<p class="soluk">Eşleşmeler gruplar bitince belli olacak. ${c.K} takım tur atlayacak.</p>`; }
    else if (sekme === 'fik') { k.innerHTML = `<div class="hf"><button id="o1" aria-label="Önceki" ${hf ? '' : 'disabled'}>‹</button><b>${e(c.tur[hf].ad)}</b><button id="s1" aria-label="Sonraki" ${hf < c.tur.length - 1 ? '' : 'disabled'}>›</button></div><ul class="mc gn">${c.tur[hf].m.map(m => macSatir(c, m)).join('')}</ul>`; $('#o1').onclick = () => { hf--; ic(); }; $('#s1').onclick = () => { hf++; ic(); }; }
    else if (sekme === 'kad') { const t = c.takimlar[kk], pen = t.btc && od === kk; k.innerHTML = `${t.btc ? `<p style="margin-bottom:10px">Kasanda <b>${SZ.para(t.para)}</b> var. <span class="soluk">${pen ? 'Transfer dönemi açık, oyuncu satabilirsin. En az 14 oyuncun kalmalı.' : `Galibiyet ${SZ.para(t.btc * (lig ? .015 : .03))}${lig ? '' : `, tur atlamak ${SZ.para(t.btc * .1)}`} kazandırır. Satış yalnızca transfer döneminde.`}</span></p>` : ''}${I.length > 1 ? `<div class="kum" style="margin:0 0 10px">${I.map(i => `<button data-kk="${i}" class="${i === kk ? 'acik' : ''}">${e(c.takimlar[i].insan)}: ${e(c.takimlar[i].ad)}</button>`).join('')}</div>` : ''}<div class="kayx"><table class="tbl"><thead><tr><th>No</th><th>Oyuncu</th><th>Mevki</th><th>Güç</th><th>Kondisyon</th><th>Moral</th><th>Durum</th><th>Maç</th><th>Gol</th><th>Asist</th><th>Not</th>${t.btc ? '<th>Değeri</th>' : ''}${pen ? '<th></th>' : ''}</tr></thead><tbody>${t.L.map((o, i) => [o, t.d[i], i]).filter(x => !x[1].st).sort((a, b) => b[0][4] - a[0][4]).map(([o, d, i]) => `<tr><td>${o[1]}</td><td>${e(o[0])}${o[8] ? ` <span class="soluk">${o[8]}</span>` : ''}</td><td>${o[2].join('/')}</td><td><b>${o[4]}</b></td><td>${cubuk(d.k)} ${d.k}</td><td>${moral(d.m)}</td><td>${d.sk ? `<span class="kt">Sakat, ${d.sk} maç</span>` : d.cz ? `<span class="kt">Cezalı, ${d.cz} maç</span>` : d.sr ? `${d.sr} sarı` : 'Hazır'}</td><td>${d.o}</td><td>${d.g}</td><td>${d.a}</td><td>${d.o ? (d.n / d.o).toFixed(1) : '-'}</td>${t.btc ? `<td>${SZ.para(SZ.fiyat(o[4]))}</td>` : ''}${pen ? `<td><button class="stb" data-st="${i}" ${SZ.satilir(t, i) ? '' : 'disabled'}>Sat, ${SZ.para(SZ.fiyat(o[4]) * SZ.SATIS)}</button></td>` : ''}</tr>`).join('')}</tbody></table></div>`; k.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { if (!b.dataset.em) { b.dataset.em = 1; b.textContent = 'Emin misin?'; return; } const ky = scrollY; SZ.sat(t, +b.dataset.st); kaydet(c); merkez(c); scrollTo(0, ky); }); k.querySelectorAll('[data-kk]').forEach(b => b.onclick = () => { kk = +b.dataset.kk; ic(); }); }
    else { const S = SZ.istatistik(c), tb = (ad, L, f) => `<div><h3>${ad}</h3>${L.length ? `<ol class="kr">${L.map(p => `<li class="${I.includes(p.ti) ? 'ben' : ''}"><span>${e(p.ad)} <small class="soluk">${tad(c, p.ti)}</small></span><b>${f(p)}</b></li>`).join('')}</ol>` : '<p class="soluk">Henüz maç oynanmadı.</p>'}</div>`; k.innerHTML = `<div class="uc">${tb('Gol krallığı', S.gol, p => p.g)}${tb('Asist', S.asist, p => p.a)}${tb('Maç notu', S.not, p => (p.n / p.o).toFixed(2))}</div>`; } };
  if (c.kar) karUstBagla(); ic(); document.querySelectorAll('.sek button').forEach(b => b.onclick = () => { sekme = b.dataset.s; ic(); if (c.kar && innerWidth < 561) $('#ic').scrollIntoView(); }); $('#an').onclick = giris; const bg = (q, f) => { const b = $(q); if (b) b.onclick = f; };
  kok.querySelectorAll('[data-o]').forEach(b => b.onclick = () => macaGit(a, bek[+b.dataset.o]));
  kok.querySelectorAll('[data-hz]').forEach(b => b.onclick = () => { SZ.simule(a, bek[+b.dataset.hz]); turKapat(a); merkez(c); });
  bg('#bes', async () => { $('#bes').textContent = 'Oynanıyor'; kok.querySelectorAll('button').forEach(b => b.disabled = true); for (let h = 0; h < 5 && !c.bitti && !I.some(i => c.odul[i] > 0) && !(c.kar && (KR.kov || KR.dert || h && (KARIYER.donem(KR) === 'kis' || KUPALAR.sira(KR)))); h++) { SZ.insanMac(c).forEach(m => SZ.simule(c, m)); turKapat(c); await new Promise(r => setTimeout(r)); } merkez(c); });
  bg('#tur1', () => { turKapat(c); merkez(c); }); bg('#hep', () => { while (!c.bitti) turKapat(c); merkez(c); });
  bg('#ys', () => { const y = SZ.yeniSezon(c); kaydet(y); merkez(y); }); bg('#yk', () => sezonKur('kupa')); bg('#sy1', () => sonrakiYil(c)); bg('#yl', () => sezonKur('lig')); bg('#kss', () => karSonu()); bg('#mtg', milTurnuva);
  if (od != null) odulCiz(c, od);
}

/* ---------- yeni oyuncu ---------- */
const BOLGE = [['Kaleci', ['KL']], ['Defans', ['STP', 'BEK']], ['Orta saha', ['DOS', 'OS', 'OOS']], ['Kanat', ['KNT']], ['Forvet', ['SF']]];
function odulCiz(c, i) {
  const k = $('#od'), t = c.takimlar[i], A = c.aday && c.aday.i === i ? c.aday : null, ks = t.L.map((o, j) => ({ ad: o[0], yl: o[9], st: t.d[j].st })).filter(o => !o.st), bitir = () => { c.aday = null; if (--c.odul[i] <= 0) delete c.odul[i]; kaydet(c); merkez(c); };
  k.innerHTML = `<h2>${insanlar(c).length > 1 ? e(t.insan) + ': k' : 'K'}adrona yeni oyuncu${c.odul[i] > 1 ? ` (${c.odul[i]} hakkın var)` : ''}</h2>${t.btc ? `<p>Kasanda <b>${SZ.para(t.para)}</b> var. Para yetmezse Kadro sekmesinden oyuncu satabilirsin.</p>` : ''}${A ? `<p>${BOLGE[A.b][0]} için 5 aday. Birini al ya da pas geç. İlk 11'e girmesi için maça hazırlanırken yerini sen verirsin.</p><div class="aday">${A.L.map((a, n) => adayKart(a, n, BOLGE[A.b][1], { btc: t.btc, para: t.para, ks })).join('')}</div>` : `<p>Hangi bölgeyi güçlendireceksin? Seçince o bölgeden 5 aday çıkar, bölgeyi sonra değiştiremezsin.</p><div class="kum">${BOLGE.map((b, n) => `<button class="ana" data-b="${n}">${b[0]}</button>`).join('')}</div>`}<p class="uyari" role="alert"></p><div class="kum"><button id="ps">Pas geç</button></div>`;
  $('#ps', k).onclick = bitir;
  k.querySelectorAll('[data-b]').forEach(b => b.onclick = async () => { const n = +b.dataset.b; try { await havuzYukle(t.t[0]); } catch { $('.uyari', k).textContent = 'Oyuncular yüklenemedi. Bağlantını kontrol edip yeniden dokun.'; return; } const al = new Set(c.takimlar.flatMap(x => x.L.map(o => o[0] + (o[8] - o[3])))); c.aday = { i, b: n, L: adaylar({ t: t.t }, BOLGE[n][1], al, ks) }; kaydet(c); odulCiz(c, i); });
  k.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const a = A.L[+b.dataset.i], dolu = new Set(t.L.filter((_, j) => !t.d[j].st).map(o => o[1])); let no = 2; while (dolu.has(no)) no++; t.L.push([a.r[0], no, a.r[1], a.y - a.r[2], a.ov, a.oz, `${t.ad} ${a.y}`, 0, a.y, a.yl]); if (t.btc) t.para = +(t.para - a.f).toFixed(1); t.d.push(SZ.durum()); bitir(); });
}
