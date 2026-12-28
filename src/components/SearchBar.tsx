import { useMemo, useRef, useState } from 'react';
import { Search, X, MapPin } from 'lucide-react';
import type { RtoEntry } from '../types';
import { ALIAS_TO_STATE_CODE, STATES_META } from '../data/statesMeta';
import { CURATED_RTOS } from '../data/curatedRtos';
import { normalizeRtoInput } from '../utils/format';

interface SearchResult {
  kind: 'state' | 'rto';
  code: string;
  stateCode: string;
  title: string;
  subtitle: string;
}

interface SearchBarProps {
  rtos: RtoEntry[];
  onSelectState: (code: string) => void;
  onSelectRto: (rtoCode: string, stateCode: string) => void;
}

export function SearchBar({ rtos, onSelectState, onSelectRto }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo<SearchResult[]>(() => {
    const raw = query.trim();
    if (!raw) {
      // Helpful quick examples
      return [
        { kind: 'rto', code: 'KA-41', stateCode: 'KA', title: 'Jnanabharathi RTO Office', subtitle: 'Rajarajeshwari Nagar · 560110, 560060' },
        { kind: 'rto', code: 'MH-12', stateCode: 'MH', title: 'Pune Regional Transport Office', subtitle: 'Sangam Bridge · 411001' },
        { kind: 'rto', code: 'DL-03', stateCode: 'DL', title: 'Delhi South (Sheikh Sarai)', subtitle: 'New Delhi · 110017' },
        { kind: 'rto', code: 'TS-09', stateCode: 'TS', title: 'Khairatabad RTA, Hyderabad', subtitle: 'Central Hyderabad · 500082' },
      ];
    }

    const qLower = raw.toLowerCase();
    const qNorm = normalizeRtoInput(raw);
    const isPincode = /^\d{3,6}$/.test(raw);
    const out: { score: number; item: SearchResult }[] = [];

    // Alias expansion (e.g. OR-02 -> OD-02, TG-09 -> TS-09)
    let aliasNorm = qNorm;
    const prefix = qNorm.slice(0, 2);
    if (ALIAS_TO_STATE_CODE[prefix] && ALIAS_TO_STATE_CODE[prefix] !== prefix) {
      aliasNorm = ALIAS_TO_STATE_CODE[prefix] + qNorm.slice(2);
    }

    // Match states
    for (const st of STATES_META) {
      const nameL = st.name.toLowerCase();
      if (
        nameL.includes(qLower) ||
        st.code.toLowerCase() === qLower ||
        st.aliases.some((a) => a.toLowerCase() === qLower)
      ) {
        out.push({
          score: st.code.toLowerCase() === qLower ? 95 : nameL.startsWith(qLower) ? 80 : 60,
          item: {
            kind: 'state',
            code: st.code,
            stateCode: st.code,
            title: st.name,
            subtitle: `${st.isUT ? 'Union Territory' : 'State'} · Capital: ${st.capital}`,
          },
        });
      }
    }

    // Match curated RTOs (supports locality + pincode search!)
    const seen = new Set<string>();
    for (const cur of Object.values(CURATED_RTOS)) {
      const codeNorm = normalizeRtoInput(cur.code);
      const pinHit = isPincode && cur.pincodes.some((p) => p.startsWith(raw));
      const textHit =
        cur.displayName.toLowerCase().includes(qLower) ||
        cur.locality.toLowerCase().includes(qLower) ||
        cur.address.toLowerCase().includes(qLower);
      const codeHit = codeNorm.startsWith(qNorm) || codeNorm.startsWith(aliasNorm);
      if (pinHit || textHit || codeHit) {
        seen.add(cur.code);
        out.push({
          score: codeNorm === qNorm || codeNorm === aliasNorm ? 120 : pinHit ? 105 : codeHit ? 92 : 78,
          item: {
            kind: 'rto',
            code: cur.code,
            stateCode: cur.code.slice(0, 2),
            title: cur.displayName,
            subtitle: `${cur.locality} · Pins: ${cur.pincodes.slice(0, 3).join(', ')}`,
          },
        });
      }
    }

    // Match full Parivahan directory
    if (!isPincode) {
      for (const r of rtos) {
        if (seen.has(r.code)) continue;
        const codeNorm = normalizeRtoInput(r.code);
        const codeHit = qNorm.length >= 2 && (codeNorm.startsWith(qNorm) || codeNorm.startsWith(aliasNorm));
        const nameHit = r.name.toLowerCase().includes(qLower);
        if (codeHit || nameHit) {
          out.push({
            score: codeNorm === qNorm || codeNorm === aliasNorm ? 110 : codeHit ? 84 : 52,
            item: {
              kind: 'rto',
              code: r.code,
              stateCode: r.stateCode,
              title: r.name,
              subtitle: `${r.stateCode} · ${r.kind === 'rto' ? 'RTO / DTO' : r.kind}`,
            },
          });
        }
        if (out.length > 60) break;
      }
    }

    return out
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((x) => x.item);
  }, [query, rtos]);

  const handleSelect = (item: SearchResult) => {
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
    if (item.kind === 'state') {
      onSelectState(item.stateCode);
    } else {
      onSelectRto(item.code, item.stateCode);
    }
  };

  return (
    <div className="search-wrap">
      <Search
        size={15}
        style={{
          position: 'absolute',
          left: 11,
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--text-muted)',
          pointerEvents: 'none',
        }}
      />
      <input
        ref={inputRef}
        id="universal-search"
        type="text"
        className="search-input"
        value={query}
        placeholder="Search RTO (KA 41), area, state, or pincode (560110)…"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 160)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIdx(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((i) => Math.min(results.length - 1, i + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((i) => Math.max(0, i - 1));
          } else if (e.key === 'Enter' && results[activeIdx]) {
            e.preventDefault();
            handleSelect(results[activeIdx]);
          } else if (e.key === 'Escape') {
            setOpen(false);
            inputRef.current?.blur();
          }
        }}
      />
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: 2,
          }}
        >
          <X size={14} />
        </button>
      )}

      {open && (
        <div className="search-dropdown" role="listbox">
          {!query && (
            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 10px 6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Popular lookups
            </div>
          )}
          {results.length === 0 ? (
            <div style={{ padding: '14px 12px', fontSize: 12.5, color: 'var(--text-muted)' }}>
              No matching state, RTO code, or curated pincode found.
            </div>
          ) : (
            results.map((item, i) => (
              <button
                key={`${item.kind}-${item.code}`}
                type="button"
                role="option"
                aria-selected={i === activeIdx}
                className={`search-item ${i === activeIdx ? 'active' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(item);
                }}
                onMouseEnter={() => setActiveIdx(i)}
              >
                <span className="plate-badge">{item.code}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.subtitle}
                  </div>
                </span>
                <MapPin size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
