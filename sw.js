/* Rumbo: funciona sin internet.
   2.182: la app se abre SIEMPRE desde la copia del teléfono (al instante, aunque la señal sea mala o una red wifi muestre su
   propia página). Cada versión se descarga completa y aparte: si falta un archivo o llega una respuesta con error, no se instala
   y sigue la anterior. La versión nueva se usa al volver a abrir.
   Librerías y letras externas se guardan la primera vez y luego se usan desde el teléfono. */
const CACHE = 'rumbo-923f210b50';
const BASE = ["./","index.html","manifest.webmanifest","iconos/brujula-192.png","iconos/brujula-512.png","iconos/brujula-maskable-512.png","icon.svg","favicon.ico","apple-touch-icon.png","assets/app.2c73f2a8ba.js","assets/app.5e36d0a4f0.css","assets/jsqr.41fdad3e08.js","assets/gsap.ef2da72212.js","vendor/xlsx-0.18.5/xlsx.full.min.js","vendor/zxing-3.1.9/zxing-reader.js","vendor/zxing-3.1.9/zxing_reader.wasm"];
const EXTERNOS = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => /^(\.\/)?(assets|vendor)\//.test(u) ? u : new Request(u, { cache: 'reload' }))   /* assets y vendor llevan su versión en el nombre: no se descargan dos veces */
   )).then(() => self.skipWaiting()));
});
/* 2.188: los datos de la empresa ya no van en el código. Antes de borrar la versión anterior se deja aparte su archivo,
   solo si los traía, para que la app los copie al teléfono al abrir (06c) y lo borre. */
async function guardarPrevia() {
  if (await caches.has('rumbo-previa')) return;
  for (const k of (await caches.keys()).filter(k => k !== CACHE && /^rumbo-[0-9a-f]/.test(k))) {
    const c = await caches.open(k);
    for (const r of (await c.keys()).filter(r => /\/assets\/app\.[0-9a-f]+\.js$/.test(r.url))) {
      const t = await (await c.match(r)).text();
      if (t.includes('const LP_CT = [[')) { await (await caches.open('rumbo-previa')).put('app-anterior', new Response(t)); return; }
    }
  }
}
self.addEventListener('activate', e => {
  e.waitUntil(guardarPrevia().catch(() => {}).then(() => caches.keys()).then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'rumbo-compartido' && k !== 'rumbo-previa').map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
  if (u.origin === location.origin && /\/(index\.html)?$/.test(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match('index.html')).then(hit => hit || fetch(r)));
    return;
  }
  if (u.origin === location.origin || EXTERNOS.test(r.url)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    })));
  }
});
