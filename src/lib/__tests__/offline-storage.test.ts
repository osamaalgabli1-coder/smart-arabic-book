import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteDB } from 'idb';
import type { AppState } from '../store';
const fixture: AppState = { clients: [{ id: 'legacy', name: 'السيد السابق', openingBalance: -250 }], categories: [], cashboxes: [{ id: 'main', name: 'الصندوق', type: 'main', currency: 'YER', openingBalance: 1000 }], vouchers: [], transfers: [], company: { name: 'الشركة' }, settings: { whatsappAutoSend: false } };
beforeEach(async () => {
  vi.resetModules();
  const memory = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value) });
  await deleteDB('muhaseb-offline-v1');
});
describe('Durable offline storage', () => {
  it('migrates old records without clearing balances', async () => {
    const storage = await import('../offline-db');
    const state = await storage.hydrateOfflineState(fixture);
    const db = await storage.offlineDB();
    expect((await db.get('state', 'current'))?.clients[0]?.openingBalance).toBe(-250);
    expect(state.cashboxes[0]?.openingBalance).toBe(1000);
    db.close();
  });
  it('commits an offline voucher and its queue entry together and restores them on reopening', async () => {
    const storage = await import('../offline-db');
    await storage.hydrateOfflineState(fixture);
    const voucher = { id: 'offline-voucher', number: '0001', clientId: 'legacy', date: '2026-12-01', amount: 75, currency: 'YER' as const, type: 'debit' as const, description: 'عملية دون إنترنت' };
    storage.persistLocalChange({ ...fixture, vouchers: [voucher] }, [{ collection: 'vouchers', id: voucher.id, value: voucher }]);
    await storage.flushOfflineWrites();
    const db = await storage.offlineDB();
    expect((await db.get('state', 'current'))?.vouchers[0]?.amount).toBe(75);
    expect(await db.count('outbox')).toBe(1);
    // A stale snapshot must never hide a durable, still-unsent operation.
    await db.put('state', fixture, 'current');
    db.close(); vi.resetModules();
    const reopened = await import('../offline-db');
    const state = await reopened.hydrateOfflineState(fixture);
    expect(state.vouchers[0]?.id).toBe('offline-voucher');
    expect(reopened.pendingChanges()).toHaveLength(1);
    (await reopened.offlineDB()).close();
  });
  it('keeps a second unsent voucher after acknowledging the first', async () => {
    const storage = await import('../offline-db');
    await storage.hydrateOfflineState(fixture);
    const a = { id: 'a', number: '0001', date: '2026-12-01', amount: 10, currency: 'YER' as const, type: 'debit' as const, description: 'أ' };
    const b = { ...a, id: 'b', number: '0002', amount: 20 };
    storage.persistLocalChange({ ...fixture, vouchers: [a] }, [{ collection: 'vouchers', id: 'a', value: a }]);
    storage.persistLocalChange({ ...fixture, vouchers: [a,b] }, [{ collection: 'vouchers', id: 'b', value: b }]);
    await storage.flushOfflineWrites();
    const first = storage.pendingChanges()[0]; if (!first) throw new Error('Queue missing');
    const merged = storage.persistRemoteState({ ...fixture, vouchers: [a] }, first.id);
    await storage.flushOfflineWrites();
    expect(merged.vouchers.map(v => v.amount)).toEqual([10,20]);
    const db = await storage.offlineDB(); expect(await db.count('outbox')).toBe(1); db.close();
  });
});
