/**
 * Hardened Cloudflare Worker CORS Proxy for MoRTH Parivahan Analytics (V2.0)
 *
 * Features:
 *   - Strict endpoint & parameter allowlisting (OR/TG upstream mapping)
 *   - In-flight request deduplication (prevents upstream thundering herd)
 *   - Timeout + single controlled retry
 *   - Upstream JSON shape validation
 *   - Safe error responses (never leaks stack traces or internal URLs)
 *   - Edge caching with optional ?refresh=1 bypass
 */

const UPSTREAM = 'https://analytics.parivahan.gov.in/analytics';
const inFlight = new Map();

const VALID_STATE = /^[A-Z]{2}$/;
const VALID_RTO = /^\d{1,4}$/;
const VALID_YEAR = /^20\d{2}$/;

const ALLOWED_STATES = new Set([
  'AN', 'AP', 'AR', 'AS', 'BR', 'CG', 'CH', 'DD', 'DL', 'GA', 'GJ', 'HP', 'HR',
  'JH', 'JK', 'KA', 'KL', 'LA', 'LD', 'MH', 'ML', 'MN', 'MP', 'MZ', 'NL', 'OR',
  'PB', 'PY', 'RJ', 'SK', 'TN', 'TR', 'TG', 'UK', 'UP', 'WB',
]);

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

function corsHeaders(env, origin) {
  const allowed = (env.ALLOWED_ORIGIN || '*').split(',').map((s) => s.trim());
  const allowOrigin =
    allowed.includes('*') ? '*' : allowed.includes(origin) ? origin : allowed[0] || '*';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(body, status, env, origin, cacheSeconds = 0) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...corsHeaders(env, origin),
  };
  headers['Cache-Control'] =
    cacheSeconds > 0 && status === 200
      ? `public, s-maxage=${cacheSeconds}, max-age=${Math.min(cacheSeconds, 300)}`
      : 'no-store';
  return new Response(JSON.stringify(body), { status, headers });
}

function parseIndianNumber(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  if (typeof raw !== 'string') return 0;
  const cleaned = raw.replace(/[^0-9]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

async function fetchUpstream(path, timeoutMs = 10000) {
  if (inFlight.has(path)) return inFlight.get(path);

  const task = (async () => {
    for (let attempt = 0; attempt <= 1; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(`${UPSTREAM}${path}`, {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'VahanAtlas-Proxy/2.0',
          },
        });
        if (!res.ok) throw new Error(`HTTP_${res.status}`);
        const text = await res.text();
        if (!text || text.trim().startsWith('<')) throw new Error('NON_JSON');
        return JSON.parse(text);
      } catch (err) {
        if (attempt === 1) throw err;
        await new Promise((r) => setTimeout(r, 300));
      } finally {
        clearTimeout(timer);
      }
    }
  })().finally(() => {
    inFlight.delete(path);
  });

  inFlight.set(path, task);
  return task;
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
        { ok: true, service: 'vahan-atlas-proxy', version: '2.0.0', checkedAt: new Date().toISOString() },
        200,
        env,
        origin,
        0,
      );
    }

    const bypassCache = url.searchParams.get('refresh') === '1';
    const cache = caches.default;
    const normalizedParams = new URLSearchParams(url.searchParams);
    normalizedParams.delete('refresh');
    normalizedParams.sort();
    const cacheKey = new Request(`${url.origin}${url.pathname}?${normalizedParams.toString()}`, { method: 'GET' });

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
    const year = url.searchParams.get('year') || String(new Date().getFullYear());

    if (!VALID_STATE.test(stateCode) || !ALLOWED_STATES.has(stateCode)) {
      return jsonResponse({ error: 'Invalid state code' }, 400, env, origin);
    }
    if (!VALID_RTO.test(rtoCode)) {
      return jsonResponse({ error: 'Invalid RTO identifier' }, 400, env, origin);
    }
    if (!VALID_YEAR.test(year)) {
      return jsonResponse({ error: 'Invalid year' }, 400, env, origin);
    }

    try {
      let payload;
      let ttl = 1800;

      if (url.pathname === '/api/rtos') {
        const data = await fetchUpstream(`/json_rtos?stateCode=${stateCode}`);
        if (!Array.isArray(data)) throw new Error('BAD_SCHEMA');
        payload = { source: 'parivahan-live', fetchedAt: new Date().toISOString(), stateCode, rtos: data };
        ttl = 86400;
      } else if (url.pathname === '/api/count') {
        const q = `stateCode=${stateCode}&rtoCode=${rtoCode}&toYear=${year}&fromYear=${year}&timePeriod=2&fitnessCheck=0&vehicleType=&archiveTypeAC=ACTIVE_COMPLIANT&archiveTypeANC=ACTIVE_NON_COMPLIANT&archiveTypePA=&archiveTypeTA=&archiveTypeNA=&viewModes=registration`;
        const data = await fetchUpstream(`/publicdashboard/vahan/registration/dashboardcount?${q}`);
        const total = parseIndianNumber(data?.totalTransactions);
        if (!total || total < 0) throw new Error('BAD_SCHEMA');
        payload = { source: 'parivahan-live', fetchedAt: new Date().toISOString(), stateCode, rtoCode: Number(rtoCode), total };
      } else if (url.pathname === '/api/state-summary') {
        const qCount = `stateCode=${stateCode}&rtoCode=${rtoCode}&toYear=${year}&fromYear=${year}&timePeriod=2&fitnessCheck=0&vehicleType=&archiveTypeAC=ACTIVE_COMPLIANT&archiveTypeANC=ACTIVE_NON_COMPLIANT&archiveTypePA=&archiveTypeTA=&archiveTypeNA=&viewModes=registration`;
        const [countRes, seriesRes] = await Promise.all([
          fetchUpstream(`/publicdashboard/vahan/registration/dashboardcount?${qCount}`),
          fetchUpstream(`/publicdashboard/vahandashboard/durationWiseRegistrationTable?${commonParams(stateCode, rtoCode, year, 2)}`),
        ]);
        const total = parseIndianNumber(countRes?.totalTransactions);
        if (!Array.isArray(seriesRes)) throw new Error('BAD_SCHEMA');
        payload = {
          source: 'parivahan-live',
          fetchedAt: new Date().toISOString(),
          stateCode,
          rtoCode: Number(rtoCode),
          year: Number(year),
          total,
          series: seriesRes.map((r) => ({ year: Number(r.year), count: Number(r.registeredVehicleCount || 0) })).sort((a, b) => a.year - b.year),
        };
      } else {
        return jsonResponse({ error: 'Endpoint not found' }, 404, env, origin);
      }

      const response = jsonResponse(payload, 200, env, origin, ttl);
      response.headers.set('X-Cache', 'MISS');
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
      return response;
    } catch {
      return jsonResponse({ error: 'Upstream data source temporarily unavailable' }, 502, env, origin, 0);
    }
  },
};
