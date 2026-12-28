import type {
  ClassBuckets,
  DataStatus,
  FuelBuckets,
  RtoDirectoryPayload,
  ScopeStats,
  SnapshotPayload,
} from '../types';

const PROXY_STORAGE_KEY = 'rto_explorer_proxy_url';
const ENV_PROXY = (import.meta.env.VITE_PROXY_URL || '').trim().replace(/\/+$/, '');

export function getSavedProxyUrl(): string {
  try {
    const stored = localStorage.getItem(PROXY_STORAGE_KEY);
    if (stored !== null) return stored.trim().replace(/\/+$/, '');
  } catch {
    // ignore storage errors
  }
  return ENV_PROXY;
}

export function setSavedProxyUrl(url: string): void {
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) {
      localStorage.setItem(PROXY_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(PROXY_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

function bucketFuel(chart: { labels?: string[]; data?: number[] } | undefined): FuelBuckets {
  const buckets: FuelBuckets = { petrol: 0, diesel: 0, electric: 0, cngLpg: 0, hybrid: 0, other: 0 };
  if (!chart?.labels || !chart?.data) return buckets;
  for (let i = 0; i < chart.labels.length; i++) {
    const label = String(chart.labels[i] || '').toUpperCase();
    const val = Number(chart.data[i] || 0);
    if (!Number.isFinite(val) || val <= 0) continue;
    if (label.includes('ELECTRIC') || label.includes('PURE EV') || label === 'EV' || label.includes('SOLAR')) {
      buckets.electric += val;
    } else if (label.includes('HYBRID')) {
      buckets.hybrid += val;
    } else if (label.includes('CNG') || label.includes('LPG') || label.includes('LNG')) {
      buckets.cngLpg += val;
    } else if (label.includes('DIESEL')) {
      buckets.diesel += val;
    } else if (label.includes('PETROL') || label.includes('ETHANOL') || label.includes('FLEX')) {
      buckets.petrol += val;
    } else {
      buckets.other += val;
    }
  }
  return buckets;
}

function bucketClass(chart: { labels?: string[]; data?: number[] } | undefined): ClassBuckets {
  const buckets: ClassBuckets = {
    twoWheeler: 0,
    lmvCar: 0,
    threeWheeler: 0,
    commercialHeavy: 0,
    tractorAgri: 0,
    other: 0,
  };
  if (!chart?.labels || !chart?.data) return buckets;
  for (let i = 0; i < chart.labels.length; i++) {
    const label = String(chart.labels[i] || '').toUpperCase();
    const val = Number(chart.data[i] || 0);
    if (!Number.isFinite(val) || val <= 0) continue;
    if (
      label.includes('M-CYCLE') ||
      label.includes('MOPED') ||
      label.includes('MOTOR CYCLE') ||
      label.includes('SCOOTER')
    ) {
      buckets.twoWheeler += val;
    } else if (
      label.includes('THREE WHEELER') ||
      label.includes('E-RICKSHAW') ||
      label.includes('E-CART')
    ) {
      buckets.threeWheeler += val;
    } else if (
      label.includes('MOTOR CAR') ||
      label.includes('MOTOR CAB') ||
      label.includes('JEEP') ||
      label.includes('MAXI CAB') ||
      label.includes('OMNI BUS')
    ) {
      buckets.lmvCar += val;
    } else if (label.includes('TRACTOR') || label.includes('HARVESTER')) {
      buckets.tractorAgri += val;
    } else if (
      label.includes('GOODS') ||
      label.includes('BUS') ||
      label.includes('CRANE') ||
      label.includes('TRUCK') ||
      label.includes('TRAILER') ||
      label.includes('DUMPER')
    ) {
      buckets.commercialHeavy += val;
    } else {
      buckets.other += val;
    }
  }
  return buckets;
}

export async function loadInitialData(forceRefresh = false): Promise<{
  snapshot: SnapshotPayload;
  directory: RtoDirectoryPayload;
  status: DataStatus;
}> {
  const cacheBust = forceRefresh ? `?t=${Date.now()}` : '';
  const [snapRes, dirRes] = await Promise.all([
    fetch(`./data/snapshot.json${cacheBust}`, { cache: forceRefresh ? 'reload' : 'default' }),
    fetch(`./data/rtos.json${cacheBust}`, { cache: forceRefresh ? 'reload' : 'default' }),
  ]);

  if (!snapRes.ok) {
    throw new Error(`Failed to load cached snapshot (HTTP ${snapRes.status})`);
  }
  const snapshot: SnapshotPayload = await snapRes.json();
  const directory: RtoDirectoryPayload = dirRes.ok
    ? await dirRes.json()
    : { fetchedAt: snapshot.fetchedAt, count: 0, rtos: [] };

  const proxyUrl = getSavedProxyUrl();
  if (!proxyUrl) {
    return {
      snapshot,
      directory,
      status: {
        mode: 'snapshot',
        label: 'Cached Snapshot',
        lastUpdated: snapshot.fetchedAt,
        proxyUrl: '',
        message: 'Connect a Cloudflare Worker proxy in Settings for live browser refreshes.',
      },
    };
  }

  // Probe live proxy health + pull fresh national pulse check (KA count)
  try {
    const refreshParam = forceRefresh ? '&refresh=1' : '';
    const healthRes = await fetchWithTimeout(`${proxyUrl}/health`, 5000);
    if (!healthRes.ok) throw new Error(`Proxy HTTP ${healthRes.status}`);

    // Confirm upstream Parivahan is reachable via proxy
    const probeRes = await fetchWithTimeout(
      `${proxyUrl}/api/count?stateCode=KA&rtoCode=0${refreshParam}`,
      8000,
    );
    if (!probeRes.ok) throw new Error(`Upstream HTTP ${probeRes.status}`);
    const probeJson = await probeRes.json();
    const fetchedAt = probeJson.fetchedAt || new Date().toISOString();

    if (typeof probeJson.total === 'number' && probeJson.total > 0 && snapshot.states.KA) {
      const diff = probeJson.total - snapshot.states.KA.totalActive;
      snapshot.states.KA = { ...snapshot.states.KA, totalActive: probeJson.total };
      if (diff > 0) snapshot.national.totalActive += diff;
    }

    return {
      snapshot,
      directory,
      status: {
        mode: 'live',
        label: 'Live · Parivahan',
        lastUpdated: fetchedAt,
        proxyUrl,
      },
    };
  } catch (err) {
    return {
      snapshot,
      directory,
      status: {
        mode: 'snapshot',
        label: 'Cached Snapshot (Fallback)',
        lastUpdated: snapshot.fetchedAt,
        proxyUrl,
        message: `Live proxy unreachable (${err instanceof Error ? err.message : 'network error'}). Showing latest verified snapshot.`,
      },
    };
  }
}

export async function fetchLiveScope(
  stateCode: string,
  rtoNum: number,
  proxyUrl: string,
  year: number,
  refresh = false,
): Promise<{ stats: ScopeStats; fetchedAt: string } | null> {
  if (!proxyUrl) return null;
  try {
    const r = refresh ? '&refresh=1' : '';
    const [curRes, prevRes] = await Promise.all([
      fetchWithTimeout(
        `${proxyUrl}/api/state-summary?stateCode=${stateCode}&rtoCode=${rtoNum}&year=${year}${r}`,
        10000,
      ),
      fetchWithTimeout(
        `${proxyUrl}/api/breakdown?stateCode=${stateCode}&rtoCode=${rtoNum}&year=${year - 1}${r}`,
        10000,
      ),
    ]);
    if (!curRes.ok) return null;
    const cur = await curRes.json();
    const prev = prevRes.ok ? await prevRes.json() : null;
    const series = Array.isArray(cur.series) ? cur.series.filter((p: { year: number }) => p.year >= 2012) : [];
    const ytdCount = series.find((p: { year: number }) => p.year === year)?.count ?? 0;
    const prevYearCount = series.find((p: { year: number }) => p.year === year - 1)?.count ?? 0;
    const fiveYearCount = series
      .filter((p: { year: number }) => p.year >= year - 4)
      .reduce((s: number, p: { count: number }) => s + p.count, 0);

    return {
      fetchedAt: cur.fetchedAt || new Date().toISOString(),
      stats: {
        totalActive: Number(cur.total || 0),
        ytdYear: year,
        ytdCount,
        prevYear: year - 1,
        prevYearCount,
        fiveYearCount,
        series,
        fuel: {
          ytd: bucketFuel(cur.fuel),
          prev: bucketFuel(prev?.fuel),
        },
        vehicleClass: {
          ytd: bucketClass(cur.vehicleClass),
          prev: bucketClass(prev?.vehicleClass),
        },
      },
    };
  } catch {
    return null;
  }
}
