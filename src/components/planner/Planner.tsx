'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { affiliateVendorLabel } from '@/config/affiliates';
import { brandingConfig } from '@/config/branding';
import { ShopConfig, shopThemeStyle } from '@/config/shops';
import { getEngine, getVehicle, vehicles } from '@/data/engines';
import { FUEL_SYSTEMS } from '@/data/fuelSystems';
import { INJECTORS } from '@/data/injectors';
import { CitedBuild } from '@/data/citedBuilds';
import { track } from '@/lib/analytics';
import { DEFAULT_PLAN, keepEmbedMode, normalizePlan, planFromSearchParams, shareTargets } from '@/lib/buildState';
import { explainInjectorDemand } from '@/lib/calculators/fuel';
import { calculateHeadroomStatus, formatHeadroomPercent } from '@/lib/calculators/shared';
import { calculateTurboSizing } from '@/lib/calculators/turbo';
import { listLimitFlags } from '@/lib/missingParts';
import { lookupPowerRange, PowerRangeResult, SampleRange, citedDynoCopy } from '@/lib/powerRange';
import { EMBED_CONTENT_ID, embedHeightMessage, embedSnippet } from '@/lib/embedSnippet';
import { getHeadroomPercent } from '@/lib/recommendationDisplay';
import { BuildPlan } from '@/types/plan';
import { FuelSystemProduct, InjectorProduct, TurboProduct } from '@/types/products';
import { ShopLeadForm } from '@/components/planner/ShopLeadForm';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

const PART_SLOTS = ['cam', 'heads', 'intake', 'exhaust', 'powerAdder', 'injectorId', 'pumpId', 'transmission', 'engineId'] as const;

const INDUCTION_LABEL: Record<PowerRangeResult['induction'], string> = {
  stock: 'stock cam, heads, intake, and exhaust',
  cam: 'a performance cam on otherwise stock parts',
  bolt_on: 'an intake or exhaust change and a stock cam',
  heads_cam: 'aftermarket or ported heads',
  turbo: 'a turbo',
  supercharger: 'a supercharger',
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium text-[var(--text-secondary)]">{label}</span>
      {children}
    </label>
  );
}

function CitationList({ builds }: { builds: CitedBuild[] }) {
  return (
    <ul className="space-y-3">
      {builds.map((build) => (
        <li key={build.id} className="text-sm leading-6 text-[var(--text-secondary)]">
          <a className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-2" href={build.sourceUrl} target="_blank" rel="noopener noreferrer">
            {build.sourceTitle}
          </a>
          <span> — {build.horsepower} hp{build.torqueLbFt ? ` and ${build.torqueLbFt} lb-ft` : ''}. {build.summary}</span>
        </li>
      ))}
    </ul>
  );
}

function RangeBlock({ title, range, note }: { title: string; range: SampleRange; note: string }) {
  const same = range.minHp === range.maxHp;
  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">{title}</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">
          {same ? `${range.minHp} hp` : `${range.minHp}–${range.maxHp} hp`}
        </p>
        {range.minTorqueLbFt !== null && range.maxTorqueLbFt !== null && (
          <p className="text-sm text-[var(--text-secondary)]">
            Torque in those sources: {range.minTorqueLbFt === range.maxTorqueLbFt
              ? `${range.minTorqueLbFt} lb-ft`
              : `${range.minTorqueLbFt}–${range.maxTorqueLbFt} lb-ft`}
          </p>
        )}
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{note}</p>
      </div>
      <CitationList builds={range.samples} />
    </div>
  );
}

export function Planner({ shop }: { shop?: ShopConfig }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [plan, setPlan] = useState<BuildPlan>(DEFAULT_PLAN);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');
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
  }, [embed, plan]);

  useEffect(() => {
    setOrigin(window.location.origin);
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
  const engine = getEngine(plan.engineId) ?? getEngine(vehicle.engineIds[0])!;
  const engineChoices = vehicle.engineIds.map((id) => getEngine(id)!).filter(Boolean);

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
      if (key === 'fuel') {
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

  const power = useMemo(() => lookupPowerRange(plan), [plan]);
  const demand = useMemo(() => {
    if (plan.goalHp === null) return null;
    return explainInjectorDemand({
      horsepower: plan.goalHp,
      horsepowerType: plan.basis === 'wheel' ? 'rwhp' : 'crank',
      drivetrain: plan.drivetrain,
      fuelType: plan.fuel,
      cylinderCount: 8,
      injectorDutyCycle: plan.dutyCycle,
      baseFuelPressure: plan.railPsi,
    });
  }, [plan]);

  const selectedInjector = INJECTORS.find((item) => item.id === plan.injectorId);
  const selectedPump = FUEL_SYSTEMS.find((item) => item.id === plan.pumpId);
  const injectorChoices = INJECTORS.filter((item) => item.fuels.includes(plan.fuel));
  const pumpChoices = FUEL_SYSTEMS.filter((item) => item.compatibleFuels.includes(plan.fuel));

  const airflow = useMemo(() => {
    if (plan.powerAdder !== 'none' && plan.boostPsi <= 0) return null;
    return calculateTurboSizing({
      selectedModes: ['turbo'],
      sizingMode: 'boost',
      engineDisplacement: engine.displacementLabel,
      cylinderCount: 8,
      boostPsi: plan.powerAdder === 'none' ? 0 : plan.boostPsi,
      maxRpm: plan.maxRpm,
      volumetricEfficiency: plan.volumetricEfficiency,
      horsepowerType: plan.basis === 'wheel' ? 'rwhp' : 'crank',
      horsepower: plan.goalHp ?? 0,
      drivetrain: plan.drivetrain,
      fuelType: plan.fuel,
      baseFuelPressure: plan.railPsi,
      injectorDutyCycle: plan.dutyCycle,
    });
  }, [engine.displacementLabel, plan]);

  const flags = useMemo(
    () => listLimitFlags(plan, selectedInjector, selectedPump),
    [plan, selectedInjector, selectedPump],
  );

  const summaryLines = [
    `${vehicle.name} / ${engine.name}`,
    `Goal: ${plan.goalHp === null ? 'not set' : plan.goalHp} ${plan.basis} hp on ${plan.fuel === 'e85' ? 'E85' : 'pump gas'} (${plan.use})`,
    `Cam ${plan.cam}, heads ${plan.heads}, intake ${plan.intake}, exhaust ${plan.exhaust}`,
    `Power adder: ${plan.powerAdder}${plan.powerAdder === 'none' ? '' : ` at ${plan.boostPsi} psi`}`,
    `Injectors: ${selectedInjector?.name ?? 'not selected'}`,
    `Pump: ${selectedPump?.name ?? 'not selected'}`,
    `Transmission: ${plan.transmission || 'not selected'}`,
    `Calculator crank figure: ${demand ? Math.round(demand.estimatedCrankHp) : 'no goal'} hp`,
    `Calculator injector need: ${demand ? demand.requiredInjectorCcMin.toFixed(1) : 'no goal'} cc`,
  ];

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
    document.getElementById('plan-summary')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  return (
    <div className={shop ? 'shop-theme min-w-0 space-y-8' : 'min-w-0 space-y-8'} style={theme} data-shop={shop?.slug}>
      <header className="space-y-3">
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
              <h1 className="text-3xl font-bold tracking-tight">{shop.name}</h1>
              <p className="text-sm text-[var(--text-secondary)]">{shop.tagline}</p>
            </div>
          </div>
        ) : (
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">LS build planner</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
              Pick the vehicle and engine, set a horsepower goal, and swap parts. The power figure is a range from cited results, or a clear empty state. Injector and airflow numbers come from the calculators.
            </p>
          </div>
        )}
        {!embed && shop && origin && (
          <div className="min-w-0 max-w-full text-xs leading-5 text-[var(--text-muted)]">
            <p>Embed</p>
            <code className="mt-1 block max-w-full whitespace-pre-wrap [overflow-wrap:anywhere]">{embedSnippet(origin, shop)}</code>
          </div>
        )}
      </header>

      <Card variant="informational">
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <Field label="Vehicle">
            <Select value={plan.vehicleId} onChange={(event) => update('vehicleId', event.target.value)} aria-label="Vehicle">
              {vehicles.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
          <Field label="Engine">
            <Select value={plan.engineId} onChange={(event) => update('engineId', event.target.value)} aria-label="Engine">
              {engineChoices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
          <Field label="Horsepower goal">
            <Input
              type="number"
              min={1}
              max={3000}
              value={plan.goalHp ?? ''}
              onChange={(event) => {
                const raw = event.target.value;
                if (raw.trim() === '') {
                  setPlan((current) => normalizePlan({ ...current, goalHp: null }));
                  setCopied(false);
                  return;
                }
                update('goalHp', Number(raw));
              }}
              aria-label="Horsepower goal"
              aria-invalid={plan.goalHp === null}
            />
            {plan.goalHp === null && (
              <span className="block text-xs text-[var(--warning)]" role="alert">Enter a horsepower goal from 1 to 3000.</span>
            )}
          </Field>
          <Field label="Horsepower basis">
            <Select value={plan.basis} onChange={(event) => update('basis', event.target.value as BuildPlan['basis'])} aria-label="Horsepower basis">
              <option value="crank">Crank hp</option>
              <option value="wheel">Wheel hp</option>
            </Select>
          </Field>
          <Field label="Fuel">
            <Select value={plan.fuel} onChange={(event) => update('fuel', event.target.value as BuildPlan['fuel'])} aria-label="Fuel">
              <option value="pump_gas">Pump gas</option>
              <option value="e85">E85</option>
            </Select>
          </Field>
          <Field label="Use">
            <Select value={plan.use} onChange={(event) => update('use', event.target.value as BuildPlan['use'])} aria-label="Use">
              <option value="street">Street</option>
              <option value="track">Track</option>
            </Select>
          </Field>
          <Field label="Drivetrain (for wheel-to-crank math)">
            <Select value={plan.drivetrain} onChange={(event) => update('drivetrain', event.target.value as BuildPlan['drivetrain'])} aria-label="Drivetrain">
              <option value="manual">Manual (calculator uses 15% loss)</option>
              <option value="auto">Automatic (calculator uses 18% loss)</option>
            </Select>
          </Field>
          <Field label="Transmission">
            <Select value={plan.transmission} onChange={(event) => update('transmission', event.target.value)} aria-label="Transmission">
              <option value="">Not selected</option>
              <option value="4l60e">4L60E</option>
              <option value="4l80e">4L80E</option>
              <option value="6l80e">6L80E</option>
              <option value="t56">T56</option>
              <option value="tr6060">TR-6060</option>
              <option value="other">Other</option>
            </Select>
          </Field>
        </div>
        {engine.note && <p className="mt-4 text-sm leading-6 text-[var(--text-muted)]">{engine.note}</p>}
      </Card>

      <Card variant="informational">
        <h2 className="text-lg font-semibold">Parts</h2>
        <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
          <Field label="Cam">
            <Select value={plan.cam} onChange={(event) => update('cam', event.target.value as BuildPlan['cam'])} aria-label="Cam">
              <option value="stock">Stock cam</option>
              <option value="performance">Performance cam</option>
            </Select>
          </Field>
          <Field label="Heads">
            <Select value={plan.heads} onChange={(event) => update('heads', event.target.value as BuildPlan['heads'])} aria-label="Heads">
              <option value="stock">Stock heads</option>
              <option value="ported">Ported or aftermarket heads</option>
            </Select>
          </Field>
          <Field label="Intake">
            <Select value={plan.intake} onChange={(event) => update('intake', event.target.value as BuildPlan['intake'])} aria-label="Intake">
              <option value="stock">Stock intake</option>
              <option value="aftermarket">Aftermarket intake</option>
            </Select>
          </Field>
          <Field label="Exhaust">
            <Select value={plan.exhaust} onChange={(event) => update('exhaust', event.target.value as BuildPlan['exhaust'])} aria-label="Exhaust">
              <option value="stock">Stock exhaust</option>
              <option value="headers">Headers and exhaust</option>
            </Select>
          </Field>
          <Field label="Power adder">
            <Select value={plan.powerAdder} onChange={(event) => update('powerAdder', event.target.value as BuildPlan['powerAdder'])} aria-label="Power adder">
              <option value="none">None</option>
              <option value="turbo">Turbo</option>
              <option value="supercharger">Supercharger</option>
            </Select>
          </Field>
          {plan.powerAdder !== 'none' && (
            <Field label="Boost (psi)">
              <Input type="number" min={0} max={45} step={0.1} value={plan.boostPsi} onChange={(event) => update('boostPsi', Number(event.target.value))} aria-label="Boost psi" />
            </Field>
          )}
          <Field label="Injectors">
            <Select value={plan.injectorId} onChange={(event) => update('injectorId', event.target.value)} aria-label="Injectors">
              <option value="">Not selected</option>
              {injectorChoices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
          <Field label="Fuel pump">
            <Select value={plan.pumpId} onChange={(event) => update('pumpId', event.target.value)} aria-label="Fuel pump">
              <option value="">Not selected</option>
              {pumpChoices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
          <Field label="Injector duty cycle (%)">
            <Input type="number" min={50} max={100} value={plan.dutyCycle} onChange={(event) => update('dutyCycle', Number(event.target.value))} aria-label="Injector duty cycle" />
          </Field>
          <Field label="Rail pressure (psi)">
            <Input type="number" min={20} max={80} step={0.1} value={plan.railPsi} onChange={(event) => update('railPsi', Number(event.target.value))} aria-label="Rail pressure" />
          </Field>
          <Field label="Redline used for airflow">
            <Input type="number" min={1000} max={12000} value={plan.maxRpm} onChange={(event) => update('maxRpm', Number(event.target.value))} aria-label="Redline" />
          </Field>
          <Field label="Volumetric efficiency (%)">
            <Input type="number" min={40} max={120} value={plan.volumetricEfficiency} onChange={(event) => update('volumetricEfficiency', Number(event.target.value))} aria-label="Volumetric efficiency" />
          </Field>
        </div>
        <p className="mt-4 text-xs leading-5 text-[var(--text-muted)]">
          Duty cycle defaults to 85 and rail pressure to 43.5 psi, matching the existing fuel calculator. 43.5 psi is the pressure that calculator rates injectors at, not a claim about this vehicle&apos;s stock rail. Redline defaults to 6,500 rpm and volumetric efficiency to 90, matching the airflow calculator.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Button type="button" variant="primary" onClick={onFinish}>Finish plan</Button>
          <Button type="button" variant="secondary" onClick={onShare}>Share this build</Button>
        </div>
        {shareUrl && (
          <div className="mt-4 space-y-2">
            <label className="block min-w-0 text-sm" htmlFor="share-url">
              Share link, no account
              <Input id="share-url" readOnly value={shareUrl} className="mt-1" onFocus={(event) => event.currentTarget.select()} />
            </label>
            <p className="text-xs text-[var(--text-muted)]">{copied ? 'Copied to the clipboard.' : 'Copy the link if your browser blocked clipboard access.'}</p>
          </div>
        )}
      </Card>

      <section id="plan-summary" className="space-y-6">
        <Card variant="summary">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">Cited power</Badge>
            <Badge variant="alternative">Not a promise</Badge>
          </div>
          <h2 className="mt-3 text-2xl font-bold">Power range</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            Looking for {INDUCTION_LABEL[power.induction]} on the {engine.code}, measured as {plan.basis} horsepower, on {plan.fuel === 'e85' ? 'E85' : 'pump gas'}.
          </p>
          <div className="mt-5 space-y-6">
            {power.headline ? (
              <RangeBlock
                title={citedDynoCopy(power.headline.samples.length, plan.basis).title}
                range={power.headline}
                note={citedDynoCopy(power.headline.samples.length, plan.basis).note}
              />
            ) : (
              <p className="text-sm leading-6 text-[var(--text-secondary)]">{power.emptyMessage}</p>
            )}
            {power.fuelUnstated && (
              <RangeBlock
                title={power.fuelUnstated.samples.length === 1 ? '1 cited build, fuel not stated' : 'Same parts, fuel not stated'}
                range={power.fuelUnstated}
                note={power.fuelUnstated.samples.length === 1
                  ? 'This pull matches the engine and parts, but the source does not name the fuel. It is not a pump-gas or E85 result.'
                  : 'These pulls match the engine and parts, but the source does not name the fuel. They are not a pump-gas or E85 range.'}
              />
            )}
            {power.otherBasis.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {plan.basis === 'wheel' ? 'Engine-dyno results, not converted' : 'Wheel-dyno results, not converted'}
                </p>
                <CitationList builds={power.otherBasis} />
              </div>
            )}
            {power.nearMisses.length > 0 && (
              <details className="space-y-3">
                <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Not included in the range ({power.nearMisses.length})
                </summary>
                <ul className="mt-3 space-y-3">
                  {power.nearMisses.map((miss) => (
                    <li key={miss.build.id} className="text-sm leading-6 text-[var(--text-secondary)]">
                      <a className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-2" href={miss.build.sourceUrl} target="_blank" rel="noopener noreferrer">
                        {miss.build.horsepower} hp — {miss.build.sourceTitle}
                      </a>
                      <span> — {miss.reason} {miss.build.summary}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">Factory ratings, not a dyno</p>
              {power.factoryForVehicle.length === 0 && power.factoryOther.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">No factory rating for this engine is stored.</p>
              ) : (
                <>
                  {plan.basis === 'wheel' && (
                    <p className="text-sm text-[var(--text-secondary)]">These are crank ratings. They are not wheel numbers, and this page does not convert them.</p>
                  )}
                  {power.factoryForVehicle.length > 0 && <CitationList builds={power.factoryForVehicle} />}
                  {power.factoryOther.length > 0 && (
                    <>
                      <p className="text-sm text-[var(--text-muted)]">Other applications of this engine code:</p>
                      <CitationList builds={power.factoryOther} />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card variant="recommendation-primary">
            <h2 className="text-xl font-bold">Fuel check</h2>
            {demand ? (
              <>
                <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                  The fuel calculator puts this goal at {Math.round(demand.estimatedCrankHp)} crank hp
                  {plan.basis === 'wheel' ? ' after its drivetrain-loss assumption' : ''}.
                  At {plan.dutyCycle}% duty and {plan.railPsi} psi, it asks for {demand.requiredInjectorCcMin.toFixed(1)} cc per injector
                  ({demand.lbHrPerInjector.toFixed(1)} lb/hr at {demand.ratedPressurePsi} psi, then corrected and given a 10% margin).
                  BSFC used: {demand.bsfc}.
                </p>
                {selectedInjector && injectorHeadroom !== null ? (
                  <p className="mt-3 text-sm font-medium">
                    {selectedInjector.name}: {calculateHeadroomStatus(injectorHeadroom)} ({formatHeadroomPercent(injectorHeadroom)} versus the calculator).
                    The catalog cc is an existing example value, not a new flow test.
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">No injector is selected, so there is no fit label yet.</p>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm leading-6 text-[var(--warning)]" role="alert">Enter a horsepower goal from 1 to 3000. The fuel check waits until there is a goal.</p>
            )}
          </Card>
          <Card variant="recommendation-primary">
            <h2 className="text-xl font-bold">Airflow check</h2>
            {airflow ? (
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                The turbo calculator, at {plan.powerAdder === 'none' ? '0 psi (naturally aspirated)' : `${plan.boostPsi} psi`}, {plan.maxRpm} rpm, and {plan.volumetricEfficiency}% VE on a {engine.displacementLabel}, calls for {airflow.requiredAirflowLbMin.toFixed(1)} lb/min.
                Pressure ratio: {airflow.pressureRatio.toFixed(3)}. This is airflow, not a horsepower estimate.
              </p>
            ) : (
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">Enter boost above 0 to run the airflow calculator for this power adder.</p>
            )}
            {plan.powerAdder === 'turbo' && suggestedTurbo && airflow && (
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
                Closest example-catalog turbo by the existing matcher: {suggestedTurbo.name}, stored at {suggestedTurbo.airflowLbMin} lb/min.
                That stored airflow is catalog data, not a cited compressor map.
              </p>
            )}
          </Card>
        </div>

        <Card variant="informational">
          <h2 className="text-xl font-bold">Supporting parts and limits</h2>
          <ul className="mt-4 space-y-3">
            {flags.map((flag) => (
              <li key={flag.id} className="rounded-2xl border p-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <p className="text-sm font-semibold">
                  {flag.severity === 'missing' ? 'Missing' : flag.severity === 'limit' ? 'Limit' : 'Check'} — {flag.title}
                </p>
                <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{flag.detail}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card variant="informational">
          <h2 className="text-xl font-bold">{shop ? 'Parts' : 'Example parts'}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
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
                  className="rounded-2xl border p-4 text-sm hover:border-[var(--brand-primary)]"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  <span className="font-semibold">{item.name}</span>
                  <span className="mt-1 block text-[var(--text-muted)]">
                    Example catalog{item.affiliateProvider ? ` · ${affiliateVendorLabel(item.affiliateProvider)}` : ''} · placeholder affiliate id
                  </span>
                </a>
              );
            })}
            {!selectedInjector && !selectedPump && plan.powerAdder !== 'turbo' && (
              <p className="text-sm text-[var(--text-secondary)]">Select an injector, pump, or turbo to show an example link.</p>
            )}
          </div>
        </Card>

        {shop && <ShopLeadForm shop={shop} plan={plan} summaryLines={summaryLines} />}
      </section>
    </div>
  );
}
