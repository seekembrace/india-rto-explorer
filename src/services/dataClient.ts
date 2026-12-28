import type {
  CoveragePayload,
  DataStatus,
  ManifestPayload,
  NationalPayload,
  RtoDetailPayload,
  RtoDirectoryEntry,
  RtoSummary,
  StateRecord,
} from '../types';

const PROXY_STORAGE_KEY = 'rto_explorer_proxy_url';
const ENV_PROXY = (import.meta.env.VITE_PROXY_URL || '').trim().replace(/\/+$/, '');

const stateOfficesCache = new Map<string, Record<string, RtoSummary>>();
const rtoDetailCache = new Map<string, RtoDetailPayload>();

export interface LoadedDataset {
  manifest: ManifestPayload;
  national: NationalPayload;
  states: Record<string, StateRecord>;
  directory: RtoDirectoryEntry[];
  coverage: CoveragePayload;
  status: DataStatus;
}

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

async function fetchWithTimeout(url: string, timeoutMs = 9000, signal?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * Loads the verified static snapshot immediately (never delayed by proxy probes).
 * Never substitutes one state's refresh as an all-India live refresh.
 */
export async function loadSnapshotDataset(forceBust = false): Promise<LoadedDataset> {
  const bust = forceBust ? `?v=${Date.now()}` : '';
  const [mRes, nRes, sRes, rRes, cRes] = await Promise.all([
    fetch(`./data/manifest.json${bust}`),
    fetch(`./data/national.json${bust}`),
    fetch(`./data/states.json${bust}`),
    fetch(`./data/rtos.json${bust}`),
    fetch(`./data/coverage.json${bust}`),
  ]);

  if (!mRes.ok || !nRes.ok || !sRes.ok || !rRes.ok) {
    throw new Error('Could not load Vahan Atlas datasets.');
  }

  const manifest: ManifestPayload = await mRes.json();
  const national: NationalPayload = await nRes.json();
  const statesPayload: { states: Record<string, StateRecord> } = await sRes.json();
  const rtosPayload: { rtos: RtoDirectoryEntry[] } = await rRes.json();
  const coverage: CoveragePayload = cRes.ok
    ? await cRes.json()
    : {
        generatedAt: manifest.version,
        summary: {
          totalStates: manifest.counts.states,
          totalDirectoryEntries: rtosPayload.rtos.length,
          verifiedWithStats: manifest.counts.rtosWithStats,
          withFullBreakdowns: manifest.counts.rtosWithFullBreakdowns,
          zeroActive: 0,
          nonRegistering: 0,
          stateFallbackRejected: 0,
          unavailable: 0,
        },
        byState: {},
        resolvedCodeMappings: [],
        unresolvedCodes: [],
      };

  const proxyUrl = getSavedProxyUrl();

  const status: DataStatus = {
    state: manifest.staleStates?.length ? 'partial' : 'snapshot',
    label: manifest.staleStates?.length ? 'Partially updated' : 'Snapshot',
    lastUpdated: manifest.timestamps.national,
    nationalUpdated: manifest.timestamps.national,
    proxyUrl,
    proxyReachable: false,
    message: manifest.staleStates?.length
      ? `Retained prior verified data for: ${manifest.staleStates.join(', ')}`
      : proxyUrl
        ? 'Showing stored dataset. Use Refresh to check live proxy.'
        : 'Stored government dataset. Configure a Cloudflare Worker proxy in Settings for live updates.',
  };

  return {
    manifest,
    national,
    states: statesPayload.states,
    directory: rtosPayload.rtos,
    coverage,
    status,
  };
}

/** Checks proxy reachability WITHOUT modifying or falsely relabelling dataset freshness */
export async function checkProxyHealth(proxyUrl: string): Promise<boolean> {
  if (!proxyUrl) return false;
  try {
    const res = await fetchWithTimeout(`${proxyUrl}/health`, 5000);
    if (!res.ok) return false;
    const json = await res.json();
    return json?.ok === true;
  } catch {
    return false;
  }
}

/** Lazy-loads per-state office summary JSON (all verified counts + annual series in that state) */
export async function loadStateOffices(stateCode: string): Promise<Record<string, RtoSummary>> {
  const cached = stateOfficesCache.get(stateCode);
  if (cached) return cached;
  try {
    const res = await fetch(`./data/states/${stateCode}.json`);
    if (!res.ok) return {};
    const json = await res.json();
    const offices = (json?.offices || {}) as Record<string, RtoSummary>;
    stateOfficesCache.set(stateCode, offices);
    return offices;
  } catch {
    return {};
  }
}

/** Lazy-loads full multi-year breakdown JSON for an individual office when available */
export async function loadRtoDetail(
  officeId: string,
  hasDetailFile: boolean,
  signal?: AbortSignal,
): Promise<RtoDetailPayload | null> {
  const cached = rtoDetailCache.get(officeId);
  if (cached) return cached;
  if (!hasDetailFile) return null;
  try {
    const res = await fetch(`./data/rtos/${officeId}.json`, { signal });
    if (!res.ok) return null;
    const payload: RtoDetailPayload = await res.json();
    rtoDetailCache.set(officeId, payload);
    return payload;
  } catch {
    return null;
  }
}

/**
 * Fetches live count & series for ONE specific RTO via a configured Cloudflare Worker.
 * Properly rejects state-total fallbacks and never updates the national live badge.
 */
export async function refreshSingleRtoLive(
  entry: RtoDirectoryEntry,
  proxyUrl: string,
  year: number,
  stateTotalActive: number,
  stateOfficeCount: number,
  signal?: AbortSignal,
): Promise<RtoDetailPayload | null> {
  if (!proxyUrl) return null;
  try {
    const res = await fetchWithTimeout(
      `${proxyUrl}/api/state-summary?stateCode=${entry.upstreamStateCode}&rtoCode=${entry.vahanCode}&year=${year}&refresh=1`,
      11000,
      signal,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const total = Number(data?.total || 0);
    if (!Number.isFinite(total) || total <= 0) return null;
    if (stateOfficeCount > 1 && total === stateTotalActive) return null;

    const series = Array.isArray(data.series)
      ? data.series.map((p: { year: number; count: number }) => ({ year: Number(p.year), count: Number(p.count) }))
      : [];

    const ytdCount = series.find((p: { year: number }) => p.year === year)?.count ?? 0;
    const prevYearCount = series.find((p: { year: number }) => p.year === year - 1)?.count ?? 0;
    const fiveYearCount = series
      .filter((p: { year: number }) => p.year >= year - 4 && p.year <= year)
      .reduce((s: number, p: { count: number }) => s + p.count, 0);

    return {
      officeId: entry.officeId,
      plateCode: entry.plateCode,
      name: entry.name,
      kind: entry.kind,
      dataStatus: 'verified',
      fetchedAt: data.fetchedAt || new Date().toISOString(),
      ytdYear: year,
      prevYear: year - 1,
      fiveYearRange: [year - 4, year],
      totalActive: total,
      ytdCount,
      prevYearCount,
      fiveYearCount,
      series,
      hasFullBreakdown: false,
    };
  } catch {
    return null;
  }
}

/**
 * Refreshes a single state count via the proxy without altering national freshness.
 * Returns null on failure so the previous valid dataset is always preserved.
 */
export async function refreshSingleStateCount(
  state: StateRecord,
  proxyUrl: string,
  year: number,
  signal?: AbortSignal,
): Promise<{ totalActive: number; fetchedAt: string } | null> {
  if (!proxyUrl) return null;
  try {
    const res = await fetchWithTimeout(
      `${proxyUrl}/api/count?stateCode=${state.upstreamCode}&rtoCode=0&year=${year}&refresh=1`,
      9000,
      signal,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const total = Number(data?.total || 0);
    if (!Number.isFinite(total) || total <= 0) return null;
    return { totalActive: total, fetchedAt: data.fetchedAt || new Date().toISOString() };
  } catch {
    return null;
  }
}
