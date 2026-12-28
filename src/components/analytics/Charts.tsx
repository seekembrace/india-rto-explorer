import { useState } from 'react';
import { BarChart3, Download, TrendingUp, Table2 } from 'lucide-react';
import type { ClassBuckets, FuelBuckets, YearPoint } from '../../types';
import { downloadCsv, pct, sumBuckets } from '../../utils/calculations';
import { formatCompactIN, formatExactIN } from '../../utils/format';

export function FuelDistribution({
  data,
  periodLabel,
}: {
  data: FuelBuckets | null | undefined;
  periodLabel: string;
}) {
  if (!data) {
    return (
      <div className="empty-state">
        Data unavailable for <strong>{periodLabel}</strong>.
      </div>
    );
  }
  const total = sumBuckets(data);
  if (total <= 0) {
    return (
      <div className="empty-state">
        Data unavailable for <strong>{periodLabel}</strong>.
      </div>
    );
  }

  const items = [
    { key: 'petrol', label: 'Petrol / Ethanol', val: data.petrol, color: 'var(--series-1, var(--petrol))' },
    { key: 'diesel', label: 'Diesel', val: data.diesel, color: 'var(--diesel)' },
    { key: 'electric', label: 'Electric (EV)', val: data.electric, color: 'var(--series-2, var(--ev))' },
    { key: 'cngLpg', label: 'CNG / LPG', val: data.cngLpg, color: 'var(--series-3, var(--cng))' },
    { key: 'hybrid', label: 'Hybrid', val: data.hybrid, color: 'var(--hybrid)' },
    { key: 'other', label: 'Other', val: data.other, color: 'var(--other)' },
  ].filter((x) => x.val > 0);

  return (
    <div>
      <div className="stacked-bar" role="img" aria-label={`Fuel distribution for ${periodLabel}`}>
        {items.map((item) => (
          <div
            key={item.key}
            title={`${item.label}: ${formatExactIN(item.val)} (${pct(item.val, total).toFixed(1)}%)`}
            style={{ width: `${Math.max(1.2, pct(item.val, total))}%`, background: item.color }}
          />
        ))}
      </div>
      <div className="legend-grid">
        {items.map((item) => (
          <div key={item.key} className="legend-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
              <span className="legend-dot" style={{ background: item.color }} />
              {item.label}
            </span>
            <span className="tabular" style={{ fontWeight: 700, fontSize: 11.5 }}>
              {pct(item.val, total).toFixed(1)}%
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> · {formatCompactIN(item.val)}</span>
            </span>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 6 }}>
        Total in {periodLabel}: <strong className="tabular">{formatExactIN(total)}</strong>
      </div>
    </div>
  );
}

export function VehicleDistribution({
  data,
  periodLabel,
}: {
  data: ClassBuckets | null | undefined;
  periodLabel: string;
}) {
  if (!data) {
    return (
      <div className="empty-state">
        Data unavailable for <strong>{periodLabel}</strong>.
      </div>
    );
  }
  const total = sumBuckets(data);
  if (total <= 0) {
    return (
      <div className="empty-state">
        Data unavailable for <strong>{periodLabel}</strong>.
      </div>
    );
  }

  const items = [
    { key: 'twoWheeler', label: '2-Wheelers', val: data.twoWheeler, color: 'var(--series-1, #0f766e)' },
    { key: 'lmvCar', label: 'Cars / LMV', val: data.lmvCar, color: 'var(--series-2, #0284c7)' },
    { key: 'threeWheeler', label: '3W / E-Rickshaw', val: data.threeWheeler, color: 'var(--series-3, #d97706)' },
    { key: 'commercialHeavy', label: 'Commercial / Heavy', val: data.commercialHeavy, color: '#475569' },
    { key: 'tractorAgri', label: 'Tractor / Agri', val: data.tractorAgri, color: '#65a30d' },
    { key: 'other', label: 'Other', val: data.other, color: '#94a3b8' },
  ].filter((x) => x.val > 0);

  return (
    <div>
      <div className="stacked-bar" role="img" aria-label={`Vehicle class distribution for ${periodLabel}`}>
        {items.map((item) => (
          <div
            key={item.key}
            title={`${item.label}: ${formatExactIN(item.val)} (${pct(item.val, total).toFixed(1)}%)`}
            style={{ width: `${Math.max(1.2, pct(item.val, total))}%`, background: item.color }}
          />
        ))}
      </div>
      <div className="legend-grid">
        {items.map((item) => (
          <div key={item.key} className="legend-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
              <span className="legend-dot" style={{ background: item.color }} />
              {item.label}
            </span>
            <span className="tabular" style={{ fontWeight: 700, fontSize: 11.5 }}>
              {pct(item.val, total).toFixed(1)}%
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> · {formatCompactIN(item.val)}</span>
            </span>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 6 }}>
        Total in {periodLabel}: <strong className="tabular">{formatExactIN(total)}</strong>
      </div>
    </div>
  );
}

export function RegistrationTrend({
  series,
  ytdYear,
  scopeCode,
  fetchedAt,
}: {
  fetchedAt: string;
  series: YearPoint[];
  ytdYear: number;
  scopeCode: string;
}) {
  const [mode, setMode] = useState<'bar' | 'line'>('bar');
  const [showTable, setShowTable] = useState(false);
  const [range, setRange] = useState<6 | 11 | 20>(11);
  const [hovered, setHovered] = useState<YearPoint | null>(null);

  const sliced = series.slice(-range);
  if (!sliced.length) {
    return <div className="empty-state">Annual series unavailable for this location.</div>;
  }

  const maxVal = Math.max(...sliced.map((p) => p.count), 1);
  const width = 420;
  const height = 128;
  const padL = 8;
  const padR = 8;
  const padB = 22;
  const padT = 14;
  const innerW = width - padL - padR;
  const innerH = height - padB - padT;
  const gap = sliced.length > 12 ? 3 : 5;
  const barW = Math.max(8, (innerW - gap * (sliced.length - 1)) / sliced.length);

  const prevOf = (yr: number): number | null => {
    const idx = series.findIndex((p) => p.year === yr);
    if (idx <= 0) return null;
    return series[idx - 1].count;
  };

  const linePoints = sliced.map((pt, i) => {
    const x = padL + i * (barW + gap) + barW / 2;
    const y = padT + innerH - (pt.count / maxVal) * innerH;
    return { x, y, pt };
  });

  const handleCsv = () => {
    downloadCsv(
      `vahan-${scopeCode.toLowerCase()}-annual-registrations.csv`,
      ['Year', 'Status', 'Registrations', 'YoY_Change_Completed_Years'],
      series.map((p) => {
        const isYtd = p.year === ytdYear;
        const prev = prevOf(p.year);
        const yoy = !isYtd && prev && prev > 0 ? `${(((p.count - prev) / prev) * 100).toFixed(1)}%` : '';
        return [p.year, isYtd ? 'YTD (incomplete)' : 'Completed', p.count, yoy];
      }),
      series.map(() => fetchedAt),
    );
  };

  const hoveredPrev = hovered ? prevOf(hovered.year) : null;
  const hoveredYoy =
    hovered && hovered.year !== ytdYear && hoveredPrev && hoveredPrev > 0
      ? ((hovered.count - hoveredPrev) / hoveredPrev) * 100
      : null;

  return (
    <div>
      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
        <div className="seg-control">
          <button type="button" className={`seg-btn ${mode === 'bar' ? 'active' : ''}`} onClick={() => setMode('bar')} title="Bar chart" aria-label="Bar chart">
            <BarChart3 size={12} />
          </button>
          <button type="button" className={`seg-btn ${mode === 'line' ? 'active' : ''}`} onClick={() => setMode('line')} title="Line chart" aria-label="Line chart">
            <TrendingUp size={12} />
          </button>
        </div>
        <div className="seg-control">
          {([6, 11, 20] as const).map((n) => (
            <button key={n} type="button" className={`seg-btn ${range === n ? 'active' : ''}`} onClick={() => setRange(n)}>
              {n === 20 ? 'All' : `${n}Y`}
            </button>
          ))}
        </div>
        <div style={{ display: 'inline-flex', gap: 4 }}>
          <button type="button" className="icon-btn" style={{ height: 26, minWidth: 26, padding: '0 6px', fontSize: 10.5 }} onClick={() => setShowTable((t) => !t)} title="Toggle data table">
            <Table2 size={12} /> Table
          </button>
          <button type="button" className="icon-btn" style={{ height: 26, minWidth: 26, padding: '0 6px', fontSize: 10.5 }} onClick={handleCsv} title="Download CSV">
            <Download size={12} /> CSV
          </button>
        </div>
      </div>

      {/* Hover readout */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4, minHeight: 18, gap: 8 }}>
        {hovered ? (
          <>
            <strong>
              {hovered.year} {hovered.year === ytdYear ? '(YTD, incomplete)' : ''}
            </strong>
            <span className="tabular" style={{ color: 'var(--accent-ink)', fontWeight: 700 }}>
              {formatExactIN(hovered.count)}
              {hoveredYoy !== null && (
                <span style={{ color: hoveredYoy >= 0 ? 'var(--ev)' : '#dc2626', marginLeft: 6, fontWeight: 600 }}>
                  ({hoveredYoy >= 0 ? '+' : ''}{hoveredYoy.toFixed(1)}% YoY)
                </span>
              )}
            </span>
          </>
        ) : (
          <>
            <span style={{ color: 'var(--text-muted)' }}>Hover any year for exact count (* = incomplete YTD)</span>
            <span className="tabular" style={{ color: 'var(--text-muted)' }}>
              {sliced[0].year} to {sliced[sliced.length - 1].year}
            </span>
          </>
        )}
      </div>

      {/* SVG Chart */}
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`Annual vehicle registrations for ${scopeCode}`}>
        {mode === 'bar' ? (
          sliced.map((pt, i) => {
            const x = padL + i * (barW + gap);
            const h = Math.max(3, (pt.count / maxVal) * innerH);
            const y = padT + innerH - h;
            const isYtd = pt.year === ytdYear;
            const isHot = hovered?.year === pt.year;
            return (
              <g key={pt.year} style={{ cursor: 'pointer' }} onMouseEnter={() => setHovered(pt)} onMouseLeave={() => setHovered(null)}>
                <rect x={x} y={0} width={barW} height={height} fill="transparent" />
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  rx={3}
                  fill={isHot ? 'var(--accent-hover)' : isYtd ? 'var(--accent)' : 'var(--border-strong)'}
                  stroke={isYtd ? 'var(--accent)' : 'none'}
                  strokeDasharray={isYtd ? '2,2' : undefined}
                />
                <text
                  x={x + barW / 2}
                  y={height - 5}
                  textAnchor="middle"
                  fontSize={sliced.length > 12 ? 8 : 9}
                  fontFamily="Lato, sans-serif"
                  fill={isHot || isYtd ? 'var(--text)' : 'var(--text-muted)'}
                  fontWeight={isHot || isYtd ? 700 : 400}
                >
                  {String(pt.year).slice(-2)}{isYtd ? '*' : ''}
                </text>
              </g>
            );
          })
        ) : (
          <g>
            <polyline
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2.2}
              strokeLinejoin="round"
              points={linePoints.map((p) => `${p.x},${p.y}`).join(' ')}
            />
            {linePoints.map(({ x, y, pt }) => {
              const isYtd = pt.year === ytdYear;
              const isHot = hovered?.year === pt.year;
              return (
                <g key={pt.year} style={{ cursor: 'pointer' }} onMouseEnter={() => setHovered(pt)} onMouseLeave={() => setHovered(null)}>
                  <circle cx={x} cy={y} r={10} fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={isHot ? 5 : 3.5}
                    fill={isYtd ? 'var(--bg-elevated)' : 'var(--accent)'}
                    stroke="var(--accent)"
                    strokeWidth={2}
                  />
                  <text
                    x={x}
                    y={height - 5}
                    textAnchor="middle"
                    fontSize={sliced.length > 12 ? 8 : 9}
                    fontFamily="Lato, sans-serif"
                    fill={isHot || isYtd ? 'var(--text)' : 'var(--text-muted)'}
                    fontWeight={isHot || isYtd ? 700 : 400}
                  >
                    {String(pt.year).slice(-2)}{isYtd ? '*' : ''}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {showTable && (
        <div className="data-table-wrap" style={{ marginTop: 10 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Year</th>
                <th style={{ textAlign: 'right' }}>Count</th>
                <th style={{ textAlign: 'right' }}>YoY</th>
              </tr>
            </thead>
            <tbody>
              {[...sliced].reverse().map((p) => {
                const isYtd = p.year === ytdYear;
                const prev = prevOf(p.year);
                const yoy = !isYtd && prev && prev > 0 ? ((p.count - prev) / prev) * 100 : null;
                return (
                  <tr key={p.year}>
                    <td className="tabular">{p.year}{isYtd ? ' (YTD)' : ''}</td>
                    <td className="tabular" style={{ textAlign: 'right', fontWeight: 700 }}>{formatExactIN(p.count)}</td>
                    <td className="tabular" style={{ textAlign: 'right', color: yoy === null ? 'var(--text-muted)' : yoy >= 0 ? 'var(--ev)' : '#dc2626' }}>
                      {isYtd ? 'Partial' : yoy === null ? 'n/a' : `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}%`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
