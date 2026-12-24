/* قطيع: كاش بسيط للشل كله، فيشتغل التطبيق من غير نت بعد أول فتحة. */
const CACHE = 'qatee3-v270';
/* نسخة واحدة بس من الصفحة (مش نسختين)، والأيقونات الكبيرة بتتحفظ وقت ما تتطلب
   بدل ما تنزل كلها مع أول فتحة، عشان أول فتحة ما تشيلش داتا ومساحة على الفاضي. */
const ASSETS = ['./index.html', './hay.html', './privacy.html', './manifest.webmanifest', './favicon-32-v3.png'];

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
    /* v262: كل تنقّل لصفحة HTML كان بياخد شل التطبيق، فصفحة سياسة الخصوصية كانت بتفتح
       التطبيق نفسه من الكاش (أول دوسة مفيش حاجة بتحصل)، والكاش بتاع index.html كان
       بيتكتب فوقه نص الصفحة التانية. دلوقتي كل صفحة بتتخدم من مكانها. */
    if (wantsHtml) {
        /* v219: الصفحة بتفتح من الكاش على طول، والنت بيحدّثها في الخلفية.
           قبل كده كانت بتستنى النت الأول، فالفتحة كانت بتقعد ثواني على الشبكة البطيئة.
           التحديث نفسه بيوصل زي ما هو: النسخة الجديدة بتتحفظ في الخلفية، وشريط
           «في تحديث جديد» لسه بيظهر من checkUpdate، وأول فتحة بعدها بتاخد الجديدة. */
        const wanted = request.url.split('?')[0].split('#')[0].toLowerCase();
        const page = wanted.endsWith('/privacy.html') ? './privacy.html'
            : wanted.endsWith('/hay.html') ? './hay.html'
            : './index.html';
        const network = fetch(request).then((response) => {
            if (response && response.ok) {
                const copy = response.clone();
                caches.open(CACHE).then((cache) => cache.put(page, copy));
            }
            return response;
        });
        event.respondWith(
            caches.match(page, { ignoreSearch: true }).then((hit) => {
                if (hit) return hit;
                return network.catch(() => new Response('', { status: 503, statusText: 'offline' }));
            })
        );
        event.waitUntil(network.catch(() => {}));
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
