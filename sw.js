// Service Worker: macht die Karte installierbar und offline nutzbar.
// Seite + Hofnamen werden gespeichert, die Karte 1959 beim Ansehen nach und nach.
// Fremde Kartenbilder (OpenStreetMap, Luftbild) werden NICHT gespeichert.
const VERSION = 'v3';
const KERN = `kern-${VERSION}`, KACHELN = 'kacheln-1959-v1';
const DATEIEN = ['./', 'index.html', 'app.js', 'hinweise.html', 'manifest.webmanifest',
  'lib/leaflet/leaflet.css', 'lib/leaflet/leaflet.js', 'data/hoefe.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/qr-link.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(KERN).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(namen => Promise.all(
    namen.filter(n => n !== KERN && n !== KACHELN).map(n => caches.delete(n))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // Karte 1959: einmal geladen, dann aus dem Speicher
  if (url.pathname.includes('/tiles/')) {
    e.respondWith(caches.open(KACHELN).then(async c => {
      const treffer = await c.match(e.request);
      if (treffer) return treffer;
      const antwort = await fetch(e.request);
      if (antwort.ok) c.put(e.request, antwort.clone());
      return antwort;
    }));
    return;
  }

  // Alles andere: erst Netz (damit Updates sofort ankommen), sonst Speicher
  e.respondWith(fetch(e.request).then(antwort => {
    if (antwort.ok) caches.open(KERN).then(c => c.put(e.request, antwort.clone()));
    return antwort;
  }).catch(() => caches.match(e.request, {ignoreSearch: true})
    .then(r => r || caches.match('index.html'))));
});
