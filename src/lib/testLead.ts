import { BuildPlan } from '@/types/plan';

/** Off unless this is exactly "live". Previews and production stay in test mode. */
export const LEAD_ROUTING_ENV = 'NEXT_PUBLIC_LEAD_ROUTING';
export const TEST_LEAD_STORAGE_KEY = 'buildiq-test-leads';

export interface LeadInput {
  name: string;
  email: string;
  notes?: string;
}

export interface ValidLead {
  name: string;
  email: string;
  notes: string;
}

export interface TestLeadRecord {
  id: string;
  mode: 'test';
  emailed: false;
  shopSlug: string;
  name: string;
  email: string;
  notes: string;
  summaryLines: string[];
  recordedAt: string;
}

export interface LeadStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function leadRoutingLive(): boolean {
  return process.env.NEXT_PUBLIC_LEAD_ROUTING === 'live';
}

export function validateLead(input: LeadInput): { ok: true; value: ValidLead } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const name = input.name.trim();
  const email = input.email.trim();
  const notes = (input.notes ?? '').trim();
  if (name.length < 2) errors.push('Enter your name.');
  if (!EMAIL_PATTERN.test(email)) errors.push('Enter a valid email address.');
  if (notes.length > 2000) errors.push('Notes must be 2000 characters or fewer.');
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { name, email, notes } };
}

export function createTestLead(shopSlug: string, lead: ValidLead, summaryLines: string[], now = new Date()): TestLeadRecord {
  const stamp = now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).slice(2, 6);
  return {
    id: `TEST-${stamp}-${suffix}`,
    mode: 'test',
    emailed: false,
    shopSlug,
    name: lead.name,
    email: lead.email,
    notes: lead.notes,
    summaryLines,
    recordedAt: now.toISOString(),
  };
}

export function saveTestLead(record: TestLeadRecord, storage: LeadStorage): TestLeadRecord[] {
  const existing = readTestLeads(storage);
  const next = [...existing, record];
  storage.setItem(TEST_LEAD_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function readTestLeads(storage: LeadStorage): TestLeadRecord[] {
  const raw = storage.getItem(TEST_LEAD_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as TestLeadRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function testLeadSummary(plan: BuildPlan, lines: string[]): string[] {
  return lines.length ? lines : [`Goal: ${plan.goalHp ?? 'not set'}`];
}
