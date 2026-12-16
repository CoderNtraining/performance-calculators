import { ReactNode } from 'react';
import { EngineOption } from '@/data/engines';
import { vehicles } from '@/data/engines';
import { ChoiceWithOther } from '@/components/planner/ChoiceWithOther';
import { Disclosure } from '@/components/planner/Disclosure';
import { roadSpeedMph } from '@/lib/displacement';
import { fieldError } from '@/lib/fieldValidation';
import { boostPsiUsed, boostWarning, cubicInchError, dutyWarning, goalHpError, positiveNumberError, railWarning, rpmForMath, rpmWarning, veWarning } from '@/lib/numericInputs';
import { FORM_SECTIONS, sectionSummary } from '@/lib/sectionSummaries';
import { BuildPlan } from '@/types/plan';
import { FuelSystemProduct, InjectorProduct } from '@/types/products';
import { DraftNumberInput } from '@/components/ui/DraftNumberInput';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

const CONVERTER_BRANDS = ['Hughes', 'Circle D', 'FTI', 'TCI', 'ATI', 'Precision'] as const;
const TIRE_SIZES = ['275/60R15', '275/40R17', '295/65R15', '28x10.50R15', '29x12.50R15', '325/50R15'] as const;
const BRAKE_KITS = ['Stock', 'Wilwood', 'Baer', 'Brembo', 'PowerStop'] as const;

function Field({
  id,
  label,
  help,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2 text-sm" htmlFor={id}>
      <span className="font-medium text-[var(--text-secondary)]">{label}</span>
      {children}
      {help && <span className="block text-xs leading-5 text-[var(--text-muted)]">{help}</span>}
    </label>
  );
}

function Note({ children }: { children: string }) {
  return <p className="text-xs leading-5 text-[var(--text-muted)]" role="status">{children}</p>;
}

export function BuildForm({
  plan,
  update,
  open,
  onToggle,
  engineChoices,
  injectorChoices,
  pumpChoices,
}: {
  plan: BuildPlan;
  update: <K extends keyof BuildPlan>(key: K, value: BuildPlan[K]) => void;
  open: Record<string, boolean>;
  onToggle: (id: string) => void;
  engineChoices: EngineOption[];
  injectorChoices: InjectorProduct[];
  pumpChoices: FuelSystemProduct[];
}) {
  const ciError = fieldError(plan, 'totalCubicInches');
  const ciRange = cubicInchError(plan.totalCubicInches);
  const goalError = fieldError(plan, 'goalHp');
  const roadRpm = rpmForMath(plan.maxRpm);
  const roadSpeed = plan.tireDiameter !== null && plan.gearRatio !== null
    ? roadSpeedMph(roadRpm, plan.tireDiameter, plan.gearRatio)
    : null;
  const returnlessBase = plan.railPsi !== null && plan.railPsi > 0 ? plan.railPsi : 43.5;
  const returnlessDelta = returnlessBase - boostPsiUsed(plan.boostPsi);
  const railNote = railWarning(plan.railPsi);
  const dutyNote = dutyWarning(plan.dutyCycle);
  const rpmNote = rpmWarning(plan.maxRpm);
  const veNote = veWarning(plan.volumetricEfficiency);
  const boostNote = boostWarning(plan.boostPsi);
  const panels: Record<string, ReactNode> = {
    vehicle: (
      <Field id="vehicle" label="Vehicle" help="The vehicle this engine is going in. LS swap covers an engine in another car.">
        <Select id="vehicle" value={plan.vehicleId} onChange={(event) => update('vehicleId', event.target.value)} aria-label="Vehicle">
          {vehicles.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </Select>
      </Field>
    ),
    engine: (
      <div className="space-y-4">
        <Field id="engine" label="Base engine" help="Bore and stroker stay on this engine family. Cubic inches replace the size used in the estimate.">
          <Select id="engine" value={plan.engineId} onChange={(event) => update('engineId', event.target.value)} aria-label="Engine">
            {engineChoices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        </Field>
        <div className="flex flex-wrap gap-4">
          <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="h-5 w-5" checked={plan.bore} onChange={(event) => update('bore', event.target.checked)} />
            Bore
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="h-5 w-5" checked={plan.stroker} onChange={(event) => update('stroker', event.target.checked)} />
            Stroker
          </label>
        </div>
        {(plan.bore || plan.stroker) && (
          <Field
            id="total-cubic-inches"
            label="Total cubic inches"
            help="Optional. 200–700. Leave it blank to keep the base engine size. The match % drops until a size is entered."
          >
            <DraftNumberInput
              id="total-cubic-inches"
              label="Total cubic inches"
              value={plan.totalCubicInches}
              invalid={Boolean(ciError)}
              note={ciError ?? ciRange}
              error={Boolean(ciError || ciRange)}
              blankUses="the base engine size"
              onCommit={(value) => update('totalCubicInches', value)}
            />
          </Field>
        )}
      </div>
    ),
    'power-goal': (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="goal-hp" label="Horsepower goal" help="Optional. 1–3000. The fuel check runs after a goal is entered.">
          <DraftNumberInput
            id="goal-hp"
            label="Horsepower goal"
            allowDecimal={false}
            value={plan.goalHp}
            invalid={Boolean(goalError)}
            note={goalError ?? goalHpError(plan.goalHp)}
            error={Boolean(goalError || goalHpError(plan.goalHp))}
            blankUses="no horsepower goal"
            onCommit={(value) => update('goalHp', value)}
          />
        </Field>
        {goalError && <p className="text-xs leading-5 text-[var(--warning)] sm:col-span-2" role="alert">{goalError}</p>}
        <Field id="basis" label="Horsepower basis" help="Wheel goals use the calculator's drivetrain-loss assumption. The dyno range is not converted.">
          <Select id="basis" value={plan.basis} onChange={(event) => update('basis', event.target.value as BuildPlan['basis'])} aria-label="Horsepower basis">
            <option value="crank">Crank hp</option>
            <option value="wheel">Wheel hp</option>
          </Select>
        </Field>
        <Field id="use" label="Use" help="Street or track. This is stored with the plan. It does not add horsepower.">
          <Select id="use" value={plan.use} onChange={(event) => update('use', event.target.value as BuildPlan['use'])} aria-label="Use">
            <option value="street">Street</option>
            <option value="track">Track</option>
          </Select>
        </Field>
        <Field id="drivetrain" label="Drivetrain" help="Used only when a wheel-horsepower goal is turned into a crank figure. Manual 15%, automatic 18%.">
          <Select id="drivetrain" value={plan.drivetrain} onChange={(event) => update('drivetrain', event.target.value as BuildPlan['drivetrain'])} aria-label="Drivetrain">
            <option value="manual">Manual</option>
            <option value="auto">Automatic</option>
          </Select>
        </Field>
      </div>
    ),
    'fuel-tune': (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fuel-detail" label="Fuel" help="E85 and methanol use the E85 fuel-calculator setting. Pump 91, pump 93, and race gas use the pump-gas setting. Methanol has no separate BSFC stored.">
          <Select id="fuel-detail" value={plan.fuelDetail} onChange={(event) => update('fuelDetail', event.target.value as BuildPlan['fuelDetail'])} aria-label="Fuel">
            <option value="pump_91">Pump 91</option>
            <option value="pump_93">Pump 93</option>
            <option value="e85">E85</option>
            <option value="race">Race gas</option>
            <option value="methanol">Methanol</option>
          </Select>
        </Field>
        <Field id="ecu-type" label="ECU" help="Optional. A blank ECU lowers the match. It does not add horsepower.">
          <Select id="ecu-type" value={plan.ecuType} onChange={(event) => update('ecuType', event.target.value as BuildPlan['ecuType'])} aria-label="ECU">
            <option value="">Not set</option>
            <option value="stock">Stock or factory reflash</option>
            <option value="standalone">Standalone</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        {plan.ecuType === 'standalone' && (
          <Field id="standalone-ecu" label="Standalone ECU" help="Holley is called out because one cited cam test used a Holley Dominator. Other brands are not a horsepower adder.">
            <Select id="standalone-ecu" value={plan.standaloneEcu} onChange={(event) => update('standaloneEcu', event.target.value as BuildPlan['standaloneEcu'])} aria-label="Standalone ECU">
              <option value="">Not set</option>
              <option value="holley">Holley</option>
              <option value="fueltech">FuelTech</option>
              <option value="haltech">Haltech</option>
              <option value="ms3">MS3</option>
              <option value="other">Other</option>
            </Select>
          </Field>
        )}
        <Field id="tune-type" label="Tune" help="Optional. Dyno, mail-order, or none. A blank tune lowers the match.">
          <Select id="tune-type" value={plan.tuneType} onChange={(event) => update('tuneType', event.target.value as BuildPlan['tuneType'])} aria-label="Tune">
            <option value="">Not set</option>
            <option value="dyno">Dyno tune</option>
            <option value="mail-order">Mail-order / e-tune</option>
            <option value="none">None</option>
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field id="ecu-notes" label="ECU notes" help="Optional. Name an unlisted ECU or tuner here.">
            <Input id="ecu-notes" value={plan.ecuNotes} maxLength={200} onChange={(event) => update('ecuNotes', event.target.value)} aria-label="ECU notes" />
          </Field>
        </div>
      </div>
    ),
    'engine-parts': (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="cam" label="Cam" help="Stock or a performance cam. The cited cam pulls were not the stock LM7 cam.">
          <Select id="cam" value={plan.cam} onChange={(event) => update('cam', event.target.value as BuildPlan['cam'])} aria-label="Cam">
            <option value="stock">Stock cam</option>
            <option value="performance">Performance cam</option>
          </Select>
        </Field>
        <Field id="heads" label="Heads" help="The cited pulls used stock long-block heads.">
          <Select id="heads" value={plan.heads} onChange={(event) => update('heads', event.target.value as BuildPlan['heads'])} aria-label="Heads">
            <option value="stock">Stock heads</option>
            <option value="ported">Ported or aftermarket heads</option>
          </Select>
        </Field>
        <Field id="intake" label="Intake">
          <Select id="intake" value={plan.intake} onChange={(event) => update('intake', event.target.value as BuildPlan['intake'])} aria-label="Intake">
            <option value="stock">Stock intake</option>
            <option value="aftermarket">Aftermarket intake</option>
          </Select>
        </Field>
        <Field id="exhaust" label="Exhaust">
          <Select id="exhaust" value={plan.exhaust} onChange={(event) => update('exhaust', event.target.value as BuildPlan['exhaust'])} aria-label="Exhaust">
            <option value="stock">Stock exhaust</option>
            <option value="headers">Headers and exhaust</option>
          </Select>
        </Field>
        <Field id="power-adder" label="Power adder" help="None, turbo, or supercharger. There is no cited turbo dyno in the dataset.">
          <Select id="power-adder" value={plan.powerAdder} onChange={(event) => update('powerAdder', event.target.value as BuildPlan['powerAdder'])} aria-label="Power adder">
            <option value="none">None</option>
            <option value="turbo">Turbo</option>
            <option value="supercharger">Supercharger</option>
          </Select>
        </Field>
        {plan.powerAdder !== 'none' && (
          <Field id="boost-psi" label="Boost (psi)" help="Peak boost. Blank, and a value that is not a number, use 8 psi. 0 stays 0 and does not run the airflow calculator.">
            <DraftNumberInput id="boost-psi" label="Boost psi" value={plan.boostPsi} note={boostNote?.message ?? null} error={boostNote?.error ?? false} blankUses="8 psi" onCommit={(value) => update('boostPsi', value)} />
          </Field>
        )}
      </div>
    ),
    'fuel-system': (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="injectors" label="Injectors" help="Example catalog only. Leave blank if you have not picked one.">
            <Select id="injectors" value={plan.injectorId} onChange={(event) => update('injectorId', event.target.value)} aria-label="Injectors">
              <option value="">Not selected</option>
              {injectorChoices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
          <Field id="fuel-pump" label="Fuel pump" help="Example catalog only. Leave blank if you have not picked one.">
            <Select id="fuel-pump" value={plan.pumpId} onChange={(event) => update('pumpId', event.target.value)} aria-label="Fuel pump">
              <option value="">Not selected</option>
              {pumpChoices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
          <Field id="duty-cycle" label="Injector duty cycle (%)" help="Optional. Blank uses 85%, matching the fuel calculator. A number outside 50–100 is kept.">
            <DraftNumberInput id="duty-cycle" label="Injector duty cycle" value={plan.dutyCycle} note={dutyNote?.message ?? null} error={dutyNote?.error ?? false} blankUses="85% duty" onCommit={(value) => update('dutyCycle', value)} />
          </Field>
          <Field id="rail-psi" label="Rail pressure (psi)" help="Optional. Assumes a 1:1 boost-referenced regulator unless you choose returnless below. Blank uses the 43.5 psi injector rating. 58 psi is a common returnless base. Direct injection can be far higher.">
            <DraftNumberInput id="rail-psi" label="Rail pressure" value={plan.railPsi} note={railNote?.message ?? null} error={railNote?.error ?? false} blankUses="the 43.5 psi injector rating" onCommit={(value) => update('railPsi', value)} />
          </Field>
          <Field id="rail-reference" label="Rail reference" help={plan.railBoostReferenced
            ? '1:1 boost-referenced regulator. Boost raises rail pressure with manifold pressure, so the injector differential stays at the rail number.'
            : 'Returnless, not boost-referenced. Boost is subtracted from rail pressure. Effective psi = rail − boost.'}>
            <Select
              id="rail-reference"
              value={plan.railBoostReferenced ? 'boost-referenced' : 'returnless'}
              aria-label="Rail reference"
              onChange={(event) => update('railBoostReferenced', event.target.value === 'boost-referenced')}
            >
              <option value="boost-referenced">1:1 boost-referenced regulator</option>
              <option value="returnless">Returnless / not boost-referenced</option>
            </Select>
            {!plan.railBoostReferenced && (
              <Note>
                {returnlessDelta > 0
                  ? `Returnless: effective pressure across the injector is ${returnlessDelta} psi (rail − boost).`
                  : 'Returnless rail minus boost is not above 0 psi, so injector size uses the 43.5 psi rating instead of that delta.'}
              </Note>
            )}
          </Field>
          <Field id="redline" label="Redline (rpm)" help="Optional. Blank uses 6,500 rpm for airflow and the 1:1 road-speed figure.">
            <DraftNumberInput id="redline" label="Redline" allowDecimal={false} value={plan.maxRpm} note={rpmNote?.message ?? null} error={rpmNote?.error ?? false} blankUses="6,500 rpm" onCommit={(value) => update('maxRpm', value)} />
          </Field>
          <Field id="ve" label="Volumetric efficiency (%)" help="Optional. Blank uses 90, matching the airflow calculator.">
            <DraftNumberInput id="ve" label="Volumetric efficiency" value={plan.volumetricEfficiency} note={veNote?.message ?? null} error={veNote?.error ?? false} blankUses="90% volumetric efficiency" onCommit={(value) => update('volumetricEfficiency', value)} />
          </Field>
        </div>
      </div>
    ),
    drivetrain: (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="transmission" label="Transmission" help="Optional. No cited torque capacity is stored for these.">
          <Select id="transmission" value={plan.transmission} onChange={(event) => update('transmission', event.target.value)} aria-label="Transmission">
            <option value="">Not selected</option>
            <option value="4l60e">4L60E</option>
            <option value="4l80e">4L80E</option>
            <option value="6l80e">6L80E</option>
            <option value="t56">T56</option>
            <option value="tr6060">TR-6060</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <ChoiceWithOther
          id="converter-brand"
          label="Torque converter brand"
          help="Optional. Pick a common brand or Other and type the name."
          options={CONVERTER_BRANDS}
          value={plan.converterBrand}
          onChange={(value) => update('converterBrand', value)}
        />
        <Field id="converter-diameter" label="Converter diameter (in)" help="Optional. Inches.">
          <DraftNumberInput id="converter-diameter" label="Converter diameter" value={plan.converterDiameter} note={positiveNumberError(plan.converterDiameter, 'Converter diameter')} error={Boolean(positiveNumberError(plan.converterDiameter, 'Converter diameter'))} blankUses="no converter diameter" onCommit={(value) => update('converterDiameter', value)} />
        </Field>
        <Field id="converter-stall" label="Converter stall (rpm)" help="Optional. Stall speed in rpm.">
          <DraftNumberInput id="converter-stall" label="Converter stall" allowDecimal={false} value={plan.converterStall} note={positiveNumberError(plan.converterStall, 'Converter stall')} error={Boolean(positiveNumberError(plan.converterStall, 'Converter stall'))} blankUses="no converter stall" onCommit={(value) => update('converterStall', value)} />
        </Field>
      </div>
    ),
    wheels: (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="wheel-diameter" label="Wheel diameter (in)" help="Optional. Inches.">
          <DraftNumberInput id="wheel-diameter" label="Wheel diameter" value={plan.wheelDiameter} note={positiveNumberError(plan.wheelDiameter, 'Wheel diameter')} error={Boolean(positiveNumberError(plan.wheelDiameter, 'Wheel diameter'))} blankUses="no wheel diameter" onCommit={(value) => update('wheelDiameter', value)} />
        </Field>
        <Field id="wheel-width" label="Wheel width (in)" help="Optional. Inches.">
          <DraftNumberInput id="wheel-width" label="Wheel width" value={plan.wheelWidth} note={positiveNumberError(plan.wheelWidth, 'Wheel width')} error={Boolean(positiveNumberError(plan.wheelWidth, 'Wheel width'))} blankUses="no wheel width" onCommit={(value) => update('wheelWidth', value)} />
        </Field>
        <div className="sm:col-span-2">
          <ChoiceWithOther
            id="tire-size"
            label="Tire size"
            help="Optional. A common size, or Other for a size that is not listed. Road speed uses tire diameter, not this label."
            options={TIRE_SIZES}
            value={plan.tireSize}
            onChange={(value) => update('tireSize', value)}
          />
        </div>
        <Field id="tire-diameter" label="Tire diameter (in)" help="Optional. Overall diameter in inches, used for road speed.">
          <DraftNumberInput id="tire-diameter" label="Tire diameter" value={plan.tireDiameter} note={positiveNumberError(plan.tireDiameter, 'Tire diameter')} error={Boolean(positiveNumberError(plan.tireDiameter, 'Tire diameter'))} blankUses="no tire diameter" onCommit={(value) => update('tireDiameter', value)} />
        </Field>
        <Field id="tire-type" label="Tire type" help="Optional.">
          <Select id="tire-type" value={plan.tireType} onChange={(event) => update('tireType', event.target.value as BuildPlan['tireType'])} aria-label="Tire type">
            <option value="">Not set</option>
            <option value="radial">Radial</option>
            <option value="drag-radial">Drag radial</option>
            <option value="slick">Slick</option>
          </Select>
        </Field>
      </div>
    ),
    brakes: (
      <div className="grid gap-4 sm:grid-cols-2">
        <ChoiceWithOther
          id="brake-front"
          label="Front brakes"
          help="Optional. A common kit, or Other and the name."
          options={BRAKE_KITS}
          value={plan.brakeFront}
          onChange={(value) => update('brakeFront', value)}
        />
        <ChoiceWithOther
          id="brake-rear"
          label="Rear brakes"
          help="Optional. A common kit, or Other and the name."
          options={BRAKE_KITS}
          value={plan.brakeRear}
          onChange={(value) => update('brakeRear', value)}
        />
      </div>
    ),
    'rear-end': (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="rear-end" label="Rear end" help="Optional. Pick a housing, or Other and describe it below.">
            <Select id="rear-end" value={plan.rearEndType} onChange={(event) => update('rearEndType', event.target.value as BuildPlan['rearEndType'])} aria-label="Rear end">
              <option value="">Not set</option>
              <option value="8.8">8.8</option>
              <option value="9-inch">9-inch</option>
              <option value="12-bolt">12-bolt</option>
              <option value="dana-60">Dana 60</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field id="gear-ratio" label="Ring and pinion" help="Optional. For example 3.73. Used with tire diameter for a 1:1 road speed.">
            <DraftNumberInput id="gear-ratio" label="Gear ratio" value={plan.gearRatio} note={positiveNumberError(plan.gearRatio, 'Gear ratio')} error={Boolean(positiveNumberError(plan.gearRatio, 'Gear ratio'))} blankUses="no gear ratio" onCommit={(value) => update('gearRatio', value)} />
          </Field>
        </div>
        <Field id="rear-notes" label="Rear end notes" help="Optional. Use this when the housing is not listed.">
          <Input id="rear-notes" value={plan.rearEndNotes} maxLength={80} onChange={(event) => update('rearEndNotes', event.target.value)} aria-label="Rear end notes" />
        </Field>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          {roadSpeed === null
            ? 'Add tire diameter and a gear ratio to see a road speed. The formula is (rpm × tire diameter) / (gear × 336) at 1:1. It is not a dyno result.'
            : `About ${Math.round(roadSpeed)} mph at ${roadRpm} rpm in 1:1. Formula: (rpm × tire diameter) / (gear × 336). Not a dyno result.`}
        </p>
      </div>
    ),
    suspension: (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="suspension" label="Suspension" help="Optional. Stock, lowered, drag, or handling.">
          <Select id="suspension" value={plan.suspension} onChange={(event) => update('suspension', event.target.value as BuildPlan['suspension'])} aria-label="Suspension">
            <option value="">Not set</option>
            <option value="stock">Stock</option>
            <option value="lowered">Lowered</option>
            <option value="drag">Drag-focused</option>
            <option value="handling">Handling-focused</option>
          </Select>
        </Field>
        <Field id="suspension-notes" label="Suspension notes" help="Optional. Springs, arms, or anything the list does not cover.">
          <Input id="suspension-notes" value={plan.suspensionNotes} maxLength={80} onChange={(event) => update('suspensionNotes', event.target.value)} aria-label="Suspension notes" />
        </Field>
      </div>
    ),
  };

  return (
    <div className="space-y-4">
      {FORM_SECTIONS.map((section) => (
        <Disclosure
          key={section.id}
          id={section.id}
          title={section.title}
          summary={sectionSummary(section.id, plan)}
          open={open[section.id] ?? section.defaultOpen}
          onToggle={() => onToggle(section.id)}
        >
          {panels[section.id]}
        </Disclosure>
      ))}
    </div>
  );
}
