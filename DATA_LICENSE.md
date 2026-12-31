# Data sources and reuse | V2.2.1

Reviewed 30 December 2026. This register records known terms and open questions. It grants no new licence over software, data or branding.

## Registration figures and reporting offices

Credit the Ministry of Road Transport and Highways, India, [Parivahan Analytics, VAHAN](https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan). The [copyright policy](https://analytics.parivahan.gov.in/analytics/copyright) permits accurate reproduction with prominent acknowledgement, subject to restrictions on misleading or derogatory use and an exception for separately copyrighted third-party works. Follow the [link policy](https://analytics.parivahan.gov.in/analytics/hyperlink). Open source pages separately and never frame them. The department requests notification of links.

The snapshot manifest identifies the source and batch times. Individual observations can be older. RTO Atlas normalises names, combines fuel and class categories and calculates ratios and rankings. No blanket Government Open Data Licence is assumed.

### Automated collection

The daily and weekly jobs request aggregate data from analytics.parivahan.gov.in. The [MoRTH data sharing policy](https://www.morth.gov.in/sites/default/files/circulars_document/Data-Sharing-policy-20082025-merged.pdf) describes formal API access. Permission for these particular scheduled requests remains unconfirmed. Obtain confirmation of endpoint, cadence and volume from the operator before expanding automation. No personal records should be collected.

The synchroniser uses same-day checkpoints, bounded concurrency and shared backoff with Retry-After. After denial, HTML or exhausted 429 retries it stops new requests for that client. Requests already in flight can finish. A later scheduled run creates a new client. Investigate repeated blocks and pause the schedule if necessary.

## Office locations

See the [office review](OFFICE_SOURCES.md). Google [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) exempt Place IDs from caching limits. This does not grant rights over nearby address, coordinate or listing data. The original acquisition method is unclear. Confirm source-specific terms before reuse. Google Maps office embeds, Place ID links and the existing 92 curated coordinates have been restored at the user’s request. Approximate pins remain identified. Their provenance and field-level reuse rights are still unresolved; the restoration does not establish clearance. National and state boundaries remain sourced from Survey of India.

## Boundaries

The original topology has been replaced by generalised official Survey of India Administrative Boundary Database (ABDB) state and district layers. The state and district metadata was published 6 May 2026, the source DBFs were updated 17 November 2026, and the official archive reports an HTTP last-modified date of 30 November 2026. The files were retrieved on 30 December 2026 from the [official ABDB catalogue](https://surveyofindia.gov.in/pages/administrative-boundary-data-base-abdb-). See [boundary audit and reproduction basis](BOUNDARY_SOURCES.md). Digital display and printing are permitted by paragraph 8(xiii) of the 2021 DST guidelines. The product metadata retains copyright; this is not a blanket open-data licence or permission to distribute the raw archives. Do not infer RTO jurisdiction from this file.

## Project identity and requests

RTO Atlas is an independent project. No trademark clearance or government endorsement is claimed. [Report a correction or rights concern](https://github.com/seekembrace/india-rto-explorer/issues/new) using public information only.

## Census denominator and offline lookup

The 2011 population counts are enumerated Census figures, reprinted in [National Health Profile 2021, table 1.1.2(a)](https://cbhidghs.mohfw.gov.in/sites/default/files/NHP/National-health-2021.pdf#page=39). The AP/Telangana split, Jammu/Kashmir/Ladakh split and merged DD total use the government sources linked on the Sources page. No projections are used; the ratio uses a historical denominator and is not a contemporary ownership rate. Office jurisdictions are unavailable.

Offline lookup caches the existing public snapshot and official display geometry, not Google imagery; no additional upstream collection is performed. The missing-pin register uses actual directory entries, with no new coordinates added until source and reuse terms are documented. Location is used only in browser memory after a user request; it is not persisted by the application.
