import { NumericCalculationInput } from '@/types/calculator';
import { normalizePlan, planToSearchParams } from '@/lib/buildState';
import { BuildPlan } from '@/types/plan';

export interface QuestionSpec {
  slug: string;
  title: string;
  description: string;
  kind: 'fuel' | 'airflow' | 'checklist';
  /** Planner query string. Numbers on the page come from the calculators, not from this copy. */
  plannerHref: string;
  input: NumericCalculationInput;
}

function questionHref(partial: Partial<BuildPlan>): string {
  const params = planToSearchParams(normalizePlan(partial));
  params.set('from', 'question');
  return `/?${params.toString()}`;
}

const fuelBase = {
  selectedModes: ['fuel'] as NumericCalculationInput['selectedModes'],
  sizingMode: 'hp' as const,
  engineDisplacement: '5.3L',
  cylinderCount: 8,
  boostPsi: 0,
  maxRpm: 6500,
  volumetricEfficiency: 90,
  drivetrain: 'manual' as const,
  baseFuelPressure: 43.5,
  injectorDutyCycle: 85,
};

export const questions: QuestionSpec[] = [
  {
    slug: 'injector-size-for-600-hp-ls',
    title: 'Injector size for a 600 hp LS',
    description: 'Fuel-calculator result for 600 crank horsepower on a pump-gas LS, with the duty cycle and rail pressure used to get there.',
    kind: 'fuel',
    plannerHref: questionHref({
      vehicleId: 'ls-swap',
      engineId: 'lm7',
      goalHp: 600,
      basis: 'crank',
      fuel: 'pump_gas',
      dutyCycle: 85,
      railPsi: 43.5,
      maxRpm: 6500,
      volumetricEfficiency: 90,
    }),
    input: {
      ...fuelBase,
      horsepowerType: 'crank',
      horsepower: 600,
      fuelType: 'pump_gas',
    },
  },
  {
    slug: 'injector-size-for-600-hp-ls-e85',
    title: 'Injector size for a 600 hp LS on E85',
    description: 'Same 600 crank-horsepower LS goal on E85, using the fuel calculator\'s E85 brake-specific fuel consumption.',
    kind: 'fuel',
    plannerHref: questionHref({
      vehicleId: 'ls-swap',
      engineId: 'lm7',
      goalHp: 600,
      basis: 'crank',
      fuel: 'e85',
      dutyCycle: 85,
      railPsi: 43.5,
      maxRpm: 6500,
      volumetricEfficiency: 90,
    }),
    input: {
      ...fuelBase,
      horsepowerType: 'crank',
      horsepower: 600,
      fuelType: 'e85',
    },
  },
  {
    slug: 'fuel-pump-for-e85-ls',
    title: 'Fuel pump for an E85 LS',
    description: 'What the fuel calculator requires a pump to support for a 500 crank-horsepower E85 LS. No uncited pump flow is stated.',
    kind: 'fuel',
    plannerHref: questionHref({
      vehicleId: 'ls-swap',
      engineId: 'lm7',
      goalHp: 500,
      basis: 'crank',
      fuel: 'e85',
      dutyCycle: 85,
      railPsi: 43.5,
      maxRpm: 6500,
      volumetricEfficiency: 90,
    }),
    input: {
      ...fuelBase,
      horsepowerType: 'crank',
      horsepower: 500,
      fuelType: 'e85',
    },
  },
  {
    slug: 'turbo-airflow-for-a-5-3',
    title: 'Turbo airflow for a 5.3',
    description: 'Required turbo airflow from the existing airflow calculator for a 5.3L at a stated boost, redline, and volumetric efficiency.',
    kind: 'airflow',
    plannerHref: questionHref({
      vehicleId: 'ls-swap',
      engineId: 'lm7',
      goalHp: 500,
      basis: 'crank',
      fuel: 'pump_gas',
      powerAdder: 'turbo',
      boostPsi: 10,
      dutyCycle: 85,
      railPsi: 43.5,
      maxRpm: 6500,
      volumetricEfficiency: 90,
    }),
    input: {
      selectedModes: ['turbo'],
      sizingMode: 'boost',
      engineDisplacement: '5.3L',
      cylinderCount: 8,
      boostPsi: 10,
      maxRpm: 6500,
      volumetricEfficiency: 90,
      horsepowerType: 'crank',
      horsepower: 500,
      drivetrain: 'manual',
      fuelType: 'pump_gas',
      baseFuelPressure: 43.5,
      injectorDutyCycle: 85,
    },
  },
  {
    slug: 'what-else-for-an-ls-swap',
    title: 'What else an LS swap needs at 500 hp',
    description: 'Supporting-parts flags for a 500 crank-horsepower 5.3 swap, using calculator output where there is a number and a checklist where there is not.',
    kind: 'checklist',
    plannerHref: questionHref({
      vehicleId: 'ls-swap',
      engineId: 'lm7',
      goalHp: 500,
      basis: 'crank',
      fuel: 'pump_gas',
      dutyCycle: 85,
      railPsi: 43.5,
      maxRpm: 6500,
      volumetricEfficiency: 90,
    }),
    input: {
      ...fuelBase,
      selectedModes: ['fuel', 'turbo'],
      horsepowerType: 'crank',
      horsepower: 500,
      fuelType: 'pump_gas',
    },
  },
];

export function getQuestion(slug: string): QuestionSpec | undefined {
  return questions.find((question) => question.slug === slug);
}
