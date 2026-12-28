/**
 * Mandatory data integrity validator for Vahan Atlas V2.0.
 * Run with: npm run test:data
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { current } from './shared/recovery.mjs';
import { verify } from './shared/integrity.mjs';
import { sumBucketValues } from './shared/classify.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.argv[2] || await current(path.resolve(__dirname, '../public/data'));

let failures = 0;
let passed = 0;

function assert(cond, msg) {
  if (!cond) {
    console.error(`  FAIL: ${msg}`);
    failures++;
  } else {
    passed++;
  }
}

async function readJson(rel) {
  return JSON.parse(await fs.readFile(path.join(DATA_DIR, rel), 'utf8'));
}

async function main() {
  console.log('Validating public/data/ V2.0 datasets...\n');

  await verify(DATA_DIR,process.argv[3]);
  const manifest = await readJson('manifest.json');
  const national = await readJson('national.json');
  const statesFile = await readJson('states.json');
  const rtosFile = await readJson('rtos.json');
  const coverage = await readJson('coverage.json');

  const states = Object.values(statesFile.states || {});
  assert(states.length === 36, `Expected 36 states/UTs, got ${states.length}`);
  assert(manifest.counts.states === 36, 'manifest.counts.states === 36');
  assert(Number.isInteger(manifest.ytdYear) && manifest.ytdYear >= 2026, `Valid ytdYear: ${manifest.ytdYear}`);
  assert(manifest.prevYear === manifest.ytdYear - 1, 'prevYear equals ytdYear - 1');
  assert(Array.isArray(manifest.fiveYearRange) && manifest.fiveYearRange.length === 2, 'fiveYearRange has [start, end]');

  // Reconcile national totals with sum of all 36 states
  const sumActive = states.reduce((s, x) => s + x.totalActive, 0);
  const sumYtd = states.reduce((s, x) => s + x.ytdCount, 0);
  const sumPrev = states.reduce((s, x) => s + x.prevYearCount, 0);
  const sumFive = states.reduce((s, x) => s + x.fiveYearCount, 0);

  assert(national.totalActive === sumActive, `National totalActive (${national.totalActive}) == Σ states (${sumActive})`);
  assert(national.ytdCount === sumYtd, `National ytdCount (${national.ytdCount}) == Σ states (${sumYtd})`);
  assert(national.prevYearCount === sumPrev, `National prevYearCount (${national.prevYearCount}) == Σ states (${sumPrev})`);
  assert(national.fiveYearCount === sumFive, `National fiveYearCount (${national.fiveYearCount}) == Σ states (${sumFive})`);

  // Reconcile fuel & class buckets across national + all 36 states
  const [fStart, fEnd] = manifest.fiveYearRange;
  for (const st of states) {
    assert(st.totalActive > 0 && Number.isFinite(st.totalActive), `${st.code} totalActive positive`);
    assert(st.ytdCount >= 0 && Number.isFinite(st.ytdCount), `${st.code} ytdCount non-negative`);

    const calcFive = st.series
      .filter((p) => p.year >= fStart && p.year <= fEnd)
      .reduce((s, p) => s + p.count, 0);
    assert(calcFive === st.fiveYearCount, `${st.code} fiveYearCount (${st.fiveYearCount}) == Σ series ${fStart}-${fEnd} (${calcFive})`);

    const fuelYtdSum = sumBucketValues(st.fuel?.ytd);
    const classYtdSum = sumBucketValues(st.vehicleClass?.ytd);
    assert(Math.abs(fuelYtdSum - st.ytdCount) <= 1, `${st.code} fuel.ytd (${fuelYtdSum}) reconciles with ytdCount (${st.ytdCount})`);
    assert(Math.abs(classYtdSum - st.ytdCount) <= 1, `${st.code} class.ytd (${classYtdSum}) reconciles with ytdCount (${st.ytdCount})`);

    const fuelFiveSum = sumBucketValues(st.fuel?.fiveYear);
    const classFiveSum = sumBucketValues(st.vehicleClass?.fiveYear);
    assert(Math.abs(fuelFiveSum - st.fiveYearCount) <= 5, `${st.code} fuel.fiveYear (${fuelFiveSum}) reconciles with fiveYearCount (${st.fiveYearCount})`);
    assert(Math.abs(classFiveSum - st.fiveYearCount) <= 5, `${st.code} class.fiveYear (${classFiveSum}) reconciles with fiveYearCount (${st.fiveYearCount})`);

    const fuelActiveSum = sumBucketValues(st.fuel?.active);
    const classActiveSum = sumBucketValues(st.vehicleClass?.active);
    assert(Math.abs(fuelActiveSum - st.totalActive) <= 5, `${st.code} fuel.active (${fuelActiveSum}) reconciles with totalActive (${st.totalActive})`);
    assert(Math.abs(classActiveSum - st.totalActive) <= 5, `${st.code} class.active (${classActiveSum}) reconciles with totalActive (${st.totalActive})`);
  }

  // Directory integrity
  const ids = new Set();
  const validStatuses = new Set(['verified', 'zero', 'non_registering', 'state_fallback_rejected', 'unavailable']);
  for (const r of rtosFile.rtos) {
    assert(!ids.has(r.officeId), `Unique officeId: ${r.officeId}`);
    ids.add(r.officeId);
    assert(validStatuses.has(r.dataStatus), `${r.officeId} valid dataStatus: ${r.dataStatus}`);
    if (r.dataStatus === 'verified') {
      assert(typeof r.totalActive === 'number' && r.totalActive > 0, `${r.officeId} verified totalActive > 0`);
      const stTotal = statesFile.states[r.stateCode]?.totalActive;
      const stCount = statesFile.states[r.stateCode]?.officeCount;
      assert(!(stCount > 1 && r.totalActive === stTotal), `${r.officeId} is not a parent state-total fallback`);
    } else {
      assert(typeof r.statusReason === 'string' && r.statusReason.length > 0, `${r.officeId} explains unavailable status`);
    }
  }

  // Ensure coverage summary matches directory
  const verifiedCount = rtosFile.rtos.filter((r) => r.dataStatus === 'verified').length;
  assert(coverage.summary.verifiedWithStats === verifiedCount, `coverage.summary.verifiedWithStats (${coverage.summary.verifiedWithStats}) == actual (${verifiedCount})`);
  assert(coverage.summary.totalDirectoryEntries === rtosFile.rtos.length, 'coverage total matches rtos.json');

  // Verify individual deep RTO JSON files exist & reconcile
  const detailRtos = rtosFile.rtos.filter((r) => r.hasDetailFile);
  for (const r of detailRtos) {
    const det = await readJson(`rtos/${r.officeId}.json`);
    assert(det.totalActive === r.totalActive, `detail ${r.officeId} totalActive matches directory`);
    const calcFive = det.series
      .filter((p) => p.year >= fStart && p.year <= fEnd)
      .reduce((s, p) => s + p.count, 0);
    assert(calcFive === det.fiveYearCount, `detail ${r.officeId} fiveYearCount matches series`);
  }

  console.log(`\nValidation complete: ${passed} passed, ${failures} failed.`);
  console.log(`Coverage: ${verifiedCount}/${rtosFile.rtos.length} directory entries verified with real stats, ${detailRtos.length} with full 5Y+Active breakdowns.`);
  if (failures > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Validation crashed:', err);
  process.exit(1);
});
