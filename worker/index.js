/**
 * Cloudflare Worker CORS Proxy for MoRTH Parivahan Analytics
 *
 * Allows the GitHub Pages frontend to fetch live official Vahan Analytics data
 * without hitting Parivahan's Cross-Origin-Resource-Policy: same-origin header.
 *
 * Endpoints:
 *   GET /health
 *   GET /api/rtos?stateCode=KA
 *   GET /api/count?stateCode=KA&rtoCode=0
 *   GET /api/series?stateCode=KA&rtoCode=0
 *   GET /api/breakdown?stateCode=KA&rtoCode=0&year=2026
 *   GET /api/state-summary?stateCode=KA&rtoCode=41&year=2026
 *
 * Optional query param:
 *   &refresh=1  -> bypasses edge cache for manual Refresh
 */

const UPSTREAM = 'https://analytics.parivahan.gov.in/analytics';

const COMMON_PARAMS = (stateCode, rtoCode, year, timePeriod) => {
  const sp = new URLSearchParams({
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
  });
  return sp.toString();
};

const VALID_STATE = /^[A-Z]{2}$/;
const VALID_RTO = /^\d{1,4}$/;
const VALID_YEAR = /^20\d{2}$/;

function corsHeaders(env, origin) {
  const allowed = env.ALLOWED_ORIGIN || '*';
  const allowOrigin =
    allowed === '*' ? '*' : origin === allowed ? origin : allowed;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(body, status, env, origin, cacheSeconds = 0) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    ...corsHeaders(env, origin),
  };
  if (cacheSeconds > 0 && status === 200) {
    headers['Cache-Control'] = `public, s-maxage=${cacheSeconds}, max-age=${Math.min(cacheSeconds, 300)}`;
  } else {
    headers['Cache-Control'] = 'no-store';
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function parseIndianNumber(raw) {
  if (typeof raw === 'number') return raw;
  if (typeof raw !== 'string') return 0;
  const cleaned = raw.replace(/[^0-9]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

async function fetchUpstream(path, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${UPSTREAM}${path}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'India-RTO-Explorer/1.0 (https://github.com/seekembrace/india-rto-explorer)',
      },
    });
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env, origin) });
    }
    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Method not allowed' }, 405, env, origin);
    }

    if (url.pathname === '/health') {
      return jsonResponse(
        {
          ok: true,
          service: 'india-rto-explorer-proxy',
          upstream: UPSTREAM,
          checkedAt: new Date().toISOString(),
        },
        200,
        env,
        origin,
        0,
      );
    }

    const bypassCache = url.searchParams.get('refresh') === '1';
    const cache = caches.default;
    const cacheKey = new Request(`${url.origin}${url.pathname}?${(() => {
      const p = new URLSearchParams(url.searchParams);
      p.delete('refresh');
      p.sort();
      return p.toString();
    })()}`, { method: 'GET' });

    if (!bypassCache) {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const res = new Response(hit.body, hit);
        Object.entries(corsHeaders(env, origin)).forEach(([k, v]) => res.headers.set(k, v));
        res.headers.set('X-Cache', 'HIT');
        return res;
      }
    }

    const rawStateCode = (url.searchParams.get('stateCode') || '').toUpperCase();
    const stateCode = rawStateCode === 'OD' ? 'OR' : rawStateCode === 'TS' ? 'TG' : rawStateCode;
    const rtoCode = url.searchParams.get('rtoCode') || '0';
    const currentYear = String(new Date().getFullYear());
    const year = url.searchParams.get('year') || currentYear;

    if (!VALID_STATE.test(stateCode)) {
      return jsonResponse({ error: 'Invalid stateCode (expected 2 uppercase letters)' }, 400, env, origin);
    }
    if (!VALID_RTO.test(rtoCode)) {
      return jsonResponse({ error: 'Invalid rtoCode (expected integer)' }, 400, env, origin);
    }
    if (!VALID_YEAR.test(year)) {
      return jsonResponse({ error: 'Invalid year' }, 400, env, origin);
    }

    try {
      let payload;
      let ttl = 1800; // 30 min default

      if (url.pathname === '/api/rtos') {
        const data = await fetchUpstream(`/json_rtos?stateCode=${stateCode}`);
        payload = { source: 'parivahan-live', fetchedAt: new Date().toISOString(), stateCode, rtos: data };
        ttl = 86400;
      } else if (url.pathname === '/api/count') {
        const q = `stateCode=${stateCode}&rtoCode=${rtoCode}&toYear=${year}&fromYear=${year}&timePeriod=2&fitnessCheck=0&vehicleType=&archiveTypeAC=ACTIVE_COMPLIANT&archiveTypeANC=ACTIVE_NON_COMPLIANT&archiveTypePA=&archiveTypeTA=&archiveTypeNA=&viewModes=registration`;
        const data = await fetchUpstream(`/publicdashboard/vahan/registration/dashboardcount?${q}`);
        payload = {
          source: 'parivahan-live',
          fetchedAt: new Date().toISOString(),
          stateCode,
          rtoCode: Number(rtoCode),
          total: parseIndianNumber(data?.totalTransactions),
          raw: data?.totalTransactions ?? null,
        };
      } else if (url.pathname === '/api/series') {
        const data = await fetchUpstream(`/publicdashboard/vahandashboard/durationWiseRegistrationTable?${COMMON_PARAMS(stateCode, rtoCode, year, 2)}`);
        payload = {
          source: 'parivahan-live',
          fetchedAt: new Date().toISOString(),
          stateCode,
          rtoCode: Number(rtoCode),
          series: Array.isArray(data)
            ? data.map((row) => ({ year: row.year, count: row.registeredVehicleCount })).sort((a, b) => a.year - b.year)
            : [],
        };
      } else if (url.pathname === '/api/breakdown') {
        const q = COMMON_PARAMS(stateCode, rtoCode, year, 0);
        const [fuel, cls] = await Promise.all([
          fetchUpstream(`/publicdashboard/vahandashboard/fueltypedonutchart?${q}`),
          fetchUpstream(`/publicdashboard/vahandashboard/classdistribution?${q}`),
        ]);
        payload = {
          source: 'parivahan-live',
          fetchedAt: new Date().toISOString(),
          stateCode,
          rtoCode: Number(rtoCode),
          year: Number(year),
          fuel,
          vehicleClass: cls,
        };
      } else if (url.pathname === '/api/state-summary') {
        const qCount = `stateCode=${stateCode}&rtoCode=${rtoCode}&toYear=${year}&fromYear=${year}&timePeriod=2&fitnessCheck=0&vehicleType=&archiveTypeAC=ACTIVE_COMPLIANT&archiveTypeANC=ACTIVE_NON_COMPLIANT&archiveTypePA=&archiveTypeTA=&archiveTypeNA=&viewModes=registration`;
        const qSeries = COMMON_PARAMS(stateCode, rtoCode, year, 2);
        const qYear = COMMON_PARAMS(stateCode, rtoCode, year, 0);
        const [countRes, seriesRes, fuelRes, classRes] = await Promise.all([
          fetchUpstream(`/publicdashboard/vahan/registration/dashboardcount?${qCount}`),
          fetchUpstream(`/publicdashboard/vahandashboard/durationWiseRegistrationTable?${qSeries}`),
          fetchUpstream(`/publicdashboard/vahandashboard/fueltypedonutchart?${qYear}`),
          fetchUpstream(`/publicdashboard/vahandashboard/classdistribution?${qYear}`),
        ]);
        payload = {
          source: 'parivahan-live',
          fetchedAt: new Date().toISOString(),
          stateCode,
          rtoCode: Number(rtoCode),
          year: Number(year),
          total: parseIndianNumber(countRes?.totalTransactions),
          series: Array.isArray(seriesRes)
            ? seriesRes.map((r) => ({ year: r.year, count: r.registeredVehicleCount })).sort((a, b) => a.year - b.year)
            : [],
          fuel: fuelRes,
          vehicleClass: classRes,
        };
      } else {
        return jsonResponse({ error: 'Not found' }, 404, env, origin);
      }

      const response = jsonResponse(payload, 200, env, origin, ttl);
      response.headers.set('X-Cache', 'MISS');
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
      return response;
    } catch (err) {
      return jsonResponse(
        {
          error: 'Parivahan upstream unreachable',
          detail: err instanceof Error ? err.message : String(err),
          upstream: UPSTREAM,
        },
        502,
        env,
        origin,
        0,
      );
    }
  },
};
