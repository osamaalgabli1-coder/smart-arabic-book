import { useSyncExternalStore } from 'react';
export type OfflineStatus = {
  ready: boolean; online: boolean; pending: number; saving: boolean; cacheReady: boolean;
  syncing: boolean; connected: boolean; lastSync: string | null; error: string | null;
};
const initial: OfflineStatus = { ready: false, online: true, pending: 0, saving: false, cacheReady: false, syncing: false, connected: false, lastSync: null, error: null };
let status = initial;
const listeners = new Set<() => void>();
export function updateOfflineStatus(patch: Partial<OfflineStatus>) {
  status = { ...status, ...patch };
  listeners.forEach(fn => fn());
}
export function getOfflineStatus() { return status; }
export function useOfflineStatus() {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => status, () => initial);
}
