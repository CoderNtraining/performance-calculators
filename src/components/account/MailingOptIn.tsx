'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ShopConfig } from '@/config/shops';
import { loadAccountAdapter } from '@/lib/accounts';
import { MAILING_OPT_IN_DEFAULT_CHECKED, mailingConsentText } from '@/lib/accounts/mockStore';
import { PrivacyDraftLink } from '@/components/account/PrivacyDraftLink';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function MailingOptIn({ shop }: { shop: ShopConfig }) {
  const [checked, setChecked] = useState(MAILING_OPT_IN_DEFAULT_CHECKED);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [unsubscribePath, setUnsubscribePath] = useState<string | null>(null);
  const consent = mailingConsentText(shop.name);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setUnsubscribePath(null);
    const accounts = await loadAccountAdapter();
    const result = await accounts.optIn({
      shopSlug: shop.slug,
      email,
      consentText: consent,
      consentChecked: checked,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setUnsubscribePath(`/unsubscribe/?token=${encodeURIComponent(result.value.unsubscribeToken)}`);
  }

  return (
    <form className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]" onSubmit={onSubmit}>
      <h2 className="text-lg font-semibold">Shop updates</h2>
      <label className="flex min-h-11 items-start gap-3 text-sm leading-6" htmlFor={`opt-in-${shop.slug}`}>
        <input
          id={`opt-in-${shop.slug}`}
          type="checkbox"
          className="mt-1 h-5 w-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:[outline-color:var(--focus-ring)]"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
        />
        <span>{consent}</span>
      </label>
      {checked && (
        <label className="block space-y-2 text-sm" htmlFor={`opt-in-email-${shop.slug}`}>
          Email for {shop.name}
          <Input id={`opt-in-email-${shop.slug}`} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
      )}
      <Button type="submit" variant="secondary">Save email preference</Button>
      {error && <p className="text-sm text-[var(--warning)]" role="alert">{error}</p>}
      {unsubscribePath && (
        <p className="text-sm leading-6" role="status">
          Saved in this browser. No email was sent.{' '}
          <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href={unsubscribePath}>Unsubscribe</Link>
        </p>
      )}
      <p className="text-xs leading-5 text-[var(--text-muted)]">
        <PrivacyDraftLink />
      </p>
    </form>
  );
}
