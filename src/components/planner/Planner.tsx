'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { affiliateVendorLabel } from '@/config/affiliates';
import { brandingConfig } from '@/config/branding';
import { ShopConfig, shopThemeStyle } from '@/config/shops';
import { getEngine, getVehicle, vehicles } from '@/data/engines';
import { FUEL_SYSTEMS } from '@/data/fuelSystems';
import { INJECTORS } from '@/data/injectors';
import { track } from '@/lib/analytics';
import { DEFAULT_PLAN, goalHpInRange, keepEmbedMode, normalizePlan, planFromSearchParams, shareTargets } from '@/lib/buildState';
import { explainInjectorDemand } from '@/lib/calculators/fuel';
import { calculateHeadroomStatus, formatHeadroomPercent } from '@/lib/calculators/shared';
import { calculateTurboSizing } from '@/lib/calculators/turbo';
import { calculatorFuel, displacementLabel } from '@/lib/displacement';
import { boostForMath, boostPsiUsed, dutyForMath, railForMath, rpmForMath, veForMath } from '@/lib/numericInputs';
import { EMBED_CONTENT_ID, embedHeightMessage } from '@/lib/embedSnippet';
import { estimatePower } from '@/lib/powerEstimate';
import { listLimitFlags } from '@/lib/missingParts';
import { getHeadroomPercent } from '@/lib/recommendationDisplay';
import { FORM_SECTIONS, optionalDetailProgress, sectionSummary } from '@/lib/sectionSummaries';
import { BuildPlan } from '@/types/plan';
import { FuelSystemProduct, InjectorProduct, TurboProduct } from '@/types/products';
import { BuildForm } from '@/components/planner/BuildForm';
import { EstimateDetails, EstimateSummary } from '@/components/planner/EstimatePanel';
import { AccountPanel } from '@/components/account/AccountPanel';
import { MailingOptIn } from '@/components/account/MailingOptIn';
import { ShopLeadForm } from '@/components/planner/ShopLeadForm';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

const PART_SLOTS = ['cam', 'heads', 'intake', 'exhaust', 'powerAdder', 'injectorId', 'pumpId', 'transmission', 'engineId', 'fuelDetail'] as const;

const INITIAL_OPEN = Object.fromEntries(FORM_SECTIONS.map((section) => [section.id, section.defaultOpen]));

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Planner({ shop }: { shop?: ShopConfig }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [plan, setPlan] = useState<BuildPlan>(DEFAULT_PLAN);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>(INITIAL_OPEN);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const started = useRef(false);
  const embedRef = useRef(params.get('embed') === '1');
  const embed = keepEmbedMode(embedRef.current, params.get('embed'));
  embedRef.current = embed;

  useEffect(() => {
    if (!shop) return undefined;
    document.body.setAttribute('data-shop-theme', shop.colorScheme);
    const previousBackground = document.body.style.background;
    const previousColor = document.body.style.color;
    document.body.style.background = shop.background;
    document.body.style.color = shop.text;
    return () => {
      document.body.removeAttribute('data-shop-theme');
      document.body.style.background = previousBackground;
      document.body.style.color = previousColor;
    };
  }, [shop]);

  useEffect(() => {
    if (!embed || window.parent === window) return undefined;
    const root = document.getElementById(EMBED_CONTENT_ID);
    if (!root) return undefined;
    const postHeight = () => {
      const message = embedHeightMessage(root.offsetHeight);
      if (message) window.parent.postMessage(message, '*');
    };
    postHeight();
    const observer = new ResizeObserver(postHeight);
    observer.observe(root);
    return () => observer.disconnect();
  }, [embed, plan, open, sourcesOpen]);

  useEffect(() => {
    const fromUrl = planFromSearchParams(params);
    setPlan(fromUrl);
    if (!started.current && (params.get('b') || params.get('from') === 'question' || params.get('goal'))) {
      started.current = true;
      track('plan_started', {
        vehicle: fromUrl.vehicleId,
        engine: fromUrl.engineId,
        entry: params.get('from') === 'question' ? 'question' : 'link',
        shop: shop?.slug ?? 'consumer',
      });
    }
    // Apply the incoming URL once. Later edits stay local until Share.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vehicle = getVehicle(plan.vehicleId) ?? vehicles[0];
  const engine = getEngine(plan.engineId) ?? getEngine(vehicle.engineIds[0]);
  const enginesForVehicle = (vehicle?.engineIds ?? []).map((id) => getEngine(id)).filter((item): item is NonNullable<typeof item> => Boolean(item));

  function markStarted(next: BuildPlan) {
    if (started.current) return;
    started.current = true;
    track('plan_started', {
      vehicle: next.vehicleId,
      engine: next.engineId,
      entry: 'planner',
      shop: shop?.slug ?? 'consumer',
    });
  }

  function update<K extends keyof BuildPlan>(key: K, value: BuildPlan[K]) {
    setPlan((current) => {
      const draft = { ...current, [key]: value };
      if (key === 'vehicleId') {
        const nextVehicle = getVehicle(String(value));
        if (nextVehicle && !nextVehicle.engineIds.includes(draft.engineId)) {
          draft.engineId = nextVehicle.engineIds[0];
        }
      }
      if (key === 'fuelDetail') {
        const detail = value as BuildPlan['fuelDetail'];
        draft.fuel = detail === 'e85' || detail === 'methanol' ? 'e85' : 'pump_gas';
      }
      if (key === 'fuel' || key === 'fuelDetail') {
        const injector = INJECTORS.find((item) => item.id === draft.injectorId);
        if (injector && !injector.fuels.includes(draft.fuel)) draft.injectorId = '';
        const pump = FUEL_SYSTEMS.find((item) => item.id === draft.pumpId);
        if (pump && !pump.compatibleFuels.includes(draft.fuel)) draft.pumpId = '';
      }
      const normalized = normalizePlan(draft);
      markStarted(normalized);
      if ((PART_SLOTS as readonly string[]).includes(key) && current[key] !== normalized[key]) {
        track('part_swapped', {
          slot: key,
          value: String(normalized[key]),
          shop: shop?.slug ?? 'consumer',
        });
      }
      return normalized;
    });
    setCopied(false);
  }

  const estimate = useMemo(() => estimatePower(plan), [plan]);
  const progress = optionalDetailProgress(plan);
  const demand = useMemo(() => {
    if (!goalHpInRange(plan.goalHp)) return null;
    return explainInjectorDemand({
      horsepower: plan.goalHp ?? 0,
      horsepowerType: plan.basis === 'wheel' ? 'rwhp' : 'crank',
      drivetrain: plan.drivetrain,
      fuelType: calculatorFuel(plan),
      cylinderCount: 8,
      injectorDutyCycle: dutyForMath(plan.dutyCycle),
      baseFuelPressure: plan.railPsi !== null && plan.railPsi > 0 ? plan.railPsi : null,
      boostPsi: boostForMath(plan.boostPsi) ?? 0,
      boostReferenced: plan.railBoostReferenced,
    });
  }, [plan]);

  const selectedInjector = INJECTORS.find((item) => item.id === plan.injectorId);
  const selectedPump = FUEL_SYSTEMS.find((item) => item.id === plan.pumpId);
  const injectorChoices = INJECTORS.filter((item) => item.fuels.includes(plan.fuel));
  const pumpChoices = FUEL_SYSTEMS.filter((item) => item.compatibleFuels.includes(plan.fuel));
  const sizeLabel = displacementLabel(plan);

  const airflow = useMemo(() => {
    const appliedBoost = plan.powerAdder === 'none' ? 0 : boostPsiUsed(plan.boostPsi);
    if (plan.powerAdder !== 'none' && appliedBoost <= 0) return null;
    return calculateTurboSizing({
      selectedModes: ['turbo'],
      sizingMode: 'boost',
      engineDisplacement: sizeLabel,
      cylinderCount: 8,
      boostPsi: appliedBoost,
      maxRpm: rpmForMath(plan.maxRpm),
      volumetricEfficiency: veForMath(plan.volumetricEfficiency),
      horsepowerType: plan.basis === 'wheel' ? 'rwhp' : 'crank',
      horsepower: plan.goalHp ?? 0,
      drivetrain: plan.drivetrain,
      fuelType: calculatorFuel(plan),
      baseFuelPressure: plan.railPsi !== null && plan.railPsi > 0 ? plan.railPsi : null,
      injectorDutyCycle: dutyForMath(plan.dutyCycle),
    });
  }, [plan, sizeLabel]);

  const flags = useMemo(
    () => listLimitFlags(plan, selectedInjector, selectedPump),
    [plan, selectedInjector, selectedPump],
  );

  const summaryLines = [
    `${vehicle?.name ?? 'Vehicle'} / ${engine?.name ?? 'Engine'}`,
    `Goal: ${plan.goalHp === null ? 'not set' : plan.goalHp} ${plan.basis} hp on ${plan.fuelDetail} (${plan.use})`,
    `Cam ${plan.cam}, heads ${plan.heads}, intake ${plan.intake}, exhaust ${plan.exhaust}`,
    `Power adder: ${plan.powerAdder}${plan.powerAdder === 'none' ? '' : ` at ${plan.boostPsi ?? 'unset'} psi`}`,
    `Size used: ${sizeLabel}`,
    `Injectors: ${selectedInjector?.name ?? 'not selected'}`,
    `Pump: ${selectedPump?.name ?? 'not selected'}`,
    `Transmission: ${plan.transmission || 'not selected'}`,
    `Match: ${estimate.matchPercent}%`,
  ];

  function toggleSection(id: string) {
    setOpen((current) => ({ ...current, [id]: !current[id] }));
  }

  function openSection(id: string) {
    setOpen((current) => ({ ...current, [id]: true }));
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }

  async function onShare() {
    const targets = shareTargets(plan, pathname, embed);
    const url = `${window.location.origin}${targets.sharePath}`;
    setShareUrl(url);
    window.history.replaceState(null, '', targets.framePath);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    track('share', {
      vehicle: plan.vehicleId,
      engine: plan.engineId,
      shop: shop?.slug ?? 'consumer',
    });
  }

  function onFinish() {
    track('plan_completed', {
      vehicle: plan.vehicleId,
      engine: plan.engineId,
      goalHp: plan.goalHp ?? 0,
      basis: plan.basis,
      fuel: plan.fuel,
      shop: shop?.slug ?? 'consumer',
    });
    document.getElementById('plan-results')?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  function openAffiliate(product: InjectorProduct | FuelSystemProduct | TurboProduct) {
    track('affiliate_click', {
      productId: product.id,
      vendor: affiliateVendorLabel(product.affiliateProvider),
      surface: shop ? 'shop' : 'consumer',
    });
  }

  const injectorHeadroom = selectedInjector && demand
    ? getHeadroomPercent(selectedInjector.cc, demand.requiredInjectorCcMin)
    : null;
  const suggestedTurbo = airflow?.recommendedTurbos[0];
  const theme = shop ? shopThemeStyle(shop) : undefined;
  const fuelName = plan.fuelDetail === 'methanol'
    ? 'methanol, sized with the E85 calculator setting'
    : plan.fuelDetail === 'e85'
      ? 'E85'
      : plan.fuelDetail === 'race'
        ? 'race gas, sized with the pump-gas calculator setting'
        : plan.fuelDetail === 'pump_91'
          ? 'pump 91'
          : 'pump 93';

  return (
    <div className={shop ? 'shop-theme min-w-0' : 'min-w-0'} style={theme} data-shop={shop?.slug}>
      <header className="space-y-4">
        {shop ? (
          <div className="flex flex-wrap items-center gap-4">
            <Image
              src={shop.logoSrc}
              alt={`${shop.name} logo`}
              width={shop.logoWidth}
              height={shop.logoHeight}
              className="h-16 w-auto max-w-[min(100%,240px)] object-contain object-left sm:h-20"
              style={{ backgroundColor: shop.background, width: 'auto', height: '4rem' }}
            />
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight">{shop.name}</h1>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{shop.tagline}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">LS build planner</h1>
            <p className="max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
              Every field is optional. The estimate uses what you fill in, and the match % drops when sections are left blank.
            </p>
          </div>
        )}
      </header>

      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
        <div className="min-w-0 space-y-4">
          <div className="sticky top-0 z-30 -mx-4 border-b border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 lg:hidden">
            <EstimateSummary estimate={estimate} />
            <p className="mt-2 text-xs text-[var(--text-muted)]">{progress.filled} of {progress.total} details added</p>
            <button
              type="button"
              className="mt-2 min-h-11 text-sm font-medium underline decoration-[var(--border-strong)] underline-offset-2"
              aria-expanded={sourcesOpen}
              aria-controls="mobile-sources"
              onClick={() => setSourcesOpen((current) => !current)}
            >
              {sourcesOpen ? 'Hide cited pulls' : 'Cited pulls'}
            </button>
            {sourcesOpen && (
              <div id="mobile-sources" className="max-h-64 overflow-auto p-2">
                <EstimateDetails estimate={estimate} />
              </div>
            )}
            <nav aria-label="Form sections" className="mt-2 flex gap-2 overflow-x-auto px-1 py-2">
              {FORM_SECTIONS.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  className="min-h-11 shrink-0 rounded-lg border border-[var(--border-strong)] px-3 text-sm"
                  aria-controls={section.id}
                  aria-current={open[section.id] ? 'true' : undefined}
                  onClick={() => openSection(section.id)}
                >
                  {section.title}
                </button>
              ))}
            </nav>
          </div>

          <BuildForm
            plan={plan}
            update={update}
            open={open}
            onToggle={toggleSection}
            engineChoices={enginesForVehicle}
            injectorChoices={injectorChoices}
            pumpChoices={pumpChoices}
          />

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" variant="primary" onClick={onFinish}>Finish plan</Button>
            <Button type="button" variant="secondary" onClick={onShare}>Share this build</Button>
          </div>
          {shareUrl && (
            <div className="space-y-2">
              <label className="block min-w-0 text-sm" htmlFor="share-url">
                Share link, no account
                <Input id="share-url" readOnly value={shareUrl} className="mt-2" onFocus={(event) => event.currentTarget.select()} />
              </label>
              <p className="text-xs text-[var(--text-muted)]">{copied ? 'Copied to the clipboard.' : 'Copy the link if your browser blocked clipboard access.'}</p>
            </div>
          )}

          <section id="plan-results" className="scroll-mt-36 space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card variant="recommendation-primary">
                <h2 className="text-xl font-semibold">Fuel check</h2>
                {demand ? (
                  <>
                    <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
                      The fuel calculator puts this goal at {Math.round(demand.estimatedCrankHp)} crank hp
                      {plan.basis === 'wheel' ? ' after its drivetrain-loss assumption' : ''}.
                      At {dutyForMath(plan.dutyCycle)}% duty and {railForMath(plan.railPsi)} psi{plan.railPsi === null ? ' (rail left blank, so the 43.5 psi rating is used)' : ''}, it asks for {demand.requiredInjectorCcMin.toFixed(1)} cc per injector
                      ({demand.lbHrPerInjector.toFixed(1)} lb/hr at {demand.ratedPressurePsi} psi, then corrected and given a 10% margin).
                      BSFC used: {demand.bsfc} on {fuelName}.
                    </p>
                    {selectedInjector && injectorHeadroom !== null ? (
                      <p className="mt-4 text-sm font-medium">
                        {selectedInjector.name}: {calculateHeadroomStatus(injectorHeadroom)} ({formatHeadroomPercent(injectorHeadroom)} versus the calculator).
                        The catalog cc is an existing example value, not a new flow test.
                      </p>
                    ) : (
                      <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">No injector is selected yet. Pick one in Fuel system when you have a part in mind.</p>
                    )}
                  </>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">No horsepower goal yet. Add one and this check will show injector size. The goal is optional.</p>
                )}
              </Card>
              <Card variant="recommendation-primary">
                <h2 className="text-xl font-semibold">Airflow check</h2>
                {airflow ? (
                  <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
                    The turbo calculator, at {plan.powerAdder === 'none' ? '0 psi (naturally aspirated)' : `${boostPsiUsed(plan.boostPsi)} psi`}, {rpmForMath(plan.maxRpm)} rpm, and {veForMath(plan.volumetricEfficiency)}% VE on {sizeLabel}, calls for {airflow.requiredAirflowLbMin.toFixed(1)} lb/min.
                    Pressure ratio: {airflow.pressureRatio.toFixed(3)}. This is airflow, not a horsepower promise.
                  </p>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">Boost is 0. Enter a boost above 0 to run the airflow calculator for this power adder.</p>
                )}
                {plan.powerAdder === 'turbo' && suggestedTurbo && airflow && (
                  <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
                    Closest example-catalog turbo by the existing matcher: {suggestedTurbo.name}, stored at {suggestedTurbo.airflowLbMin} lb/min.
                    That stored airflow is catalog data, not a cited compressor map.
                  </p>
                )}
              </Card>
            </div>

            <Card variant="informational">
              <h2 className="text-xl font-semibold">Supporting parts and limits</h2>
              {flags.length === 0 ? (
                <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">Nothing to flag yet. Add a horsepower goal, an injector, or a pump and the checks will show up here.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {flags.map((flag) => (
                    <li key={flag.id} className="rounded-lg border p-4" style={{ borderColor: 'var(--border-subtle)' }}>
                      <p className="text-sm font-semibold">
                        {flag.severity === 'missing' ? 'Missing' : flag.severity === 'limit' ? 'Limit' : 'Check'} — {flag.title}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{flag.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card variant="informational">
              <h2 className="text-xl font-semibold">{shop ? 'Parts' : 'Example parts'}</h2>
              <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
                {shop ? shop.catalogNote : brandingConfig.affiliateDisclosure}
                {!shop && ' Placeholder affiliate links only.'}
              </p>
              <div className="mt-4 grid gap-3">
                {[selectedInjector, selectedPump, plan.powerAdder === 'turbo' ? suggestedTurbo : undefined].filter(Boolean).map((product) => {
                  const item = product as InjectorProduct | FuelSystemProduct | TurboProduct;
                  return (
                    <a
                      key={item.id}
                      href={item.link}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      onClick={() => openAffiliate(item)}
                      className="min-h-11 rounded-lg border p-4 text-sm hover:border-[var(--brand-primary)]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      <span className="font-semibold">{item.name}</span>
                      <span className="mt-2 block text-[var(--text-muted)]">
                        Example catalog{item.affiliateProvider ? ` · ${affiliateVendorLabel(item.affiliateProvider)}` : ''} · placeholder affiliate id
                      </span>
                    </a>
                  );
                })}
                {!selectedInjector && !selectedPump && plan.powerAdder !== 'turbo' && (
                  <p className="text-sm leading-6 text-[var(--text-secondary)]">No parts selected yet. Choose an injector, pump, or turbo to show an example link.</p>
                )}
              </div>
            </Card>

            <AccountPanel plan={plan} onOpen={(next) => { setPlan(normalizePlan(next)); setCopied(false); }} />
            {shop && <MailingOptIn shop={shop} />}
            {shop && <ShopLeadForm shop={shop} plan={plan} summaryLines={summaryLines} />}
          </section>
        </div>

        <aside className="sticky top-6 hidden max-h-[calc(100vh-3rem)] overflow-y-auto lg:block">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-soft)]">
            <h2 className="text-lg font-semibold">Live estimate</h2>
            <p className="mt-2 text-xs text-[var(--text-muted)]">{progress.filled} of {progress.total} details added</p>
            <div className="mt-4">
              <EstimateDetails estimate={estimate} />
            </div>
            <nav aria-label="Form sections" className="mt-6 space-y-2">
              {FORM_SECTIONS.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 text-left text-sm hover:bg-[var(--bg-surface-muted)]"
                  aria-controls={section.id}
                  aria-current={open[section.id] ? 'true' : undefined}
                  onClick={() => openSection(section.id)}
                >
                  <span className="font-medium">{section.title}</span>
                  <span className="truncate text-xs text-[var(--text-muted)]">{sectionSummary(section.id, plan)}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>
      </div>
    </div>
  );
}
