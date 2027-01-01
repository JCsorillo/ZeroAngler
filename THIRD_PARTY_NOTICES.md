# Third-party notices

ZeroAngler contains or loads third-party software and services. Their licenses and terms remain separate from the copyright notice covering original ZeroAngler code.

## SunCalc

The bundled `src/suncalc.js` is SunCalc by Vladimir Agafonkin ([@mourner](https://github.com/mourner)), used for sun and moon calculations.

- Upstream: https://github.com/mourner/suncalc
- License: BSD 2-Clause
- Retain the upstream copyright and license conditions in source and binary distributions.

## Runtime services and assets

- Open-Meteo weather, marine and geocoding APIs: subject to the provider's current terms and attribution requirements. Free access is non-commercial; obtain a suitable commercial license or use a replacement before monetization.
- OpenStreetMap map data and tile infrastructure: attribution and tile usage requirements apply separately. Do not assume the public tile server is an unrestricted production CDN.
- Leaflet (loaded from cdnjs when the map is opened): retain its license and follow CDN/provider terms.
- Google Fonts (Barlow): subject to the applicable font license and service terms.

## Content and merchant links

Fish photographs, species reference material, product images, product descriptions, merchant names and affiliate links must be used only with appropriate permissions and according to their respective terms. The ZeroAngler copyright notice does not cover or sublicense those assets or data.


## Fish identification

- **Fishial Recognition API v2** is used for optional, user-consented fish identification. Its API is called server-side through a ZeroAngler Supabase Edge Function. Fishial's published API documentation describes short-lived bearer tokens, species candidates and confidence values, and notes that scans may be added to an API-key-configured upload folder. Review Fishial's current terms and privacy policy before enabling API credentials. See [docs/FISH_SCAN.md](docs/FISH_SCAN.md).
