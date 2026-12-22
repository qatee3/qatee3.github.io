/* قطيع: كاش بسيط للشل كله، فيشتغل التطبيق من غير نت بعد أول فتحة. */
const CACHE = 'qatee3-v208';
/* نسخة واحدة بس من الصفحة (مش نسختين)، والأيقونات الكبيرة بتتحفظ وقت ما تتطلب
   بدل ما تنزل كلها مع أول فتحة، عشان أول فتحة ما تشيلش داتا ومساحة على الفاضي. */
const ASSETS = ['./index.html', './hay.html', './manifest.webmanifest', './favicon-32-v3.png'];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    // ملف حالة التطبيق: من النت على طول، عمره ما يتحفظ في الكاش
    if (request.url.indexOf('status.json') !== -1) {
        event.respondWith(
            fetch(request, { cache: 'no-store' }).catch(() => new Response('', { status: 503, statusText: 'offline' }))
        );
        return;
    }
    const wantsHtml = request.mode === 'navigate' || (request.headers.get('accept') || '').indexOf('text/html') !== -1;
    if (wantsHtml) {
        // الصفحة نفسها: هاتها من النت الأول، والكاش بس لو مفيش نت، عشان التحديث يوصل على طول
        const page = request.url.indexOf('hay.html') !== -1 ? './hay.html' : './index.html';
        event.respondWith(
            fetch(request).then((response) => {
                if (response && response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(page, copy));
                }
                return response;
            }).catch(() => caches.match(page, { ignoreSearch: true }))
        );
        return;
    }
    event.respondWith(
        caches.match(request, { ignoreSearch: true }).then((hit) => {
            if (hit) return hit;
            return fetch(request).then((response) => {
                if (response && response.ok && response.type === 'basic') {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy));
                }
                return response;
            }).catch(() => caches.match('./index.html'));
        })
    );
});
