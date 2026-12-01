// =====================================================
//  Service worker de CompraFácil
//  - Siempre intenta bajar la versión más nueva (red primero),
//    así nunca se queda pegada una versión vieja.
//  - Si no hay internet, abre la app con la última copia guardada.
//  - Los datos (Firestore) NO pasan por aquí: Firebase ya guarda su
//    propia copia sin internet.
// =====================================================
const CACHE = 'comprafacil-v20261130';
const ARCHIVOS = [
    './', './index.html', './styles.css', './script.js', './almacen.js', './firebase-config.js',
    './takolandia-logo.png', './manifest.webmanifest',
    './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon-32.png'
];
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/';

self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE)
            .then(c => Promise.all(ARCHIVOS.map(u => c.add(u).catch(() => null))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(claves => Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    // Librerías de Firebase: cada versión es fija, se guardan para abrir sin internet
    if (req.url.startsWith(FIREBASE_SDK)) {
        e.respondWith(
            caches.match(req).then(r => r || fetch(req).then(resp => {
                if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
                return resp;
            }))
        );
        return;
    }

    // Solo archivos de la app (mismo sitio). Todo lo demás pasa directo.
    if (url.origin !== self.location.origin) return;

    e.respondWith(
        fetch(req)
            .then(resp => {
                if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
                return resp;
            })
            .catch(() => caches.match(req, { ignoreSearch: true })
                .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
    );
});
