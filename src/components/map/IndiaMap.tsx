import { useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { ArrowLeft, Minus, Plus, RotateCcw, ZoomIn } from 'lucide-react';
import type { MapMetric, StateRecord, Timeframe } from '../../types';
import { STATE_BY_TOPO_NAME, SMALL_UTS, STATE_BY_CODE } from '../../data/statesMeta';
import { STATE_THEMES } from '../../data/stateThemes';
import { CURATED_RTOS } from '../../data/curatedRtos';
import { BOUNDARY_SOURCE } from '../../data/boundarySource';
import { StateFlagBadge } from '../StateFlagBadge';
import { getBreakdownForTimeframe, getCountForTimeframe, getEvShare, getStateMetricValue, getTimeframeLabel, getTwoWheelerShare } from '../../utils/calculations';
import { formatCompactIN } from '../../utils/format';

interface StateProps {
  st_nm?: string;
  st_code?: string;
}

interface DistrictProps {
  district?: string;
  st_nm?: string;
}

interface IndiaMapProps {
  states: Record<string, StateRecord>;
  selectedStateCode: string | null;
  selectedRtoCode: string | null;
  metric: MapMetric;
  timeframe: Timeframe;
  ytdYear: number;
  prevYear: number;
  fiveYearRange: [number, number];
  darkMode: boolean;
  onMetricChange: (m: MapMetric) => void;
  onSelectState: (stateCode: string | null) => void;
  onSelectRto: (rtoCode: string) => void;
}

const LIGHT_RAMP = ['#d7ece8', '#a8d8d0', '#70bfb4', '#389f93', '#157d73', '#0a534c'];
const DARK_RAMP = ['#173036', '#184b4d', '#196966', '#1f8a82', '#28b3a4', '#5eead4'];

function getMetricMeta(metric: MapMetric, ytdYear: number, prevYear: number, periodLabel: string): { short: string; title: string; isPct: boolean } {
  switch (metric) {
    case 'total': return { short: 'Count', title: periodLabel === 'Total Active Vehicles' ? periodLabel : `Registrations · ${periodLabel}`, isPct: false };
    case 'ytd': return { short: `${ytdYear} YTD`, title: `${ytdYear} Registrations (YTD)`, isPct: false };
    case 'prev': return { short: `${prevYear}`, title: `${prevYear} Registrations`, isPct: false };
    case 'evCount': return { short: 'EV Count', title: `EV count · ${periodLabel}`, isPct: false };
    case 'evShare': return { short: 'EV %', title: `Electric Share (%) · ${periodLabel}`, isPct: true };
    case 'twoWheelerShare': return { short: '2W %', title: `Two-Wheeler Share (%) · ${periodLabel}`, isPct: true };
    case 'carShare': return { short: 'Car %', title: `Passenger Car Share (%) · ${periodLabel}`, isPct: true };
    case 'commercialShare': return { short: 'Comm %', title: `Commercial Vehicle Share (%) · ${periodLabel}`, isPct: true };
    case 'petrolShare': return { short: 'Petrol %', title: `Petrol Share (%) · ${periodLabel}`, isPct: true };
    case 'dieselShare': return { short: 'Diesel %', title: `Diesel Share (%) · ${periodLabel}`, isPct: true };
    case 'perThousand': return { short: 'Per 1,000', title: `${periodLabel === 'Total Active Vehicles' ? 'Active fleet' : 'New registrations'} per 1,000 (2011 population) · ${periodLabel}`, isPct: false };
    case 'vehiclesPerOffice': return { short: 'Veh/RTO', title: `Vehicles per Registering Office · ${periodLabel}`, isPct: false };
  }
}

const QUICK_METRICS: MapMetric[] = ['total', 'evShare', 'twoWheelerShare'];
const EXTRA_METRICS: MapMetric[] = ['evCount', 'carShare', 'commercialShare', 'petrolShare', 'dieselShare', 'vehiclesPerOffice','perThousand'];

export function IndiaMap({
  states,
  selectedStateCode,
  selectedRtoCode,
  metric,
  timeframe,
  ytdYear,
  prevYear,
  fiveYearRange,
  darkMode,
  onMetricChange,
  onSelectState,
  onSelectRto,
}: IndiaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayTopRef = useRef<HTMLDivElement>(null);
  const overlayBottomRef = useRef<HTMLDivElement>(null);
  const [insets, setInsets] = useState({top:110,bottom:106});
  const [size, setSize] = useState({ width: 720, height: 620 });
  const [topo, setTopo] = useState<{
    statesFC: FeatureCollection<Geometry, StateProps>;
    districtsFC: FeatureCollection<Geometry, DistrictProps>;
  } | null>(null);
  const [mapFailed, setMapFailed] = useState(false);

  // Pan & zoom transform state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ id:number; startX: number; startY: number; origX: number; origY: number; moved:boolean } | null>(null);
  const suppressClick = useRef(false);

  const [hover, setHover] = useState<{ x: number; y: number; stateCode: string; name: string } | null>(null);
  const [hoverDistrict, setHoverDistrict] = useState<string | null>(null);
  const [hoverPin, setHoverPin] = useState<string | null>(null);

  // Reset pan/zoom when changing state level
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [selectedStateCode, size.width, size.height]);

  useEffect(() => {
    let active = true;
    fetch('./data/india.topojson')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json: Topology<{ states: GeometryCollection<StateProps>; districts: GeometryCollection<DistrictProps> }>) => {
        if (!active) return;
        const statesFC = feature(json, json.objects.states) as FeatureCollection<Geometry, StateProps>;
        const districtsFC = feature(json, json.objects.districts) as FeatureCollection<Geometry, DistrictProps>;
        setTopo({ statesFC, districtsFC });
      })
      .catch(() => {
        if (active) setMapFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 100 && rect.height > 100) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    });
    const measure = () => {
      const base = el.getBoundingClientRect();
      const top = overlayTopRef.current?.getBoundingClientRect();
      const bottom = overlayBottomRef.current?.getBoundingClientRect();
      const next = {top: top ? Math.ceil(top.bottom-base.top)+12 : 110, bottom: bottom ? Math.ceil(base.bottom-bottom.top)+10 : 106};
      setInsets(old => old.top===next.top && old.bottom===next.bottom ? old : next);
    };
    const overlayObserver = new ResizeObserver(measure);
    const stopMapScroll = (event:WheelEvent) => {
      if ((event.target as Element).closest('.map-svg')) event.preventDefault();
    };
    el.addEventListener('wheel',stopMapScroll,{passive:false});
    ro.observe(el);
    overlayObserver.observe(el);
    if (overlayTopRef.current) overlayObserver.observe(overlayTopRef.current);
    if (overlayBottomRef.current) overlayObserver.observe(overlayBottomRef.current);
    measure();
    return () => {ro.disconnect();overlayObserver.disconnect();el.removeEventListener('wheel',stopMapScroll);};
  }, []);

  const ramp = darkMode ? DARK_RAMP : LIGHT_RAMP;
  const periodLabel = getTimeframeLabel(timeframe, ytdYear, prevYear, fiveYearRange);
  const metaInfo = getMetricMeta(metric, ytdYear, prevYear, periodLabel);

  const formatMetricVal = (val: number | null): string => {
    if (val === null) return 'Data unavailable';
    if(metric==='perThousand') return val.toFixed(1);
    return metaInfo.isPct ? `${val.toFixed(1)}%` : formatCompactIN(val);
  };

  const scaleInfo = useMemo(() => {
    const vals = Object.values(states)
      .map((s) => getStateMetricValue(s, metric, timeframe))
      .filter((v): v is number => v !== null && v >= 0)
      .sort((a, b) => a - b);
    if (!vals.length) {
      return { thresholds: [0, 0, 0, 0, 0], min: null, mid: null, max: null };
    }
    const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor(p * (vals.length - 1)))];
    return {
      thresholds: [q(0.18), q(0.36), q(0.54), q(0.72), q(0.88)],
      min: vals[0],
      mid: q(0.5),
      max: vals[vals.length - 1],
    };
  }, [states, metric, timeframe]);

  const getColor = (stateCode: string | undefined) => {
    if (!stateCode || !states[stateCode]) return 'var(--map-empty)';
    const val = getStateMetricValue(states[stateCode], metric, timeframe);
    if (val === null) return 'var(--map-empty)';
    if (val === 0) return ramp[0];
    const t = scaleInfo.thresholds;
    let idx = 0;
    for (let i = 0; i < t.length; i++) {
      if (val >= t[i]) idx = i + 1;
    }
    return ramp[Math.min(ramp.length - 1, idx)];
  };

  const selectedFeature = useMemo(() => {
    if (!topo || !selectedStateCode) return null;
    return (
      topo.statesFC.features.find((f) => {
        const meta = STATE_BY_TOPO_NAME.get((f.properties?.st_nm || '').toLowerCase());
        return meta?.code === selectedStateCode;
      }) || null
    );
  }, [topo, selectedStateCode]);

  const selectedDistricts = useMemo(() => {
    if (!topo || !selectedFeature) return [];
    const targetName = (selectedFeature.properties?.st_nm || '').toLowerCase();
    return topo.districtsFC.features.filter(
      (f) => (f.properties?.st_nm || '').toLowerCase() === targetName,
    );
  }, [topo, selectedFeature]);

  const { projection, pathGen } = useMemo(() => {
    const isCompact = size.width < 520;
    const padX = isCompact ? 18 : selectedFeature ? 64 : 36;
    const padTop = Math.min(size.height-70, insets.top);
    const padBot = Math.min(insets.bottom, Math.max(12,size.height-padTop-50));
    const proj = geoMercator();
    if (topo) {
      const target = (selectedFeature || topo.statesFC) as Feature | FeatureCollection;
      proj.fitExtent(
        [
          [padX, padTop],
          [Math.max(padX + 40, size.width - padX), Math.max(padTop + 40, size.height - padBot)],
        ],
        target,
      );
    }
    return { projection: proj, pathGen: geoPath(proj) };
  }, [topo, selectedFeature, size, insets]);

  // Centre the actual projected pin when opening an office from search or the directory.
  useEffect(() => {
    if (!selectedFeature || !selectedRtoCode) return;
    const coord = CURATED_RTOS[selectedRtoCode]?.coords;
    const point = coord && projection(coord);
    if (!point) {
      setZoom(1);
      setPan({x:0,y:0});
      return;
    }
    const scale = 2.5;
    setZoom(scale);
    setPan({x:(size.width/2-point[0])*scale,y:(size.height/2-point[1])*scale});
  },[selectedFeature,selectedRtoCode,projection,size]);

  const stateRtoPins = useMemo(() => {
    if (!selectedStateCode) return [];
    const list = Object.values(CURATED_RTOS).filter((r) => r.coords && r.code.startsWith(`${selectedStateCode}-`));
    return list.sort((a, b) => {
      const aTop = a.code === hoverPin ? 2 : a.code === selectedRtoCode ? 1 : 0;
      const bTop = b.code === hoverPin ? 2 : b.code === selectedRtoCode ? 1 : 0;
      return aTop - bTop;
    });
  }, [selectedStateCode, selectedRtoCode, hoverPin]);

  function changeZoom(step:number) {
    const next=Math.max(1,Math.min(10,zoom+step));
    setPan(p=>next===1?{x:0,y:0}:{x:p.x*next/zoom,y:p.y*next/zoom});
    setZoom(next);
  }

  const hoveredState = hover ? states[hover.stateCode] : undefined;
  const selectedStateMeta = selectedStateCode ? STATE_BY_CODE.get(selectedStateCode) : undefined;

  return (
    <div
      ref={containerRef}
      className="map-stage"
      onWheel={(e) => {
        if (!topo || !(e.target as Element).closest('.map-svg')) return;
        if (dragRef.current) { dragRef.current.moved=true; suppressClick.current=true; }
        changeZoom(e.deltaY < 0 ? 0.25 : -0.25);
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 || !(e.target as Element).closest('.map-svg')) return;
        if (dragRef.current && dragRef.current.id!==e.pointerId) {dragRef.current.moved=true;suppressClick.current=true;return;}
        suppressClick.current = false;
        dragRef.current = { id:e.pointerId, startX:e.clientX, startY:e.clientY, origX:pan.x, origY:pan.y, moved:false };
      }}
      onPointerMove={(e) => {
        const drag=dragRef.current;
        if (!drag || drag.id!==e.pointerId) return;
        const dx=e.clientX-drag.startX, dy=e.clientY-drag.startY;
        if (Math.hypot(dx,dy)>6) {
          drag.moved=true;
          suppressClick.current=true;
          setHover(null);
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
        }
        if (drag.moved && zoom>1) setPan({x:drag.origX+dx,y:drag.origY+dy});
      }}
      onPointerUp={(e) => {
        const drag=dragRef.current;
        if (drag && drag.id===e.pointerId) {
          suppressClick.current ||= drag.moved || Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6;
          dragRef.current=null;
        }
      }}
      onPointerCancel={() => { dragRef.current = null; suppressClick.current=true; }}
      onPointerLeave={() => { if (dragRef.current) {dragRef.current=null;suppressClick.current=true;} }}
      onClickCapture={e => {
        if (suppressClick.current && e.detail!==0 && (e.target as Element).closest('.map-svg')) {
          e.preventDefault();e.stopPropagation();suppressClick.current=false;
        }
      }}
    >
      {/* Top Overlay: Breadcrumb + Expanded Metrics */}
      <div className="map-overlay-top" ref={overlayTopRef}>
        <div className="breadcrumb-pill">
          {selectedStateCode ? (
            <>
              <button
                type="button"
                className="breadcrumb-btn"
                onClick={() => onSelectState(null)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <ArrowLeft size={13} /> India
              </button>
              <span style={{ color: 'var(--text-muted)' }}>/</span>
              <button
                type="button"
                className="breadcrumb-btn"
                style={{ color: selectedRtoCode ? 'var(--accent-ink)' : 'var(--text)' }}
                onClick={() => onSelectState(selectedStateCode)}
              >
                {selectedStateMeta?.name || selectedStateCode}
              </button>
              {selectedRtoCode && (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>/</span>
                  <span className="tabular" style={{ fontSize: 12, fontWeight: 700 }}>{selectedRtoCode}</span>
                </>
              )}
              {hoverDistrict && !selectedRtoCode && (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>·</span>
                  <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{hoverDistrict}</span>
                </>
              )}
            </>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ZoomIn size={13} style={{ color: 'var(--accent)' }} />
              <span>India · 36 States &amp; UTs</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 500 }} className="hide-sm">
                · Click any state to zoom
              </span>
            </span>
          )}
        </div>

        {!selectedStateCode && (
          <div className="metric-tabs" role="tablist" aria-label="Map metric">
            {[...QUICK_METRICS, ...EXTRA_METRICS].map(m=>(
              <button key={m} type="button" role="tab" aria-selected={metric===m}
                className={`metric-tab ${metric===m?'active':''}`} onClick={()=>onMetricChange(m)}>
                {getMetricMeta(m,ytdYear,prevYear,periodLabel).short}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Floating Zoom Controls */}
      <div className="map-zoom-controls" aria-label="Map zoom controls">
        <button type="button" onClick={() => changeZoom(0.5)} title="Zoom in" aria-label="Zoom in">
          <Plus size={14} />
        </button>
        <button type="button" onClick={() => changeZoom(-0.5)} title="Zoom out" aria-label="Zoom out">
          <Minus size={14} />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title="Reset view"
          aria-label="Reset map view"
        >
          <RotateCcw size={13} />
        </button>
      </div>

      {/* Main SVG Map */}
      {mapFailed ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8, textAlign: 'center' }}>
          <strong style={{ fontSize: 15 }}>Map boundaries unavailable</strong>
          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', maxWidth: 340 }}>
            All state rankings, search, and RTO office directories remain fully usable in the side panel.
          </span>
        </div>
      ) : topo ? (
        <svg
          className="map-svg"
          viewBox={`0 0 ${size.width} ${size.height}`}
          style={{ cursor: zoom > 1 ? 'grab' : 'default' }}
          role="img"
          aria-label="Interactive choropleth map of Indian vehicle registrations"
        >
          <g transform={`translate(${size.width / 2 + pan.x}, ${size.height / 2 + pan.y}) scale(${zoom}) translate(${-size.width / 2}, ${-size.height / 2})`}>
            {/* Level 1: All States/UTs */}
            <g>
              {topo.statesFC.features.map((f, idx) => {
                const topoName = f.properties?.st_nm || '';
                const meta = STATE_BY_TOPO_NAME.get(topoName.toLowerCase());
                const code = meta?.code;
                const isSelected = Boolean(code && code === selectedStateCode);
                const d = pathGen(f) || '';
                if (!d) return null;
                return (
                  <path
                    key={code || idx}
                    d={d}
                    data-state-code={code}
                    tabIndex={code && !selectedStateCode ? 0 : -1}
                    role={code && !selectedStateCode ? "button" : "img"}
                    aria-label={meta ? `${meta.name} (${code}): ${formatMetricVal(getStateMetricValue(states[code!], metric, timeframe))}` : topoName}
                    className={`state-path ${isSelected ? 'selected' : ''}`}
                    style={{
                      fill: selectedStateCode
                        ? isSelected
                          ? 'var(--state-fill-selected)'
                          : darkMode ? '#141a1e' : '#e6ebe9'
                        : getColor(code),
                      opacity: selectedStateCode && !isSelected ? 0.34 : 1,
                      cursor: selectedStateCode ? 'default' : undefined,
                    }}
                    onMouseMove={(e) => {
                      if (!code || selectedStateCode || dragRef.current?.moved) return;
                      setHover({ x: e.clientX, y: e.clientY, stateCode: code, name: meta?.name || topoName });
                    }}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => {
                      if (code && !selectedStateCode && !suppressClick.current) {
                        setHover(null);
                        onSelectState(code);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (code && !selectedStateCode && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onSelectState(code);
                      }
                    }}
                  />
                );
              })}
            </g>

            {/* Level 2: District borders inside selected state */}
            {selectedFeature && selectedDistricts.length > 0 && (
              <g>
                {selectedDistricts.map((df, i) => {
                  const d = pathGen(df) || '';
                  const dName = df.properties?.district || '';
                  return d ? (
                    <path
                      key={i}
                      d={d}
                      className="district-path"
                      style={{ pointerEvents: 'auto' }}
                      onMouseEnter={() => setHoverDistrict(dName)}
                      onMouseLeave={() => setHoverDistrict((p) => (p === dName ? null : p))}
                    />
                  ) : null;
                })}
              </g>
            )}

            {/* Level 2: Curated RTO pins inside zoomed state */}
            {selectedFeature &&
              stateRtoPins.map((pin) => {
                if (!pin.coords) return null;
                const pt = projection(pin.coords);
                if (!pt) return null;
                const [cx, cy] = pt;
                const isSelected = pin.code === selectedRtoCode;
                const isHovered = pin.code === hoverPin;
                const showLabel = isSelected || isHovered || stateRtoPins.length <= 3;
                const labelText = isHovered && !isSelected
                  ? `${pin.code} · ${pin.displayName.replace(/\s*(RTO Office|RTO|RTA|ARTO)$/i, '')}`
                  : pin.code;
                const pillW = Math.max(46, labelText.length * 6.4 + 12);
                return (
                  <g
                    key={pin.code}
                    className="rto-pin"
                    tabIndex={0}
                    role="button"
                    aria-label={`${pin.code} ${pin.displayName} (${pin.coordStatus} location)`}
                    transform={`translate(${cx}, ${cy}) scale(${1/Math.max(1,zoom)})`}
                    onMouseEnter={() => setHoverPin(pin.code)}
                    onMouseLeave={() => setHoverPin((prev) => (prev === pin.code ? null : prev))}
                    onClick={() => { if (!suppressClick.current) onSelectRto(pin.code); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectRto(pin.code);
                      }
                    }}
                  >
                    {(isSelected || isHovered) && (
                      <circle r={13} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.6} />
                    )}
                    <path className="pin-dot" d="M0 3 C-3 -1 -8 -5 -8 -11 A8 8 0 1 1 8 -11 C8 -5 3 -1 0 3Z"
                      fill={isSelected || isHovered ? 'var(--accent)' : pin.coordStatus === 'approximate' ? '#a16207' : '#0f766e'} stroke="#fff" strokeWidth={1.5}/>
                    <path d="M-3 -12 H3 V-7 H-3Z M-2 -14 H2" fill="none" stroke="#fff" strokeWidth={1.2}/>
                    {showLabel && (
                      <g transform="translate(10, -10)" style={{ pointerEvents: 'none' }}>
                        <rect
                          x={0}
                          y={0}
                          rx={5}
                          width={pillW}
                          height={20}
                          fill={isSelected ? 'var(--accent)' : 'var(--bg-elevated)'}
                          stroke={isSelected || isHovered ? 'var(--accent)' : 'var(--border-strong)'}
                          strokeWidth={1}
                        />
                        <text
                          x={6}
                          y={13.5}
                          fontSize={10}
                          fontWeight={700}
                          fontFamily="Lato, sans-serif"
                          fill={isSelected ? (darkMode ? '#0c1216' : '#ffffff') : 'var(--text)'}
                        >
                          {labelText}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

            {/* Subtle state code labels in India overview */}
            {!selectedStateCode &&
              topo.statesFC.features.map((f, idx) => {
                const meta = STATE_BY_TOPO_NAME.get((f.properties?.st_nm || '').toLowerCase());
                if (!meta || SMALL_UTS.includes(meta.code) || ['SK', 'NL', 'MN', 'MZ', 'TR', 'ML', 'AR'].includes(meta.code)) {
                  return null;
                }
                const c = pathGen.centroid(f);
                if (!c || Number.isNaN(c[0]) || Number.isNaN(c[1])) return null;
                const val = getStateMetricValue(states[meta.code], metric, timeframe);
                const isHigh = val !== null && val >= scaleInfo.thresholds[3];
                return (
                  <g key={`lbl-${idx}`} transform={`translate(${c[0]}, ${c[1]})`} style={{ pointerEvents: 'none' }}>
                    <text
                      textAnchor="middle"
                      y={3}
                      fontSize={9.5}
                      fontWeight={700}
                      fontFamily="Lato, sans-serif"
                      fill={isHigh ? (darkMode ? '#042422' : '#f8fafc') : darkMode ? '#dbe7ec' : '#102026'}
                      opacity={0.86}
                    >
                      {meta.code}
                    </text>
                  </g>
                );
              })}
          </g>
        </svg>
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
          Loading India boundaries…
        </div>
      )}

      {/* Bottom Overlay: Small UT Quick Select + Dynamic Legend */}
      <div className="map-overlay-bottom" ref={overlayBottomRef}>
        {/* Standalone vernacular state name + verified flag badge on zoomed map */}
        {selectedStateCode && STATE_THEMES[selectedStateCode] && (() => {
          const stTheme = STATE_THEMES[selectedStateCode];
          return (
            <div className="map-badge-row">
              <div className="map-vernacular-badge" aria-label={`${selectedStateMeta?.name || selectedStateCode} in ${stTheme.nativeLang}`}>
                {stTheme.flag && <StateFlagBadge flag={stTheme.flag} width={30} />}
                <div>
                  <div
                    style={{
                      fontFamily: stTheme.scriptFont,
                      fontStyle: 'italic',
                      fontWeight: 700,
                      fontSize: 20,
                      lineHeight: 1.28,
                      color: 'var(--accent-ink)',
                    }}
                  >
                    {stTheme.nativeName}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                    {stTheme.paletteName}
                  </div>
                </div>
            </div>
            </div>
          );
        })()}

        <details className="map-source-strip" open={window.innerWidth>960 ? true : undefined}>
          <summary>Survey of India · source &amp; date</summary>
          <div className="map-source-detail">
            <a href={BOUNDARY_SOURCE.catalogue} target="_blank" rel="noreferrer">Survey of India, Government of India</a>
            <span>ABDB archive modified {BOUNDARY_SOURCE.archiveModifiedLabel} · Retrieved {BOUNDARY_SOURCE.retrievedLabel}</span>
            <a href="./sources.html#india-map">Boundary details</a>
          </div>
        </details>
        {!selectedStateCode ? (
          <div className="ut-strip">
            <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', marginRight: 2 }}>
              Quick jump:
            </span>
            {SMALL_UTS.map((code) => (
              <button
                key={code}
                type="button"
                className={`ut-chip ${selectedStateCode === code ? 'active' : ''}`}
                onClick={() => onSelectState(code)}
                title={STATE_BY_CODE.get(code)?.name}
              >
                {code}
              </button>
            ))}
          </div>
        ) : (
          <div className="ut-strip" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
            {stateRtoPins.length > 0
              ? `${stateRtoPins.length} office map pin${stateRtoPins.length === 1 ? '' : 's'}. Amber pins are approximate. Click a pin or browse the Directory tab.`
              : 'Open the Directory tab to browse all offices in this state.'}
          </div>
        )}

        {!selectedStateCode && (
          <div className="legend-card">
            <div style={{ fontWeight: 700, color: 'var(--text)' }}>{metaInfo.title}</div>
            {metric==='perThousand'&&<a className="population-map-link" href="./sources.html#population">Census 2011 · historical denominator</a>}
            <div className="legend-ramp">
              {ramp.map((c) => (
                <span key={c} style={{ background: c }} />
              ))}
            </div>
            <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 10 }}>
              <span>{formatMetricVal(scaleInfo.min)}</span>
              <span>{formatMetricVal(scaleInfo.mid)}</span>
              <span>{formatMetricVal(scaleInfo.max)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Floating Hover Tooltip */}
      {hover && (
        <div
          className="map-tooltip"
          style={{
            left: Math.min(window.innerWidth - 230, hover.x + 14),
            top: Math.max(12, hover.y - 12),
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span className="plate-badge">{hover.stateCode}</span>
            <strong style={{ fontSize: 12.5 }}>{hover.name}</strong>
          </div>
          {hoveredState ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '2px 12px', fontSize: 11.5 }}>
              <span style={{ color: 'var(--text-muted)' }}>{metaInfo.short} · {periodLabel}</span>
              <span className="tabular" style={{ fontWeight: 800, color: 'var(--accent-ink)' }}>
                {formatMetricVal(getStateMetricValue(hoveredState, metric, timeframe))}
              </span>
              {metric !== 'total' && <>
                <span style={{ color: 'var(--text-muted)' }}>{periodLabel}</span>
                <span className="tabular" style={{ fontWeight: 700 }}>{(() => { const count = getCountForTimeframe(hoveredState, timeframe); return count === null ? 'Data unavailable' : formatCompactIN(count); })()}</span>
              </>}
              <span style={{ color: 'var(--text-muted)' }}>EV Share</span>
              <span className="tabular" style={{ color: 'var(--ev)', fontWeight: 700 }}>
                {(() => {
                  const s = getEvShare(getBreakdownForTimeframe(hoveredState.fuel, hoveredState.fuelByYear, timeframe));
                  return s !== null ? `${s.toFixed(1)}%` : 'Data unavailable';
                })()}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>2W Share</span>
              <span className="tabular">
                {(() => {
                  const s = getTwoWheelerShare(getBreakdownForTimeframe(hoveredState.vehicleClass, hoveredState.classByYear, timeframe));
                  return s !== null ? `${s.toFixed(1)}%` : 'Data unavailable';
                })()}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>Verified RTOs</span>
              <span className="tabular">{hoveredState.officesWithStats}/{hoveredState.registeringCount}</span>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Click to explore</div>
          )}
        </div>
      )}
    </div>
  );
}
