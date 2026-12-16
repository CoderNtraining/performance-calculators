import { normalizePlan } from '@/lib/buildState';
import { BuildPlan } from '@/types/plan';
import { AccountResult, AccountUser, MailingOptIn, SavedBuild, ShopContactRow } from '@/lib/accounts/types';

export const MAILING_OPT_IN_DEFAULT_CHECKED = false;

export const MOCK_ACCOUNT_STORAGE_KEY = 'buildiq-account-mock';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAGIC_LINK_MS = 60 * 60 * 1000;

export interface MockUser {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface MockMagicLink {
  token: string;
  email: string;
  expiresAt: string;
}

export interface MockState {
  users: MockUser[];
  magicLinks: MockMagicLink[];
  currentUserId: string | null;
  builds: SavedBuild[];
  optIns: MailingOptIn[];
}

export function emptyMockState(): MockState {
  return { users: [], magicLinks: [], currentUserId: null, builds: [], optIns: [] };
}

export function mailingConsentText(shopName: string): string {
  return `Email me updates from ${shopName}. I can unsubscribe at any time. No message is sent from this preview.`;
}

export async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`buildiq-mock-v1:${password}`));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function cleanEmail(email: string): string {
  return email.trim().toLowerCase();
}

function fail<T>(error: string): AccountResult<T> {
  return { ok: false, error };
}

function userOf(record: MockUser): AccountUser {
  return { id: record.id, email: record.email };
}

export function currentUser(state: MockState): AccountUser | null {
  const record = state.users.find((user) => user.id === state.currentUserId);
  return record ? userOf(record) : null;
}

export async function signUpWithPassword(
  state: MockState,
  email: string,
  password: string,
  now = new Date().toISOString(),
): Promise<{ state: MockState; result: AccountResult<AccountUser> }> {
  const normalized = cleanEmail(email);
  if (!EMAIL_PATTERN.test(normalized)) return { state, result: fail('Enter a valid email.') };
  if (password.length < 8) return { state, result: fail('Use at least 8 characters.') };
  if (state.users.some((user) => user.email === normalized)) {
    return { state, result: fail('An account with that email already exists. Sign in instead.') };
  }
  const record: MockUser = {
    id: crypto.randomUUID(),
    email: normalized,
    passwordHash: await hashPassword(password),
    createdAt: now,
  };
  return {
    state: { ...state, users: [...state.users, record], currentUserId: record.id },
    result: { ok: true, value: userOf(record) },
  };
}

export async function signInWithPassword(
  state: MockState,
  email: string,
  password: string,
): Promise<{ state: MockState; result: AccountResult<AccountUser> }> {
  const normalized = cleanEmail(email);
  const record = state.users.find((user) => user.email === normalized);
  if (!record || !record.passwordHash || record.passwordHash !== await hashPassword(password)) {
    return { state, result: fail('Email or password does not match.') };
  }
  return { state: { ...state, currentUserId: record.id }, result: { ok: true, value: userOf(record) } };
}

export function requestMagicLink(
  state: MockState,
  email: string,
  now = new Date(),
): { state: MockState; result: AccountResult<{ token: string }> } {
  const normalized = cleanEmail(email);
  if (!EMAIL_PATTERN.test(normalized)) return { state, result: fail('Enter a valid email.') };
  const users = state.users.some((user) => user.email === normalized)
    ? state.users
    : [...state.users, {
      id: crypto.randomUUID(),
      email: normalized,
      passwordHash: '',
      createdAt: now.toISOString(),
    }];
  const token = crypto.randomUUID();
  return {
    state: {
      ...state,
      users,
      magicLinks: [...state.magicLinks, { token, email: normalized, expiresAt: new Date(now.getTime() + MAGIC_LINK_MS).toISOString() }],
    },
    result: { ok: true, value: { token } },
  };
}

export function completeMagicLink(
  state: MockState,
  token: string,
  now = new Date(),
): { state: MockState; result: AccountResult<AccountUser> } {
  const link = state.magicLinks.find((item) => item.token === token);
  if (!link || new Date(link.expiresAt).getTime() < now.getTime()) {
    return { state, result: fail('This sign-in link is invalid or expired.') };
  }
  const record = state.users.find((user) => user.email === link.email);
  if (!record) return { state, result: fail('This sign-in link is invalid or expired.') };
  return {
    state: {
      ...state,
      currentUserId: record.id,
      magicLinks: state.magicLinks.filter((item) => item.token !== token),
    },
    result: { ok: true, value: userOf(record) },
  };
}

export function signOut(state: MockState): MockState {
  return { ...state, currentUserId: null };
}

function requireUser(state: MockState): AccountUser | null {
  return currentUser(state);
}

export function listBuilds(state: MockState): SavedBuild[] {
  const user = requireUser(state);
  if (!user) return [];
  return state.builds
    .filter((build) => build.userId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function saveBuild(
  state: MockState,
  name: string,
  plan: BuildPlan,
  now = new Date().toISOString(),
): { state: MockState; result: AccountResult<SavedBuild> } {
  const user = requireUser(state);
  if (!user) return { state, result: fail('Sign in to save a build.') };
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80) return { state, result: fail('Name the build in 80 characters or fewer.') };
  const build: SavedBuild = {
    id: crypto.randomUUID(),
    userId: user.id,
    name: trimmed,
    plan: normalizePlan(plan),
    createdAt: now,
    updatedAt: now,
  };
  return { state: { ...state, builds: [...state.builds, build] }, result: { ok: true, value: build } };
}

export function renameBuild(
  state: MockState,
  id: string,
  name: string,
  now = new Date().toISOString(),
): { state: MockState; result: AccountResult<SavedBuild> } {
  const user = requireUser(state);
  if (!user) return { state, result: fail('Sign in to rename a build.') };
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80) return { state, result: fail('Name the build in 80 characters or fewer.') };
  const existing = state.builds.find((build) => build.id === id && build.userId === user.id);
  if (!existing) return { state, result: fail('That saved build was not found.') };
  const updated = { ...existing, name: trimmed, updatedAt: now };
  return {
    state: { ...state, builds: state.builds.map((build) => (build.id === id ? updated : build)) },
    result: { ok: true, value: updated },
  };
}

export function deleteBuild(state: MockState, id: string): { state: MockState; result: AccountResult<null> } {
  const user = requireUser(state);
  if (!user) return { state, result: fail('Sign in to delete a build.') };
  const existing = state.builds.find((build) => build.id === id && build.userId === user.id);
  if (!existing) return { state, result: fail('That saved build was not found.') };
  return {
    state: { ...state, builds: state.builds.filter((build) => build.id !== id) },
    result: { ok: true, value: null },
  };
}

export function getBuild(state: MockState, id: string): SavedBuild | null {
  const user = requireUser(state);
  if (!user) return null;
  return state.builds.find((build) => build.id === id && build.userId === user.id) ?? null;
}

export function optIn(
  state: MockState,
  input: { shopSlug: string; email: string; consentText: string; consentChecked: boolean },
  now = new Date().toISOString(),
): { state: MockState; result: AccountResult<MailingOptIn> } {
  if (input.consentChecked !== true) {
    return { state, result: fail('The mailing list stays off until the box is checked.') };
  }
  const email = cleanEmail(input.email);
  const shopSlug = input.shopSlug.trim();
  const consentText = input.consentText.trim();
  if (!EMAIL_PATTERN.test(email)) return { state, result: fail('Enter a valid email.') };
  if (!shopSlug) return { state, result: fail('Choose a shop.') };
  if (consentText.length < 12) return { state, result: fail('Consent text is missing.') };
  const record: MailingOptIn = {
    id: crypto.randomUUID(),
    userId: state.currentUserId,
    shopSlug,
    email,
    consentText,
    unsubscribeToken: crypto.randomUUID(),
    createdAt: now,
    unsubscribedAt: null,
  };
  return { state: { ...state, optIns: [...state.optIns, record] }, result: { ok: true, value: record } };
}

export function unsubscribe(state: MockState, token: string, now = new Date().toISOString()): { state: MockState; result: AccountResult<null> } {
  const existing = state.optIns.find((item) => item.unsubscribeToken === token);
  if (!existing) return { state, result: fail('This unsubscribe link was not found.') };
  if (existing.unsubscribedAt) return { state, result: { ok: true, value: null } };
  return {
    state: {
      ...state,
      optIns: state.optIns.map((item) => (item.unsubscribeToken === token ? { ...item, unsubscribedAt: now } : item)),
    },
    result: { ok: true, value: null },
  };
}

export function sampleContacts(shopSlug: string): ShopContactRow[] {
  const samples: Record<string, string> = {
    'rowans-rides': 'test.rowan@example.com',
    'strong-speed-works': 'test.strong@example.com',
  };
  const email = samples[shopSlug];
  if (!email) return [];
  return [{
    email,
    shopSlug,
    consentedAt: '2026-12-16T00:00:00.000Z',
    consentText: 'Test data — not a real subscriber. No email is sent.',
    source: 'test data',
  }];
}

export function shopContacts(state: MockState, shopSlug: string, includeSamples: boolean): ShopContactRow[] {
  const stored = state.optIns
    .filter((item) => item.shopSlug === shopSlug && item.unsubscribedAt === null)
    .map((item): ShopContactRow => ({
      email: item.email,
      shopSlug: item.shopSlug,
      consentedAt: item.createdAt,
      consentText: item.consentText,
      source: 'saved in this browser',
    }));
  return [...(includeSamples ? sampleContacts(shopSlug) : []), ...stored];
}

function csvCell(value: string): string {
  const guarded = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${guarded.replaceAll('"', '""')}"`;
}

export function contactsToCsv(rows: ShopContactRow[]): string {
  const header = ['email', 'shop_slug', 'consented_at', 'consent_text', 'source'];
  const lines = rows.map((row) => [
    row.email,
    row.shopSlug,
    row.consentedAt,
    row.consentText,
    row.source,
  ].map(csvCell).join(','));
  return [header.join(','), ...lines].join('\n');
}

export function exportShopContactsCsv(state: MockState, shopSlug: string, includeSamples: boolean): string {
  return contactsToCsv(shopContacts(state, shopSlug, includeSamples));
}
