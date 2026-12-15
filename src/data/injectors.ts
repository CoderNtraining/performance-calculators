import { buildAffiliateUrl } from '@/config/affiliates';
import { InjectorProduct } from '@/types/products';

/**
 * Example injector catalog. cc and lb/hr values are the figures this repo already used.
 * They are not a new flow-bench test. Links are placeholder affiliate searches.
 */
export const INJECTORS: InjectorProduct[] = [
  {
    id: 'inj-950',
    brand: 'Example catalog',
    name: '950cc High-Impedance Injectors',
    cc: 950,
    lbHr: 78,
    fuels: ['pump_gas'],
    note: 'Example row for mild street turbo applications. Flow figures are the existing catalog values.',
    source: 'customer',
    link: buildAffiliateUrl('summit', '950cc high impedance injectors'),
    affiliateProvider: 'summit',
  },
  {
    id: 'inj-1200',
    brand: 'Example catalog',
    name: '1200cc High-Impedance Injectors',
    cc: 1200,
    lbHr: 99,
    fuels: ['pump_gas', 'e85'],
    note: 'Example row for pump gas or E85. Flow figures are the existing catalog values.',
    source: 'affiliate',
    link: buildAffiliateUrl('fic', '1200cc high impedance injectors'),
    affiliateProvider: 'fic',
  },
  {
    id: 'inj-1650',
    brand: 'Example catalog',
    name: '1650cc High-Impedance Injectors',
    cc: 1650,
    lbHr: 136,
    fuels: ['pump_gas', 'e85'],
    note: 'Example row with more headroom. Flow figures are the existing catalog values.',
    source: 'customer',
    link: buildAffiliateUrl('jegs', '1650cc high impedance injectors'),
    affiliateProvider: 'jegs',
  },
  {
    id: 'inj-2200',
    brand: 'Example catalog',
    name: '2200cc Low-Impedance Injectors',
    cc: 2200,
    lbHr: 182,
    fuels: ['e85'],
    note: 'Example row aimed at ethanol in the original catalog. Flow figures are the existing catalog values.',
    source: 'affiliate',
    link: buildAffiliateUrl('amazon', '2200cc low impedance injectors'),
    affiliateProvider: 'amazon',
  },
  {
    id: 'inj-2600',
    brand: 'Example catalog',
    name: '2600cc Low-Impedance Injectors',
    cc: 2600,
    lbHr: 215,
    fuels: ['e85'],
    note: 'Example row for the top of the original catalog. Flow figures are the existing catalog values.',
    source: 'customer',
    link: buildAffiliateUrl('fic', '2600cc low impedance injectors'),
    affiliateProvider: 'fic',
  },
];
