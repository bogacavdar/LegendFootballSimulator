'use strict';
/* Ayarlar (Boğaç, 30.12.2026: çark ikonuyla açılan bir ayarlar menüsü olsun; ses, dil, grafik). Ana menüden sayfa olarak, maç içinde ⋯ altından pencere olarak açılır.
   lfs-ayar: ses, trb (tribün), sah (saha sesleri) 0-100; kal (görüntü kalitesi) 0 düşük, 1 orta, 2 yüksek. Maç seçenekleri eskiden beri kullanılan kayıtlarına yazılır (lfs-gor, lfs-hiz, lfs-ozet, lfs-tam): maçta değiştirilen burada da görünür */
const AYAR = (() => {
  const V = { ses: 100, trb: 100, sah: 100, kal: 2 }, K = 'lfs-ayar', D = new Set(); let A = {}; try { A = JSON.parse(localStorage.getItem(K)) || {}; } catch { }
  return { al: k => Number.isFinite(A[k]) ? A[k] : V[k], yaz(k, v) { A[k] = v; try { localStorage.setItem(K, JSON.stringify(A)); } catch { } for (const f of D) f(k); }, /* değişince haber verir; dönen işlev dinlemeyi bırakır */ dinle(f) { D.add(f); return () => D.delete(f); },
    /* Ekranın nokta yoğunluğu sınırı: düşükte 1, ortada 1,5, yüksekte 2 */ yogun() { return Math.min(devicePixelRatio || 1, [1, 1.5, 2][this.al('kal')] || 2); } };
})();
const CARK = (() => { const p = []; for (let i = 0; i < 8; i++) for (const [a, r] of [[-15, 7.6], [-10, 10.6], [10, 10.6], [15, 7.6]]) { const t = (i * 45 + a) * Math.PI / 180; p.push(`${(12 + r * Math.sin(t)).toFixed(2)} ${(12 - r * Math.cos(t)).toFixed(2)}`); } return `<svg class="crk" viewBox="0 0 24 24" aria-hidden="true"><path d="M${p.join('L')}Z"/><circle cx="12" cy="12" r="3.3"/></svg>`; })();
/* mac: maç içindeki pencere. Orada yalnızca o an işe yarayanlar durur: ses ve görüntü kalitesi. Görünüm, hız ve özet maçın kendi düğmelerindedir */
function ayarGovde(mac) {
  const yer = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, sec = (id, ad, L, v, alt = '') => `<div class="ays"><div><b id="ay-${id}">${ad}</b>${alt ? `<small>${alt}</small>` : ''}</div><div class="sgm" role="group" aria-labelledby="ay-${id}">${L.map(([d, y]) => `<button data-ay="${id}" data-d="${d}" aria-pressed="${String(d) === String(v)}"${/^(tr|en)$/.test(d) ? ` lang="${d}" translate="no"` : ''}>${y}</button>`).join('')}</div></div>`;
  const cub_ = (k, ad) => `<label class="ays"><b>${ad}</b><span class="ayc"><input type="range" min="0" max="100" step="5" data-ayc="${k}" value="${AYAR.al(k)}"${SES.acik ? '' : ' disabled'}><output>${AYAR.al(k)}</output></span></label>`;
  return `<section class="pn"><h2>Ses</h2>${sec('ses', 'Oyun sesleri', [[1, 'Açık'], [0, 'Kapalı']], SES.acik ? 1 : 0)}${cub_('ses', 'Genel ses')}${cub_('trb', 'Tribün')}${cub_('sah', 'Düdük ve top')}</section>
  <section class="pn"><h2>Grafik</h2>${sec('kal', 'Görüntü kalitesi', [[0, 'Düşük'], [1, 'Orta'], [2, 'Yüksek']], AYAR.al('kal'), 'Canlı görünümde maç takılıyorsa düşür.')}${mac ? '' : sec('gor', 'Maç görünümü', [['top', 'Toplar'], ['canli', 'Canlı']], yer('lfs-gor', 'top'), 'Toplar bütün sahayı gösterir, Canlı üç boyutludur.')}</section>
  ${mac ? '' : `<section class="pn"><h2>Maç seçenekleri</h2>${sec('hiz', 'Oyun hızı', [[1, '1×'], [2, '2×'], [4, '4×']], yer('lfs-hiz', 1))}${sec('ozet', 'Maçın ne kadarı gösterilsin?', [[0, 'Kısa özet'], [1, 'Geniş özet'], [2, 'Tüm maç']], yer('lfs-ozet', 0))}${sec('tam', 'Maç tam ekran açılsın', [[1, 'Açık'], [0, 'Kapalı']], yer('lfs-tam', 0))}</section>
  <section class="pn"><h2>Dil</h2>${sec('dil', 'Oyun dili', [['tr', 'Türkçe'], ['en', 'English']], DIL.en ? 'en' : 'tr')}</section>`}`;
}
function ayarBagla(k, mac) {
  k.querySelectorAll('[data-ay]').forEach(b => b.onclick = () => {
    const a = b.dataset.ay, d = b.dataset.d; if (b.getAttribute('aria-pressed') === 'true') return;
    if (a === 'dil') { try { sessionStorage.setItem('lfs-ayd', '1'); } catch { } return DIL.sec(d); }
    if (a === 'ses') { SES.degis(mac); k.querySelectorAll('[data-ayc]').forEach(c => c.disabled = !SES.acik); if (SES.acik && !mac) SES.dene('duduk'); } else if (a === 'kal') AYAR.yaz('kal', +d); else try { localStorage.setItem('lfs-' + a, d); } catch { }
    k.querySelectorAll(`[data-ay="${a}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  k.querySelectorAll('[data-ayc]').forEach(c => { c.oninput = () => { c.nextElementSibling.textContent = c.value; AYAR.yaz(c.dataset.ayc, +c.value); }; /* bırakınca o sesten kısa bir örnek duyulur; maçta tribün zaten duyuluyor */ c.onchange = () => { if (!mac || c.dataset.ayc === 'sah') SES.dene(c.dataset.ayc === 'trb' ? 'gol' : 'duduk'); }; });
}
function ayarlar() {
  document.title = 'Ayarlar'; kok.innerHTML = `<div class="sar gir ayr_"><div class="ust"><h1>Ayarlar</h1><button id="g">Geri</button></div><div class="ayg">${ayarGovde()}</div></div>`;
  ayarBagla(kok); $('#g').onclick = () => { SES.ekran(); giris(); }; scrollTo(0, 0);
}
