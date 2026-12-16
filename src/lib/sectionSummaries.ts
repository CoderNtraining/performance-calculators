import { getEngine, getVehicle } from '@/data/engines';
import { displacementOverrideCi } from '@/lib/displacement';
import { BuildPlan } from '@/types/plan';

export interface FormSection {
  id: string;
  title: string;
  defaultOpen: boolean;
}

/** Vehicle and engine start open. Every other section starts collapsed. */
export const FORM_SECTIONS: FormSection[] = [
  { id: 'vehicle', title: 'Vehicle', defaultOpen: true },
  { id: 'engine', title: 'Engine', defaultOpen: true },
  { id: 'power-goal', title: 'Horsepower goal', defaultOpen: false },
  { id: 'fuel-tune', title: 'Fuel and tune', defaultOpen: false },
  { id: 'engine-parts', title: 'Cam, heads, and power', defaultOpen: false },
  { id: 'fuel-system', title: 'Fuel system', defaultOpen: false },
  { id: 'drivetrain', title: 'Transmission and converter', defaultOpen: false },
  { id: 'wheels', title: 'Wheels and tires', defaultOpen: false },
  { id: 'brakes', title: 'Brakes', defaultOpen: false },
  { id: 'rear-end', title: 'Rear end and gears', defaultOpen: false },
  { id: 'suspension', title: 'Suspension', defaultOpen: false },
];

/** Optional details that start empty. Progress counts these, not the prefilled selects. */
export const OPTIONAL_DETAIL_FIELDS = [
  'bore',
  'stroker',
  'totalCubicInches',
  'injectorId',
  'pumpId',
  'transmission',
  'converterBrand',
  'converterDiameter',
  'converterStall',
  'wheelDiameter',
  'wheelWidth',
  'tireSize',
  'tireDiameter',
  'tireType',
  'brakeFront',
  'brakeRear',
  'rearEndType',
  'rearEndNotes',
  'gearRatio',
  'suspension',
  'suspensionNotes',
  'ecuType',
  'standaloneEcu',
  'tuneType',
  'ecuNotes',
] as const satisfies readonly (keyof BuildPlan)[];

const FUEL_LABEL: Record<BuildPlan['fuelDetail'], string> = {
  pump_91: 'Pump 91',
  pump_93: 'Pump 93',
  e85: 'E85',
  race: 'Race gas',
  methanol: 'Methanol',
};

const ECU_LABEL: Record<Exclude<BuildPlan['ecuType'], ''>, string> = {
  stock: 'Stock ECU',
  standalone: 'Standalone ECU',
  other: 'Other ECU',
};

const TUNE_LABEL: Record<Exclude<BuildPlan['tuneType'], ''>, string> = {
  dyno: 'Dyno tune',
  'mail-order': 'Mail-order tune',
  none: 'No tune',
};

function ratio(filled: number, total: number, detail?: string): string {
  const count = `${filled} of ${total} filled`;
  return detail ? `${detail} · ${count}` : count;
}

function textFilled(value: string): boolean {
  return value.trim().length > 0;
}

export function optionalDetailProgress(plan: BuildPlan): { filled: number; total: number } {
  const filled = OPTIONAL_DETAIL_FIELDS.filter((field) => {
    const value = plan[field];
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.trim().length > 0;
    return value !== null;
  }).length;
  return { filled, total: OPTIONAL_DETAIL_FIELDS.length };
}

export function sectionSummary(sectionId: string, plan: BuildPlan): string {
  switch (sectionId) {
    case 'vehicle':
      return getVehicle(plan.vehicleId)?.name ?? 'Vehicle not set';
    case 'engine': {
      const name = getEngine(plan.engineId)?.name ?? 'Engine not set';
      const mods = [plan.bore ? 'bore' : '', plan.stroker ? 'stroker' : ''].filter(Boolean);
      const ci = displacementOverrideCi(plan);
      if (ci !== null) return `${name} · ${ci} ci`;
      if (mods.length > 0) return `${name} · ${mods.join(' and ')} · base size`;
      return name;
    }
    case 'power-goal':
      if (plan.goalHp === null) return '0 of 1 filled';
      return `${plan.goalHp} ${plan.basis} hp · ${plan.use}`;
    case 'fuel-tune': {
      const filled = 1
        + (plan.ecuType ? 1 : 0)
        + (plan.tuneType ? 1 : 0)
        + (textFilled(plan.ecuNotes) ? 1 : 0);
      const detail = [
        FUEL_LABEL[plan.fuelDetail],
        plan.ecuType ? ECU_LABEL[plan.ecuType] : '',
        plan.tuneType ? TUNE_LABEL[plan.tuneType] : '',
      ].filter(Boolean).join(' · ');
      return ratio(filled, 4, detail);
    }
    case 'engine-parts': {
      const adder = plan.powerAdder === 'none'
        ? 'no power adder'
        : `${plan.powerAdder} at ${plan.boostPsi === null ? 'boost not set' : `${plan.boostPsi} psi`}`;
      return `${plan.cam} cam · ${plan.heads} heads · ${adder}`;
    }
    case 'fuel-system': {
      const picked = (plan.injectorId ? 1 : 0) + (plan.pumpId ? 1 : 0);
      const detail = picked === 0 ? 'No injector or pump' : `${picked} part${picked === 1 ? '' : 's'} picked`;
      const duty = plan.dutyCycle === null ? 'duty not set' : `${plan.dutyCycle}% duty`;
      const rail = plan.railPsi === null ? 'rail not set' : `${plan.railPsi} psi`;
      return `${detail} · ${duty} · ${rail}`;
    }
    case 'drivetrain': {
      const filled = (plan.transmission ? 1 : 0)
        + (textFilled(plan.converterBrand) ? 1 : 0)
        + (plan.converterDiameter !== null ? 1 : 0)
        + (plan.converterStall !== null ? 1 : 0);
      const detail = plan.transmission ? plan.transmission.toUpperCase() : undefined;
      return ratio(filled, 4, detail);
    }
    case 'wheels': {
      const filled = (plan.wheelDiameter !== null ? 1 : 0)
        + (plan.wheelWidth !== null ? 1 : 0)
        + (textFilled(plan.tireSize) ? 1 : 0)
        + (plan.tireDiameter !== null ? 1 : 0)
        + (plan.tireType ? 1 : 0);
      return ratio(filled, 5, textFilled(plan.tireSize) ? plan.tireSize : undefined);
    }
    case 'brakes': {
      const filled = (textFilled(plan.brakeFront) ? 1 : 0) + (textFilled(plan.brakeRear) ? 1 : 0);
      const detail = [plan.brakeFront, plan.brakeRear].filter((item) => item.trim()).join(' / ');
      return ratio(filled, 2, detail || undefined);
    }
    case 'rear-end': {
      const filled = (plan.rearEndType ? 1 : 0) + (textFilled(plan.rearEndNotes) ? 1 : 0) + (plan.gearRatio !== null ? 1 : 0);
      const detail = [
        plan.rearEndType,
        plan.gearRatio !== null ? `${plan.gearRatio} gear` : '',
      ].filter(Boolean).join(' · ');
      return ratio(filled, 3, detail || undefined);
    }
    case 'suspension': {
      const filled = (plan.suspension ? 1 : 0) + (textFilled(plan.suspensionNotes) ? 1 : 0);
      return ratio(filled, 2, plan.suspension || undefined);
    }
    default:
      return '';
  }
}
