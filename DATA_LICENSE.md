# Data sources and reuse | V2.1.1

Reviewed 28 December 2026. This register records known terms and open questions. It grants no new licence over software, data or branding.

## Registration figures and reporting offices

Credit the Ministry of Road Transport and Highways, India, [Parivahan Analytics, VAHAN](https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan). The [copyright policy](https://analytics.parivahan.gov.in/analytics/copyright) permits accurate reproduction with prominent acknowledgement, subject to restrictions on misleading or derogatory use and an exception for separately copyrighted third-party works. Follow the [link policy](https://analytics.parivahan.gov.in/analytics/hyperlink). Open source pages separately and never frame them. The department requests notification of links.

The snapshot manifest identifies the source and batch times. Individual observations can be older. Vahan Atlas normalises names, combines fuel and class categories and calculates ratios and rankings. No blanket Government Open Data Licence is assumed.

### Automated collection

The daily and weekly jobs request aggregate data from analytics.parivahan.gov.in. The [MoRTH data sharing policy](https://www.morth.gov.in/sites/default/files/circulars_document/Data-Sharing-policy-20082025-merged.pdf) describes formal API access. Permission for these particular scheduled requests remains unconfirmed. Obtain confirmation of endpoint, cadence and volume from the operator before expanding automation. No personal records should be collected.

The synchroniser uses same-day checkpoints, bounded concurrency and shared backoff with Retry-After. After denial, HTML or exhausted 429 retries it stops new requests for that client. Requests already in flight can finish. A later scheduled run creates a new client. Investigate repeated blocks and pause the schedule if necessary.

## Office locations

See the [office review](OFFICE_SOURCES.md). Google [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) exempt Place IDs from caching limits. This does not grant rights over nearby address, coordinate or listing data. The original acquisition method is unclear. Confirm source-specific terms before reuse.

## Boundaries

The original commit includes public/data/india.topojson. The application reads state and district objects. The upstream author, edition, licence and conformity with Survey of India boundaries remain unverified. Compare against the official standard under the [DST guidelines](https://dst.gov.in/sites/default/files/Final%20Approved%20Guidelines%20on%20Geospatial%20Data.pdf) and document a licensed source or replace the asset. Do not infer jurisdiction from this file.

## Project identity and requests

Vahan Atlas is an independent project. No trademark clearance or government endorsement is claimed. [Report a correction or rights concern](https://github.com/seekembrace/india-rto-explorer/issues/new) using public information only.
