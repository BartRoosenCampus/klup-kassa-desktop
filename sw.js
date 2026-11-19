"use strict";

// Verhoog dit versienummer bij elke nieuwe deploy (v2, v3, ...)
const CACHE_NAME = 'kassa-pwa-v2';
const urlsToCache = [
    './index.html',
    './css/style.css',
    './js/script.js',
    './json/producten.json',
    './img/logo.png'
];

// Installatie: sla bestanden op in de cache
self.addEventListener('install', event => {
    // Nieuwe versie meteen activeren, zonder te wachten tot alle tabbladen gesloten zijn
    self.skipWaiting();

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                // cache: 'reload' zorgt dat de bestanden vers van de server komen
                // en niet uit de gewone browsercache
                return cache.addAll(urlsToCache.map(url => new Request(url, { cache: 'reload' })));
            })
    );
});

// Ophalen van gecachete bestanden wanneer offline
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Retourneer cache als deze beschikbaar is, anders haal op via netwerk
                return response || fetch(event.request);
            })
    );
});

// Activering: oude caches opruimen en meteen de open pagina's overnemen
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});
