// Permite instalar la app y abrirla con mala señal.
// La página siempre se pide primero a internet, para que los cambios de cuentas y clases lleguen enseguida.
// Las páginas del manual se guardan al verlas. Si reemplazas una imagen, cambia el número de CACHE.
var PREFIX = "mec-app-";
var CACHE = PREFIX + "v1";

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(["./", "manifest.webmanifest", "img/icon-192.png"]); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function keep(req, res) {
  if (res.ok) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
  }
  return res;
}

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.href.indexOf(self.registration.scope) !== 0) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req, { cache: "no-cache" }).then(function (res) { return keep("./", res); })
        .catch(function () { return caches.match("./"); })
    );
    return;
  }
  if (url.pathname.indexOf("/img/") > -1) {
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (res) { return keep(req, res); }); }));
    return;
  }
  e.respondWith(fetch(req).then(function (res) { return keep(req, res); }).catch(function () { return caches.match(req); }));
});
