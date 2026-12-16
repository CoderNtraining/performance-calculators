import { CITED_BUILDS, CitedBuild } from '@/data/citedBuilds';

/**
 * Published engine-dyno rows only. Factory ratings are excluded.
 * Numbers are the ones already checked against the source pages in citedBuilds.ts.
 * Do not add a row without a page that states the horsepower.
 */
export type DynoReference = CitedBuild & {
  measurement: 'engine_dyno_crank' | 'wheel_dyno';
  /** These pulls were cam-only or stock long blocks, not aftermarket heads. */
  heads: 'stock';
};

export const DYNO_REFERENCES: DynoReference[] = CITED_BUILDS
  .filter((build): build is CitedBuild & { measurement: 'engine_dyno_crank' | 'wheel_dyno' } =>
    build.measurement === 'engine_dyno_crank' || build.measurement === 'wheel_dyno')
  .map((build) => ({ ...build, heads: 'stock' as const }));
