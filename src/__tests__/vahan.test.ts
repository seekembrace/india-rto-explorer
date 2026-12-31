import { CURATED_RTOS } from '../data/curatedRtos';
import { describe, expect, it } from 'vitest';
import { parseRtoInput } from '../utils/rtoCodes';
import {
  getBreakdownForTimeframe,
  getCountForTimeframe,
  getStateMetricValue,
  getEvShare,
  getTimeframeLabel,
  getTwoWheelerShare,
} from '../utils/calculations';
import { searchDirectory } from '../services/searchService';
import type { RtoDirectoryEntry, StateRecord } from '../types';

const SAMPLE_RTOS: RtoDirectoryEntry[] = [
  {
    officeId: 'KA-01', plateCode: 'KA-01', vahanCode: 1, stateCode: 'KA', upstreamStateCode: 'KA',
    name: 'Bengaluru Central RTO', rawName: 'BENGALURU CENTRAL RTO - KA1', kind: 'rto',
    aliases: [], dataStatus: 'verified', statusReason: 'ok',
    totalActive: 954550, ytdCount: 137446, prevYearCount: 120000, fiveYearCount: 500000, hasDetailFile: true,
  },
  {
    officeId: 'KA-10', plateCode: 'KA-10', vahanCode: 10, stateCode: 'KA', upstreamStateCode: 'KA',
    name: 'Chamarajanagar RTO', rawName: 'CHAMARAJANAGAR RTO - KA10', kind: 'rto',
    aliases: [], dataStatus: 'verified', statusReason: 'ok',
    totalActive: 200000, ytdCount: 20000, prevYearCount: 18000, fiveYearCount: 90000, hasDetailFile: false,
  },
  {
    officeId: 'KA-41', plateCode: 'KA-41', vahanCode: 41, stateCode: 'KA', upstreamStateCode: 'KA',
    name: 'Jnanabharathi RTO', rawName: 'JNANABHARATHI RTO - KA41', kind: 'rto',
    aliases: [], dataStatus: 'verified', statusReason: 'ok',
    totalActive: 385117, ytdCount: 40489, prevYearCount: 35000, fiveYearCount: 170000, hasDetailFile: true,
  },
  {
    officeId: 'GA-07', plateCode: 'GA-07', vahanCode: 7, stateCode: 'GA', upstreamStateCode: 'GA',
    name: 'Panaji RTO', rawName: 'PANAJI RTO - GA7', kind: 'rto',
    aliases: [], dataStatus: 'verified', statusReason: 'ok',
    totalActive: 137680, ytdCount: 12000, prevYearCount: 11000, fiveYearCount: 55000, hasDetailFile: true,
  },
  {
    officeId: 'OD-02', plateCode: 'OD-02', vahanCode: 2, stateCode: 'OD', upstreamStateCode: 'OR',
    name: 'Bhubaneswar-I RTO', rawName: 'BHUBANESWAR-I RTO - OR2', kind: 'rto',
    aliases: ['OR-02'], dataStatus: 'verified', statusReason: 'ok',
    totalActive: 875768, ytdCount: 112795, prevYearCount: 98000, fiveYearCount: 450000, hasDetailFile: true,
  },
  {
    officeId: 'TS-09', plateCode: 'TS-09', vahanCode: 9, stateCode: 'TS', upstreamStateCode: 'TG',
    name: 'RTA Khairatabad', rawName: 'RTA KHAIRATABAD - TG9', kind: 'rto',
    aliases: ['TG-09'], dataStatus: 'verified', statusReason: 'ok',
    totalActive: 563426, ytdCount: 65531, prevYearCount: 60000, fiveYearCount: 280000, hasDetailFile: true,
  },
];

describe('parseRtoInput & alias normalisation', () => {
  it('normalises standard code variations', () => {
    expect(parseRtoInput('KA41').officeId).toBe('KA-41');
    expect(parseRtoInput('KA 41').officeId).toBe('KA-41');
    expect(parseRtoInput('ka-41').officeId).toBe('KA-41');
    expect(parseRtoInput('KA1').officeId).toBe('KA-01');
    expect(parseRtoInput('KA 001').officeId).toBe('KA-01');
  });

  it('extracts prefix locally from full plate and discards vehicle suffix', () => {
    const res = parseRtoInput('KA41AB1234');
    expect(res.officeId).toBe('KA-41');
    expect(res.extractedFromFullPlate).toBe(true);
    expect(res.text).toBe('KA-41');
  });

  it('resolves verified state and office aliases', () => {
    expect(parseRtoInput('OR-02').officeId).toBe('OD-02');
    expect(parseRtoInput('TG-09').officeId).toBe('TS-09');
    for (const code of ['GA-01','WB-02','WB-06','HP-01']) expect(parseRtoInput(code).officeId).toBe(code);
  });

  it('identifies Bharat (BH) series queries', () => {
    expect(parseRtoInput('BH series').kind).toBe('bh_series');
    expect(parseRtoInput('22BH1234AA').kind).toBe('bh_series');
  });
});

describe('Universal search ranking', () => {
  it('ranks KA-01 first for KA1 instead of KA-10', () => {
    const hits = searchDirectory('KA1', SAMPLE_RTOS);
    expect(hits[0]?.code).toBe('KA-01');
  });

  it('returns KA-41 for Jnanabharathi and KA41', () => {
    expect(searchDirectory('KA41', SAMPLE_RTOS)[0]?.code).toBe('KA-41');
    expect(searchDirectory('Jnanabharathi', SAMPLE_RTOS)[0]?.code).toBe('KA-41');
  });

  it('resolves Bangalore to Bengaluru offices and Panaji to GA-07 without duplicate GA-01', () => {
    const blr = searchDirectory('Bangalore', SAMPLE_RTOS);
    expect(blr.some((x) => x.code === 'KA-41')).toBe(true);
    const panaji = searchDirectory('Panaji', SAMPLE_RTOS);
    expect(panaji[0]?.code).toBe('GA-07');
    expect(panaji.some((x) => x.code === 'GA-01')).toBe(false);
  });

  it('returns BH Series guidance item', () => {
    const bh = searchDirectory('BH series', SAMPLE_RTOS);
    expect(bh[0]?.group).toBe('info');
    expect(bh[0]?.code).toBe('BH');
  });
});

describe('Timeframe consistency & null safety', () => {
  const sampleFuel = {
    ytd: { petrol: 70, diesel: 10, electric: 20, cngLpg: 0, hybrid: 0, other: 0 },
    prev: { petrol: 80, diesel: 10, electric: 10, cngLpg: 0, hybrid: 0, other: 0 },
    fiveYear: { petrol: 75, diesel: 10, electric: 15, cngLpg: 0, hybrid: 0, other: 0 },
    active: null,
  };

  it('returns distinct period data and null when unavailable (never substitutes another year)', () => {
    expect(getEvShare(getBreakdownForTimeframe(sampleFuel, undefined, 'ytd'))).toBeCloseTo(20);
    expect(getEvShare(getBreakdownForTimeframe(sampleFuel, undefined, 'prev'))).toBeCloseTo(10);
    expect(getEvShare(getBreakdownForTimeframe(sampleFuel, undefined, 'fiveYear'))).toBeCloseTo(15);
    expect(getEvShare(getBreakdownForTimeframe(sampleFuel, undefined, 'active'))).toBeNull();
    expect(getTwoWheelerShare(null)).toBeNull();
  });

  it('handles January rollover dynamic labels', () => {
    expect(getTimeframeLabel('ytd', 2027, 2026, [2023, 2027])).toBe('2027 YTD');
    expect(getTimeframeLabel('prev', 2027, 2026, [2023, 2027])).toBe('2026');
    expect(getTimeframeLabel('fiveYear', 2027, 2026, [2023, 2027])).toBe('2023 to 2027 YTD');
    expect(getTimeframeLabel('active', 2027, 2026, [2023, 2027])).toBe('Total Active Vehicles');
  });

  it('returns period counts accurately including custom year', () => {
    const scope = {
      totalActive: 1000,
      ytdCount: 100,
      prevYearCount: 90,
      fiveYearCount: 450,
      series: [{ year: 2024, count: 80 }],
    };
    expect(getCountForTimeframe(scope, 'active')).toBe(1000);
    expect(getCountForTimeframe(scope, 'fiveYear')).toBe(450);
    expect(getCountForTimeframe(scope, 'year:2024')).toBe(80);
    expect(getCountForTimeframe(scope, 'year:2020')).toBeNull();
  });
});

it('distinguishes a missing year from an observed zero', () => {
  const scope={ytdYear:2027,totalActive:50,ytdCount:0,prevYearCount:0,fiveYearCount:0,series:[{year:2026,count:0}]};
  expect(getCountForTimeframe(scope,'ytd')).toBeNull();
  expect(getCountForTimeframe(scope,'prev')).toBe(0);
});

it('explains registration series without assigning another office total',()=>{
  for (const code of ['WB-02','WB-06','HP-01','GA-01']) {
    const result=searchDirectory(code,SAMPLE_RTOS)[0];
    expect(result?.group).toBe('info');
    expect(result?.code).toBe(code);
  }
});

it('keeps map links distinct from approximate pins and contact sources',()=>{
  const records=Object.values(CURATED_RTOS);
  expect(new Set(records.map(r=>r.code.slice(0,2))).size).toBe(36);
  expect(records.filter(r=>r.code.startsWith('KA-') && r.placeId).length).toBeGreaterThanOrEqual(67);
  for (const r of records) {
    if(r.contactSource) expect(new URL(r.contactSource).hostname).toMatch(/\.(gov|nic)\.in$/);
    if(r.coords) {
      expect(r.coords[0]).toBeGreaterThan(67);
      expect(r.coords[0]).toBeLessThan(98);
      expect(r.coords[1]).toBeGreaterThan(6);
      expect(r.coords[1]).toBeLessThan(38);
    }
  }
});

it('uses the selected reporting period for map counts, shares and vehicles per office', () => {
  const state = { totalActive: 1000, ytdCount: 100, prevYearCount: 90, fiveYearCount: 450,
    series: [{ year: 2024, count: 80 }], registeringCount: 10,
    fuel: { ytd: { petrol: 80, diesel: 0, electric: 20, cngLpg: 0, hybrid: 0, other: 0 },
      active: { petrol: 950, diesel: 0, electric: 50, cngLpg: 0, hybrid: 0, other: 0 } },
  } as StateRecord;
  expect(getStateMetricValue(state, 'total', 'ytd')).toBe(100);
  expect(getStateMetricValue(state, 'total', 'active')).toBe(1000);
  expect(getStateMetricValue(state, 'total', 'prev')).toBe(90);
  expect(getStateMetricValue(state, 'total', 'fiveYear')).toBe(450);
  expect(getStateMetricValue(state, 'total', 'year:2024')).toBe(80);
  expect(getStateMetricValue(state, 'total', 'year:2000')).toBeNull();
  expect(getStateMetricValue(state, 'vehiclesPerOffice', 'ytd')).toBe(10);
  expect(getStateMetricValue(state, 'vehiclesPerOffice', 'active')).toBe(100);
  expect(getStateMetricValue(state, 'evShare', 'ytd')).toBe(20);
  expect(getStateMetricValue(state, 'evShare', 'active')).toBe(5);
  expect(getStateMetricValue(state, 'evCount', 'year:2000')).toBeNull();
});

import { POPULATION_2011, vehiclesPerThousand } from '../data/population';
import { nearestMappedOffice } from '../utils/nearestOffice';

it('reconciles official Census 2011 populations across 36 present-day state/UT codes',()=>{
  expect(Object.keys(POPULATION_2011).length).toBe(37);
  expect(Object.entries(POPULATION_2011).filter(([k])=>k!=='IN').reduce((sum,[,v])=>sum+v,0)).toBe(POPULATION_2011.IN);
  expect(vehiclesPerThousand(61095297,'KA')).toBe(1000);
  expect(vehiclesPerThousand(null,'KA')).toBeNull();
  expect(vehiclesPerThousand(1000,'KA-01')).toBeNull();
});
it('nearest mapped office considers only directory-backed pins and rejects invalid coordinates',()=>{
  const office=SAMPLE_RTOS.find(x=>CURATED_RTOS[x.officeId]?.coords)!;
  const [lon,lat]=CURATED_RTOS[office.officeId].coords!;
  expect(nearestMappedOffice(lat,lon,[office])?.office.officeId).toBe(office.officeId);
  expect(nearestMappedOffice(lat,lon,[office])?.km).toBeCloseTo(0);
  expect(nearestMappedOffice(91,lon,[office])).toBeNull();
  expect(nearestMappedOffice(lat,lon,[])).toBeNull();
});


import { sharesTo100, completedYearChange, headlineCount } from '../utils/overview';
it('rounds recorded distribution to exactly 100 percent without changing counts',()=>{
  expect(sharesTo100([1,1,1])).toEqual([33.4,33.3,33.3]);
  expect(sharesTo100([0,0])).toBeNull();
  expect(sharesTo100([1,-1])).toBeNull();
  expect(headlineCount(33546018)).toBe('3.35 crore');
});
it('only compares complete consecutive annual counts, not YTD or fleet',()=>{
  const series=[{year:2024,count:100},{year:2025,count:120},{year:2026,count:130}];
  expect(completedYearChange(series,'prev',2026)?.change).toBe(20);
  expect(completedYearChange(series,'ytd',2026)).toBeNull();
  expect(completedYearChange(series,'year:2026',2026)).toBeNull();
  expect(completedYearChange(series,'active',2026)).toBeNull();
  expect(completedYearChange([{year:2025,count:120}],'prev',2026)).toBeNull();
});
