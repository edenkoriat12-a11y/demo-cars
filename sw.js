// הדף נשמר בטלפון ונפתח מיד. גרסה חדשה יורדת ברקע ומופיעה בפתיחה הבאה. נתונים מהשרת אף פעם לא נשמרים כאן.
var C = 'dc-shell-1';
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(C).then(function (c) { return c.add(new Request('./', { cache: 'reload' })); }).catch(function () {})); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('dc-shell-') === 0 && x !== C; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate' || e.request.url.indexOf(self.registration.scope) !== 0) return;
  var net = fetch('./', { cache: 'no-cache' }).then(function (r) { if (!r.ok) return r; var k = r.clone(); return caches.open(C).then(function (c) { return c.put('./', k); }).then(function () { return r; }); });
  e.respondWith(caches.open(C).then(function (c) { return c.match('./'); }).then(function (hit) { return hit || net; })); e.waitUntil(net.catch(function () {}));
});
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'רכבי הדגמות ארצי', {
    body: d.body || '', icon: "icon-192.png", badge: "icon-192.png", dir: 'rtl', lang: 'he', tag: d.tag || undefined, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (cs[i].url.indexOf(self.registration.scope) === 0 && 'focus' in cs[i]) return cs[i].focus();
    return self.clients.openWindow(url);
  }));
});
