import { useMemo, useRef, useState } from 'react';
import { Clock, Info, MapPin, Search, X } from 'lucide-react';
import type { RtoDirectoryEntry } from '../../types';
import {
  getRecentSearches,
  saveRecentSearch,
  searchDirectory,
  type SearchGroup,
  type SearchItem,
} from '../../services/searchService';

const GROUP_LABELS: Record<SearchGroup, string> = {
  info: 'Guidance',
  states: 'States & UTs',
  offices: 'RTO / Registering Offices',
  localities: 'Localities & Areas',
  pincodes: 'Verified Pincodes',
};

function highlightMatch(text: string, query: string) {
  const q = query.trim();
  if (!q || q.length < 2) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="search-mark">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

interface UniversalSearchProps {
  rtos: RtoDirectoryEntry[];
  onSelectState: (code: string) => void;
  onSelectRto: (officeId: string, stateCode: string) => void;
}

export function UniversalSearch({ rtos, onSelectState, onSelectRto }: UniversalSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const recent = useMemo(() => (open && !query.trim() ? getRecentSearches() : []), [open, query]);

  const results = useMemo<SearchItem[]>(() => {
    const q = query.trim();
    if (!q) {
      return [
        { id: 'pop-ka41', group: 'offices', code: 'KA-41', stateCode: 'KA', title: 'Jnanabharathi RTO Office', subtitle: 'Rajarajeshwari Nagar · 560110, 560060', score: 1 },
        { id: 'pop-mh12', group: 'offices', code: 'MH-12', stateCode: 'MH', title: 'Pune Regional Transport Office', subtitle: 'Sangam Bridge · 411001', score: 1 },
        { id: 'pop-ga07', group: 'offices', code: 'GA-07', stateCode: 'GA', title: 'Panaji (Tiswadi) RTO', subtitle: 'Goa · Private prefix GA-01', score: 1 },
        { id: 'pop-ts09', group: 'offices', code: 'TS-09', stateCode: 'TS', title: 'Khairatabad RTA, Hyderabad', subtitle: 'Telangana · Alias TG-09', score: 1 },
      ];
    }
    return searchDirectory(q, rtos, showAll ? 40 : 12);
  }, [query, rtos, showAll]);

  const handleSelect = (item: SearchItem) => {
    if (item.group === 'info' && !item.stateCode) {
      setOpen(false);
      return;
    }
    saveRecentSearch(item);
    setOpen(false);
    setQuery('');
    setShowAll(false);
    inputRef.current?.blur();
    if (item.group === 'states' || (!item.code.includes('-') && item.stateCode)) {
      onSelectState(item.stateCode);
    } else if (item.code.includes('-')) {
      onSelectRto(item.code, item.stateCode);
    }
  };

  // Group items preserving score order of groups
  const grouped = useMemo(() => {
    const map = new Map<SearchGroup, SearchItem[]>();
    for (const item of results) {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [results]);

  return (
    <div className="search-wrap" role="combobox" aria-expanded={open} aria-haspopup="listbox">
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
        placeholder="Search RTO, plate, area, or pincode…"
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls="universal-search-listbox"
        aria-activedescendant={open && results[activeIdx] ? `opt-${results[activeIdx].id}` : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIdx(0);
          setShowAll(false);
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
            setShowAll(false);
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
        <div id="universal-search-listbox" className="search-dropdown" role="listbox">
          {!query && recent.length > 0 && (
            <div style={{ marginBottom: 4 }}>
              <div className="search-group-label">
                <Clock size={11} /> Recent searches
              </div>
              {recent.map((item) => (
                <button
                  key={`rec-${item.id}`}
                  type="button"
                  className="search-item"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                >
                  <span className="plate-badge">{item.code}</span>
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                    {item.title}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!query && <div className="search-group-label">Popular lookups</div>}

          {results.length === 0 ? (
            <div style={{ padding: '14px 12px', fontSize: 12.5, color: 'var(--text-muted)' }}>
              No matching state, RTO code, locality, or verified pincode.
            </div>
          ) : (
            grouped.map(([group, items]) => (
              <div key={group}>
                {query && <div className="search-group-label">{GROUP_LABELS[group]}</div>}
                {items.map((item) => {
                  const flatIdx = results.indexOf(item);
                  return (
                    <button
                      key={item.id}
                      id={`opt-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={flatIdx === activeIdx}
                      className={`search-item ${flatIdx === activeIdx ? 'active' : ''}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(item);
                      }}
                      onMouseEnter={() => setActiveIdx(flatIdx)}
                    >
                      <span className="plate-badge">{item.code}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {highlightMatch(item.title, query)}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.subtitle}
                        </div>
                      </span>
                      {item.group === 'info' ? (
                        <Info size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      ) : (
                        <MapPin size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}

          {query && results.length >= 12 && !showAll && (
            <button
              type="button"
              className="search-item"
              style={{ justifyContent: 'center', fontWeight: 700, color: 'var(--accent-ink)', fontSize: 12 }}
              onMouseDown={(e) => {
                e.preventDefault();
                setShowAll(true);
              }}
            >
              View all matching results
            </button>
          )}
        </div>
      )}
    </div>
  );
}
