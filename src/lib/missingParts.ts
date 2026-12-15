import { highestFactoryHp } from '@/lib/powerRange';
import { explainInjectorDemand } from '@/lib/calculators/fuel';
import { BuildPlan } from '@/types/plan';
import { FuelSystemProduct, InjectorProduct } from '@/types/products';

export type LimitSeverity = 'missing' | 'limit' | 'check';

export interface LimitFlag {
  id: string;
  severity: LimitSeverity;
  title: string;
  detail: string;
}

const TRANSMISSION_LABELS: Record<string, string> = {
  '4l60e': '4L60E',
  '4l80e': '4L80E',
  '6l80e': '6L80E',
  t56: 'T56',
  tr6060: 'TR-6060',
  other: 'the transmission you named',
};

export function listLimitFlags(
  plan: BuildPlan,
  injector: InjectorProduct | undefined,
  pump: FuelSystemProduct | undefined,
): LimitFlag[] {
  const flags: LimitFlag[] = [];
  if (plan.goalHp === null) {
    return [{
      id: 'goal-missing',
      severity: 'missing',
      title: 'Horsepower goal is empty',
      detail: 'Enter a goal from 1 to 3000 hp. Fuel and limit checks wait until there is a goal.',
    }];
  }

  const demand = explainInjectorDemand({
    horsepower: plan.goalHp,
    horsepowerType: plan.basis === 'wheel' ? 'rwhp' : 'crank',
    drivetrain: plan.drivetrain,
    fuelType: plan.fuel,
    cylinderCount: 8,
    injectorDutyCycle: plan.dutyCycle,
    baseFuelPressure: plan.railPsi,
  });
  const crankText = `${Math.round(demand.estimatedCrankHp)} crank hp`;

  if (!injector) {
    flags.push({
      id: 'injectors-missing',
      severity: 'missing',
      title: 'Injectors are not selected',
      detail: `The fuel calculator calls for about ${demand.requiredInjectorCcMin.toFixed(1)} cc per injector at these inputs (${crankText}, ${plan.dutyCycle}% duty, ${plan.railPsi} psi rail, ${plan.fuel === 'e85' ? 'E85' : 'pump gas'}). That number includes the calculator's 10% margin.`,
    });
  } else if (injector.cc < demand.requiredInjectorCcMin) {
    flags.push({
      id: 'injectors-short',
      severity: 'limit',
      title: 'Selected injector is short of the calculator',
      detail: `${injector.name} is ${injector.cc} cc in the example catalog. The fuel calculator calls for ${demand.requiredInjectorCcMin.toFixed(1)} cc at these inputs.`,
    });
  }

  if (!pump) {
    flags.push({
      id: 'pump-missing',
      severity: 'missing',
      title: 'Fuel pump is not selected',
      detail: `The fuel calculator's crank figure for this goal is ${crankText}. Pick a pump the manufacturer rates for at least that on this fuel. This dataset has no cited pump-flow test for the goal.`,
    });
  } else if (pump.maxHp < demand.estimatedCrankHp) {
    flags.push({
      id: 'pump-short',
      severity: 'limit',
      title: 'Selected pump is short of the goal',
      detail: `${pump.name} is stored at ${pump.maxHp} hp in the example catalog. The fuel calculator puts this goal at ${crankText}. That stored ceiling is below the goal.`,
    });
  } else {
    flags.push({
      id: 'pump-uncited',
      severity: 'check',
      title: 'Confirm the pump rating',
      detail: `${pump.name} is an example catalog row with a stored ceiling of ${pump.maxHp} hp. That ceiling shipped with the calculator and is not a cited measurement. The goal still needs support for ${crankText}.`,
    });
  }

  if (!plan.transmission) {
    flags.push({
      id: 'transmission-missing',
      severity: 'missing',
      title: 'Transmission is not selected',
      detail: 'BuildIQ does not have a cited torque limit for these transmissions. Add the one you will use, then confirm it can hold the goal before ordering hard parts.',
    });
  } else {
    const name = TRANSMISSION_LABELS[plan.transmission] ?? 'This transmission';
    flags.push({
      id: 'transmission-uncited',
      severity: 'check',
      title: 'Transmission limit is not cited',
      detail: `${name} is on the plan. BuildIQ does not have a cited torque capacity for it, so this is a reminder to check with a builder, not a rated limit.`,
    });
  }

  const factory = highestFactoryHp(plan.engineId);
  if (factory && demand.estimatedCrankHp > factory.horsepower) {
    const basisNote = plan.basis === 'wheel'
      ? ` ${Math.round(demand.estimatedCrankHp)} crank hp uses this calculator's drivetrain-loss assumption (${plan.drivetrain === 'manual' ? '15% manual' : '18% auto'}), not a measurement.`
      : '';
    flags.push({
      id: 'internals',
      severity: 'limit',
      title: 'Goal is above the highest stored factory rating',
      detail: `The highest GM rating stored for this engine is ${factory.horsepower} hp (${factory.summary}).${basisNote} BuildIQ does not have a cited failure point for the stock pistons, rods, or bearings.`,
    });
  }

  if (plan.powerAdder !== 'none' && plan.boostPsi <= 0) {
    flags.push({
      id: 'boost-missing',
      severity: 'missing',
      title: 'Boost is not set',
      detail: 'Airflow sizing needs a boost pressure. The turbo calculator is not run until boost is greater than 0.',
    });
  }

  if (plan.vehicleId === 'ls-swap') {
    flags.push({
      id: 'swap-checklist',
      severity: 'check',
      title: 'Swap checklist',
      detail: 'Common gaps on LS swaps: ECU and tune, harness, mounts, cooling, and accessory brackets. This is a checklist, not a horsepower claim.',
    });
  }

  if (plan.powerAdder !== 'none') {
    flags.push({
      id: 'boost-support',
      severity: 'check',
      title: 'Boost support checklist',
      detail: 'Confirm a tune, fueling, and whether the kit needs an intercooler. No extra horsepower is added for those items here.',
    });
  }

  return flags;
}
