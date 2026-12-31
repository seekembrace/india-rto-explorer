import { vehiclesPerThousand } from '../data/population';
import type {
  ClassBuckets,
  FuelBuckets,
  MapMetric,
  NationalPayload,
  PeriodBreakdowns,
  RtoDetailPayload,
  StateRecord,
  Timeframe,
  YearPoint,
} from '../types';

export function sumBuckets(b: Record<string, number> | FuelBuckets | ClassBuckets | null | undefined): number {
  if (!b) return 0;
  return Object.values(b).reduce((acc, v) => acc + (Number.isFinite(Number(v)) ? Number(v) : 0), 0);
}

export function pct(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return (part / total) * 100;
}

export function getEvShare(fuel: FuelBuckets | null | undefined): number | null {
  if (!fuel) return null;
  const total = sumBuckets(fuel);
  if (total <= 0) return null;
  return pct(fuel.electric, total);
}

export function getTwoWheelerShare(cls: ClassBuckets | null | undefined): number | null {
  if (!cls) return null;
  const total = sumBuckets(cls);
  if (total <= 0) return null;
  return pct(cls.twoWheeler, total);
}

export function getCarShare(cls: ClassBuckets | null | undefined): number | null {
  if (!cls) return null;
  const total = sumBuckets(cls);
  if (total <= 0) return null;
  return pct(cls.lmvCar, total);
}

export function getCommercialShare(cls: ClassBuckets | null | undefined): number | null {
  if (!cls) return null;
  const total = sumBuckets(cls);
  if (total <= 0) return null;
  return pct(cls.commercialHeavy, total);
}

export function getFuelShare(fuel: FuelBuckets | null | undefined, key: keyof FuelBuckets): number | null {
  if (!fuel) return null;
  const total = sumBuckets(fuel);
  if (total <= 0) return null;
  return pct(fuel[key], total);
}

export function getTimeframeLabel(
  tf: Timeframe,
  ytdYear: number,
  prevYear: number,
  fiveYearRange: [number, number],
): string {
  if (tf === 'ytd') return `${ytdYear} YTD`;
  if (tf === 'prev') return `${prevYear}`;
  if (tf === 'fiveYear') return `${fiveYearRange[0]} to ${fiveYearRange[1]} YTD`;
  if (tf === 'active') return 'Total Active Vehicles';
  if (tf.startsWith('year:')) return tf.slice(5);
  return String(tf);
}

export function getTimeframeShortLabel(
  tf: Timeframe,
  ytdYear: number,
  prevYear: number,
): string {
  if (tf === 'ytd') return `${ytdYear} YTD`;
  if (tf === 'prev') return `${prevYear}`;
  if (tf === 'fiveYear') return '5Y';
  if (tf === 'active') return 'Active';
  if (tf.startsWith('year:')) return tf.slice(5);
  return String(tf);
}

export function getCountForTimeframe(
  scope: {
    totalActive: number;
    ytdCount: number;
    prevYearCount: number;
    fiveYearCount: number;
    series?: YearPoint[];
    ytdYear?: number;
  },
  tf: Timeframe,
): number | null {
  if (scope.ytdYear && scope.series) {
    const latest = scope.ytdYear;
    if (tf === 'ytd' || tf === 'prev') return scope.series.find(p=>p.year === latest-(tf==='prev'?1:0))?.count ?? null;
    if (tf === 'fiveYear' && !scope.series.some(p=>p.year>=latest-4 && p.year<=latest)) return null;
  }
  if (tf === 'ytd') return scope.ytdCount;
  if (tf === 'prev') return scope.prevYearCount;
  if (tf === 'fiveYear') return scope.fiveYearCount;
  if (tf === 'active') return scope.totalActive;
  if (tf.startsWith('year:')) {
    const yr = Number(tf.slice(5));
    const pt = scope.series?.find((p) => p.year === yr);
    return pt ? pt.count : null;
  }
  return null;
}

/**
 * Returns the exact breakdown matching the requested timeframe.
 * Strictly returns null if that period's data is unavailable (NEVER substitutes another year!).
 */
export function getBreakdownForTimeframe<T>(
  period: PeriodBreakdowns<T> | undefined,
  byYear: Record<string, T | null> | undefined,
  tf: Timeframe,
): T | null {
  if (tf.startsWith('year:')) {
    const yr = tf.slice(5);
    return byYear?.[yr] ?? null;
  }
  if (!period) return null;
  switch (tf) {
    case 'ytd':
      return period.ytd ?? null;
    case 'prev':
      return period.prev ?? null;
    case 'fiveYear':
      return period.fiveYear ?? null;
    case 'active':
      return period.active ?? null;
    default:
      return null;
  }
}

export function getStateMetricValue(st: StateRecord | undefined, metric: MapMetric, tf: Timeframe = 'ytd'): number | null {
  if (!st) return null;
  const fuel = getBreakdownForTimeframe(st.fuel, st.fuelByYear, tf);
  const cls = getBreakdownForTimeframe(st.vehicleClass, st.classByYear, tf);
  switch (metric) {
    case 'total':
    case 'ytd':
    case 'prev':
      return getCountForTimeframe(st, tf);
    case 'evCount':
      return fuel ? fuel.electric : null;
    case 'evShare':
      return getEvShare(fuel);
    case 'twoWheelerShare':
      return getTwoWheelerShare(cls);
    case 'carShare':
      return getCarShare(cls);
    case 'commercialShare':
      return getCommercialShare(cls);
    case 'petrolShare':
      return getFuelShare(fuel, 'petrol');
    case 'dieselShare':
      return getFuelShare(fuel, 'diesel');
    case 'perThousand':
      return vehiclesPerThousand(getCountForTimeframe(st,tf),st.code);
    case 'vehiclesPerOffice':
      {
        const count = getCountForTimeframe(st, tf);
        return st.registeringCount > 0 && count !== null ? Math.round(count / st.registeringCount) : null;
      }
    default:
      return null;
  }
}

export function getAvailableYears(scope: Pick<NationalPayload | StateRecord | RtoDetailPayload, 'fuelByYear'>): number[] {
  if (!scope.fuelByYear) return [];
  return Object.keys(scope.fuelByYear)
    .filter((k) => /^\d{4}$/.test(k) && scope.fuelByYear?.[k] != null)
    .map(Number)
    .sort((a, b) => a - b);
}

/** Downloads an array of rows as a valid RFC-4180 CSV file */
export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][], retrieved: (string | undefined)[]): void {
  const esc = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  if (rows.length !== retrieved.length) throw Error('Missing CSV provenance');
  const source = 'MoRTH Parivahan Analytics (VAHAN) via RTO Atlas';
  const link = 'https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan';
  const csv = [
    [...headers, 'Source', 'Source_URL', 'Retrieved_At'].map(esc).join(','),
    ...rows.map((r, i) => [...r, source, link, retrieved[i] || 'Unknown'].map(esc).join(',')),
  ].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
