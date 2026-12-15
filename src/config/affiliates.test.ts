import { afterEach, describe, expect, it } from 'vitest';
import { affiliateId, buildAffiliateUrl } from '@/config/affiliates';

const ENV_KEYS = [
  'NEXT_PUBLIC_SUMMIT_AFFILIATE_ID',
  'NEXT_PUBLIC_JEGS_AFFILIATE_ID',
  'NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG',
  'NEXT_PUBLIC_FIC_AFFILIATE_ID',
] as const;

afterEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
});

describe('affiliate ids', () => {
  it('uses the placeholder id when no public env var is set', () => {
    expect(affiliateId('summit')).toEqual({
      id: 'PLACEHOLDER_SUMMIT_AFFILIATE_ID',
      placeholder: true,
    });
    expect(buildAffiliateUrl('amazon', '60 lb injectors')).toContain('PLACEHOLDER_AMAZON_ASSOCIATES_TAG');
  });

  it('reads each program id from its own public env var', () => {
    process.env.NEXT_PUBLIC_SUMMIT_AFFILIATE_ID = 'summit-test';
    process.env.NEXT_PUBLIC_JEGS_AFFILIATE_ID = 'jegs-test';
    process.env.NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG = 'amazon-test';
    process.env.NEXT_PUBLIC_FIC_AFFILIATE_ID = 'fic-test';

    expect(affiliateId('summit').id).toBe('summit-test');
    expect(affiliateId('jegs').id).toBe('jegs-test');
    expect(affiliateId('amazon').id).toBe('amazon-test');
    expect(affiliateId('fic').id).toBe('fic-test');
    expect(buildAffiliateUrl('fic', '1200cc injectors')).toContain('buildiq_affiliate=fic-test');
  });
});
