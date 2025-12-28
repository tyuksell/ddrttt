const CACHE_NAME = "what-to-do-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/style.css",
  "/app.js",
  "/manifest.json",
  "/icons/icon-192x192.png"
];

// Dosyaları Önbelleğe Alma
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

// Önbellekten Sunma
self.addEventListener("fetch", e => {
  e.respondWith(
    caches.match(e.request).then(res => res || fetch(e.request))
  );
});

/* =====================================================
   BİLDİRİM YÖNETİMİ (SERVICE WORKER)
===================================================== */

// Bildirime tıklandığında uygulamayı aç
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/') // Bildirime tıklandığında ana sayfayı açar
  );
});

// Arka planda bildirim geldiğinde göster (Push API desteği için)
self.addEventListener('push', function(event) {
  const data = event.data ? event.data.json() : { title: 'Yeni Görev!', body: 'Yapılacak bir işin var.' };
  
  const options = {
    body: data.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    vibrate: [100, 50, 100] // Titreşim efekti
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});