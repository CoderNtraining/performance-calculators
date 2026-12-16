import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getQuestion, questions, QuestionSpec } from '@/data/questions';
import { explainInjectorDemand } from '@/lib/calculators/fuel';
import { calculateTurboSizing } from '@/lib/calculators/turbo';
import { listLimitFlags } from '@/lib/missingParts';
import { normalizePlan } from '@/lib/buildState';
import { pageMetadata } from '@/lib/pageMetadata';

export function generateStaticParams() {
  return questions.map((question) => ({ slug: question.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const question = getQuestion(slug);
  if (!question) return { title: 'Question not found' };
  return pageMetadata(`/questions/${question.slug}/`, question.title, question.description);
}

function FuelAnswer({ question }: { question: QuestionSpec }) {
  const demand = explainInjectorDemand(question.input);
  const fuelName = question.input.fuelType === 'e85' ? 'E85' : 'pump gas';
  const pumpPage = question.slug === 'fuel-pump-for-e85-ls';

  return (
    <div className="space-y-4 text-sm leading-6 text-[var(--text-secondary)]">
      <p>
        {pumpPage
          ? `For this E85 goal the fuel calculator's crank figure is ${demand.estimatedCrankHp.toFixed(1)} hp. A pump has to support at least that on E85. BuildIQ does not have a cited pump-flow test for this goal, so this page does not name a liters-per-hour number.`
          : `For ${question.input.horsepower} ${question.input.horsepowerType === 'crank' ? 'crank' : 'wheel'} horsepower on ${fuelName}, the fuel calculator calls for ${demand.requiredInjectorCcMin.toFixed(1)} cc per injector.`}
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>Crank horsepower used: {demand.estimatedCrankHp.toFixed(1)}</li>
        <li>Cylinders: {question.input.cylinderCount}</li>
        <li>Fuel: {fuelName}</li>
        <li>BSFC in this calculator: {demand.bsfc}</li>
        <li>Duty cycle: {question.input.injectorDutyCycle}% ({demand.dutyCycle.toFixed(2)})</li>
        <li>Per-injector flow at the rated pressure: {demand.lbHrPerInjector.toFixed(2)} lb/hr, which this calculator converts as {demand.ccAtRatedPressure.toFixed(1)} cc</li>
        <li>Rated pressure: {demand.ratedPressurePsi} psi. Rail pressure entered: {question.input.baseFuelPressure} psi. Pressure ratio: {demand.pressureRatio.toFixed(3)}</li>
        <li>After the pressure correction: {demand.ccAtRailPressure.toFixed(1)} cc. After the calculator&apos;s 10% margin: {demand.requiredInjectorCcMin.toFixed(1)} cc</li>
      </ul>
      {pumpPage && (
        <p>
          The same inputs also put injector demand at {demand.requiredInjectorCcMin.toFixed(1)} cc each. That is the calculator, not a recommendation of a specific brand.
        </p>
      )}
    </div>
  );
}

function AirflowAnswer({ question }: { question: QuestionSpec }) {
  const result = calculateTurboSizing(question.input);
  if (!result) {
    return <p className="text-sm text-[var(--text-secondary)]">The airflow calculator could not run on these inputs.</p>;
  }
  return (
    <div className="space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
      <p>
        At {question.input.boostPsi} psi, {question.input.maxRpm} rpm, and {question.input.volumetricEfficiency}% volumetric efficiency,
        a {question.input.engineDisplacement} engine needs {result.requiredAirflowLbMin.toFixed(1)} lb/min from the turbo calculator.
        Pressure ratio: {result.pressureRatio.toFixed(3)}.
      </p>
      <p>This is the airflow the calculator computes. It is not a horsepower estimate, and this page does not turn it into one.</p>
    </div>
  );
}

function ChecklistAnswer() {
  const plan = normalizePlan({
    vehicleId: 'ls-swap',
    engineId: 'lm7',
    goalHp: 500,
    basis: 'crank',
    fuel: 'pump_gas',
    powerAdder: 'none',
  });
  const demand = explainInjectorDemand({
    horsepower: plan.goalHp ?? 500,
    horsepowerType: 'crank',
    drivetrain: plan.drivetrain,
    fuelType: plan.fuel,
    cylinderCount: 8,
    injectorDutyCycle: plan.dutyCycle ?? 85,
    baseFuelPressure: plan.railPsi ?? 43.5,
  });
  const flags = listLimitFlags(plan, undefined, undefined);

  return (
    <div className="space-y-4 text-sm leading-6 text-[var(--text-secondary)]">
      <p>
        For a 500 crank-horsepower pump-gas 5.3 swap, with the planner&apos;s default 85% duty and 43.5 psi rail, the fuel calculator calls for {demand.requiredInjectorCcMin.toFixed(1)} cc per injector
        and treats the goal as {demand.estimatedCrankHp.toFixed(1)} crank hp. Nothing else on this list adds horsepower.
      </p>
      <ul className="space-y-3">
        {flags.map((flag) => (
          <li key={flag.id}>
            <span className="font-semibold text-[var(--text-primary)]">{flag.title}. </span>
            {flag.detail}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function QuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const question = getQuestion(slug);
  if (!question) notFound();

  return (
    <article className="space-y-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
        <Link href="/questions/" className="hover:underline">Questions</Link>
      </p>
      <h1 className="text-3xl font-bold tracking-tight">{question.title}</h1>
      <p className="max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">{question.description}</p>
      {question.kind === 'fuel' && <FuelAnswer question={question} />}
      {question.kind === 'airflow' && <AirflowAnswer question={question} />}
      {question.kind === 'checklist' && <ChecklistAnswer />}
      <p>
        <Link href={question.plannerHref} className="text-sm font-semibold text-[var(--text-primary)] underline underline-offset-2">
          Open this goal in the planner
        </Link>
      </p>
    </article>
  );
}
