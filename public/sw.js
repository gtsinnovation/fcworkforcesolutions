// Minimal service worker: makes the app installable on Android/Chrome without
// caching anything, so every visit still loads the live app.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Network passthrough — no offline cache, no stale pages.
});
