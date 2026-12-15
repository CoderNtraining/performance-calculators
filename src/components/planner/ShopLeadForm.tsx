'use client';

import { FormEvent, useState } from 'react';
import { ShopConfig } from '@/config/shops';
import { buildLeadMailto } from '@/lib/leadMail';
import { BuildPlan } from '@/types/plan';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

export function ShopLeadForm({
  shop,
  plan,
  summaryLines,
}: {
  shop: ShopConfig;
  plan: BuildPlan;
  summaryLines: string[];
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [opened, setOpened] = useState(false);

  if (!shop.leadEmail) {
    return (
      <Card variant="informational">
        <h2 className="text-lg font-semibold">Shop lead form</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          {shop.name} does not have a lead email in the shop config, so this form does not send anything.
          Add <code>leadEmail</code> for this shop when the address is known. No message is stored.
        </p>
      </Card>
    );
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const href = buildLeadMailto(shop.leadEmail, { name, email, notes, plan, summaryLines });
    if (!href) return;
    setOpened(true);
    window.location.href = href;
  }

  return (
    <Card variant="lead-capture">
      <h2 className="text-lg font-semibold">Send this plan to {shop.name}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
        This opens your email app with the plan addressed to the shop. BuildIQ does not store the message.
      </p>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <label className="block text-sm" htmlFor="lead-name">
          Name
          <Input id="lead-name" required value={name} onChange={(event) => setName(event.target.value)} className="mt-1" />
        </label>
        <label className="block text-sm" htmlFor="lead-email">
          Email
          <Input id="lead-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1" />
        </label>
        <label className="block text-sm" htmlFor="lead-notes">
          Notes
          <textarea
            id="lead-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          />
        </label>
        <Button type="submit" variant="primary">Email this plan</Button>
        {opened && <p className="text-sm text-[var(--text-secondary)]">Your email app should be open with the plan filled in.</p>}
      </form>
    </Card>
  );
}
