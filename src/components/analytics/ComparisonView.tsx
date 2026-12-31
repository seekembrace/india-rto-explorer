import { useEffect, useState } from 'react';
import { Plus, X, Download } from 'lucide-react';
import type { RtoDetailPayload, RtoDirectoryEntry, StateRecord, Timeframe } from '../../types';
import {
  downloadCsv,
  getBreakdownForTimeframe,
  getCountForTimeframe,
  getEvShare,
  getTimeframeLabel,
  getTwoWheelerShare,
} from '../../utils/calculations';
import { formatCompactIN, formatExactIN } from '../../utils/format';
import { loadRtoDetail, loadStateOffices } from '../../services/dataClient';
import { parseRtoInput } from '../../utils/rtoCodes';

interface CompareTarget {
  code: string;
  label: string;
  totalActive: number | null;
  periodCount: number | null;
  evShare: number | null;
  twoWShare: number | null;
  ytdCount: number | null;
  prevYearCount: number | null;
  fiveYearCount: number | null;
}

interface ComparisonViewProps {
  directoryTimestamp: string;
  compareCodes: string[];
  states: Record<string, StateRecord>;
  directory: RtoDirectoryEntry[];
  timeframe: Timeframe;
  ytdYear: number;
  prevYear: number;
  fiveYearRange: [number, number];
  onUpdateCompare: (codes: string[]) => void;
}

const LINE_COLORS = ['#0f766e', '#c2410c', '#1d4ed8', '#be123c', '#b45309'];

export function ComparisonView({
  directoryTimestamp,
  compareCodes,
  states,
  directory,
  timeframe,
  ytdYear,
  prevYear,
  fiveYearRange,
  onUpdateCompare,
}: ComparisonViewProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [detailsMap, setDetailsMap] = useState<Record<string, RtoDetailPayload>>({});

  useEffect(() => {
    let active = true;
    const needed = compareCodes.filter((c) => c.includes('-') && !detailsMap[c]);
    if (!needed.length) return;
    Promise.all(
      needed.map(async (code) => {
        const entry = directory.find((r) => r.officeId === code);
        if (!entry) return null;
        let det = await loadRtoDetail(code, entry.hasDetailFile);
        if (!det && entry.dataStatus === 'verified') {
          const summary = (await loadStateOffices(entry.stateCode))[code];
          if (summary) det = {...summary,hasFullBreakdown:false};
        }
        return det ? ([code, det] as const) : null;
      }),
    ).then((pairs) => {
      if (!active) return;
      const next: Record<string, RtoDetailPayload> = {};
      for (const p of pairs) {
        if (p) next[p[0]] = p[1];
      }
      if (Object.keys(next).length) {
        setDetailsMap((prev) => ({ ...prev, ...next }));
      }
    });
    return () => {
      active = false;
    };
  }, [compareCodes, directory, detailsMap]);

  const targets: CompareTarget[] = compareCodes
    .map((code): CompareTarget | null => {
      if (states[code]) {
        const st = states[code];
        const fuel = getBreakdownForTimeframe(st.fuel, st.fuelByYear, timeframe);
        const cls = getBreakdownForTimeframe(st.vehicleClass, st.classByYear, timeframe);
        return {
          code: st.code,
          label: st.name,
          totalActive: st.totalActive,
          periodCount: getCountForTimeframe(st, timeframe),
          evShare: getEvShare(fuel),
          twoWShare: getTwoWheelerShare(cls),
          ytdCount: st.ytdCount,
          prevYearCount: st.prevYearCount,
          fiveYearCount: st.fiveYearCount,
        };
      }
      const det = detailsMap[code];
      const entry = directory.find((r) => r.officeId === code);
      if (det) {
        const fuel = getBreakdownForTimeframe(det.fuel, det.fuelByYear, timeframe);
        const cls = getBreakdownForTimeframe(det.vehicleClass, det.classByYear, timeframe);
        return {
          code: det.officeId,
          label: det.name,
          totalActive: det.totalActive,
          periodCount: getCountForTimeframe(det, timeframe),
          evShare: getEvShare(fuel),
          twoWShare: getTwoWheelerShare(cls),
          ytdCount: getCountForTimeframe(det,"ytd"),
          prevYearCount: getCountForTimeframe(det,"prev"),
          fiveYearCount: getCountForTimeframe(det,"fiveYear"),
        };
      }
      if (entry) {
        return {
          code: entry.officeId,
          label: entry.totalActive !== null ? entry.name : `${entry.name} (${entry.dataStatus.replace(/_/g, ' ')})`,
          totalActive: entry.totalActive,
          periodCount: timeframe === 'active' ? entry.totalActive : null,
          evShare: null,
          twoWShare: null,
          ytdCount: null,
          prevYearCount: null,
          fiveYearCount: null,
        };
      }
      return null;
    })
    .filter((x): x is CompareTarget => x !== null);

  const handleAdd = () => {
    setError('');
    if (compareCodes.length >= 5) {
      setError('Maximum 5 locations can be compared at once.');
      return;
    }
    const raw = input.trim().toUpperCase();
    if (!raw) return;
    if (states[raw]) {
      if (!compareCodes.includes(raw)) onUpdateCompare([...compareCodes, raw]);
      setInput('');
      return;
    }
    const parsed = parseRtoInput(raw);
    if (parsed.officeId && directory.some((r) => r.officeId === parsed.officeId)) {
      if (!compareCodes.includes(parsed.officeId)) onUpdateCompare([...compareCodes, parsed.officeId]);
      setInput('');
      return;
    }
    setError('Enter a valid state code (e.g. KA, MH) or RTO code (e.g. KA-41, KA-05).');
  };

  const periodLabel = getTimeframeLabel(timeframe, ytdYear, prevYear, fiveYearRange);
  const maxPeriod = Math.max(...targets.map(t=>t.periodCount ?? 0),1);
  const baseline=targets[0];
  function shareGap(a:number|null,b:number|null) {
    if(a===null || b===null) return 'n/a';
    const delta=a-b;
    return (delta>0?'+':'')+delta.toFixed(1)+' pp';
  }

  const handleCsv = () => {
    downloadCsv(
      `vahan-comparison-${compareCodes.join('-')}.csv`,
      ['Code', 'Name', periodLabel, 'Total_Active', `${ytdYear}_YTD`, `${prevYear}`, `${fiveYearRange[0]}-${fiveYearRange[1]}`, `EV_Share_${periodLabel}`, `2W_Share_${periodLabel}`],
      targets.map((t) => [
        t.code,
        t.label,
        t.periodCount ?? 'Unavailable',
        t.totalActive ?? 'Unavailable',
        t.ytdCount ?? 'Unavailable',
        t.prevYearCount ?? 'Unavailable',
        t.fiveYearCount ?? 'Unavailable',
        t.evShare !== null ? `${t.evShare.toFixed(1)}%` : 'Unavailable',
        t.twoWShare !== null ? `${t.twoWShare.toFixed(1)}%` : 'Unavailable',
      ]),
      targets.map(t => states[t.code]?.fetchedAt ?? detailsMap[t.code]?.fetchedAt ?? `Directory snapshot ${directoryTimestamp}`),
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          type="text"
          className="search-input"
          style={{ height: 34, padding: '0 10px', fontSize: 12.5 }}
          placeholder="Add state or RTO (e.g. KA-05, MH-12, TN)…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
        />
        <button type="button" className="icon-btn" style={{ height: 34, padding: '0 10px' }} onClick={handleAdd}>
          <Plus size={14} /> Add
        </button>
      </div>
      {error && <div style={{ fontSize: 11.5, color: '#dc2626' }}>{error}</div>}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {compareCodes.map((c, idx) => (
          <span key={c} className="plate-badge compare-chip" style={{ gap: 5, padding: '3px 8px', borderColor: LINE_COLORS[idx % LINE_COLORS.length] }}>
            <span style={{ width: 7, height: 7, borderRadius: 99, background: LINE_COLORS[idx % LINE_COLORS.length] }} />
            <span className="compare-code">{c}</span>
            <button
              type="button"
              onClick={() => onUpdateCompare(compareCodes.filter((x) => x !== c))}
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--text-muted)', display: 'inline-flex' }}
              aria-label={`Remove ${c}`}
            >
              <X size={11} />
            </button>
          </span>
        ))}
        {targets.length === 0 && (
          <div className="empty-state" style={{ width: '100%' }}>
            Add 2 to 5 states or RTO codes above to compare registrations, EV share, and vehicle class mix. Try <code>KA-41</code> and <code>KA-05</code> or <code>KA</code> and <code>MH</code>.
          </div>
        )}
      </div>

      {targets.length > 0 && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Period: <strong>{periodLabel}</strong></span>
            <button type="button" className="icon-btn" style={{ height: 26, fontSize: 10.5, padding: '0 8px' }} onClick={handleCsv}>
              <Download size={11} /> CSV
            </button>
          </div>

          {/* Selected period */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {targets.map((t, idx) => (
              <div key={t.code}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 2 }}>
                  <span><strong>{t.code}</strong> · {t.label}</span>
                  <span className="tabular" style={{ fontWeight: 700 }}>{t.periodCount === null ? 'n/a' : formatCompactIN(t.periodCount)}</span>
                </div>
                <div style={{ height: 8, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${t.periodCount ? (t.periodCount / maxPeriod) * 100 : 0}%`, background: LINE_COLORS[idx % LINE_COLORS.length] }} />
                </div>
              </div>
            ))}
          </div>

          {targets.length>1 && <section className="panel-section" aria-label="Comparison gaps">
            <h2 className="section-title">Compared with {baseline.code} · {periodLabel}</h2>
            {targets.slice(1).map(t=>{
              const delta=t.periodCount===null || baseline.periodCount===null ? null : t.periodCount-baseline.periodCount;
              const relative=delta!==null && baseline.periodCount ? 100*delta/baseline.periodCount : null;
              return <div key={t.code} style={{fontSize:12,lineHeight:1.6,marginTop:8}}>
                <strong>{t.code}</strong> · {delta===null ? 'Count unavailable' : (delta>0?'+':'')+delta.toLocaleString('en-IN')+' vehicles'}
                {relative!==null && ' ('+(relative>0?'+':'')+relative.toFixed(1)+'%)'}
                <div>EV share {shareGap(t.evShare,baseline.evShare)} · 2W share {shareGap(t.twoWShare,baseline.twoWShare)}</div>
              </div>;
            })}
            <small style={{color:'var(--text-muted)'}}>pp = percentage points. Figures may have different retrieval times.</small>
          </section>}
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  {targets.map((t) => (
                    <th key={t.code} style={{ textAlign: 'right' }}>{t.code}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Total Active</td>
                  {targets.map((t) => (
                    <td key={t.code} className="tabular" style={{ textAlign: 'right', fontWeight: 700 }} title={t.totalActive === null ? 'Unavailable' : formatExactIN(t.totalActive)}>
                      {t.totalActive === null ? 'n/a' : formatCompactIN(t.totalActive)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>{periodLabel}</td>
                  {targets.map((t) => (
                    <td key={t.code} className="tabular" style={{ textAlign: 'right' }}>
                      {t.periodCount !== null ? formatCompactIN(t.periodCount) : 'n/a'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>EV Share</td>
                  {targets.map((t) => (
                    <td key={t.code} className="tabular" style={{ textAlign: 'right', color: t.evShare !== null ? 'var(--ev)' : 'var(--text-muted)', fontWeight: 700 }}>
                      {t.evShare !== null ? `${t.evShare.toFixed(1)}%` : 'n/a'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>2W Share</td>
                  {targets.map((t) => (
                    <td key={t.code} className="tabular" style={{ textAlign: 'right' }}>
                      {t.twoWShare !== null ? `${t.twoWShare.toFixed(1)}%` : 'n/a'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
