import { FuelSystemProduct, InjectorProduct, TurboProduct } from './products';

export type CalculatorMode = 'turbo' | 'fuel';
export type SizingMode = 'hp' | 'boost';
export type { FuelSystemProduct, InjectorProduct, TurboProduct };

export interface WarningItem {
  id: string;
  message: string;
}

/** Values after the form has committed usable numbers. Blank and invalid entries never reach this. */
export type NumericCalculationInput = Omit<
  CalculationInput,
  'cylinderCount' | 'boostPsi' | 'maxRpm' | 'volumetricEfficiency' | 'horsepower' | 'injectorDutyCycle'
> & {
  cylinderCount: number;
  boostPsi: number;
  maxRpm: number;
  volumetricEfficiency: number;
  horsepower: number;
  injectorDutyCycle: number;
};

export interface CalculationInput {
  selectedModes: CalculatorMode[];
  sizingMode: SizingMode;
  engineDisplacement: string;
  cylinderCount: number | null;
  boostPsi: number | null;
  maxRpm: number | null;
  volumetricEfficiency: number | null;
  horsepowerType: 'crank' | 'rwhp';
  horsepower: number | null;
  drivetrain: 'manual' | 'auto';
  fuelType: 'pump_gas' | 'e85';
  baseFuelPressure: number | null;
  injectorDutyCycle: number | null;
}

export interface TurboFallbackSpecs {
  requiredAirflowLbMin: number;
  compressorInducerRangeMm: string;
  turbineExducerRangeMm: string;
  recommendedArRange: string;
  note: string;
}

export interface TurboBoostRow {
  boostPsi: number;
  pressureRatio: number;
  estimatedCrankHp: number;
}

export interface TurboCalculationResult {
  requiredAirflowLbMin: number;
  pressureRatio: number;
  recommendedTurbos: TurboProduct[];
  alternativeTurbos?: TurboProduct[];
  fallbackTurbo?: TurboProduct;
  fallbackSpecs?: TurboFallbackSpecs;
  boostEstimateRows: TurboBoostRow[];
}

export interface FuelCalculationResult {
  estimatedCrankHp: number;
  requiredInjectorCcMin: number;
  injectorRecommendation: InjectorProduct;
  alternativeInjector?: InjectorProduct;
  injectorAtLimit: boolean;
  noExactInjectorMatch: boolean;
  fuelSystemRecommendation: FuelSystemProduct;
  alternativeFuelSystem?: FuelSystemProduct;
  fuelSystemNearLimit: boolean;
}

export interface CalculationResult {
  turbo?: TurboCalculationResult;
  fuel?: FuelCalculationResult;
  warnings: WarningItem[];
}
