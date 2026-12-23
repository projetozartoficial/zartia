// ZART IA — deixa o site instalável. Guarda só os arquivos do próprio site (rede primeiro).
// Conversas, imagens e pedidos à IA nunca passam por este cache.
const VERSAO = 'zart-ia-v10';
const ARQUIVOS = ['./', 'index.html', 'privacidade.html', 'termos.html', 'reembolso.html', 'manifest.json',
  'assets/css/app.css', 'assets/css/legal.css', 'assets/js/consent.js', 'assets/js/app.js', 'assets/js/ia.js',
  'assets/js/desenho.js', 'assets/js/estudos.js', 'assets/js/arquivos.js', 'assets/js/blocos.js', 'visualizar.html',
  'vendor/jszip.min.js', 'vendor/pptxgen.min.js', 'assets/js/texto.js', 'assets/js/armazenamento.js', 'assets/js/config.js',
  'assets/fontes/gabarito.woff2', 'assets/fontes/atkinson.woff2', 'assets/img/zart-logo.png', 'assets/img/favicon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zart-ia-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
