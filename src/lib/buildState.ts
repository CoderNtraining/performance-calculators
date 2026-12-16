import { getVehicle } from '@/data/engines';
import {
  BuildPlan,
  CamChoice,
  ExhaustChoice,
  HeadsChoice,
  IntakeChoice,
  PlanDrivetrain,
  PlanFuel,
  FuelDetail,
  EcuType,
  StandaloneEcu,
  TuneType,
  TireType,
  RearEndType,
  SuspensionSetup,
  PlanUse,
  PowerAdder,
  PowerBasis,
} from '@/types/plan';

export const DEFAULT_PLAN: BuildPlan = {
  v: 1,
  vehicleId: 'ls-swap',
  engineId: 'lm7',
  goalHp: 500,
  basis: 'crank',
  fuel: 'pump_gas',
  use: 'street',
  drivetrain: 'manual',
  cam: 'stock',
  heads: 'stock',
  intake: 'stock',
  exhaust: 'stock',
  powerAdder: 'none',
  boostPsi: 8,
  injectorId: '',
  pumpId: '',
  transmission: '',
  dutyCycle: 85,
  railPsi: 43.5,
  railBoostReferenced: true,
  maxRpm: 6500,
  volumetricEfficiency: 90,
  bore: false,
  stroker: false,
  totalCubicInches: null,
  converterBrand: '',
  converterDiameter: null,
  converterStall: null,
  wheelDiameter: null,
  wheelWidth: null,
  tireSize: '',
  tireDiameter: null,
  tireType: '',
  brakeFront: '',
  brakeRear: '',
  rearEndType: '',
  rearEndNotes: '',
  gearRatio: null,
  suspension: '',
  suspensionNotes: '',
  fuelDetail: 'pump_93',
  ecuType: '',
  standaloneEcu: '',
  tuneType: '',
  ecuNotes: '',
};

function oneOf<T extends string>(value: string | null | undefined, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Undefined keeps the default. Null and any finite number are kept. Nothing is forced into a min/max. */
function keptNumber(value: number | null | undefined, fallback: number): number | null {
  if (value === undefined) return fallback;
  if (value === null || !Number.isFinite(value)) return null;
  return value;
}

/** Empty stays empty. A finite number is kept, including 0, negatives, and values above 3000. */
export function parseGoalHp(value: number | string | null | undefined): number | null {
  if (value === undefined) return DEFAULT_PLAN.goalHp;
  if (value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return null;
  return numeric;
}

export function goalHpInRange(value: number | null): boolean {
  return value !== null && value >= 1 && value <= 3000;
}

export function normalizePlan(partial: Partial<BuildPlan> | null | undefined): BuildPlan {
  const vehicle = getVehicle(partial?.vehicleId ?? '') ?? getVehicle(DEFAULT_PLAN.vehicleId)!;
  const engineId = vehicle.engineIds.includes(partial?.engineId ?? '')
    ? (partial?.engineId as string)
    : vehicle.engineIds[0];
  const goalProvided = partial != null && Object.prototype.hasOwnProperty.call(partial, 'goalHp');

  const plan: BuildPlan = {
    v: 1,
    vehicleId: vehicle.id,
    engineId,
    goalHp: goalProvided ? parseGoalHp(partial?.goalHp) : DEFAULT_PLAN.goalHp,
    basis: oneOf<PowerBasis>(partial?.basis, ['crank', 'wheel'], DEFAULT_PLAN.basis),
    fuel: oneOf<PlanFuel>(partial?.fuel, ['pump_gas', 'e85'], DEFAULT_PLAN.fuel),
    use: oneOf<PlanUse>(partial?.use, ['street', 'track'], DEFAULT_PLAN.use),
    drivetrain: oneOf<PlanDrivetrain>(partial?.drivetrain, ['manual', 'auto'], DEFAULT_PLAN.drivetrain),
    cam: oneOf<CamChoice>(partial?.cam, ['stock', 'performance'], DEFAULT_PLAN.cam),
    heads: oneOf<HeadsChoice>(partial?.heads, ['stock', 'ported'], DEFAULT_PLAN.heads),
    intake: oneOf<IntakeChoice>(partial?.intake, ['stock', 'aftermarket'], DEFAULT_PLAN.intake),
    exhaust: oneOf<ExhaustChoice>(partial?.exhaust, ['stock', 'headers'], DEFAULT_PLAN.exhaust),
    powerAdder: oneOf<PowerAdder>(partial?.powerAdder, ['none', 'turbo', 'supercharger'], DEFAULT_PLAN.powerAdder),
    boostPsi: keptNumber(partial?.boostPsi, DEFAULT_PLAN.boostPsi ?? 0),
    injectorId: typeof partial?.injectorId === 'string' ? partial.injectorId : '',
    pumpId: typeof partial?.pumpId === 'string' ? partial.pumpId : '',
    transmission: typeof partial?.transmission === 'string' ? partial.transmission : '',
    dutyCycle: keptNumber(partial?.dutyCycle, DEFAULT_PLAN.dutyCycle ?? 85),
    railPsi: keptNumber(partial?.railPsi, DEFAULT_PLAN.railPsi ?? 43.5),
    railBoostReferenced: partial?.railBoostReferenced !== false,
    maxRpm: keptNumber(partial?.maxRpm, DEFAULT_PLAN.maxRpm ?? 6500),
    volumetricEfficiency: keptNumber(partial?.volumetricEfficiency, DEFAULT_PLAN.volumetricEfficiency ?? 90),
    bore: partial?.bore === true,
    stroker: partial?.stroker === true,
    totalCubicInches: optionalOrNull(partial?.totalCubicInches),
    converterBrand: text(partial?.converterBrand, 40),
    converterDiameter: optionalOrNull(partial?.converterDiameter),
    converterStall: optionalOrNull(partial?.converterStall),
    wheelDiameter: optionalOrNull(partial?.wheelDiameter),
    wheelWidth: optionalOrNull(partial?.wheelWidth),
    tireSize: text(partial?.tireSize, 24),
    tireDiameter: optionalOrNull(partial?.tireDiameter),
    tireType: oneOf<TireType>(partial?.tireType, ['', 'radial', 'drag-radial', 'slick'], ''),
    brakeFront: text(partial?.brakeFront, 40),
    brakeRear: text(partial?.brakeRear, 40),
    rearEndType: oneOf<RearEndType>(partial?.rearEndType, ['', '8.8', '9-inch', '12-bolt', 'dana-60', 'other'], ''),
    rearEndNotes: text(partial?.rearEndNotes, 80),
    gearRatio: optionalOrNull(partial?.gearRatio),
    suspension: oneOf<SuspensionSetup>(partial?.suspension, ['', 'stock', 'lowered', 'drag', 'handling'], ''),
    suspensionNotes: text(partial?.suspensionNotes, 80),
    fuelDetail: oneOf<FuelDetail>(
      partial?.fuelDetail,
      ['pump_91', 'pump_93', 'e85', 'race', 'methanol'],
      partial?.fuel === 'e85' ? 'e85' : 'pump_93',
    ),
    ecuType: oneOf<EcuType>(partial?.ecuType, ['', 'stock', 'standalone', 'other'], ''),
    standaloneEcu: oneOf<StandaloneEcu>(partial?.standaloneEcu, ['', 'holley', 'fueltech', 'haltech', 'ms3', 'other'], ''),
    tuneType: oneOf<TuneType>(partial?.tuneType, ['', 'dyno', 'mail-order', 'none'], ''),
    ecuNotes: text(partial?.ecuNotes, 200),
  };
  plan.fuel = plan.fuelDetail === 'e85' || plan.fuelDetail === 'methanol' ? 'e85' : 'pump_gas';
  return plan;
}

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePlan(plan: BuildPlan): string {
  return toBase64Url(JSON.stringify(normalizePlan(plan)));
}

export function decodePlan(encoded: string | null | undefined): BuildPlan | null {
  if (!encoded) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(encoded)) as Partial<BuildPlan>;
    if (parsed.v !== 1) return null;
    return normalizePlan(parsed);
  } catch {
    return null;
  }
}

function optionalOrNull(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  return Number.isFinite(value) ? value : null;
}

function text(value: string | null | undefined, max = 80): string {
  return (value ?? '').trim().slice(0, max);
}

function optionalNumber(params: URLSearchParams, key: string): number | null | undefined {
  if (!params.has(key)) return undefined;
  const raw = (params.get(key) ?? '').trim();
  if (raw === '') return null;
  const numeric = Number(raw);
  return Number.isFinite(numeric) ? numeric : null;
}

export function planToSearchParams(plan: BuildPlan): URLSearchParams {
  const params = new URLSearchParams();
  params.set('vehicle', plan.vehicleId);
  params.set('engine', plan.engineId);
  params.set('goal', plan.goalHp === null ? '' : String(plan.goalHp));
  params.set('basis', plan.basis);
  params.set('fuel', plan.fuel);
  params.set('use', plan.use);
  params.set('drivetrain', plan.drivetrain);
  params.set('cam', plan.cam);
  params.set('heads', plan.heads);
  params.set('intake', plan.intake);
  params.set('exhaust', plan.exhaust);
  params.set('adder', plan.powerAdder);
  params.set('boost', plan.boostPsi === null ? '' : String(plan.boostPsi));
  params.set('duty', plan.dutyCycle === null ? '' : String(plan.dutyCycle));
  params.set('rail', plan.railPsi === null ? '' : String(plan.railPsi));
  params.set('rpm', plan.maxRpm === null ? '' : String(plan.maxRpm));
  params.set('ve', plan.volumetricEfficiency === null ? '' : String(plan.volumetricEfficiency));
  if (plan.injectorId) params.set('injector', plan.injectorId);
  if (plan.pumpId) params.set('pump', plan.pumpId);
  if (plan.transmission) params.set('transmission', plan.transmission);
  return params;
}

export function planFromSearchParams(params: URLSearchParams): BuildPlan {
  const encoded = decodePlan(params.get('b'));
  if (encoded) return encoded;

  const hasExplicit = ['vehicle', 'engine', 'goal', 'basis', 'fuel', 'adder', 'duty', 'rail', 'rpm', 've'].some((key) => params.has(key));
  if (!hasExplicit) return DEFAULT_PLAN;

  return normalizePlan({
    vehicleId: params.get('vehicle') ?? undefined,
    engineId: params.get('engine') ?? undefined,
    ...(params.has('goal') ? { goalHp: parseGoalHp(params.get('goal')) } : {}),
    basis: (params.get('basis') as PowerBasis | null) ?? undefined,
    fuel: (params.get('fuel') as PlanFuel | null) ?? undefined,
    use: (params.get('use') as PlanUse | null) ?? undefined,
    drivetrain: (params.get('drivetrain') as PlanDrivetrain | null) ?? undefined,
    cam: (params.get('cam') as CamChoice | null) ?? undefined,
    heads: (params.get('heads') as HeadsChoice | null) ?? undefined,
    intake: (params.get('intake') as IntakeChoice | null) ?? undefined,
    exhaust: (params.get('exhaust') as ExhaustChoice | null) ?? undefined,
    powerAdder: (params.get('adder') as PowerAdder | null) ?? undefined,
    boostPsi: optionalNumber(params, 'boost'),
    injectorId: params.get('injector') ?? undefined,
    pumpId: params.get('pump') ?? undefined,
    transmission: params.get('transmission') ?? undefined,
    dutyCycle: optionalNumber(params, 'duty'),
    railPsi: optionalNumber(params, 'rail'),
    maxRpm: optionalNumber(params, 'rpm'),
    volumetricEfficiency: optionalNumber(params, 've'),
  });
}

export function sharePath(plan: BuildPlan, pathname: string): string {
  const params = planToSearchParams(plan);
  params.set('b', encodePlan(plan));
  return `${pathname}?${params.toString()}`;
}

/** Once an embed is open, later URL updates must not turn it off. */
export function keepEmbedMode(alreadyEmbedded: boolean, embedParam: string | null): boolean {
  return alreadyEmbedded || embedParam === '1';
}

/**
 * The iframe address keeps embed=1 so the widget stays in embed mode.
 * The link given to the visitor does not, so opening it outside the frame
 * shows the normal shop or consumer page.
 */
export function shareTargets(plan: BuildPlan, pathname: string, embedded: boolean): { framePath: string; sharePath: string } {
  const publicPath = sharePath(plan, pathname);
  if (!embedded) return { framePath: publicPath, sharePath: publicPath };
  const params = planToSearchParams(plan);
  params.set('b', encodePlan(plan));
  params.set('embed', '1');
  return {
    framePath: `${pathname}?${params.toString()}`,
    sharePath: publicPath,
  };
}
