import { describe, it, expect } from 'vitest';
import { applyPatches, diffState, overlayPending } from '../offline-patch';
import { refuseOfflineWorker } from '../pwa-policy';
const before = { clients: [{ id: 'old', name: 'السيد السابق' }], vouchers: [], cashboxes: [{ id: 'main', openingBalance: 123 }], company: { name: 'الشركة' }, settings: {} };
describe('Offline accounting preservation', () => {
  it('preserves existing clients and cashbox balance when adding offline', () => {
    const next = { ...before, clients: [...before.clients, { id: 'new', name: 'السيد الجديد' }] };
    const merged = applyPatches(before, diffState(before, next));
    expect(merged.clients).toHaveLength(2); expect(merged.cashboxes[0]?.openingBalance).toBe(123);
  });
  it('replaying the same voucher never duplicates it', () => {
    const patch = [{ collection: 'vouchers', id: 'v1', value: { id: 'v1', amount: 450, currency: 'YER' } }];
    const result = applyPatches(applyPatches(before, patch), patch);
    expect(result.vouchers).toHaveLength(1); expect(result.vouchers).toEqual([{ id: 'v1', amount: 450, currency: 'YER' }]);
  });
  it('keeps unsent local edits when new server data arrives', () => {
    const remote = { ...before, clients: [...before.clients, { id: 'remote', name: 'سيد جهاز آخر' }] };
    const merged = overlayPending(remote, [{ id: 'op1', createdAt: 1, changes: [{ collection: 'clients', id: 'local', value: { id: 'local', name: 'سيد دون إنترنت' } }] }]);
    expect(merged.clients.map(c => c.id)).toEqual(['old', 'remote', 'local']);
  });
  it('replays offline deletes without deleting unrelated operations', () => {
    const merged = applyPatches({ vouchers: [{ id: 'a', amount: 1 }, { id: 'b', amount: 2 }] }, [{ collection: 'vouchers', id: 'a', deleted: true }]);
    expect(merged.vouchers).toEqual([{ id: 'b', amount: 2 }]);
  });
});
describe('PWA preview safety', () => {
  it('refuses all preview and dev contexts', () => {
    expect(refuseOfflineWorker(false, false, 'localhost', false)).toBe(true);
    for (const host of ['id-preview--abc.lovable.app', 'preview-v2--abc.gpt-eng.com', 'project--abc-dev.lovable.app', 'app.lovableproject.com', 'beta.lovable.dev']) expect(refuseOfflineWorker(true, false, host, false)).toBe(true);
    expect(refuseOfflineWorker(true, true, 'smart-arabic-book.lovable.app', false)).toBe(true);
    expect(refuseOfflineWorker(true, false, 'smart-arabic-book.lovable.app', true)).toBe(true);
  });
  it('allows the published app and ordinary custom domains', () => {
    expect(refuseOfflineWorker(true, false, 'smart-arabic-book.lovable.app', false)).toBe(false);
    expect(refuseOfflineWorker(true, false, 'preview-v2--shop.example.com', false)).toBe(false);
  });
});
