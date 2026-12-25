// Web Push στον service worker (μέσω importScripts του Workbox, vite.config.ts): η ειδοποίηση που στέλνει ο server (push/)
// την προηγούμενη ημέρα, και το πάτημά της ανοίγει τη σελίδα της ημέρας (στην ανοιχτή καρτέλα, αν υπάρχει).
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
      data: { url: data.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (list) => {
      const tabs = list.filter((c) => new URL(c.url).origin === self.location.origin);
      const open = tabs.find((c) => c.visibilityState === 'visible') || tabs[0];
      if (!open) return self.clients.openWindow(url);
      // Πρώτα μπροστά (επιτρέπεται μόνο αμέσως μετά το πάτημα), μετά στην ημέρα της ειδοποίησης. Αν είναι ήδη εκεί (ή δεν
      // έχει δική της σελίδα), η καρτέλα μένει όπως είναι.
      await open.focus().catch(() => undefined);
      if (url === '/' || new URL(open.url).pathname === url) return undefined;
      // (navigate: μόνο σε καρτέλα που ελέγχει αυτός ο service worker, αλλιώς νέα.)
      return open.navigate(url).catch(() => self.clients.openWindow(url));
    }),
  );
});
