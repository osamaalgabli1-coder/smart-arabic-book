import { useSyncExternalStore } from 'react';
// In-app statement preview. Opening it adds one history entry (#print-preview),
// so the Android back button closes the preview instead of leaving the app.
export type PrintPreview = { html: string; title: string; download?: () => Promise<void> };
export const PRINT_PREVIEW_HASH = 'print-preview';
let current: PrintPreview | null = null;
const listeners = new Set<() => void>();
function emit() { listeners.forEach(fn => fn()); }
export function showPrintPreview(preview: PrintPreview) { current = preview; emit(); }
export function clearPrintPreview() { current = null; emit(); }
export function usePrintPreview() {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => current, () => null);
}
