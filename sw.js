// הדף נשמר בטלפון ונפתח מיד. גרסה חדשה יורדת ברקע, והדף עצמו מתרענן אליה (UP ב-shell.html). נתונים מהשרת אף פעם לא נשמרים כאן.
var C = 'dc-shell-2', OLD = 'dc-shell-1';
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(C).then(function (c) { return c.add(new Request('./', { cache: 'reload' })); }).catch(function () {})); });
// מעבר חד פעמי: טלפון עם הדף הישן, שלא יודע להתרענן לבד, מקבל את החדש כבר בפתיחה הזאת. אם ההורדה נכשלה, נשאר הדף הישן
self.addEventListener('activate', function (e) { e.waitUntil((async function () {
  var c = await caches.open(C), ok = await c.match('./'), k = await caches.keys(), was = k.indexOf(OLD) > -1, prev = was && !ok ? await (await caches.open(OLD)).match('./') : null;
  if (prev) await c.put('./', prev);
  await Promise.all(k.filter(function (x) { return x.indexOf('dc-shell-') === 0 && x !== C; }).map(function (x) { return caches.delete(x); }));
  await self.clients.claim();
  if (was && ok) { var w = await self.clients.matchAll({ type: 'window' }); w.forEach(function (x) { x.navigate(x.url).catch(function () {}); }); }   // בלי await: הרענון מחכה לסוף ההפעלה, וההמתנה לו תוקעת את הדף
})()); });
self.addEventListener('fetch', function (e) {
  // תמונות הרכבים: יורדות פעם אחת ונשארות בטלפון
  if (e.request.method === 'GET' && e.request.url.indexOf(self.registration.scope + 'cars/') === 0) return e.respondWith(caches.open('dc-cars').then(function (c) { return c.match(e.request).then(function (h) { return h || fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()).catch(function () {}); return r; }); }); }));
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate' || e.request.url.indexOf(self.registration.scope) !== 0) return;
  // dc-next קיים רק במכשיר של המנהל הראשי: מקבל את next.html, ואם אין כזה את הדף הרגיל
  var get = function (u) { return fetch(u, { cache: 'no-cache' }); }, net = caches.has('dc-next').then(function (n) { return n ? get('./next.html').then(function (r) { return r.ok ? r : get('./'); }) : get('./'); }).then(function (r) { if (!r.ok) return r; var k = r.clone(); return caches.open(C).then(function (c) { return c.put('./', k); }).then(function () { return r; }); });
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
    for (var i = 0; i < cs.length; i++) if (cs[i].url.indexOf(self.registration.scope) === 0 && 'focus' in cs[i]) { if (url.indexOf('#') > -1) cs[i].postMessage({ go: url.split('#')[1] }); return cs[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
