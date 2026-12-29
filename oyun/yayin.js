'use strict';
/* Yayın tabelası: unutulmaz maçlar kendi yılının televizyon yazısıyla görünür. Dört dönem dili vardır, hepsi bizim çizimimizdir: gerçek kanal, yayıncı ya da turnuva grafiği kullanılmaz.
   yd80 1990'a kadar (görüntünün üstünde iri, siyah kenarlı yazı), yd90 2002'ye kadar (mavi ve altın eğik şerit), yd00 2011'e kadar (gümüş levha), yd10 sonrası (düz beyaz levha). Biçimleri yayin.css'te */
const yayDon = y => y < 1990 ? 'yd80' : y < 2003 ? 'yd90' : y < 2012 ? 'yd00' : 'yd10', yayYil = m => +m.ad.match(/\d{4}/)[0];
/* Üstteki satır oyuncunun takımıdır. Uzun kulüp adı televizyondaki gibi kısa yazılır; yazı en uzun ada göre küçülür (--n), ad hep tek satırdır */
const yayTab = (m, sen) => { const dn = yayDon(yayYil(m)), A = m.t.map(t => { const k = t.ad.length > 15 && KULKISA[t.ad] || t.ad; return dn === 'yd80' ? t.s && !DIL.en ? k.toLocaleUpperCase('tr') /* ülke adı (turnuva kadrosu) Türkçedir */ : buyukAd(k) : DIL.en ? DIL.cev(k) : k; });
  return `<span class="ytb ${dn}" style="--n:${Math.max(7, ...A.map((a, n) => a.length + (sen && !n ? 5 : 0)))};--f1:${kirRenk(m, 0)};--f2:${kirRenk(m, 1)}"><span class="ytk">${A.map((a, n) => `<span class="yts"><b><span>${e(a)}</span>${sen && !n ? '<i>Sen</i>' : ''}</b><strong>${m.gol[n]}</strong></span>`).join('')}<small>${kirDk(m)}</small></span></span>`; };
/* Dik çekilmiş sahne: an-<kimlik>-k.webp kartta, -d.webp maç önünde; geniş ekranın dört büyük kartında yatay kare. Keskin resim inene kadar arkasında kartınki durur.
   YAYUST: figürü karede aşağıda duran sahneler. Kısa ekranda kesim oradan başlar, baş yazının altında kalmaz (yüzde) */
const YAYUST = { azteca: 46, sevilla: 60, cenevre: 45, campnou: 40, stamford: 40, amsterdam: 36, sevilla82: 30, osaka: 26 };
const yayImg = (m, tam, ek = '') => { const g = s => `gorsel/an-${m.id}${s}.webp?v=3`; return `<span class="yg ${yayDon(yayYil(m))}" style="--kr:url(${g('-k')});--y:${YAYUST[m.id] || 8}%"><picture>${tam === 2 ? `<source media="(min-width:760px)" srcset="${g('')}">` : ''}<img src="${g('-k')}" ${tam === 1 ? `srcset="${g('-k')} 540w,${g('-d')} 1080w" sizes="(min-width:760px) 60vw,100vw"` : ''} alt="" ${ek}></picture></span>`; };
/* Maç kartı: sahne, üstünde yer ve yıl, altında tabela */
const macKart = (m, ek, alt = '', tam = 0, res = '') => `<button ${ek}>${yayImg(m, tam, res)}<span class="mky">${e(m.ad)}</span>${alt}${yayTab(m, 1)}</button>`;
