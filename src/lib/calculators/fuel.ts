import { FUEL_SYSTEMS } from '@/data/fuelSystems';
import { INJECTORS } from '@/data/injectors';
import { FuelCalculationResult, InjectorProduct, FuelSystemProduct, NumericCalculationInput } from '@/types/calculator';

const DRIVETRAIN_LOSS = {
  manual: 0.15,
  auto: 0.18,
} as const;

const BSFC_BY_FUEL = {
  pump_gas: 0.5,
  e85: 0.7,
} as const;

/** Injector flow in this calculator is rated at 43.5 psi. */
export const INJECTOR_RATED_PRESSURE_PSI = 43.5;
/** cc/min per lb/hr used by this calculator. */
export const CC_PER_LB_HR = 10.5;
/** Extra injector capacity applied after the pressure correction. */
export const INJECTOR_MARGIN = 1.1;

export interface InjectorDemand {
  estimatedCrankHp: number;
  bsfc: number;
  dutyCycle: number;
  lbHrPerInjector: number;
  ccAtRatedPressure: number;
  ratedPressurePsi: number;
  pressureRatio: number;
  ccAtRailPressure: number;
  requiredInjectorCcMin: number;
}

/**
 * Boost-referenced: the regulator holds injector differential at the rail setting.
 * Returnless: manifold boost reduces that differential (rail − boost).
 * A blank, zero, or negative rail uses the 43.5 psi rating and does not scale flow.
 */
export function injectorDifferentialPsi(input: {
  baseFuelPressure: number | null;
  boostPsi?: number | null;
  boostReferenced?: boolean;
}): number {
  const entered = input.baseFuelPressure;
  const base = entered !== null && entered > 0 ? entered : INJECTOR_RATED_PRESSURE_PSI;
  if (input.boostReferenced !== false) return base;
  const boost = input.boostPsi !== null && input.boostPsi !== undefined && input.boostPsi > 0 ? input.boostPsi : 0;
  return base - boost;
}

export function explainInjectorDemand(input: {
  horsepower: number;
  horsepowerType: 'crank' | 'rwhp';
  drivetrain: 'manual' | 'auto';
  fuelType: 'pump_gas' | 'e85';
  cylinderCount: number;
  injectorDutyCycle: number;
  baseFuelPressure: number | null;
  boostPsi?: number | null;
  boostReferenced?: boolean;
}): InjectorDemand {
  const drivetrainLoss = DRIVETRAIN_LOSS[input.drivetrain];
  const bsfc = BSFC_BY_FUEL[input.fuelType];
  const estimatedCrankHp = input.horsepowerType === 'rwhp' ? input.horsepower / (1 - drivetrainLoss) : input.horsepower;
  const dutyCycle = input.injectorDutyCycle / 100;
  const lbHrPerInjector = (estimatedCrankHp * bsfc) / (input.cylinderCount * dutyCycle);
  const ccAtRatedPressure = lbHrPerInjector * CC_PER_LB_HR;
  const railPsi = injectorDifferentialPsi(input);
  const pressureRatio = railPsi > 0 ? Math.sqrt(railPsi / INJECTOR_RATED_PRESSURE_PSI) : 1;
  const ccAtRailPressure = ccAtRatedPressure / pressureRatio;
  const requiredInjectorCcMin = ccAtRailPressure * INJECTOR_MARGIN;

  return {
    estimatedCrankHp,
    bsfc,
    dutyCycle,
    lbHrPerInjector,
    ccAtRatedPressure,
    ratedPressurePsi: INJECTOR_RATED_PRESSURE_PSI,
    pressureRatio,
    ccAtRailPressure,
    requiredInjectorCcMin,
  };
}

export function calculateFuelSystem(input: NumericCalculationInput): FuelCalculationResult | null {
  const demand = explainInjectorDemand(input);
  const estimatedCrankHp = demand.estimatedCrankHp;
  const requiredWithMargin = demand.requiredInjectorCcMin;

  const compatibleInjectors = INJECTORS.filter((injector) => injector.fuels.includes(input.fuelType));
  const customerInjectors = compatibleInjectors.filter(i => i.source === 'customer').sort((a, b) => a.cc - b.cc);
  const affiliateInjectors = compatibleInjectors.filter(i => i.source === 'affiliate').sort((a, b) => a.cc - b.cc);

  let injectorRecommendation: InjectorProduct;
  let alternativeInjector: InjectorProduct | undefined;

  const customerMatched = customerInjectors.find((injector) => injector.cc >= requiredWithMargin);
  const affiliateMatched = affiliateInjectors.find((injector) => injector.cc >= requiredWithMargin);

  if (customerMatched) {
    injectorRecommendation = customerMatched;
    alternativeInjector = affiliateMatched;
  } else if (affiliateMatched) {
    injectorRecommendation = affiliateMatched;
  } else {
    // fallback to largest
    injectorRecommendation = compatibleInjectors.sort((a, b) => b.cc - a.cc)[0];
  }

  const fuelSystems = FUEL_SYSTEMS.filter(s => s.compatibleFuels.includes(input.fuelType));
  const customerFuelSystems = fuelSystems.filter(s => s.source === 'customer').sort((a, b) => a.maxHp - b.maxHp);
  const affiliateFuelSystems = fuelSystems.filter(s => s.source === 'affiliate').sort((a, b) => a.maxHp - b.maxHp);

  let fuelSystemRecommendation: FuelSystemProduct;
  let alternativeFuelSystem: FuelSystemProduct | undefined;

  const customerFuelMatched = customerFuelSystems.find((system) => system.maxHp >= estimatedCrankHp);
  const affiliateFuelMatched = affiliateFuelSystems.find((system) => system.maxHp >= estimatedCrankHp);

  if (customerFuelMatched) {
    fuelSystemRecommendation = customerFuelMatched;
    alternativeFuelSystem = affiliateFuelMatched;
  } else if (affiliateFuelMatched) {
    fuelSystemRecommendation = affiliateFuelMatched;
  } else {
    // fallback
    fuelSystemRecommendation = fuelSystems.sort((a, b) => b.maxHp - a.maxHp)[0];
  }

  return {
    estimatedCrankHp,
    requiredInjectorCcMin: requiredWithMargin,
    injectorRecommendation,
    alternativeInjector,
    injectorAtLimit: injectorRecommendation.cc < requiredWithMargin * 1.05,
    noExactInjectorMatch: !customerMatched && !affiliateMatched,
    fuelSystemRecommendation,
    alternativeFuelSystem,
    fuelSystemNearLimit: estimatedCrankHp >= fuelSystemRecommendation.maxHp * 0.92,
  };
}
