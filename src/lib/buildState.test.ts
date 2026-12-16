import { describe, expect, it } from 'vitest';
import { decodePlan, encodePlan, keepEmbedMode, normalizePlan, parseGoalHp, planFromSearchParams, planToSearchParams, sharePath, shareTargets } from '@/lib/buildState';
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

  it('keeps rail pressure, duty, redline, VE, and boost as entered, including outside the old clamps', () => {
    expect(normalizePlan({ railPsi: 5 }).railPsi).toBe(5);
    expect(normalizePlan({ railPsi: 58 }).railPsi).toBe(58);
    expect(normalizePlan({ railPsi: 200 }).railPsi).toBe(200);
    expect(normalizePlan({ railPsi: null }).railPsi).toBeNull();
    expect(normalizePlan({ dutyCycle: 8 }).dutyCycle).toBe(8);
    expect(normalizePlan({ maxRpm: 6 }).maxRpm).toBe(6);
    expect(normalizePlan({ volumetricEfficiency: 9 }).volumetricEfficiency).toBe(9);
    expect(normalizePlan({ boostPsi: 50 }).boostPsi).toBe(50);
    expect(normalizePlan({}).railPsi).toBe(43.5);
  });

  it('keeps a horsepower goal outside 1–3000 instead of rewriting it', () => {
    expect(parseGoalHp(4000)).toBe(4000);
    expect(parseGoalHp(-5)).toBe(-5);
    expect(parseGoalHp(0)).toBe(0);
    expect(parseGoalHp(null)).toBeNull();
    expect(parseGoalHp('')).toBeNull();
    expect(planFromSearchParams(new URLSearchParams('goal=4000')).goalHp).toBe(4000);
  });

  it('keeps an empty horsepower goal empty', () => {
    expect(normalizePlan({ goalHp: null }).goalHp).toBeNull();
    expect(normalizePlan({ goalHp: 0 }).goalHp).toBe(0);
    expect(planFromSearchParams(new URLSearchParams('goal=')).goalHp).toBeNull();
  });

  it('keeps duty, rail pressure, redline, and VE on a short goal link', () => {
    const params = new URLSearchParams('goal=600&duty=70&rail=58&rpm=7200&ve=95&boost=0');
    const plan = planFromSearchParams(params);
    expect(plan.goalHp).toBe(600);
    expect(plan.dutyCycle).toBe(70);
    expect(plan.railPsi).toBe(58);
    expect(plan.maxRpm).toBe(7200);
    expect(plan.volumetricEfficiency).toBe(95);
    expect(plan.boostPsi).toBe(0);

    const shared = planToSearchParams(normalizePlan({
      goalHp: 600,
      dutyCycle: 70,
      railPsi: 58,
      maxRpm: 7200,
      volumetricEfficiency: 95,
      powerAdder: 'turbo',
      boostPsi: 0,
    }));
    expect(shared.get('duty')).toBe('70');
    expect(shared.get('rail')).toBe('58');
    expect(shared.get('rpm')).toBe('7200');
    expect(shared.get('ve')).toBe('95');
    expect(shared.get('boost')).toBe('0');
    const restored = planFromSearchParams(shared);
    expect(restored.dutyCycle).toBe(70);
    expect(restored.railPsi).toBe(58);
    expect(restored.maxRpm).toBe(7200);
    expect(restored.volumetricEfficiency).toBe(95);
    expect(restored.boostPsi).toBe(0);

    const path = sharePath(restored, '/');
    expect(path).toContain('duty=70');
    expect(path).toContain('rail=58');
    expect(path).toContain('rpm=7200');
    expect(path).toContain('ve=95');
  });

  it('keeps embed mode on the frame url and off the link a visitor opens', () => {
    const plan = normalizePlan({ goalHp: 600, vehicleId: 'ls-swap', engineId: 'lm7' });
    const targets = shareTargets(plan, '/shop/rowans-rides/', true);
    const frame = new URL(`https://buildiq.blackmoncreations.com${targets.framePath}`);
    const shared = new URL(`https://buildiq.blackmoncreations.com${targets.sharePath}`);

    expect(frame.searchParams.get('embed')).toBe('1');
    expect(shared.searchParams.get('embed')).toBeNull();
    expect(planFromSearchParams(frame.searchParams).goalHp).toBe(600);
    expect(planFromSearchParams(shared.searchParams).goalHp).toBe(600);
    expect(keepEmbedMode(false, '1')).toBe(true);
    expect(keepEmbedMode(true, null)).toBe(true);
    expect(keepEmbedMode(false, null)).toBe(false);

    const outside = shareTargets(plan, '/shop/rowans-rides/', false);
    expect(outside.framePath).toBe(outside.sharePath);
    expect(outside.sharePath).not.toContain('embed=1');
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
