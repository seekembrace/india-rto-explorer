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

export interface PeriodBreakdowns<T> {
  ytd: T | null;
  prev: T | null;
  fiveYear: T | null;
  active: T | null;
}

export interface ManifestPayload {
  schemaVersion: string;
  version: string;
  source: string;
  sourceLabel: string;
  sourceUrl: string;
  copyrightUrl: string;
  ytdYear: number;
  prevYear: number;
  fiveYearRange: [number, number];
  timestamps: {
    national: string;
    states: string;
    directory: string;
    rtos: string;
  };
  staleStates: string[];
  failedStates: string[];
  counts: {
    states: number;
    offices: number;
    rtosWithStats: number;
    rtosWithFullBreakdowns: number;
  };
}

export interface NationalPayload {
  schemaVersion: string;
  fetchedAt: string;
  status: 'verified' | 'partial';
  ytdYear: number;
  prevYear: number;
  fiveYearRange: [number, number];
  statesCovered: number;
  totalOffices: number;
  officesWithStats: number;
  totalActive: number;
  ytdCount: number;
  prevYearCount: number;
  fiveYearCount: number;
  series: YearPoint[];
  fuelByYear: Record<string, FuelBuckets | null>;
  classByYear: Record<string, ClassBuckets | null>;
  fuel: PeriodBreakdowns<FuelBuckets>;
  vehicleClass: PeriodBreakdowns<ClassBuckets>;
}

export interface StateRecord {
  code: string;
  upstreamCode: string;
  name: string;
  status: 'verified' | 'stale';
  fetchedAt: string;
  officeCount: number;
  registeringCount: number;
  officesWithStats: number;
  ytdYear: number;
  prevYear: number;
  fiveYearRange: [number, number];
  totalActive: number;
  ytdCount: number;
  prevYearCount: number;
  fiveYearCount: number;
  series: YearPoint[];
  fuelByYear: Record<string, FuelBuckets | null>;
  classByYear: Record<string, ClassBuckets | null>;
  fuel: PeriodBreakdowns<FuelBuckets>;
  vehicleClass: PeriodBreakdowns<ClassBuckets>;
}

export type OfficeKind = 'rto' | 'suboffice' | 'fitness' | 'checkpost' | 'authority';
export type OfficeDataStatus =
  | 'verified'
  | 'zero'
  | 'non_registering'
  | 'state_fallback_rejected'
  | 'unavailable';

export interface RtoDirectoryEntry {
  officeId: string;
  plateCode: string;
  vahanCode: number;
  stateCode: string;
  upstreamStateCode: string;
  name: string;
  rawName: string;
  kind: OfficeKind;
  aliases: string[];
  dataStatus: OfficeDataStatus;
  statusReason: string;
  totalActive: number | null;
  ytdCount: number | null;
  prevYearCount: number | null;
  fiveYearCount: number | null;
  hasDetailFile: boolean;
}

export interface RtoSummary {
  officeId: string;
  plateCode: string;
  name: string;
  kind: OfficeKind;
  dataStatus: OfficeDataStatus;
  fetchedAt: string;
  ytdYear: number;
  prevYear: number;
  fiveYearRange: [number, number];
  totalActive: number;
  ytdCount: number;
  prevYearCount: number;
  fiveYearCount: number;
  series: YearPoint[];
}

export interface RtoDetailPayload extends RtoSummary {
  hasFullBreakdown?: boolean;
  fuelByYear?: Record<string, FuelBuckets | null>;
  classByYear?: Record<string, ClassBuckets | null>;
  fuel?: PeriodBreakdowns<FuelBuckets>;
  vehicleClass?: PeriodBreakdowns<ClassBuckets>;
}

export interface CoveragePayload {
  generatedAt: string;
  summary: {
    totalStates: number;
    totalDirectoryEntries: number;
    verifiedWithStats: number;
    withFullBreakdowns: number;
    zeroActive: number;
    nonRegistering: number;
    stateFallbackRejected: number;
    unavailable: number;
  };
  byState: Record<
    string,
    {
      totalEntries: number;
      registeringEntries: number;
      verifiedWithStats: number;
      fullBreakdowns: number;
      coveragePct: number;
    }
  >;
  resolvedCodeMappings: { alias: string; officeId: string; note: string }[];
  unresolvedCodes: { code: string; note: string }[];
}

export type MapMetric =
  | 'total'
  | 'ytd'
  | 'prev'
  | 'evCount'
  | 'evShare'
  | 'twoWheelerShare'
  | 'carShare'
  | 'commercialShare'
  | 'petrolShare'
  | 'dieselShare'
  | 'vehiclesPerOffice'
  | 'perThousand';

/** Dynamic timeframe: ytd | prev | fiveYear | active | specific year string e.g. "2024" */
export type Timeframe = 'ytd' | 'prev' | 'fiveYear' | 'active' | `year:${number}`;

export type FreshnessState = 'live' | 'snapshot' | 'partial' | 'refreshing' | 'failed';

export interface DataStatus {
  state: FreshnessState;
  label: string;
  lastUpdated: string;
  nationalUpdated: string;
  proxyUrl: string;
  proxyReachable: boolean;
  message?: string;
}

export type PanelTab = 'overview' | 'analytics' | 'directory' | 'compare' | 'sources';
