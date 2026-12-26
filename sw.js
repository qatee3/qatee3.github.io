/* قطيع — مفتاح إطفاء للـservice worker القديم.
   النسخة القديمة كانت بتخدم التطبيق من الكاش، فلازم تتشال قبل ما الصفحة الجديدة تظهر.
   الملف ده بيمسح كل الكاشات، بيلغي تسجيل نفسه، وبيرجع الصفحة تحمّل من النت مباشرة.
   مفيش أي اعتراض لطلبات هنا، فالصفحة العادية (البوابة) بتشتغل عادي بعد كده. */
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        try {
            const keys = await caches.keys();
            await Promise.all(keys.map((key) => caches.delete(key)));
        } catch (err) {}
        try { await self.registration.unregister(); } catch (err) {}
        try {
            const list = await self.clients.matchAll({ type: 'window' });
            for (const client of list) {
                try { client.navigate(client.url); } catch (err) {}
            }
        } catch (err) {}
    })());
});
