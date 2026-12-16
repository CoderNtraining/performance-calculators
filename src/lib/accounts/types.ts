import { BuildPlan } from '@/types/plan';

export type AccountMode = 'mock' | 'supabase';

export interface AccountUser {
  id: string;
  email: string;
}

export interface SavedBuild {
  id: string;
  userId: string;
  name: string;
  plan: BuildPlan;
  createdAt: string;
  updatedAt: string;
}

export interface MailingOptIn {
  id: string;
  userId: string | null;
  shopSlug: string;
  email: string;
  consentText: string;
  unsubscribeToken: string;
  createdAt: string;
  unsubscribedAt: string | null;
}

export interface ShopContactRow {
  email: string;
  shopSlug: string;
  consentedAt: string;
  consentText: string;
  /** test data is a labeled sample. browser is an opt-in stored in this preview. */
  source: 'test data' | 'saved in this browser' | 'supabase';
}

export interface MagicLinkRequest {
  /** mock shows a link on the page. supabase means the provider accepted the request. */
  delivery: 'mock-link' | 'email';
  previewPath: string | null;
}

export type AccountResult<T> = { ok: true; value: T } | { ok: false; error: string };

export interface AccountAdapter {
  mode: AccountMode;
  getSession(): Promise<AccountUser | null>;
  signUpWithPassword(email: string, password: string): Promise<AccountResult<AccountUser>>;
  signInWithPassword(email: string, password: string): Promise<AccountResult<AccountUser>>;
  requestMagicLink(email: string): Promise<AccountResult<MagicLinkRequest>>;
  completeMagicLink(token: string): Promise<AccountResult<AccountUser>>;
  signOut(): Promise<void>;
  listBuilds(): Promise<SavedBuild[]>;
  saveBuild(name: string, plan: BuildPlan): Promise<AccountResult<SavedBuild>>;
  renameBuild(id: string, name: string): Promise<AccountResult<SavedBuild>>;
  deleteBuild(id: string): Promise<AccountResult<null>>;
  getBuild(id: string): Promise<SavedBuild | null>;
  optIn(input: { shopSlug: string; email: string; consentText: string; consentChecked: boolean }): Promise<AccountResult<MailingOptIn>>;
  unsubscribe(token: string): Promise<AccountResult<null>>;
  listShopContacts(shopSlug: string): Promise<ShopContactRow[]>;
  exportShopContactsCsv(shopSlug: string): Promise<string>;
}
