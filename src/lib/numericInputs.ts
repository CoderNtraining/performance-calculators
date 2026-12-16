/** Injector flow in the fuel calculator is rated at this pressure. An empty rail uses it and does not scale flow. */
export const RAIL_RATED_PSI = 43.5;
export const DUTY_WHEN_EMPTY = 85;
export const RPM_WHEN_EMPTY = 6500;
export const VE_WHEN_EMPTY = 90;

/** A typed rail outside this band is kept and the form shows a warning. It is not rewritten. */
export const RAIL_USUAL_MIN_PSI = 20;
export const RAIL_USUAL_MAX_PSI = 150;

export type DraftCommit =
  | { status: 'empty' }
  | { status: 'number'; value: number }
  | { status: 'invalid' };

/**
 * The whole string must be a plain decimal. Scientific notation, letters, and extra
 * characters are invalid. Nothing is stripped or rewritten into a different number.
 */
export function commitDraftNumber(raw: string, allowDecimal = true): DraftCommit {
  const trimmed = raw.trim();
  if (trimmed === '') return { status: 'empty' };
  const pattern = allowDecimal ? /^-?(?:\d+\.?\d*|\.\d+)$/ : /^-?\d+$/;
  if (!pattern.test(trimmed)) return { status: 'invalid' };
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { status: 'invalid' };
  return { status: 'number', value };
}

export function invalidNumberMessage(raw: string, blankUses: string): string {
  return `“${raw.trim()}” is not a valid number, so it is left out of the math. Blank uses ${blankUses}.`;
}

export function positiveOr(value: number | null, fallback: number): number {
  if (value === null || !Number.isFinite(value) || value <= 0) return fallback;
  return value;
}

export function railForMath(value: number | null): number {
  return positiveOr(value, RAIL_RATED_PSI);
}

export function dutyForMath(value: number | null): number {
  return positiveOr(value, DUTY_WHEN_EMPTY);
}

export function rpmForMath(value: number | null): number {
  return positiveOr(value, RPM_WHEN_EMPTY);
}

export function veForMath(value: number | null): number {
  return positiveOr(value, VE_WHEN_EMPTY);
}

/** Null and negative boost are excluded. They are not coerced to 0. */
export function boostForMath(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value < 0) return null;
  return value;
}

/**
 * Blank, rejected text (stored as null), and negative boost use 8 psi.
 * An explicit 0 stays 0. A positive number is used as entered.
 */
export function boostPsiUsed(value: number | null, whenMissing = 8): number {
  if (value !== null && Number.isFinite(value) && value >= 0) return value;
  return whenMissing;
}

export type NumericNote = { message: string; error: boolean };

export function railWarning(value: number | null): NumericNote | null {
  if (value === null) return null;
  if (!Number.isFinite(value) || value <= 0) {
    return { error: true, message: '0 psi and negative pressures are not used. The calculator is using the 43.5 psi injector rating. The text you typed is unchanged.' };
  }
  if (value < RAIL_USUAL_MIN_PSI || value > RAIL_USUAL_MAX_PSI) {
    return { error: false, message: 'Kept as entered. Port injection is often 43.5–70 psi, and returnless systems are often near 58 psi. Boost-referenced and direct-injection rails can sit outside 20–150 psi.' };
  }
  return null;
}

export function dutyWarning(value: number | null): NumericNote | null {
  if (value === null) return null;
  if (!Number.isFinite(value) || value <= 0) {
    return { error: true, message: '0% and negative duty are not used. The calculator is using 85%. The text you typed is unchanged.' };
  }
  if (value < 50 || value > 100) {
    return { error: false, message: 'Kept as entered. Injector duty is often 65–85%. The calculator uses this number as entered.' };
  }
  return null;
}

export function rpmWarning(value: number | null): NumericNote | null {
  if (value === null) return null;
  if (!Number.isFinite(value) || value <= 0) {
    return { error: true, message: '0 rpm and negative redline are not used. The calculator is using 6,500 rpm. The text you typed is unchanged.' };
  }
  if (value < 1000 || value > 12000) {
    return { error: false, message: 'Kept as entered. Airflow math usually uses a redline from 1,000 to 12,000 rpm.' };
  }
  return null;
}

export function veWarning(value: number | null): NumericNote | null {
  if (value === null) return null;
  if (!Number.isFinite(value) || value <= 0) {
    return { error: true, message: '0% and negative volumetric efficiency are not used. The calculator is using 90%. The text you typed is unchanged.' };
  }
  if (value < 40 || value > 120) {
    return { error: false, message: 'Kept as entered. Volumetric efficiency for these calculators is often 40–120%.' };
  }
  return null;
}

export function boostWarning(value: number | null): NumericNote | null {
  if (value === null) return null;
  if (value < 0) {
    return { error: true, message: 'Negative boost isn’t used, and it is not treated as 0 psi. The calculator is still using 8 psi. The text you typed is unchanged.' };
  }
  if (value > 45) {
    return { error: false, message: 'Kept as entered. Street boost is often under 45 psi. The calculator uses this number as entered.' };
  }
  return null;
}

export function goalHpError(value: number | null): string | null {
  if (value === null) return null;
  if (value < 1 || value > 3000) {
    return 'Horsepower goal must be from 1 to 3000. This number is kept and is not used.';
  }
  return null;
}

export function cubicInchError(value: number | null): string | null {
  if (value === null) return null;
  if (value < 200 || value > 700) {
    return 'Total cubic inches must be from 200 to 700. This number is kept and is not used. The base engine size is used instead.';
  }
  return null;
}

export function positiveNumberError(value: number | null, label: string): string | null {
  if (value === null || value > 0) return null;
  return `${label} must be a positive number. This value is kept and is not used.`;
}

export function calculatorNumberError(value: number | null, label: string, detail: string): string | null {
  if (value === null) return null;
  if (value <= 0) return `${label} ${detail} This number is kept and is not used.`;
  return null;
}
