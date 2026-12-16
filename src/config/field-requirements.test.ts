import { describe, expect, it } from 'vitest';
import {
  BUILD_FIELDS,
  CUSTOMER_GOALS,
  FIELD_REQUIREMENTS,
  FieldRequirementMap,
} from '@/config/field-requirements';
import { normalizePlan } from '@/lib/buildState';
import { fieldError, missingRequiredFields } from '@/lib/fieldValidation';

describe('field requirements', () => {
  it('keeps every field optional for every customer goal', () => {
    for (const goal of CUSTOMER_GOALS) {
      for (const field of BUILD_FIELDS) {
        expect(FIELD_REQUIREMENTS[goal][field]).toBe('optional');
      }
    }
  });

  it('does not require cubic inches while they are optional, even if bore is checked', () => {
    const plan = normalizePlan({ bore: true, stroker: true, totalCubicInches: null, goalHp: null });
    expect(missingRequiredFields(plan, 'full build quote')).toEqual([]);
    expect(fieldError(plan, 'totalCubicInches', 'street/strip')).toBeNull();
    expect(fieldError(plan, 'goalHp', 'towing')).toBeNull();
  });

  it('reads a required field from the config that is passed in', () => {
    const requirements = structuredClone(FIELD_REQUIREMENTS) as FieldRequirementMap;
    requirements['full build quote'].totalCubicInches = 'required';
    requirements['more power'].goalHp = 'required';
    const plan = normalizePlan({ bore: true, totalCubicInches: null, goalHp: null });
    expect(missingRequiredFields(plan, 'full build quote', requirements)).toContain('totalCubicInches');
    expect(fieldError(plan, 'totalCubicInches', 'full build quote', requirements)).toMatch(/200/);
    expect(missingRequiredFields(plan, 'more power', requirements)).toEqual(['goalHp']);
    expect(missingRequiredFields(plan, 'handling', requirements)).toEqual([]);
  });
});
