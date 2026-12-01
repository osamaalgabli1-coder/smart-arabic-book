import { getState, replaceState, subscribe, initializeStore, type AppState } from '@/lib/store';
import { createWorkspace, requestJoin, getSyncStatus, manageDevice, setMaxDevices, pushOfflineChange, pullSnapshot, type DeviceRow } from '@/lib/sync.functions';
import { readAccountState, syncAccountChange } from '@/lib/offline.functions';
import { supabase } from '@/integrations/supabase/client';
import { bindSyncTarget, clearSyncTarget, flushOfflineWrites, offlineDB, pendingChanges, persistRemoteState } from './offline-db';
import { diffState } from './offline-patch';
import { updateOfflineStatus } from './offline-status';
import { flushRelayQueue } from './relay';
const LKEY = 'muhaseb-sync-v1';
export type SyncLocal = { deviceId: string; deviceName: string; platform: string; code: string; enabled: boolean; version: number };
function detectPlatform(): string {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android'; if (/iPhone|iPad/i.test(ua)) return 'ios';
  if (/Windows/i.test(ua)) return 'windows'; if (/Mac OS/i.test(ua)) return 'mac'; return 'web';
}
function defaults(): SyncLocal {
  const platform = detectPlatform();
  return { deviceId: crypto.randomUUID(), deviceName: platform === 'windows' ? 'جهاز ويندوز' : 'جوال', platform, code: '', enabled: false, version: 0 };
}
let local: SyncLocal | null = null;
export function getLocal(): SyncLocal {
  if (local) return local;
  if (typeof window === 'undefined') return { deviceId: '', deviceName: 'جوال', platform: 'web', code: '', enabled: false, version: 0 };
  try { const raw = localStorage.getItem(LKEY); local = raw ? { ...defaults(), ...JSON.parse(raw) } : defaults(); }
  catch { local = defaults(); }
  const result = local ?? defaults();
  local = result;
  saveLocal(); return result;
}
export function setLocal(patch: Partial<SyncLocal>) { local = { ...getLocal(), ...patch }; saveLocal(); notify(); }
function saveLocal() { if (typeof window !== 'undefined' && local) { try { localStorage.setItem(LKEY, JSON.stringify(local)); } catch { /* Accounting data remains in IndexedDB. */ } } }
export type SyncInfo = { status: 'off' | 'none' | 'pending' | 'approved' | 'rejected' | 'error'; message?: string; lastSync?: string };
let info: SyncInfo = { status: 'off' };
const watchers = new Set<() => void>();
function notify() { watchers.forEach(fn => fn()); }
export function watchSync(cb: () => void) { watchers.add(cb); return () => { watchers.delete(cb); }; }
export function getSyncInfo() { return info; }
function setInfo(next: SyncInfo) { info = next; notify(); }
let applying = false;
let timer: ReturnType<typeof setInterval> | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let cleanup: (() => void) | null = null;
let running: Promise<boolean> | null = null;
let generation = 0;
function applyRemote(data: unknown, acknowledgeId?: string) {
  if (!data || typeof data !== 'object' || !Array.isArray((data as AppState).clients)) return;
  applying = true;
  replaceState(persistRemoteState(data as AppState, acknowledgeId), { silent: true });
  applying = false;
}
async function drain(): Promise<boolean> {
  const epoch = generation;
  await initializeStore(); await flushOfflineWrites();
  if (!navigator.onLine) { updateOfflineStatus({ online: false, syncing: false }); return false; }
  const l = { ...getLocal() };
  const { data: sessionData } = await supabase.auth.getSession();
  const workspace = l.enabled && Boolean(l.code);
  const userId = sessionData.session?.user.id;
  if (!workspace && !userId) { updateOfflineStatus({ connected: false }); setInfo({ status: 'off' }); return false; }
  const target = workspace ? `workspace:${l.code}` : `account:${userId}`;
  if (!await bindSyncTarget(target)) {
    updateOfflineStatus({ error: 'البيانات مرتبطة بحساب أو مكتب آخر؛ عد إلى الربط السابق لمزامنتها دون نقلها لحساب مختلف.', connected: false }); return false;
  }
  updateOfflineStatus({ online: true, syncing: true, connected: true, error: null });
  const db = await offlineDB();
  const bootstrapKey = `bootstrap:${target}`;
  const send = (operationId: string, changes: ReturnType<typeof diffState>, seed: Record<string, unknown>) => workspace
    ? pushOfflineChange({ data: { code: l.code, deviceId: l.deviceId, operationId, changes, seed } })
    : syncAccountChange({ data: { operationId, changes, seed } });
  if (!await db.get('meta', bootstrapKey)) {
    // A fresh device must not overwrite an existing account's company or balances.
    const seed = getState() as unknown as Record<string, unknown>;
    const existing = workspace
      ? await pullSnapshot({ data: { code: l.code, deviceId: l.deviceId } })
      : await readAccountState();
    const remote = existing?.data as Record<string, unknown> | null;
    const bootstrap = diffState({}, seed).filter(change => {
      if (!remote || !Object.keys(remote).length) return true;
      if (!change.id) return !remote[change.collection];
      const rows = (remote[change.collection] ?? []) as { id: string }[];
      return !rows.some(row => row.id === change.id);
    });
    const result = await send(`bootstrap:${l.deviceId}:${target}`, bootstrap, seed);
    if (epoch !== generation) return false;
    applyRemote(result.data); setLocal({ version: result.version });
    await db.put('meta', 'done', bootstrapKey);
  }
  while (navigator.onLine && epoch === generation) {
    await flushOfflineWrites();
    const change = pendingChanges()[0];
    if (!change) break;
    const result = await send(change.id, change.changes, getState() as unknown as Record<string, unknown>);
    if (epoch !== generation) return false;
    applyRemote(result.data, change.id); setLocal({ version: result.version });
    await flushOfflineWrites();
  }
  if (!navigator.onLine || epoch !== generation) return false;
  if (workspace) {
    const result = await pullSnapshot({ data: { code: l.code, deviceId: l.deviceId } });
    if (epoch !== generation) return false;
    if (result.status !== 'approved') { setInfo({ status: result.status as SyncInfo['status'] }); return false; }
    applyRemote(result.data); setLocal({ version: result.version });
  } else {
    const result = await readAccountState();
    if (epoch !== generation) return false;
    if (result) applyRemote(result.data);
  }
  await flushOfflineWrites();
  await flushRelayQueue();
  const lastSync = new Date().toLocaleTimeString('ar');
  updateOfflineStatus({ lastSync, error: null }); setInfo({ status: 'approved', lastSync });
  return true;
}
export async function push(): Promise<boolean> {
  if (running) return running;
  running = drain().catch(() => {
    const offline = !navigator.onLine;
    updateOfflineStatus({ online: !offline, error: offline ? null : 'تعذّرت المزامنة؛ بياناتك محفوظة محلياً وستُعاد المحاولة تلقائياً.' });
    setInfo({ status: 'error', message: offline ? 'دون إنترنت — يمكنك متابعة العمل' : 'تعذّرت المزامنة؛ العمليات في الانتظار' }); return false;
  }).finally(() => { running = null; updateOfflineStatus({ syncing: false }); });
  return running;
}
function schedulePush() {
  if (applying) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { void push(); }, 500);
}
export function startSync() {
  if (typeof window === 'undefined') return;
  stopSync();
  const connection = () => { updateOfflineStatus({ online: navigator.onLine }); if (navigator.onLine) void push(); };
  window.addEventListener('online', connection); window.addEventListener('offline', connection);
  const unsubscribe = subscribe(schedulePush);
  const { data } = supabase.auth.onAuthStateChange(event => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') schedulePush();
  });
  cleanup = () => { window.removeEventListener('online', connection); window.removeEventListener('offline', connection); unsubscribe(); data.subscription.unsubscribe(); };
  timer = setInterval(() => { void push(); }, 10000);
  connection();
}
export function stopSync() {
  generation++;
  if (timer) clearInterval(timer); timer = null;
  if (pushTimer) clearTimeout(pushTimer); pushTimer = null;
  cleanup?.(); cleanup = null;
}
async function allowExplicitTargetChange() {
  if (pendingChanges().length) {
    await push();
    if (pendingChanges().length) throw new Error('زامن العمليات المنتظرة مع الربط الحالي قبل تغيير المكتب.');
  }
  await clearSyncTarget();
}
export async function createOffice(workspaceName: string) {
  await allowExplicitTargetChange();
  const l = getLocal();
  const result = await createWorkspace({ data: { deviceId: l.deviceId, deviceName: l.deviceName, platform: l.platform, workspaceName } });
  setLocal({ code: result.code, enabled: true, version: 0 }); startSync(); await push(); return result;
}
export async function joinOffice(code: string) {
  await allowExplicitTargetChange();
  const l = getLocal(); const normalized = code.trim().toUpperCase();
  const result = await requestJoin({ data: { code: normalized, deviceId: l.deviceId, deviceName: l.deviceName, platform: l.platform } });
  setLocal({ code: normalized, enabled: true, version: 0 }); startSync(); return result;
}
export async function statusOffice() { const l = getLocal(); if (!l.code || !navigator.onLine) return null; return getSyncStatus({ data: { code: l.code, deviceId: l.deviceId } }); }
export async function deviceAction(targetDeviceId: string, action: 'approve' | 'reject' | 'remove') { const l = getLocal(); return manageDevice({ data: { code: l.code, deviceId: l.deviceId, targetDeviceId, action } }); }
export async function changeMaxDevices(maxDevices: number) { const l = getLocal(); return setMaxDevices({ data: { code: l.code, deviceId: l.deviceId, maxDevices } }); }
export async function leaveOffice() { await allowExplicitTargetChange(); stopSync(); setLocal({ code: '', enabled: false, version: 0 }); setInfo({ status: 'off' }); startSync(); }
export type { DeviceRow };
