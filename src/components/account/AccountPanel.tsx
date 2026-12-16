'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { loadAccountAdapter } from '@/lib/accounts';
import { accountsMode } from '@/lib/accounts/mode';
import { AccountUser, SavedBuild } from '@/lib/accounts/types';
import { BuildPlan } from '@/types/plan';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function AccountPanel({
  plan,
  onOpen,
}: {
  plan: BuildPlan;
  onOpen: (plan: BuildPlan) => void;
}) {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [builds, setBuilds] = useState<SavedBuild[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [buildName, setBuildName] = useState('My LS build');
  const [rename, setRename] = useState<Record<string, string>>({});
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [magicPath, setMagicPath] = useState<string | null>(null);
  const mode = accountsMode();

  async function refresh(nextUser: AccountUser | null) {
    setUser(nextUser);
    if (!nextUser) {
      setBuilds([]);
      return;
    }
    const accounts = await loadAccountAdapter();
    setBuilds(await accounts.listBuilds());
  }

  useEffect(() => {
    let cancel = false;
    loadAccountAdapter().then(async (accounts) => {
      const session = await accounts.getSession();
      if (cancel) return;
      await refresh(session);
    }).catch(() => {
      if (!cancel) setError('Accounts are unavailable in this browser.');
    });
    return () => {
      cancel = true;
    };
  }, []);

  async function onPassword(kind: 'sign-up' | 'sign-in') {
    setError('');
    setMessage('');
    setMagicPath(null);
    const accounts = await loadAccountAdapter();
    const result = kind === 'sign-up'
      ? await accounts.signUpWithPassword(email, password)
      : await accounts.signInWithPassword(email, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await refresh(result.value);
    setPassword('');
    setMessage(kind === 'sign-up' ? 'Account created in this browser. No email was sent.' : 'Signed in.');
  }

  async function onMagic() {
    setError('');
    setMessage('');
    const accounts = await loadAccountAdapter();
    const result = await accounts.requestMagicLink(email);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMagicPath(result.value.previewPath);
    setMessage(result.value.delivery === 'mock-link'
      ? 'Test mode. No email was sent. Open the link below to sign in.'
      : 'Check your email for the sign-in link.');
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    setError('');
    const accounts = await loadAccountAdapter();
    const result = await accounts.saveBuild(buildName, plan);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setBuilds(await accounts.listBuilds());
    setMessage(`Saved “${result.value.name}”.`);
  }

  async function onRename(id: string) {
    const accounts = await loadAccountAdapter();
    const result = await accounts.renameBuild(id, rename[id] ?? '');
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setBuilds(await accounts.listBuilds());
  }

  async function onDelete(id: string) {
    const accounts = await loadAccountAdapter();
    const result = await accounts.deleteBuild(id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPendingDelete(null);
    setBuilds(await accounts.listBuilds());
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]" aria-labelledby="account-heading">
      <div className="space-y-2">
        <h2 id="account-heading" className="text-lg font-semibold">Account, optional</h2>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          The planner works without an account. Sign in only if you want this build saved to a profile.
          {mode === 'mock' ? ' This preview keeps the account in this browser and does not send email.' : ' Accounts use Supabase.'}
        </p>
      </div>
      {error && <p className="text-sm text-[var(--warning)]" role="alert">{error}</p>}
      {message && <p className="text-sm text-[var(--text-secondary)]" role="status">{message}</p>}
      {magicPath && (
        <p className="text-sm">
          <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href={magicPath}>Open the test sign-in link</Link>
        </p>
      )}
      {user ? (
        <div className="space-y-4">
          <p className="text-sm">Signed in as {user.email}.</p>
          <Button type="button" variant="secondary" onClick={async () => { await (await loadAccountAdapter()).signOut(); await refresh(null); setMessage('Signed out.'); }}>Sign out</Button>
          <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" onSubmit={onSave}>
            <label className="block space-y-2 text-sm" htmlFor="build-name">
              Build name
              <Input id="build-name" value={buildName} maxLength={80} onChange={(event) => setBuildName(event.target.value)} />
            </label>
            <Button type="submit" variant="primary">Save this build</Button>
          </form>
          {builds.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No saved builds yet.</p>
          ) : (
            <ul className="space-y-3">
              {builds.map((build) => (
                <li key={build.id} className="space-y-2 rounded-lg border border-[var(--border-subtle)] p-3">
                  <p className="text-sm font-medium">{build.name}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="secondary" onClick={() => onOpen(build.plan)}>Open</Button>
                    <Button type="button" variant="ghost" onClick={() => setPendingDelete(build.id)}>Delete</Button>
                  </div>
                  <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); void onRename(build.id); }}>
                    <label className="min-w-0 flex-1 text-sm" htmlFor={`rename-${build.id}`}>
                      <span className="sr-only">New name for {build.name}</span>
                      <Input id={`rename-${build.id}`} value={rename[build.id] ?? build.name} onChange={(event) => setRename((current) => ({ ...current, [build.id]: event.target.value }))} />
                    </label>
                    <Button type="submit" variant="secondary">Rename</Button>
                  </form>
                  {pendingDelete === build.id && (
                    <Button type="button" variant="primary" onClick={() => void onDelete(build.id)}>Confirm delete</Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onPassword('sign-in'); }}>
          <label className="block space-y-2 text-sm" htmlFor="account-email">
            Email
            <Input id="account-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="block space-y-2 text-sm" htmlFor="account-password">
            Password
            <Input id="account-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" variant="primary">Sign in</Button>
            <Button type="button" variant="secondary" onClick={() => void onPassword('sign-up')}>Create account</Button>
            <Button type="button" variant="secondary" onClick={() => void onMagic()}>Email me a sign-in link</Button>
          </div>
          <p className="text-xs leading-5 text-[var(--text-muted)] sm:col-span-2">
            <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href="/privacy/">Privacy policy (draft)</Link>
            . Password accounts use at least 8 characters. The sign-in link is shown on this page in test mode.
          </p>
        </form>
      )}
    </section>
  );
}
