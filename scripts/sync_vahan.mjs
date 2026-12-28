/**
 * V2.0 Atomic Data Synchronisation Pipeline for Vahan Atlas
 *
 * Publishes versioned datasets into public/data/:
 *   manifest.json            - Schema version, reporting years, independent timestamps, counts
 *   national.json            - All-India aggregate with 5Y + active-fleet + per-year breakdowns
 *   states.json              - All 36 States/UTs with per-year, 5Y, and active-fleet breakdowns
 *   rtos.json                - Complete normalized directory (1,676 offices) with permanent IDs & aliases
 *   coverage.json            - Explicit verification status for every office and state
 *   states/<ST>.json         - Per-state office summaries (real totals + annual series where published)
 *   rtos/<OFFICE_ID>.json    - Full multi-year fuel & vehicle class breakdowns for flagship offices
 *
 * Safety guarantees:
 *   - Writes into a temp directory first, validates reconciliation, then swaps atomically.
 *   - Retains previous valid state records (marked status: "stale") if any state fails.
 *   - Never invents estimates or marks state-total fallback responses as office stats.
 *   - Preserves existing datasets on upstream failure / datacenter blocking.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import {checks} from './shared/integrity.mjs';
import {execFileSync} from 'node:child_process';
import {client, count, current, publish, read, restore} from './shared/recovery.mjs';
import { fileURLToPath } from 'node:url';
import {
  CLASS_KEYS,
  FUEL_KEYS,
  bucketClass,
  bucketFuel,
  classifyOffice,
  cleanRtoName,
  padRtoCode,
  sumBucketValues,
  sumBucketsList,
} from './shared/classify.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/data');
const UPSTREAM = 'https://analytics.parivahan.gov.in/analytics';

const CURRENT_YEAR = Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date()));
const PREV_YEAR = CURRENT_YEAR - 1;
const FIVE_YEARS = [CURRENT_YEAR - 4, CURRENT_YEAR - 3, CURRENT_YEAR - 2, CURRENT_YEAR - 1, CURRENT_YEAR];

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

const API_CODE_MAP = Object.fromEntries(STATES.map((s) => [s.code, s.apiCode || s.code]));

const VERIFIED_ALIASES = {};

// Flagship & curated offices for full multi-year (2022-2026 + Active Fleet) fuel & class JSON files
const DEEP_RTO_CODES = new Set([
  // Karnataka (all Bengaluru + key hubs)
  'KA-01', 'KA-02', 'KA-03', 'KA-04', 'KA-05', 'KA-09', 'KA-19', 'KA-22', 'KA-41', 'KA-50', 'KA-51', 'KA-53',
  // Maharashtra
  'MH-01', 'MH-02', 'MH-03', 'MH-12', 'MH-14', 'MH-31',
  // Delhi
  'DL-01', 'DL-02', 'DL-03', 'DL-04', 'DL-07', 'DL-10',
  // Tamil Nadu
  'TN-01', 'TN-07', 'TN-09', 'TN-37', 'TN-58',
  // Telangana
  'TS-07', 'TS-09', 'TS-08',
  // Gujarat
  'GJ-01', 'GJ-05', 'GJ-06', 'GJ-03',
  // Rajasthan
  'RJ-14', 'RJ-19', 'RJ-27',
  // Uttar Pradesh
  'UP-14', 'UP-16', 'UP-32', 'UP-70', 'UP-78',
  // West Bengal (using verified VAHAN admin codes WB-01, WB-05, WB-19)
  'WB-01', 'WB-05', 'WB-19',
  // Haryana, Kerala, Chandigarh, Goa, MP, Odisha, AP, Bihar, Assam, Punjab, J&K, Ladakh, etc.
  'HR-26', 'HR-51',
  'KL-01', 'KL-07', 'KL-11',
  'CH-01',
  'GA-07', 'GA-08',
  'MP-04', 'MP-09',
  'OD-02', 'OD-05',
  'AP-02', 'AP-16',
  'BR-01',
  'AS-01',
  'PB-10', 'PB-65',
  'JK-01', 'JK-02',
  'LA-01',
  'UK-07',
  'JH-01',
  'CG-04',

  'PY-01',
  'AN-01',
  'DD-02',
  'LD-01',
  'SK-01',
  'TR-01',
  'MZ-01',
  'MN-01',
  'ML-01',
  'NL-01',
  'AR-01',
]);

function commonParams(apiStateCode, rtoCode, year, timePeriod) {
  return new URLSearchParams({
    stateCode: apiStateCode,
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

const checkpoint = path.resolve(__dirname,'../.vahan-cache',new Date().toISOString().slice(0,10)+'-'+CURRENT_YEAR);
const fetchJson = client(UPSTREAM,checkpoint);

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

async function fetchCountAndSeries(apiCode, rtoCode) {
  const qCount = `stateCode=${apiCode}&rtoCode=${rtoCode}&toYear=${CURRENT_YEAR}&fromYear=${CURRENT_YEAR}&timePeriod=2&fitnessCheck=0&vehicleType=&archiveTypeAC=ACTIVE_COMPLIANT&archiveTypeANC=ACTIVE_NON_COMPLIANT&archiveTypePA=&archiveTypeTA=&archiveTypeNA=&viewModes=registration`;
  const [countRes, seriesRes] = await Promise.all([
    fetchJson(`/publicdashboard/vahan/registration/dashboardcount?${qCount}`),
    fetchJson(`/publicdashboard/vahandashboard/durationWiseRegistrationTable?${commonParams(apiCode, rtoCode, CURRENT_YEAR, 2)}`),
  ]);

  const totalActive = count(countRes?.totalTransactions);
  if (!Array.isArray(seriesRes) || (totalActive && !seriesRes.length)) throw Error('Missing series');
  const series = Array.isArray(seriesRes)
    ? seriesRes
        .map((r) => ({ year: count(r.year), count: count(r.registeredVehicleCount) }))
        .filter((r) => Number.isFinite(r.year) && r.year >= 2012 && r.year <= CURRENT_YEAR && r.count >= 0)
        .sort((a, b) => a.year - b.year)
    : [];

  if (!rtoCode && !series.some(s=>s.year===CURRENT_YEAR)) throw Error('Current reporting year missing');
  const ytdCount = series.find((s) => s.year === CURRENT_YEAR)?.count ?? 0;
  const prevYearCount = series.find((s) => s.year === PREV_YEAR)?.count ?? 0;
  const fiveYearCount = series
    .filter((s) => FIVE_YEARS.includes(s.year))
    .reduce((sum, s) => sum + s.count, 0);

  return { totalActive, ytdCount, prevYearCount, fiveYearCount, series };
}

async function fetchFullBreakdowns(apiCode, rtoCode) {
  const fuelByYear = {};
  const classByYear = {};

  // Fetch exact per-year distributions for all 5 years + active fleet (timePeriod=2)
  const jobs = [
    ...FIVE_YEARS.map((y) => ({ key: String(y), year: y, timePeriod: 0 })),
    { key: 'active', year: CURRENT_YEAR, timePeriod: 2 },
  ];

  await Promise.all(
    jobs.map(async (job) => {
      const q = commonParams(apiCode, rtoCode, job.year, job.timePeriod);
      const [fuelRaw, classRaw] = await Promise.all([
        fetchJson(`/publicdashboard/vahandashboard/fueltypedonutchart?${q}`),
        fetchJson(`/publicdashboard/vahandashboard/classdistribution?${q}`),
      ]);
      for (const chart of [fuelRaw,classRaw]) {
        if (!Array.isArray(chart?.data) || chart.data.length !== chart.labels?.length) throw Error('Malformed distribution');
        chart.data.forEach(value=>{if(!Number.isFinite(Number(value)) || value==null || String(value).trim()==='' || Number(value)<0) throw Error('Invalid distribution value');});
      }
      fuelByYear[job.key] = bucketFuel(fuelRaw);
      classByYear[job.key] = bucketClass(classRaw);
    }),
  );

  const fuelFive = sumBucketsList(
    FIVE_YEARS.map((y) => fuelByYear[String(y)]),
    FUEL_KEYS,
  );
  const classFive = sumBucketsList(
    FIVE_YEARS.map((y) => classByYear[String(y)]),
    CLASS_KEYS,
  );

  return {
    fuelByYear,
    classByYear,
    fuel: {
      ytd: fuelByYear[String(CURRENT_YEAR)] || null,
      prev: fuelByYear[String(PREV_YEAR)] || null,
      fiveYear: fuelFive,
      active: fuelByYear.active || null,
    },
    vehicleClass: {
      ytd: classByYear[String(CURRENT_YEAR)] || null,
      prev: classByYear[String(PREV_YEAR)] || null,
      fiveYear: classFive,
      active: classByYear.active || null,
    },
  };
}

async function main() {
  const nowIso = new Date().toISOString();
  await fs.mkdir(checkpoint,{recursive:true});
  const previous = await current(OUT_DIR);
  const oldManifest=await read(previous,'manifest');
  const sameYear=oldManifest.ytdYear===CURRENT_YEAR;
  const daily=process.argv.includes('--daily') && sameYear;
  const prevStatesMap = (await read(previous,'states')).states;
  const prior = new Map((await read(previous,'rtos')).rtos.map(row=>[row.officeId,row]));
  const rtoSummariesByState = Object.fromEntries(STATES.map(s=>[s.code,{}]));
  const deepRtoPayloads = {};
  const retained = new Set();
  async function fallback(code) {
    if (retained.has(code)) return;
    const old = await restore(previous,prevStatesMap[code],CURRENT_YEAR);
    retained.add(code);
    for (let i=allDirectory.length-1;i>=0;i--) {
      const entry = allDirectory[i];
      if (entry.stateCode !== code) continue;
      delete deepRtoPayloads[entry.officeId];
      allDirectory.splice(i,1);
    }
    statesOut[code] = {...prevStatesMap[code],status:'stale'};
    staleStates.push(code);
    allDirectory.push(...old.rows);
    rtoSummariesByState[code] = old.offices;
    Object.assign(deepRtoPayloads,old.details);
    console.warn('Retained entire state snapshot:',code);
  }

  // Stage 1: Fetch all 36 states with full multi-year (2022-2026 + Active Fleet) breakdowns
  const statesOut = {};
  const allDirectory = [];
  const staleStates = [];
  const failedStates = [];

  await runPool(STATES, 4, async (st) => {
    const apiCode = API_CODE_MAP[st.code] || st.code;
    try {
      const [cs, bd, rawRtos] = await Promise.all([
        fetchCountAndSeries(apiCode, 0),
        fetchFullBreakdowns(apiCode, 0),
        daily ? [...prior.values()].filter(r=>r.stateCode===st.code).map(r=>({rtoCode:r.vahanCode,rtoName:r.rawName}))
          : fetchJson(`/json_rtos?stateCode=${apiCode}`),
      ]);

      if (!cs.totalActive || cs.totalActive <= 0) {
        throw new Error('Zero/invalid state total');
      }

      checks({...cs,...bd,ytdYear:CURRENT_YEAR,prevYear:PREV_YEAR,fiveYearRange:[CURRENT_YEAR-4,CURRENT_YEAR]},CURRENT_YEAR,st.code,true);
      const cleanedRtos = [];
      const seenNums = new Set();
      if (Array.isArray(rawRtos)) {
        for (const r of rawRtos) {
          const codeNum = Number(r.rtoCode);
          if (!Number.isFinite(codeNum) || codeNum <= 0 || seenNums.has(codeNum)) continue;
          seenNums.add(codeNum);
          const officeId = padRtoCode(st.code, codeNum);
          const aliases = [...(VERIFIED_ALIASES[officeId] || [])];
          if (apiCode !== st.code) {
            aliases.push(padRtoCode(apiCode, codeNum));
          }
          const kind = classifyOffice(r.rtoName, codeNum);
          cleanedRtos.push({
            officeId,
            plateCode: officeId,
            vahanCode: codeNum,
            stateCode: st.code,
            upstreamStateCode: apiCode,
            name: cleanRtoName(r.rtoName, apiCode, codeNum),
            rawName: String(r.rtoName || '').trim(),
            kind,
            aliases: Array.from(new Set(aliases)),
            dataStatus: kind === 'fitness' || kind === 'checkpost' ? 'non_registering' : 'unavailable',
            statusReason:
              kind === 'fitness'
                ? 'Authorized fitness/testing station (does not issue vehicle registrations)'
                : kind === 'checkpost'
                  ? 'Border enforcement checkpost (no vehicle registration counts)'
                  : 'Pending sync',
            totalActive: null,
            ytdCount: null,
            prevYearCount: null,
            fiveYearCount: null,
            hasDetailFile: false,
          });
        }
      }
      if (!cleanedRtos.length || cleanedRtos.length < prevStatesMap[st.code].officeCount) throw Error('Incomplete directory');
      cleanedRtos.sort((a, b) => a.vahanCode - b.vahanCode);

      statesOut[st.code] = {
        code: st.code,
        upstreamCode: apiCode,
        name: st.name,
        status: 'verified',
        fetchedAt: nowIso,
        officeCount: cleanedRtos.length,
        registeringCount: cleanedRtos.filter((r) => r.kind === 'rto' || r.kind === 'suboffice' || r.kind === 'authority').length,
        officesWithStats: 0,
        ytdYear: CURRENT_YEAR,
        prevYear: PREV_YEAR,
        fiveYearRange: [FIVE_YEARS[0], FIVE_YEARS[4]],
        ...cs,
        ...bd,
      };
      allDirectory.push(...cleanedRtos);
      console.log(`  [STATE ${st.code}] ${cs.totalActive.toLocaleString('en-IN')} active | 5Y: ${cs.fiveYearCount.toLocaleString('en-IN')} | ${cleanedRtos.length} offices`);
    } catch (err) {
      failedStates.push(st.code);
      console.warn(st.code,err.message);
      await fallback(st.code);
    }
  });

  if (Object.keys(statesOut).length !== STATES.length) throw Error('Incomplete national dataset');
  {
    const carried=new Set();
    // Reuse whole office records. Re-fetch a bounded group of detailed profiles
    // in oldest-first order and rotate through offices without breakdowns.
    const offset=oldManifest.batchOffset || 0;
    const next=new Set();
    if(sameYear) {
      const pool=[...prior.values()].filter(r=>r.dataStatus==='verified' && !r.hasDetailFile && !retained.has(r.stateCode))
        .sort((a,b)=>a.officeId.localeCompare(b.officeId));
      for(let i=0;i<Math.min(20,pool.length);i++) next.add(pool[(offset+i)%pool.length].officeId);
      const previousOffices={};
      for(const st of STATES) previousOffices[st.code]=(await read(previous,'states/'+st.code)).offices;
      const oldest=[...prior.values()].filter(r=>r.hasDetailFile && !retained.has(r.stateCode))
        .sort((a,b)=>previousOffices[a.stateCode][a.officeId].fetchedAt.localeCompare(previousOffices[b.stateCode][b.officeId].fetchedAt));
      for(const r of oldest.slice(0,daily?20:120)) next.add(r.officeId);
      for(const row of allDirectory) {
        if(retained.has(row.stateCode) || next.has(row.officeId)) continue;
        const old=prior.get(row.officeId);
        if(!old || (!daily && !old.hasDetailFile)) continue;
        if(!daily && old.rawName!==row.rawName) continue;
        Object.assign(row,old);
        carried.add(row.officeId);
        if(old.dataStatus==='verified') rtoSummariesByState[row.stateCode][row.officeId]=previousOffices[row.stateCode][row.officeId];
        if(old.hasDetailFile) deepRtoPayloads[row.officeId]=await read(previous,'rtos/'+row.officeId);
      }
    }
    const eligible = allDirectory.filter((r) => !carried.has(r.officeId) && !retained.has(r.stateCode) && r.kind !== 'fitness' && r.kind !== 'checkpost');
    console.log(`\nFetching verified counts & annual series for ${eligible.length} eligible offices...`);

    let done = 0;
    await runPool(eligible, 8, async (entry) => {
      const stTotal = statesOut[entry.stateCode]?.totalActive || 0;
      const stOffices = statesOut[entry.stateCode]?.officeCount || 0;
      try {
        const cs = await fetchCountAndSeries(entry.upstreamStateCode, entry.vahanCode);
        if (cs.totalActive === 0) {
          entry.dataStatus = 'zero';
          entry.statusReason = 'VAHAN reports zero active registrations for this office';
          entry.totalActive = 0;
          entry.ytdCount = 0;
          entry.prevYearCount = 0;
          entry.fiveYearCount = 0;
        } else if (stOffices > 1 && cs.totalActive === stTotal) {
          entry.dataStatus = 'state_fallback_rejected';
          entry.statusReason = 'Upstream returned the parent state total instead of office-specific data; rejected to avoid distortion';
        } else {
          entry.dataStatus = 'verified';
          entry.statusReason = 'Verified office-level statistics from MoRTH Parivahan Analytics';
          entry.totalActive = cs.totalActive;
          entry.ytdCount = cs.ytdCount;
          entry.prevYearCount = cs.prevYearCount;
          entry.fiveYearCount = cs.fiveYearCount;
          rtoSummariesByState[entry.stateCode][entry.officeId] = {
            officeId: entry.officeId,
            plateCode: entry.plateCode,
            name: entry.name,
            kind: entry.kind,
            dataStatus: 'verified',
            fetchedAt: nowIso,
            ytdYear: CURRENT_YEAR,
            prevYear: PREV_YEAR,
            fiveYearRange: [FIVE_YEARS[0], FIVE_YEARS[4]],
            ...cs,
          };
        }
      } catch (err) {
        entry.dataStatus = 'unavailable';
        entry.statusReason = `Upstream unavailable during sync (${err.message})`;
      }
      done++;
      if (done % 200 === 0 || done === eligible.length) {
        console.log(`  Progress: ${done}/${eligible.length} offices checked`);
      }
    });

    // Update per-state officesWithStats count
    for (const st of STATES) {
      const count = allDirectory.filter((r) => r.stateCode === st.code && r.dataStatus === 'verified').length;
      if (statesOut[st.code]) statesOut[st.code].officesWithStats = count;
    }

    // Stage 3: Fetch complete multi-year (2022-2026 + Active Fleet) fuel & class JSON for flagship offices
    const deepTargets = allDirectory.filter((r) => !carried.has(r.officeId) && !retained.has(r.stateCode) && (next.has(r.officeId) || DEEP_RTO_CODES.has(r.officeId) || prior.get(r.officeId)?.hasDetailFile) && r.dataStatus === 'verified');
    console.log(`\nFetching full 5Y + Active Fleet fuel/class breakdowns for ${deepTargets.length} flagship RTOs...`);
    await runPool(deepTargets, 4, async (entry) => {
      try {
        const bd = await fetchFullBreakdowns(entry.upstreamStateCode, entry.vahanCode);
        const base = rtoSummariesByState[entry.stateCode][entry.officeId];
        checks({...base,...bd},CURRENT_YEAR,entry.officeId,true);
        deepRtoPayloads[entry.officeId] = {
          ...base,
          ...bd,
          hasFullBreakdown: true,
        };
        entry.hasDetailFile = true;
      } catch (err) {
        console.warn(`  [DEEP ${entry.officeId}] FAILED: ${err.message}`);
      }
    });
  }

  // A state is the smallest unit we can safely reuse without mixing statistics.
  const byId = new Map(allDirectory.map(row=>[row.officeId,row]));
  for (const old of prior.values()) {
    const row = byId.get(old.officeId);
    if (!row || row.dataStatus === 'unavailable' ||
      (old.dataStatus === 'verified' && row.dataStatus !== 'verified') ||
      (old.hasDetailFile && !row.hasDetailFile)) await fallback(old.stateCode);
  }
  if (retained.size === STATES.length) throw Error('No fresh states; retaining last publication');
  allDirectory.sort((a,b)=>a.officeId.localeCompare(b.officeId));
  if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,
    'Retained states: '+(staleStates.join(', ') || 'none')+'\n');

  // Stage 4: Compute exact reconciled National totals from ALL 36 validated state records
  const stateList = Object.values(statesOut);
  const yearMap = new Map();
  for (const st of stateList) {
    for (const pt of st.series) {
      yearMap.set(pt.year, (yearMap.get(pt.year) || 0) + pt.count);
    }
  }
  const nationalSeries = Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year - b.year);

  const natFuelByYear = {};
  const natClassByYear = {};
  for (const key of [...FIVE_YEARS.map(String), 'active']) {
    natFuelByYear[key] = sumBucketsList(stateList.map((s) => s.fuelByYear?.[key]), FUEL_KEYS);
    natClassByYear[key] = sumBucketsList(stateList.map((s) => s.classByYear?.[key]), CLASS_KEYS);
  }

  const national = {
    schemaVersion: '2.0.0',
    fetchedAt: nowIso,
    status: staleStates.length === 0 ? 'verified' : 'partial',
    ytdYear: CURRENT_YEAR,
    prevYear: PREV_YEAR,
    fiveYearRange: [FIVE_YEARS[0], FIVE_YEARS[4]],
    statesCovered: stateList.length,
    totalOffices: allDirectory.length,
    officesWithStats: allDirectory.filter((r) => r.dataStatus === 'verified').length,
    totalActive: stateList.reduce((s, x) => s + x.totalActive, 0),
    ytdCount: stateList.reduce((s, x) => s + x.ytdCount, 0),
    prevYearCount: stateList.reduce((s, x) => s + x.prevYearCount, 0),
    fiveYearCount: stateList.reduce((s, x) => s + x.fiveYearCount, 0),
    series: nationalSeries,
    fuelByYear: natFuelByYear,
    classByYear: natClassByYear,
    fuel: {
      ytd: natFuelByYear[String(CURRENT_YEAR)] || null,
      prev: natFuelByYear[String(PREV_YEAR)] || null,
      fiveYear: sumBucketsList(FIVE_YEARS.map((y) => natFuelByYear[String(y)]), FUEL_KEYS),
      active: natFuelByYear.active || null,
    },
    vehicleClass: {
      ytd: natClassByYear[String(CURRENT_YEAR)] || null,
      prev: natClassByYear[String(PREV_YEAR)] || null,
      fiveYear: sumBucketsList(FIVE_YEARS.map((y) => natClassByYear[String(y)]), CLASS_KEYS),
      active: natClassByYear.active || null,
    },
  };

  allDirectory.sort((a, b) => a.stateCode.localeCompare(b.stateCode) || a.vahanCode - b.vahanCode);

  const countByStatus = (status) => allDirectory.filter((r) => r.dataStatus === status).length;
  const coverage = {
    generatedAt: nowIso,
    summary: {
      totalStates: stateList.length,
      totalDirectoryEntries: allDirectory.length,
      verifiedWithStats: countByStatus('verified'),
      withFullBreakdowns: Object.keys(deepRtoPayloads).length,
      zeroActive: countByStatus('zero'),
      nonRegistering: countByStatus('non_registering'),
      stateFallbackRejected: countByStatus('state_fallback_rejected'),
      unavailable: countByStatus('unavailable'),
    },
    byState: Object.fromEntries(
      STATES.map((s) => {
        const list = allDirectory.filter((r) => r.stateCode === s.code);
        const reg = list.filter((r) => r.kind !== 'fitness' && r.kind !== 'checkpost');
        const ver = list.filter((r) => r.dataStatus === 'verified');
        return [
          s.code,
          {
            totalEntries: list.length,
            registeringEntries: reg.length,
            verifiedWithStats: ver.length,
            fullBreakdowns: list.filter((r) => r.hasDetailFile).length,
            coveragePct: reg.length ? Number(((ver.length / reg.length) * 100).toFixed(1)) : 0,
          },
        ];
      }),
    ),
    resolvedCodeMappings: [
      { alias: 'OR-*', officeId: 'OD-*', note: 'Upstream Parivahan uses OR for Odisha; displayed under standard OD code.' },
      { alias: 'TG-*', officeId: 'TS-*', note: 'Upstream Parivahan uses TG for Telangana; displayed under TS with TG alias supported.' },
    ],
    unresolvedCodes: [
      ...['GA-01','WB-02','WB-06','HP-01'].map(code=>({code,note:'No confirmed administrative office mapping. Statistics withheld.'})),
      { code: 'AP-39', note: 'Statewide Andhra Pradesh registration series prefix; not mapped to a single administrative office in VAHAN.' },
    ],
  };

  const manifest = {
    schemaVersion: '2.0.0',
    version: nowIso,
    batchOffset: (oldManifest.batchOffset || 0)+20,
    source: 'parivahan-snapshot',
    sourceLabel: 'MoRTH Parivahan Analytics (Vahan)',
    sourceUrl: 'https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan',
    copyrightUrl: 'https://analytics.parivahan.gov.in/analytics/copyright',
    ytdYear: CURRENT_YEAR,
    prevYear: PREV_YEAR,
    fiveYearRange: [FIVE_YEARS[0], FIVE_YEARS[4]],
    timestamps: {
      national: nowIso,
      states: nowIso,
      directory: daily ? oldManifest.timestamps.directory : nowIso,
      rtos: nowIso,
    },
    staleStates,
    failedStates,
    counts: {
      states: national.statesCovered,
      offices: national.totalOffices,
      rtosWithStats: national.officesWithStats,
      rtosWithFullBreakdowns: Object.keys(deepRtoPayloads).length,
    },
  };

  // Stage 5: Write atomically to temp directory, then publish to public/data/
  const tmpDir = await fs.mkdtemp(path.join(__dirname, '../.vahan-stage-'));
  await fs.mkdir(path.join(tmpDir, 'states'), { recursive: true });
  await fs.mkdir(path.join(tmpDir, 'rtos'), { recursive: true });

  await fs.writeFile(path.join(tmpDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  await fs.writeFile(path.join(tmpDir, 'national.json'), JSON.stringify(national, null, 2));
  await fs.writeFile(path.join(tmpDir, 'states.json'), JSON.stringify({ fetchedAt: nowIso, states: statesOut }, null, 2));
  await fs.writeFile(path.join(tmpDir, 'rtos.json'), JSON.stringify({ fetchedAt: manifest.timestamps.directory, count: allDirectory.length, rtos: allDirectory }));
  await fs.writeFile(path.join(tmpDir, 'coverage.json'), JSON.stringify(coverage, null, 2));

  for (const st of STATES) {
    await fs.writeFile(
      path.join(tmpDir, 'states', `${st.code}.json`),
      JSON.stringify({ stateCode: st.code, fetchedAt: statesOut[st.code].fetchedAt, offices: rtoSummariesByState[st.code] }),
    );
  }
  for (const [officeId, payload] of Object.entries(deepRtoPayloads)) {
    await fs.writeFile(path.join(tmpDir, 'rtos', `${officeId}.json`), JSON.stringify(payload));
  }

  await publish(OUT_DIR,tmpDir,dir=>execFileSync(process.execPath,
    [path.join(__dirname,'validate_data.mjs'),dir,previous],{stdio:'inherit'}));
  await fs.rm(checkpoint,{recursive:true,force:true});
  console.log('\n=== V2.0 SYNC COMPLETE ===');
  console.log(`National Active: ${national.totalActive.toLocaleString('en-IN')}`);
  console.log(`National YTD: ${national.ytdCount.toLocaleString('en-IN')}`);
  console.log(`National 5Y (${FIVE_YEARS[0]}-${FIVE_YEARS[4]}): ${national.fiveYearCount.toLocaleString('en-IN')}`);
  console.log(`RTOs verified with counts & series: ${national.officesWithStats}/${national.totalOffices}`);
  console.log(`RTOs with full 5Y+Active fuel/class JSON: ${Object.keys(deepRtoPayloads).length}`);
  console.log(`Fuel sum (Active): ${sumBucketValues(national.fuel.active).toLocaleString('en-IN')}`);
  console.log(`Class sum (Active): ${sumBucketValues(national.vehicleClass.active).toLocaleString('en-IN')}`);
}

main().catch((err) => {
  console.error('Sync aborted:', err.message);
  process.exit(1);
});
