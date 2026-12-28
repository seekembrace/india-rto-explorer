import type { ClassBuckets, FuelBuckets, ScopeStats, StateSnapshot, Timeframe } from '../types';

export function formatCompactIN(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_00_00_000) {
    const cr = num / 1_00_00_000;
    return `${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2)} Cr`;
  }
  if (num >= 1_00_000) {
    const l = num / 1_00_000;
    return `${l >= 10 ? l.toFixed(1) : l.toFixed(2)} L`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  }
  return num.toLocaleString('en-IN');
}

export function formatExactIN(num: number): string {
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('en-IN');
}

export function sumBuckets(b: Record<string, number> | FuelBuckets | ClassBuckets): number {
  return Object.values(b).reduce((acc, v) => acc + (Number(v) || 0), 0);
}

export function pct(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return (part / total) * 100;
}

export function getEvShare(fuel: FuelBuckets | undefined): number {
  if (!fuel) return 0;
  return pct(fuel.electric, sumBuckets(fuel));
}

export function getTwoWheelerShare(cls: ClassBuckets | undefined): number {
  if (!cls) return 0;
  return pct(cls.twoWheeler, sumBuckets(cls));
}

export function getStateMetricValue(st: StateSnapshot | undefined, metric: string): number {
  if (!st) return 0;
  switch (metric) {
    case 'ytd':
      return st.ytdCount;
    case 'evShare':
      return getEvShare(st.fuel.ytd);
    case 'twoWheelerShare':
      return getTwoWheelerShare(st.vehicleClass.ytd);
    case 'total':
    default:
      return st.totalActive;
  }
}

export function getScopeCount(stats: Pick<ScopeStats, 'totalActive' | 'ytdCount' | 'prevYearCount' | 'fiveYearCount'>, tf: Timeframe): number {
  switch (tf) {
    case 'ytd':
      return stats.ytdCount;
    case 'prev':
      return stats.prevYearCount;
    case 'fiveYear':
      return stats.fiveYearCount;
    case 'all':
    default:
      return stats.totalActive;
  }
}

export function formatDateTimeIST(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(d) + ' IST';
}

export function normalizeRtoInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatPlateDisplay(code: string): { state: string; num: string } {
  const [state, num] = code.split('-');
  return { state: state || '', num: num || '' };
}
