import { describe, expect, it } from 'vitest';
import { decodePlan, encodePlan, normalizePlan, planFromSearchParams } from '@/lib/buildState';
import { buildLeadMailto } from '@/lib/leadMail';

describe('share links', () => {
  it('round-trips a plan through the URL token', () => {
    const plan = normalizePlan({
      vehicleId: 'camaro',
      engineId: 'ls3',
      goalHp: 600,
      basis: 'wheel',
      fuel: 'e85',
      powerAdder: 'turbo',
      boostPsi: 12,
      cam: 'performance',
    });
    const decoded = decodePlan(encodePlan(plan));
    expect(decoded).toEqual(plan);
  });

  it('rejects a bad token and reads explicit query fields', () => {
    expect(decodePlan('not-a-plan')).toBeNull();
    const params = new URLSearchParams('vehicle=silverado&engine=l83&goal=500&basis=crank&fuel=pump_gas');
    const plan = planFromSearchParams(params);
    expect(plan.vehicleId).toBe('silverado');
    expect(plan.engineId).toBe('l83');
    expect(plan.goalHp).toBe(500);
  });
});

describe('shop lead mail', () => {
  it('does not build a mailto without a shop address', () => {
    const plan = normalizePlan({});
    expect(buildLeadMailto(null, { name: 'Ada', email: 'ada@example.com', plan, summaryLines: ['5.3'] })).toBeNull();
  });

  it('includes the visitor and the plan in the mailto body', () => {
    const plan = normalizePlan({ goalHp: 500 });
    const href = buildLeadMailto('shop@example.com', {
      name: 'Ada',
      email: 'ada@example.com',
      notes: 'Weekend car',
      plan,
      summaryLines: ['Goal: 500 crank hp'],
    });
    expect(href?.startsWith('mailto:shop@example.com?')).toBe(true);
    const body = decodeURIComponent(href ?? '');
    expect(body).toContain('Ada');
    expect(body).toContain('Goal: 500 crank hp');
    expect(body).toContain('Weekend car');
  });
});
