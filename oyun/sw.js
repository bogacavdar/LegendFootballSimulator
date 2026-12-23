/* İnternetsiz oynama. Oyunun kodu her zaman önce siteden alınır, böylece yeni sürüm hemen gelir; bağlantı yoksa saklanan açılır.
   Büyük veri, ses ve model dosyaları saklanandan açılır, arkada tazelenir. */
const AD = 'lfs-1', KOD = ['./', 'index.html', 'oyun.css', 'dil_en.js', 'manifest.webmanifest', 'kadro/dizin.js', 'havuz/dizin.js', 'sezon/dizin.js', 'kadro/2002-dunya-kupasi.js', 'kadro/1986-dunya-kupasi.js', 'kadro/2008-avrupa-sampiyonasi.js'];
self.addEventListener('install', v => { v.waitUntil(caches.open(AD).then(async c => { await c.addAll(KOD); const m = await (await c.match('index.html')).text(); await Promise.allSettled([...m.matchAll(/src="([\w./]+\.js)"/g)].map(x => c.add(x[1]))); }).then(() => self.skipWaiting())); });
self.addEventListener('activate', v => v.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('lfs-') && k !== AD).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', v => {
  const u = new URL(v.request.url); if (v.request.method !== 'GET' || u.origin !== location.origin || v.request.headers.has('range')) return;
  const agir = /\/(kadro|havuz|sezon|avrupa|kart|kimlik|ses|uc)\//.test(u.pathname) && !/dizin\.js$|sahne3b\.js$/.test(u.pathname);
  v.respondWith(caches.open(AD).then(async c => {
    const al = () => fetch(v.request).then(y => { if (y.status === 200) c.put(v.request, y.clone()); return y; });
    if (agir) { const s = await c.match(v.request), y = al(); if (s) { v.waitUntil(y.catch(() => {})); return s; } return y; }
    try { return await al(); } catch (h) { const s = await c.match(v.request, { ignoreSearch: true }) || v.request.mode === 'navigate' && await c.match('index.html'); if (s) return s; throw h; }
  }));
});
