/* Push alerts for Bond Knot. Loaded into the generated service worker with importScripts. */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Bond Knot";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "Someone in your Knot needs you.",
      tag: data.tag || "knot-alert",
      renotify: true,
      requireInteraction: !!data.critical,
      vibrate: data.critical ? [300, 120, 300, 120, 300, 120, 600] : [250, 120, 250],
      icon: "/icon-192-v3.png",
      badge: "/icon-192-v3.png",
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(url).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
