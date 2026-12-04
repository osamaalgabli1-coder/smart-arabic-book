import { refuseOfflineWorker } from './pwa-policy';
import { updateOfflineStatus } from './offline-status';
import { OFFLINE_PAGES } from './offline-pages';
// Only the published application may register the generated app-shell worker.
function appWorker(registration: ServiceWorkerRegistration) {
  return [registration.active, registration.waiting, registration.installing].some(worker => worker && new URL(worker.scriptURL).pathname === '/sw.js');
}
export async function registerOfflineApp() {
  if (!('serviceWorker' in navigator)) return;
  const refused = refuseOfflineWorker(import.meta.env.PROD, window.self !== window.top, location.hostname, new URLSearchParams(location.search).get('sw') === 'off');
  if (refused) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter(appWorker).map(registration => registration.unregister()));
    return;
  }
  const { registerSW } = await import('virtual:pwa-register');
  registerSW({ immediate: true, onRegisteredSW: (_url, registration) => {
    if (!registration) return;
    void confirmOfflineReady();
    // Pick up new publishes while the app stays open; the new worker activates itself.
    setInterval(() => { if (navigator.onLine) void registration.update().catch(() => undefined); }, 60 * 60 * 1000);
  }, onRegisterError: () => updateOfflineStatus({ cacheReady: false }) });
}
// "Ready offline" is shown only when the active worker controls this page and
// every screen's shell is really stored on the device.
async function confirmOfflineReady() {
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
  const names = (await caches.keys()).filter(name => name.startsWith('workbox-precache'));
  const caches_ = await Promise.all(names.map(name => caches.open(name)));
  const stored = await Promise.all([...OFFLINE_PAGES, '/offline.html'].map(async path => {
    for (const cache of caches_) if (await cache.match(path, { ignoreSearch: true })) return true;
    return false;
  }));
  updateOfflineStatus({ cacheReady: stored.every(Boolean) });
}
