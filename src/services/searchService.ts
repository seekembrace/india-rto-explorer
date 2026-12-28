import type { RtoDirectoryEntry } from '../types';
import { STATES_META } from '../data/statesMeta';
import { CURATED_RTOS } from '../data/curatedRtos';
import { editDistance, expandHistoricalTerms, parseRtoInput } from '../utils/rtoCodes';

export type SearchGroup = 'info' | 'states' | 'offices' | 'localities' | 'pincodes';

export interface SearchItem {
  id: string;
  group: SearchGroup;
  code: string;
  stateCode: string;
  title: string;
  subtitle: string;
  score: number;
  extractedFromPlate?: boolean;
  aliasNote?: string;
}

const RECENT_KEY = 'vahan_atlas_recent_searches';

export function getRecentSearches(): SearchItem[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(item: SearchItem): void {
  if (item.group === 'info') return;
  try {
    const existing = getRecentSearches().filter((x) => x.id !== item.id);
    const next = [{ ...item, extractedFromPlate: false }, ...existing].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function searchDirectory(
  rawQuery: string,
  rtos: RtoDirectoryEntry[],
  limit = 14,
): SearchItem[] {
  const q = String(rawQuery || '').trim();
  if (!q) return [];

  const parsed = parseRtoInput(q);
  const qLower = q.toLowerCase();
  const expanded = expandHistoricalTerms(qLower);
  const isPincode = /^\d{4,6}$/.test(q);
  const hits: SearchItem[] = [];
  const seenIds = new Set<string>();

  // 1. Bharat (BH) Series informational guidance
  if (parsed.kind === 'bh_series') {
    hits.push({
      id: 'info-bh',
      group: 'info',
      code: 'BH',
      stateCode: '',
      title: 'Bharat (BH) Series Registration',
      subtitle: 'All-India transferable series (e.g. 22 BH 1234 AA). Not tied to a single RTO; issued by eligible states on VAHAN.',
      score: 1000,
    });
    return hits;
  }

  // 2. Exact RTO code match (handles KA1 -> KA-01, KA41, KA41AB1234, OR-02, TG-09)
  if (parsed.kind === 'exact_code' && parsed.officeId) {
    const targetId = parsed.officeId;
    const exactEntry = rtos.find(
      (r) => r.officeId === targetId || r.aliases.includes(parsed.resolvedFromAlias || ''),
    );
    if (exactEntry) {
      const curated = CURATED_RTOS[exactEntry.officeId];
      seenIds.add(exactEntry.officeId);
      hits.push({
        id: `rto-${exactEntry.officeId}`,
        group: 'offices',
        code: exactEntry.officeId,
        stateCode: exactEntry.stateCode,
        title: curated?.displayName || exactEntry.name,
        subtitle: parsed.extractedFromFullPlate
          ? `Prefix identified from plate input (vehicle suffix discarded locally) · ${exactEntry.stateCode}`
          : parsed.resolvedFromAlias
            ? `Mapped from ${parsed.resolvedFromAlias} to VAHAN office ${exactEntry.officeId} · ${exactEntry.stateCode}`
            : `${curated?.locality || exactEntry.stateCode} · ${exactEntry.dataStatus === 'verified' ? 'Verified stats' : exactEntry.kind}`,
        score: 950,
        extractedFromPlate: parsed.extractedFromFullPlate,
        aliasNote: parsed.resolvedFromAlias,
      });
    } else if (parsed.stateCode && parsed.rtoNum) {
      // Check prefix matches ONLY after exact check (e.g. KA10..KA19 when KA-01 missing)
      hits.push({
        id: `unmapped-${targetId}`,
        group: 'info',
        code: targetId,
        stateCode: parsed.stateCode,
        title: `${targetId} not listed as a VAHAN office`,
        subtitle: targetId === 'WB-02' || targetId === 'WB-06'
          ? 'PVD Kolkata lists this non-transport registration series separately from two-wheelers. No prefix-specific count is confirmed.'
          : targetId === 'HP-01'
            ? 'Himachal Pradesh identifies this series for contract carriages. No unique Shimla office mapping is confirmed.'
            : 'No confirmed administrative office mapping. Search by locality or office name.',
        score: 500,
      });
    }
  }

  // 3. Pincode search (strictly verified curated pincodes)
  if (isPincode) {
    for (const cur of Object.values(CURATED_RTOS)) {
      const matchedPin = cur.pincodes.find((p) => p.startsWith(q));
      if (!matchedPin) continue;
      if (seenIds.has(cur.code)) continue;
      seenIds.add(cur.code);
      hits.push({
        id: `pin-${cur.code}`,
        group: 'pincodes',
        code: cur.code,
        stateCode: cur.code.slice(0, 2),
        title: `${cur.displayName}`,
        subtitle: `Verified pincode ${matchedPin} · ${cur.locality}`,
        score: matchedPin === q ? 900 : 750,
      });
    }
  }

  // 4. States & UTs (with historical names like Orissa / Pondicherry / Uttaranchal)
  for (const st of STATES_META) {
    const nameL = st.name.toLowerCase();
    const aliasHit = st.aliases.some((a) => a.toLowerCase() === qLower);
    const termHit = expanded.some((t) => nameL.includes(t));
    const fuzzyHit = qLower.length >= 4 && editDistance(qLower, nameL.slice(0, Math.min(nameL.length, qLower.length + 2))) <= 1;
    if (aliasHit || termHit || fuzzyHit) {
      hits.push({
        id: `st-${st.code}`,
        group: 'states',
        code: st.code,
        stateCode: st.code,
        title: st.name,
        subtitle: `${st.isUT ? 'Union Territory' : 'State'} · Capital: ${st.capital}`,
        score: aliasHit || nameL === qLower ? 880 : nameL.startsWith(qLower) ? 720 : termHit ? 610 : 420,
      });
    }
  }

  // 5. Curated localities & verified alias matches
  if (!isPincode) {
    for (const cur of Object.values(CURATED_RTOS)) {
      if (seenIds.has(cur.code)) continue;
      const hay = `${cur.displayName} ${cur.locality} ${cur.address} ${(cur.aliases || []).join(' ')}`.toLowerCase();
      const termMatch = expanded.some((t) => hay.includes(t));
      const aliasCodeMatch = (cur.aliases || []).some((a) => a.replace('-', '').toLowerCase() === qLower.replace(/[-\s]/g, ''));
      if (termMatch || aliasCodeMatch) {
        seenIds.add(cur.code);
        hits.push({
          id: `loc-${cur.code}`,
          group: 'localities',
          code: cur.code,
          stateCode: cur.code.slice(0, 2),
          title: cur.displayName,
          subtitle: `${cur.locality}${cur.aliases?.length ? ` · Also: ${cur.aliases.join(', ')}` : ''}`,
          score: aliasCodeMatch ? 860 : cur.displayName.toLowerCase().includes(qLower) ? 700 : 590,
        });
      }
    }
  }

  // 6. Full VAHAN directory text & numeric prefix search
  if (!isPincode) {
    const compactQ = q.toUpperCase().replace(/[^A-Z0-9]/g, '');
    for (const r of rtos) {
      if (seenIds.has(r.officeId)) continue;
      const compactId = r.officeId.replace('-', '');
      const nameL = r.name.toLowerCase();
      const rawL = r.rawName.toLowerCase();
      const codePrefix =
        compactQ.length >= 2 &&
        (compactId.startsWith(compactQ) || r.aliases.some((a) => a.replace('-', '').startsWith(compactQ)));
      const textHit = expanded.some((t) => t.length >= 2 && (nameL.includes(t) || rawL.includes(t)));
      const typoHit =
        !textHit &&
        !codePrefix &&
        qLower.length >= 5 &&
        nameL.split(/\s+/).some((w) => w.length >= 4 && editDistance(qLower, w) <= 1);

      if (codePrefix || textHit || typoHit) {
        seenIds.add(r.officeId);
        // Penalise numeric prefix hits when user typed exact single digit like KA1 (so KA-01 stays #1!)
        const isExact = compactId === compactQ || r.aliases.some((a) => a.replace('-', '') === compactQ);
        hits.push({
          id: `dir-${r.officeId}`,
          group: 'offices',
          code: r.officeId,
          stateCode: r.stateCode,
          title: r.name,
          subtitle: `${r.stateCode} · ${r.kind}${r.aliases.length ? ` · Aliases: ${r.aliases.join(', ')}` : ''}`,
          score: isExact ? 890 : codePrefix ? 540 : textHit ? 620 : 380,
        });
      }
      if (hits.length > 90) break;
    }
  }

  hits.sort((a, b) => b.score - a.score || a.code.localeCompare(b.code));
  return hits.slice(0, limit);
}
