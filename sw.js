const CACHE_PREFIX = "dukivo-app-shell-";
const CACHE_NAME = CACHE_PREFIX + "v2";
const APP_SHELL_ASSETS = [
    "./index.html",
    "./dukivo.webmanifest",
    "./Dukivo-icon.png.png",
    "./apple-touch-icon.png",
    "./dukivo-icon-192.png",
    "./dukivo-icon-512.png"
];

function getScopedUrl(path) {
    return new URL(path, self.registration.scope).href;
}

self.addEventListener("install", function (event) {
    event.waitUntil((async function () {
        try {
            const cache = await caches.open(CACHE_NAME);
            const requests = APP_SHELL_ASSETS.map(function (asset) {
                return new Request(getScopedUrl(asset));
            });
            await cache.addAll(requests);
        } catch (error) {
            try {
                await caches.delete(CACHE_NAME);
            } catch (cleanupError) {
                console.error("Dukivo service worker could not remove its incomplete cache.", cleanupError);
            }
            console.error("Dukivo service worker installation failed; the application shell was not installed.", error);
            throw error;
        }
    })());
});

self.addEventListener("activate", function (event) {
    event.waitUntil((async function () {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames
            .filter(function (cacheName) {
                return cacheName.startsWith(CACHE_PREFIX) && cacheName !== CACHE_NAME;
            })
            .map(function (cacheName) {
                return caches.delete(cacheName);
            }));
    })());
});

self.addEventListener("fetch", function (event) {
    const request = event.request;
    const requestUrl = new URL(request.url);

    if (request.method !== "GET" || requestUrl.origin !== self.location.origin) {
        return;
    }

    event.respondWith((async function () {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        try {
            return await fetch(request);
        } catch (error) {
            if (request.mode === "navigate") {
                const offlinePage = await cache.match(getScopedUrl("./index.html"));
                if (offlinePage) {
                    return offlinePage;
                }
            }
            throw error;
        }
    })());
});
