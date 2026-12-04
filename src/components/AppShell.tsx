import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Home, Users, Search, Tags, Wallet, FileText, Send, BarChart3, Settings, Upload, Building2, X, MessageCircle, Phone, HardDriveUpload, Lock, ArrowRight, Smartphone, BellRing } from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { startSync, stopSync } from "@/lib/sync";
import { useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { LockGate, lockApp } from "@/components/LockGate";
import { BottomBar } from "@/components/BottomBar";
import { googleDriveBackup } from "@/lib/gdrive";
import { toast } from "sonner";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { useOfflineStatus } from "@/lib/offline-status";

const menu = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/clients", label: "السادة العملاء", icon: Users },
  { to: "/categories", label: "تصنيفات العملاء", icon: Tags },
  { to: "/search", label: "البحث الشامل", icon: Search },
  { to: "/cashboxes", label: "الصناديق", icon: Wallet },
  { to: "/vouchers", label: "السندات والقيود", icon: FileText },
  { to: "/transfers", label: "الحوالات", icon: Send },
  { to: "/statement", label: "إدارة الحسابات", icon: FileText },
  { to: "/reports", label: "التقارير", icon: BarChart3 },
  { to: "/whatsapp", label: "إشعارات WhatsApp Business", icon: MessageCircle },
  { to: "/notification-relay", label: "ربط تطبيق الإشعارات", icon: BellRing },
  { to: "/devices", label: "الأجهزة والمزامنة", icon: Smartphone },
  { to: "/backup", label: "النسخ الاحتياطي والاستعادة", icon: Upload },
  { to: "/company", label: "إعدادات الشركة", icon: Building2 },
  { to: "/settings", label: "الإعدادات", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const offline = useOfflineStatus();
  const [q, setQ] = useState("");
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => { startSync(); return () => stopSync(); }, []);
  const router = useRouter();
  const isHome = path === "/";
  const company = useAppState((s) => s.company);
  const lockEnabled = useAppState((s) => Boolean(s.settings.passwordEnabled && s.settings.password));

  return (
    <LockGate>
    <div className="min-h-screen bg-background text-foreground pb-28">
      <header className="sticky top-0 z-30 bg-header text-header-foreground shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setOpen(true)}
              aria-label="القائمة"
              className="p-2 rounded-md hover:bg-black/10"
            >
              <Menu className="w-6 h-6" />
            </button>
            {!isHome && (
              <button
                // Opened straight on this screen (no in-app history): go home instead of leaving the app.
                onClick={() => { if (router.history.canGoBack()) router.history.back(); else void router.navigate({ to: "/" }); }}
                aria-label="رجوع"
                className="p-2 rounded-md hover:bg-black/10"
              >
                <ArrowRight className="w-6 h-6" />
              </button>
            )}
          </div>
          <div className="text-center flex-1">
            <h1 className="text-lg font-extrabold tracking-tight">نظام المحاسب المطور</h1>
            <p className="text-[11px] opacity-80">إعداد وتطوير: أسامة الجبلي • الإصدار 1.0</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-brand-dark text-primary flex items-center justify-center font-bold overflow-hidden">
            {company.logo ? (
              <img src={company.logo} alt="شعار" className="w-full h-full object-contain bg-white" />
            ) : (
              <span>$</span>
            )}
          </div>
        </div>
        <div className="bg-destructive text-destructive-foreground text-center text-xs py-1.5 font-semibold">
          {company.name} — نظام محاسبي عربي متكامل
        </div>
        <div className="bg-card/95 px-3 py-2">
          <form
            className="max-w-5xl mx-auto flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void router.navigate({ to: "/search", search: { q } });
            }}
          >
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="بحث بالبيان أو المبلغ أو اسم السيد..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              aria-label="بحث"
            />
          </form>
        </div>
        <OfflineIndicator />
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5">{offline.ready ? children : <p className="text-sm text-muted-foreground" role="status">تحميل بياناتك المحلية…</p>}</main>

      {open && (
        <div className="fixed inset-0 z-50 flex" onClick={() => setOpen(false)}>
          <aside
            className="w-80 max-w-[85vw] bg-card text-card-foreground h-full overflow-y-auto shadow-2xl mr-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-brand-dark text-header-foreground p-6 text-center relative">
              <button
                onClick={() => setOpen(false)}
                className="absolute top-3 left-3 p-1 rounded hover:bg-white/10"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-16 h-16 rounded-full bg-primary mx-auto flex items-center justify-center text-2xl font-black text-primary-foreground overflow-hidden">
                {company.logo ? (
                  <img src={company.logo} alt="شعار" className="w-full h-full object-contain bg-white" />
                ) : (
                  <span>$</span>
                )}
              </div>
              <div className="mt-3 font-bold">نظام المحاسب المطور</div>
              <div className="text-xs opacity-70">أسامة الجبلي</div>
            </div>
            <nav className="p-2">
              {menu.map((m) => {
                const Icon = m.icon;
                const active = path === m.to;
                return (
                  <Link
                    key={m.to}
                    to={m.to}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm",
                      active ? "bg-accent text-accent-foreground font-bold" : "hover:bg-muted",
                    )}
                  >
                    <span>{m.label}</span>
                    <Icon className="w-5 h-5 text-primary" />
                  </Link>
                );
              })}
              <div className="my-2 border-t border-border" />
              <button
                onClick={() => { googleDriveBackup(); setOpen(false); toast.success("تم تنزيل النسخة — اسحبها إلى جوجل درايف"); }}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm hover:bg-muted"
              >
                <span>نسخة احتياطية إلى جوجل درايف</span>
                <HardDriveUpload className="w-5 h-5 text-primary" />
              </button>
              {lockEnabled && (
                <button
                  onClick={() => lockApp()}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm hover:bg-muted"
                >
                  <span>قفل التطبيق</span>
                  <Lock className="w-5 h-5 text-primary" />
                </button>
              )}
              <div className="my-2 border-t border-border" />
              <div className="px-4 pt-2 pb-1 text-[11px] font-bold text-muted-foreground">تواصل معنا</div>
              <a
                href="https://wa.me/967772184441"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm hover:bg-success/15 text-success font-bold"
              >
                <span>واتساب المطور</span>
                <MessageCircle className="w-5 h-5" />
              </a>
              <a
                href="tel:+967772184441"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm hover:bg-primary/15 text-primary font-bold"
              >
                <span>اتصال بالمطور</span>
                <Phone className="w-5 h-5" />
              </a>
            </nav>
          </aside>
        </div>
      )}
      <BottomBar />
    </div>
    </LockGate>
  );
}