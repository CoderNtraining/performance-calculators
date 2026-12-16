'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { brandingConfig, getClientBrandName, getClientTagline } from '@/config/branding';
import { track } from '@/lib/analytics';
import { affiliateVendorLabel } from '@/config/affiliates';
import { INJECTORS } from '@/data/injectors';
import { FUEL_SYSTEMS } from '@/data/fuelSystems';
import { TURBOS } from '@/data/turbos';
import { formatDisplacementInput, formatNumber } from '@/lib/formatters';
import { parseEngineDisplacement } from '@/lib/parsing';
import { calculateRecommendations } from '@/lib/recommendation';
import { formatInjectorCc } from '@/lib/calculators/shared';
import { getHeadroomPercent } from '@/lib/recommendationDisplay';
import { CALCULATOR_ADVANCED_FIELDS, calculatorFieldErrors, validateInputs } from '@/lib/validation';
import { DraftNumberInput } from '@/components/ui/DraftNumberInput';
import { CalculationInput, CalculatorMode, CalculationResult, NumericCalculationInput } from '@/types/calculator';
import { FieldRow } from '@/components/calculator/FieldRow';
import { FuelSystemRecommendationCard } from '@/components/calculator/FuelSystemRecommendationCard';
import { InjectorRecommendationCard } from '@/components/calculator/InjectorRecommendationCard';
import { TurboRecommendationCard } from '@/components/calculator/TurboRecommendationCard';
import { TurboSpecFallbackCard } from '@/components/calculator/TurboSpecFallbackCard';
import { WarningList } from '@/components/calculator/WarningList';
import { BuildSummaryCard } from '@/components/calculator/BuildSummaryCard';
import { NextSteps } from '@/components/calculator/NextSteps';
import { WhyRecommended } from '@/components/calculator/WhyRecommended';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

const DEFAULT_INPUT: CalculationInput = {
  selectedModes: ['turbo'],
  sizingMode: 'hp',
  engineDisplacement: '5.3L',
  cylinderCount: 8,
  boostPsi: 15,
  maxRpm: 6500,
  volumetricEfficiency: 90,
  horsepowerType: 'crank',
  horsepower: 700,
  drivetrain: 'manual',
  fuelType: 'pump_gas',
  baseFuelPressure: 43.5,
  injectorDutyCycle: 85,
};

function getToggleStyle(isActive: boolean): React.CSSProperties {
  return isActive
    ? { backgroundColor: 'var(--brand-primary)', color: 'var(--text-primary)', boxShadow: '0 10px 24px rgba(37, 99, 235, 0.22)' }
    : { color: 'var(--text-secondary)' };
}

export function CalculatorApp() {
  const brandName = getClientBrandName();
  const poweredBy = brandingConfig.poweredByLabel;
  const isDemoMode = brandingConfig.demoMode;

  const [input, setInput] = useState<CalculationInput>(DEFAULT_INPUT);
  const [activeTab, setActiveTab] = useState<CalculatorMode>('turbo');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const focusFieldId = useRef<string | null>(null);

  const handleCalculate = (calculationResult: CalculationResult) => {
    console.log('onCalculate', { input, result: calculationResult });
  };

  const handleAffiliateClick = (productId: string) => {
    const product = [...TURBOS, ...INJECTORS, ...FUEL_SYSTEMS].find((item) => item.id === productId);
    track('affiliate_click', {
      productId,
      vendor: affiliateVendorLabel(product?.affiliateProvider),
      surface: 'calculator',
    });
  };

  function toggleMode(mode: CalculatorMode) {
    setActiveTab(mode);
    setInput((prev: CalculationInput) => ({ ...prev, selectedModes: [mode] }));
  }

  const fieldErrors = calculatorFieldErrors(input);
  const noteFor = (id: string) => fieldErrors.find((error) => error.id === id)?.message ?? null;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const validationErrors = validateInputs(input);
    setErrors(validationErrors);
    if (validationErrors.length) {
      setResult(null);
      const first = calculatorFieldErrors(input)[0];
      focusFieldId.current = first?.id ?? null;
      if (first && CALCULATOR_ADVANCED_FIELDS.has(first.id)) setShowAdvanced(true);
      return;
    }

    const runnable: NumericCalculationInput = {
      ...input,
      cylinderCount: input.cylinderCount ?? 0,
      boostPsi: input.boostPsi ?? 0,
      maxRpm: input.maxRpm ?? 0,
      volumetricEfficiency: input.volumetricEfficiency ?? 0,
      horsepower: input.horsepower ?? 0,
      injectorDutyCycle: input.injectorDutyCycle ?? 0,
    };
    const calculationResult = calculateRecommendations(runnable);
    setResult(calculationResult);
    handleCalculate(calculationResult);
  }

  useEffect(() => {
    const id = focusFieldId.current;
    if (!id) return;
    const node = document.getElementById(id);
    if (!node) return;
    node.focus();
    focusFieldId.current = null;
  });

  function onReset() {
    setInput(DEFAULT_INPUT);
    setActiveTab('turbo');
    setShowAdvanced(false);
    setErrors([]);
    setResult(null);
  }

  const primaryTurbo = result?.turbo?.recommendedTurbos[0];
  const alternativeTurbo = result?.turbo?.recommendedTurbos[1] ?? result?.turbo?.alternativeTurbos?.[0];
  const primaryTurboHeadroom = primaryTurbo && result?.turbo
    ? getHeadroomPercent(primaryTurbo.airflowLbMin, result.turbo.requiredAirflowLbMin)
    : undefined;
  const primaryInjectorHeadroom = result?.fuel
    ? getHeadroomPercent(result.fuel.injectorRecommendation.cc, result.fuel.requiredInjectorCcMin)
    : undefined;
  const primaryFuelSystemHeadroom = result?.fuel
    ? getHeadroomPercent(result.fuel.fuelSystemRecommendation.maxHp, result.fuel.estimatedCrankHp)
    : undefined;
  const turboWhyLines = primaryTurbo && primaryTurboHeadroom !== undefined
    ? [
        'This recommendation matches your power goal with a safe tuning margin.',
        primaryTurboHeadroom > 25
          ? 'It gives your setup extra headroom for tuning changes or future growth.'
          : 'It provides enough airflow for your target without pushing the setup too close to the limit.',
      ]
    : [];
  const fuelWhyLines = result?.fuel && primaryInjectorHeadroom !== undefined && primaryFuelSystemHeadroom !== undefined
    ? [
        `The ${formatInjectorCc(result.fuel.injectorRecommendation.cc)} injector recommendation supports your stated fuel demand with a safe margin.`,
        primaryFuelSystemHeadroom > 20
          ? 'The fuel system recommendation leaves room for dependable performance and future growth.'
          : 'The fuel system recommendation is sized to support your goal without overcomplicating the setup.',
      ]
    : [];

  return (
    <div className="min-h-screen p-4 text-[var(--text-primary)] antialiased sm:p-6">
      <header className="mb-8">
        <Card variant="informational" className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {isDemoMode && <Badge variant="info">{brandingConfig.demoClientLogoLabel}</Badge>}
                <Badge variant="info">{isDemoMode ? brandingConfig.demoCatalogLabel : brandingConfig.consumerCatalogLabel}</Badge>
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">{poweredBy}</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{brandName}</h1>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">{getClientTagline()}</p>
                {isDemoMode && (
                  <p className="mt-2 text-xs text-[var(--text-muted)]">{brandingConfig.demoHelperText}</p>
                )}
              </div>
            </div>
            {isDemoMode && (
              <div
                className="min-w-[140px] rounded-2xl border px-4 py-3 text-center"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'rgba(17, 24, 39, 0.65)' }}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {brandingConfig.demoClientLogoLabel}
                </p>
              </div>
            )}
          </div>

        </Card>
      </header>

      <section className="mb-10 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Quick Inputs</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Set your power goal, fuel, and core engine details to build a quote-ready recommendation.
            </p>
          </div>
          {isDemoMode && (
            <p className="text-xs text-[var(--text-muted)]">
              Demo catalog view: recommendations can pull from {brandingConfig.demoCatalogLabel} and partner products.
            </p>
          )}
        </div>

        <div
          className="inline-flex rounded-2xl border p-1 text-sm shadow-[var(--shadow-soft)]"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'rgba(17, 24, 39, 0.78)' }}
        >
          <button
            type="button"
            onClick={() => setInput((prev: CalculationInput) => ({ ...prev, sizingMode: 'hp' }))}
            className="rounded-xl px-4 py-2.5 transition duration-150 hover:text-[var(--text-primary)]"
            style={getToggleStyle(input.sizingMode === 'hp')}
            aria-pressed={input.sizingMode === 'hp'}
          >
            Size by HP Goal
          </button>
          <button
            type="button"
            onClick={() => setInput((prev: CalculationInput) => ({ ...prev, sizingMode: 'boost' }))}
            className="rounded-xl px-4 py-2.5 transition duration-150 hover:text-[var(--text-primary)]"
            style={getToggleStyle(input.sizingMode === 'boost')}
            aria-pressed={input.sizingMode === 'boost'}
          >
            Size by Boost Goal
          </button>
        </div>

        <Card variant="informational">
          <form onSubmit={onSubmit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Build Setup</h3>
                <p className="text-sm text-[var(--text-muted)]">Choose the recommendation path you want to calculate.</p>
              </div>
              <div
                className="inline-flex rounded-2xl border p-1 text-sm shadow-[var(--shadow-soft)]"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'rgba(17, 24, 39, 0.78)' }}
              >
                <button
                  type="button"
                  onClick={() => toggleMode('turbo')}
                  className="rounded-xl px-4 py-2.5 transition duration-150 hover:text-[var(--text-primary)]"
                  style={getToggleStyle(activeTab === 'turbo')}
                  aria-pressed={activeTab === 'turbo'}
                >
                  Turbo Sizing
                </button>
                <button
                  type="button"
                  onClick={() => toggleMode('fuel')}
                  className="rounded-xl px-4 py-2.5 transition duration-150 hover:text-[var(--text-primary)]"
                  style={getToggleStyle(activeTab === 'fuel')}
                  aria-pressed={activeTab === 'fuel'}
                >
                  Fuel System
                </button>
              </div>
            </div>

            <div
              className="rounded-[22px] border p-4 shadow-[var(--shadow-soft)]"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'rgba(17, 24, 39, 0.72)' }}
            >
              <h4 className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--text-secondary)]">Core Inputs</h4>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldRow label="Engine Displacement" info="Accepts liters or cubic inches. Ex: 5.3L, 408ci.">
                  <div className="space-y-1">
                    <Input
                      id="engine-displacement"
                      value={input.engineDisplacement}
                      onChange={(e) => setInput((prev: CalculationInput) => ({ ...prev, engineDisplacement: e.target.value }))}
                      onBlur={() => setInput((prev: CalculationInput) => ({ ...prev, engineDisplacement: formatDisplacementInput(prev.engineDisplacement) }))}
                      placeholder="5.3L or 408ci"
                      aria-label="Engine displacement"
                      aria-invalid={!parseEngineDisplacement(input.engineDisplacement)}
                      aria-describedby={parseEngineDisplacement(input.engineDisplacement) ? undefined : 'engine-displacement-invalid'}
                    />
                    {parseEngineDisplacement(input.engineDisplacement) ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        Normalized: {formatNumber(parseEngineDisplacement(input.engineDisplacement)!.liters, 2)}L / {Math.round(parseEngineDisplacement(input.engineDisplacement)!.cubicInches)}ci
                      </p>
                    ) : (
                      <p id="engine-displacement-invalid" className="text-xs leading-5 text-[var(--warning)]" role="status" aria-live="polite">Enter displacement like 5.3, 5.3L, 408, or 408ci. Blank, zero, and negative values are not used.</p>
                    )}
                  </div>
                </FieldRow>

                {(activeTab === 'fuel' || (activeTab === 'turbo' && input.sizingMode === 'hp')) && (
                  <FieldRow label="Horsepower" info="Target power value for this build.">
                    <div className="grid grid-cols-2 gap-2">
                      <DraftNumberInput
                        id="calculator-horsepower"
                        label="Horsepower"
                        allowDecimal={false}
                        value={input.horsepower}
                        note={noteFor('calculator-horsepower')}
                        error={Boolean(noteFor('calculator-horsepower'))}
                        blankUses="no horsepower"
                        onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, horsepower: value }))}
                      />
                      <Select
                        value={input.horsepowerType}
                        onChange={(e) => setInput((prev: CalculationInput) => ({ ...prev, horsepowerType: e.target.value as 'crank' | 'rwhp' }))}
                        aria-label="Horsepower type"
                      >
                        <option value="crank">Crank HP</option>
                        <option value="rwhp">Wheel HP</option>
                      </Select>
                    </div>
                  </FieldRow>
                )}

                {activeTab === 'turbo' && input.sizingMode === 'hp' && (
                  <FieldRow label="Drivetrain" info="Used to approximate crank-to-wheel conversion for RWHP.">
                    <Select
                      value={input.drivetrain}
                      onChange={(e) => setInput((prev: CalculationInput) => ({ ...prev, drivetrain: e.target.value as 'manual' | 'auto' }))}
                    >
                      <option value="manual">Manual (15% loss)</option>
                      <option value="auto">Auto (18% loss)</option>
                    </Select>
                  </FieldRow>
                )}

                {activeTab === 'turbo' && input.sizingMode === 'boost' && (
                  <FieldRow label="Boost Pressure (PSI)" info="Target manifold pressure above atmospheric pressure.">
                    <DraftNumberInput
                      id="calculator-boost"
                      label="Boost pressure"
                      value={input.boostPsi}
                      note={noteFor('calculator-boost')}
                      error={Boolean(noteFor('calculator-boost'))}
                      blankUses="no boost"
                      onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, boostPsi: value }))}
                    />
                  </FieldRow>
                )}

                <FieldRow label="Fuel Type" info="Fuel type influences injector and system recommendations.">
                  <Select
                    value={input.fuelType}
                    onChange={(e) => setInput((prev: CalculationInput) => ({ ...prev, fuelType: e.target.value as 'pump_gas' | 'e85' }))}
                  >
                    <option value="pump_gas">Pump Gas</option>
                    <option value="e85">E85</option>
                  </Select>
                </FieldRow>
              </div>
            </div>

            <div
              className="rounded-[22px] border p-4 shadow-[var(--shadow-soft)]"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'rgba(15, 23, 42, 0.78)' }}
            >
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold transition duration-150 hover:border-[color:rgba(96,165,250,0.35)] hover:bg-[color:rgba(23,32,51,0.92)]"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                aria-expanded={showAdvanced}
              >
                {showAdvanced ? 'Hide Advanced (For Tuners)' : 'Show Advanced (For Tuners)'}
              </button>
              {showAdvanced && (
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FieldRow label="Cylinder Count" info="Total cylinder count for airflow and injector sizing.">
                    <DraftNumberInput
                      id="calculator-cylinders"
                      label="Cylinder count"
                      allowDecimal={false}
                      value={input.cylinderCount}
                      note={noteFor('calculator-cylinders')}
                      error={Boolean(noteFor('calculator-cylinders'))}
                      blankUses="no cylinder count"
                      onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, cylinderCount: value }))}
                    />
                  </FieldRow>

                  <FieldRow label="Max RPM" info="Engine redline; impacts turbo airflow estimation.">
                    <DraftNumberInput
                      id="calculator-rpm"
                      label="Max RPM"
                      allowDecimal={false}
                      value={input.maxRpm}
                      note={noteFor('calculator-rpm')}
                      error={Boolean(noteFor('calculator-rpm'))}
                      blankUses="no redline"
                      onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, maxRpm: value }))}
                    />
                  </FieldRow>

                  <FieldRow label="Volumetric Efficiency (VE)" info="Use industry ballpark 80-90% for street engines.">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={40}
                        max={120}
                        step={1}
                        value={input.volumetricEfficiency ?? 90}
                        onChange={(e) => setInput((prev: CalculationInput) => ({ ...prev, volumetricEfficiency: Number(e.target.value) }))}
                        aria-label="Volumetric efficiency"
                        className="w-full"
                      />
                      <DraftNumberInput
                        id="calculator-ve"
                        label="Volumetric efficiency"
                        value={input.volumetricEfficiency}
                        note={noteFor('calculator-ve')}
                        error={Boolean(noteFor('calculator-ve'))}
                        blankUses="90% volumetric efficiency"
                        onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, volumetricEfficiency: value }))}
                      />
                    </div>
                  </FieldRow>

                  <FieldRow label="Injector Duty Cycle (%)" info="Recommended 65-80%. Stay below 90% for reliability.">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={50}
                        max={100}
                        step={1}
                        value={input.injectorDutyCycle ?? 85}
                        onChange={(e) => setInput((prev: CalculationInput) => ({ ...prev, injectorDutyCycle: Number(e.target.value) }))}
                        aria-label="Injector duty cycle"
                        className="w-full"
                      />
                      <DraftNumberInput
                        id="calculator-duty"
                        label="Injector duty cycle"
                        value={input.injectorDutyCycle}
                        note={noteFor('calculator-duty')}
                        error={Boolean(noteFor('calculator-duty'))}
                        blankUses="85% duty"
                        onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, injectorDutyCycle: value }))}
                      />
                    </div>
                  </FieldRow>

                  <FieldRow label="Base Fuel Pressure (psi)" info="Assumes a 1:1 boost-referenced regulator. Blank keeps the field empty and the flow formula uses its 43.5 psi rating. 0 is not rewritten to 43.5.">
                    <DraftNumberInput
                      id="base-fuel-pressure"
                      label="Base fuel pressure"
                      placeholder="43.5"
                      value={input.baseFuelPressure}
                      note={noteFor('base-fuel-pressure')}
                      error={Boolean(noteFor('base-fuel-pressure'))}
                      blankUses="the 43.5 psi rating"
                      onCommit={(value) => setInput((prev: CalculationInput) => ({
                        ...prev,
                        baseFuelPressure: value,
                      }))}
                    />
                  </FieldRow>

                  {activeTab === 'turbo' && input.sizingMode === 'hp' && (
                    <FieldRow label="Boost Pressure (PSI)" info="Target manifold pressure above atmospheric pressure.">
                      <DraftNumberInput
                        id="calculator-boost-advanced"
                        label="Boost pressure"
                        value={input.boostPsi}
                        note={noteFor('calculator-boost-advanced')}
                        error={Boolean(noteFor('calculator-boost-advanced'))}
                        blankUses="no boost"
                        onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, boostPsi: value }))}
                      />
                    </FieldRow>
                  )}

                  {activeTab === 'turbo' && input.sizingMode === 'boost' && (
                    <FieldRow label="Horsepower" info="Target power value for this build.">
                      <div className="grid grid-cols-2 gap-2">
                        <DraftNumberInput
                          id="calculator-horsepower-boost"
                          label="Horsepower"
                          allowDecimal={false}
                          value={input.horsepower}
                          note={noteFor('calculator-horsepower-boost')}
                          error={Boolean(noteFor('calculator-horsepower-boost'))}
                          blankUses="no horsepower"
                          onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, horsepower: value }))}
                        />
                        <Select
                          value={input.horsepowerType}
                          onChange={(e) => setInput((prev: CalculationInput) => ({ ...prev, horsepowerType: e.target.value as 'crank' | 'rwhp' }))}
                          aria-label="Horsepower type"
                        >
                          <option value="crank">Crank HP</option>
                          <option value="rwhp">Wheel HP</option>
                        </Select>
                      </div>
                    </FieldRow>
                  )}

                  {activeTab === 'fuel' && (
                    <FieldRow label="Boost Pressure (PSI)" info="Target manifold pressure above atmospheric pressure.">
                      <DraftNumberInput
                        id="calculator-boost-fuel"
                        label="Boost pressure"
                        value={input.boostPsi}
                        note={noteFor('calculator-boost-fuel')}
                        error={Boolean(noteFor('calculator-boost-fuel'))}
                        blankUses="no boost"
                        onCommit={(value) => setInput((prev: CalculationInput) => ({ ...prev, boostPsi: value }))}
                      />
                    </FieldRow>
                  )}
                </div>
              )}
            </div>

            {errors.length > 0 && (
              <div
                className="rounded-2xl border p-4 text-sm"
                style={{ borderColor: 'rgba(239, 68, 68, 0.28)', backgroundColor: 'rgba(127, 29, 29, 0.18)', color: 'var(--text-secondary)' }}
              >
                <ul className="list-disc pl-5" role="alert">
                  {calculatorFieldErrors(input).map((error) => (
                    <li key={`${error.id}-${error.message}`}>
                      <a href={`#${error.id}`}>{error.message}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" variant="primary">Calculate My Build</Button>
              <Button type="button" variant="ghost" onClick={onReset}>Reset</Button>
            </div>
          </form>
        </Card>
      </section>

      {result && (
        <section className="space-y-10 pt-2">
          <BuildSummaryCard input={input} result={result} />

          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">Main Recommendations</h2>
              <p className="text-sm text-[var(--text-muted)]">Quote-ready recommendations built around fit, confidence, and usable headroom.</p>
            </div>

            {activeTab === 'turbo' && result.turbo && primaryTurbo && (
              <div className="space-y-4">
                <TurboRecommendationCard
                  turbo={primaryTurbo}
                  requiredAirflow={result.turbo.requiredAirflowLbMin}
                  onAffiliateClick={handleAffiliateClick}
                  eyebrow="Best-Fit Turbo"
                  variant="primary"
                />
                <WhyRecommended lines={turboWhyLines} />
              </div>
            )}

            {activeTab === 'fuel' && result.fuel && (
              <div className="space-y-4">
                <div className="grid gap-4 xl:grid-cols-2">
                  <InjectorRecommendationCard
                    fuelResult={result.fuel}
                    onAffiliateClick={handleAffiliateClick}
                    eyebrow="Best-Fit Injector"
                    variant="primary"
                  />
                  <FuelSystemRecommendationCard
                    fuelResult={result.fuel}
                    onAffiliateClick={handleAffiliateClick}
                    eyebrow="Best-Fit Fuel System"
                    variant="primary"
                  />
                </div>
                <WhyRecommended lines={fuelWhyLines} />
              </div>
            )}
          </div>

          {activeTab === 'turbo' && alternativeTurbo && result.turbo && primaryTurboHeadroom !== undefined && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">Alternative Options</h2>
                <p className="text-sm text-[var(--text-muted)]">Useful comparison paths with lower visual weight than the main recommendation.</p>
              </div>
              <TurboRecommendationCard
                turbo={alternativeTurbo}
                requiredAirflow={result.turbo.requiredAirflowLbMin}
                onAffiliateClick={handleAffiliateClick}
                eyebrow="Alternative Turbo"
                variant="secondary"
                comparisonHeadroomPercent={primaryTurboHeadroom}
              />
            </div>
          )}

          {activeTab === 'fuel' && result.fuel && (result.fuel.alternativeInjector || result.fuel.alternativeFuelSystem) && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">Alternative Options</h2>
                <p className="text-sm text-[var(--text-muted)]">Secondary options for a tighter fit or more room for future growth.</p>
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                {result.fuel.alternativeInjector && primaryInjectorHeadroom !== undefined && (
                  <InjectorRecommendationCard
                    fuelResult={{ ...result.fuel, injectorRecommendation: result.fuel.alternativeInjector }}
                    onAffiliateClick={handleAffiliateClick}
                    eyebrow="Alternative Injector"
                    variant="secondary"
                    comparisonHeadroomPercent={primaryInjectorHeadroom}
                  />
                )}
                {result.fuel.alternativeFuelSystem && primaryFuelSystemHeadroom !== undefined && (
                  <FuelSystemRecommendationCard
                    fuelResult={{ ...result.fuel, fuelSystemRecommendation: result.fuel.alternativeFuelSystem }}
                    onAffiliateClick={handleAffiliateClick}
                    eyebrow="Alternative Fuel System"
                    variant="secondary"
                    comparisonHeadroomPercent={primaryFuelSystemHeadroom}
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === 'turbo' && result.turbo?.fallbackSpecs && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">Custom Turbo Specs</h2>
              <TurboSpecFallbackCard fallback={result.turbo.fallbackSpecs} />
            </div>
          )}

          <NextSteps />

          {result.warnings.length > 0 && <WarningList warnings={result.warnings} />}
        </section>
      )}
    </div>
  );
}
