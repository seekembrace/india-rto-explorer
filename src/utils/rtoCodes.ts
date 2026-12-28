import { ALIAS_TO_STATE_CODE } from '../data/statesMeta';

/** Verified prefix aliases between common private registration series and VAHAN admin IDs */
export const VERIFIED_OFFICE_ALIASES: Record<string, string> = {
  'GA-01': 'GA-07',
  'WB-02': 'WB-01',
  'WB-06': 'WB-05',
};

/** Historical & alternate city/state names for search */
export const HISTORICAL_PLACE_ALIASES: Record<string, string[]> = {
  bangalore: ['bengaluru'],
  bengaluru: ['bangalore'],
  bombay: ['mumbai'],
  mumbai: ['bombay'],
  calcutta: ['kolkata'],
  kolkata: ['calcutta'],
  madras: ['chennai'],
  chennai: ['madras'],
  trivandrum: ['thiruvananthapuram'],
  thiruvananthapuram: ['trivandrum'],
  cochin: ['kochi', 'ernakulam'],
  kochi: ['cochin', 'ernakulam'],
  poona: ['pune'],
  pune: ['poona'],
  baroda: ['vadodara'],
  vadodara: ['baroda'],
  panjim: ['panaji'],
  panaji: ['panjim'],
  gurgaon: ['gurugram'],
  gurugram: ['gurgaon'],
  vizag: ['visakhapatnam'],
  visakhapatnam: ['vizag'],
  orissa: ['odisha'],
  odisha: ['orissa'],
  pondicherry: ['puducherry'],
  puducherry: ['pondicherry'],
  uttaranchal: ['uttarakhand'],
  uttarakhand: ['uttaranchal'],
  allahabad: ['prayagraj'],
  prayagraj: ['allahabad'],
  mysore: ['mysuru'],
  mysuru: ['mysore'],
  mangalore: ['mangaluru'],
  mangaluru: ['mangalore'],
};

export interface ParsedRtoQuery {
  kind: 'exact_code' | 'bh_series' | 'text';
  /** Normalized canonical state code (e.g. KA, OD, TS) */
  stateCode?: string;
  /** Numeric office code (e.g. 1 for KA1 / KA-01 / KA 001) */
  rtoNum?: number;
  /** Canonical padded office ID (e.g. KA-01, KA-41) */
  officeId?: string;
  /** True when user pasted a full registration plate like KA41AB1234 (suffix discarded immediately!) */
  extractedFromFullPlate?: boolean;
  /** True when an alias redirect was applied (e.g. OR-02 -> OD-02, GA-01 -> GA-07) */
  resolvedFromAlias?: string;
  /** Original sanitized text query */
  text: string;
}

export function padOfficeId(stateCode: string, num: number): string {
  const padded = num < 10 ? `0${num}` : String(num);
  return `${stateCode.toUpperCase()}-${padded}`;
}

export function resolveStatePrefix(prefix: string): string {
  const upper = prefix.toUpperCase();
  return ALIAS_TO_STATE_CODE[upper] || upper;
}

/**
 * Strictly local normalisation of user input for universal search, directory search, and deep links.
 * Full vehicle registration plates (e.g. KA41AB1234) have their vehicle-specific portion discarded immediately.
 */
export function parseRtoInput(rawInput: string): ParsedRtoQuery {
  const text = String(rawInput || '').trim();
  if (!text) return { kind: 'text', text: '' };

  const compact = text.toUpperCase().replace(/[^A-Z0-9]/g, '');

  // Detect Bharat (BH) series queries (e.g. "BH", "BH series", "22BH1234AA")
  if (
    /^BH\s*SERIES$/i.test(text) ||
    compact === 'BH' ||
    /^\d{2}BH\d{0,4}[A-Z]{0,2}$/.test(compact)
  ) {
    return { kind: 'bh_series', text: 'BH Series' };
  }

  // Full registration plate pattern: e.g. KA41AB1234, DL1CAA1234 -> discard vehicle suffix immediately
  const fullPlate = compact.match(/^([A-Z]{2})(\d{1,3})([A-Z]{1,3}\d{1,4})$/);
  if (fullPlate) {
    const rawState = fullPlate[1];
    const st = resolveStatePrefix(rawState);
    const num = Number(fullPlate[2]);
    if (Number.isFinite(num) && num > 0) {
      let officeId = padOfficeId(st, num);
      let resolvedFromAlias: string | undefined;
      if (VERIFIED_OFFICE_ALIASES[officeId]) {
        resolvedFromAlias = officeId;
        officeId = VERIFIED_OFFICE_ALIASES[officeId];
      } else if (rawState !== st) {
        resolvedFromAlias = padOfficeId(rawState, num);
      }
      return {
        kind: 'exact_code',
        stateCode: officeId.slice(0, 2),
        rtoNum: Number(officeId.slice(3)),
        officeId,
        extractedFromFullPlate: true,
        resolvedFromAlias,
        text: officeId,
      };
    }
  }

  // Direct RTO code: KA41, KA 41, KA-41, KA1, KA 001, OR-02, TG-09
  const codeMatch = compact.match(/^([A-Z]{2})(\d{1,3})$/);
  if (codeMatch) {
    const rawState = codeMatch[1];
    const st = resolveStatePrefix(rawState);
    const num = Number(codeMatch[2]);
    if (Number.isFinite(num) && num > 0) {
      let officeId = padOfficeId(st, num);
      let resolvedFromAlias: string | undefined;
      if (VERIFIED_OFFICE_ALIASES[officeId]) {
        resolvedFromAlias = officeId;
        officeId = VERIFIED_OFFICE_ALIASES[officeId];
      } else if (rawState !== st) {
        resolvedFromAlias = padOfficeId(rawState, num);
      }
      return {
        kind: 'exact_code',
        stateCode: officeId.slice(0, 2),
        rtoNum: Number(officeId.slice(3)),
        officeId,
        resolvedFromAlias,
        text,
      };
    }
  }

  return { kind: 'text', text };
}

/** Simple Damerau-like edit distance capped at 2 for typo-tolerant search */
export function editDistance(a: string, b: string): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 2) return 3;
  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;
  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[la][lb];
}

export function expandHistoricalTerms(queryLower: string): string[] {
  const terms = new Set<string>([queryLower]);
  for (const [k, vals] of Object.entries(HISTORICAL_PLACE_ALIASES)) {
    if (queryLower.includes(k)) {
      for (const v of vals) terms.add(queryLower.replace(k, v));
    }
  }
  return Array.from(terms);
}
