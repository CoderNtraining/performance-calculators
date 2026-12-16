'use client';

import { FormEvent, useState } from 'react';
import { ShopConfig } from '@/config/shops';
import { buildLeadMailto } from '@/lib/leadMail';
import {
  TEST_LEAD_STORAGE_KEY,
  createTestLead,
  leadRoutingLive,
  openTestLeadStorage,
  persistTestLead,
  validateLead,
} from '@/lib/testLead';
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
  const [errors, setErrors] = useState<string[]>([]);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [openedMail, setOpenedMail] = useState(false);
  const live = leadRoutingLive() && Boolean(shop.leadEmail);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateLead({ name, email, notes });
    if (!result.ok) {
      setErrors(result.errors);
      setReceiptId(null);
      return;
    }
    setErrors([]);

    if (live) {
      const href = buildLeadMailto(shop.leadEmail, { ...result.value, plan, summaryLines });
      if (!href) return;
      setOpenedMail(true);
      window.location.href = href;
      return;
    }

    const record = createTestLead(shop.slug, result.value, summaryLines);
    const opened = openTestLeadStorage(() => window.sessionStorage);
    if (!opened.ok) {
      setErrors([opened.error]);
      return;
    }
    const saved = persistTestLead(record, opened.storage);
    if (!saved.ok) {
      setErrors([saved.error]);
      return;
    }
    console.info('[buildiq-test-lead]', TEST_LEAD_STORAGE_KEY, record);
    setReceiptId(record.id);
  }

  return (
    <Card variant="lead-capture">
      <h2 className="text-lg font-semibold">Send this plan to {shop.name}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
        {live
          ? 'This opens your email app with the plan. BuildIQ does not store the message.'
          : 'Test mode. This request is saved in this browser only. It is not emailed, and no shop inbox is connected.'}
      </p>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <label className="block text-sm" htmlFor="lead-name">
          Name
          <Input id="lead-name" value={name} onChange={(event) => setName(event.target.value)} className="mt-1" autoComplete="name" />
        </label>
        <label className="block text-sm" htmlFor="lead-email">
          Email
          <Input id="lead-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1" autoComplete="email" />
        </label>
        <label className="block text-sm" htmlFor="lead-notes">
          Notes
          <textarea
            id="lead-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            className="mt-2 min-h-11 w-full rounded-lg border px-3 py-2 text-sm"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-primary)' }}
          />
        </label>
        {errors.length > 0 && (
          <ul className="text-sm text-[var(--danger)]" role="alert">
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        )}
        <Button type="submit" variant="primary">{live ? 'Email this plan' : 'Save test request'}</Button>
        {receiptId && (
          <p className="text-sm leading-6 text-[var(--text-secondary)]" role="status" data-testid="test-lead-receipt">
            Test confirmation {receiptId}. Nothing was emailed. The receipt is in this browser under {TEST_LEAD_STORAGE_KEY}.
          </p>
        )}
        {openedMail && <p className="text-sm text-[var(--text-secondary)]">Your email app should be open with the plan filled in.</p>}
      </form>
    </Card>
  );
}
