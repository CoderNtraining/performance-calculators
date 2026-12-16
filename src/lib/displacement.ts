import { getEngine } from '@/data/engines';
import { BuildPlan } from '@/types/plan';

export const CUBIC_INCH_MIN = 200;
export const CUBIC_INCH_MAX = 700;

/** Bore or stroker asks for a finished size. The number itself stays optional. */
export function usesDisplacementOverride(plan: Pick<BuildPlan, 'bore' | 'stroker'>): boolean {
  return plan.bore || plan.stroker;
}

export function cubicInchesInRange(ci: number | null): ci is number {
  return ci !== null && ci >= CUBIC_INCH_MIN && ci <= CUBIC_INCH_MAX;
}

/** Cubic inches that replace the base engine. Null keeps the base engine. */
export function displacementOverrideCi(plan: Pick<BuildPlan, 'bore' | 'stroker' | 'totalCubicInches'>): number | null {
  if (!usesDisplacementOverride(plan)) return null;
  if (!cubicInchesInRange(plan.totalCubicInches)) return null;
  return plan.totalCubicInches;
}

/** Bore or stroker is on, but the size was left blank or outside 200–700. */
export function displacementIsIncomplete(plan: Pick<BuildPlan, 'bore' | 'stroker' | 'totalCubicInches'>): boolean {
  return usesDisplacementOverride(plan) && displacementOverrideCi(plan) === null;
}

export function displacementHint(plan: Pick<BuildPlan, 'bore' | 'stroker' | 'totalCubicInches'>): string | null {
  if (!displacementIsIncomplete(plan)) return null;
  if (plan.totalCubicInches === null) {
    return 'Cubic inches are blank, so this uses the base engine size and a lower match %.';
  }
  return `Enter ${CUBIC_INCH_MIN}–${CUBIC_INCH_MAX} cubic inches to replace the base engine. This number is outside that range, so the base size is used and the match % is lower.`;
}

export function displacementLabel(plan: BuildPlan): string {
  const override = displacementOverrideCi(plan);
  if (override !== null) return `${override}ci`;
  return getEngine(plan.engineId)?.displacementLabel ?? '5.3L';
}

export function calculatorFuel(plan: Pick<BuildPlan, 'fuelDetail'>): 'pump_gas' | 'e85' {
  return plan.fuelDetail === 'e85' || plan.fuelDetail === 'methanol' ? 'e85' : 'pump_gas';
}

/**
 * Direct-drive road speed. The 336 constant converts tire diameter in inches and rpm
 * to mph at a 1:1 transmission ratio: (rpm × diameter) / (gear × 336).
 */
export function roadSpeedMph(rpm: number, tireDiameterInches: number, gearRatio: number): number | null {
  if (rpm < 1000 || rpm > 12000) return null;
  if (tireDiameterInches < 15 || tireDiameterInches > 45) return null;
  if (gearRatio < 2 || gearRatio > 6.5) return null;
  return (rpm * tireDiameterInches) / (gearRatio * 336);
}
