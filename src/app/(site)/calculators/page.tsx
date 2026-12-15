import { CalculatorApp } from '@/components/calculator/CalculatorApp';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/calculators/',
  'Turbo and fuel calculators',
  'The original BuildIQ turbo airflow and fuel-system calculators.',
);

export default function CalculatorsPage() {
  return <CalculatorApp />;
}
