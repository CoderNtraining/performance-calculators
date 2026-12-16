'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { loadAccountAdapter } from '@/lib/accounts';

export function UnsubscribeLanding() {
  const params = useSearchParams();
  const [message, setMessage] = useState('Checking the unsubscribe link…');

  useEffect(() => {
    const token = params.get('token');
    let cancel = false;
    if (!token) {
      setMessage('This unsubscribe link is missing a token.');
      return undefined;
    }
    loadAccountAdapter().then(async (accounts) => {
      const result = await accounts.unsubscribe(token);
      if (cancel) return;
      setMessage(result.ok
        ? 'You are unsubscribed. No email was sent.'
        : result.error);
    }).catch(() => {
      if (!cancel) setMessage('Unsubscribe is unavailable in this browser.');
    });
    return () => {
      cancel = true;
    };
  }, [params]);

  return (
    <section className="mx-auto max-w-xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Unsubscribe</h1>
      <p className="text-sm leading-6" role="status">{message}</p>
      <p className="text-sm">
        <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href="/privacy/">Privacy policy (draft)</Link>
      </p>
    </section>
  );
}
