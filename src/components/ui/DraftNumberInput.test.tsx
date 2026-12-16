/** @vitest-environment happy-dom */
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { explainInjectorDemand } from '@/lib/calculators/fuel';
import { commitDraftNumber, dutyForMath, dutyWarning, rpmForMath, rpmWarning, veForMath, veWarning } from '@/lib/numericInputs';
import { DraftNumberInput } from '@/components/ui/DraftNumberInput';

function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function Harness({
  initial,
  allowDecimal = true,
  invalid = false,
  inputId = 'rail-psi',
}: {
  initial: number | null;
  allowDecimal?: boolean;
  invalid?: boolean;
  inputId?: string;
}) {
  const [value, setValue] = useState<number | null>(initial);
  return (
    <>
      <DraftNumberInput
        id={inputId}
        label="Value"
        allowDecimal={allowDecimal}
        invalid={invalid}
        blankUses="the usual default"
        value={value}
        onCommit={setValue}
      />
      <output id="stored">{value === null ? 'empty' : String(value)}</output>
    </>
  );
}

async function renderField(props: { initial: number | null; allowDecimal?: boolean; invalid?: boolean; inputId?: string }) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(<Harness {...props} />);
  });
  const input = document.getElementById(props.inputId ?? 'rail-psi') as HTMLInputElement;
  return {
    input,
    stored: () => document.getElementById('stored')?.textContent,
    root,
    host,
  };
}

async function commit(input: HTMLInputElement, raw: string) {
  await act(async () => {
    input.focus();
    setInput(input, raw);
    input.blur();
  });
}

describe('rail pressure draft input', () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  it('keeps a partial 5 while typing and commits 58 on blur', async () => {
    const field = await renderField({ initial: 43.5 });
    await act(async () => {
      field.input.focus();
      setInput(field.input, '');
      setInput(field.input, '5');
    });
    expect(field.input.value).toBe('5');
    expect(field.stored()).toBe('43.5');
    expect(field.stored()).not.toBe('20');

    await act(async () => {
      setInput(field.input, '58');
      field.input.blur();
    });
    expect(field.input.value).toBe('58');
    expect(field.stored()).toBe('58');
    expect(field.stored()).not.toBe('80');
    field.root.unmount();
    field.host.remove();
  });

  it('keeps invalid text exactly as typed and leaves it out of the math', async () => {
    expect(commitDraftNumber('-10')).toEqual({ status: 'number', value: -10 });
    expect(commitDraftNumber('1e3')).toEqual({ status: 'invalid' });
    expect(commitDraftNumber('abc')).toEqual({ status: 'invalid' });
    expect(commitDraftNumber('-5')).toEqual({ status: 'number', value: -5 });
    expect(commitDraftNumber('6500.5', false)).toEqual({ status: 'invalid' });
    expect(commitDraftNumber('6500.5', true)).toEqual({ status: 'number', value: 6500.5 });

    const rail = await renderField({ initial: 43.5 });
    await commit(rail.input, '-10');
    expect(rail.input.value).toBe('-10');
    expect(rail.stored()).toBe('-10');
    rail.root.unmount();

    const scientific = await renderField({ initial: 43.5, inputId: 'sci' });
    await commit(scientific.input, '1e3');
    expect(scientific.input.value).toBe('1e3');
    expect(scientific.input.getAttribute('aria-invalid')).toBe('true');
    expect(scientific.stored()).toBe('empty');
    expect(scientific.host.textContent).toMatch(/left out of the math/);
    scientific.root.unmount();

    const letters = await renderField({ initial: null, inputId: 'letters' });
    await commit(letters.input, 'abc');
    expect(letters.input.value).toBe('abc');
    expect(letters.input.getAttribute('aria-invalid')).toBe('true');
    expect(letters.stored()).toBe('empty');
    letters.root.unmount();

    const redline = await renderField({ initial: 6500, allowDecimal: false, inputId: 'redline' });
    await commit(redline.input, '6500.5');
    expect(redline.input.value).toBe('6500.5');
    expect(redline.input.value).not.toBe('65005');
    expect(redline.stored()).toBe('empty');
    expect(redline.input.getAttribute('aria-invalid')).toBe('true');
    redline.root.unmount();
  });

  it('warns when duty, redline, or VE is 0 instead of using that zero', () => {
    expect(dutyWarning(0)).toMatch(/using 85%/);
    expect(rpmWarning(0)).toMatch(/6,500 rpm/);
    expect(veWarning(0)).toMatch(/90%/);
    expect(dutyForMath(0)).toBe(85);
    expect(dutyForMath(-5)).toBe(85);
    expect(rpmForMath(0)).toBe(6500);
    expect(veForMath(0)).toBe(90);
    const demand = (duty: number) => explainInjectorDemand({
      horsepowerType: 'crank',
      horsepower: 600,
      drivetrain: 'manual',
      fuelType: 'pump_gas',
      cylinderCount: 8,
      baseFuelPressure: 43.5,
      injectorDutyCycle: duty,
    }).requiredInjectorCcMin;
    const at85 = demand(dutyForMath(-5));
    const at5 = demand(5);
    expect(at5).toBeGreaterThan(6000);
    expect(at85).toBeLessThan(600);
    expect(at85).not.toBeCloseTo(at5, 0);
  });

  it('marks the horsepower goal and cubic-inch inputs invalid when the form says so', async () => {
    const source = readFileSync('src/components/planner/BuildForm.tsx', 'utf8');
    expect(source).toContain('invalid={Boolean(goalError)}');
    expect(source).toContain('invalid={Boolean(ciError)}');
    const goal = await renderField({ initial: null, invalid: true, inputId: 'goal-hp' });
    const cubes = await renderField({ initial: null, invalid: true, inputId: 'total-cubic-inches' });
    expect(goal.input.getAttribute('aria-invalid')).toBe('true');
    expect(cubes.input.getAttribute('aria-invalid')).toBe('true');
    goal.root.unmount();
    cubes.root.unmount();
  });

  it('scales injector size from the committed rail instead of 20 or 80', () => {
    const shared = {
      selectedModes: ['fuel'] as const,
      sizingMode: 'hp' as const,
      engineDisplacement: '5.3L',
      cylinderCount: 8,
      boostPsi: 0,
      maxRpm: 6500,
      volumetricEfficiency: 90,
      horsepowerType: 'crank' as const,
      horsepower: 600,
      drivetrain: 'manual' as const,
      fuelType: 'pump_gas' as const,
      injectorDutyCycle: 85,
    };
    const at = (psi: number) => explainInjectorDemand({ ...shared, baseFuelPressure: psi }).requiredInjectorCcMin;
    const rated = at(43.5);
    const at58 = at(58);
    const at20 = at(20);
    const at80 = at(80);
    expect(at58).toBeCloseTo(rated / Math.sqrt(58 / 43.5), 6);
    expect(at58).toBeLessThan(rated);
    expect(at58).toBeGreaterThan(at80);
    expect(at58).toBeLessThan(at20);
    expect(at58).toBeCloseTo(441.3, 0);
    expect(at20).toBeCloseTo(751.6, 0);
    expect(at80).toBeCloseTo(375.8, 0);
  });
});
