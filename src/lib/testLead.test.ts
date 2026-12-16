import { describe, expect, it } from 'vitest';
import { normalizePlan } from '@/lib/buildState';
import {
  TEST_LEAD_STORAGE_KEY,
  createTestLead,
  leadRoutingLive,
  openTestLeadStorage,
  persistTestLead,
  readTestLeads,
  saveTestLead,
  validateLead,
} from '@/lib/testLead';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe('test lead routing', () => {
  it('stays off unless the live env flag is exactly set', () => {
    const previous = process.env.NEXT_PUBLIC_LEAD_ROUTING;
    delete process.env.NEXT_PUBLIC_LEAD_ROUTING;
    expect(leadRoutingLive()).toBe(false);
    process.env.NEXT_PUBLIC_LEAD_ROUTING = 'off';
    expect(leadRoutingLive()).toBe(false);
    process.env.NEXT_PUBLIC_LEAD_ROUTING = 'live';
    expect(leadRoutingLive()).toBe(true);
    if (previous === undefined) delete process.env.NEXT_PUBLIC_LEAD_ROUTING;
    else process.env.NEXT_PUBLIC_LEAD_ROUTING = previous;
  });

  it('rejects an empty name and a bad email', () => {
    const result = validateLead({ name: ' ', email: 'not-an-email', notes: '' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(' ')).toMatch(/name/i);
      expect(result.errors.join(' ')).toMatch(/email/i);
    }
  });

  it('records a labeled test receipt and does not mark it emailed', () => {
    const valid = validateLead({ name: 'Blake Test', email: 'blake@example.com', notes: 'Synthetic request' });
    expect(valid.ok).toBe(true);
    if (!valid.ok) return;
    const plan = normalizePlan({ goalHp: 500 });
    const record = createTestLead('rowans-rides', valid.value, [`Goal: ${plan.goalHp}`], new Date('2026-12-16T00:00:00.000Z'));
    expect(record.mode).toBe('test');
    expect(record.emailed).toBe(false);
    expect(record.id.startsWith('TEST-')).toBe(true);
    const storage = memoryStorage();
    saveTestLead(record, storage);
    expect(readTestLeads(storage)).toEqual([record]);
    expect(storage.getItem(TEST_LEAD_STORAGE_KEY)).toContain('blake@example.com');
    expect(storage.getItem(TEST_LEAD_STORAGE_KEY)).not.toContain('mailto:');
  });

  it('reports a blocked browser store instead of dropping the request', () => {
    const valid = validateLead({ name: 'Blake Test', email: 'blake@example.com' });
    if (!valid.ok) throw new Error('expected a valid lead');
    const record = createTestLead('rowans-rides', valid.value, ['Goal: 500']);
    const blocked = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
    };
    expect(openTestLeadStorage(() => blocked).ok).toBe(false);
    const saved = persistTestLead(record, blocked);
    expect(saved.ok).toBe(false);
    if (!saved.ok) expect(saved.error).toMatch(/blocked saving/i);
  });
});
