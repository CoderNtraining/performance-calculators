import { buildAffiliateUrl } from '@/config/affiliates';
import { FuelSystemProduct } from '@/types/products';

/**
 * Example pump catalog. maxHp values are the ceilings this repo already used.
 * They are not a new manufacturer rating. Links are placeholder affiliate searches.
 */
export const FUEL_SYSTEMS: FuelSystemProduct[] = [
  {
    id: 'fs-450',
    brand: 'Example catalog',
    name: 'Dual 255 LPH In-Tank Return System',
    maxHp: 600,
    compatibleFuels: ['pump_gas', 'e85'],
    note: 'Example row. The stored horsepower ceiling is existing catalog data, not a cited test.',
    source: 'customer',
    link: buildAffiliateUrl('summit', 'dual 255 lph fuel pump'),
    affiliateProvider: 'summit',
  },
  {
    id: 'fs-700',
    brand: 'Example catalog',
    name: 'Triple 325 LPH Return System',
    maxHp: 900,
    compatibleFuels: ['pump_gas', 'e85'],
    note: 'Example row. The stored horsepower ceiling is existing catalog data, not a cited test.',
    source: 'affiliate',
    link: buildAffiliateUrl('jegs', 'triple 325 lph fuel pump'),
    affiliateProvider: 'jegs',
  },
  {
    id: 'fs-1000',
    brand: 'Example catalog',
    name: 'Brushless Dual Pump Return System',
    maxHp: 1250,
    compatibleFuels: ['pump_gas', 'e85'],
    note: 'Example row. The stored horsepower ceiling is existing catalog data, not a cited test.',
    source: 'customer',
    link: buildAffiliateUrl('summit', 'brushless dual fuel pump'),
    affiliateProvider: 'summit',
  },
  {
    id: 'fs-1500',
    brand: 'Example catalog',
    name: 'Triple Brushless Competition System',
    maxHp: 1800,
    compatibleFuels: ['e85'],
    note: 'Example row. The stored horsepower ceiling is existing catalog data, not a cited test.',
    source: 'affiliate',
    link: buildAffiliateUrl('amazon', 'triple brushless fuel pump'),
    affiliateProvider: 'amazon',
  },
];
