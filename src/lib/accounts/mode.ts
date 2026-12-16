/** Supabase is used only when this is exactly "supabase" and both public env vars are present at build time. */
export const ACCOUNTS_ENV = 'NEXT_PUBLIC_ACCOUNTS';
export const SUPABASE_URL_ENV = 'NEXT_PUBLIC_SUPABASE_URL';
export const SUPABASE_PUBLISHABLE_KEY_ENV = 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY';
export const SUPABASE_ANON_KEY_ENV = 'NEXT_PUBLIC_SUPABASE_ANON_KEY';

export function supabasePublicKey(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

/** Default is the in-browser mock. Missing Supabase env vars stay on the mock. */
export function accountsMode(): 'mock' | 'supabase' {
  if (process.env.NEXT_PUBLIC_ACCOUNTS !== 'supabase') return 'mock';
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !supabasePublicKey()) return 'mock';
  return 'supabase';
}
