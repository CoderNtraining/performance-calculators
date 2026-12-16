import { describe, expect, it } from 'vitest';
import { CalculationInput } from '@/types/calculator';
import { calculatorFieldErrors } from '@/lib/validation';

const base: CalculationInput = {
  selectedModes: ['turbo'],
  sizingMode: 'hp',
  engineDisplacement: '5.3L',
  cylinderCount: 8,
  boostPsi: 15,
  maxRpm: 6500,
  volumetricEfficiency: 90,
  horsepowerType: 'crank',
  horsepower: 700,
  drivetrain: 'manual',
  fuelType: 'pump_gas',
  baseFuelPressure: 43.5,
  injectorDutyCycle: 85,
};

function ids(input: CalculationInput) {
  return calculatorFieldErrors(input).map((error) => error.id);
}

describe('calculator field errors', () => {
  it('ties blank horsepower, cylinders, duty, and boost to the visible fields', () => {
    expect(ids({ ...base, horsepower: null })).toContain('calculator-horsepower');
    expect(ids({ ...base, cylinderCount: null })).toContain('calculator-cylinders');
    expect(ids({ ...base, selectedModes: ['fuel'], injectorDutyCycle: null })).toContain('calculator-duty');
    expect(ids({ ...base, selectedModes: ['fuel'], injectorDutyCycle: 150 })).toContain('calculator-duty');
    expect(ids({ ...base, selectedModes: ['turbo'], injectorDutyCycle: 150 })).toContain('calculator-duty');
    expect(ids({ ...base, selectedModes: ['turbo'], baseFuelPressure: 0 })).toContain('base-fuel-pressure');
    expect(ids({ ...base, selectedModes: ['fuel'], sizingMode: 'boost', boostPsi: 0 })).not.toContain('calculator-boost-fuel');
    expect(ids({ ...base, selectedModes: ['fuel'], sizingMode: 'boost', boostPsi: null })).toContain('calculator-boost-fuel');
    expect(ids({ ...base, sizingMode: 'hp', boostPsi: null })).toContain('calculator-boost-advanced');
    expect(ids({ ...base, sizingMode: 'hp', boostPsi: 60 })).toContain('calculator-boost-advanced');
    expect(ids({ ...base, sizingMode: 'boost', boostPsi: null })).toContain('calculator-boost');
    expect(ids({ ...base, sizingMode: 'boost', horsepower: null })).toContain('calculator-horsepower-boost');
    expect(ids({ ...base, selectedModes: ['fuel'], baseFuelPressure: -10 })).toContain('base-fuel-pressure');
    expect(ids({ ...base, selectedModes: ['fuel'], baseFuelPressure: 0 })).toContain('base-fuel-pressure');
    expect(ids({ ...base, engineDisplacement: '' })).toContain('engine-displacement');
    expect(ids({ ...base, engineDisplacement: 'abc' })).toContain('engine-displacement');
  });
});
