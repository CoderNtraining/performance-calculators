import { BuildPlan } from '@/types/plan';

/**
 * Customer goals for a later picker. There is no goal UI yet.
 * Every field is optional for every goal. Turn a cell to 'required' later
 * and the validator will start enforcing it. Do not build accounts here.
 */
export const CUSTOMER_GOALS = ['more power', 'street/strip', 'towing', 'handling', 'full build quote'] as const;

export type CustomerGoal = (typeof CUSTOMER_GOALS)[number];

export const DEFAULT_CUSTOMER_GOAL: CustomerGoal = 'more power';

/** Fields a goal may require. Checkbox fields are always a yes/no choice, so "required" does not mean "must be checked". */
export const BUILD_FIELDS = [
  'vehicleId',
  'engineId',
  'goalHp',
  'basis',
  'use',
  'drivetrain',
  'transmission',
  'cam',
  'heads',
  'intake',
  'exhaust',
  'powerAdder',
  'boostPsi',
  'injectorId',
  'pumpId',
  'dutyCycle',
  'railPsi',
  'maxRpm',
  'volumetricEfficiency',
  'bore',
  'stroker',
  'totalCubicInches',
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
  'fuelDetail',
  'ecuType',
  'standaloneEcu',
  'tuneType',
  'ecuNotes',
] as const satisfies readonly (keyof BuildPlan)[];

export type BuildFieldKey = (typeof BUILD_FIELDS)[number];

export type FieldRequirement = 'optional' | 'required';

export type FieldRequirementMap = Record<CustomerGoal, Record<BuildFieldKey, FieldRequirement>>;

function allOptional(): Record<BuildFieldKey, FieldRequirement> {
  return Object.fromEntries(BUILD_FIELDS.map((field) => [field, 'optional'])) as Record<BuildFieldKey, FieldRequirement>;
}

export const FIELD_REQUIREMENTS: FieldRequirementMap = {
  'more power': allOptional(),
  'street/strip': allOptional(),
  towing: allOptional(),
  handling: allOptional(),
  'full build quote': allOptional(),
};
