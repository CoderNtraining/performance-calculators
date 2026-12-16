/** @vitest-environment happy-dom */
import React, { act, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { explainInjectorDemand } from '@/lib/calculators/fuel';
import { commitDraftNumber } from '@/lib/numericInputs';
import { DraftNumberInput } from '@/components/ui/DraftNumberInput';

function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function Harness({ initial }: { initial: number | null }) {
  const [value, setValue] = useState<number | null>(initial);
  return (
    <>
      <DraftNumberInput id="rail-psi" label="Rail pressure" value={value} onCommit={setValue} />
      <output id="stored">{value === null ? 'empty' : String(value)}</output>
    </>
  );
}

describe('rail pressure draft input', () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  it('keeps a partial 5 while typing and commits 58 on blur', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root: Root = createRoot(host);
    await act(async () => {
      root.render(<Harness initial={43.5} />);
    });
    const input = document.getElementById('rail-psi') as HTMLInputElement;
    const stored = () => document.getElementById('stored')?.textContent;

    await act(async () => {
      input.focus();
      setInput(input, '');
      setInput(input, '5');
    });
    expect(input.value).toBe('5');
    expect(stored()).toBe('43.5');
    expect(stored()).not.toBe('20');

    await act(async () => {
      setInput(input, '58');
      input.blur();
    });
    expect(input.value).toBe('58');
    expect(stored()).toBe('58');
    expect(stored()).not.toBe('80');

    root.unmount();
    host.remove();
  });

  it('allows a cleared rail and does not turn a trailing decimal into a clamp', () => {
    expect(commitDraftNumber('', true)).toBeNull();
    expect(commitDraftNumber('58.', true)).toBe(58);
    expect(commitDraftNumber('5', true)).toBe(5);
    expect(commitDraftNumber('200', true)).toBe(200);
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
