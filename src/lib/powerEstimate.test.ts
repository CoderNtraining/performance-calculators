import { describe, expect, it } from 'vitest';
import { DYNO_REFERENCES } from '@/data/dyno-references';
import { normalizePlan } from '@/lib/buildState';
import { displacementLabel } from '@/lib/displacement';
import {
  ESTIMATE_DISCLAIMER,
  MATCH_THRESHOLD,
  estimatePower,
  ruleOfThumbCrankHp,
  scoreReference,
} from '@/lib/powerEstimate';

const stock = () => normalizePlan({ vehicleId: 'ls-swap', engineId: 'lm7', cam: 'stock', heads: 'stock', powerAdder: 'none', fuelDetail: 'pump_93' });

describe('dyno match estimate', () => {
  it('stores only published dyno rows, each with a source', () => {
    expect(DYNO_REFERENCES.length).toBeGreaterThan(0);
    for (const row of DYNO_REFERENCES) {
      expect(row.measurement).not.toBe('manufacturer_rated');
      expect(row.sourceUrl.startsWith('https://')).toBe(true);
      expect(row.horsepower).toBeGreaterThan(0);
      expect(row.summary.length).toBeGreaterThan(0);
    }
  });

  it('quotes the two stock LM7 engine-dyno pulls when the build is close', () => {
    const estimate = estimatePower(stock());
    expect(estimate.matchPercent).toBeGreaterThanOrEqual(MATCH_THRESHOLD * 100);
    expect(estimate.closeEnough).toBe(true);
    expect(estimate.prominentDisclaimer).toBe(false);
    expect(estimate.disclaimer).toBe(ESTIMATE_DISCLAIMER);
    expect(estimate.horsepowerMin).toBe(342);
    expect(estimate.horsepowerMax).toBe(353);
    expect(estimate.references.map((item) => item.reference.id).sort()).toEqual([
      'lm7-dyno-stock-2013',
      'lm7-dyno-stock-2019',
    ]);
  });

  it('lowers the match when bore is checked and cubic inches are blank, and keeps the base size', () => {
    const base = estimatePower(stock());
    const plan = normalizePlan({ vehicleId: 'ls-swap', engineId: 'lm7', bore: true, totalCubicInches: null });
    const estimate = estimatePower(plan);
    expect(displacementLabel(plan)).toBe('5.3L');
    expect(estimate.matchPercent).toBeLessThan(base.matchPercent);
    expect(estimate.disclaimer).toBe(ESTIMATE_DISCLAIMER);
    expect(estimate.note).toMatch(/base engine/i);
  });

  it('raises the match as more fields are filled in', () => {
    const bare = estimatePower(stock());
    const withTune = estimatePower(normalizePlan({ ...stock(), tuneType: 'dyno' }));
    const withMore = estimatePower(normalizePlan({
      ...stock(),
      tuneType: 'dyno',
      ecuType: 'standalone',
      standaloneEcu: 'holley',
      tireSize: '275/60R15',
      gearRatio: 3.73,
      converterBrand: 'Hughes',
    }));
    expect(withTune.matchPercent).toBeGreaterThan(bare.matchPercent);
    expect(withMore.matchPercent).toBeGreaterThan(withTune.matchPercent);
  });

  it('changes the match when fuel or tune changes, without inventing horsepower', () => {
    const pump = stock();
    const e85 = normalizePlan({ ...pump, fuelDetail: 'e85' });
    const untuned = normalizePlan({ ...pump, tuneType: 'none' });
    const dyno = normalizePlan({ ...pump, tuneType: 'dyno' });
    const pumpScore = scoreReference(pump, estimatePower(pump).references[0].reference);
    expect(scoreReference(e85, estimatePower(pump).references[0].reference)).toBeLessThan(pumpScore);
    expect(estimatePower(e85).horsepowerMin).toBe(342);
    expect(estimatePower(dyno).matchPercent).toBeGreaterThan(estimatePower(untuned).matchPercent);
  });

  it('uses 8 psi for blank and rejected boost, and keeps an entered 0', () => {
    const atEight = estimatePower(normalizePlan({ powerAdder: 'turbo', boostPsi: 8 }));
    const blank = estimatePower(normalizePlan({ powerAdder: 'turbo', boostPsi: null }));
    const negative = estimatePower(normalizePlan({ powerAdder: 'turbo', boostPsi: -5 }));
    const zero = estimatePower(normalizePlan({ powerAdder: 'turbo', boostPsi: 0 }));
    expect(blank.horsepowerMin).toBe(atEight.horsepowerMin);
    expect(negative.horsepowerMin).toBe(atEight.horsepowerMin);
    expect(blank.matchPercent).toBe(atEight.matchPercent);
    expect(zero.horsepowerMin).not.toBe(atEight.horsepowerMin);
    expect(ruleOfThumbCrankHp(normalizePlan({ powerAdder: 'turbo', boostPsi: null }))).toBe(
      ruleOfThumbCrankHp(normalizePlan({ powerAdder: 'turbo', boostPsi: 8 })),
    );
  });

  it('falls back to the airflow rule of thumb with the disclaimer when nothing is close', () => {
    const plan = normalizePlan({
      vehicleId: 'camaro',
      engineId: 'ls3',
      powerAdder: 'turbo',
      boostPsi: 14,
      cam: 'performance',
      heads: 'ported',
      fuelDetail: 'e85',
      ecuType: 'standalone',
      standaloneEcu: 'fueltech',
      tuneType: 'dyno',
    });
    const estimate = estimatePower(plan);
    const thumb = ruleOfThumbCrankHp(plan);
    expect(estimate.closeEnough).toBe(false);
    expect(estimate.matchPercent).toBeLessThan(MATCH_THRESHOLD * 100);
    expect(estimate.prominentDisclaimer).toBe(true);
    expect(estimate.disclaimer).toBe(ESTIMATE_DISCLAIMER);
    expect(thumb).not.toBeNull();
    expect(estimate.horsepowerMin).toBe(Math.round(thumb ?? 0));
    expect(estimate.measurementLabel).toMatch(/not a dyno result/i);
    expect(estimate.references.every((item) => item.reference.horsepower > 0)).toBe(true);
  });
});
