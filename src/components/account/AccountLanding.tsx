'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { loadAccountAdapter } from '@/lib/accounts';

export function AccountLanding() {
  const params = useSearchParams();
  const [message, setMessage] = useState('Checking the sign-in link…');

  useEffect(() => {
    const token = params.get('mock-link');
    let cancel = false;
    loadAccountAdapter().then(async (accounts) => {
      if (token) {
        const result = await accounts.completeMagicLink(token);
        if (cancel) return;
        setMessage(result.ok ? `Signed in as ${result.value.email}. No email was sent.` : result.error);
        return;
      }
      const session = await accounts.getSession();
      if (cancel) return;
      setMessage(session ? `Signed in as ${session.email}.` : 'No sign-in link was found. Return to the planner to create an account.');
    }).catch(() => {
      if (!cancel) setMessage('Accounts are unavailable in this browser.');
    });
    return () => {
      cancel = true;
    };
  }, [params]);

  return (
    <section className="mx-auto max-w-xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
      <p className="text-sm leading-6" role="status">{message}</p>
      <p className="text-sm">
        <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href="/">Back to the planner</Link>
      </p>
    </section>
  );
}
