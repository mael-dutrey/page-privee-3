// garde les deux pages pour les ouvrir sans réseau ; version essai-39a0b2fd4bd1
// Tous les sites de mael-dutrey.github.io partagent les caches : on n'efface que ceux du préfixe "essai-".
var PREFIXE = "essai-";
var V = "essai-39a0b2fd4bd1";
var COQUILLE = ["./","index.html","manifest.json","icone-180.png","icone-512.png","papi/icone-180.png","mamie/icone-180.png"];
var TOUS = ["./","index.html","manifest.json","icone-180.png","icone-512.png","papi/icone-180.png","mamie/icone-180.png","papi/p0.bin","papi/p1.bin","papi/p2.bin","papi/p3.bin","papi/p4.bin","mamie/p0.bin","mamie/p1.bin","mamie/p2.bin","mamie/p3.bin","mamie/p4.bin"];
function remplir(c) {
  // ce qui manque est rapatrié un à un, sans tout recharger
  return TOUS.reduce(function (p, u) {
    return p.then(function () { return c.match(u).then(function (r) { return r || c.add(u).catch(function () {}); }); });
  }, Promise.resolve());
}
self.addEventListener('install', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    // première installation : la page d'entrée range elle-même les morceaux en les ouvrant ;
    // mise à jour : tout est rapatrié d'avance, pour que la nouvelle version s'ouvre aussi sans réseau
    var maj = cles.some(function (k) { return k.indexOf(PREFIXE) === 0 && k !== V; });
    return caches.open(V).then(function (c) { return c.addAll(COQUILLE).then(function () { return maj ? remplir(c) : null; }); });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k.indexOf(PREFIXE) === 0 && k !== V; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// la page ouverte demande, une fois installée, que l'autre page soit gardée elle aussi
self.addEventListener('message', function (e) {
  if (e.data === 'remplir') e.waitUntil(caches.open(V).then(remplir));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(caches.open(V).then(function (c) {
    var cle = e.request.mode === 'navigate' ? 'index.html' : e.request;
    return c.match(cle, { ignoreSearch: true }).then(function (r) {
      return r || fetch(e.request).then(function (rep) {
        if (rep.ok && e.request.mode !== 'navigate') c.put(e.request, rep.clone());
        return rep;
      });
    });
  }).catch(function () { return fetch(e.request); }));
});
