/**
 * Shared classification, bucketing, and normalisation helpers.
 * Used by scripts/sync_vahan.mjs, scripts/validate_data.mjs, and tests.
 */

export const FUEL_KEYS = ['petrol', 'diesel', 'electric', 'cngLpg', 'hybrid', 'other'];
export const CLASS_KEYS = ['twoWheeler', 'lmvCar', 'threeWheeler', 'commercialHeavy', 'tractorAgri', 'other'];

export function emptyFuelBuckets() {
  return { petrol: 0, diesel: 0, electric: 0, cngLpg: 0, hybrid: 0, other: 0 };
}

export function emptyClassBuckets() {
  return { twoWheeler: 0, lmvCar: 0, threeWheeler: 0, commercialHeavy: 0, tractorAgri: 0, other: 0 };
}

export function bucketFuel(chart) {
  if (!chart || !Array.isArray(chart.labels) || !Array.isArray(chart.data)) return null;
  const buckets = emptyFuelBuckets();
  let seenAny = false;
  for (let i = 0; i < chart.labels.length; i++) {
    const label = String(chart.labels[i] || '').toUpperCase();
    const val = Number(chart.data[i]);
    if (!Number.isFinite(val) || val <= 0) continue;
    seenAny = true;
    if (label.includes('ELECTRIC') || label.includes('PURE EV') || label === 'EV' || label.includes('SOLAR')) {
      buckets.electric += val;
    } else if (label.includes('HYBRID')) {
      buckets.hybrid += val;
    } else if (label.includes('CNG') || label.includes('LPG') || label.includes('LNG')) {
      buckets.cngLpg += val;
    } else if (label.includes('DIESEL')) {
      buckets.diesel += val;
    } else if (label.includes('PETROL') || label.includes('ETHANOL') || label.includes('FLEX')) {
      buckets.petrol += val;
    } else {
      buckets.other += val;
    }
  }
  if (!seenAny) return null;
  return Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, Math.round(v)]));
}

export function bucketClass(chart) {
  if (!chart || !Array.isArray(chart.labels) || !Array.isArray(chart.data)) return null;
  const buckets = emptyClassBuckets();
  let seenAny = false;
  for (let i = 0; i < chart.labels.length; i++) {
    const label = String(chart.labels[i] || '').toUpperCase();
    const val = Number(chart.data[i]);
    if (!Number.isFinite(val) || val <= 0) continue;
    seenAny = true;
    if (
      label.includes('M-CYCLE') ||
      label.includes('MOPED') ||
      label.includes('MOTOR CYCLE') ||
      label.includes('SCOOTER') ||
      label.includes('2WN') ||
      label.includes('2WT')
    ) {
      buckets.twoWheeler += val;
    } else if (
      label.includes('THREE WHEELER') ||
      label.includes('E-RICKSHAW') ||
      label.includes('E-CART') ||
      label.includes('AUTO')
    ) {
      buckets.threeWheeler += val;
    } else if (
      label.includes('MOTOR CAR') ||
      label.includes('MOTOR CAB') ||
      label.includes('JEEP') ||
      label.includes('OMNI BUS') ||
      label.includes('MAXI CAB') ||
      label.includes('LUXURY CAB')
    ) {
      buckets.lmvCar += val;
    } else if (label.includes('TRACTOR') || label.includes('HARVESTER') || label.includes('TRAILER (AGRICULTURAL)')) {
      buckets.tractorAgri += val;
    } else if (
      label.includes('GOODS CARRIER') ||
      label.includes('BUS') ||
      label.includes('CRANE') ||
      label.includes('EXCAVATOR') ||
      label.includes('CONSTRUCTION') ||
      label.includes('AMBULANCE') ||
      label.includes('ARTICULATED') ||
      label.includes('DUMPER') ||
      label.includes('TRUCK') ||
      label.includes('TRAILER')
    ) {
      buckets.commercialHeavy += val;
    } else {
      buckets.other += val;
    }
  }
  if (!seenAny) return null;
  return Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, Math.round(v)]));
}

export function sumBucketsList(list, keys) {
  const valid = list.filter(Boolean);
  if (valid.length === 0) return null;
  const out = {};
  for (const k of keys) out[k] = 0;
  for (const b of valid) {
    for (const k of keys) out[k] += Math.round(Number(b[k] || 0));
  }
  return out;
}

export function sumBucketValues(b) {
  if (!b) return 0;
  return Object.values(b).reduce((acc, v) => acc + Number(v || 0), 0);
}

export function classifyOffice(rawName, rtoCode) {
  const upper = String(rawName || '').toUpperCase();
  if (
    upper.includes('FITNESS') ||
    upper.includes('TESTING') ||
    upper.includes('ATSF') ||
    upper.includes('PVT') ||
    upper.includes('LTD') ||
    upper.includes('COMPANY') ||
    upper.includes('MOTORS')
  ) {
    return 'fitness';
  }
  if (upper.includes('CHECKPOST') || upper.includes('CHECK POST') || upper.includes('BORDER')) {
    return 'checkpost';
  }
  if (
    upper.includes('COMMISSIONER') ||
    upper.includes('DIRECTOR') ||
    upper.includes('AUTHORITY') ||
    upper.includes('HEADQUARTER') ||
    upper.includes('SECRETARIAT') ||
    upper.includes('ENF.') ||
    upper.includes('ENFORCEMENT')
  ) {
    return 'authority';
  }
  if (rtoCode >= 100 && rtoCode < 900 && !upper.includes('RTO') && !upper.includes('DTO') && !upper.includes('ARTO') && !upper.includes('RTA')) {
    return 'suboffice';
  }
  return 'rto';
}

export function cleanRtoName(rawName, apiStateCode, rtoCode) {
  const suffixRe = new RegExp(`\\s*[-–]\\s*${apiStateCode}\\s*0?${rtoCode}\\s*$`, 'i');
  let cleaned = String(rawName || '')
    .replace(suffixRe, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned === cleaned.toUpperCase() && cleaned.length > 3) {
    cleaned = cleaned
      .toLowerCase()
      .replace(/\b([a-z])/g, (m) => m.toUpperCase())
      .replace(/\b(Rto|Arto|Dto|Dtc|Rta|Mvi|Sdm|Rla|Sta|Sdio|Pvd|Unit|Enf)\b/gi, (m) => m.toUpperCase());
  }
  return cleaned;
}

export function padRtoCode(stateCode, num) {
  const padded = num < 10 ? `0${num}` : String(num);
  return `${stateCode}-${padded}`;
}

export function parseIndianNumber(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  if (typeof raw !== 'string') return 0;
  const cleaned = raw.replace(/[^0-9]/g, '');
  return cleaned ? Number(cleaned) : 0;
}
