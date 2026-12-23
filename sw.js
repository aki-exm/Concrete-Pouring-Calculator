const CACHE_PREFIX = 'pour-calc-';
const CACHE_NAME = 'pour-calc-v5.5.3';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './retaining_wall_db.csv',
  './js/main.js',
  './js/models/VolumeUtils.js',
  './js/models/WallCalculator.js',
  './js/models/SlabCalculator.js',
  './js/models/TruckCalculator.js',
  './js/models/CoordinateParser.js',
  './js/models/RetainingWallDb.js',
  './js/models/AggregateCalculator.js',
  './js/storage/StorageManager.js',
  './js/ui/Toast.js',
  './js/ui/CanvasRenderer.js',
  './js/ui/TableComponent.js',
  './js/ui/SettingsModalHelper.js',
  './js/utils/EncodingDetector.js',
  './js/utils/CsvUtils.js',
  './js/controllers/WallController.js',
  './js/controllers/SlabController.js',
  './js/controllers/CsvController.js',
  './js/controllers/WallDbController.js',
  './js/controllers/TruckControllerUI.js',
  './js/controllers/SummaryHistoryController.js'
];

// インストール時にHTTPキャッシュをバイパスして最新アセットを取得・保存
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching fresh local assets:', CACHE_NAME);
      return Promise.all(
        ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((response) => {
              if (response && response.ok) {
                return cache.put(url, response);
              }
            })
            .catch((err) => console.error('Cache fetch error:', url, err))
        )
      );
    })
  );
});

// アプリ側の「更新」ボタン押下時に待機中の新Service Workerを即時有効化
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 有効化時に古いキャッシュを即座に削除
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// フェッチ制御 (同一オリジンはネットワーク優先＋オフライン時キャッシュフォールバック)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request.url, { cache: 'no-cache' })
        .then((response) => {
          if (response && response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) return cachedResponse;
            if (event.request.mode === 'navigate') {
              return caches.match('./index.html');
            }
          });
        })
    );
    return;
  }

  // 外部リソース（フォント等）はキャッシュ優先＋動的キャッシュ（オフライン失敗時は安全に空応答）
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200) {
            return response;
          }
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return response;
        })
        .catch(() => new Response('', { status: 504, statusText: 'Offline' }));
    })
  );
});
