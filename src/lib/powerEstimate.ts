import { DYNO_REFERENCES, DynoReference } from '@/data/dyno-references';
import { getEngine } from '@/data/engines';
import { calculateTurboSizing } from '@/lib/calculators/turbo';
import {
  calculatorFuel,
  displacementIsIncomplete,
  displacementLabel,
  displacementOverrideCi,
} from '@/lib/displacement';
import { boostForMath, boostPsiUsed, dutyForMath, railForMath, rpmForMath, veForMath } from '@/lib/numericInputs';
import { inductionFromPlan } from '@/lib/powerRange';
import { BuildPlan } from '@/types/plan';

/**
 * A reference is close enough to quote when its similarity is at least this.
 * Below it, the number is the airflow calculator's rule of thumb, not an average of dyno sheets.
 */
export const MATCH_THRESHOLD = 0.6;

/**
 * Blank detail fields multiply the engine match by this floor.
 * Filling those fields raises the match. It does not add horsepower.
 */
export const COVERAGE_FLOOR = 0.86;

/** Checked bore or stroker with no usable cubic inches keeps this fraction of the displacement score. */
export const INCOMPLETE_DISPLACEMENT_FACTOR = 0.65;

export const ESTIMATE_DISCLAIMER =
  'This is solely an estimate based on the information provided. Actual results can vary greatly based on tune, dyno, and other environmental variables.';

const WEIGHTS = {
  displacement: 0.22,
  induction: 0.24,
  cam: 0.14,
  heads: 0.08,
  fuel: 0.12,
  tune: 0.06,
  ecu: 0.04,
  boost: 0.1,
} as const;

const DETAIL_FILLED: Array<(plan: BuildPlan) => boolean> = [
  (plan) => plan.tuneType !== '',
  (plan) => plan.ecuType !== '',
  (plan) => plan.converterBrand.trim() !== '' || plan.converterDiameter !== null || plan.converterStall !== null,
  (plan) => plan.wheelDiameter !== null || plan.wheelWidth !== null,
  (plan) => plan.tireSize.trim() !== '' || plan.tireDiameter !== null || plan.tireType !== '',
  (plan) => plan.brakeFront.trim() !== '' || plan.brakeRear.trim() !== '',
  (plan) => plan.rearEndType !== '' || plan.rearEndNotes.trim() !== '',
  (plan) => plan.gearRatio !== null,
  (plan) => plan.suspension !== '' || plan.suspensionNotes.trim() !== '',
];

export interface ScoredReference {
  reference: DynoReference;
  score: number;
}

export interface PowerEstimate {
  matchPercent: number;
  thresholdPercent: number;
  closeEnough: boolean;
  horsepowerMin: number;
  horsepowerMax: number;
  torqueMin: number | null;
  torqueMax: number | null;
  measurementLabel: string;
  references: ScoredReference[];
  disclaimer: string;
  prominentDisclaimer: boolean;
  note: string;
  displacementIncomplete: boolean;
}

function planLiters(plan: BuildPlan): number {
  const ci = displacementOverrideCi(plan);
  if (ci !== null) return ci / 61.0237;
  return getEngine(plan.engineId)?.liters ?? 5.3;
}

function closeness(planLitersValue: number, referenceLiters: number): number {
  const diff = Math.abs(planLitersValue - referenceLiters);
  if (diff <= 0.15) return 1;
  if (diff <= 0.45) return 0.5;
  return 0;
}

function displacementScore(plan: BuildPlan, referenceLiters: number): number {
  const score = closeness(planLiters(plan), referenceLiters);
  if (displacementIsIncomplete(plan)) return score * INCOMPLETE_DISPLACEMENT_FACTOR;
  return score;
}

function fuelScore(plan: BuildPlan, reference: DynoReference): number {
  const detail = plan.fuelDetail;
  if (reference.fuel === 'unknown') {
    if (detail === 'pump_91' || detail === 'pump_93') return 0.55;
    if (detail === 'race') return 0.3;
    if (detail === 'e85') return 0.2;
    return 0.15;
  }
  if (reference.fuel === 'pump_gas') {
    if (detail === 'pump_91' || detail === 'pump_93') return 1;
    if (detail === 'race') return 0.35;
    return 0;
  }
  if (detail === 'e85') return 1;
  if (detail === 'methanol') return 0.55;
  return 0;
}

function tuneScore(plan: BuildPlan): number {
  if (plan.tuneType === '') return 0;
  if (plan.tuneType === 'none') return 0.2;
  if (plan.tuneType === 'dyno') return 0.85;
  return 0.5;
}

function ecuScore(plan: BuildPlan): number {
  if (plan.ecuType === '') return 0;
  if (plan.ecuType === 'standalone' && plan.standaloneEcu === 'holley') return 0.8;
  if (plan.ecuType === 'standalone' && plan.standaloneEcu === '') return 0.4;
  if (plan.ecuType === 'standalone') return 0.55;
  if (plan.ecuType === 'stock') return 0.35;
  return 0.45;
}

function boostScore(plan: BuildPlan, reference: DynoReference): number {
  const userBoosted = plan.powerAdder !== 'none';
  const refBoosted = reference.induction === 'turbo' || reference.induction === 'supercharger';
  if (!userBoosted && !refBoosted) return 1;
  const boost = userBoosted ? boostPsiUsed(plan.boostPsi) : boostForMath(plan.boostPsi);
  if (userBoosted && refBoosted && reference.boostPsi !== undefined && boost !== null && Math.abs(boost - reference.boostPsi) <= 1) return 1;
  if (userBoosted && refBoosted) return 0.2;
  return 0;
}

/** 0 when the optional detail groups are blank, 1 when every group has something. */
export function fieldCoverage(plan: BuildPlan): number {
  const filled = DETAIL_FILLED.filter((filledField) => filledField(plan)).length;
  return filled / DETAIL_FILLED.length;
}

export function scoreReference(plan: BuildPlan, reference: DynoReference): number {
  const induction = inductionFromPlan(plan);
  const cam = plan.cam === 'stock' ? 'stock' : 'not_stock';
  const heads = plan.heads === 'stock' ? 'stock' : 'not_stock';
  const similarity =
    WEIGHTS.displacement * displacementScore(plan, reference.displacementLiters) +
    WEIGHTS.induction * (reference.induction === induction ? 1 : 0) +
    WEIGHTS.cam * (reference.cam === cam ? 1 : 0) +
    WEIGHTS.heads * (reference.heads === heads ? 1 : 0) +
    WEIGHTS.fuel * fuelScore(plan, reference) +
    WEIGHTS.tune * tuneScore(plan) +
    WEIGHTS.ecu * ecuScore(plan) +
    WEIGHTS.boost * boostScore(plan, reference);
  const coverage = COVERAGE_FLOOR + (1 - COVERAGE_FLOOR) * fieldCoverage(plan);
  return Math.round(similarity * coverage * 1000) / 1000;
}

export function ruleOfThumbCrankHp(plan: BuildPlan): number | null {
  const boostPsi = plan.powerAdder === 'none' ? 0 : boostPsiUsed(plan.boostPsi);
  const result = calculateTurboSizing({
    selectedModes: ['turbo'],
    sizingMode: 'boost',
    engineDisplacement: displacementLabel(plan),
    cylinderCount: 8,
    boostPsi,
    maxRpm: rpmForMath(plan.maxRpm),
    volumetricEfficiency: veForMath(plan.volumetricEfficiency),
    horsepowerType: 'crank',
    horsepower: plan.goalHp ?? 0,
    drivetrain: plan.drivetrain,
    fuelType: calculatorFuel(plan),
    baseFuelPressure: railForMath(plan.railPsi),
    injectorDutyCycle: dutyForMath(plan.dutyCycle),
  });
  if (!result) return null;
  return result.requiredAirflowLbMin * 10;
}

export function estimatePower(plan: BuildPlan): PowerEstimate {
  const scored = DYNO_REFERENCES
    .map((reference) => ({ reference, score: scoreReference(plan, reference) }))
    .sort((a, b) => b.score - a.score || a.reference.horsepower - b.reference.horsepower);
  const best = scored[0]?.score ?? 0;
  const close = scored.filter((item) => item.score >= MATCH_THRESHOLD);
  const matchPercent = Math.round(best * 100);
  const thresholdPercent = Math.round(MATCH_THRESHOLD * 100);
  const incomplete = displacementIsIncomplete(plan);
  const sizeNote = incomplete
    ? 'Bore or stroker is checked without a usable cubic-inch size, so the base engine is used and the match is lower.'
    : '';

  if (close.length > 0) {
    const horsepower = close.map((item) => item.reference.horsepower);
    const torque = close.flatMap((item) => (item.reference.torqueLbFt === undefined ? [] : [item.reference.torqueLbFt]));
    return {
      matchPercent,
      thresholdPercent,
      closeEnough: true,
      horsepowerMin: Math.min(...horsepower),
      horsepowerMax: Math.max(...horsepower),
      torqueMin: torque.length ? Math.min(...torque) : null,
      torqueMax: torque.length ? Math.max(...torque) : null,
      measurementLabel: 'Engine-dyno crank horsepower from the cited pulls below. Not converted to wheel horsepower, and not a factory rating.',
      references: close,
      disclaimer: ESTIMATE_DISCLAIMER,
      prominentDisclaimer: false,
      note: [sizeNote, 'Blank sections lower the match. Fuel and tune change the score. They are not added on top of the cited horsepower.'].filter(Boolean).join(' '),
      displacementIncomplete: incomplete,
    };
  }

  const thumb = ruleOfThumbCrankHp(plan);
  const rounded = thumb === null ? 0 : Math.round(thumb);
  return {
    matchPercent,
    thresholdPercent,
    closeEnough: false,
    horsepowerMin: rounded,
    horsepowerMax: rounded,
    torqueMin: null,
    torqueMax: null,
    measurementLabel: 'Rule of thumb from the airflow calculator: required pounds per minute times 10. Not a dyno result and not a factory rating.',
    references: scored.slice(0, 3),
    disclaimer: ESTIMATE_DISCLAIMER,
    prominentDisclaimer: true,
    note: [sizeNote, 'No cited dyno was close enough. Fuel and tune change the match. They are not a horsepower adder on this rule of thumb.'].filter(Boolean).join(' '),
    displacementIncomplete: incomplete,
  };
}
