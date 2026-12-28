import { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, RefreshCw, Settings, Sun } from 'lucide-react';
import type { DataStatus, MapMetric, RtoDirectoryPayload, ScopeStats, SnapshotPayload } from './types';
import { ALIAS_TO_STATE_CODE, STATE_BY_CODE } from './data/statesMeta';
import { buildThemeVars, STATE_THEMES } from './data/stateThemes';
import { fetchLiveScope, loadInitialData, setSavedProxyUrl } from './data/dataClient';
import { formatDateTimeIST } from './utils/format';
import { IndiaMap } from './components/IndiaMap';
import { InspectorPanel } from './components/InspectorPanel';
import { SearchBar } from './components/SearchBar';
import { SettingsModal } from './components/SettingsModal';

function parseHash(): { stateCode: string | null; rtoCode: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toUpperCase();
  if (!raw) return { stateCode: null, rtoCode: null };
  // Matches e.g. KA-41, KA41, OR-02, TG-09
  const m = raw.match(/^([A-Z]{2})[-\s]?(\d{1,3})$/);
  if (m) {
    const st = ALIAS_TO_STATE_CODE[m[1]] || m[1];
    const num = Number(m[2]);
    const padded = num < 10 ? `0${num}` : String(num);
    if (STATE_BY_CODE.has(st)) {
      return { stateCode: st, rtoCode: `${st}-${padded}` };
    }
  }
  const st = ALIAS_TO_STATE_CODE[raw] || raw;
  if (STATE_BY_CODE.has(st)) {
    return { stateCode: st, rtoCode: null };
  }
  return { stateCode: null, rtoCode: null };
}

export default function App() {
  const [snapshot, setSnapshot] = useState<SnapshotPayload | null>(null);
  const [directory, setDirectory] = useState<RtoDirectoryPayload>({ fetchedAt: '', count: 0, rtos: [] });
  const [status, setStatus] = useState<DataStatus>({
    mode: 'snapshot',
    label: 'Loading…',
    lastUpdated: '',
    proxyUrl: '',
  });
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedStateCode, setSelectedStateCode] = useState<string | null>(null);
  const [selectedRtoCode, setSelectedRtoCode] = useState<string | null>(null);
  const [metric, setMetric] = useState<MapMetric>('total');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [liveRtoStats, setLiveRtoStats] = useState<Record<string, ScopeStats>>({});
  const [loadingLiveRto, setLoadingLiveRto] = useState(false);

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

  const loadData = useCallback(async (force = false) => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await loadInitialData(force);
      setSnapshot(res.snapshot);
      setDirectory(res.directory);
      setStatus(res.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load registration data');
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Auto-fetch on every page load
  useEffect(() => {
    loadData(false);
    const initial = parseHash();
    setSelectedStateCode(initial.stateCode);
    setSelectedRtoCode(initial.rtoCode);

    const onHashChange = () => {
      const next = parseHash();
      setSelectedStateCode(next.stateCode);
      setSelectedRtoCode(next.rtoCode);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [loadData]);

  // Fetch live RTO stats when an RTO is selected and proxy is configured
  useEffect(() => {
    if (!selectedRtoCode || !status.proxyUrl || !snapshot) return;
    const [st, numStr] = selectedRtoCode.split('-');
    const rtoNum = Number(numStr);
    if (!st || !Number.isFinite(rtoNum)) return;
    const apiState = st === 'OD' ? 'OR' : st === 'TS' ? 'TG' : st;
    let active = true;
    setLoadingLiveRto(true);
    fetchLiveScope(apiState, rtoNum, status.proxyUrl, snapshot.ytdYear)
      .then((res) => {
        if (!active || !res || res.stats.totalActive <= 0) return;
        const stTotal = snapshot.states[st]?.totalActive;
        if (stTotal && res.stats.totalActive === stTotal && (snapshot.states[st]?.officeCount || 0) > 1) return;
        setLiveRtoStats((prev) => ({ ...prev, [selectedRtoCode]: res.stats }));
      })
      .finally(() => {
        if (active) setLoadingLiveRto(false);
      });
    return () => {
      active = false;
    };
  }, [selectedRtoCode, status.proxyUrl, snapshot]);

  const handleSelectState = useCallback((code: string | null) => {
    setSelectedStateCode(code);
    setSelectedRtoCode(null);
    window.history.replaceState(null, '', code ? `#${code}` : `${window.location.pathname}${window.location.search}`);
  }, []);

  const handleSelectRto = useCallback((rtoCode: string, stateCode?: string) => {
    const st = stateCode || rtoCode.slice(0, 2);
    setSelectedStateCode(st);
    setSelectedRtoCode(rtoCode);
    window.history.replaceState(null, '', `#${rtoCode}`);
  }, []);

  const handleSaveProxy = useCallback(
    (url: string) => {
      setSavedProxyUrl(url);
      setLiveRtoStats({});
      loadData(true);
    },
    [loadData],
  );

  const activeStateTheme = selectedStateCode ? STATE_THEMES[selectedStateCode] : undefined;
  const themeStyle = useMemo(() => {
    if (!activeStateTheme) return undefined;
    return buildThemeVars(activeStateTheme, darkMode) as React.CSSProperties;
  }, [activeStateTheme, darkMode]);

  return (
    <div className="app-shell" data-state={selectedStateCode || ''} style={themeStyle}>
      <header className="topbar">
        <button type="button" className="brand-mark" onClick={() => handleSelectState(null)} aria-label="Go to India overview">
          <span
            className="hsrp-plate"
            style={{ transform: 'scale(0.84)', transformOrigin: 'left center', marginRight: -6 }}
          >
            <span className="hsrp-band">IND</span>
            <span className="hsrp-code" style={{ fontSize: 13, padding: '3px 7px' }}>
              RTO
            </span>
          </span>
          <div>
            <div className="brand-title">Vahan Atlas</div>
            <div className="brand-sub hide-sm">India Vehicle Registrations</div>
          </div>
        </button>

        <SearchBar
          rtos={directory.rtos}
          onSelectState={(code) => handleSelectState(code)}
          onSelectRto={(rtoCode, stateCode) => handleSelectRto(rtoCode, stateCode)}
        />

        <div className="topbar-right">
          {status.lastUpdated && (
            <div
              className={`status-chip ${status.mode === 'live' ? 'live' : 'snapshot'}`}
              title={status.message || `Last updated on ${formatDateTimeIST(status.lastUpdated)}`}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: status.mode === 'live' ? 'var(--ev)' : 'var(--cng)',
                  flexShrink: 0,
                }}
              />
              <span>{status.label}</span>
              <span className="mono status-date" style={{ opacity: 0.9, fontWeight: 700 }}>
                {formatDateTimeIST(status.lastUpdated)}
              </span>
            </div>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={() => loadData(true)}
            disabled={refreshing}
            title="Refresh data from source"
            aria-label="Refresh data"
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
            <span className="hide-sm">Refresh</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setSettingsOpen(true)}
            title="Live proxy & source settings"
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
          <button type="button" className="icon-btn" onClick={() => loadData(true)}>
            Try again
          </button>
        </main>
      ) : !snapshot ? (
        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
          Loading India Vehicle Registrations &amp; RTO Atlas…
        </main>
      ) : (
        <main className="workspace">
          <IndiaMap
            states={snapshot.states}
            selectedStateCode={selectedStateCode}
            selectedRtoCode={selectedRtoCode}
            metric={metric}
            darkMode={darkMode}
            onMetricChange={setMetric}
            onSelectState={handleSelectState}
            onSelectRto={(rtoCode) => handleSelectRto(rtoCode)}
          />
          <InspectorPanel
            snapshot={snapshot}
            rtos={directory.rtos}
            selectedStateCode={selectedStateCode}
            selectedRtoCode={selectedRtoCode}
            liveRtoStats={liveRtoStats}
            loadingLiveRto={loadingLiveRto}
            onSelectState={handleSelectState}
            onSelectRto={(rtoCode) => handleSelectRto(rtoCode)}
          />
        </main>
      )}

      {settingsOpen && (
        <SettingsModal
          status={status}
          onClose={() => setSettingsOpen(false)}
          onSaveProxy={handleSaveProxy}
        />
      )}
    </div>
  );
}
