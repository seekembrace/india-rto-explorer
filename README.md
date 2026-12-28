# India Vehicle Registrations & RTO Explorer (Vahan Atlas)

An interactive, map-first web application hosted on **GitHub Pages** that visualizes official Indian vehicle registration data from MoRTH's **Parivahan Analytics** (`analytics.parivahan.gov.in`) alongside real-world RTO office details via keyless Google Maps embeds.

## Features (v1)

- **Interactive Two-Level India Map (`d3-geo` + TopoJSON):**
  - **State/UT View:** All 36 Indian States & Union Territories (including Ladakh, J&K, Telangana, and merged DNHDD) with metric switching (**Total Active**, **2026 YTD**, **EV Share %**, **2W Share %**) and quick-jump pills for smaller UTs.
  - **State Drill-Down & RTO View:** Smooth zoom into any state showing district boundaries, clickable mapped RTO pins, and a filterable directory of active MoRTH offices.
- **Universal Instant Search:** Search by RTO code (`KA 41`, `MH-12`, `OR-02`, `TG-09`), locality/office name (`Jnanabharathi`), state, or 6-digit pincode (`560110`, `560060`) with keyboard navigation.
- **Vahan Breakdowns & Trends:** Fuel/EV split (Petrol, Diesel, Electric, CNG/LPG, Hybrid), Vehicle Class split (2W, Cars/LMV, 3W/E-Rickshaw, Commercial/Heavy, Tractor/Agri), interactive annual bar chart, and timeframe filters (**YTD / Last Full Year / 5Y / All-Time**).
- **Actionable RTO Card:** Authentic `IND` HSRP plate header, keyless Google Maps embed + directions link, address, public counter timings, phone/email, jurisdiction pincodes, and direct links to official Parivahan services (**RC Status**, **e-Challan**, **Fancy Number**, **Sarathi DL**, **State Transport Portal**).
- **Hybrid Live Data & Graceful Fallback:**
  - Automatically checks a configurable **Cloudflare Worker CORS proxy** (`worker/`) on every page load for live Parivahan updates.
  - Gracefully falls back to the latest verified static JSON snapshot (`public/data/snapshot.json`) with a clear **Cached Snapshot** badge and IST **"Last updated"** timestamp when the proxy is unconfigured or upstream blocks requests.
- **Polish:** Shareable deep-link URLs (`/#KA-41`, `/#MH-12`, `/#KA`), responsive mobile layout, and light/dark mode (`Cartographic Daylight` / `Midnight Atlas`).

## Local Development

```bash
npm install
npm run dev
```

To refresh the verified snapshot from MoRTH Parivahan Analytics directly (best run on a residential connection if datacenter IPs are blocked):

```bash
node scripts/sync_vahan.mjs
```

## Live CORS Proxy (Optional)

See [`worker/README.md`](worker/README.md) to deploy the included zero-cost Cloudflare Worker proxy and wire it via the in-app **Settings** modal or the `VITE_PROXY_URL` repository variable.

## Attribution & Data Notes

- Data sourced from the **Ministry of Road Transport and Highways (MoRTH) / National Informatics Centre (NIC) — [Parivahan Analytics Portal](https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan)**, reproduced with attribution under the [Parivahan Analytics Copyright Policy](https://analytics.parivahan.gov.in/analytics/copyright).
- India state & district boundaries from `udit-001/india-maps-data` (TopoJSON).
- Upstream Parivahan Analytics API notes: `OD` maps to `OR` (Odisha) and `TS` maps to `TG` (Telangana) upstream; `monthlyCountList` is currently `null` on the public JSON API, so timeframes reflect YTD, last full year, 5-year, and all-time totals.
