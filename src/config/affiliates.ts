import { AffiliateProvider } from '@/types/products';

/**
 * Placeholder affiliate programs. IDs are not enrolled.
 * Drop a real id into the matching env var later; until then the placeholder is used
 * and every link is labeled as a placeholder in the UI.
 *
 * Env vars (all optional, public, not secret IDs we have today):
 * - NEXT_PUBLIC_SUMMIT_AFFILIATE_ID
 * - NEXT_PUBLIC_JEGS_AFFILIATE_ID
 * - NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG
 * - NEXT_PUBLIC_FIC_AFFILIATE_ID
 */
export interface AffiliateProgram {
  provider: Exclude<AffiliateProvider, 'custom'>;
  label: string;
  envVar: string;
  placeholderId: string;
  searchUrl: string;
  queryParam: string;
}

export const affiliatePrograms: Record<Exclude<AffiliateProvider, 'custom'>, AffiliateProgram> = {
  summit: {
    provider: 'summit',
    label: 'Summit Racing',
    envVar: 'NEXT_PUBLIC_SUMMIT_AFFILIATE_ID',
    placeholderId: 'PLACEHOLDER_SUMMIT_AFFILIATE_ID',
    searchUrl: 'https://www.summitracing.com/search',
    queryParam: 'keyword',
  },
  jegs: {
    provider: 'jegs',
    label: 'JEGS',
    envVar: 'NEXT_PUBLIC_JEGS_AFFILIATE_ID',
    placeholderId: 'PLACEHOLDER_JEGS_AFFILIATE_ID',
    searchUrl: 'https://www.jegs.com/search',
    queryParam: 'q',
  },
  amazon: {
    provider: 'amazon',
    label: 'Amazon',
    envVar: 'NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG',
    placeholderId: 'PLACEHOLDER_AMAZON_ASSOCIATES_TAG',
    searchUrl: 'https://www.amazon.com/s',
    queryParam: 'k',
  },
  fic: {
    provider: 'fic',
    label: 'Fuel Injector Connection',
    envVar: 'NEXT_PUBLIC_FIC_AFFILIATE_ID',
    placeholderId: 'PLACEHOLDER_FIC_AFFILIATE_ID',
    searchUrl: 'https://www.fuelinjectorconnection.com/search',
    queryParam: 'q',
  },
};

/**
 * Each id is a direct `process.env.NEXT_PUBLIC_*` read. Next inlines those
 * static accesses into the client bundle. A dynamic `process.env[name]` lookup
 * stays unset in the browser.
 */
function configuredAffiliateId(provider: Exclude<AffiliateProvider, 'custom'>): string | undefined {
  switch (provider) {
    case 'summit':
      return process.env.NEXT_PUBLIC_SUMMIT_AFFILIATE_ID;
    case 'jegs':
      return process.env.NEXT_PUBLIC_JEGS_AFFILIATE_ID;
    case 'amazon':
      return process.env.NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG;
    case 'fic':
      return process.env.NEXT_PUBLIC_FIC_AFFILIATE_ID;
  }
}

export function affiliateId(provider: Exclude<AffiliateProvider, 'custom'>): { id: string; placeholder: boolean } {
  const program = affiliatePrograms[provider];
  const fromEnv = configuredAffiliateId(provider)?.trim();
  if (fromEnv) return { id: fromEnv, placeholder: false };
  return { id: program.placeholderId, placeholder: true };
}

/** Search link with a placeholder (or configured) affiliate id. Not a signed-up program. */
export function buildAffiliateUrl(provider: Exclude<AffiliateProvider, 'custom'>, searchText: string): string {
  const program = affiliatePrograms[provider];
  const { id } = affiliateId(provider);
  const url = new URL(program.searchUrl);
  url.searchParams.set(program.queryParam, searchText);
  url.searchParams.set('buildiq_affiliate', id);
  return url.toString();
}

export function affiliateVendorLabel(provider: AffiliateProvider | undefined): string {
  if (!provider || provider === 'custom') return 'Example catalog';
  return affiliatePrograms[provider].label;
}
