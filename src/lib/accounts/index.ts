import { createBrowserMockAdapter } from '@/lib/accounts/mockAdapter';
import { accountsMode } from '@/lib/accounts/mode';
import { AccountAdapter } from '@/lib/accounts/types';

export async function loadAccountAdapter(): Promise<AccountAdapter> {
  if (accountsMode() === 'supabase') {
    const { createSupabaseAdapter } = await import('@/lib/accounts/supabaseAdapter');
    return createSupabaseAdapter();
  }
  return createBrowserMockAdapter();
}
