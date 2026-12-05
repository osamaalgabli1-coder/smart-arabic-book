import { useEffect, useRef, useState } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { Printer, FileDown, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PRINT_PREVIEW_HASH, clearPrintPreview, usePrintPreview } from '@/lib/print-preview';

export function PrintPreviewHost() {
  const preview = usePrintPreview();
  const router = useRouter();
  const hash = useRouterState({ select: s => s.location.hash });
  const frame = useRef<HTMLIFrameElement>(null);
  // idle → pushing (entry added) → open (hash seen) → closed when the hash leaves.
  const phase = useRef<'idle' | 'pushing' | 'open'>('idle');
  const [busy, setBusy] = useState(false);

  // Opening: add a history entry so the system back button closes the preview.
  useEffect(() => {
    if (!preview || phase.current !== 'idle') return;
    phase.current = 'pushing';
    const loc = router.state.location;
    router.history.push(`${loc.pathname}${loc.searchStr}#${PRINT_PREVIEW_HASH}`);
  }, [preview, router]);
  // Back pressed (hash gone): close the preview.
  useEffect(() => {
    if (hash === PRINT_PREVIEW_HASH) { if (phase.current === 'pushing') phase.current = 'open'; return; }
    if (phase.current === 'open') { phase.current = 'idle'; clearPrintPreview(); }
  }, [hash]);

  // The A4 statement is wider than a phone: shrink it on screen only (print stays A4).
  const fitToScreen = () => {
    const doc = frame.current?.contentDocument;
    const width = frame.current?.clientWidth ?? 0;
    if (!doc || !width) return;
    const content = doc.documentElement.scrollWidth;
    if (content <= width) return;
    const style = doc.createElement('style');
    style.textContent = `@media screen { body { zoom: ${(width / content).toFixed(3)}; } }`;
    doc.head.appendChild(style);
  };

  if (!preview) return null;
  const close = () => {
    if (phase.current === 'open') { router.history.back(); return; }
    phase.current = 'idle'; clearPrintPreview();
  };
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background text-foreground" role="dialog" aria-label={preview.title}>
      <iframe ref={frame} title={preview.title} srcDoc={preview.html} onLoad={fitToScreen} className="flex-1 w-full bg-white border-0" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 bg-header text-header-foreground px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-md">
        <div className="min-w-0 truncate text-sm font-bold">{preview.title}</div>
        <div className="flex shrink-0 gap-1">
          <Button size="sm" variant="secondary" onClick={() => frame.current?.contentWindow?.print()}>
            <Printer className="w-4 h-4 ml-1" /> طباعة
          </Button>
          {preview.download && (
            <Button size="sm" variant="secondary" disabled={busy} onClick={async () => {
              setBusy(true); toast.info('جاري إنشاء PDF...');
              try { await preview.download?.(); toast.success('تم التنزيل'); }
              catch (e) { console.error(e); toast.error('تعذّر إنشاء PDF'); }
              finally { setBusy(false); }
            }}>
              <FileDown className="w-4 h-4 ml-1" /> PDF
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={close} aria-label="إغلاق المعاينة">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
