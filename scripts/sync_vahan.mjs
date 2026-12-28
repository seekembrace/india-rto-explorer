/**
 * Sync live official MoRTH Parivahan Analytics data into static JSON snapshots.
 *
 * Writes:
 *   public/data/snapshot.json   - All 36 States/UTs + totals + series + fuel/class splits + featured RTO stats
 *   public/data/rtos.json       - Complete directory of active RTO/ARTO/DTO offices across India
 *
 * Safety:
 *   Never overwrites existing snapshots if Parivahan returns errors or blocks datacenter IPs.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/data');
const UPSTREAM = 'https://analytics.parivahan.gov.in/analytics';
const CURRENT_YEAR = new Date().getFullYear();
const PREV_YEAR = CURRENT_YEAR - 1;

const STATES = [
  { code: 'AN', name: 'Andaman and Nicobar Islands' },
  { code: 'AP', name: 'Andhra Pradesh' },
  { code: 'AR', name: 'Arunachal Pradesh' },
  { code: 'AS', name: 'Assam' },
  { code: 'BR', name: 'Bihar' },
  { code: 'CG', name: 'Chhattisgarh' },
  { code: 'CH', name: 'Chandigarh' },
  { code: 'DD', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { code: 'DL', name: 'Delhi' },
  { code: 'GA', name: 'Goa' },
  { code: 'GJ', name: 'Gujarat' },
  { code: 'HP', name: 'Himachal Pradesh' },
  { code: 'HR', name: 'Haryana' },
  { code: 'JH', name: 'Jharkhand' },
  { code: 'JK', name: 'Jammu and Kashmir' },
  { code: 'KA', name: 'Karnataka' },
  { code: 'KL', name: 'Kerala' },
  { code: 'LA', name: 'Ladakh' },
  { code: 'LD', name: 'Lakshadweep' },
  { code: 'MH', name: 'Maharashtra' },
  { code: 'ML', name: 'Meghalaya' },
  { code: 'MN', name: 'Manipur' },
  { code: 'MP', name: 'Madhya Pradesh' },
  { code: 'MZ', name: 'Mizoram' },
  { code: 'NL', name: 'Nagaland' },
  { code: 'OD', apiCode: 'OR', name: 'Odisha' },
  { code: 'PB', name: 'Punjab' },
  { code: 'PY', name: 'Puducherry' },
  { code: 'RJ', name: 'Rajasthan' },
  { code: 'SK', name: 'Sikkim' },
  { code: 'TN', name: 'Tamil Nadu' },
  { code: 'TR', name: 'Tripura' },
  { code: 'TS', apiCode: 'TG', name: 'Telangana' },
  { code: 'UK', name: 'Uttarakhand' },
  { code: 'UP', name: 'Uttar Pradesh' },
  { code: 'WB', name: 'West Bengal' },
];

// Featured RTOs to fetch full live series + fuel + vehicle class breakdowns for
const FEATURED_RTOS = [
  ['KA', 41], ['KA', 1], ['KA', 2], ['KA', 3], ['KA', 4], ['KA', 5], ['KA', 50], ['KA', 51], ['KA', 53],
  ['MH', 1], ['MH', 2], ['MH', 12], ['MH', 14],
  ['DL', 1], ['DL', 3], ['DL', 7], ['DL', 10],
  ['TN', 1], ['TN', 7], ['TN', 9], ['TN', 37],
  ['TS', 9], ['TS', 7],
  ['GJ', 1], ['GJ', 5],
  ['RJ', 14],
  ['UP', 16], ['UP', 32],
  ['WB', 19],
  ['HR', 26],
  ['KL', 1], ['KL', 7],
  ['CH', 1],
  ['MP', 9],
  ['OD', 2],
  ['AP', 2],
];

const API_CODE_MAP = Object.fromEntries(STATES.map((s) => [s.code, s.apiCode || s.code]));

function commonParams(stateCode, rtoCode, year, timePeriod) {
  return new URLSearchParams({
    stateCode,
    rtoCode: String(rtoCode),
    toYear: String(year),
    fromYear: String(year),
    calendarType: '1',
    timePeriod: String(timePeriod),
    vehicleClasses: '',
    vehicleMakers: '',
    vehicleSubCategories: '',
    vehicleEmissions: '',
    vehicleFuels: '',
    vehicleCategoryGroup: '',
    evType: '',
    vehicleStatus: '',
    vehicleOwnerType: '',
    fitnessCheck: '0',
    vehicleType: '',
    archiveTypeAC: 'ACTIVE_COMPLIANT',
    archiveTypeANC: 'ACTIVE_NON_COMPLIANT',
    archiveTypePA: '',
    archiveTypeTA: '',
    archiveTypeNA: '',
  }).toString();
}

function parseIndianNumber(raw) {
  if (typeof raw === 'number') return Math.round(raw);
  if (typeof raw !== 'string') return 0;
  const cleaned = raw.replace(/[^0-9]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

async function fetchJson(urlPath, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${UPSTREAM}${urlPath}`, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; India-RTO-Explorer/1.0)',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (!text || text.trim().startsWith('<')) {
        throw new Error('Upstream returned HTML (likely blocked)');
      }
      return JSON.parse(text);
    } catch (err) {
      if (i === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
}

function bucketFuel(chart) {
  const buckets = { petrol: 0, diesel: 0, electric: 0, cngLpg: 0, hybrid: 0, other: 0 };
  if (!chart?.labels || !chart?.data) return buckets;
  for (let i = 0; i < chart.labels.length; i++) {
    const label = String(chart.labels[i] || '').toUpperCase();
    const val = Number(chart.data[i] || 0);
    if (!Number.isFinite(val) || val <= 0) continue;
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
  return Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, Math.round(v)]));
}

function bucketClass(chart) {
  const buckets = { twoWheeler: 0, lmvCar: 0, threeWheeler: 0, commercialHeavy: 0, tractorAgri: 0, other: 0 };
  if (!chart?.labels || !chart?.data) return buckets;
  for (let i = 0; i < chart.labels.length; i++) {
    const label = String(chart.labels[i] || '').toUpperCase();
    const val = Number(chart.data[i] || 0);
    if (!Number.isFinite(val) || val <= 0) continue;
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
  return Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, Math.round(v)]));
}

function topLabels(chart, limit = 6) {
  if (!chart?.labels || !chart?.data) return [];
  const rows = [];
  for (let i = 0; i < chart.labels.length; i++) {
    const val = Math.round(Number(chart.data[i] || 0));
    if (val > 0) rows.push({ label: String(chart.labels[i]), count: val });
  }
  rows.sort((a, b) => b.count - a.count);
  return rows.slice(0, limit);
}

function cleanRtoName(rawName, stateCode, rtoCode) {
  // e.g. "JNANABHARATHI RTO - KA41" -> "Jnanabharathi RTO"
  const suffixRe = new RegExp(`\\s*[-–]\\s*${stateCode}\\s*0?${rtoCode}\\s*$`, 'i');
  let cleaned = String(rawName || '')
    .replace(suffixRe, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Title-case if ALL CAPS
  if (cleaned === cleaned.toUpperCase() && cleaned.length > 3) {
    cleaned = cleaned
      .toLowerCase()
      .replace(/\b([a-z])/g, (m) => m.toUpperCase())
      .replace(/\b(Rto|Arto|Dto|Dtc|Mvi|Sdm|Rla|Sta|Rta|Sdio|Unit|Jdd)\b/gi, (m) => m.toUpperCase());
  }
  return cleaned;
}

function classifyOffice(name, rtoCode) {
  const upper = String(name || '').toUpperCase();
  if (upper.includes('FITNESS') || upper.includes('TESTING') || upper.includes('ATSF') || upper.includes('PVT') || upper.includes('LTD')) {
    return 'fitness';
  }
  if (upper.includes('CHECKPOST') || upper.includes('CHECK POST') || upper.includes('BORDER')) {
    return 'checkpost';
  }
  if (rtoCode >= 100 && rtoCode < 900 && !upper.includes('RTO') && !upper.includes('DTO') && !upper.includes('ARTO')) {
    return 'suboffice';
  }
  return 'rto';
}

function padRtoCode(stateCode, num) {
  const padded = num < 10 ? `0${num}` : String(num);
  return `${stateCode}-${padded}`;
}

async function fetchScopeSummary(stateCode, rtoCode) {
  const qCount = `stateCode=${stateCode}&rtoCode=${rtoCode}&toYear=${CURRENT_YEAR}&fromYear=${CURRENT_YEAR}&timePeriod=2&fitnessCheck=0&vehicleType=&archiveTypeAC=ACTIVE_COMPLIANT&archiveTypeANC=ACTIVE_NON_COMPLIANT&archiveTypePA=&archiveTypeTA=&archiveTypeNA=&viewModes=registration`;
  const [countRes, seriesRes, fuelYtd, classYtd, fuelPrev, classPrev] = await Promise.all([
    fetchJson(`/publicdashboard/vahan/registration/dashboardcount?${qCount}`),
    fetchJson(`/publicdashboard/vahandashboard/durationWiseRegistrationTable?${commonParams(stateCode, rtoCode, CURRENT_YEAR, 2)}`),
    fetchJson(`/publicdashboard/vahandashboard/fueltypedonutchart?${commonParams(stateCode, rtoCode, CURRENT_YEAR, 0)}`),
    fetchJson(`/publicdashboard/vahandashboard/classdistribution?${commonParams(stateCode, rtoCode, CURRENT_YEAR, 0)}`),
    fetchJson(`/publicdashboard/vahandashboard/fueltypedonutchart?${commonParams(stateCode, rtoCode, PREV_YEAR, 0)}`),
    fetchJson(`/publicdashboard/vahandashboard/classdistribution?${commonParams(stateCode, rtoCode, PREV_YEAR, 0)}`),
  ]);

  const series = Array.isArray(seriesRes)
    ? seriesRes
        .map((r) => ({ year: Number(r.year), count: Number(r.registeredVehicleCount || 0) }))
        .filter((r) => r.year >= 2012 && r.year <= CURRENT_YEAR)
        .sort((a, b) => a.year - b.year)
    : [];

  const ytdCount = series.find((s) => s.year === CURRENT_YEAR)?.count ?? 0;
  const prevYearCount = series.find((s) => s.year === PREV_YEAR)?.count ?? 0;
  const fiveYearCount = series.filter((s) => s.year >= CURRENT_YEAR - 4).reduce((sum, s) => sum + s.count, 0);

  return {
    totalActive: parseIndianNumber(countRes?.totalTransactions),
    ytdYear: CURRENT_YEAR,
    ytdCount,
    prevYear: PREV_YEAR,
    prevYearCount,
    fiveYearCount,
    series,
    fuel: {
      ytd: bucketFuel(fuelYtd),
      prev: bucketFuel(fuelPrev),
      topYtd: topLabels(fuelYtd, 6),
    },
    vehicleClass: {
      ytd: bucketClass(classYtd),
      prev: bucketClass(classPrev),
      topYtd: topLabels(classYtd, 6),
    },
  };
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  console.log(`Syncing Parivahan Analytics (${CURRENT_YEAR})...`);

  // Quick probe so we fail safely if upstream blocks datacenter IPs
  const probe = await fetchJson(`/json_rtos?stateCode=KA`);
  if (!Array.isArray(probe) || probe.length < 5) {
    throw new Error('Upstream probe returned unexpected RTO list');
  }
  console.log(`Probe OK: KA returned ${probe.length} offices.`);

  const stateSummaries = {};
  const allRtos = [];

  await runPool(STATES, 4, async (st) => {
    const apiCode = API_CODE_MAP[st.code] || st.code;
    try {
      const [summary, rawRtos] = await Promise.all([
        fetchScopeSummary(apiCode, 0),
        fetchJson(`/json_rtos?stateCode=${apiCode}`),
      ]);

      const cleanedRtos = Array.isArray(rawRtos)
        ? rawRtos
            .map((r) => {
              const codeNum = Number(r.rtoCode);
              if (!Number.isFinite(codeNum) || codeNum <= 0) return null;
              const name = cleanRtoName(r.rtoName, apiCode, codeNum);
              const kind = classifyOffice(r.rtoName, codeNum);
              return {
                code: padRtoCode(st.code, codeNum),
                num: codeNum,
                stateCode: st.code,
                name,
                rawName: r.rtoName,
                kind,
              };
            })
            .filter(Boolean)
            .sort((a, b) => a.num - b.num)
        : [];

      const activeRtoCount = cleanedRtos.filter((r) => r.kind === 'rto').length || cleanedRtos.length;
      stateSummaries[st.code] = {
        code: st.code,
        name: st.name,
        officeCount: cleanedRtos.length,
        rtoCount: activeRtoCount,
        ...summary,
      };
      allRtos.push(...cleanedRtos);
      console.log(`  [${st.code}${apiCode !== st.code ? `←${apiCode}` : ''}] ${st.name}: ${summary.totalActive.toLocaleString('en-IN')} active, ${cleanedRtos.length} offices`);
    } catch (err) {
      console.warn(`  [${st.code}] FAILED: ${err.message}`);
    }
  });

  const fetchedCount = Object.keys(stateSummaries).length;
  if (fetchedCount < 25) {
    throw new Error(`Only ${fetchedCount}/36 states succeeded — aborting without overwriting snapshot.`);
  }

  // Fetch featured RTO full stats
  console.log(`Fetching ${FEATURED_RTOS.length} featured RTO breakdowns...`);
  const featuredRtoStats = {};
  await runPool(FEATURED_RTOS, 4, async ([stCode, rtoNum]) => {
    const key = padRtoCode(stCode, rtoNum);
    const apiCode = API_CODE_MAP[stCode] || stCode;
    const stTotal = stateSummaries[stCode]?.totalActive || 0;
    const stOffices = stateSummaries[stCode]?.officeCount || 0;
    try {
      const summary = await fetchScopeSummary(apiCode, rtoNum);
      if (summary.totalActive > 0 && !(stOffices > 1 && summary.totalActive === stTotal)) {
        featuredRtoStats[key] = summary;
        console.log(`  [${key}] ${summary.totalActive.toLocaleString('en-IN')} active (YTD: ${summary.ytdCount.toLocaleString('en-IN')})`);
      } else {
        console.warn(`  [${key}] SKIPPED (upstream returned state total fallback or zero)`);
      }
    } catch (err) {
      console.warn(`  [${key}] FAILED: ${err.message}`);
    }
  });

  // Aggregate India totals across fetched states
  const sumObj = (list, keyFn) => {
    const out = {};
    for (const st of list) {
      const obj = keyFn(st);
      if (!obj) continue;
      for (const [k, v] of Object.entries(obj)) {
        out[k] = (out[k] || 0) + Number(v || 0);
      }
    }
    return out;
  };

  const stateList = Object.values(stateSummaries);
  const yearMap = new Map();
  for (const st of stateList) {
    for (const pt of st.series) {
      yearMap.set(pt.year, (yearMap.get(pt.year) || 0) + pt.count);
    }
  }
  const nationalSeries = Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year - b.year);

  const snapshot = {
    source: 'parivahan-snapshot',
    sourceLabel: 'MoRTH Parivahan Analytics (Vahan)',
    sourceUrl: 'https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan',
    copyrightUrl: 'https://analytics.parivahan.gov.in/analytics/copyright',
    fetchedAt: new Date().toISOString(),
    ytdYear: CURRENT_YEAR,
    prevYear: PREV_YEAR,
    notes: 'Cumulative active registrations (Active Compliant + Active Non-Compliant). Upstream monthly series is currently null on the public Analytics JSON API; timeframes reflect YTD, Last Full Year, 5-Year, and All-Time.',
    national: {
      totalActive: stateList.reduce((s, x) => s + x.totalActive, 0),
      ytdCount: stateList.reduce((s, x) => s + x.ytdCount, 0),
      prevYearCount: stateList.reduce((s, x) => s + x.prevYearCount, 0),
      fiveYearCount: stateList.reduce((s, x) => s + x.fiveYearCount, 0),
      totalOffices: allRtos.length,
      statesCovered: stateList.length,
      series: nationalSeries,
      fuel: {
        ytd: sumObj(stateList, (x) => x.fuel.ytd),
        prev: sumObj(stateList, (x) => x.fuel.prev),
      },
      vehicleClass: {
        ytd: sumObj(stateList, (x) => x.vehicleClass.ytd),
        prev: sumObj(stateList, (x) => x.vehicleClass.prev),
      },
    },
    states: stateSummaries,
    featuredRtos: featuredRtoStats,
  };

  allRtos.sort((a, b) => a.stateCode.localeCompare(b.stateCode) || a.num - b.num);
  const rtosPayload = {
    fetchedAt: snapshot.fetchedAt,
    count: allRtos.length,
    rtos: allRtos,
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(path.join(OUT_DIR, 'snapshot.json'), JSON.stringify(snapshot, null, 2));
  await fs.writeFile(path.join(OUT_DIR, 'rtos.json'), JSON.stringify(rtosPayload));
  console.log(`\nSaved snapshot.json (${stateList.length} states, ${Object.keys(featuredRtoStats).length} featured RTOs) and rtos.json (${allRtos.length} offices).`);
  console.log(`India Total Active: ${snapshot.national.totalActive.toLocaleString('en-IN')}`);
}

main().catch((err) => {
  console.error('Sync failed:', err.message);
  process.exit(1);
});
