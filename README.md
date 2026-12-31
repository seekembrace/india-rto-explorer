# RTO Atlas | India Vehicle Registrations & RTO Explorer (V2.3)

An independent, map-first web application hosted on **GitHub Pages** that visualises Indian vehicle registration statistics from MoRTH's **Parivahan Analytics** (`analytics.parivahan.gov.in`) alongside RTO office details via Google Maps embeds.

> **Disclaimer:** RTO Atlas is an independent public data visualisation project. Registration statistics are sourced from MoRTH's Parivahan Analytics platform. This website is not affiliated with or endorsed by the Government of India.

## Details panel and map interactions

Desktop details panel has a keyboard-accessible divider (380px to 55% of window, double-click to reset, remembered width). The map refits around its controls and distinguishes clicks from drags. The Overview follows one selected reporting period, with distribution counts, the leading five locations, a full ranking and collapsed additional services. A year-on-year comparison is shown only for consecutive complete years.

## V2.3 · Responsive atlas and offline lookup

Unified period, fixed category colours, mobile map and accessible bottom sheet, consolidated period selector and compact services. Browser-only nearest mapped office lookup, full missing-pin register with CSV, Census 2011 historical population denominator, local shareable PNG cards, and an installable app caching the validated static snapshot. No new map coordinates have been added without documented permission. No increase to Parivahan requests. Close other app tabs and reopen to activate an updated offline snapshot.

## V2.2.2 · RTO Atlas

The independent project is now named RTO Atlas. VAHAN remains the official government data source. Existing bookmarks, recent searches and proxy configuration are preserved.

## V2.2.1 · Official government boundaries and Google Maps

India’s choropleth uses generalised official Survey of India ABDB geometry (36 state/UT features plus four separately labelled internal disputed areas; 810 district-layer records). Source metadata publication 6 May 2026, state and district DBF update 17 November 2026, archive last modified 30 November 2026, retrieved and checked 30 December 2026. [Official ABDB catalogue](https://surveyofindia.gov.in/pages/administrative-boundary-data-base-abdb-) · [boundary audit](BOUNDARY_SOURCES.md).

Google Maps office embeds, 92 existing custom RTO marker locations and external navigation links are restored. Approximate pins are coloured amber. The [Sources page](https://seekembrace.github.io/india-rto-explorer/sources.html#india-map) links the actual government data files, metadata, official political map, relevant policies and office contacts.

## V2.1.1 · Sources and privacy

[Sources and privacy](https://seekembrace.github.io/india-rto-explorer/sources.html) · [Data register](DATA_LICENSE.md) · [Office review](OFFICE_SOURCES.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

All three CSV downloads append source, URL and retrieval information. Office maps load on request in V2.1.1; embedded Google Maps is restored in V2.2.1. The scheduled client stops new upstream calls after access denial, unexpected HTML or exhausted 429 retries. Review the open permissions in the data register before expanding collection.

## V2.1 Highlights

[Coverage dashboard](https://seekembrace.github.io/india-rto-explorer/#coverage) · [Karnataka coverage](https://seekembrace.github.io/india-rto-explorer/#KA?tab=coverage) · [Compare two newly added profiles](https://seekembrace.github.io/india-rto-explorer/#compare=KA-06,KA-07?year=5y)

At release, 67 of 72 Karnataka records have positive counts. All 67 have fuel and class profiles for the five reporting years and active fleet. The other five report zero active vehicles. Place IDs link to map listings. Locality PIN codes do not establish jurisdiction. New pins are approximate, including those reconstructed from local Plus Codes. Where available, each sourced contact links to its government directory. Check the source before travelling.

- **Expanded, Validated Data Coverage:**
  - **36/36 States & Union Territories** with exact per-year (`2022–2026 YTD`), **5-year aggregate**, and **Active Fleet (`timePeriod=2`)** fuel & vehicle class distributions.
  - **1,403 / 1,676 directory entries verified** with real office-level counts and annual series (**0 unavailable**; non-registering fitness/checkpost facilities, zero-active offices, and state-total fallbacks are explicitly classified in `public/data/coverage.json`, never estimated).
  - **135 RTO profiles at release** with full lazy-loaded multi-year (`2022–2026` + Active Fleet) JSON breakdowns under `public/data/rtos/`.
- **Versioned Dataset Structure (`public/data/`):**
  - `manifest.json` (schema v2.0.0, dynamic reporting years, independent timestamps, counts)
  - `national.json`, `states.json`, `rtos.json`, `coverage.json`
  - `states/<ST>.json` (lazy per-state office summaries)
  - `rtos/<OFFICE_ID>.json` (lazy individual office breakdowns)
- **Data freshness**. Manual checks show separate active counts. Charts, rankings and comparison tables share one stored snapshot.
- **Timeframe Consistency:** Switching between `YTD`, `Previous Year`, `5Y (2022 to 2026 YTD)`, `Active Fleet`, or any individual year updates counts, EV share, 2W share, fuel/class distributions, and rankings consistently. Unavailable periods show `"Data unavailable for this period."` rather than substituting another year or displaying `0%`.
- **Upgraded Universal Search & Navigation:** Exact-match priority (`KA1` returns `KA-01` first), local full-plate prefix extraction (`KA41AB1234` discards vehicle suffix immediately), historical city aliases (`Bangalore` / `Bengaluru`, `OR-02` / `OD-02`, `TG-09` / `TS-09`), `BH series` explainer, typo tolerance, recent searches, and real `pushState` browser Back/Forward history (`#KA-41`, `#KA?metric=evShare`, `#compare=KA-41,KA-05`).
- **36-State Dynamic Cultural Themes & Vernacular Typography:** Every state/UT applies a researched heritage color palette across backgrounds, maps, and charts alongside its standalone *italic* native-script name and the verified **Karnataka State Flag** (*Haladi-Kempu* 3:2 bicolor).
- **Analytics, Rankings & Comparison:** Sortable all-36-state rankings with region filter and CSV export, side-by-side comparison of 2 to 5 states/RTOs, and bar/line annual trend charts with data table & CSV download.

## Resolved & Unresolved Code Mappings

| Alias | Resolved VAHAN Office | Note |
|---|---|---|
| `OR-*` | `OD-*` | Upstream Parivahan code for Odisha |
| `TG-*` | `TS-*` | Upstream Parivahan code for Telangana |
| GA-01, WB-02, WB-06, HP-01 | Unresolved | Administrative association requires documentary evidence |
| `AP-39` | Unresolved | Statewide Andhra Pradesh registration prefix; not mapped to a single office |

## Development & Verification

```bash
npm install
npm run dev
npm run typecheck   # TypeScript verification
npm run test        # Vitest unit tests
node scripts/test-recovery.mjs
npm run test:data   # Mandatory reconciliation & coverage validator
npm run build       # Production build (dist/)
```

For authorised refreshes of MoRTH Parivahan Analytics data, run the following commands. Respect access restrictions and never switch networks to evade a block.

```bash
node scripts/sync_vahan.mjs
npm run test:data
```

## Snapshot operations

Follow the optional dataset path in public/data/manifest.json relative to public/data. When omitted, the original files at the root are active. Each new sync stages a separate version, validates it and switches the manifest by rename. Roll back by reverting the snapshot commit. The original dataset is retained for compatibility. Files in previous versions are historical and never merged into a fresh version.

The daily workflow calls Pages with the validated commit, checks the deployed revision and compares the live manifest byte for byte. Failed retrievals retain complete states with their original timestamps. A reporting year mismatch or loss of all fresh states blocks publication. See the Actions summary for each attempt.

VAHAN_CONCURRENCY limits simultaneous upstream requests (default 3, maximum 6). Same-day retries in the same workspace reuse completed requests in .vahan-cache until success. For a malformed response clear the affected checkpoint before retrying. A new hosted runner starts fresh. Counts are snapshot observations. The validator reports small active fleet discrepancies (one vehicle per state at most, five nationally) and rejects office-level differences.

## Registration series evidence reviewed 28 December 2026

- [West Bengal Transport Department](https://transport.wb.gov.in/governance-services/vehicle-registration/) groups WB-02 and WB-06 under PVD Kolkata, separately from the two-wheeler series. Its table does not establish that the WB-01 and WB-05 VAHAN counts represent these prefixes.
- [Himachal Pradesh Motor Vehicles Rules, page 46](https://himachal.nic.in/ControlsAsync/ViewFTPFile?qs=KI3gZ53zz1yE7zQVTWhaOzP%2Beb3cLZ68p63GiWXU6hxPv4lhhQJE0Stvwql6uwkP3VAH53czogHOU17S%2F3Oew%2F2KaNIppPfG#page=58) identify HP-01 in connection with contract carriages. A unique Shimla office has not been established.
- GA-01 remains unresolved pending an official link to a VAHAN reporting unit.

Scheduled at 03:30 UTC (09:00 IST). Monday to Saturday use `node scripts/sync_vahan.mjs --daily`. Sundays and reporting year transitions refresh the directory and all base counts except complete profiles carried forward as a unit. On same-year runs, up to 20 missing profiles enter the expansion queue alongside the oldest 20 detailed records (120 on full runs). Rate limiting, incomplete state returns or failed checks can delay publication. The previous snapshot stays active if validation fails.

Individual office cards use their own observation timestamps. State totals and district boundaries do not imply an office jurisdiction. The Coverage view distinguishes listed addresses, approximate or verified pins, government contact links and statistical profiles.
