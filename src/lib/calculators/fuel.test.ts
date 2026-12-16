import { describe, expect, it } from 'vitest';
import { NumericCalculationInput } from '@/types/calculator';
import {
  CC_PER_LB_HR,
  INJECTOR_MARGIN,
  calculateFuelSystem,
  explainInjectorDemand,
} from './fuel';

const base: NumericCalculationInput = {
  selectedModes: ['fuel'],
  sizingMode: 'hp',
  engineDisplacement: '5.3L',
  cylinderCount: 8,
  boostPsi: 0,
  maxRpm: 6500,
  volumetricEfficiency: 90,
  horsepowerType: 'crank',
  horsepower: 600,
  drivetrain: 'manual',
  fuelType: 'pump_gas',
  baseFuelPressure: 43.5,
  injectorDutyCycle: 85,
};

describe('injector and fuel math', () => {
  it('sizes a 600 crank horsepower pump-gas injector with the 10% margin', () => {
    const demand = explainInjectorDemand(base);
    const lbHr = (600 * 0.5) / (8 * 0.85);
    expect(demand.estimatedCrankHp).toBe(600);
    expect(demand.bsfc).toBe(0.5);
    expect(demand.lbHrPerInjector).toBeCloseTo(lbHr, 8);
    expect(demand.pressureRatio).toBeCloseTo(1, 8);
    expect(demand.requiredInjectorCcMin).toBeCloseTo(lbHr * CC_PER_LB_HR * INJECTOR_MARGIN, 8);
    expect(calculateFuelSystem(base)?.requiredInjectorCcMin).toBeCloseTo(demand.requiredInjectorCcMin, 8);
    expect(calculateFuelSystem(base)?.estimatedCrankHp).toBe(600);
  });

  it('asks for more injector on E85 than on pump gas', () => {
    const pump = explainInjectorDemand(base);
    const e85 = explainInjectorDemand({ ...base, fuelType: 'e85' });
    expect(e85.bsfc).toBe(0.7);
    expect(e85.requiredInjectorCcMin).toBeGreaterThan(pump.requiredInjectorCcMin);
    expect(e85.requiredInjectorCcMin / pump.requiredInjectorCcMin).toBeCloseTo(0.7 / 0.5, 8);
  });

  it('converts wheel horsepower with the manual drivetrain loss before sizing', () => {
    const wheel = explainInjectorDemand({
      ...base,
      horsepowerType: 'rwhp',
      horsepower: 510,
    });
    expect(wheel.estimatedCrankHp).toBeCloseTo(510 / 0.85, 8);
    const crank = explainInjectorDemand({ ...base, horsepower: 510 / 0.85 });
    expect(wheel.requiredInjectorCcMin).toBeCloseTo(crank.requiredInjectorCcMin, 6);
  });

  it('subtracts boost from rail pressure only when the regulator is returnless', () => {
    const referenced = explainInjectorDemand({ ...base, baseFuelPressure: 58, boostPsi: 10, boostReferenced: true });
    const returnless = explainInjectorDemand({ ...base, baseFuelPressure: 58, boostPsi: 10, boostReferenced: false });
    expect(referenced.pressureRatio).toBeCloseTo(Math.sqrt(58 / 43.5), 8);
    expect(returnless.pressureRatio).toBeCloseTo(Math.sqrt((58 - 10) / 43.5), 8);
    expect(returnless.requiredInjectorCcMin).toBeGreaterThan(referenced.requiredInjectorCcMin);
  });

  it('lowers required cc when rail pressure is above the 43.5 psi rating', () => {
    const rated = explainInjectorDemand(base);
    const higher = explainInjectorDemand({ ...base, baseFuelPressure: 58 });
    expect(higher.pressureRatio).toBeCloseTo(Math.sqrt(58 / 43.5), 8);
    expect(higher.requiredInjectorCcMin).toBeLessThan(rated.requiredInjectorCcMin);
  });
});
