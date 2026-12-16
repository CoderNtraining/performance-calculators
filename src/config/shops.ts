import type { CSSProperties } from 'react';

export type ShopColorScheme = 'light' | 'dark';

export interface ShopConfig {
  slug: string;
  name: string;
  tagline: string;
  colorScheme: ShopColorScheme;
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  muted: string;
  /** Decorative dividers only. Not used on form controls. */
  line: string;
  /** Border of inputs, selects, and outlined buttons. At least 3:1 on the card and the page. */
  control: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  /** Solid focus ring. At least 3:1 on the card and the page. */
  focus: string;
  logoSrc: string;
  logoWidth: number;
  logoHeight: number;
  /** Shown under the logo. Not a developer placeholder. */
  catalogNote: string;
  /**
   * Live inbox. Null means no address is confirmed, so nothing is emailed.
   * Do not put a guessed or public contact address here.
   */
  leadEmail: string | null;
}

export const shops: ShopConfig[] = [
  {
    slug: 'rowans-rides',
    name: "Rowan's Rides",
    tagline: 'Plan the build. The shop catalog is listed first.',
    colorScheme: 'light',
    background: '#F4F4F1',
    surface: '#FFFFFF',
    surfaceMuted: '#F4F4F1',
    text: '#171717',
    textSecondary: '#171717',
    muted: '#646464',
    line: '#DEDEDB',
    control: '#767676',
    primary: '#CF2928',
    primaryHover: '#A8201F',
    onPrimary: '#FFFFFF',
    focus: '#CF2928',
    logoSrc: '/shops/rowans-rides-logo.png',
    logoWidth: 452,
    logoHeight: 184,
    catalogNote: 'When this shop adds its own parts, those matches are listed first. The parts below are the shared example catalog. Affiliate links are placeholders and are not enrolled.',
    leadEmail: null,
  },
  {
    slug: 'strong-speed-works',
    name: 'Strong Speed Works',
    tagline: 'Plan the build. The shop catalog is listed first.',
    colorScheme: 'dark',
    background: '#111111',
    surface: '#1A1A1A',
    surfaceMuted: '#111111',
    text: '#F6F6F3',
    textSecondary: '#F6F6F3',
    muted: '#C8C8C2',
    line: '#363636',
    control: '#8A8A8A',
    primary: '#FF643D',
    primaryHover: '#E45632',
    onPrimary: '#111111',
    focus: '#FF643D',
    logoSrc: '/shops/strong-speed-works-logo.png',
    logoWidth: 512,
    logoHeight: 457,
    catalogNote: 'When this shop adds its own parts, those matches are listed first. The parts below are the shared example catalog. Affiliate links are placeholders and are not enrolled.',
    leadEmail: null,
  },
];

export function getShop(slug: string): ShopConfig | undefined {
  return shops.find((shop) => shop.slug === slug);
}

export function shopThemeStyle(shop: ShopConfig): CSSProperties {
  return {
    backgroundColor: shop.background,
    color: shop.text,
    ['--bg-app' as string]: shop.background,
    ['--bg-surface' as string]: shop.surface,
    ['--bg-surface-elevated' as string]: shop.surface,
    ['--bg-surface-muted' as string]: shop.surfaceMuted,
    ['--border-subtle' as string]: shop.line,
    ['--border-strong' as string]: shop.control,
    ['--text-primary' as string]: shop.text,
    ['--text-secondary' as string]: shop.textSecondary,
    ['--text-muted' as string]: shop.muted,
    ['--brand-primary' as string]: shop.primary,
    ['--brand-primary-hover' as string]: shop.primaryHover,
    ['--on-primary' as string]: shop.onPrimary,
    ['--focus-ring' as string]: shop.focus,
    ['--warning' as string]: shop.colorScheme === 'light' ? '#9A3412' : '#F59E0B',
    ['--danger' as string]: shop.colorScheme === 'light' ? '#B91C1C' : '#F87171',
  };
}
