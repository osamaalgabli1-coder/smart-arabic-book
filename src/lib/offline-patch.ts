export type OfflinePatch = { collection: string; id?: string; value?: unknown; deleted?: boolean };
export type OfflineChange = { id: string; changes: OfflinePatch[]; createdAt: number };
const collections = ['clients', 'categories', 'cashboxes', 'vouchers', 'transfers', 'invoices', 'operations'];
export function diffState(before: Record<string, unknown>, after: Record<string, unknown>): OfflinePatch[] {
  const changes: OfflinePatch[] = [];
  for (const collection of collections) {
    const oldRows = (before[collection] ?? []) as { id: string }[];
    const newRows = (after[collection] ?? []) as { id: string }[];
    const oldMap = new Map(oldRows.map(row => [row.id, row]));
    const newMap = new Map(newRows.map(row => [row.id, row]));
    for (const row of newRows) if (JSON.stringify(oldMap.get(row.id)) !== JSON.stringify(row)) changes.push({ collection, id: row.id, value: row });
    for (const row of oldRows) if (!newMap.has(row.id)) changes.push({ collection, id: row.id, deleted: true });
  }
  for (const collection of ['company', 'settings']) {
    const oldValue = (before[collection] ?? {}) as Record<string, unknown>;
    const newValue = (after[collection] ?? {}) as Record<string, unknown>;
    const value: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(oldValue), ...Object.keys(newValue)])) {
      if (JSON.stringify(oldValue[key]) !== JSON.stringify(newValue[key])) value[key] = newValue[key] ?? null;
    }
    if (Object.keys(value).length) changes.push({ collection, value });
  }
  return changes;
}
export function applyPatches<T>(base: T, changes: OfflinePatch[]): T {
  const result = { ...base } as Record<string, unknown>;
  for (const change of changes) {
    if (change.id !== undefined) {
      const rows = ((result[change.collection] ?? []) as { id: string }[]).filter(row => row.id !== change.id);
      if (!change.deleted) rows.push(change.value as { id: string });
      result[change.collection] = rows;
    } else result[change.collection] = { ...(result[change.collection] as object), ...(change.value as object) };
  }
  return result as T;
}
export function overlayPending<T>(remote: T, pending: OfflineChange[]): T {
  return pending.reduce((state, change) => applyPatches(state, change.changes), remote);
}
