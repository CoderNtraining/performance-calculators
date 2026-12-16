import {
  BUILD_FIELDS,
  BuildFieldKey,
  CUSTOMER_GOALS,
  CustomerGoal,
  DEFAULT_CUSTOMER_GOAL,
  FIELD_REQUIREMENTS,
  FieldRequirementMap,
} from '@/config/field-requirements';
import { CUBIC_INCH_MAX, CUBIC_INCH_MIN } from '@/lib/displacement';
import { BuildPlan } from '@/types/plan';

/**
 * Total cubic inches applies only after bore or stroker is checked.
 * A required cubic-inch field with neither box checked is not missing.
 */
export function fieldIsFilled(plan: BuildPlan, field: BuildFieldKey): boolean {
  if (field === 'totalCubicInches') {
    if (!plan.bore && !plan.stroker) return true;
    const ci = plan.totalCubicInches;
    return ci !== null && ci >= CUBIC_INCH_MIN && ci <= CUBIC_INCH_MAX;
  }
  if (field === 'goalHp') return plan.goalHp !== null;
  if (field === 'bore' || field === 'stroker') return true;

  const value = plan[field];
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return Number.isFinite(value);
  return value !== null && value !== undefined;
}

export function isKnownCustomerGoal(value: string): value is CustomerGoal {
  return (CUSTOMER_GOALS as readonly string[]).includes(value);
}

export function isFieldRequired(
  goal: CustomerGoal,
  field: BuildFieldKey,
  requirements: FieldRequirementMap = FIELD_REQUIREMENTS,
): boolean {
  return requirements[goal][field] === 'required';
}

export function missingRequiredFields(
  plan: BuildPlan,
  goal: CustomerGoal = DEFAULT_CUSTOMER_GOAL,
  requirements: FieldRequirementMap = FIELD_REQUIREMENTS,
): BuildFieldKey[] {
  return BUILD_FIELDS.filter((field) => isFieldRequired(goal, field, requirements) && !fieldIsFilled(plan, field));
}

export function fieldError(
  plan: BuildPlan,
  field: BuildFieldKey,
  goal: CustomerGoal = DEFAULT_CUSTOMER_GOAL,
  requirements: FieldRequirementMap = FIELD_REQUIREMENTS,
): string | null {
  if (!isFieldRequired(goal, field, requirements) || fieldIsFilled(plan, field)) return null;
  if (field === 'totalCubicInches') {
    return `Enter total cubic inches from ${CUBIC_INCH_MIN} to ${CUBIC_INCH_MAX}.`;
  }
  if (field === 'goalHp') return 'Enter a horsepower goal from 1 to 3000.';
  return 'This field is required for the selected goal.';
}
