/* İnternetsiz oynama. Oyunun kodu her zaman önce siteden alınır, böylece yeni sürüm hemen gelir; bağlantı yoksa saklanan açılır.
   Büyük veri, ses ve model dosyaları saklanandan açılır, arkada tazelenir. Adresinde sürüm olan (?v=) dosya tazelenmez: aynı adres hep aynı dosyadır, yeni sürüm gelince eskisi silinir. */
const AD = 'lfs-1', KOD = ['./', 'index.html', 'oyun.css', 'yayin.css', 'dil_en.js', 'dil_ad.js', 'manifest.webmanifest', 'taraf_ad.js', 'defter.js', 'defter_ekran.js', 'haftalik.js', 'kadro/dizin.js', 'havuz/dizin.js', 'sezon/dizin.js', 'kadro/2002-dunya-kupasi.js', 'kadro/1986-dunya-kupasi.js', 'kadro/2008-avrupa-sampiyonasi.js'];
self.addEventListener('install', v => { v.waitUntil(caches.open(AD).then(async c => { await c.addAll(KOD); const m = await (await c.match('index.html')).text(); await Promise.allSettled([...m.matchAll(/src="([\w./]+\.js)"/g)].map(x => c.add(x[1]))); }).then(() => self.skipWaiting())); });
self.addEventListener('activate', v => v.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('lfs-') && k !== AD).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', v => {
  const u = new URL(v.request.url); if (v.request.method !== 'GET' || u.origin !== location.origin || v.request.headers.has('range')) return;
  const agir = /\/(kadro|havuz|sezon|avrupa|kart|kimlik|kulup|isim|ses|uc|gorsel)\//.test(u.pathname) && !/dizin\.js$|sahne3b\.js$/.test(u.pathname);
  v.respondWith(caches.open(AD).then(async c => {
    /* no-cache: site "değişmedi" demeden saklanan kullanılmaz, yoksa güncelleme anında eski ve yeni kod karışır */
    const al = () => (agir ? fetch(v.request) : fetch(v.request.mode === 'navigate' ? v.request.url : v.request, { cache: 'no-cache' })).then(y => { if (y.status === 200) c.put(v.request, y.clone()); return y; });
    if (agir) {
      const s = await c.match(v.request), sr = u.searchParams.has('v'); if (s) { if (!sr) v.waitUntil(al().catch(() => {})); return s; }
      try { const y = await al(); if (sr && y.status === 200) v.waitUntil(c.keys(v.request, { ignoreSearch: true }).then(K => Promise.all(K.filter(k => k.url !== v.request.url).map(k => c.delete(k))))); return y; }
      catch (h) { const e = await c.match(v.request, { ignoreSearch: true }); if (e) return e; throw h; }
    }
    try { return await al(); } catch (h) { const s = await c.match(v.request, { ignoreSearch: true }) || v.request.mode === 'navigate' && await c.match('index.html'); if (s) return s; throw h; }
  }));
});
