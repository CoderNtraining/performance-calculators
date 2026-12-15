export type PowerBasis = 'crank' | 'wheel';
export type PlanFuel = 'pump_gas' | 'e85';
export type PlanUse = 'street' | 'track';
export type PlanDrivetrain = 'manual' | 'auto';
export type CamChoice = 'stock' | 'performance';
export type HeadsChoice = 'stock' | 'ported';
export type IntakeChoice = 'stock' | 'aftermarket';
export type ExhaustChoice = 'stock' | 'headers';
export type PowerAdder = 'none' | 'turbo' | 'supercharger';

export interface BuildPlan {
  v: 1;
  vehicleId: string;
  engineId: string;
  goalHp: number | null;
  basis: PowerBasis;
  fuel: PlanFuel;
  use: PlanUse;
  drivetrain: PlanDrivetrain;
  cam: CamChoice;
  heads: HeadsChoice;
  intake: IntakeChoice;
  exhaust: ExhaustChoice;
  powerAdder: PowerAdder;
  boostPsi: number;
  injectorId: string;
  pumpId: string;
  transmission: string;
  dutyCycle: number;
  railPsi: number;
  maxRpm: number;
  volumetricEfficiency: number;
}
