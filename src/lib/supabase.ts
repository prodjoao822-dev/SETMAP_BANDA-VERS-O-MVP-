import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// IIFE: creates the client only in browser context.
// Returns null during SSR or when env vars are absent.
export const supabase: SupabaseClient | null = (() => {
  if (typeof window === 'undefined') return null;
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !key) return null;
  return createClient(url, key);
})();

export function getSupabase(): SupabaseClient | null {
  return supabase;
}

export const isSupabaseEnabled = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY,
);
