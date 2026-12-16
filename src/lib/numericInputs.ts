/** Injector flow in the fuel calculator is rated at this pressure. An empty rail uses it and does not scale flow. */
export const RAIL_RATED_PSI = 43.5;
export const DUTY_WHEN_EMPTY = 85;
export const RPM_WHEN_EMPTY = 6500;
export const VE_WHEN_EMPTY = 90;

/** A typed rail outside this band is kept and the form shows a warning. It is not rewritten. */
export const RAIL_USUAL_MIN_PSI = 20;
export const RAIL_USUAL_MAX_PSI = 150;

export function isDraftAllowed(raw: string, allowDecimal: boolean): boolean {
  if (raw === '') return true;
  return allowDecimal ? /^\d*\.?\d*$/.test(raw) : /^\d*$/.test(raw);
}

/** Empty and a lone decimal commit as blank. A finished number is kept, including values outside the old 20–80 clamp. */
export function commitDraftNumber(raw: string, allowDecimal: boolean): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '.') return null;
  if (!isDraftAllowed(trimmed, allowDecimal)) return null;
  const numeric = Number(trimmed);
  return Number.isFinite(numeric) ? numeric : null;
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

export function boostForMath(value: number | null): number {
  if (value === null || !Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function railWarning(value: number | null): string | null {
  if (value === null) return null;
  if (!Number.isFinite(value) || value <= 0) {
    return 'Enter a pressure above 0 psi, or leave the field empty to use the 43.5 psi injector rating. The field is not changed for you.';
  }
  if (value < RAIL_USUAL_MIN_PSI || value > RAIL_USUAL_MAX_PSI) {
    return 'Kept as entered. Port injection is often 43.5–70 psi, and returnless systems are often near 58 psi. Boost-referenced and direct-injection rails can sit outside 20–150 psi.';
  }
  return null;
}

export function dutyWarning(value: number | null): string | null {
  if (value === null || value <= 0) return null;
  if (value < 50 || value > 100) {
    return 'Kept as entered. Injector duty is often 65–85%. The calculator uses this number as entered.';
  }
  return null;
}

export function rpmWarning(value: number | null): string | null {
  if (value === null || value <= 0) return null;
  if (value < 1000 || value > 12000) {
    return 'Kept as entered. Airflow math usually uses a redline from 1,000 to 12,000 rpm.';
  }
  return null;
}

export function veWarning(value: number | null): string | null {
  if (value === null || value <= 0) return null;
  if (value < 40 || value > 120) {
    return 'Kept as entered. Volumetric efficiency for these calculators is often 40–120%.';
  }
  return null;
}

export function boostWarning(value: number | null): string | null {
  if (value === null || value < 0) return null;
  if (value > 45) {
    return 'Kept as entered. Street boost is often under 45 psi. The calculator uses this number as entered.';
  }
  return null;
}
