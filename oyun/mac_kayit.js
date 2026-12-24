'use strict';
/* Yarım kalan maç: lig, kupa ve kariyer maçları her birkaç saniyede bir saklanır. Sayfa kapanırsa maç aynı dakikadan sürer.
   Maçın kendisi IndexedDB'de (nesne bağları bozulmadan), menüde gösterilecek kısa bilgi localStorage'da durur. */
const YARIM = (() => {
  const AD = 'lfs-yarim'; let son = 0; const tekMi = k => k === 'tek', ad_ = k => tekMi(k) ? AD + '-tek' : hfMi(k) ? AD + '-hft' : AD, hfMi = k => k.startsWith('hft|'), yer = k => tekMi(k) ? 'tek' : hfMi(k) ? 'hft' : 'mac';   // tek maçların ve haftanın kulübünün ayrı yeri var, kariyer maçının üstüne yazmaz
  const ac = () => new Promise((ok, no) => { const q = indexedDB.open('lfs', 1); q.onupgradeneeded = () => q.result.createObjectStore('mac'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const is = async (tip, f) => { const v = await ac(); try { return await new Promise((ok, no) => { const t = v.transaction('mac', tip), q = f(t.objectStore('mac')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { v.close(); } };
  const kod = (c, m) => [c.kar ? KAR : c.hft ? 'hft' : 'x', c.ad, c.yl || '', c.sezon || 1, c.i, m[0], m[1], c.takimlar[m[0]].ad, c.takimlar[m[1]].ad, c.kar ? KR.y : ''].join('|');
  const bilgi = k => { try { return JSON.parse(localStorage.getItem(ad_(k))); } catch { return null; } };
  return {
    kod, var_: k => { const b = bilgi(k); return b && b.k === k ? b : null; },
    sakla(k, mac, ek) { const z = performance.now(); if (!k || z - son < 1500 || mac.sn < 60 && !ek) return; son = z; let o; try { o = mac.dondur(); if (ek) o = { m: o, ek: structuredClone(ek.veri) }; } catch (h) { console.warn('Maç saklanamadı', h); return; } const b = { k, dk: mac.dakikaYazi(), g: mac.tk.map(t => t.gol), ...(ek ? ek.kisa : {}) }; is('readwrite', d => d.put(o, yer(k))).then(() => { if (son) localStorage.setItem(ad_(k), JSON.stringify(b)); }).catch(() => {}); },
    async getir(k) { if (!this.var_(k)) return null; try { const o = await is('readonly', d => d.get(yer(k))); return !o ? null : tekMi(k) ? { mac: M.Mac.coz(o.m), ...o.ek } : M.Mac.coz(o); } catch { return null; } },
    sil(k) { son = 0; localStorage.removeItem(ad_(k)); is('readwrite', d => d.delete(yer(k))).catch(() => {}); }
  };
})();
