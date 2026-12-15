export interface ShopConfig {
  slug: string;
  name: string;
  tagline: string;
  primary: string;
  primaryHover: string;
  /** Short mark shown until a real logo file is added. */
  logoLabel: string;
  logoNote: string;
  /**
   * Inbox for the embed lead form. Null means the form does not send.
   * Do not guess a shop's address.
   */
  leadEmail: string | null;
}

export const shops: ShopConfig[] = [
  {
    slug: 'rowans-rides',
    name: "Rowan's Rides",
    tagline: 'Beta shop planner. Colors and mark are placeholders.',
    primary: '#c2410c',
    primaryHover: '#9a3412',
    logoLabel: 'RR',
    logoNote: 'Placeholder mark. No Rowan\'s Rides logo is in this repo.',
    leadEmail: null,
  },
  {
    slug: 'strong-speed-works',
    name: 'Strong Speed Works',
    tagline: 'Beta shop planner. Colors and mark are placeholders.',
    primary: '#0369a1',
    primaryHover: '#075985',
    logoLabel: 'SSW',
    logoNote: 'Placeholder mark. No Strong Speed Works logo is in this repo.',
    leadEmail: null,
  },
];

export function getShop(slug: string): ShopConfig | undefined {
  return shops.find((shop) => shop.slug === slug);
}
