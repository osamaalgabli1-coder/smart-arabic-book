import { refuseOfflineWorker } from './pwa-policy';
import { updateOfflineStatus } from './offline-status';
// Only the published application may register the generated app-shell worker.
const pages = ['/', '/clients', '/categories', '/cashboxes', '/vouchers', '/transfers', '/statement', '/reports', '/settings', '/company', '/backup', '/devices', '/notification-relay', '/whatsapp', '/search', '/export', '/customize', '/build-app'];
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
    void prepareOfflinePages(registration);
  }, onRegisterError: () => updateOfflineStatus({ cacheReady: false }) });
}
async function prepareOfflinePages(registration: ServiceWorkerRegistration) {
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
  const cache = await caches.open(`workbox-runtime-${registration.scope}`);
  const current = location.pathname;
  if (!(await cache.match(current))) { try { await cache.add(current); } catch { /* Retry on the next online launch. */ } }
  // Warm every existing screen. Hashed JS/CSS/fonts are already precached by Workbox.
  const results = await Promise.all(pages.map(async path => {
    try {
      const response = await fetch(path, { credentials: 'same-origin' });
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return false;
      await cache.put(path, response.clone()); return true;
    } catch { return Boolean(await cache.match(path)); }
  }));
  updateOfflineStatus({ cacheReady: results.every(Boolean) });
}
