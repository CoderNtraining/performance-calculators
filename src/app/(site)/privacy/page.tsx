import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = {
  ...pageMetadata(
    '/privacy/',
    'Privacy policy (draft)',
    'Draft privacy notes for BuildIQ accounts, saved builds, and shop mailing lists.',
  ),
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <p className="rounded-lg border border-[var(--border-strong)] p-4 text-sm font-semibold leading-6">
        DRAFT — needs review before launch. This is not a finished privacy policy and it is not legal advice.
      </p>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          BuildIQ by Blackmon Creations. The planner works without an account. Nothing in the current preview sends email.
        </p>
      </header>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Accounts</h2>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          An account is optional. It stores an email address and, if you choose a password, a password handled by the account provider.
          Until Supabase is turned on, the preview keeps that account in this browser only. A sign-in link in the preview is shown on the page and is not emailed.
          You can sign out and keep using the planner.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Saved builds</h2>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          If you are signed in, you can save the current build, name it, open it again, rename it, or delete it.
          A saved build is the plan you entered: vehicle, engine, parts, and the other optional fields. It is tied to your account.
          In the preview those builds stay in this browser. They are not a shop order and they are not emailed.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Shop mailing list</h2>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          Each shop page has an unchecked box, “Email me updates from” that shop. Nothing is stored unless you check it and save the preference.
          The record is the shop, your email, the time, and the consent sentence you saw. You get a one-click unsubscribe link on the page.
          The shop owner can view and download a CSV of opted-in contacts for that shop only. The preview labels sample rows as test data.
          No update email is sent by this site.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Shop plan requests</h2>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          The separate “send this plan” form stays in test mode unless a shop has a confirmed inbox and live routing is turned on.
          A test request is stored in this browser and is not emailed.
        </p>
      </section>
      <p className="text-sm">
        <Link className="underline decoration-[var(--border-strong)] underline-offset-2" href="/">Back to the planner</Link>
      </p>
    </article>
  );
}
