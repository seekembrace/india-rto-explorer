export interface YearPoint {
  year: number;
  count: number;
}

export interface FuelBuckets {
  petrol: number;
  diesel: number;
  electric: number;
  cngLpg: number;
  hybrid: number;
  other: number;
}

export interface ClassBuckets {
  twoWheeler: number;
  lmvCar: number;
  threeWheeler: number;
  commercialHeavy: number;
  tractorAgri: number;
  other: number;
}

export interface LabelCount {
  label: string;
  count: number;
}

export interface ScopeStats {
  totalActive: number;
  ytdYear: number;
  ytdCount: number;
  prevYear: number;
  prevYearCount: number;
  fiveYearCount: number;
  series: YearPoint[];
  fuel: {
    ytd: FuelBuckets;
    prev: FuelBuckets;
    topYtd?: LabelCount[];
  };
  vehicleClass: {
    ytd: ClassBuckets;
    prev: ClassBuckets;
    topYtd?: LabelCount[];
  };
}

export interface StateSnapshot extends ScopeStats {
  code: string;
  name: string;
  officeCount: number;
  rtoCount: number;
}

export interface NationalSnapshot {
  totalActive: number;
  ytdCount: number;
  prevYearCount: number;
  fiveYearCount: number;
  totalOffices: number;
  statesCovered: number;
  series: YearPoint[];
  fuel: {
    ytd: FuelBuckets;
    prev: FuelBuckets;
  };
  vehicleClass: {
    ytd: ClassBuckets;
    prev: FuelBuckets | ClassBuckets;
  };
}

export interface SnapshotPayload {
  source: 'parivahan-snapshot' | 'parivahan-live';
  sourceLabel: string;
  sourceUrl: string;
  copyrightUrl: string;
  fetchedAt: string;
  ytdYear: number;
  prevYear: number;
  notes: string;
  national: NationalSnapshot;
  states: Record<string, StateSnapshot>;
  featuredRtos: Record<string, ScopeStats>;
}

export interface RtoEntry {
  code: string; // e.g. KA-41
  num: number;
  stateCode: string;
  name: string;
  rawName: string;
  kind: 'rto' | 'suboffice' | 'fitness' | 'checkpost';
}

export interface RtoDirectoryPayload {
  fetchedAt: string;
  count: number;
  rtos: RtoEntry[];
}

export type MapMetric = 'total' | 'ytd' | 'evShare' | 'twoWheelerShare';
export type Timeframe = 'ytd' | 'prev' | 'fiveYear' | 'all';

export interface DataStatus {
  mode: 'live' | 'snapshot' | 'error';
  label: string;
  lastUpdated: string;
  proxyUrl: string;
  message?: string;
}
