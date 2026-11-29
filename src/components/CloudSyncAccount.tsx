import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { Button } from '@/components/ui/button';
import { Cloud, RefreshCw, LogOut } from 'lucide-react';
import { push } from '@/lib/sync';
import { useOfflineStatus } from '@/lib/offline-status';
import { toast } from 'sonner';
export function CloudSyncAccount() {
  const [signedIn, setSignedIn] = useState(false);
  const status = useOfflineStatus();
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);
  const signIn = async (provider: 'google' | 'lovable') => {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) toast.error('تعذّر تسجيل الدخول');
  };
  return <section className="border-b border-border pb-4 mb-4 grid gap-2">
    <h2 className="font-bold text-sm flex items-center gap-2"><Cloud className="w-4 h-4 text-primary" /> المزامنة السحابية</h2>
    <div className="text-xs text-muted-foreground">{signedIn ? 'الحساب متصل' : 'لم يتم ربط حساب المزامنة'} · {status.pending} عملية في الانتظار</div>
    <div className="flex flex-wrap gap-2">
      {signedIn ? <>
        <Button size="sm" disabled={!status.online || status.syncing} onClick={async () => { const ok = await push(); ok ? toast.success('اكتملت المزامنة') : toast.error('لم تكتمل المزامنة؛ بياناتك محفوظة على الجهاز'); }}><RefreshCw className="w-4 h-4 ml-1" /> مزامنة الآن</Button>
        <Button size="sm" variant="outline" disabled={!status.online} onClick={() => void supabase.auth.signOut()}><LogOut className="w-4 h-4 ml-1" /> تسجيل الخروج</Button>
      </> : <>
        <Button size="sm" disabled={!status.online} onClick={() => void signIn('google')}>تسجيل الدخول باستخدام Google</Button>
        <Button size="sm" variant="outline" disabled={!status.online} onClick={() => void signIn('lovable')}>تسجيل الدخول باستخدام Lovable</Button>
      </>}
    </div>
  </section>;
}
