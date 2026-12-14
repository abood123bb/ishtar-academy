import { createClient } from '@supabase/supabase-js';

// Browser-safe credentials only. Publishable keys are designed for client apps;
// every exposed table must still be protected by correctly tested RLS policies.
const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isBackendConfigured = Boolean(url && publishableKey);
export const supabase = isBackendConfigured
  ? createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function requireBackend() {
  if (!supabase) {
    throw new Error('اتصال قاعدة البيانات غير مضبوط. تحقق من إعدادات VITE_SUPABASE_URL ومفتاح النشر.');
  }
  return supabase;
}
