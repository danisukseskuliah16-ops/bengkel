// Simple installability service worker: never caches authenticated responses or private evidence files...
self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') {
        return;
    }
    const url = new URL(event.request.url);
    if (url.pathname.includes('/evidences/') || url.pathname.includes('/signatures/')) {
        return;
    }
    event.respondWith(
        fetch(event.request).catch(
            () =>
                new Response(
                    '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Luring | E-Bengkel</title></head><body style="font-family:sans-serif;padding:2rem;background:#f4f6f9;color:#0f1b2d"><h1>Tidak ada koneksi internet</h1><p>Sambungkan kembali perangkat ke internet lalu muat ulang halaman E-Bengkel.</p></body></html>',
                    {
                        status: 503,
                        headers: { 'Content-Type': 'text/html; charset=utf-8' },
                    },
                ),
        ),
    );
});
