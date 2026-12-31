import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Download, LocateFixed, Menu, Moon, RefreshCw, Settings, Sun } from 'lucide-react';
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
import { nearestMappedOffice } from './utils/nearestOffice';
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
  'carShare', 'commercialShare', 'petrolShare', 'dieselShare', 'vehiclesPerOffice', 'perThousand',
]);

function parseRouteHash(directory: RtoDirectoryEntry[], ytdYear: number, prevYear: number): RouteState {
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (!rawHash) return { stateCode: null, rtoCode: null, invalidCode: null };

  const [pathPart, queryPart] = rawHash.split('?');
  const params = new URLSearchParams(queryPart || '');

  const metricParam = params.get('metric') as MapMetric | null;
  const metric = metricParam && VALID_METRICS.has(metricParam) ? (metricParam === 'ytd' || metricParam === 'prev' ? 'total' : metricParam) : undefined;

  const yearParam = params.get('year');
  let timeframe: Timeframe | undefined;
  if (yearParam) {
    if (yearParam === 'prev') timeframe = 'prev';
    else if (yearParam === 'active') timeframe = 'active';
    else if (yearParam === '5y' || yearParam === 'fiveYear') timeframe = 'fiveYear';
    else if (Number(yearParam) === ytdYear) timeframe = 'ytd';
    else if (Number(yearParam) === prevYear) timeframe = 'prev';
    else if (/^\d{4}$/.test(yearParam)) timeframe = `year:${Number(yearParam)}`;
  }

  // Old count-metric links still select the corresponding period unless an explicit year is present.
  if (!timeframe && (metricParam === 'ytd' || metricParam === 'prev')) timeframe = metricParam;
  if (!timeframe && metricParam === 'total') timeframe = 'active';
  if (pathPart==='coverage') return { stateCode:null,rtoCode:null,invalidCode:null,tab:'sources',metric,timeframe };
  if (!pathPart) return { stateCode:null,rtoCode:null,invalidCode:null,metric,timeframe };
  const tab = params.get('tab')==='coverage' ? 'sources' as const : undefined;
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
      return { stateCode: found.stateCode, rtoCode: found.officeId, invalidCode: null, metric, timeframe, tab };
    }
    if (directory.length > 0) {
      return { stateCode: null, rtoCode: null, invalidCode: pathPart.toUpperCase(), metric, timeframe };
    }
  }

  const st = resolveStatePrefix(pathPart.toUpperCase());
  if (STATE_BY_CODE.has(st)) {
    return { stateCode: st, rtoCode: null, invalidCode: null, metric, timeframe, tab };
  }

  return { stateCode: null, rtoCode: null, invalidCode: pathPart.toUpperCase(), metric, timeframe };
}

function buildHash(stateCode: string | null, rtoCode: string | null, metric: MapMetric, timeframe: Timeframe, compare: string[], activeTab: PanelTab): string {
  const base = activeTab==='sources' && !stateCode ? 'coverage' : activeTab==='compare' && compare.length ? 'compare='+compare.join(',') : rtoCode || stateCode || '';
  const qs = new URLSearchParams();
  if (activeTab==='sources' && stateCode) qs.set('tab','coverage');
  if (metric !== 'total') qs.set('metric', metric);
  if (timeframe === 'prev') qs.set('year','prev');
  else if (timeframe === 'fiveYear') qs.set('year', '5y');
  else if (timeframe === 'active') qs.set('year', 'active');
  else if (timeframe.startsWith('year:')) qs.set('year', timeframe.slice(5));
  const suffix = qs.toString();
  return base || suffix ? `#${base}${suffix ? `?${suffix}` : ''}` : '';
}

const PANEL_WIDTH_KEY = 'rto-atlas-panel-width';
const clampPanelWidth = (width: number) => Math.round(Math.max(380, Math.min(window.innerWidth * .55, width)));
const defaultPanelWidth = () => clampPanelWidth(window.innerWidth * .4);

export default function App() {
  const [panelWidth, setPanelWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(PANEL_WIDTH_KEY));
      return saved > 0 && Number.isFinite(saved) ? (window.innerWidth > 960 ? clampPanelWidth(saved) : saved) : defaultPanelWidth();
    } catch { return defaultPanelWidth(); }
  });
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  const panelDrag = useRef<{ x: number; width: number } | null>(null);
  useEffect(() => {
    const resize = () => {
      setViewportWidth(window.innerWidth);
      if (window.innerWidth > 960) setPanelWidth(clampPanelWidth);
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    if (viewportWidth <= 960) return;
    try { localStorage.setItem(PANEL_WIDTH_KEY, String(panelWidth)); } catch { /* storage unavailable */ }
  }, [panelWidth, viewportWidth]);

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
  const [sheetLevel, setSheetLevel] = useState<0 | 1 | 2>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [offline,setOffline] = useState(!navigator.onLine);
  const [nearResult,setNearResult] = useState<ReturnType<typeof nearestMappedOffice>>(null);
  const [nearStatus,setNearStatus] = useState('');
  const nearRequest=useRef(0);
  type InstallPrompt=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
  const [installPrompt,setInstallPrompt]=useState<InstallPrompt|null>(null);
  useEffect(()=>{
    const handler=(event:Event)=>{event.preventDefault();setInstallPrompt(event as InstallPrompt);};
    window.addEventListener('beforeinstallprompt',handler);
    return ()=>window.removeEventListener('beforeinstallprompt',handler);
  },[]);
  const installApp=async()=>{
    setMobileMenuOpen(false);
    if(installPrompt){try{await installPrompt.prompt();await installPrompt.userChoice;}catch{/* browser controls install */}setInstallPrompt(null);}
    else setNotice('To install, use your browser menu (Install app or Add to Home Screen). Offline lookup is available after the snapshot is cached.');
  };
  useEffect(()=>{
    const update=()=>setOffline(!navigator.onLine);
    window.addEventListener('online',update);window.addEventListener('offline',update);
    return ()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};
  },[]);
  const findNearMe=()=>{
    setMobileMenuOpen(false);setNearResult(null);const request=++nearRequest.current;
    if(!navigator.geolocation){setNearStatus('Location is unavailable in this browser.');return;}
    setNearStatus('Waiting for your location permission…');
    navigator.geolocation.getCurrentPosition(position=>{
      if(request!==nearRequest.current)return;
      const result=nearestMappedOffice(position.coords.latitude,position.coords.longitude,directory);
      setNearResult(result);
      setNearStatus(result?'Nearest mapped office':'No mapped office available.');
    },error=>{if(request===nearRequest.current)setNearStatus(error.code===1?'Location permission not granted. Search by code or locality instead.':'Location unavailable. Search by code or locality instead.');},{enableHighAccuracy:false,timeout:12000,maximumAge:0});
  };
  const dragStart = useRef<number | null>(null);
  const dragged = useRef(false);
  useEffect(() => {
    if (selectedRtoCode || activeTab !== 'overview') setSheetLevel(2);
  }, [selectedRtoCode, activeTab]);

  const [stateOffices, setStateOffices] = useState<Record<string, RtoSummary>>({});
  const [selectedRtoDetail, setSelectedRtoDetail] = useState<RtoDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [notice, setNotice] = useState('');
  const refreshRef = useRef<AbortController | null>(null);
  const initialRequest = useRef(0);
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
      document.title = `${selectedRtoCode} ${entry?.name || ''} | RTO Atlas`;
    } else if (selectedStateCode && states[selectedStateCode]) {
      document.title = `${states[selectedStateCode].name} Vehicle Registrations | RTO Atlas`;
    } else {
      document.title = 'RTO Atlas | India Vehicle Registrations & RTO Explorer';
    }
  }, [selectedStateCode, selectedRtoCode, directory, states]);

  // Initial snapshot load (never blocked by proxy check!)
  const loadInitial = useCallback(async (forceBust = false) => {
    setRefreshing(true);
    const request = ++initialRequest.current;
    setError(null);
    try {
      const ds = await loadSnapshotDataset(forceBust);
      if (request !== initialRequest.current) return;
      setSelectedRtoDetail(null);
      setStateOffices({});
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
      setMetric(route.metric || 'total');
      setTimeframe(route.timeframe || 'ytd');
      if (route.compare) setCompareCodes(route.compare);
      setActiveTab(route.tab || 'overview');

      // Non-blocking proxy health check (does NOT claim data is live!)
      if (ds.status.proxyUrl) {
        checkProxyHealth(ds.status.proxyUrl).then((ok) => {
          if (request !== initialRequest.current) return;
          setStatus((prev) => ({
            ...prev,
            proxyReachable: ok,
            message: ok
              ? 'Live proxy connected. Refresh checks individual active counts separately.'
              : 'Live proxy unreachable. Showing latest verified stored dataset.',
          }));
        });
      }
    } catch (err) {
      if (request !== initialRequest.current) return;
      if (forceBust) { setNotice("Update failed. Previous dataset retained."); return; }
      setError(err instanceof Error ? err.message : 'Unable to load registration datasets');
    } finally {
      if (request === initialRequest.current) setRefreshing(false);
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
      setMetric(route.metric || 'total');
      setTimeframe(route.timeframe || 'ytd');
      if (route.compare) setCompareCodes(route.compare);
      setActiveTab(route.tab || 'overview');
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
    setStateOffices({});
    loadStateOffices(selectedStateCode).then((offices) => {
      if (active) setStateOffices(offices);
    });
    return () => {
      active = false;
    };
  }, [selectedStateCode, manifest]);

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
      const nextPeriod = m === 'ytd' || m === 'prev' ? m : timeframe;
      const nextMetric = m === 'ytd' || m === 'prev' ? 'total' : m;
      setMetric(nextMetric);
      setTimeframe(nextPeriod);
      pushRoute(selectedStateCode, selectedRtoCode, nextMetric, nextPeriod, compareCodes, activeTab);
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

  // Live readings are independent observations. Never splice them into snapshot ratios.
  useEffect(() => {
    setNotice('');
    return () => { refreshRef.current?.abort(); refreshRef.current = null; setRefreshing(false); };
  }, [selectedStateCode,selectedRtoCode,status.proxyUrl]);

  const handleManualRefresh = useCallback(async () => {
    if (!manifest || refreshing) return;
    setNotice('');
    if (!status.proxyUrl || !selectedStateCode) return loadInitial(true);
    const controller = new AbortController();
    const {signal} = controller;
    refreshRef.current = controller;
    setRefreshing(true);
    const id = selectedRtoCode || selectedStateCode;
    try {
      const state = states[selectedStateCode];
      const row = directory.find(r=>r.officeId === selectedRtoCode);
      if (!state || (selectedRtoCode && !row)) throw Error('Unknown location');
      const result = row
        ? await refreshSingleRtoLive(row,status.proxyUrl,manifest.ytdYear,state.totalActive,state.officeCount,signal)
        : await refreshSingleStateCount(state,status.proxyUrl,manifest.ytdYear,signal);
      if (!result) throw Error('Refresh failed');
      if (!signal.aborted) setNotice(id+' · '+result.totalActive.toLocaleString('en-IN')+' active vehicles checked '+formatDateTimeIST(result.fetchedAt)+'. Charts and comparisons use the stored snapshot.');
    } catch {
      if (!signal.aborted) setNotice(id+' update failed. Previous snapshot retained.');
    } finally {
      if (refreshRef.current === controller) { refreshRef.current = null; setRefreshing(false); }
    }
  }, [manifest, refreshing, status.proxyUrl, selectedRtoCode, selectedStateCode, directory, states, loadInitial]);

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
          <span className="hsrp-plate brand-plate">
            <span className="hsrp-band">IND</span>
            <span className="hsrp-code brand-title">RTO Atlas</span>
          </span>
          <span className="brand-sub hide-sm">Vehicle Registry Explorer</span>
        </button>

        <UniversalSearch
          rtos={directory}
          onSelectState={(code) => handleSelectState(code)}
          onSelectRto={(officeId, stateCode) => handleSelectRto(officeId, stateCode)}
        />

        <button className="icon-btn mobile-menu-toggle" aria-label="Open app menu" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(v=>!v)}><Menu size={20}/></button>
        <div className={`topbar-right ${mobileMenuOpen ? 'menu-open' : ''}`}>
          {status.lastUpdated && (
            <div
              className={`status-chip ${chipClass}`}
              title={status.message || `Last updated on ${formatDateTimeIST(status.lastUpdated)}`}
            >
              <span className="status-dot" />
              <span>{offline?'Offline snapshot':statusDisplayLabel}</span>
              <span className="tabular status-date" style={{ fontWeight: 700 }}>
                {formatDateTimeIST(status.lastUpdated)}
              </span>
            </div>
          )}

          <button type="button" className="icon-btn install-app-btn" aria-label="Install app" onClick={installApp}><Download size={16}/><span className="hide-sm">Install</span></button>
          <button type="button" className="icon-btn near-me-btn" aria-label="RTO near me" disabled={!directory.length||nearStatus.startsWith('Waiting')} onClick={findNearMe}><LocateFixed size={16}/> <span>RTO near me</span></button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {setMobileMenuOpen(false); handleManualRefresh();}}
            disabled={refreshing||offline}
            title="Refresh data"
            aria-label="Refresh data"
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
            <span className="hide-sm">Refresh</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => {setMobileMenuOpen(false); setSettingsOpen(true);}}
            title="Data source & proxy settings"
            aria-label="Open settings"
            style={{ padding: 0 }}
          >
            <Settings size={15} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => {setMobileMenuOpen(false); setDarkMode((d) => !d);}}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle dark mode"
            style={{ padding: 0 }}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>
      {nearStatus && <div className="near-result" role="status">
        <div><strong>{nearStatus}</strong>{nearResult && <><div>{nearResult.office.officeId} · {nearResult.office.name} · {nearResult.km.toFixed(1)} km straight-line to mapped pin{nearResult.approximate?' (approximate pin)':''}.</div><small>Not every office has a pin. Nearest does not establish jurisdiction. We haven&apos;t confirmed where some pin locations came from. Your location is not saved or sent to the project.</small></>}</div>
        {nearResult && <button className="icon-btn" onClick={()=>{handleSelectRto(nearResult.office.officeId,nearResult.office.stateCode);setNearResult(null);setNearStatus('');}}>View office</button>}
        <button className="icon-btn" aria-label="Dismiss location result" onClick={()=>{nearRequest.current++;setNearStatus('');setNearResult(null);}}>Close</button>
      </div>}
      {notice && <div role="status" style={{padding:8,fontSize:13,textAlign:'center'}}>{notice}</div>}
      {!!manifest?.staleStates?.length && <div role="status" style={{padding:6}}>Previous data retained for {manifest.staleStates.join(', ')}</div>}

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
          Loading RTO Atlas…
        </main>
      ) : (
        <main className="workspace" data-sheet-level={sheetLevel} style={{gridTemplateColumns: viewportWidth > 960 ? `minmax(0, 1fr) 12px ${panelWidth}px` : undefined}}>
          <IndiaMap
            states={states}
            selectedStateCode={selectedStateCode}
            selectedRtoCode={selectedRtoCode}
            metric={metric}
            timeframe={timeframe}
            ytdYear={manifest.ytdYear}
            prevYear={manifest.prevYear}
            fiveYearRange={manifest.fiveYearRange}
            darkMode={darkMode}
            onMetricChange={handleMetricChange}
            onSelectState={handleSelectState}
            onSelectRto={(officeId) => handleSelectRto(officeId)}
          />
          <div className="panel-resizer" role="separator" aria-label="Resize details panel" aria-orientation="vertical"
            aria-controls="details-panel" aria-valuemin={380} aria-valuemax={Math.floor(viewportWidth * .55)}
            aria-valuenow={panelWidth} aria-valuetext={`${panelWidth} pixels`} tabIndex={0}
            title="Drag or use arrow keys to resize. Double-click to reset."
            onDoubleClick={() => setPanelWidth(defaultPanelWidth())}
            onPointerDown={e => {
              if (e.button !== 0) return;
              panelDrag.current = {x:e.clientX,width:panelWidth};
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (panelDrag.current) setPanelWidth(clampPanelWidth(panelDrag.current.width + panelDrag.current.x - e.clientX));
            }}
            onPointerUp={() => { panelDrag.current = null; }}
            onPointerCancel={() => { panelDrag.current = null; }}
            onLostPointerCapture={() => { panelDrag.current = null; }}
            onKeyDown={e => {
              if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
              e.preventDefault();
              setPanelWidth(w => clampPanelWidth(e.key === 'Home' ? 380 : e.key === 'End' ? viewportWidth * .55 : w + (e.key === 'ArrowLeft' ? 24 : -24)));
            }}>
            <span aria-hidden="true" />
          </div>
          <div className="sheet-frame">
            <div className="sheet-handle-row">
              <button className="sheet-handle" aria-label={sheetLevel===2?'Collapse statistics':'Expand statistics'} aria-expanded={sheetLevel!==0}
                onPointerDown={e=>{dragStart.current=e.clientY;dragged.current=false;e.currentTarget.setPointerCapture(e.pointerId);}}
                onPointerUp={e=>{if(dragStart.current===null)return; const delta=e.clientY-dragStart.current;dragStart.current=null;if(Math.abs(delta)>30){dragged.current=true;setSheetLevel(delta<0?2:0);}}}
                onPointerCancel={()=>{dragStart.current=null;}}
                onClick={()=>{if(dragged.current){dragged.current=false;return;}setSheetLevel(v=>v===2?0:2);}}>
                <span className="sheet-grip" aria-hidden="true"/><span>{sheetLevel===2?'Map view':'Statistics & tabs'}</span>{sheetLevel===2?<ChevronDown size={18}/>:<ChevronUp size={18}/>}
              </button>
              <button className="sheet-half" aria-label="Half-height statistics" onClick={()=>setSheetLevel(v=>v===1?0:1)}>Half</button>
            </div>
          <InspectorPanel key={manifest.version}
            manifest={manifest}
            national={national}
            states={states}
            directory={directory}
            coverage={coverage}
            selectedStateCode={selectedStateCode}
            selectedRtoCode={selectedRtoCode}
            invalidUrlCode={invalidUrlCode}
            stateOffices={stateOffices}
            selectedRtoDetail={selectedRtoDetail?.officeId === selectedRtoCode ? selectedRtoDetail : null}
            loadingDetail={loadingDetail}
            timeframe={timeframe}
            activeTab={activeTab}
            compareCodes={compareCodes}
            onTabChange={tab=>{
              setActiveTab(tab);
              if (tab==='sources' || activeTab==='sources') pushRoute(selectedStateCode,selectedRtoCode,metric,timeframe,compareCodes,tab);
            }}
            onTimeframeChange={handleTimeframeChange}
            onSelectState={handleSelectState}
            onSelectRto={(officeId) => handleSelectRto(officeId)}
            onUpdateCompare={handleUpdateCompare}
          />
          </div>
        </main>
      )}

      <div className="desktop-footer"><Footer manifest={manifest} /></div>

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
