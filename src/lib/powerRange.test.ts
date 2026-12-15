import { describe, expect, it } from 'vitest';
import { CITED_BUILDS } from '@/data/citedBuilds';
import { DEFAULT_PLAN } from '@/lib/buildState';
import { lookupPowerRange, citedDynoCopy } from '@/lib/powerRange';
import { BuildPlan } from '@/types/plan';

function plan(overrides: Partial<BuildPlan>): BuildPlan {
  return { ...DEFAULT_PLAN, ...overrides };
}

describe('cited build dataset', () => {
  it('only stores positive horsepower and an https source', () => {
    expect(CITED_BUILDS.length).toBeGreaterThan(0);
    for (const build of CITED_BUILDS) {
      expect(build.horsepower).toBeGreaterThan(0);
      expect(build.sourceUrl.startsWith('https://')).toBe(true);
      expect(build.summary.length).toBeGreaterThan(20);
      expect(build.checkedOn).toBe('2026-12-15');
    }
  });
});

describe('cited sample labels', () => {
  it('does not call one pull a range', () => {
    expect(citedDynoCopy(1, 'crank').title).toBe('1 cited build');
    expect(citedDynoCopy(1, 'crank').note).toMatch(/One cited engine-dyno result matches/);
    expect(citedDynoCopy(1, 'crank').note).not.toMatch(/that match/);
    expect(citedDynoCopy(2, 'crank').title).toBe('Cited dyno range');
    expect(citedDynoCopy(2, 'crank').note).toMatch(/2 cited engine-dyno results that match/);
  });
});

describe('power range lookup', () => {
  it('does not treat factory ratings as a dyno range for a stock LM7', () => {
    const result = lookupPowerRange(plan({ engineId: 'lm7', vehicleId: 'silverado', cam: 'stock', basis: 'crank', fuel: 'pump_gas' }));
    expect(result.headline).toBeNull();
    expect(result.fuelUnstated?.minHp).toBe(342);
    expect(result.fuelUnstated?.maxHp).toBe(353);
    expect(result.fuelUnstated?.samples.every((sample) => sample.measurement === 'engine_dyno_crank')).toBe(true);
    expect(result.factoryForVehicle.map((sample) => sample.horsepower).sort((a, b) => a - b)).toEqual([270, 285, 295]);
    expect(result.emptyMessage).toMatch(/not treated as a fuel-specific range/i);
  });

  it('keeps cam-swap pulls out of the headline when fuel was not stated', () => {
    const result = lookupPowerRange(plan({ engineId: 'lm7', cam: 'performance', basis: 'crank', fuel: 'pump_gas' }));
    expect(result.induction).toBe('cam');
    expect(result.headline).toBeNull();
    expect(result.fuelUnstated?.minHp).toBe(389);
    expect(result.fuelUnstated?.maxHp).toBe(442);
    expect(result.fuelUnstated?.samples.some((sample) => sample.measurement === 'manufacturer_rated')).toBe(false);
  });

  it('returns the pump-gas supercharged pull only when the cam was also swapped', () => {
    const stockCam = lookupPowerRange(plan({
      engineId: 'lm7',
      powerAdder: 'supercharger',
      cam: 'stock',
      fuel: 'pump_gas',
      basis: 'crank',
    }));
    expect(stockCam.headline).toBeNull();
    expect(stockCam.nearMisses.some((miss) => miss.build.id === 'lm7-dyno-vortech')).toBe(true);

    const swapped = lookupPowerRange(plan({
      engineId: 'lm7',
      powerAdder: 'supercharger',
      cam: 'performance',
      fuel: 'pump_gas',
      basis: 'crank',
      boostPsi: 10,
    }));
    expect(swapped.headline?.minHp).toBe(581);
    expect(swapped.headline?.maxHp).toBe(581);
    expect(swapped.headline?.minTorqueLbFt).toBe(504);
  });

  it('does not treat the 10 psi supercharged pull as a match at other boost', () => {
    for (const boostPsi of [0, 8, 45]) {
      const result = lookupPowerRange(plan({
        engineId: 'lm7',
        powerAdder: 'supercharger',
        cam: 'performance',
        fuel: 'pump_gas',
        basis: 'crank',
        boostPsi,
      }));
      expect(result.headline).toBeNull();
      expect(result.nearMisses.some((miss) => miss.build.id === 'lm7-dyno-vortech' && miss.reason.includes('10 psi'))).toBe(true);
      expect(result.emptyMessage).toMatch(/stated boost does not match/);
    }
  });

  it('says there is no cited turbo dyno for an LM7', () => {
    const result = lookupPowerRange(plan({ engineId: 'lm7', powerAdder: 'turbo', basis: 'crank', fuel: 'pump_gas' }));
    expect(result.headline).toBeNull();
    expect(result.fuelUnstated).toBeNull();
    expect(result.emptyMessage).toMatch(/No cited crank-horsepower dyno/);
  });

  it('does not convert engine-dyno results into a wheel-horsepower range', () => {
    const result = lookupPowerRange(plan({ engineId: 'lm7', cam: 'stock', basis: 'wheel', fuel: 'pump_gas' }));
    expect(result.headline).toBeNull();
    expect(result.fuelUnstated).toBeNull();
    expect(result.otherBasis.map((sample) => sample.horsepower).sort((a, b) => a - b)).toEqual([342, 353]);
    expect(result.emptyMessage).toMatch(/not converted to wheel horsepower/);
  });

  it('keeps an LS3 Camaro factory rating separate from other LS3 applications', () => {
    const result = lookupPowerRange(plan({ vehicleId: 'camaro', engineId: 'ls3', basis: 'crank' }));
    expect(result.headline).toBeNull();
    expect(result.factoryForVehicle.map((sample) => sample.horsepower)).toEqual([426]);
    expect(result.factoryOther.map((sample) => sample.horsepower).sort((a, b) => a - b)).toEqual([430, 436]);
  });
});
