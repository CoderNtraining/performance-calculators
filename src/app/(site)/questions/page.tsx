import Link from 'next/link';
import { questions } from '@/data/questions';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/questions/',
  'LS build questions',
  'Injector, fuel pump, and turbo airflow answers computed by the BuildIQ calculators.',
);

export default function QuestionsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight">Questions the calculators can answer</h1>
      <p className="max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
        Every number on these pages is produced by the fuel or airflow calculator, or it is omitted. They link into the planner with the same goal filled in.
      </p>
      <ul className="space-y-3">
        {questions.map((question) => (
          <li key={question.slug} className="rounded-[26px] border p-5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'rgba(15, 23, 42, 0.82)' }}>
            <Link href={`/questions/${question.slug}/`} className="text-lg font-semibold hover:underline">
              {question.title}
            </Link>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{question.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
