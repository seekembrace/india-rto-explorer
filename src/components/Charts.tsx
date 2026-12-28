import { useState } from 'react';
import type { ClassBuckets, FuelBuckets, YearPoint } from '../types';
import { formatCompactIN, formatExactIN, pct, sumBuckets } from '../utils/format';

export function FuelBreakdown({ data, label }: { data: FuelBuckets; label: string }) {
  const total = sumBuckets(data);
  const items = [
    { key: 'petrol', label: 'Petrol / Ethanol', val: data.petrol, color: 'var(--series-1, var(--petrol))' },
    { key: 'diesel', label: 'Diesel', val: data.diesel, color: 'var(--diesel)' },
    { key: 'electric', label: 'Electric (EV)', val: data.electric, color: 'var(--series-2, var(--ev))' },
    { key: 'cngLpg', label: 'CNG / LPG', val: data.cngLpg, color: 'var(--series-3, var(--cng))' },
    { key: 'hybrid', label: 'Hybrid', val: data.hybrid, color: 'var(--hybrid)' },
    { key: 'other', label: 'Other', val: data.other, color: 'var(--other)' },
  ].filter((x) => x.val > 0);

  if (!total) {
    return <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No fuel breakdown available for {label}.</div>;
  }

  return (
    <div>
      <div className="stacked-bar" aria-label={`Fuel split for ${label}`}>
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
            <span className="mono" style={{ fontWeight: 600, fontSize: 11.5 }}>
              {pct(item.val, total).toFixed(1)}%
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> · {formatCompactIN(item.val)}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClassBreakdown({ data, label }: { data: ClassBuckets; label: string }) {
  const total = sumBuckets(data);
  const items = [
    { key: 'twoWheeler', label: '2-Wheelers', val: data.twoWheeler, color: 'var(--series-1, #0f766e)' },
    { key: 'lmvCar', label: 'Cars / LMV', val: data.lmvCar, color: 'var(--series-2, #0284c7)' },
    { key: 'threeWheeler', label: '3W / E-Rickshaw', val: data.threeWheeler, color: 'var(--series-3, #d97706)' },
    { key: 'commercialHeavy', label: 'Commercial / Heavy', val: data.commercialHeavy, color: '#475569' },
    { key: 'tractorAgri', label: 'Tractor / Agri', val: data.tractorAgri, color: '#65a30d' },
    { key: 'other', label: 'Other', val: data.other, color: '#94a3b8' },
  ].filter((x) => x.val > 0);

  if (!total) {
    return <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No class breakdown available for {label}.</div>;
  }

  return (
    <div>
      <div className="stacked-bar" aria-label={`Vehicle class split for ${label}`}>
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
            <span className="mono" style={{ fontWeight: 600, fontSize: 11.5 }}>
              {pct(item.val, total).toFixed(1)}%
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> · {formatCompactIN(item.val)}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function YearlyTrendChart({ series, ytdYear }: { series: YearPoint[]; ytdYear: number }) {
  const [hovered, setHovered] = useState<YearPoint | null>(null);
  const sliced = series.slice(-11);
  if (!sliced.length) return null;

  const maxVal = Math.max(...sliced.map((p) => p.count), 1);
  const width = 400;
  const height = 112;
  const padB = 20;
  const padT = 12;
  const innerH = height - padB - padT;
  const barGap = 5;
  const barW = Math.max(10, (width - barGap * (sliced.length - 1)) / sliced.length);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 4,
          fontSize: 11.5,
          minHeight: 18,
        }}
      >
        {hovered ? (
          <>
            <span style={{ fontWeight: 700 }}>
              {hovered.year} {hovered.year === ytdYear ? '(YTD)' : ''}
            </span>
            <span className="mono" style={{ color: 'var(--accent-ink)', fontWeight: 700 }}>
              {formatExactIN(hovered.count)} vehicles
            </span>
          </>
        ) : (
          <>
            <span style={{ color: 'var(--text-muted)' }}>Hover any bar for exact annual count</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {sliced[0].year}–{sliced[sliced.length - 1].year}
            </span>
          </>
        )}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {sliced.map((pt, i) => {
          const x = i * (barW + barGap);
          const h = Math.max(3, (pt.count / maxVal) * innerH);
          const y = padT + innerH - h;
          const isYtd = pt.year === ytdYear;
          const isHot = hovered?.year === pt.year;
          return (
            <g
              key={pt.year}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHovered(pt)}
              onMouseLeave={() => setHovered(null)}
            >
              <rect
                x={x}
                y={0}
                width={barW}
                height={height}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={3}
                fill={
                  isHot
                    ? 'var(--accent-hover)'
                    : isYtd
                      ? 'var(--accent)'
                      : 'var(--border-strong)'
                }
                opacity={isHot ? 1 : isYtd ? 0.94 : 0.85}
                stroke={isYtd ? 'var(--accent)' : 'none'}
                strokeDasharray={isYtd ? '2,2' : undefined}
              />
              <text
                x={x + barW / 2}
                y={height - 4}
                textAnchor="middle"
                fontSize={9}
                fontFamily="Lato, sans-serif"
                fill={isHot || isYtd ? 'var(--text)' : 'var(--text-muted)'}
                fontWeight={isHot || isYtd ? 700 : 500}
              >
                {String(pt.year).slice(-2)}
                {isYtd ? '*' : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
