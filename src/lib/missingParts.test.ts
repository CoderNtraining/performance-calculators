import { describe, expect, it } from 'vitest';
import { FUEL_SYSTEMS } from '@/data/fuelSystems';
import { normalizePlan } from '@/lib/buildState';
import { listLimitFlags } from '@/lib/missingParts';

describe('fuel pump limit flags', () => {
  it('flags a catalog pump whose stored rating is below the goal', () => {
    const pump = FUEL_SYSTEMS.find((item) => item.maxHp === 600);
    expect(pump).toBeDefined();
    const flags = listLimitFlags(normalizePlan({
      vehicleId: 'camaro',
      engineId: 'ls3',
      goalHp: 1200,
      basis: 'crank',
      fuel: 'pump_gas',
    }), undefined, pump);
    const short = flags.find((flag) => flag.id === 'pump-short');
    expect(short?.severity).toBe('limit');
    expect(short?.detail).toContain('600');
    expect(short?.detail).toContain('1200');
    expect(flags.some((flag) => flag.id === 'pump-uncited')).toBe(false);
  });

  it('does not call a pump short when its stored rating covers the goal', () => {
    const pump = FUEL_SYSTEMS.find((item) => item.maxHp === 1250);
    const flags = listLimitFlags(normalizePlan({
      vehicleId: 'camaro',
      engineId: 'ls3',
      goalHp: 1200,
      basis: 'crank',
      fuel: 'pump_gas',
    }), undefined, pump);
    expect(flags.some((flag) => flag.id === 'pump-short')).toBe(false);
    expect(flags.some((flag) => flag.id === 'pump-uncited')).toBe(true);
  });
});
