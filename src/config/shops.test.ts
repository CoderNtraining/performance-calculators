import { describe, expect, it } from 'vitest';
import { shops } from '@/config/shops';

function channel(hex: string, index: number): number {
  const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function contrast(a: string, b: string): number {
  const lum = (hex: string) => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
  const [hi, lo] = [lum(a), lum(b)].sort((left, right) => right - left);
  return (hi + 0.05) / (lo + 0.05);
}

describe('shop brand contrast', () => {
  it('meets WCAG AA for text and buttons', () => {
    for (const shop of shops) {
      expect(contrast(shop.text, shop.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(shop.text, shop.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(shop.muted, shop.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(shop.muted, shop.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(shop.onPrimary, shop.primary)).toBeGreaterThanOrEqual(4.5);
      expect(shop.control).not.toBe(shop.line);
      expect(contrast(shop.control, shop.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(shop.control, shop.background)).toBeGreaterThanOrEqual(3);
      expect(contrast(shop.control, shop.surfaceMuted)).toBeGreaterThanOrEqual(3);
      expect(contrast(shop.focus, shop.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(shop.focus, shop.background)).toBeGreaterThanOrEqual(3);
      expect(shop.leadEmail).toBeNull();
    }
  });

  it('keeps form-control borders at 3:1 on the card, the page, and the hover fill', () => {
    for (const shop of shops) {
      for (const adjacent of [shop.surface, shop.background, shop.surfaceMuted] as const) {
        expect(contrast(shop.control, adjacent)).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('keeps the focus ring at 3:1 on the card and the page', () => {
    for (const shop of shops) {
      expect(contrast(shop.focus, shop.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(shop.focus, shop.background)).toBeGreaterThanOrEqual(3);
    }
  });
});
