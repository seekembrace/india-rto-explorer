import { POPULATION_2011, vehiclesPerThousand } from '../data/population';
import { shareImageCard } from '../utils/shareCard';
import { Footer } from './layout/Footer';
import { SERIES } from '../data/series';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  GitCompare,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Search,
  Share2,
} from 'lucide-react';
import type {
  CoveragePayload,
  ManifestPayload,
  NationalPayload,
  PanelTab,
  RtoDetailPayload,
  RtoDirectoryEntry,
  RtoSummary,
  StateRecord,
  Timeframe,
} from '../types';
import { OFFICIAL_SERVICES, STATE_BY_CODE } from '../data/statesMeta';
import { STATE_THEMES } from '../data/stateThemes';
import { CURATED_RTOS } from '../data/curatedRtos';
import { StateFlagBadge } from './StateFlagBadge';
import {
  downloadCsv,
  getAvailableYears,
  getBreakdownForTimeframe,
  getCountForTimeframe,
  getEvShare,
  getTimeframeLabel,
  getTwoWheelerShare,
} from '../utils/calculations';
import { formatCompactIN, formatDateTimeIST, formatExactIN, formatPlateDisplay } from '../utils/format';
import { completedYearChange, headlineCount, snapshotDay } from '../utils/overview';
import { OverviewClassBars, OverviewFuelBars } from './analytics/OverviewBars';
import { FuelDistribution, RegistrationTrend, VehicleDistribution } from './analytics/Charts';
import { RankingsTable } from './analytics/RankingsTable';
import { CoverageTable } from './analytics/CoverageTable';
import { ComparisonView } from './analytics/ComparisonView';

interface InspectorPanelProps {
  manifest: ManifestPayload;
  national: NationalPayload;
  states: Record<string, StateRecord>;
  directory: RtoDirectoryEntry[];
  coverage: CoveragePayload;
  selectedStateCode: string | null;
  selectedRtoCode: string | null;
  invalidUrlCode: string | null;
  stateOffices: Record<string, RtoSummary>;
  selectedRtoDetail: RtoDetailPayload | null;
  loadingDetail: boolean;
  timeframe: Timeframe;
  activeTab: PanelTab;
  compareCodes: string[];
  onTabChange: (t: PanelTab) => void;
  onTimeframeChange: (tf: Timeframe) => void;
  onSelectState: (code: string | null) => void;
  onSelectRto: (officeId: string) => void;
  onUpdateCompare: (codes: string[]) => void;
}

const TABS: { id: PanelTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'directory', label: 'Directory' },
  { id: 'compare', label: 'Compare' },
  { id: 'sources', label: 'Coverage' },
];

export function InspectorPanel({
  manifest,
  national,
  states,
  directory,
  coverage,
  selectedStateCode,
  selectedRtoCode,
  invalidUrlCode,
  stateOffices,
  selectedRtoDetail,
  loadingDetail,
  timeframe,
  activeTab,
  compareCodes,
  onTabChange,
  onTimeframeChange,
  onSelectState,
  onSelectRto,
  onUpdateCompare,
}: InspectorPanelProps) {
  const [officeFilter, setOfficeFilter] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'rto' | 'non_registering'>('all');
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [manualShareUrl, setManualShareUrl] = useState<string | null>(null);
  const [cardStatus,setCardStatus]=useState('');

  const selectedState = selectedStateCode ? states[selectedStateCode] : undefined;
  const stateMeta = selectedStateCode ? STATE_BY_CODE.get(selectedStateCode) : undefined;
  const stateTheme = selectedStateCode ? STATE_THEMES[selectedStateCode] : undefined;
  const ytdYear = manifest.ytdYear;
  const prevYear = manifest.prevYear;
  const fiveYearRange = manifest.fiveYearRange;
  const periodLabel = getTimeframeLabel(timeframe, ytdYear, prevYear, fiveYearRange);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
      try {
        await navigator.share({ title: document.title, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedMsg('Copied');
      setManualShareUrl(null);
      setTimeout(() => setCopiedMsg(null), 2000);
    } catch {
      setManualShareUrl(shareUrl);
    }
  };

  const addToCompare = (code: string) => {
    if (!compareCodes.includes(code) && compareCodes.length < 5) {
      onUpdateCompare([...compareCodes, code]);
    }
    onTabChange('compare');
  };

  // Filtered directory list for state or all-India
  const filteredOffices = useMemo(() => {
    const base = selectedStateCode
      ? directory.filter((r) => r.stateCode === selectedStateCode)
      : directory;
    const byKind =
      kindFilter === 'all'
        ? base
        : kindFilter === 'rto'
          ? base.filter((r) => r.dataStatus === 'verified')
          : base.filter((r) => r.dataStatus !== 'verified');
    const q = officeFilter.trim().toLowerCase();
    if (!q) return byKind;
    return byKind.filter((r) => {
      const cur = CURATED_RTOS[r.officeId];
      return (
        r.officeId.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.aliases.some((a) => a.toLowerCase().includes(q)) ||
        (cur?.pincodes.some((p) => p.includes(q)) ?? false) ||
        (cur?.locality.toLowerCase().includes(q) ?? false)
      );
    });
  }, [directory, selectedStateCode, kindFilter, officeFilter]);

  const currentRtoEntry = selectedRtoCode ? directory.find((r) => r.officeId === selectedRtoCode) : undefined;
  const currentRtoSummary = selectedRtoCode ? stateOffices[selectedRtoCode] : undefined;
  const activeRtoStats = selectedRtoDetail || (currentRtoSummary ? { ...currentRtoSummary, hasFullBreakdown: false } : null);

  // Active scope for Analytics & Overview KPIs
  const scopeTitle = selectedRtoCode
    ? CURATED_RTOS[selectedRtoCode]?.displayName || currentRtoEntry?.name || selectedRtoCode
    : selectedState
      ? selectedState.name
      : 'India Vehicle Registry';

  const activeScopeForBreakdowns = selectedRtoCode ? selectedRtoDetail : selectedState || national;
  const activeScopeForCount = selectedRtoCode ? activeRtoStats : selectedState || national;

  const periodCount = activeScopeForCount ? getCountForTimeframe(activeScopeForCount, timeframe) : null;
  const periodFuel = activeScopeForBreakdowns
    ? getBreakdownForTimeframe(activeScopeForBreakdowns.fuel, activeScopeForBreakdowns.fuelByYear, timeframe)
    : null;
  const periodClass = activeScopeForBreakdowns
    ? getBreakdownForTimeframe(activeScopeForBreakdowns.vehicleClass, activeScopeForBreakdowns.classByYear, timeframe)
    : null;
  const evShare = getEvShare(periodFuel);
  const twoWShare = getTwoWheelerShare(periodClass);
  const ratio=selectedRtoCode?null:vehiclesPerThousand(periodCount,selectedStateCode||'IN');
  const makeCard=async()=>{
    setCardStatus('');
    try{await shareImageCard({code:selectedRtoCode||selectedStateCode||'IN',title:scopeTitle,period:periodLabel,countLabel:timeframe==='active'?'Active fleet':'New registrations',count:periodCount,evShare,twoWShare,snapshot:activeScopeForCount?.fetchedAt||(selectedRtoCode?manifest.timestamps.directory:manifest.timestamps.national)});}
    catch{setCardStatus('Image creation unavailable. Try again.');}
  };
  const availableYears = activeScopeForBreakdowns ? getAvailableYears(activeScopeForBreakdowns) : [];

  const snapshot=activeScopeForCount?.fetchedAt;
  const date=snapshot?snapshotDay(snapshot):'';
  const location=selectedRtoCode ? `${selectedRtoCode} (${scopeTitle})` : selectedState?.name || 'India';
  const headlinePeriod=timeframe==='ytd'?String(ytdYear):timeframe==='fiveYear'?`${fiveYearRange[0]} to ${fiveYearRange[1]}`:timeframe==='active'?'':periodLabel;
  const change=completedYearChange(activeScopeForCount?.series,timeframe,ytdYear);
  const rankingRows=useMemo(()=>{
    const rows=selectedStateCode
      ? Object.values(stateOffices).filter(r=>r.officeId.startsWith(selectedStateCode+'-')&&r.dataStatus==='verified').map(r=>({code:r.officeId,name:r.name,count:getCountForTimeframe(r,timeframe),date:r.fetchedAt}))
      : Object.values(states).map(r=>({code:r.code,name:r.name,count:getCountForTimeframe(r,timeframe),date:r.fetchedAt}));
    return rows.filter((r):r is typeof r & {count:number}=>r.count!==null).sort((a,b)=>b.count-a.count||a.code.localeCompare(b.code));
  },[selectedStateCode,stateOffices,states,timeframe]);
  const rankingTitle=selectedStateCode?`Offices in ${selectedState?.name || selectedStateCode}`:'States & UTs';
  const rankRows=(limit:number)=>rankingRows.length ? <ol className="story-ranking">
    {rankingRows.slice(0,limit).map(r=><li key={r.code}><button type="button" className="story-rank-button" onClick={()=>selectedStateCode?onSelectRto(r.code):onSelectState(r.code)} aria-current={r.code===selectedRtoCode?'true':undefined}>
      <span><strong>{r.code}</strong> {r.name}</span><strong className="tabular">{formatCompactIN(r.count)}</strong>
      <span className="story-track"><span style={{width:`${rankingRows[0].count>0?r.count/rankingRows[0].count*100:0}%`}}/></span>
    </button></li>)}
  </ol>:<p className="story-muted">Data unavailable</p>;

  return (
    <aside id="details-panel" className="inspector" aria-label={`${scopeTitle} details`}>
      {/* Invalid deep-link notice */}
      {invalidUrlCode && (
        <div className="notice-banner warn">
          <strong>Code not found:</strong> <code>{invalidUrlCode}</code> does not match a verified VAHAN office or state. Showing overview instead.
        </div>
      )}

      {/* Top Navigation & Share */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        {selectedRtoCode && selectedStateCode ? (
          <button
            type="button"
            className="breadcrumb-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700 }}
            onClick={() => onSelectState(selectedStateCode)}
          >
            <ArrowLeft size={14} /> All {stateMeta?.name || selectedStateCode} offices
          </button>
        ) : selectedStateCode ? (
          <button
            type="button"
            className="breadcrumb-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700 }}
            onClick={() => onSelectState(null)}
          >
            <ArrowLeft size={14} /> All-India overview
          </button>
        ) : (
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            National Atlas
          </span>
        )}

        <div style={{ display: 'inline-flex', gap: 6 }}>
          {(selectedRtoCode || selectedStateCode) && (
            <button
              type="button"
              className="icon-btn"
              style={{ height: 28, fontSize: 11, padding: '0 8px' }}
              onClick={() => addToCompare(selectedRtoCode || selectedStateCode!)}
              title="Add to Compare"
            >
              <GitCompare size={12} /> Compare
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            style={{ height: 28, fontSize: 11, padding: '0 8px' }}
            onClick={handleShare}
            title="Share deep link"
          >
            {copiedMsg ? <Check size={12} style={{ color: 'var(--ev)' }} /> : /Mobi|Android/i.test(navigator.userAgent) ? <Share2 size={12} /> : <Copy size={12} />}
            {copiedMsg || 'Share'}
          </button>
          {(selectedStateCode||selectedRtoCode)&&<button type="button" className="icon-btn" onClick={makeCard} title="Share or download PNG image card">Image card</button>}
        </div>
      </div>

      {cardStatus && <div role="status">{cardStatus}</div>}
      {manualShareUrl && (
        <div className="notice-banner info">
          <div style={{ fontSize: 11.5, marginBottom: 4 }}>Clipboard unavailable. Copy this link manually:</div>
          <input type="text" readOnly value={manualShareUrl} className="search-input" style={{ height: 30, padding: '0 8px', fontSize: 11.5 }} onFocus={(e) => e.currentTarget.select()} />
        </div>
      )}

      {/* Standalone Vernacular State Name & Verified Flag */}
      {stateTheme && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div className="vernacular-row">
            {stateTheme.flag && <StateFlagBadge flag={stateTheme.flag} width={selectedRtoCode ? 32 : 38} />}
            <span
              className="vernacular-name"
              style={{ fontFamily: stateTheme.scriptFont, fontSize: selectedRtoCode ? 22 : 27 }}
              lang={stateTheme.nativeLang.toLowerCase()}
            >
              {stateTheme.nativeName}
            </span>
          </div>
          <div className="palette-meta" title={stateTheme.inspiration}>
            <span className="palette-swatches" aria-hidden="true">
              <span style={{ background: stateTheme.accent }} />
              <span style={{ background: stateTheme.secondary }} />
              <span style={{ background: stateTheme.tertiary }} />
            </span>
            <span>{stateTheme.paletteName}</span>
            <span style={{ color: 'var(--text-muted)' }}>· {stateTheme.nativeLang}</span>
          </div>
        </div>
      )}

      {/* Scope Identity Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {(selectedRtoCode || selectedStateCode) && (
          <div className="hsrp-plate" aria-label={`Code ${selectedRtoCode || selectedStateCode}`}>
            <div className="hsrp-band"><span>IND</span></div>
            <div className="hsrp-code">
              {selectedRtoCode
                ? `${formatPlateDisplay(selectedRtoCode).state} ${formatPlateDisplay(selectedRtoCode).num}`
                : selectedStateCode}
            </div>
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: selectedRtoCode ? 17 : 21, fontWeight: 900, letterSpacing: '-0.025em', lineHeight: 1.2 }}>
            {scopeTitle}
          </h1>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
            {selectedRtoCode ? (
              <>
                {CURATED_RTOS[selectedRtoCode]?.locality || `${stateMeta?.name} · ${currentRtoEntry?.kind || 'Office'}`}
                {currentRtoEntry?.aliases?.length ? ` · Prefix aliases: ${currentRtoEntry.aliases.join(', ')}` : ''}
              </>
            ) : selectedState ? (
              <>
                {selectedState.officesWithStats}/{selectedState.registeringCount} registering offices verified · Capital: {stateMeta?.capital}
              </>
            ) : (
              <>
                {national.statesCovered} States &amp; UTs · {formatExactIN(national.officesWithStats)}/{formatExactIN(national.totalOffices)} offices with verified stats
              </>
            )}
          </div>
        </div>
      </div>

      {selectedRtoCode && activeRtoStats && <div style={{fontSize:11,color:'var(--text-muted)'}}>Office data · {formatDateTimeIST(activeRtoStats.fetchedAt)}</div>}
      {/* Inspector Section Tabs */}
      <div className="panel-tabs" role="tablist" aria-label="Information sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            className={`panel-tab ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => onTabChange(t.id)}
          >
            {t.label}
            {t.id === 'compare' && compareCodes.length > 0 && (
              <span className="tab-count">{compareCodes.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Shared Timeframe Switcher (Overview & Analytics) */}
      {(activeTab === 'overview' || activeTab === 'analytics' || activeTab === 'compare') && (
        <div className="seg-control reporting-periods" role="tablist" aria-label="Reporting timeframe">
          {([
            ['ytd', `${ytdYear} YTD`], ['prev', `${prevYear}`],
            ['fiveYear', `${fiveYearRange[0]}-${String(fiveYearRange[1]).slice(-2)}`],
            ['active','Active Fleet'],
            ...availableYears.filter(y=>y!==prevYear&&y!==ytdYear).sort((a,b)=>b-a).map(y=>[`year:${y}`,String(y)]),
            ...(timeframe.startsWith('year:')&&!availableYears.includes(Number(timeframe.slice(5)))?[[timeframe,timeframe.slice(5)]]:[])
          ] as [Timeframe,string][]).map(([tf,label])=>(
            <button key={tf} type="button" aria-pressed={timeframe===tf} className={`seg-btn ${timeframe===tf?'active':''}`} onClick={()=>onTimeframeChange(tf)}>{label}</button>
          ))}
        </div>
      )}

      {/* --- TAB: OVERVIEW --- */}
      {activeTab === 'overview' && (
        <>
          {loadingDetail && (
            <div className="empty-state">Loading verified office statistics…</div>
          )}

          {selectedRtoCode && currentRtoEntry && currentRtoEntry.dataStatus !== 'verified' && !activeRtoStats && (
            <div className="notice-banner info">
              <strong>Availability status: {currentRtoEntry.dataStatus.replace(/_/g, ' ')}</strong>
              <div style={{ marginTop: 3 }}>{currentRtoEntry.statusReason}</div>
            </div>
          )}

          <div className="overview-story">
            <header className="story-headline">
              <h2>{periodCount===null?'Data unavailable':<>{headlineCount(periodCount)} {timeframe==='active'?'active vehicles':'new vehicle registrations'} in {location}{headlinePeriod?', '+headlinePeriod:''}{date&&timeframe==='ytd'?' (data retrieved '+date+')':timeframe==='fiveYear'&&date?' (through snapshot '+date+')':''}</>}</h2>
              {periodCount!==null&&<p className="story-exact tabular" title="Exact recorded count">{formatExactIN(periodCount)}</p>}
              {change&&periodCount!==null&&<p className="story-change">{change.change>0?'+':''}{change.change.toFixed(1)}% compared with {change.previous} (full years)</p>}
            </header>
            <section className="story-section" aria-label="What they are">
              <h2>What they are</h2>
              <OverviewClassBars data={periodClass} count={periodCount}/>
            </section>
            <section className="story-section" aria-label="What powers them">
              <h2>What powers them</h2>
              <OverviewFuelBars data={periodFuel} count={periodCount}/>
            </section>
            <section className="story-section">
              <div className="section-head"><h2>Where</h2><button type="button" className="breadcrumb-btn" onClick={()=>{onTabChange('analytics');requestAnimationFrame(()=>document.getElementById('full-ranking')?.scrollIntoView({block:'start'}));}}>Full ranking</button></div>
              <p className="story-muted">Top {Math.min(5,rankingRows.length)||5} {rankingTitle.toLowerCase()} by {timeframe==='active'?'active fleet':'registrations'}{selectedStateCode?' with available counts':''}</p>
              {rankRows(5)}
            </section>
            <details className="story-section story-more">
              <summary>More</summary>
              {!selectedRtoCode&&<section className="population-card story-population">
                <div><strong>{timeframe==='active'?'Active fleet':'New registrations'} per 1,000 (2011 population)</strong><div className="tabular population-value">{ratio===null?'Data unavailable':ratio.toFixed(1)}</div></div>
                <div><a href="./sources.html#population">Census 2011 (official)</a>{POPULATION_2011[selectedStateCode||'IN']&&<span> · {formatExactIN(POPULATION_2011[selectedStateCode||'IN'])} people</span>}<div>Historical population, not a current ownership rate.</div></div>
              </section>}
              <h3>Government services</h3>
              <div className="link-grid government-services">
                {OFFICIAL_SERVICES.map(svc=><a key={svc.id} href={svc.url} target="_blank" rel="noreferrer" className="service-link"><span>{svc.label}</span><ExternalLink size={12}/></a>)}
                {stateMeta?.portalUrl&&<a href={stateMeta.portalUrl} target="_blank" rel="noreferrer" className="service-link"><span>{stateMeta.code} Transport Portal</span><ExternalLink size={12}/></a>}
              </div>
            </details>
          </div>

          {/* Standardized RTO Office Location & Contact Card */}
          {selectedRtoCode && (() => {
            const curated = CURATED_RTOS[selectedRtoCode];
            const mapsQuery = curated?.mapsQuery || `${scopeTitle} ${selectedRtoCode} RTO Office ${stateMeta?.name || ''} India`;
            const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapsQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
            const directionsUrl = curated?.placeId
              ? 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapsQuery)+'&query_place_id='+encodeURIComponent(curated.placeId)
              : 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapsQuery);
            return (
              <section className="panel-section">
                <div className="section-head">
                  <h2 className="section-title">Location &amp; Contact</h2>
                  <a href={directionsUrl} target="_blank" rel="noreferrer" className="text-link">
                    <Navigation size={12} /> Open in Google Maps
                  </a>
                </div>
                {navigator.onLine ? <iframe
                  key={selectedRtoCode}
                  title={`Google Map for ${scopeTitle}`}
                  className="map-embed-frame"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  src={embedUrl}
                  allowFullScreen
                /> : <div className="empty-state">Google Maps requires an internet connection. Stored office details are available below.</div>}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 10, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <MapPin size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }} />
                    <span>
                      {curated?.address || `Location search pin based on official VAHAN office name (${scopeTitle}). Verify exact counter building before visiting.`}
                    </span>
                  </div>
                  {curated?.timings && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <Clock size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }} />
                      <span>{curated.timings}{curated.workingDays ? ` · ${curated.workingDays}` : ''}</span>
                    </div>
                  )}
                  {curated?.phone && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <Phone size={14} style={{ flexShrink: 0, color: 'var(--accent)' }} />
                      <a href={`tel:${curated.phone}`} className="tabular" style={{ color: 'var(--text)', textDecoration: 'none', fontWeight: 700 }}>{curated.phone}</a>
                    </div>
                  )}
                  {curated?.email && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <Mail size={14} style={{ flexShrink: 0, color: 'var(--accent)' }} />
                      <a href={`mailto:${curated.email}`} style={{ color: 'var(--text)', textDecoration: 'none' }}>{curated.email}</a>
                    </div>
                  )}
                  {curated?.pincodes?.length ? (
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 2, alignItems: 'center' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        Locality PINs (jurisdiction unconfirmed)
                      </span>
                      {curated.pincodes.map((p) => (
                        <span key={p} className="plate-badge" style={{ fontSize: 10.5 }}>{p}</span>
                      ))}
                    </div>
                  ) : null}
                  {curated && (
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      {curated.coords ? 'Map pin · '+curated.coordStatus : 'No confirmed pin'} · {curated.sourceNote} · {curated.lastVerified}
                      {curated.contactSource ? <div><a className="text-link" href={curated.contactSource} target="_blank" rel="noreferrer">Government contact directory ↗</a></div> : curated.placeId && curated.phone ? <div>Phone from map listing. Confirm before travel.</div> : null}
                    </div>
                  )}
                </div>
              </section>
            );
          })()}

        </>
      )}

      {/* --- TAB: ANALYTICS --- */}
      {activeTab === 'analytics' && (
        <>
          <section className="panel-section" style={{ borderTop: 'none', paddingTop: 0 }}>
            <div className="section-head">
              <h2 className="section-title">Fuel &amp; EV Split ({periodLabel})</h2>
            </div>
            <FuelDistribution data={periodFuel} periodLabel={periodLabel} />
          </section>

          <section className="panel-section">
            <div className="section-head">
              <h2 className="section-title">Vehicle Class Split ({periodLabel})</h2>
            </div>
            <VehicleDistribution data={periodClass} periodLabel={periodLabel} />
          </section>

          {activeScopeForCount?.series && activeScopeForCount.series.length > 0 && (
            <section className="panel-section">
              <div className="section-head">
                <h2 className="section-title">Annual Registrations</h2>
              </div>
              <RegistrationTrend
                series={activeScopeForCount.series}
                fetchedAt={activeScopeForCount.fetchedAt}
                ytdYear={ytdYear}
                scopeCode={selectedRtoCode || selectedStateCode || 'india'}
              />
            </section>
          )}

          {selectedStateCode&&<section id="full-ranking" className="panel-section">
            <div className="section-head"><h2 className="section-title">{rankingTitle} ({rankingRows.length} with available counts)</h2>
              <button type="button" className="icon-btn" disabled={!rankingRows.length} onClick={()=>downloadCsv(`rto-atlas-${selectedStateCode}-ranking.csv`,['Office code','Office name',periodLabel],rankingRows.map(r=>[r.code,r.name,r.count]),rankingRows.map(r=>r.date))}>Export CSV</button>
            </div>
            {rankRows(rankingRows.length)}
          </section>}
          {!selectedStateCode && (
            <section id="full-ranking" className="panel-section">
              <div className="section-head">
                <h2 className="section-title">All 36 States &amp; UTs</h2>
              </div>
              <RankingsTable
                states={states}
                timeframe={timeframe}
                ytdYear={ytdYear}
                prevYear={prevYear}
                fiveYearRange={fiveYearRange}
                onSelectState={onSelectState}
              />
            </section>
          )}
        </>
      )}

      {/* --- TAB: DIRECTORY --- */}
      {activeTab === 'directory' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h2 className="section-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Building2 size={13} /> {selectedState ? `${selectedState.name} Offices` : 'All-India Directory'} ({filteredOffices.length})
            </h2>
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="search-input"
              style={{ height: 34, fontSize: 12.5, paddingLeft: 30 }}
              placeholder="Filter by code, name, alias, or pincode…"
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            {(
              [
                ['all', 'All entries'],
                ['rto', 'With verified stats'],
                ['non_registering', 'Other / unavailable'],
              ] as const
            ).map(([k, lbl]) => (
              <button key={k} type="button" className={`ut-chip ${kindFilter === k ? 'active' : ''}`} onClick={() => setKindFilter(k)}>
                {lbl}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 520, overflowY: 'auto' }}>
            {filteredOffices.slice(0, 180).map((r) => {
              const isCurated = Boolean(CURATED_RTOS[r.officeId]);
              return (
                <button
                  key={r.officeId}
                  type="button"
                  className={`dir-row ${r.officeId === selectedRtoCode ? 'selected' : ''}`}
                  onClick={() => onSelectRto(r.officeId)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span className="plate-badge">{r.officeId}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: isCurated ? 700 : 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {CURATED_RTOS[r.officeId]?.displayName || r.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {r.kind}
                        {r.aliases.length > 0 ? ` · Aliases: ${r.aliases.join(', ')}` : ''}
                        {r.hasDetailFile ? ' · Full 5Y breakdown' : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ flexShrink: 0, textAlign: 'right' }}>
                    {r.dataStatus === 'verified' && r.totalActive !== null ? (
                      <span className="tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-ink)' }}>
                        {formatCompactIN(r.totalActive)}
                      </span>
                    ) : (
                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {r.dataStatus === 'non_registering' ? 'Non-reg' : 'n/a'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
            {filteredOffices.length > 180 && (
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '6px 10px' }}>
                Showing first 180 of {filteredOffices.length} entries. Type in the filter box above to narrow results.
              </div>
            )}
          </div>
        </section>
      )}

      {/* --- TAB: COMPARE --- */}
      {activeTab === 'compare' && (
        <ComparisonView
          directoryTimestamp={manifest.timestamps.directory}
          compareCodes={compareCodes}
          states={states}
          directory={directory}
          timeframe={timeframe}
          ytdYear={ytdYear}
          prevYear={prevYear}
          fiveYearRange={fiveYearRange}
          onUpdateCompare={onUpdateCompare}
        />
      )}

      {/* --- TAB: SOURCES & COVERAGE --- */}
      {activeTab === 'sources' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 12.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
          <CoverageTable states={states} directory={directory} selected={selectedStateCode} onSelect={onSelectState} onSelectOffice={onSelectRto} directoryTimestamp={manifest.timestamps.directory} />
          <div>
            <h2 className="section-title" style={{ marginBottom: 6 }}>Independent Project Disclaimer</h2>
            <p style={{ margin: 0 }}>
              RTO Atlas is an independent public data visualisation project. Registration statistics are sourced from MoRTH&apos;s Parivahan Analytics platform. This website is not affiliated with or endorsed by the Government of India.
            </p>
          </div>

          <section className="panel-section">
            <h2 className="section-title" style={{ marginBottom: 8 }}>Dataset Coverage Report</h2>
            <div className="kpi-row">
              <div className="kpi-cell">
                <div className="kpi-label">States / UTs</div>
                <div className="kpi-val">{coverage.summary.totalStates}/36</div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">Verified RTOs</div>
                <div className="kpi-val">{formatExactIN(coverage.summary.verifiedWithStats)}</div>
                <div className="kpi-sub">of {formatExactIN(coverage.summary.totalDirectoryEntries)} entries</div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">Fuel &amp; class</div>
                <div className="kpi-val">{coverage.summary.withFullBreakdowns}</div>
                <div className="kpi-sub">full profiles</div>
              </div>
            </div>
            <div style={{ fontSize: 11.5, marginTop: 8, display: 'grid', gridTemplateColumns: '1fr auto', gap: '3px 12px' }}>
              <span>Non-registering (fitness/checkposts)</span><strong className="tabular">{coverage.summary.nonRegistering}</strong>
              <span>State-total fallbacks rejected</span><strong className="tabular">{coverage.summary.stateFallbackRejected}</strong>
              <span>Zero-active offices</span><strong className="tabular">{coverage.summary.zeroActive}</strong>
              <span>Temporarily unavailable</span><strong className="tabular">{coverage.summary.unavailable}</strong>
            </div>
          </section>

          <section className="panel-section">
            <h2 className="section-title" style={{ marginBottom: 6 }}>Resolved &amp; Unresolved Codes</h2>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {coverage.resolvedCodeMappings.map((m) => (
                <li key={m.alias}><strong>{m.alias} → {m.officeId}:</strong> {m.note}</li>
              ))}
              {coverage.unresolvedCodes.map((u) => (
                <li key={u.code}><strong>{u.code} (unresolved):</strong> {SERIES[u.code]?.note || u.note} {SERIES[u.code]?.source && <a className="text-link" href={SERIES[u.code].source} target="_blank" rel="noreferrer">Source ↗</a>}</li>
              ))}
            </ul>
          </section>

          <section className="panel-section">
            <h2 className="section-title" style={{ marginBottom: 6 }}>Update schedule</h2>
            <p>Daily at 9 AM IST, the site requests state totals and a rotating group of office profiles. Sunday includes the directory. Each office shows its own retrieval time. Updates can be delayed.</p>
            <div style={{ fontSize: 11.5, display: 'grid', gridTemplateColumns: '1fr auto', gap: '3px 12px' }}>
              <span>National aggregate</span><span className="tabular">{formatDateTimeIST(manifest.timestamps.national)}</span>
              <span>States dataset</span><span className="tabular">{formatDateTimeIST(manifest.timestamps.states)}</span>
              <span>Office directory</span><span className="tabular">{formatDateTimeIST(manifest.timestamps.directory)}</span>
              <span>Latest office batch</span><span className="tabular">{formatDateTimeIST(manifest.timestamps.rtos)}</span>
              <span>Schema version</span><span className="tabular">v{manifest.schemaVersion}</span>
            </div>
          </section>
        </div>
      )}
      <div className="mobile-footer"><Footer manifest={manifest}/></div>
    </aside>
  );
}
