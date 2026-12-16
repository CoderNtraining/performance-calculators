import { CITED_BUILDS, CitedBuild, InductionClass } from '@/data/citedBuilds';
import { BuildPlan } from '@/types/plan';

export interface SampleRange {
  minHp: number;
  maxHp: number;
  minTorqueLbFt: number | null;
  maxTorqueLbFt: number | null;
  samples: CitedBuild[];
}

export interface PowerRangeResult {
  induction: InductionClass;
  cam: 'stock' | 'not_stock';
  /** Samples that match engine, induction, cam, fuel, and the requested crank/wheel basis. */
  headline: SampleRange | null;
  /** Same setup, but the source never names the fuel. Not part of `headline`. */
  fuelUnstated: SampleRange | null;
  /** Same setup, measured on the other basis (engine dyno vs wheel). Not converted. */
  otherBasis: CitedBuild[];
  nearMisses: Array<{ build: CitedBuild; reason: string }>;
  factoryForVehicle: CitedBuild[];
  factoryOther: CitedBuild[];
  emptyMessage: string | null;
}

export function inductionFromPlan(plan: Pick<BuildPlan, 'powerAdder' | 'cam' | 'heads' | 'intake' | 'exhaust'>): InductionClass {
  if (plan.powerAdder === 'turbo') return 'turbo';
  if (plan.powerAdder === 'supercharger') return 'supercharger';
  if (plan.heads !== 'stock' && plan.cam !== 'stock') return 'heads_cam';
  if (plan.heads !== 'stock') return 'heads_cam';
  if (plan.cam !== 'stock') return 'cam';
  if (plan.intake !== 'stock' || plan.exhaust !== 'stock') return 'bolt_on';
  return 'stock';
}

export function camFromPlan(plan: Pick<BuildPlan, 'cam'>): 'stock' | 'not_stock' {
  return plan.cam === 'stock' ? 'stock' : 'not_stock';
}

export function citedDynoCopy(count: number, basis: 'crank' | 'wheel'): { title: string; note: string } {
  const kind = basis === 'wheel' ? 'wheel-dyno' : 'engine-dyno';
  if (count === 1) {
    return {
      title: '1 cited build',
      note: `One cited ${kind} result matches this fuel. This is a single pull, not a range. Your engine can land elsewhere.`,
    };
  }
  return {
    title: 'Cited dyno range',
    note: `Estimate from ${count} cited ${kind} results that match this fuel. Your engine can land outside this span.`,
  };
}

export function rangeOf(samples: CitedBuild[]): SampleRange | null {
  if (samples.length === 0) return null;
  const torques = samples.flatMap((sample) => (sample.torqueLbFt === undefined ? [] : [sample.torqueLbFt]));
  return {
    minHp: Math.min(...samples.map((sample) => sample.horsepower)),
    maxHp: Math.max(...samples.map((sample) => sample.horsepower)),
    minTorqueLbFt: torques.length ? Math.min(...torques) : null,
    maxTorqueLbFt: torques.length ? Math.max(...torques) : null,
    samples,
  };
}

/** A cited boost is the same setting only inside this window. Wider gaps stay out of the range. */
export const BOOST_MATCH_WINDOW_PSI = 1;

export function lookupPowerRange(plan: Pick<BuildPlan, 'engineId' | 'vehicleId' | 'fuel' | 'basis' | 'powerAdder' | 'cam' | 'heads' | 'intake' | 'exhaust' | 'boostPsi'>): PowerRangeResult {
  const induction = inductionFromPlan(plan);
  const cam = camFromPlan(plan);
  const wantsWheel = plan.basis === 'wheel';

  const matched: CitedBuild[] = [];
  const unstated: CitedBuild[] = [];
  const otherBasis: CitedBuild[] = [];
  const nearMisses: Array<{ build: CitedBuild; reason: string }> = [];
  const factoryForVehicle: CitedBuild[] = [];
  const factoryOther: CitedBuild[] = [];

  for (const build of CITED_BUILDS) {
    if (!build.engineIds.includes(plan.engineId)) continue;

    if (build.measurement === 'manufacturer_rated') {
      if (build.vehicleIds?.includes(plan.vehicleId)) factoryForVehicle.push(build);
      else factoryOther.push(build);
      continue;
    }

    if (build.induction !== induction) {
      nearMisses.push({
        build,
        reason: `Source setup is ${build.induction.replaceAll('_', ' ')}, not ${induction.replaceAll('_', ' ')}.`,
      });
      continue;
    }

    if (build.cam !== cam) {
      nearMisses.push({
        build,
        reason: cam === 'stock'
          ? 'Source used a cam swap. It is not included in a stock-cam range.'
          : 'Source kept the stock cam. It is not included in a performance-cam range.',
      });
      continue;
    }

    const planBoost = plan.boostPsi ?? 0;
    if (build.boostPsi !== undefined && Math.abs(planBoost - build.boostPsi) > BOOST_MATCH_WINDOW_PSI) {
      nearMisses.push({
        build,
        reason: `Source peak boost was ${build.boostPsi} psi, not ${planBoost} psi.`,
      });
      continue;
    }

    const isWheel = build.measurement === 'wheel_dyno';
    if (wantsWheel !== isWheel) {
      otherBasis.push(build);
      continue;
    }

    if (build.fuel === 'unknown') unstated.push(build);
    else if (build.fuel === plan.fuel) matched.push(build);
    else {
      nearMisses.push({
        build,
        reason: `Source fuel is ${build.fuel === 'pump_gas' ? 'pump gas' : 'E85'}, not the fuel selected here.`,
      });
    }
  }

  const headline = rangeOf(matched);
  const fuelUnstated = rangeOf(unstated);
  const fuelName = plan.fuel === 'pump_gas' ? 'pump gas' : 'E85';
  const basisName = wantsWheel ? 'wheel' : 'crank';

  let emptyMessage: string | null = null;
  if (!headline) {
    emptyMessage = `No cited ${basisName}-horsepower dyno in this dataset matches this engine, this parts mix, and ${fuelName}.`;
    if (fuelUnstated) {
      emptyMessage += ' Results that match the parts but never name the fuel are listed separately and are not treated as a fuel-specific range.';
    }
    if (otherBasis.length) {
      emptyMessage += wantsWheel
        ? ' Engine-dyno results are listed separately and are not converted to wheel horsepower.'
        : ' Wheel-dyno results are listed separately and are not converted to crank horsepower.';
    }
    if (nearMisses.some((miss) => miss.reason.startsWith('Source peak boost'))) {
      emptyMessage += ' A cited pull was left out because its stated boost does not match the boost on this plan.';
    }
  }

  return {
    induction,
    cam,
    headline,
    fuelUnstated,
    otherBasis,
    nearMisses,
    factoryForVehicle,
    factoryOther,
    emptyMessage,
  };
}

export function highestFactoryHp(engineId: string): CitedBuild | null {
  const rated = CITED_BUILDS.filter(
    (build) => build.engineIds.includes(engineId) && build.measurement === 'manufacturer_rated',
  );
  if (!rated.length) return null;
  return rated.reduce((best, build) => (build.horsepower > best.horsepower ? build : best));
}
