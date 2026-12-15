import { BuildPlan } from '@/types/plan';

export interface LeadDraft {
  name: string;
  email: string;
  notes?: string;
  plan: BuildPlan;
  summaryLines: string[];
}

/** mailto link. Returns null when the shop has no lead address configured. */
export function buildLeadMailto(leadEmail: string | null | undefined, lead: LeadDraft): string | null {
  const inbox = leadEmail?.trim();
  if (!inbox) return null;

  const subject = `Build plan from ${lead.name.trim() || 'BuildIQ visitor'}`;
  const body = [
    `Name: ${lead.name.trim()}`,
    `Email: ${lead.email.trim()}`,
    '',
    'Build',
    ...lead.summaryLines,
    '',
    lead.notes?.trim() ? `Notes: ${lead.notes.trim()}` : 'Notes: (none)',
  ].join('\n');

  return `mailto:${inbox}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
