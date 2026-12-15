export interface EngineOption {
  id: string;
  code: string;
  name: string;
  liters: number;
  /** Passed to the existing displacement parser, e.g. "5.3L". */
  displacementLabel: string;
  note?: string;
}

export interface VehicleOption {
  id: string;
  name: string;
  blurb: string;
  engineIds: string[];
}

export const engines: EngineOption[] = [
  {
    id: 'lr4',
    code: 'LR4',
    name: '4.8L LR4',
    liters: 4.8,
    displacementLabel: '4.8L',
    note: 'Truck 4.8. Factory ratings in the dataset are year-specific, not a dyno.',
  },
  {
    id: 'lm7',
    code: 'LM7',
    name: '5.3L LM7',
    liters: 5.3,
    displacementLabel: '5.3L',
    note: 'Iron-block truck 5.3. The only engine-dyno samples in the seed dataset are LM7 pulls.',
  },
  {
    id: 'l33',
    code: 'L33',
    name: '5.3L L33 HO',
    liters: 5.3,
    displacementLabel: '5.3L',
    note: 'Aluminum-block HO 5.3. No dyno sample is stored for this code.',
  },
  {
    id: 'lc9',
    code: 'LC9',
    name: '5.3L LC9',
    liters: 5.3,
    displacementLabel: '5.3L',
    note: 'Gen IV flex-fuel 5.3. No dyno sample is stored for this code.',
  },
  {
    id: 'l83',
    code: 'L83',
    name: '5.3L L83',
    liters: 5.3,
    displacementLabel: '5.3L',
    note: 'Gen V direct-injection 5.3. No dyno sample is stored for this code.',
  },
  {
    id: 'ls1',
    code: 'LS1',
    name: '5.7L LS1',
    liters: 5.7,
    displacementLabel: '5.7L',
    note: 'Wikipedia\'s Camaro Z28 table lists 305–310 hp and the SS table lists 320–325 hp for 1998–2002. Those spans are not stored as single dyno samples. Stored LS1 ratings are the Corvette figures.',
  },
  {
    id: 'lq4',
    code: 'LQ4',
    name: '6.0L LQ4',
    liters: 6.0,
    displacementLabel: '6.0L',
    note: 'Iron-block truck 6.0. No dyno sample is stored for this code.',
  },
  {
    id: 'lq9',
    code: 'LQ9',
    name: '6.0L LQ9',
    liters: 6.0,
    displacementLabel: '6.0L',
    note: 'HO truck 6.0. No dyno sample is stored for this code.',
  },
  {
    id: 'ls2',
    code: 'LS2',
    name: '6.0L LS2',
    liters: 6.0,
    displacementLabel: '6.0L',
    note: 'No dyno sample is stored for this code. Factory figures below are the ones the source states as single numbers.',
  },
  {
    id: 'ls3',
    code: 'LS3',
    name: '6.2L LS3',
    liters: 6.2,
    displacementLabel: '6.2L',
    note: 'No dyno sample is stored for this code.',
  },
  {
    id: 'l99',
    code: 'L99',
    name: '6.2L L99',
    liters: 6.2,
    displacementLabel: '6.2L',
    note: 'Camaro SS automatic. No dyno sample is stored for this code.',
  },
  {
    id: 'l86',
    code: 'L86',
    name: '6.2L L86',
    liters: 6.2,
    displacementLabel: '6.2L',
    note: 'Gen V truck 6.2. No dyno sample is stored for this code.',
  },
];

export const vehicles: VehicleOption[] = [
  {
    id: 'ls-swap',
    name: 'LS swap',
    blurb: 'Engine going into another vehicle.',
    engineIds: ['lr4', 'lm7', 'lq4', 'lq9', 'ls1', 'ls2', 'ls3'],
  },
  {
    id: 'camaro',
    name: 'Camaro',
    blurb: 'Fourth- and fifth-gen V8s in the dataset.',
    engineIds: ['ls1', 'ls3', 'l99'],
  },
  {
    id: 'corvette',
    name: 'Corvette',
    blurb: 'C5 and C6 base engines in the dataset.',
    engineIds: ['ls1', 'ls2', 'ls3'],
  },
  {
    id: 'silverado',
    name: 'Silverado / Sierra',
    blurb: 'Half-ton and HD V8s in the dataset.',
    engineIds: ['lr4', 'lm7', 'l33', 'lc9', 'l83', 'lq4', 'lq9', 'l86'],
  },
];

export function getVehicle(id: string): VehicleOption | undefined {
  return vehicles.find((vehicle) => vehicle.id === id);
}

export function getEngine(id: string): EngineOption | undefined {
  return engines.find((engine) => engine.id === id);
}
