import { openDB, type DBSchema } from 'idb';
import { applyPatches, overlayPending, type OfflineChange, type OfflinePatch } from './offline-patch';
import { updateOfflineStatus } from './offline-status';
import type { AppState } from './store';
interface OfflineDatabase extends DBSchema {
  state: { key: string; value: AppState };
  outbox: { key: string; value: OfflineChange };
  meta: { key: string; value: string };
  relay: { key: string; value: { eventId: string; ownerId: string; payload: unknown } };
}
const JOURNAL = 'muhaseb-offline-journal-v1';
let database: ReturnType<typeof openDB<OfflineDatabase>> | null = null;
let pending: OfflineChange[] = [];
let writes: Promise<void> = Promise.resolve();
let writeCount = 0;
let storageFailure = false;
export function offlineDB() {
  if (!database) database = openDB<OfflineDatabase>('muhaseb-offline-v1', 1, {
    upgrade(db) { db.createObjectStore('state'); db.createObjectStore('outbox', { keyPath: 'id' }); db.createObjectStore('meta'); db.createObjectStore('relay', { keyPath: 'eventId' }); },
  });
  return database;
}
function journal(): OfflineChange[] {
  try { return JSON.parse(localStorage.getItem(JOURNAL) ?? '[]'); } catch { return []; }
}
function setJournal(changes: OfflineChange[]) {
  try { localStorage.setItem(JOURNAL, JSON.stringify(changes)); } catch { /* IndexedDB remains the durable store. */ }
}
function schedule(work: () => Promise<void>): Promise<void> {
  writeCount++; updateOfflineStatus({ saving: true });
  const task = writes.then(work);
  writes = task.then(() => { storageFailure = false; }).catch(() => { storageFailure = true; updateOfflineStatus({ error: 'تعذّر الحفظ المحلي؛ لا تغلق التطبيق قبل تنزيل نسخة احتياطية.' }); }).finally(() => {
    writeCount--; updateOfflineStatus({ saving: writeCount > 0, pending: pending.length });
  });
  return task;
}
export async function hydrateOfflineState(legacy: AppState): Promise<AppState> {
  const db = await offlineDB();
  const saved = await db.get('state', 'current');
  pending = (await db.getAll('outbox')).sort((a, b) => a.createdAt - b.createdAt);
  // Recover unsent records even if another tab persisted an older cloud view.
  let state = overlayPending(saved ?? legacy, pending);
  const emergency = journal();
  const tx = db.transaction(['state', 'outbox'], 'readwrite');
  for (const change of emergency) {
    // The journal is cleared only after state + outbox commit together.
    if (!pending.some(item => item.id === change.id)) {
      state = applyPatches(state, change.changes);
      pending.push(change); await tx.objectStore('outbox').put(change);
    }
  }
  await tx.objectStore('state').put(state, 'current'); await tx.done;
  setJournal([]);
  updateOfflineStatus({ ready: true, pending: pending.length, error: null });
  return state;
}
export function persistLocalChange(state: AppState, changes: OfflinePatch[]) {
  if (!changes.length) return;
  const change: OfflineChange = { id: crypto.randomUUID(), changes, createdAt: Math.max(Date.now(), (pending.at(-1)?.createdAt ?? 0) + 1) };
  pending.push(change); setJournal([...journal(), change]);
  const batch = [...pending];
  updateOfflineStatus({ pending: pending.length });
  void schedule(async () => {
    const db = await offlineDB(); const tx = db.transaction(['state', 'outbox'], 'readwrite');
    await tx.objectStore('state').put(state, 'current');
    for (const item of batch) await tx.objectStore('outbox').put(item);
    await tx.done;
    const savedIds = new Set(batch.map(item => item.id));
    setJournal(journal().filter(item => !savedIds.has(item.id)));
  }).catch(() => undefined);
}
export function pendingChanges() { return [...pending]; }
export async function flushOfflineWrites() { await writes; if (storageFailure || journal().length) throw new Error('الحفظ المحلي لم يكتمل'); }
export function persistRemoteState(remote: AppState, acknowledgeId?: string): AppState {
  if (acknowledgeId) pending = pending.filter(change => change.id !== acknowledgeId);
  const state = overlayPending(remote, pending);
  void schedule(async () => {
    const db = await offlineDB(); const tx = db.transaction(['state', 'outbox'], 'readwrite');
    if (acknowledgeId) await tx.objectStore('outbox').delete(acknowledgeId);
    await tx.objectStore('state').put(state, 'current'); await tx.done;
  }).catch(() => undefined);
  return state;
}
export async function bindSyncTarget(target: string): Promise<boolean> {
  const db = await offlineDB(); const existing = await db.get('meta', 'syncTarget');
  if (existing && existing !== target) return false;
  if (!existing) await db.put('meta', target, 'syncTarget');
  return true;
}
export async function clearSyncTarget() { const db = await offlineDB(); await db.delete('meta', 'syncTarget'); }
