import { useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { ArrowLeft, ZoomIn } from 'lucide-react';
import type { MapMetric, StateSnapshot } from '../types';
import { STATE_BY_TOPO_NAME, SMALL_UTS, STATE_BY_CODE } from '../data/statesMeta';
import { STATE_THEMES } from '../data/stateThemes';
import { CURATED_RTOS } from '../data/curatedRtos';
import { StateFlagBadge } from './StateFlagBadge';
import { formatCompactIN, getEvShare, getStateMetricValue, getTwoWheelerShare } from '../utils/format';

interface StateProps {
  st_nm?: string;
  st_code?: string;
}

interface DistrictProps {
  district?: string;
  st_nm?: string;
}

interface IndiaMapProps {
  states: Record<string, StateSnapshot>;
  selectedStateCode: string | null;
  selectedRtoCode: string | null;
  metric: MapMetric;
  darkMode: boolean;
  onMetricChange: (m: MapMetric) => void;
  onSelectState: (stateCode: string | null) => void;
  onSelectRto: (rtoCode: string) => void;
}

const LIGHT_RAMP = ['#d7ece8', '#a8d8d0', '#70bfb4', '#389f93', '#157d73', '#0a534c'];
const DARK_RAMP = ['#173036', '#184b4d', '#196966', '#1f8a82', '#28b3a4', '#5eead4'];

const METRIC_LABELS: Record<MapMetric, { short: string; title: string }> = {
  total: { short: 'Active', title: 'Total Active Vehicles' },
  ytd: { short: '2026 YTD', title: '2026 Registrations (YTD)' },
  evShare: { short: 'EV %', title: 'Electric Share (2026)' },
  twoWheelerShare: { short: '2W %', title: 'Two-Wheeler Share (2026)' },
};

function formatMetricVal(val: number, metric: MapMetric): string {
  if (metric === 'evShare' || metric === 'twoWheelerShare') return `${val.toFixed(1)}%`;
  return formatCompactIN(val);
}

export function IndiaMap({
  states,
  selectedStateCode,
  selectedRtoCode,
  metric,
  darkMode,
  onMetricChange,
  onSelectState,
  onSelectRto,
}: IndiaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 720, height: 620 });
  const [topo, setTopo] = useState<{
    statesFC: FeatureCollection<Geometry, StateProps>;
    districtsFC: FeatureCollection<Geometry, DistrictProps>;
  } | null>(null);
  const [hover, setHover] = useState<{
    x: number;
    y: number;
    stateCode: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('./data/india.topojson')
      .then((r) => r.json())
      .then((json: Topology<{ states: GeometryCollection<StateProps>; districts: GeometryCollection<DistrictProps> }>) => {
        if (!active) return;
        const statesFC = feature(json, json.objects.states) as FeatureCollection<Geometry, StateProps>;
        const districtsFC = feature(json, json.objects.districts) as FeatureCollection<Geometry, DistrictProps>;
        setTopo({ statesFC, districtsFC });
      })
      .catch((err) => console.error('TopoJSON load failed:', err));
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
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ramp = darkMode ? DARK_RAMP : LIGHT_RAMP;

  const scaleInfo = useMemo(() => {
    const vals = Object.values(states)
      .map((s) => getStateMetricValue(s, metric))
      .filter((v) => v > 0)
      .sort((a, b) => a - b);
    if (!vals.length) {
      return { thresholds: [0, 0, 0, 0, 0], min: 0, max: 0 };
    }
    const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor(p * (vals.length - 1)))];
    return {
      thresholds: [q(0.18), q(0.36), q(0.54), q(0.72), q(0.88)],
      min: vals[0],
      max: vals[vals.length - 1],
    };
  }, [states, metric]);

  const getColor = (stateCode: string | undefined) => {
    if (!stateCode || !states[stateCode]) return 'var(--map-empty)';
    const val = getStateMetricValue(states[stateCode], metric);
    if (val <= 0) return 'var(--map-empty)';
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
    const padTop = isCompact ? (selectedFeature ? 54 : 90) : selectedFeature ? 78 : 66;
    const padBot = isCompact ? (selectedFeature ? 20 : 58) : selectedFeature ? 68 : 74;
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
  }, [topo, selectedFeature, size]);

  const [hoverPin, setHoverPin] = useState<string | null>(null);
  const stateRtoPins = useMemo(() => {
    if (!selectedStateCode) return [];
    const list = Object.values(CURATED_RTOS).filter((r) => r.code.startsWith(`${selectedStateCode}-`));
    // Draw selected and hovered pins last so they sit cleanly on top
    return list.sort((a, b) => {
      const aTop = a.code === hoverPin ? 2 : a.code === selectedRtoCode ? 1 : 0;
      const bTop = b.code === hoverPin ? 2 : b.code === selectedRtoCode ? 1 : 0;
      return aTop - bTop;
    });
  }, [selectedStateCode, selectedRtoCode, hoverPin]);

  const hoveredState = hover ? states[hover.stateCode] : undefined;
  const selectedStateMeta = selectedStateCode ? STATE_BY_CODE.get(selectedStateCode) : undefined;

  return (
    <div ref={containerRef} className="map-stage">
      {/* Top Overlay: Breadcrumb + Metric Switcher */}
      <div className="map-overlay-top">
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
                  <span className="mono" style={{ fontSize: 12 }}>
                    {selectedRtoCode}
                  </span>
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
            {(Object.keys(METRIC_LABELS) as MapMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={metric === m}
                className={`metric-tab ${metric === m ? 'active' : ''}`}
                onClick={() => onMetricChange(m)}
              >
                {METRIC_LABELS[m].short}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main SVG Map */}
      {topo ? (
        <svg
          className="map-svg"
          viewBox={`0 0 ${size.width} ${size.height}`}
          role="img"
          aria-label="Interactive choropleth map of Indian vehicle registrations"
        >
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
                  className={`state-path ${isSelected ? 'selected' : ''}`}
                  style={{
                    fill: selectedStateCode
                      ? isSelected
                        ? 'var(--state-fill-selected)'
                        : darkMode ? '#141a1e' : '#e6ebe9'
                      : getColor(code),
                    opacity: selectedStateCode && !isSelected ? 0.34 : 1,
                  }}
                  onMouseMove={(e) => {
                    if (!code) return;
                    setHover({
                      x: e.clientX,
                      y: e.clientY,
                      stateCode: code,
                      name: meta?.name || topoName,
                    });
                  }}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => {
                    if (code) {
                      setHover(null);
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
                return d ? <path key={i} d={d} className="district-path" /> : null;
              })}
            </g>
          )}

          {/* Level 2: Curated RTO pins inside zoomed state (collision-free labels) */}
          {selectedFeature &&
            stateRtoPins.map((pin) => {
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
                  transform={`translate(${cx}, ${cy})`}
                  onMouseEnter={() => setHoverPin(pin.code)}
                  onMouseLeave={() => setHoverPin((prev) => (prev === pin.code ? null : prev))}
                  onClick={() => onSelectRto(pin.code)}
                >
                  {(isSelected || isHovered) && (
                    <circle
                      r={13}
                      fill="var(--accent-soft)"
                      stroke="var(--accent)"
                      strokeWidth={1.6}
                    />
                  )}
                  <circle
                    className="pin-dot"
                    r={isSelected ? 6.5 : isHovered ? 6 : 4.6}
                    fill={isSelected || isHovered ? 'var(--accent)' : darkMode ? '#f8fafc' : '#102026'}
                    stroke={darkMode ? '#0c1216' : '#ffffff'}
                    strokeWidth={1.7}
                  />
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

          {/* Subtle state code labels in India overview for largest states */}
          {!selectedStateCode &&
            topo.statesFC.features.map((f, idx) => {
              const meta = STATE_BY_TOPO_NAME.get((f.properties?.st_nm || '').toLowerCase());
              if (!meta || SMALL_UTS.includes(meta.code) || ['SK', 'NL', 'MN', 'MZ', 'TR', 'ML', 'AR'].includes(meta.code)) {
                return null;
              }
              const c = pathGen.centroid(f);
              if (!c || Number.isNaN(c[0]) || Number.isNaN(c[1])) return null;
              const st = states[meta.code];
              const val = getStateMetricValue(st, metric);
              const isHigh = val >= scaleInfo.thresholds[3];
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
        </svg>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontSize: 13,
          }}
        >
          Loading India boundaries…
        </div>
      )}

      {/* Standalone vernacular state name + verified flag badge on zoomed map */}
      {selectedStateCode && STATE_THEMES[selectedStateCode] && (() => {
        const stTheme = STATE_THEMES[selectedStateCode];
        return (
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
        );
      })()}

      {/* Bottom Overlay: Small UT Quick Select + Choropleth Legend */}
      <div className="map-overlay-bottom">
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
              ? `${stateRtoPins.length} mapped RTO pin${stateRtoPins.length === 1 ? '' : 's'}. Click a pin or choose any office from the list.`
              : 'Select any RTO office from the directory panel to view Google Maps location'}
          </div>
        )}

        {!selectedStateCode && (
          <div className="legend-card">
            <div style={{ fontWeight: 700, color: 'var(--text)' }}>{METRIC_LABELS[metric].title}</div>
            <div className="legend-ramp">
              {ramp.map((c) => (
                <span key={c} style={{ background: c }} />
              ))}
            </div>
            <div
              className="mono"
              style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 10 }}
            >
              <span>{formatMetricVal(scaleInfo.min, metric)}</span>
              <span>{formatMetricVal(scaleInfo.max, metric)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Floating Hover Tooltip */}
      {hover && (
        <div
          className="map-tooltip"
          style={{
            left: Math.min(window.innerWidth - 220, hover.x + 14),
            top: Math.max(12, hover.y - 12),
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span className="plate-badge">{hover.stateCode}</span>
            <strong style={{ fontSize: 12.5 }}>{hover.name}</strong>
          </div>
          {hoveredState ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '2px 12px', fontSize: 11.5 }}>
              <span style={{ color: 'var(--text-muted)' }}>Active Total</span>
              <span className="mono" style={{ fontWeight: 700 }}>{formatCompactIN(hoveredState.totalActive)}</span>
              <span style={{ color: 'var(--text-muted)' }}>{hoveredState.ytdYear} YTD</span>
              <span className="mono">{formatCompactIN(hoveredState.ytdCount)}</span>
              <span style={{ color: 'var(--text-muted)' }}>EV Share</span>
              <span className="mono" style={{ color: 'var(--ev)', fontWeight: 600 }}>
                {getEvShare(hoveredState.fuel.ytd).toFixed(1)}%
              </span>
              <span style={{ color: 'var(--text-muted)' }}>2W Share</span>
              <span className="mono">{getTwoWheelerShare(hoveredState.vehicleClass.ytd).toFixed(1)}%</span>
              <span style={{ color: 'var(--text-muted)' }}>RTO Offices</span>
              <span className="mono">{hoveredState.officeCount}</span>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Click to explore</div>
          )}
        </div>
      )}
    </div>
  );
}
