/** @vitest-environment happy-dom */
import React, { act, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { engines } from '@/data/engines';
import { normalizePlan } from '@/lib/buildState';
import { CalculatorApp } from '@/components/calculator/CalculatorApp';
import { BuildForm } from '@/components/planner/BuildForm';
import { BuildPlan } from '@/types/plan';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function commit(input: HTMLInputElement, value: string) {
  await act(async () => {
    input.focus();
    setInput(input, value);
    input.blur();
  });
}

describe('calculator validation notes', () => {
  let root: Root | null = null;
  let container: HTMLDivElement | null = null;

  afterEach(async () => {
    await act(async () => { root?.unmount(); });
    container?.remove();
    root = null;
    container = null;
  });

  async function render(node: React.ReactNode) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root?.render(node); });
    return container;
  }

  function click(label: string) {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent?.includes(label));
    if (!button) throw new Error(`missing button ${label}`);
    return act(async () => { (button as HTMLButtonElement).click(); });
  }

  function field(id: string) {
    const input = document.getElementById(id) as HTMLInputElement | null;
    if (!input) throw new Error(`missing field ${id}`);
    return input;
  }

  function expectTied(id: string, invalid: boolean, pattern: RegExp) {
    const input = field(id);
    expect(input.getAttribute('aria-invalid')).toBe(String(invalid));
    expect(input.getAttribute('aria-describedby')).toBe(`${id}-invalid`);
    const note = document.getElementById(`${id}-invalid`);
    expect(note?.getAttribute('aria-live')).toBe('polite');
    expect(note?.textContent ?? '').toMatch(pattern);
  }

  it('ties blank and upper-bound calculator errors to the field and focuses the first one', async () => {
    await render(<CalculatorApp />);
    await commit(field('calculator-horsepower'), '');
    expectTied('calculator-horsepower', true, /blank|required/i);
    await click('Calculate My Build');
    expect(document.activeElement?.id).toBe('calculator-horsepower');
    const alert = document.querySelector('[role="alert"]');
    expect(alert?.textContent).toMatch(/Horsepower goal is required/);
    expect(alert?.querySelector('a')?.getAttribute('href')).toBe('#calculator-horsepower');

    await click('Show Advanced');
    await commit(field('calculator-cylinders'), '');
    expectTied('calculator-cylinders', true, /blank/i);

    await commit(field('calculator-boost-advanced'), '');
    expectTied('calculator-boost-advanced', true, /blank/i);
    await commit(field('calculator-boost-advanced'), '60');
    expectTied('calculator-boost-advanced', true, /45/);

    await click('Size by Boost Goal');
    await commit(field('calculator-boost'), '');
    expectTied('calculator-boost', true, /required|blank/i);
    await commit(field('calculator-horsepower-boost'), '');
    expectTied('calculator-horsepower-boost', true, /blank/i);

    await click('Fuel System');
    await commit(field('calculator-duty'), '');
    expectTied('calculator-duty', true, /blank/i);
    await commit(field('calculator-duty'), '150');
    expectTied('calculator-duty', true, /100/);
  });

  it('opens advanced settings and focuses the first invalid field', async () => {
    await render(<CalculatorApp />);
    await click('Show Advanced');
    await commit(field('calculator-cylinders'), '');
    await click('Hide Advanced');
    await click('Calculate My Build');
    expect(document.activeElement?.id).toBe('calculator-cylinders');
    expectTied('calculator-cylinders', true, /blank/i);
  });
});

function ShopFields({ plan }: { plan: BuildPlan }) {
  const [value, setValue] = useState(plan);
  return (
    <BuildForm
      plan={value}
      update={(key, next) => setValue((prev) => ({ ...prev, [key]: next }))}
      open={{ engine: true, 'engine-parts': true, 'fuel-system': true, 'power-goal': true, drivetrain: true, wheels: true, 'rear-end': true }}
      onToggle={() => undefined}
      engineChoices={engines}
      injectorChoices={[]}
      pumpChoices={[]}
    />
  );
}

describe('shop numeric notes', () => {
  let root: Root | null = null;
  let container: HTMLDivElement | null = null;

  afterEach(async () => {
    await act(async () => { root?.unmount(); });
    container?.remove();
  });

  async function render(plan: BuildPlan) {
    await act(async () => { root?.unmount(); });
    container?.remove();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root?.render(<ShopFields plan={plan} />); });
  }

  it('does not keep the old cubic-inch note beside the tied message', async () => {
    await render(normalizePlan({ bore: true, totalCubicInches: null }));
    const input = document.getElementById('total-cubic-inches') as HTMLInputElement;
    await commit(input, 'abc');
    expect(document.getElementById('cubic-inches-note')).toBeNull();
    expect(document.querySelectorAll('#total-cubic-inches-invalid')).toHaveLength(1);
    expect(document.getElementById('total-cubic-inches-invalid')?.textContent).toMatch(/not a valid number/);
    expect(document.getElementById('total-cubic-inches-invalid')?.textContent).toMatch(/Blank uses the base engine size/);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('total-cubic-inches-invalid');
  });

  it('marks advisory kept-as-entered values valid and rejected values invalid', async () => {
    const cases: Array<[string, Partial<BuildPlan>, boolean, RegExp]> = [
      ['rail-psi', { railPsi: 5 }, false, /Kept as entered/],
      ['rail-psi', { railPsi: 10 }, false, /Kept as entered/],
      ['rail-psi', { railPsi: 151 }, false, /Kept as entered/],
      ['rail-psi', { railPsi: 200 }, false, /Kept as entered/],
      ['rail-psi', { railPsi: 0 }, true, /not used/],
      ['duty-cycle', { dutyCycle: 40 }, false, /Kept as entered/],
      ['duty-cycle', { dutyCycle: 150 }, false, /Kept as entered/],
      ['duty-cycle', { dutyCycle: -5 }, true, /not used/],
      ['redline', { maxRpm: 500 }, false, /Kept as entered/],
      ['redline', { maxRpm: 13000 }, false, /Kept as entered/],
      ['ve', { volumetricEfficiency: 30 }, false, /Kept as entered/],
      ['ve', { volumetricEfficiency: 130 }, false, /Kept as entered/],
      ['boost-psi', { powerAdder: 'turbo', boostPsi: 50 }, false, /Kept as entered/],
      ['boost-psi', { powerAdder: 'turbo', boostPsi: -5 }, true, /8 psi/],
    ];
    for (const [id, partial, invalid, pattern] of cases) {
      await render(normalizePlan(partial));
      const input = document.getElementById(id) as HTMLInputElement;
      expect(input, id).not.toBeNull();
      expect(input.getAttribute('aria-invalid'), id).toBe(String(invalid));
      expect(input.getAttribute('aria-describedby'), id).toBe(`${id}-invalid`);
      expect(document.getElementById(`${id}-invalid`)?.textContent ?? '', id).toMatch(pattern);
    }
  });
});
