import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Copy,
  Check,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Search,
  Building2,
} from 'lucide-react';
import type { RtoEntry, ScopeStats, SnapshotPayload, StateSnapshot, Timeframe } from '../types';
import { OFFICIAL_SERVICES, STATE_BY_CODE } from '../data/statesMeta';
import { STATE_THEMES } from '../data/stateThemes';
import { CURATED_RTOS } from '../data/curatedRtos';
import { StateFlagBadge } from './StateFlagBadge';
import {
  formatCompactIN,
  formatExactIN,
  formatPlateDisplay,
  getEvShare,
  getScopeCount,
  getTwoWheelerShare,
} from '../utils/format';
import { ClassBreakdown, FuelBreakdown, YearlyTrendChart } from './Charts';

interface InspectorPanelProps {
  snapshot: SnapshotPayload;
  rtos: RtoEntry[];
  selectedStateCode: string | null;
  selectedRtoCode: string | null;
  liveRtoStats: Record<string, ScopeStats>;
  loadingLiveRto: boolean;
  onSelectState: (code: string | null) => void;
  onSelectRto: (rtoCode: string) => void;
}

export function InspectorPanel({
  snapshot,
  rtos,
  selectedStateCode,
  selectedRtoCode,
  liveRtoStats,
  loadingLiveRto,
  onSelectState,
  onSelectRto,
}: InspectorPanelProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>('ytd');
  const [officeFilter, setOfficeFilter] = useState('');
  const [copied, setCopied] = useState(false);

  const selectedState: StateSnapshot | undefined = selectedStateCode
    ? snapshot.states[selectedStateCode]
    : undefined;
  const stateMeta = selectedStateCode ? STATE_BY_CODE.get(selectedStateCode) : undefined;

  const stateRtos = useMemo(() => {
    if (!selectedStateCode) return [];
    const list = rtos.filter((r) => r.stateCode === selectedStateCode);
    const q = officeFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        (CURATED_RTOS[r.code]?.pincodes.some((p) => p.includes(q)) ?? false),
    );
  }, [rtos, selectedStateCode, officeFilter]);

  const topStates = useMemo(() => {
    return Object.values(snapshot.states)
      .sort((a, b) => b.totalActive - a.totalActive)
      .slice(0, 12);
  }, [snapshot.states]);

  const handleCopyShareLink = (hash: string) => {
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // --- VIEW 3: RTO DETAIL CARD ---
  if (selectedRtoCode && selectedStateCode) {
    const curated = CURATED_RTOS[selectedRtoCode];
    const dirEntry = rtos.find((r) => r.code === selectedRtoCode);
    const stats = liveRtoStats[selectedRtoCode] || snapshot.featuredRtos[selectedRtoCode];
    const displayName =
      curated?.displayName || dirEntry?.name || `${selectedRtoCode} Registering Authority`;
    const plate = formatPlateDisplay(selectedRtoCode);
    const mapsQuery =
      curated?.mapsQuery ||
      `${displayName} ${selectedRtoCode} RTO Office ${stateMeta?.name || ''} India`;
    const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapsQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
    const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsQuery)}`;
    const isPrev = timeframe === 'prev';
    const breakdownFuel = stats ? (isPrev ? stats.fuel.prev : stats.fuel.ytd) : undefined;
    const breakdownClass = stats ? (isPrev ? stats.vehicleClass.prev : stats.vehicleClass.ytd) : undefined;

    return (
      <aside className="inspector" aria-label="RTO office details">
        {/* Navigation & Share */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button
            type="button"
            className="breadcrumb-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 600 }}
            onClick={() => onSelectState(selectedStateCode)}
          >
            <ArrowLeft size={14} /> All {stateMeta?.name || selectedStateCode} offices
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{ height: 28, fontSize: 11, padding: '0 8px' }}
            onClick={() => handleCopyShareLink(selectedRtoCode)}
            title="Copy shareable link"
          >
            {copied ? <Check size={12} style={{ color: 'var(--ev)' }} /> : <Copy size={12} />}
            {copied ? 'Copied' : `Share`}
          </button>
        </div>

        {/* Standalone Vernacular State Name & Verified Flag */}
        {STATE_THEMES[selectedStateCode] && (() => {
          const stTheme = STATE_THEMES[selectedStateCode];
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div className="vernacular-row">
                {stTheme.flag && <StateFlagBadge flag={stTheme.flag} width={32} />}
                <span
                  className="vernacular-name"
                  style={{ fontFamily: stTheme.scriptFont, fontSize: 22 }}
                  lang={stTheme.nativeLang.toLowerCase()}
                >
                  {stTheme.nativeName}
                </span>
              </div>
              <div className="palette-meta" title={stTheme.inspiration}>
                <span className="palette-swatches" aria-hidden="true">
                  <span style={{ background: stTheme.accent }} />
                  <span style={{ background: stTheme.secondary }} />
                  <span style={{ background: stTheme.tertiary }} />
                </span>
                <span>{stTheme.paletteName}</span>
                <span style={{ color: 'var(--text-muted)' }}>· {stTheme.nativeLang}</span>
              </div>
            </div>
          );
        })()}

        {/* HSRP License Plate Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div className="hsrp-plate" aria-label={`Registration code ${selectedRtoCode}`}>
            <div className="hsrp-band">
              <span>IND</span>
            </div>
            <div className="hsrp-code">
              {plate.state}&nbsp;{plate.num}
            </div>
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 800, lineHeight: 1.25, letterSpacing: '-0.02em' }}>
              {displayName}
            </h1>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {curated?.locality || `${stateMeta?.name || selectedStateCode} Registration`}
            </div>
          </div>
        </div>

        {/* Registration Stats (if available for this RTO) */}
        {stats ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {loadingLiveRto ? 'Refreshing live…' : 'Vahan Registration Count'}
              </span>
              <div className="seg-control" role="tablist" aria-label="Timeframe">
                {(
                  [
                    ['ytd', `${stats.ytdYear} YTD`],
                    ['prev', `${stats.prevYear}`],
                    ['fiveYear', '5Y'],
                    ['all', 'All-Time'],
                  ] as [Timeframe, string][]
                ).map(([tf, lbl]) => (
                  <button
                    key={tf}
                    type="button"
                    className={`seg-btn ${timeframe === tf ? 'active' : ''}`}
                    onClick={() => setTimeframe(tf)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="kpi-row">
              <div className="kpi-cell">
                <div className="kpi-label">
                  {timeframe === 'all' ? 'Active Total' : timeframe === 'fiveYear' ? '5-Year' : timeframe === 'prev' ? `${stats.prevYear}` : `${stats.ytdYear} YTD`}
                </div>
                <div className="kpi-val">{formatCompactIN(getScopeCount(stats, timeframe))}</div>
                <div className="kpi-sub mono">{formatExactIN(getScopeCount(stats, timeframe))}</div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">EV Share</div>
                <div className="kpi-val" style={{ color: 'var(--ev)' }}>
                  {getEvShare(breakdownFuel).toFixed(1)}%
                </div>
                <div className="kpi-sub">{isPrev ? stats.prevYear : stats.ytdYear} fuel mix</div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">2-Wheeler</div>
                <div className="kpi-val">{getTwoWheelerShare(breakdownClass).toFixed(1)}%</div>
                <div className="kpi-sub">{isPrev ? stats.prevYear : stats.ytdYear} class mix</div>
              </div>
            </div>

            <section className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Fuel &amp; EV Split ({isPrev ? stats.prevYear : stats.ytdYear})</h2>
              </div>
              {breakdownFuel && <FuelBreakdown data={breakdownFuel} label={selectedRtoCode} />}
            </section>

            <section className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Vehicle Class Split ({isPrev ? stats.prevYear : stats.ytdYear})</h2>
              </div>
              {breakdownClass && <ClassBreakdown data={breakdownClass} label={selectedRtoCode} />}
            </section>

            {stats.series.length > 0 && (
              <section className="panel-section">
                <div className="section-head">
                  <h2 className="section-title">Annual Registrations</h2>
                </div>
                <YearlyTrendChart series={stats.series} ytdYear={stats.ytdYear} />
              </section>
            )}
          </>
        ) : (
          <div
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 12,
              fontSize: 12.5,
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
            }}
          >
            <strong>Office-level Vahan breakdown on demand.</strong> This static snapshot pre-bakes {Object.keys(snapshot.featuredRtos).length} flagship RTOs to keep GitHub Pages fast. Connect a Cloudflare Worker proxy in <em>Settings</em> to fetch live registration counts for <strong>{selectedRtoCode}</strong>, or open the{' '}
            <a
              href={snapshot.sourceUrl}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--accent-ink)', fontWeight: 600 }}
            >
              official Parivahan dashboard
            </a>
            .
          </div>
        )}

        {/* Google Maps Keyless Embed + Directions */}
        <section className="panel-section">
          <div className="section-head">
            <h2 className="section-title">RTO Office Location</h2>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11.5,
                fontWeight: 700,
                color: 'var(--accent-ink)',
                textDecoration: 'none',
              }}
            >
              <Navigation size={12} /> Directions
            </a>
          </div>
          <iframe
            title={`Google Map for ${displayName}`}
            className="map-embed-frame"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={embedUrl}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 10, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            {curated?.address ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <MapPin size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }} />
                <span>{curated.address}</span>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <MapPin size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }} />
                <span>Map search pin based on official MoRTH office name ({displayName}, {stateMeta?.name}). Verify exact counter building in Google Maps before visiting.</span>
              </div>
            )}
            {curated?.timings && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <Clock size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }} />
                <span>{curated.timings}</span>
              </div>
            )}
            {curated?.phone && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Phone size={14} style={{ flexShrink: 0, color: 'var(--accent)' }} />
                <a href={`tel:${curated.phone}`} style={{ color: 'var(--text)', textDecoration: 'none', fontWeight: 500 }} className="mono">
                  {curated.phone}
                </a>
              </div>
            )}
            {curated?.email && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Mail size={14} style={{ flexShrink: 0, color: 'var(--accent)' }} />
                <a href={`mailto:${curated.email}`} style={{ color: 'var(--text)', textDecoration: 'none' }} className="mono">
                  {curated.email}
                </a>
              </div>
            )}
            {curated?.pincodes && curated.pincodes.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Jurisdiction pins:
                </span>
                {curated.pincodes.map((p) => (
                  <span key={p} className="plate-badge" style={{ fontSize: 10.5 }}>
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Official Government Action Links */}
        <section className="panel-section">
          <div className="section-head">
            <h2 className="section-title">Official Parivahan Services</h2>
          </div>
          <div className="link-grid">
            {OFFICIAL_SERVICES.map((svc) => (
              <a key={svc.id} href={svc.url} target="_blank" rel="noreferrer" className="service-link">
                <span>{svc.label}</span>
                <ExternalLink size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </a>
            ))}
            {stateMeta?.portalUrl && (
              <a href={stateMeta.portalUrl} target="_blank" rel="noreferrer" className="service-link">
                <span>{stateMeta.code} Transport Portal</span>
                <ExternalLink size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </a>
            )}
          </div>
        </section>
      </aside>
    );
  }

  // --- VIEW 2: STATE / UT DETAIL ---
  if (selectedState && selectedStateCode) {
    const isPrev = timeframe === 'prev';
    const breakdownFuel = isPrev ? selectedState.fuel.prev : selectedState.fuel.ytd;
    const breakdownClass = isPrev ? selectedState.vehicleClass.prev : selectedState.vehicleClass.ytd;

    return (
      <aside className="inspector" aria-label={`${selectedState.name} summary`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button
            type="button"
            className="breadcrumb-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 600 }}
            onClick={() => onSelectState(null)}
          >
            <ArrowLeft size={14} /> All-India overview
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{ height: 28, fontSize: 11, padding: '0 8px' }}
            onClick={() => handleCopyShareLink(selectedStateCode)}
          >
            {copied ? <Check size={12} style={{ color: 'var(--ev)' }} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>

        {/* Standalone Vernacular State Name & Verified Flag */}
        {STATE_THEMES[selectedStateCode] && (() => {
          const stTheme = STATE_THEMES[selectedStateCode];
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="vernacular-row">
                {stTheme.flag && <StateFlagBadge flag={stTheme.flag} width={38} />}
                <span
                  className="vernacular-name"
                  style={{ fontFamily: stTheme.scriptFont, fontSize: 28 }}
                  lang={stTheme.nativeLang.toLowerCase()}
                >
                  {stTheme.nativeName}
                </span>
              </div>
              <div className="palette-meta" title={stTheme.inspiration}>
                <span className="palette-swatches" aria-hidden="true">
                  <span style={{ background: stTheme.accent }} />
                  <span style={{ background: stTheme.secondary }} />
                  <span style={{ background: stTheme.tertiary }} />
                </span>
                <span>{stTheme.paletteName}</span>
                <span style={{ color: 'var(--text-muted)' }}>· {stTheme.nativeLang}</span>
              </div>
            </div>
          );
        })()}

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="hsrp-plate">
            <div className="hsrp-band">
              <span>IND</span>
            </div>
            <div className="hsrp-code">{selectedStateCode}</div>
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.15 }}>
              {selectedState.name}
            </h1>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {selectedState.officeCount} active offices · Capital: {stateMeta?.capital}
              {stateMeta?.aliases.length && stateMeta.aliases.length > 1 && (
                <span> · Aliases: {stateMeta.aliases.join(' / ')}</span>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Timeframe
          </span>
          <div className="seg-control">
            {(
              [
                ['ytd', `${selectedState.ytdYear} YTD`],
                ['prev', `${selectedState.prevYear}`],
                ['fiveYear', '5Y'],
                ['all', 'All-Time'],
              ] as [Timeframe, string][]
            ).map(([tf, lbl]) => (
              <button
                key={tf}
                type="button"
                className={`seg-btn ${timeframe === tf ? 'active' : ''}`}
                onClick={() => setTimeframe(tf)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="kpi-row">
          <div className="kpi-cell">
            <div className="kpi-label">
              {timeframe === 'all' ? 'Active Total' : timeframe === 'fiveYear' ? '5-Year' : timeframe === 'prev' ? `${selectedState.prevYear}` : `${selectedState.ytdYear} YTD`}
            </div>
            <div className="kpi-val">{formatCompactIN(getScopeCount(selectedState, timeframe))}</div>
            <div className="kpi-sub mono">{formatExactIN(getScopeCount(selectedState, timeframe))}</div>
          </div>
          <div className="kpi-cell">
            <div className="kpi-label">EV Share</div>
            <div className="kpi-val" style={{ color: 'var(--ev)' }}>
              {getEvShare(breakdownFuel).toFixed(1)}%
            </div>
            <div className="kpi-sub">{isPrev ? selectedState.prevYear : selectedState.ytdYear} fuel</div>
          </div>
          <div className="kpi-cell">
            <div className="kpi-label">2-Wheeler</div>
            <div className="kpi-val">{getTwoWheelerShare(breakdownClass).toFixed(1)}%</div>
            <div className="kpi-sub">{isPrev ? selectedState.prevYear : selectedState.ytdYear} class</div>
          </div>
        </div>

        <section className="panel-section">
          <div className="section-head">
            <h2 className="section-title">Fuel &amp; EV Split ({isPrev ? selectedState.prevYear : selectedState.ytdYear})</h2>
          </div>
          <FuelBreakdown data={breakdownFuel} label={selectedState.name} />
        </section>

        <section className="panel-section">
          <div className="section-head">
            <h2 className="section-title">Vehicle Class Split ({isPrev ? selectedState.prevYear : selectedState.ytdYear})</h2>
          </div>
          <ClassBreakdown data={breakdownClass} label={selectedState.name} />
        </section>

        {selectedState.series.length > 0 && (
          <section className="panel-section">
            <div className="section-head">
              <h2 className="section-title">Annual Registration Trend</h2>
            </div>
            <YearlyTrendChart series={selectedState.series} ytdYear={selectedState.ytdYear} />
          </section>
        )}

        {/* Directory of RTOs in this state */}
        <section className="panel-section">
          <div className="section-head">
            <h2 className="section-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Building2 size={13} /> RTO Offices ({stateRtos.length})
            </h2>
          </div>
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              className="search-input"
              style={{ height: 32, fontSize: 12, paddingLeft: 30 }}
              placeholder={`Filter ${selectedStateCode} offices or pincode…`}
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 300, overflowY: 'auto' }}>
            {stateRtos.map((r) => {
              const hasDetail = Boolean(snapshot.featuredRtos[r.code] || liveRtoStats[r.code]);
              const isCurated = Boolean(CURATED_RTOS[r.code]);
              const rtoCount = liveRtoStats[r.code]?.totalActive || snapshot.featuredRtos[r.code]?.totalActive;
              return (
                <button
                  key={r.code}
                  type="button"
                  className="dir-row"
                  onClick={() => onSelectRto(r.code)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span className="plate-badge">{r.code}</span>
                    <span style={{ fontSize: 12.5, fontWeight: isCurated ? 700 : 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {CURATED_RTOS[r.code]?.displayName || r.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {hasDetail && rtoCount ? (
                      <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent-ink)' }}>
                        {formatCompactIN(rtoCount)}
                      </span>
                    ) : (
                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Map</span>
                    )}
                  </div>
                </button>
              );
            })}
            {stateRtos.length === 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: 10 }}>
                No matching offices found.
              </div>
            )}
          </div>
        </section>

        {stateMeta?.portalUrl && (
          <section className="panel-section">
            <a href={stateMeta.portalUrl} target="_blank" rel="noreferrer" className="service-link" style={{ width: '100%' }}>
              <span>Visit {selectedState.name} Transport Portal</span>
              <ExternalLink size={13} />
            </a>
          </section>
        )}
      </aside>
    );
  }

  // --- VIEW 1: NATIONAL OVERVIEW ---
  const nat = snapshot.national;
  const isPrev = timeframe === 'prev';
  const natFuel = isPrev ? nat.fuel.prev : nat.fuel.ytd;
  const natClass = (isPrev ? nat.vehicleClass.prev : nat.vehicleClass.ytd) as typeof nat.vehicleClass.ytd;

  return (
    <aside className="inspector" aria-label="India overview">
      <div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
          India Vehicle Registry
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          Official MoRTH Vahan Analytics across <strong>{nat.statesCovered} States &amp; UTs</strong> and{' '}
          <strong>{formatExactIN(nat.totalOffices)} active offices</strong>. Click any state on the map or search an RTO code (try <code>KA 41</code>).
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          Timeframe
        </span>
        <div className="seg-control">
          {(
            [
              ['ytd', `${snapshot.ytdYear} YTD`],
              ['prev', `${snapshot.prevYear}`],
              ['fiveYear', '5Y'],
              ['all', 'All-Time'],
            ] as [Timeframe, string][]
          ).map(([tf, lbl]) => (
            <button
              key={tf}
              type="button"
              className={`seg-btn ${timeframe === tf ? 'active' : ''}`}
              onClick={() => setTimeframe(tf)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="kpi-row">
        <div className="kpi-cell">
          <div className="kpi-label">
            {timeframe === 'all' ? 'Active Total' : timeframe === 'fiveYear' ? '5-Year' : timeframe === 'prev' ? `${snapshot.prevYear}` : `${snapshot.ytdYear} YTD`}
          </div>
          <div className="kpi-val">{formatCompactIN(getScopeCount(nat, timeframe))}</div>
          <div className="kpi-sub">vehicles</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">EV Share</div>
          <div className="kpi-val" style={{ color: 'var(--ev)' }}>
            {getEvShare(natFuel).toFixed(1)}%
          </div>
          <div className="kpi-sub">{isPrev ? snapshot.prevYear : snapshot.ytdYear} mix</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">2-Wheeler</div>
          <div className="kpi-val">{getTwoWheelerShare(natClass).toFixed(1)}%</div>
          <div className="kpi-sub">{isPrev ? snapshot.prevYear : snapshot.ytdYear} mix</div>
        </div>
      </div>

      <section className="panel-section">
        <div className="section-head">
          <h2 className="section-title">National Fuel &amp; EV Split ({isPrev ? snapshot.prevYear : snapshot.ytdYear})</h2>
        </div>
        <FuelBreakdown data={natFuel} label="India" />
      </section>

      <section className="panel-section">
        <div className="section-head">
          <h2 className="section-title">Vehicle Class Split ({isPrev ? snapshot.prevYear : snapshot.ytdYear})</h2>
        </div>
        <ClassBreakdown data={natClass} label="India" />
      </section>

      {nat.series.length > 0 && (
        <section className="panel-section">
          <div className="section-head">
            <h2 className="section-title">Annual Registrations (India)</h2>
          </div>
          <YearlyTrendChart series={nat.series} ytdYear={snapshot.ytdYear} />
        </section>
      )}

      <section className="panel-section">
        <div className="section-head">
          <h2 className="section-title">Largest Vehicle States</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {topStates.map((st, idx) => (
            <button key={st.code} type="button" className="dir-row" onClick={() => onSelectState(st.code)}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', width: 16 }}>
                  {idx + 1}
                </span>
                <span className="plate-badge">{st.code}</span>
                <span style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {st.name}
                </span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <span className="mono" style={{ fontSize: 11, color: 'var(--ev)', fontWeight: 600 }}>
                  {getEvShare(st.fuel.ytd).toFixed(1)}% EV
                </span>
                <span className="mono" style={{ fontSize: 12, fontWeight: 700, width: 58, textAlign: 'right' }}>
                  {formatCompactIN(st.totalActive)}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel-section" style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
        <div>
          Source:{' '}
          <a href={snapshot.sourceUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-ink)', fontWeight: 600 }}>
            MoRTH Parivahan Analytics
          </a>{' '}
          (free reproduction with attribution per{' '}
          <a href={snapshot.copyrightUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-ink)' }}>
            copyright policy
          </a>
          ).
        </div>
        <div style={{ marginTop: 4 }}>{snapshot.notes}</div>
      </section>
    </aside>
  );
}
