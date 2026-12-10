/* fluently · 轻量离线缓存
   策略：network-first。永远优先取线上最新版本，只有断网时才回退到缓存，
   避免「改了代码但页面还是旧的」。跨域请求（云 SDK CDN）完全不拦截。 */
/* 改动任何静态资源后请把版本号 +1，activate 时才会清掉旧的预缓存。 */
var CACHE = "fluently-v4";
var ASSETS = [
  "./", "./index.html", "./styles.css", "./app.js",
  "./data.js", "./config.js", "./icon.svg", "./manifest.webmanifest"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .catch(function () { /* 单个资源缺失不影响安装 */ })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;   // 不碰 CDN / 云端请求

  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match("./index.html");
      });
    })
  );
});
