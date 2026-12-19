/* Rumbo: funciona sin internet.
   La app (index.html) se busca primero en internet para recibir versiones nuevas; sin señal se usa la copia guardada.
   Librerías y letras externas se guardan la primera vez y luego se usan desde el teléfono. */
const CACHE = 'rumbo-9712e45450';
const BASE = ["./","index.html","manifest.webmanifest","iconos/brujula-192.png","iconos/brujula-512.png","iconos/brujula-maskable-512.png","icon.svg","favicon.ico","apple-touch-icon.png","assets/app.94f729c286.js","assets/app.33cb35344d.css","assets/jsqr.41fdad3e08.js","vendor/zxing-3.1.9/zxing-reader.js","vendor/zxing-3.1.9/zxing_reader.wasm"];
const EXTERNOS = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'rumbo-compartido').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Compartir a Ruta App (imagen con QR o enlace desde WhatsApp): se guarda y la app lo lee al abrir */
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method === 'POST' && u.searchParams.get('share') === '1') {
    e.respondWith((async () => {
      try {
        const f = await r.formData(), c = await caches.open('rumbo-compartido');
        const texto = [f.get('title'), f.get('text'), f.get('url')].filter(Boolean).join('\n');
        await c.put('compartido-texto', new Response(texto));
        const img = f.get('imagen'); if (img && img.size) await c.put('compartido-imagen', new Response(img, {headers:{'Content-Type': img.type || 'image/jpeg'}}));
      } catch (_) {}
      return Response.redirect('./?share=1', 303);
    })());
  }
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.includes('/catalogo/')) return; /* catálogo web: siempre desde internet, nunca reemplaza la app */
  if (r.mode === 'navigate' || (u.origin === location.origin && /\/(index\.html)?$/.test(u.pathname))) {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put('index.html', cp)); return res; })
      .catch(() => caches.match('index.html').then(x => x || caches.match('./'))));
    return;
  }
  if (u.origin === location.origin || EXTERNOS.test(r.url)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    })));
  }
});
