import type { Metadata } from 'next';
import { CalculatorApp } from '@/components/calculator/CalculatorApp';

export const metadata: Metadata = {
  title: 'Turbo and fuel calculators',
  description: 'The original BuildIQ turbo airflow and fuel-system calculators.',
};

export default function CalculatorsPage() {
  return <CalculatorApp />;
}
