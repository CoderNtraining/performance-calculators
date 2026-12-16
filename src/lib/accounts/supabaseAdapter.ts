import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { normalizePlan } from '@/lib/buildState';
import { accountsMode, supabasePublicKey } from '@/lib/accounts/mode';
import { BuildPlan } from '@/types/plan';
import { AccountAdapter, AccountUser, MailingOptIn, SavedBuild, ShopContactRow } from '@/lib/accounts/types';

function client(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = supabasePublicKey();
  if (accountsMode() !== 'supabase' || !url || !key) {
    throw new Error('Supabase accounts are not configured.');
  }
  return createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}

async function sessionUser(supabase: SupabaseClient): Promise<AccountUser | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  return { id: data.user.id, email: data.user.email };
}

function redirectTo(): string {
  if (typeof window === 'undefined') return '/account/';
  return `${window.location.origin}/account/`;
}

export function createSupabaseAdapter(): AccountAdapter {
  const supabase = client();
  return {
    mode: 'supabase',
    async getSession() {
      return sessionUser(supabase);
    },
    async signUpWithPassword(email, password) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: redirectTo() },
      });
      if (error) return { ok: false, error: error.message };
      if (!data.user?.email) return { ok: false, error: 'Check your email to finish creating the account.' };
      return { ok: true, value: { id: data.user.id, email: data.user.email } };
    },
    async signInWithPassword(email, password) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user?.email) return { ok: false, error: error?.message ?? 'Email or password does not match.' };
      return { ok: true, value: { id: data.user.id, email: data.user.email } };
    },
    async requestMagicLink(email) {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo() },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true, value: { delivery: 'email', previewPath: null } };
    },
    async completeMagicLink() {
      const user = await sessionUser(supabase);
      if (!user) return { ok: false, error: 'This sign-in link is invalid or expired.' };
      return { ok: true, value: user };
    },
    async signOut() {
      await supabase.auth.signOut();
    },
    async listBuilds() {
      const { data, error } = await supabase
        .from('saved_builds')
        .select('id, user_id, name, plan, created_at, updated_at')
        .order('updated_at', { ascending: false });
      if (error || !data) return [];
      return data.map((row) => ({
        id: String(row.id),
        userId: String(row.user_id),
        name: String(row.name),
        plan: normalizePlan(row.plan as Partial<BuildPlan>),
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      }));
    },
    async saveBuild(name, plan) {
      const user = await sessionUser(supabase);
      if (!user) return { ok: false, error: 'Sign in to save a build.' };
      const { data, error } = await supabase
        .from('saved_builds')
        .insert({ user_id: user.id, name: name.trim(), plan: normalizePlan(plan) })
        .select('id, user_id, name, plan, created_at, updated_at')
        .single();
      if (error || !data) return { ok: false, error: error?.message ?? 'The build was not saved.' };
      const saved: SavedBuild = {
        id: String(data.id),
        userId: String(data.user_id),
        name: String(data.name),
        plan: normalizePlan(data.plan as Partial<BuildPlan>),
        createdAt: String(data.created_at),
        updatedAt: String(data.updated_at),
      };
      return { ok: true, value: saved };
    },
    async renameBuild(id, name) {
      const { data, error } = await supabase
        .from('saved_builds')
        .update({ name: name.trim() })
        .eq('id', id)
        .select('id, user_id, name, plan, created_at, updated_at')
        .single();
      if (error || !data) return { ok: false, error: error?.message ?? 'That saved build was not found.' };
      return {
        ok: true,
        value: {
          id: String(data.id),
          userId: String(data.user_id),
          name: String(data.name),
          plan: normalizePlan(data.plan as Partial<BuildPlan>),
          createdAt: String(data.created_at),
          updatedAt: String(data.updated_at),
        },
      };
    },
    async deleteBuild(id) {
      const { error } = await supabase.from('saved_builds').delete().eq('id', id);
      if (error) return { ok: false, error: error.message };
      return { ok: true, value: null };
    },
    async getBuild(id) {
      const builds = await this.listBuilds();
      return builds.find((build) => build.id === id) ?? null;
    },
    async optIn(input) {
      if (input.consentChecked !== true) return { ok: false, error: 'The mailing list stays off until the box is checked.' };
      const user = await sessionUser(supabase);
      const { data, error } = await supabase
        .from('mailing_list_optins')
        .insert({
          user_id: user?.id ?? null,
          shop_slug: input.shopSlug,
          email: input.email.trim().toLowerCase(),
          consent_text: input.consentText.trim(),
        })
        .select('id, user_id, shop_slug, email, consent_text, unsubscribe_token, created_at, unsubscribed_at')
        .single();
      if (error || !data) return { ok: false, error: error?.message ?? 'The opt-in was not saved.' };
      const record: MailingOptIn = {
        id: String(data.id),
        userId: data.user_id ? String(data.user_id) : null,
        shopSlug: String(data.shop_slug),
        email: String(data.email),
        consentText: String(data.consent_text),
        unsubscribeToken: String(data.unsubscribe_token),
        createdAt: String(data.created_at),
        unsubscribedAt: data.unsubscribed_at ? String(data.unsubscribed_at) : null,
      };
      return { ok: true, value: record };
    },
    async unsubscribe(token) {
      const { error } = await supabase.rpc('unsubscribe_mailing_list', { token });
      if (error) return { ok: false, error: error.message };
      return { ok: true, value: null };
    },
    async listShopContacts(shopSlug) {
      const { data, error } = await supabase
        .from('mailing_list_optins')
        .select('email, shop_slug, consent_text, created_at, unsubscribed_at')
        .eq('shop_slug', shopSlug)
        .is('unsubscribed_at', null);
      if (error || !data) return [];
      return data.map((row): ShopContactRow => ({
        email: String(row.email),
        shopSlug: String(row.shop_slug),
        consentedAt: String(row.created_at),
        consentText: String(row.consent_text),
        source: 'supabase',
      }));
    },
    async exportShopContactsCsv(shopSlug) {
      const { contactsToCsv } = await import('@/lib/accounts/mockStore');
      return contactsToCsv(await this.listShopContacts(shopSlug));
    },
  };
}
