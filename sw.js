const CACHE_NAME = 'pour-calc-v5.0.2-1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './retaining_wall_db.csv',
  './js/main.js',
  './js/models/WallCalculator.js',
  './js/models/SlabCalculator.js',
  './js/models/TruckCalculator.js',
  './js/models/CoordinateParser.js',
  './js/models/RetainingWallDb.js',
  './js/storage/StorageManager.js',
  './js/ui/Toast.js',
  './js/ui/CanvasRenderer.js',
  './js/ui/TableComponent.js',
  './js/utils/EncodingDetector.js',
  './js/controllers/WallController.js',
  './js/controllers/SlabController.js',
  './js/controllers/CsvController.js',
  './js/controllers/WallDbController.js',
  './js/controllers/TruckControllerUI.js'
];

// インストール時にキャッシュを保持（失敗に強い安全設計）
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching all local assets');
      return cache.addAll(ASSETS).catch(err => console.error('Cache addAll error:', err));
    })
  );
  self.skipWaiting();
});

// 有効化時に古いキャッシュを即座に削除
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// フェッチ制御 (キャッシュ優先 ＋ 外部リソース動的キャッシュ戦略)
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      }).catch(() => {
        // オフライン時のフォールバック
        return caches.match('./index.html');
      });
    })
  );
});
