/* My Trades service worker — push notifications only (no caching) */
const SW_VERSION = 'mt-sw-1';

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'My Trades';
  const opts = {
    body: d.body || '',
    tag: d.tag || 'mt-alert',
    renotify: true,
    dir: 'rtl',
    lang: 'ar',
    icon: './icon-192.png',
    badge: './icon-192.png',
    data: { url: d.url || './' },
    vibrate: [90, 60, 90]
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.indexOf(self.location.origin) === 0 && 'focus' in c) {
          if ('navigate' in c) { try { c.navigate(target); } catch (err) {} }
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
