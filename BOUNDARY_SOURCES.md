# Boundary source and verification | Vahan Atlas 2.2

Reviewed 30 December 2026. This documents the display basis and technical verification; it is not a certificate from the Government of India or a new licence.

## Official source and reuse

- Source: Survey of India, Government of India. [Administrative Boundary Data Base (ABDB)](https://surveyofindia.gov.in/pages/administrative-boundary-data-base-abdb-).
- [State, district and subdistrict archive](https://surveyofindia.gov.in/documents/State_District_Subdistrict_PAN%20INDIA.rar); only the complete state and district shapefile members were extracted and used. No subdistrict source data is distributed.
- [Metadata archive](https://surveyofindia.gov.in/documents/Metadata_ABDB.zip): state metadata identifier SOI/ABDB/VECTOR/50000/2025/STATE/INDIA, published 6 May 2026. The state and district metadata describe a 1:50,000 source, 12.5 m RMSE, copyright constraints, and adherence to the 2021 geospatial guidelines.
- [International boundary outline (1:16 million)](https://surveyofindia.gov.in/pages/outline-maps-of-india), [reference archive](https://surveyofindia.gov.in/documents/Outline_of_India.rar). The outline shapefile DBF was updated 17 November 2026.
- [2021 DST geospatial guidelines, paragraph 8(xiii)](https://onlinemaps.surveyofindia.gov.in/GeospatialGuidelines.aspx) establish SoI boundaries as the standard and permit their digital display and printing. This is the specific basis for publishing the generalised display geometry. The [general SoI website copyright policy](https://surveyofindia.gov.in/pages/copyright-policy) reserves rights and requests written permission for reproduction. We do not assert an ODbL, Creative Commons or GODL licence for SoI material or a blanket right to redistribute the source archives, and have not obtained separate written permission. For redistribution beyond map display, confirm terms directly with SoI (helpdesk@soi.gov.in).
- [Official English political map, 13th edition 2026](https://surveyofindia.gov.in/pages/political-map-of-india) is a further visual reference. The numeric comparison below used the official vector outline.

### Inputs (SHA-256)

| File | SHA-256 |
|---|---|
| State_Boundary.shp | e67283964a1d8e259c1cf5655ef52406fbf4997233a2aea48b90664b28dde3ac |
| District_Boundary.shp | 5b92a7f1d8fe1c6f55c6a30fa62265d4036f100a1255dc60facaee01d305ffa5 |
| Metadata_ABDB.zip | 1a14716b73f00fc8391f2708a7975c2f2c1ad4a4e91aafb6dce6546a039e9514 |
| Outline_of_India.rar | 1b4be557f43c56a9d6fd4d6808cc83d86ea74d02c0ff7f2c5cd33b0586d2c16e |
| Published generalised topology | b964f11f9248e29248492d994d7862d6dd2f60db26e12061ec453e24dba3010e |

The full combined archive transfer ended during the subdistrict layer. The state and district members were individually extracted without decompression errors and opened in GDAL, with complete shapefile indices and attributes. The raw archive is not included in this repository.

## Transformation

1. Extract the SoI state and district shapefiles. Preserve every geometry, including four separately named internal disputed state areas and unnamed district records. Keep state/district names and discard unrelated attributes. Normalise the SoI name variants of Kerala, Andaman and Nicobar Islands, and Dadra and Nagar Haveli and Daman and Diu to app names.
2. Use Mapshaper 0.8.39 with combined inputs, Douglas-Peucker tolerance 600 m in source projected CRS, keep-shapes, WGS84 output and TopoJSON quantisation 100,000. Generalisation is for display at dashboard scale; it is not a surveyed boundary.
3. Repair polygon validity using GDAL 3.10.3 MakeValid, rebuild both layers with Mapshaper quantisation 1,000,000. All final state and district geometries passed OGR IsValid. The map distinguishes 36 selectable states/UTs and four internal disputed features without assigning statistical values. District layer contains 810 features including non-district/unnamed areas, not a claim of 810 administrative districts.
4. Validate feature counts, selectable state names, geometry orientation, source hashes and representative territorial points.

## Comparison with SoI official international outline

Union state polygons, reproject to WGS84 for overlays, measure area in equal-area EPSG:6933 (square km). The state ABDB and separate official 1:16m outline have distinct scales and coastline detail.

| Measure | Legacy topology | New generalised SoI ABDB |
|---|---:|---:|
| Outline area | 3,270,263 | 3,270,263 |
| Intersection | 3,257,498 | 3,268,409 |
| Official outline omitted | 12,766 | 1,854 |
| Area outside official outline | 8,994 | 1,771 |
| Official outline covered | 99.610% | 99.943% |

Both datasets include sampled points in Gilgit, Skardu, Aksai Chin and Tawang. The replacement also includes Kavaratti and Sri Vijaya Puram (Port Blair); the coarse outline does not include the particular Port Blair test coordinate, consistent with the limitations of a generalised outline. These checks establish source provenance and approximate geometry agreement, not official approval of the transformed file or a cadastral-grade result. The original topology's author and licence could not be established and its file is replaced in this branch. Earlier Git history remains unchanged.

## OpenStreetMap local maps

OpenStreetMap office points (ODbL 1.0) are independent candidate locations; see src/data/osmOffices.ts for OSM feature links. Manual, limited OSM lookups on 30 December 2026 returned six useful candidate sites in Bengaluru, Mysuru and Pune. Cross-reference each feature name/locality with VAHAN office records. A map listing can be stale and does not certify a particular counter or jurisdiction. No Google-derived location is used for the new markers. Only these interior city points are eligible for local Leaflet street maps (bounded pan and zoom 15-19). Standard OSM tiles may use a different portrayal of political boundaries, so they are not used for the national or state choropleth. Other offices keep the search link and directory information; no speculative marker is placed.

OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright), [tile policy](https://operations.osmfoundation.org/policies/tiles/). Leaflet is BSD-2-Clause. Tile requests occur on user action; browser caching is respected. No bulk tile download or public geocoding API integration.
