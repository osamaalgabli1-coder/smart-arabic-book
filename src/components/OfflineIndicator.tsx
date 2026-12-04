import { Link } from '@tanstack/react-router';
import { CloudCheck, CloudUpload, WifiOff, LoaderCircle } from 'lucide-react';
import { useOfflineStatus } from '@/lib/offline-status';
export function OfflineIndicator() {
  const s = useOfflineStatus();
  const Icon = !s.online ? WifiOff : s.syncing || s.saving ? LoaderCircle : s.pending ? CloudUpload : CloudCheck;
  return <div className="border-t border-border bg-card text-card-foreground">
    <div className="max-w-5xl mx-auto px-4 py-1.5 flex items-start gap-2 text-[11px]" role="status" aria-live="polite">
      <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${!s.online ? 'text-primary' : 'text-success'}`} />
      <div className="min-w-0 flex-1">
        <span>{!s.ready ? 'تحميل بياناتك المحلية…' : !s.online ? 'دون إنترنت — يمكنك الإضافة والتعديل' : s.saving ? 'جارٍ الحفظ على الجهاز…' : s.syncing ? 'جارٍ مزامنة العمليات…' : s.error ? 'متصل — تعذّر إرسال بعض العمليات' : s.connected && s.lastSync && !s.pending ? `متصل — تمت المزامنة بنجاح (${s.lastSync})` : s.connected ? 'متصل — البيانات محفوظة على الجهاز' : 'متصل — البيانات محفوظة على الجهاز'}</span>
        {s.pending > 0 && <span> · {s.pending} عملية بانتظار المزامنة</span>}
        {s.error && <div className="text-destructive">{s.error}</div>}
        {!s.connected && s.online && s.ready && <Link to="/devices" className="text-primary underline mr-2">ربط المزامنة</Link>}
      </div>
      {s.cacheReady && <span className="text-success shrink-0">جاهز دون إنترنت</span>}
    </div>
  </div>;
}
