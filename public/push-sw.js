// Web Push στον service worker (μέσω importScripts του Workbox, vite.config.ts): η ειδοποίηση που στέλνει ο server (push/)
// στις 20:00, και το πάτημά της ανοίγει την εφαρμογή (ή φέρνει μπροστά την ανοιχτή καρτέλα).
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'Ακόλουθος', body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Ακόλουθος', {
      body: data.body || '',
      icon: '/icon-192.png',
      tag: data.tag || 'akolouthos',
      lang: 'el',
      data: { url: '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).origin === self.location.origin);
      return open ? open.focus() : self.clients.openWindow(url);
    }),
  );
});
