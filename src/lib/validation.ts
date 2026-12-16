import { CalculationInput } from '@/types/calculator';
import { parseEngineDisplacement } from './parsing';

export type CalculatorFieldError = { id: string; message: string };

function push(errors: CalculatorFieldError[], id: string, message: string) {
  if (!errors.some((error) => error.id === id && error.message === message)) {
    errors.push({ id, message });
  }
}

/** Every calculator validation message, tied to the input that is on screen. */
export function calculatorFieldErrors(input: CalculationInput): CalculatorFieldError[] {
  const errors: CalculatorFieldError[] = [];
  const turbo = input.selectedModes.includes('turbo');
  const fuel = input.selectedModes.includes('fuel');
  const hpId = turbo && input.sizingMode === 'boost' ? 'calculator-horsepower-boost' : 'calculator-horsepower';
  const boostId = fuel && !turbo
    ? 'calculator-boost-fuel'
    : input.sizingMode === 'hp'
      ? 'calculator-boost-advanced'
      : 'calculator-boost';

  if (!parseEngineDisplacement(input.engineDisplacement)) {
    push(errors, 'engine-displacement', 'Engine displacement must be a valid value such as 5.3L or 408ci. Blank, zero, and negative values are not used.');
  }

  if (input.cylinderCount === null) {
    push(errors, 'calculator-cylinders', 'Cylinder count is blank. Enter a count greater than 0.');
  } else if (input.cylinderCount < 1) {
    push(errors, 'calculator-cylinders', 'Cylinder count must be greater than 0. This number is kept and is not used.');
  }

  const horsepowerShown = fuel || turbo;
  if (horsepowerShown) {
    if (input.horsepower === null) {
      push(errors, hpId, input.sizingMode === 'hp'
        ? 'Horsepower goal is required when sizing by HP.'
        : 'Horsepower is blank. Enter a horsepower goal.');
    } else if (input.horsepower <= 0) {
      push(errors, hpId, 'Horsepower must be greater than 0. This number is kept and is not used.');
    }
  }

  if (turbo || fuel) {
    const boostGoal = turbo && input.sizingMode === 'boost';
    if (input.boostPsi === null) {
      push(errors, boostId, boostGoal
        ? 'Boost PSI goal is required when sizing by Boost.'
        : 'Boost pressure is blank.');
    } else if (input.boostPsi < 0) {
      push(errors, boostId, 'Negative boost is kept and is not used.');
    } else if (input.boostPsi === 0 && boostGoal) {
      push(errors, boostId, 'Boost PSI goal is required when sizing by Boost.');
    } else if (input.boostPsi > 45) {
      push(errors, boostId, 'Boost pressure above 45 PSI is uncommon for street setups. This number is kept and is not used until it is 45 or below.');
    }
  }

  if (input.maxRpm === null) push(errors, 'calculator-rpm', 'Max RPM is blank. Enter a redline of at least 1,000.');
  else if (input.maxRpm < 1000) push(errors, 'calculator-rpm', 'Max RPM should be at least 1000. This number is kept and is not used.');
  else if (input.maxRpm > 12000) push(errors, 'calculator-rpm', 'Max RPM above 12000 is likely out of practical limits. This number is kept and is not used.');

  if (input.volumetricEfficiency === null) {
    push(errors, 'calculator-ve', 'Volumetric efficiency is blank. Enter a value from 1 to 120.');
  } else if (input.volumetricEfficiency <= 0 || input.volumetricEfficiency > 120) {
    push(errors, 'calculator-ve', 'Volumetric efficiency must be between 1 and 120. This number is kept and is not used.');
  }

  if (input.baseFuelPressure !== null && input.baseFuelPressure <= 0) {
    push(errors, 'base-fuel-pressure', 'Base fuel pressure must be greater than 0, or leave it blank to use the 43.5 psi rating.');
  }
  if (input.injectorDutyCycle === null) {
    push(errors, 'calculator-duty', 'Injector duty is blank. Enter a duty from 1 to 100.');
  } else if (input.injectorDutyCycle <= 0 || input.injectorDutyCycle > 100) {
    push(errors, 'calculator-duty', 'Injector duty cycle must be between 1 and 100. This number is kept and is not used.');
  } else if (input.injectorDutyCycle > 95) {
    push(errors, 'calculator-duty', 'Injector duty cycle above 95% may cause reliability issues.');
  }

  if (input.selectedModes.length === 0) {
    push(errors, 'calculator-horsepower', 'Select at least one calculator module.');
  }

  return errors;
}

export function validateInputs(input: CalculationInput): string[] {
  return calculatorFieldErrors(input).map((error) => error.message);
}

export const CALCULATOR_ADVANCED_FIELDS = new Set([
  'calculator-cylinders',
  'calculator-rpm',
  'calculator-ve',
  'calculator-duty',
  'base-fuel-pressure',
  'calculator-boost-advanced',
  'calculator-horsepower-boost',
  'calculator-boost-fuel',
]);
