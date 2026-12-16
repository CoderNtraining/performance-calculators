import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAN } from '@/lib/buildState';
import { accountsMode } from '@/lib/accounts/mode';
import { createMockAdapter } from '@/lib/accounts/mockAdapter';
import {
  MAILING_OPT_IN_DEFAULT_CHECKED,
  emptyMockState,
  exportShopContactsCsv,
  mailingConsentText,
  optIn,
  signUpWithPassword,
} from '@/lib/accounts/mockStore';
import { MockStorage } from '@/lib/accounts/mockAdapter';

function memoryStorage(): MockStorage & { dump: () => string } {
  const box = { raw: '' };
  return {
    getItem: () => box.raw || null,
    setItem: (_key, value) => {
      box.raw = value;
    },
    dump: () => box.raw,
  };
}

describe('account mock', () => {
  it('stays on the mock unless Supabase is explicitly configured', () => {
    expect(accountsMode()).toBe('mock');
    expect(MAILING_OPT_IN_DEFAULT_CHECKED).toBe(false);
  });

  it('signs up, rejects a bad password, and signs in', async () => {
    const storage = memoryStorage();
    const accounts = createMockAdapter(storage);
    const created = await accounts.signUpWithPassword('Blake@Example.com', 'correct-horse');
    expect(created.ok).toBe(true);
    if (created.ok) expect(created.value.email).toBe('blake@example.com');
    await accounts.signOut();
    expect(await accounts.getSession()).toBeNull();
    const wrong = await accounts.signInWithPassword('blake@example.com', 'nope-nope');
    expect(wrong.ok).toBe(false);
    const signedIn = await accounts.signInWithPassword('blake@example.com', 'correct-horse');
    expect(signedIn.ok).toBe(true);
    expect((await accounts.getSession())?.email).toBe('blake@example.com');
  });

  it('signs in from a mock magic link without sending email', async () => {
    const storage = memoryStorage();
    const accounts = createMockAdapter(storage);
    const requested = await accounts.requestMagicLink('link@example.com');
    expect(requested.ok).toBe(true);
    if (!requested.ok) return;
    expect(requested.value.delivery).toBe('mock-link');
    expect(requested.value.previewPath).toContain('/account/?mock-link=');
    const token = new URLSearchParams(requested.value.previewPath?.split('?')[1]).get('mock-link');
    expect(token).toBeTruthy();
    const done = await accounts.completeMagicLink(token ?? '');
    expect(done.ok).toBe(true);
    expect((await accounts.getSession())?.email).toBe('link@example.com');
  });
});

describe('saved builds', () => {
  it('saves, lists, reopens, renames, and deletes only the signed-in user\'s builds', async () => {
    const storage = memoryStorage();
    const accounts = createMockAdapter(storage);
    expect(await accounts.saveBuild('Street', DEFAULT_PLAN)).toMatchObject({ ok: false });
    await accounts.signUpWithPassword('owner@example.com', 'correct-horse');
    const saved = await accounts.saveBuild('Street LM7', DEFAULT_PLAN);
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect((await accounts.listBuilds()).map((build) => build.name)).toEqual(['Street LM7']);
    expect((await accounts.getBuild(saved.value.id))?.plan.engineId).toBe(DEFAULT_PLAN.engineId);
    const renamed = await accounts.renameBuild(saved.value.id, 'Track LM7');
    expect(renamed.ok).toBe(true);
    expect((await accounts.listBuilds())[0]?.name).toBe('Track LM7');

    await accounts.signOut();
    await accounts.signUpWithPassword('other@example.com', 'correct-horse');
    expect(await accounts.listBuilds()).toEqual([]);
    expect(await accounts.getBuild(saved.value.id)).toBeNull();
    expect((await accounts.renameBuild(saved.value.id, 'Stolen')).ok).toBe(false);
    expect((await accounts.deleteBuild(saved.value.id)).ok).toBe(false);

    await accounts.signOut();
    await accounts.signInWithPassword('owner@example.com', 'correct-horse');
    expect((await accounts.deleteBuild(saved.value.id)).ok).toBe(true);
    expect(await accounts.listBuilds()).toEqual([]);
  });
});

describe('mailing list', () => {
  it('starts the shop checkbox unchecked', () => {
    const source = readFileSync('src/components/account/MailingOptIn.tsx', 'utf8');
    expect(source).toContain('useState(MAILING_OPT_IN_DEFAULT_CHECKED)');
    expect(source).toContain('checked={checked}');
    expect(MAILING_OPT_IN_DEFAULT_CHECKED).toBe(false);
  });

  it('does not store an opt-in while the box is unchecked', () => {
    const state = emptyMockState();
    const declined = optIn(state, {
      shopSlug: 'rowans-rides',
      email: 'fan@example.com',
      consentText: mailingConsentText("Rowan's Rides"),
      consentChecked: MAILING_OPT_IN_DEFAULT_CHECKED,
    });
    expect(declined.result.ok).toBe(false);
    expect(declined.state.optIns).toHaveLength(0);
  });

  it('exports only the requested shop and leaves out unsubscribed contacts', async () => {
    let state = emptyMockState();
    const rowan = optIn(state, {
      shopSlug: 'rowans-rides',
      email: 'rowan.fan@example.com',
      consentText: mailingConsentText("Rowan's Rides"),
      consentChecked: true,
    });
    expect(rowan.result.ok).toBe(true);
    state = rowan.state;
    const strong = optIn(state, {
      shopSlug: 'strong-speed-works',
      email: 'strong.fan@example.com',
      consentText: mailingConsentText('Strong Speed Works'),
      consentChecked: true,
    });
    state = strong.state;
    const csv = exportShopContactsCsv(state, 'rowans-rides', true);
    expect(csv).toContain('rowan.fan@example.com');
    expect(csv).toContain('test.rowan@example.com');
    expect(csv).toContain('test data');
    expect(csv).not.toContain('strong.fan@example.com');
    expect(csv).not.toContain('test.strong@example.com');

    if (!rowan.result.ok) return;
    const removed = (await import('@/lib/accounts/mockStore')).unsubscribe(state, rowan.result.value.unsubscribeToken);
    const after = exportShopContactsCsv(removed.state, 'rowans-rides', true);
    expect(after).not.toContain('rowan.fan@example.com');
    expect(after).toContain('test.rowan@example.com');
  });

  it('keeps the adapter export scoped to one shop', async () => {
    const accounts = createMockAdapter(memoryStorage());
    await accounts.optIn({
      shopSlug: 'rowans-rides',
      email: 'rowan.fan@example.com',
      consentText: mailingConsentText("Rowan's Rides"),
      consentChecked: true,
    });
    await accounts.optIn({
      shopSlug: 'strong-speed-works',
      email: 'strong.fan@example.com',
      consentText: mailingConsentText('Strong Speed Works'),
      consentChecked: true,
    });
    const csv = await accounts.exportShopContactsCsv('strong-speed-works');
    expect(csv).toContain('strong.fan@example.com');
    expect(csv).not.toContain('rowan.fan@example.com');
    const rows = await accounts.listShopContacts('strong-speed-works');
    expect(rows.every((row) => row.shopSlug === 'strong-speed-works')).toBe(true);
  });
});

describe('password sign-up state', () => {
  it('signs the new mock user in without emailing them', async () => {
    const next = await signUpWithPassword(emptyMockState(), 'new@example.com', 'correct-horse');
    expect(next.result.ok).toBe(true);
    expect(next.state.currentUserId).toBeTruthy();
  });
});
