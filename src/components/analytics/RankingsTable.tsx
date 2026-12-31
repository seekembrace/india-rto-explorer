import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download } from 'lucide-react';
import type { StateRecord, Timeframe } from '../../types';
import { STATE_BY_CODE } from '../../data/statesMeta';
import {
  downloadCsv,
  getBreakdownForTimeframe,
  getCountForTimeframe,
  getEvShare,
  getTimeframeLabel,
  getTwoWheelerShare,
} from '../../utils/calculations';
import { formatCompactIN, formatExactIN } from '../../utils/format';

type SortKey = 'name' | 'totalActive' | 'periodCount' | 'evShare' | 'twoWShare' | 'perOffice';
type Region = 'All' | 'North' | 'South' | 'East' | 'West' | 'Central' | 'Northeast' | 'UT';

const STATE_REGION: Record<string, Region> = {
  JK: 'UT', LA: 'UT', CH: 'UT', DL: 'UT', PY: 'UT', DD: 'UT', LD: 'UT', AN: 'UT',
  PB: 'North', HR: 'North', HP: 'North', UK: 'North', UP: 'North', RJ: 'North',
  KA: 'South', KL: 'South', TN: 'South', TS: 'South', AP: 'South',
  WB: 'East', BR: 'East', JH: 'East', OD: 'East',
  MH: 'West', GJ: 'West', GA: 'West',
  MP: 'Central', CG: 'Central',
  AS: 'Northeast', AR: 'Northeast', ML: 'Northeast', MN: 'Northeast', MZ: 'Northeast', NL: 'Northeast', TR: 'Northeast', SK: 'Northeast',
};

interface RankingsTableProps {
  states: Record<string, StateRecord>;
  timeframe: Timeframe;
  ytdYear: number;
  prevYear: number;
  fiveYearRange: [number, number];
  onSelectState: (code: string) => void;
}

export function RankingsTable({
  states,
  timeframe,
  ytdYear,
  prevYear,
  fiveYearRange,
  onSelectState,
}: RankingsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('periodCount');
  const [desc, setDesc] = useState(true);
  const [region, setRegion] = useState<Region>('All');

  const periodLabel = getTimeframeLabel(timeframe, ytdYear, prevYear, fiveYearRange);

  const rows = useMemo(() => {
    const list = Object.values(states)
      .filter((st) => {
        if (region === 'All') return true;
        if (region === 'UT') return STATE_BY_CODE.get(st.code)?.isUT === true;
        return STATE_REGION[st.code] === region;
      })
      .map((st) => {
        const fuel = getBreakdownForTimeframe(st.fuel, st.fuelByYear, timeframe);
        const cls = getBreakdownForTimeframe(st.vehicleClass, st.classByYear, timeframe);
        return {
          code: st.code,
          name: st.name,
          totalActive: st.totalActive,
          periodCount: getCountForTimeframe(st, timeframe),
          evShare: getEvShare(fuel),
          twoWShare: getTwoWheelerShare(cls),
          perOffice: st.registeringCount > 0 ? Math.round(st.totalActive / st.registeringCount) : 0,
          stale: st.status === 'stale',
        };
      });

    list.sort((a, b) => {
      const av = a[sortKey] ?? -1;
      const bv = b[sortKey] ?? -1;
      if (typeof av === 'string' && typeof bv === 'string') {
        return desc ? bv.localeCompare(av) : av.localeCompare(bv);
      }
      return desc ? Number(bv) - Number(av) : Number(av) - Number(bv);
    });
    return list;
  }, [states, timeframe, region, sortKey, desc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setDesc((d) => !d);
    else {
      setSortKey(key);
      setDesc(key !== 'name');
    }
  };

  const SortIcon = ({ col }: { col: SortKey }) =>
    sortKey === col ? (desc ? <ArrowDown size={11} /> : <ArrowUp size={11} />) : null;

  const handleExport = () => {
    downloadCsv(
      `vahan-state-rankings-${timeframe.replace(':', '-')}.csv`,
      ['Rank', 'Code', 'State', 'Total_Active', periodLabel, 'EV_Share_Pct', 'TwoWheeler_Share_Pct', 'Vehicles_Per_Office'],
      rows.map((r, i) => [
        i + 1,
        r.code,
        r.name,
        r.totalActive,
        r.periodCount,
        r.evShare !== null ? r.evShare.toFixed(2) : '',
        r.twoWShare !== null ? r.twoWShare.toFixed(2) : '',
        r.perOffice,
      ]),
      rows.map(r => states[r.code].fetchedAt),
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          All {rows.length} states/UTs · Period: <strong>{periodLabel}</strong>
        </div>
        <button type="button" className="icon-btn" style={{ height: 28, fontSize: 11, padding: '0 9px' }} onClick={handleExport}>
          <Download size={12} /> Export CSV
        </button>
      </div>

      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {(['All', 'North', 'South', 'East', 'West', 'Central', 'Northeast', 'UT'] as Region[]).map((r) => (
          <button
            key={r}
            type="button"
            className={`ut-chip ${region === r ? 'active' : ''}`}
            onClick={() => setRegion(r)}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="mobile-rankings">
        <label>Rank by <select aria-label="Rank by" value={sortKey} onChange={e=>{setSortKey(e.target.value as SortKey);setDesc(true);}}>
          <option value="periodCount">Selected period</option><option value="totalActive">Active fleet</option>
          <option value="evShare">EV share</option><option value="twoWShare">2-wheeler share</option><option value="perOffice">Active vehicles per office</option><option value="name">State name</option>
        </select></label>
        {rows.map((r,idx)=>{
          const key=sortKey==='name'?'periodCount':sortKey;
          const value=r[key];
          const max=Math.max(1,...rows.map(x=>x[key]??0));
          const formatted=value===null?'Data unavailable':key==='evShare'||key==='twoWShare'?`${value.toFixed(1)}%`:formatCompactIN(value);
          return <button className="mobile-rank-row" key={r.code} onClick={()=>onSelectState(r.code)}>
            <span><span className="plate-badge">{r.code}</span> {r.name}</span><strong>{formatted}</strong>
            <span className="rank-track" aria-hidden="true"><span style={{width:`${value===null?0:value/max*100}%`}}/></span>
          </button>;
        })}
      </div>
      <div className="data-table-wrap desktop-rankings">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 28 }}>#</th>
              <th>
                <button type="button" className="th-btn" onClick={() => toggleSort('name')}>
                  State <SortIcon col="name" />
                </button>
              </th>
              <th style={{ textAlign: 'right' }}>
                <button type="button" className="th-btn" onClick={() => toggleSort('totalActive')}>
                  Active <SortIcon col="totalActive" />
                </button>
              </th>
              <th style={{ textAlign: 'right' }}>
                <button type="button" className="th-btn" onClick={() => toggleSort('periodCount')}>
                  Period <SortIcon col="periodCount" />
                </button>
              </th>
              <th style={{ textAlign: 'right' }}>
                <button type="button" className="th-btn" onClick={() => toggleSort('evShare')}>
                  EV % <SortIcon col="evShare" />
                </button>
              </th>
              <th style={{ textAlign: 'right' }}>
                <button type="button" className="th-btn" onClick={() => toggleSort('twoWShare')}>
                  2W % <SortIcon col="twoWShare" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.code} className="clickable-row" onClick={() => onSelectState(r.code)}>
                <td className="tabular" style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="plate-badge" style={{ fontSize: 10 }}>{r.code}</span>
                    <span style={{ fontWeight: 700, fontSize: 12 }}>{r.name}</span>
                  </span>
                </td>
                <td className="tabular" style={{ textAlign: 'right', fontWeight: 700 }} title={formatExactIN(r.totalActive)}>
                  {formatCompactIN(r.totalActive)}
                </td>
                <td className="tabular" style={{ textAlign: 'right' }} title={r.periodCount === null ? "Data unavailable" : formatExactIN(r.periodCount)}>
                  {r.periodCount === null ? "Data unavailable" : formatCompactIN(r.periodCount)}
                </td>
                <td className="tabular" style={{ textAlign: 'right', color: 'var(--ev)', fontWeight: 700 }}>
                  {r.evShare !== null ? `${r.evShare.toFixed(1)}%` : 'n/a'}
                </td>
                <td className="tabular" style={{ textAlign: 'right' }}>
                  {r.twoWShare !== null ? `${r.twoWShare.toFixed(1)}%` : 'n/a'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
