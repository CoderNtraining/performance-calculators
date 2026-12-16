import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAN, normalizePlan } from '@/lib/buildState';
import { FORM_SECTIONS, sectionSummary } from '@/lib/sectionSummaries';

function source(path: string): string {
  return readFileSync(resolve(path), 'utf8');
}

describe('shop customer page', () => {
  it('does not render the embed snippet', () => {
    const page = source('src/app/shop/[slug]/page.tsx');
    const planner = source('src/components/planner/Planner.tsx');
    const form = source('src/components/planner/BuildForm.tsx');
    const embedPage = source('src/app/shop/[slug]/embed/page.tsx');
    expect(page).not.toContain('embedSnippet');
    expect(page).not.toContain('/embed');
    expect(planner).not.toMatch(/embedSnippet\s*\(/);
    expect(planner).not.toContain('<iframe');
    expect(planner).not.toContain('/embed/');
    expect(form).not.toContain('embedSnippet');
    expect(embedPage).toContain('ShopEmbedCode');
  });

  it('opens vehicle and engine and leaves the other sections collapsed', () => {
    const open = FORM_SECTIONS.filter((section) => section.defaultOpen).map((section) => section.id);
    expect(open).toEqual(['vehicle', 'engine']);
    const disclosure = source('src/components/planner/Disclosure.tsx');
    expect(disclosure).toContain('aria-expanded');
    expect(disclosure).toContain('aria-controls');
    const button = source('src/components/ui/Button.tsx');
    expect(button).toContain('focus-visible:ring-offset-2');
  });

  it('summarizes a collapsed section from what is filled in', () => {
    const plan = DEFAULT_PLAN;
    expect(sectionSummary('engine', plan)).toBe('5.3L LM7');
    expect(sectionSummary('wheels', plan)).toBe('0 of 5 filled');
    const withTire = normalizePlan({ tireSize: '275/60R15', tireDiameter: 28 });
    expect(sectionSummary('wheels', withTire)).toContain('2 of 5 filled');
    expect(sectionSummary('wheels', withTire)).toContain('275/60R15');
  });
});
