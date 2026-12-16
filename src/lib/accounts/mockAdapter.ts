import { BuildPlan } from '@/types/plan';
import {
  completeMagicLink,
  currentUser,
  deleteBuild,
  emptyMockState,
  exportShopContactsCsv,
  getBuild,
  listBuilds,
  MOCK_ACCOUNT_STORAGE_KEY,
  optIn,
  renameBuild as renameStoredBuild,
  requestMagicLink,
  saveBuild,
  shopContacts,
  signInWithPassword,
  signOut,
  signUpWithPassword,
  unsubscribe,
} from '@/lib/accounts/mockStore';
import { MockState } from '@/lib/accounts/mockStore';
import { AccountAdapter, AccountResult, MagicLinkRequest } from '@/lib/accounts/types';

export interface MockStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readMockState(storage: MockStorage): MockState {
  try {
    const raw = storage.getItem(MOCK_ACCOUNT_STORAGE_KEY);
    if (!raw) return emptyMockState();
    const parsed = JSON.parse(raw) as Partial<MockState>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      magicLinks: Array.isArray(parsed.magicLinks) ? parsed.magicLinks : [],
      currentUserId: typeof parsed.currentUserId === 'string' ? parsed.currentUserId : null,
      builds: Array.isArray(parsed.builds) ? parsed.builds : [],
      optIns: Array.isArray(parsed.optIns) ? parsed.optIns : [],
    };
  } catch {
    return emptyMockState();
  }
}

export function writeMockState(storage: MockStorage, state: MockState): void {
  storage.setItem(MOCK_ACCOUNT_STORAGE_KEY, JSON.stringify(state));
}

export function createMockAdapter(storage: MockStorage): AccountAdapter {
  const load = () => readMockState(storage);
  const save = (state: MockState) => writeMockState(storage, state);

  return {
    mode: 'mock',
    async getSession() {
      return currentUser(load());
    },
    async signUpWithPassword(email, password) {
      const next = await signUpWithPassword(load(), email, password);
      save(next.state);
      return next.result;
    },
    async signInWithPassword(email, password) {
      const next = await signInWithPassword(load(), email, password);
      save(next.state);
      return next.result;
    },
    async requestMagicLink(email): Promise<AccountResult<MagicLinkRequest>> {
      const next = requestMagicLink(load(), email);
      save(next.state);
      if (!next.result.ok) return next.result;
      return {
        ok: true,
        value: { delivery: 'mock-link', previewPath: `/account/?mock-link=${encodeURIComponent(next.result.value.token)}` },
      };
    },
    async completeMagicLink(token) {
      const next = completeMagicLink(load(), token);
      save(next.state);
      return next.result;
    },
    async signOut() {
      save(signOut(load()));
    },
    async listBuilds() {
      return listBuilds(load());
    },
    async saveBuild(name, plan: BuildPlan) {
      const next = saveBuild(load(), name, plan);
      save(next.state);
      return next.result;
    },
    async renameBuild(id, name) {
      const next = renameStoredBuild(load(), id, name);
      save(next.state);
      return next.result;
    },
    async deleteBuild(id) {
      const next = deleteBuild(load(), id);
      save(next.state);
      return next.result;
    },
    async getBuild(id) {
      return getBuild(load(), id);
    },
    async optIn(input) {
      const next = optIn(load(), input);
      save(next.state);
      return next.result;
    },
    async unsubscribe(token) {
      const next = unsubscribe(load(), token);
      save(next.state);
      return next.result;
    },
    async listShopContacts(shopSlug) {
      return shopContacts(load(), shopSlug, true);
    },
    async exportShopContactsCsv(shopSlug) {
      return exportShopContactsCsv(load(), shopSlug, true);
    },
  };
}

function browserStorage(): MockStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    const probe = '__buildiq_storage_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

const memory = { state: emptyMockState() };

/** Browser mock. Falls back to memory if storage is blocked. Nothing is emailed. */
export function createBrowserMockAdapter(): AccountAdapter {
  const storage = browserStorage();
  if (!storage) {
    return createMockAdapter({
      getItem: () => JSON.stringify(memory.state),
      setItem: (_key, value) => {
        memory.state = JSON.parse(value) as MockState;
      },
    });
  }
  return createMockAdapter(storage);
}
