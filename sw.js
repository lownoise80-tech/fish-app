const CACHE_NAME = 'fs-v5'; // Меняй версию при каждом серьёзном обновлении кода
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './regions.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .catch(err => console.error('Ошибка установки SW:', err))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }

      // Если в кэше нет — пробуем сеть
      return fetch(event.request)
        .then(networkResponse => {
          // Не кэшируем ошибки сети
          if (!networkResponse || networkResponse.status !== 200 || !networkResponse.ok) {
            return networkResponse;
          }

          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });
          return networkResponse;
        })
        .catch(() => {
          // Если и сеть не ответила — отдаём index.html (fallback)
          return caches.match('./index.html');
        });
    })
  );
});
