import { describe, expect, it } from 'vitest';
import { normalizePlan } from '@/lib/buildState';
import {
  displacementIsIncomplete,
  displacementLabel,
  displacementOverrideCi,
  roadSpeedMph,
} from '@/lib/displacement';

describe('cubic inch override', () => {
  it('keeps the base engine until bore or stroker is checked', () => {
    const plan = normalizePlan({ engineId: 'lm7', totalCubicInches: 376 });
    expect(displacementOverrideCi(plan)).toBeNull();
    expect(displacementLabel(plan)).toBe('5.3L');
  });

  it('uses a cubic-inch size when bore or stroker is checked and the number is in range', () => {
    const bore = normalizePlan({ engineId: 'lm7', bore: true, totalCubicInches: 346 });
    const both = normalizePlan({ engineId: 'lm7', bore: true, stroker: true, totalCubicInches: 408 });
    expect(displacementOverrideCi(bore)).toBe(346);
    expect(displacementLabel(bore)).toBe('346ci');
    expect(displacementOverrideCi(both)).toBe(408);
    expect(displacementLabel(both)).toBe('408ci');
  });

  it('falls back to the base engine when cubic inches are blank or out of range', () => {
    const blank = normalizePlan({ engineId: 'lm7', stroker: true, totalCubicInches: null });
    const low = normalizePlan({ engineId: 'lm7', bore: true, totalCubicInches: 50 });
    const high = normalizePlan({ engineId: 'lm7', bore: true, totalCubicInches: 800 });
    expect(displacementOverrideCi(blank)).toBeNull();
    expect(displacementLabel(blank)).toBe('5.3L');
    expect(displacementIsIncomplete(blank)).toBe(true);
    expect(displacementLabel(low)).toBe('5.3L');
    expect(displacementLabel(high)).toBe('5.3L');
    expect(displacementIsIncomplete(low)).toBe(true);
  });

  it('computes 1:1 road speed from rpm, tire diameter, and gear ratio', () => {
    const mph = roadSpeedMph(6500, 28, 3.73);
    expect(mph).toBeCloseTo((6500 * 28) / (3.73 * 336), 6);
    expect(roadSpeedMph(6500, 28, 0)).toBeNull();
  });
});
