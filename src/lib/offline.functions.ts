import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Json } from '@/integrations/supabase/types';
const patchSchema = z.object({
  collection: z.enum(['clients', 'categories', 'cashboxes', 'vouchers', 'transfers', 'invoices', 'operations', 'company', 'settings']),
  id: z.string().optional(), value: z.unknown().optional(), deleted: z.boolean().optional(),
});
export const syncAccountChange = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ operationId: z.string().min(1).max(200), changes: z.array(patchSchema), seed: z.record(z.unknown()) }).parse(input))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc('apply_account_offline_change', {
      p_operation_id: data.operationId, p_changes: data.changes as Json, p_seed: data.seed as Json,
    });
    if (result.error) throw new Error('تعذّرت المزامنة؛ العمليات محفوظة محلياً وستُعاد المحاولة.');
    return result.data as { data: Record<string, unknown>; version: number };
  });
export const readAccountState = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from('offline_account_states').select('data, version').eq('user_id', context.userId).maybeSingle();
    if (error) throw new Error('تعذّرت قراءة النسخة السحابية');
    return data ? { data: data.data as Record<string, unknown>, version: data.version } : null;
  });
