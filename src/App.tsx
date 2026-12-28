import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, RefreshCw, Settings, Sun } from 'lucide-react';
import type {
  CoveragePayload,
  DataStatus,
  ManifestPayload,
  MapMetric,
  NationalPayload,
  PanelTab,
  RtoDetailPayload,
  RtoDirectoryEntry,
  RtoSummary,
  StateRecord,
  Timeframe,
} from './types';
import { STATE_BY_CODE } from './data/statesMeta';
import { buildThemeVars, STATE_THEMES } from './data/stateThemes';
import {
  checkProxyHealth,
  loadRtoDetail,
  loadSnapshotDataset,
  loadStateOffices,
  refreshSingleRtoLive,
  refreshSingleStateCount,
  setSavedProxyUrl,
} from './services/dataClient';
import { parseRtoInput, resolveStatePrefix } from './utils/rtoCodes';
import { formatDateTimeIST } from './utils/format';
import { IndiaMap } from './components/map/IndiaMap';
import { InspectorPanel } from './components/InspectorPanel';
import { UniversalSearch } from './components/search/UniversalSearch';
import { SettingsModal } from './components/SettingsModal';
import { Footer } from './components/layout/Footer';

interface RouteState {
  stateCode: string | null;
  rtoCode: string | null;
  invalidCode: string | null;
  metric?: MapMetric;
  timeframe?: Timeframe;
  compare?: string[];
  tab?: PanelTab;
}

const VALID_METRICS = new Set<MapMetric>([
  'total', 'ytd', 'prev', 'evCount', 'evShare', 'twoWheelerShare',
  'carShare', 'commercialShare', 'petrolShare', 'dieselShare', 'vehiclesPerOffice',
]);

function parseRouteHash(directory: RtoDirectoryEntry[], ytdYear: number, prevYear: number): RouteState {
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (!rawHash) return { stateCode: null, rtoCode: null, invalidCode: null };

  const [pathPart, queryPart] = rawHash.split('?');
  const params = new URLSearchParams(queryPart || '');

  const metricParam = params.get('metric') as MapMetric | null;
  const metric = metricParam && VALID_METRICS.has(metricParam) ? metricParam : undefined;

  const yearParam = params.get('year');
  let timeframe: Timeframe | undefined;
  if (yearParam) {
    if (yearParam === 'active') timeframe = 'active';
    else if (yearParam === '5y' || yearParam === 'fiveYear') timeframe = 'fiveYear';
    else if (Number(yearParam) === ytdYear) timeframe = 'ytd';
    else if (Number(yearParam) === prevYear) timeframe = 'prev';
    else if (/^\d{4}$/.test(yearParam)) timeframe = `year:${Number(yearParam)}`;
  }

  // Handle #compare=KA-41,KA-05
  if (pathPart.toLowerCase().startsWith('compare=')) {
    const codes = pathPart
      .slice('compare='.length)
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 5);
    return { stateCode: null, rtoCode: null, invalidCode: null, compare: codes, tab: 'compare', metric, timeframe };
  }

  const parsed = parseRtoInput(pathPart);
  if (parsed.kind === 'exact_code' && parsed.officeId) {
    const found = directory.find((r) => r.officeId === parsed.officeId);
    if (found) {
      return { stateCode: found.stateCode, rtoCode: found.officeId, invalidCode: null, metric, timeframe };
    }
    if (directory.length > 0) {
      return { stateCode: null, rtoCode: null, invalidCode: pathPart.toUpperCase(), metric, timeframe };
    }
  }

  const st = resolveStatePrefix(pathPart.toUpperCase());
  if (STATE_BY_CODE.has(st)) {
    return { stateCode: st, rtoCode: null, invalidCode: null, metric, timeframe };
  }

  return { stateCode: null, rtoCode: null, invalidCode: pathPart.toUpperCase(), metric, timeframe };
}

function buildHash(stateCode: string | null, rtoCode: string | null, metric: MapMetric, timeframe: Timeframe, compare: string[], activeTab: PanelTab): string {
  if (activeTab === 'compare' && compare.length > 0) {
    return `#compare=${compare.join(',')}`;
  }
  const base = rtoCode ? rtoCode : stateCode || '';
  if (!base) return '';
  const qs = new URLSearchParams();
  if (metric !== 'total') qs.set('metric', metric);
  if (timeframe === 'fiveYear') qs.set('year', '5y');
  else if (timeframe === 'active') qs.set('year', 'active');
  else if (timeframe.startsWith('year:')) qs.set('year', timeframe.slice(5));
  const suffix = qs.toString();
  return `#${base}${suffix ? `?${suffix}` : ''}`;
}

export default function App() {
  const [manifest, setManifest] = useState<ManifestPayload | null>(null);
  const [national, setNational] = useState<NationalPayload | null>(null);
  const [states, setStates] = useState<Record<string, StateRecord>>({});
  const [directory, setDirectory] = useState<RtoDirectoryEntry[]>([]);
  const [coverage, setCoverage] = useState<CoveragePayload | null>(null);
  const [status, setStatus] = useState<DataStatus>({
    state: 'snapshot',
    label: 'Loading…',
    lastUpdated: '',
    nationalUpdated: '',
    proxyUrl: '',
    proxyReachable: false,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedStateCode, setSelectedStateCode] = useState<string | null>(null);
  const [selectedRtoCode, setSelectedRtoCode] = useState<string | null>(null);
  const [invalidUrlCode, setInvalidUrlCode] = useState<string | null>(null);
  const [metric, setMetric] = useState<MapMetric>('total');
  const [timeframe, setTimeframe] = useState<Timeframe>('ytd');
  const [activeTab, setActiveTab] = useState<PanelTab>('overview');
  const [compareCodes, setCompareCodes] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [stateOffices, setStateOffices] = useState<Record<string, RtoSummary>>({});
  const [selectedRtoDetail, setSelectedRtoDetail] = useState<RtoDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const detailAbortRef = useRef<AbortController | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rto_explorer_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    try {
      localStorage.setItem('rto_explorer_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Dynamic document title reflecting current selection (never claims government affiliation)
  useEffect(() => {
    if (selectedRtoCode) {
      const entry = directory.find((r) => r.officeId === selectedRtoCode);
      document.title = `${selectedRtoCode} ${entry?.name || ''} | Vahan Atlas`;
    } else if (selectedStateCode && states[selectedStateCode]) {
      document.title = `${states[selectedStateCode].name} Vehicle Registrations | Vahan Atlas`;
    } else {
      document.title = 'Vahan Atlas | India Vehicle Registrations & RTO Explorer';
    }
  }, [selectedStateCode, selectedRtoCode, directory, states]);

  // Initial snapshot load (never blocked by proxy check!)
  const loadInitial = useCallback(async (forceBust = false) => {
    setRefreshing(true);
    setError(null);
    try {
      const ds = await loadSnapshotDataset(forceBust);
      setManifest(ds.manifest);
      setNational(ds.national);
      setStates(ds.states);
      setDirectory(ds.directory);
      setCoverage(ds.coverage);
      setStatus(ds.status);

      // Parse initial URL route after directory is loaded
      const route = parseRouteHash(ds.directory, ds.manifest.ytdYear, ds.manifest.prevYear);
      setSelectedStateCode(route.stateCode);
      setSelectedRtoCode(route.rtoCode);
      setInvalidUrlCode(route.invalidCode);
      if (route.metric) setMetric(route.metric);
      if (route.timeframe) setTimeframe(route.timeframe);
      if (route.compare) setCompareCodes(route.compare);
      if (route.tab) setActiveTab(route.tab);

      // Non-blocking proxy health check (does NOT claim data is live!)
      if (ds.status.proxyUrl) {
        checkProxyHealth(ds.status.proxyUrl).then((ok) => {
          setStatus((prev) => ({
            ...prev,
            proxyReachable: ok,
            message: ok
              ? 'Live proxy connected. Refresh updates individual state/RTO counts without falsely marking national totals live.'
              : 'Live proxy unreachable. Showing latest verified stored dataset.',
          }));
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load registration datasets');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadInitial(false);
  }, [loadInitial]);

  // Support browser Back / Forward via popstate & hashchange
  useEffect(() => {
    if (!manifest || directory.length === 0) return;
    const onNav = () => {
      const route = parseRouteHash(directory, manifest.ytdYear, manifest.prevYear);
      setSelectedStateCode(route.stateCode);
      setSelectedRtoCode(route.rtoCode);
      setInvalidUrlCode(route.invalidCode);
      if (route.metric) setMetric(route.metric);
      if (route.timeframe) setTimeframe(route.timeframe);
      if (route.compare) setCompareCodes(route.compare);
      if (route.tab) setActiveTab(route.tab);
    };
    window.addEventListener('hashchange', onNav);
    return () => window.removeEventListener('hashchange', onNav);
  }, [manifest, directory]);

  // Lazy-load per-state office summary JSON
  useEffect(() => {
    if (!selectedStateCode) {
      setStateOffices({});
      return;
    }
    let active = true;
    loadStateOffices(selectedStateCode).then((offices) => {
      if (active) setStateOffices(offices);
    });
    return () => {
      active = false;
    };
  }, [selectedStateCode]);

  // Lazy-load individual RTO deep JSON (with abort on fast switching!)
  useEffect(() => {
    detailAbortRef.current?.abort();
    if (!selectedRtoCode) {
      setSelectedRtoDetail(null);
      setLoadingDetail(false);
      return;
    }
    const entry = directory.find((r) => r.officeId === selectedRtoCode);
    if (!entry) {
      setSelectedRtoDetail(null);
      return;
    }
    const controller = new AbortController();
    detailAbortRef.current = controller;
    setLoadingDetail(true);
    loadRtoDetail(entry.officeId, entry.hasDetailFile, controller.signal)
      .then((det) => {
        if (!controller.signal.aborted) setSelectedRtoDetail(det);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetail(false);
      });
    return () => controller.abort();
  }, [selectedRtoCode, directory]);

  // Push browser history entries for natural Back/Forward navigation
  const pushRoute = useCallback(
    (nextState: string | null, nextRto: string | null, nextMetric = metric, nextTf = timeframe, nextCompare = compareCodes, nextTab = activeTab) => {
      const h = buildHash(nextState, nextRto, nextMetric, nextTf, nextCompare, nextTab);
      const targetUrl = h || `${window.location.pathname}${window.location.search}`;
      if (window.location.hash !== h) {
        window.history.pushState(null, '', targetUrl);
      }
    },
    [metric, timeframe, compareCodes, activeTab],
  );

  const handleSelectState = useCallback(
    (code: string | null) => {
      setInvalidUrlCode(null);
      setSelectedStateCode(code);
      setSelectedRtoCode(null);
      setActiveTab('overview');
      pushRoute(code, null, metric, timeframe, compareCodes, 'overview');
    },
    [metric, timeframe, compareCodes, pushRoute],
  );

  const handleSelectRto = useCallback(
    (officeId: string, stateCode?: string) => {
      const st = stateCode || officeId.slice(0, 2);
      setInvalidUrlCode(null);
      setSelectedStateCode(st);
      setSelectedRtoCode(officeId);
      setActiveTab('overview');
      pushRoute(st, officeId, metric, timeframe, compareCodes, 'overview');
    },
    [metric, timeframe, compareCodes, pushRoute],
  );

  const handleMetricChange = useCallback(
    (m: MapMetric) => {
      setMetric(m);
      pushRoute(selectedStateCode, selectedRtoCode, m, timeframe, compareCodes, activeTab);
    },
    [selectedStateCode, selectedRtoCode, timeframe, compareCodes, activeTab, pushRoute],
  );

  const handleTimeframeChange = useCallback(
    (tf: Timeframe) => {
      setTimeframe(tf);
      pushRoute(selectedStateCode, selectedRtoCode, metric, tf, compareCodes, activeTab);
    },
    [selectedStateCode, selectedRtoCode, metric, compareCodes, activeTab, pushRoute],
  );

  const handleUpdateCompare = useCallback(
    (codes: string[]) => {
      setCompareCodes(codes);
      pushRoute(selectedStateCode, selectedRtoCode, metric, timeframe, codes, 'compare');
    },
    [selectedStateCode, selectedRtoCode, metric, timeframe, pushRoute],
  );

  // Honest manual refresh (NEVER marks national data Live from one state!)
  const handleManualRefresh = useCallback(async () => {
    if (!manifest || !national) return;
    setRefreshing(true);
    setStatus((prev) => ({ ...prev, state: 'refreshing', label: 'Refreshing…' }));

    try {
      if (!status.proxyUrl) {
        await loadInitial(true);
        return;
      }
      const healthy = await checkProxyHealth(status.proxyUrl);
      if (!healthy) {
        setStatus((prev) => ({
          ...prev,
          state: 'failed',
          label: 'Update failed',
          proxyReachable: false,
          message: 'Configured proxy unreachable. Previous verified dataset retained.',
        }));
        return;
      }

      if (selectedRtoCode) {
        const entry = directory.find((r) => r.officeId === selectedRtoCode);
        const stRec = selectedStateCode ? states[selectedStateCode] : undefined;
        if (entry && stRec) {
          const liveRto = await refreshSingleRtoLive(entry, status.proxyUrl, manifest.ytdYear, stRec.totalActive, stRec.officeCount);
          if (liveRto) {
            setSelectedRtoDetail((prev) => (prev ? { ...prev, ...liveRto, fuel: prev.fuel, vehicleClass: prev.vehicleClass, fuelByYear: prev.fuelByYear, classByYear: prev.classByYear } : liveRto));
            setStatus((prev) => ({
              ...prev,
              state: 'partial',
              label: 'Partially updated',
              lastUpdated: liveRto.fetchedAt,
              proxyReachable: true,
              message: `${entry.officeId} total refreshed live; national & multi-year breakdowns remain from stored snapshot.`,
            }));
            return;
          }
        }
      }

      if (selectedStateCode && states[selectedStateCode]) {
        const liveSt = await refreshSingleStateCount(states[selectedStateCode], status.proxyUrl, manifest.ytdYear);
        if (liveSt) {
          setStates((prev) => ({
            ...prev,
            [selectedStateCode]: { ...prev[selectedStateCode], totalActive: liveSt.totalActive, fetchedAt: liveSt.fetchedAt },
          }));
          setStatus((prev) => ({
            ...prev,
            state: 'partial',
            label: 'Partially updated',
            lastUpdated: liveSt.fetchedAt,
            proxyReachable: true,
            message: `${selectedStateCode} active total refreshed live; national total is not modified until all 36 states refresh.`,
          }));
          return;
        }
      }

      setStatus((prev) => ({
        ...prev,
        state: 'snapshot',
        label: 'Last updated on',
        proxyReachable: true,
        message: 'Proxy reachable. Select a state or RTO to refresh its count, or run sync_vahan.mjs for a full 36-state snapshot.',
      }));
    } catch {
      setStatus((prev) => ({
        ...prev,
        state: 'failed',
        label: 'Update failed',
        message: 'Previous valid dataset retained.',
      }));
    } finally {
      setRefreshing(false);
    }
  }, [manifest, national, status.proxyUrl, selectedRtoCode, selectedStateCode, directory, states, loadInitial]);

  const handleSaveProxy = useCallback(
    (url: string) => {
      setSavedProxyUrl(url);
      loadInitial(false);
    },
    [loadInitial],
  );

  const activeStateTheme = selectedStateCode ? STATE_THEMES[selectedStateCode] : undefined;
  const themeStyle = useMemo(() => {
    if (!activeStateTheme) return undefined;
    return buildThemeVars(activeStateTheme, darkMode) as React.CSSProperties;
  }, [activeStateTheme, darkMode]);

  const chipClass =
    status.state === 'live'
      ? 'live'
      : status.state === 'partial'
        ? 'partial'
        : status.state === 'refreshing'
          ? 'refreshing'
          : status.state === 'failed'
            ? 'failed'
            : 'snapshot';

  const statusDisplayLabel = status.state === 'snapshot' ? 'Last updated on' : status.label;

  return (
    <div className="app-shell" data-state={selectedStateCode || ''} style={themeStyle}>
      <header className="topbar">
        <button type="button" className="brand-mark" onClick={() => handleSelectState(null)} aria-label="Go to India overview">
          <span className="hsrp-plate" style={{ transform: 'scale(0.84)', transformOrigin: 'left center', marginRight: -6 }}>
            <span className="hsrp-band">IND</span>
            <span className="hsrp-code" style={{ fontSize: 13, padding: '3px 7px' }}>RTO</span>
          </span>
          <div>
            <div className="brand-title">Vahan Atlas</div>
            <div className="brand-sub hide-sm">Independent Vehicle Registry Explorer</div>
          </div>
        </button>

        <UniversalSearch
          rtos={directory}
          onSelectState={(code) => handleSelectState(code)}
          onSelectRto={(officeId, stateCode) => handleSelectRto(officeId, stateCode)}
        />

        <div className="topbar-right">
          {status.lastUpdated && (
            <div
              className={`status-chip ${chipClass}`}
              title={status.message || `Last updated on ${formatDateTimeIST(status.lastUpdated)}`}
            >
              <span className="status-dot" />
              <span>{statusDisplayLabel}</span>
              <span className="tabular status-date" style={{ fontWeight: 700 }}>
                {formatDateTimeIST(status.lastUpdated)}
              </span>
            </div>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={handleManualRefresh}
            disabled={refreshing}
            title="Refresh data"
            aria-label="Refresh data"
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
            <span className="hide-sm">Refresh</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setSettingsOpen(true)}
            title="Data source & proxy settings"
            aria-label="Open settings"
            style={{ padding: 0 }}
          >
            <Settings size={15} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setDarkMode((d) => !d)}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle dark mode"
            style={{ padding: 0 }}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {error ? (
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>Could not load Vahan dataset</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{error}</div>
          <button type="button" className="icon-btn" onClick={() => loadInitial(true)}>
            Try again
          </button>
        </main>
      ) : !manifest || !national || !coverage ? (
        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
          Loading Vahan Atlas…
        </main>
      ) : (
        <main className="workspace">
          <IndiaMap
            states={states}
            selectedStateCode={selectedStateCode}
            selectedRtoCode={selectedRtoCode}
            metric={metric}
            timeframe={timeframe}
            ytdYear={manifest.ytdYear}
            prevYear={manifest.prevYear}
            darkMode={darkMode}
            onMetricChange={handleMetricChange}
            onSelectState={handleSelectState}
            onSelectRto={(officeId) => handleSelectRto(officeId)}
          />
          <InspectorPanel
            manifest={manifest}
            national={national}
            states={states}
            directory={directory}
            coverage={coverage}
            selectedStateCode={selectedStateCode}
            selectedRtoCode={selectedRtoCode}
            invalidUrlCode={invalidUrlCode}
            stateOffices={stateOffices}
            selectedRtoDetail={selectedRtoDetail}
            loadingDetail={loadingDetail}
            timeframe={timeframe}
            activeTab={activeTab}
            compareCodes={compareCodes}
            onTabChange={setActiveTab}
            onTimeframeChange={handleTimeframeChange}
            onSelectState={handleSelectState}
            onSelectRto={(officeId) => handleSelectRto(officeId)}
            onUpdateCompare={handleUpdateCompare}
          />
        </main>
      )}

      <Footer manifest={manifest} />

      {settingsOpen && (
        <SettingsModal
          status={status}
          manifest={manifest}
          onClose={() => setSettingsOpen(false)}
          onSaveProxy={handleSaveProxy}
        />
      )}
    </div>
  );
}
