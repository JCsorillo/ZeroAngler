# ZeroAngler Product Plan

**Status:** Approved product direction  
**Current baseline:** v1.0.0 prototype  
**Repository:** https://github.com/JCsorillo/ZeroAngler  
**Default branch:** main

## Product vision

ZeroAngler is a local-first, installable fishing-planning and fishing-intelligence web application. It combines location-aware forecasts, tide observations, fishing-trip records, gear guidance and a curated affiliate tackle catalog.

The product helps anglers understand conditions and learn from their own fishing history. It does not promise catches or replace official marine safety information.

## Approved product decisions

- Public access for everyone, with optional accounts in a later release.
- Philippines-first coverage, with international expansion later.
- Fishing spots private by default; explicit optional public sharing later.
- No account required initially; local-first storage.
- Curated affiliate shop included in the first public release, subject to provider licensing and affiliate-program compliance.
- Spinning is the default fishing setup, but gear and recommendations must support multiple approaches.

## Fishing-method model

Fishing method and fishing approach are separate dimensions.

### Methods
- Spinning
- Baitcasting

### Approaches
- Lure fishing
- Bait fishing / bait-and-wait

Valid combinations depend on equipment compatibility. Examples include spinning + lure, baitcasting + lure, and suitable spinning or baitcasting + bait fishing.

The recommendation engine must not force jig-head advice onto bait-and-wait configurations.

## Main application modules

1. **Forecast:** location selection, weather, marine conditions, tide chart, solunar windows, planning score and data freshness.
2. **Explore:** GPS, town search, manual map pins, saved spots and later optional public spots.
3. **Trips:** trip planning, catch and zero-catch logging, photos, notes and conditions snapshots.
4. **Intelligence:** spot-specific history, catch patterns, technique comparisons and sample-size-aware insights.
5. **Fish Guide:** Philippines-first species reference, local names, identification details and conservation information.
6. **Gear:** multiple rod/reel/line profiles, lures, hooks, sinkers, bait and technique-specific recommendations.
7. **Shop:** manually curated affiliate products from trusted stores, outbound merchant links and clear disclosures.
8. **Profile:** preferences, local backup/restore, privacy information and future optional account controls.

## Architecture principles

- Preserve the existing lightweight vanilla JavaScript architecture for the next foundation release.
- Keep the frontend installable as a PWA and usable without an account.
- Use IndexedDB for structured local records; localStorage only for small preferences.
- Use provider adapters for weather, marine, geocoding and map services so providers can be replaced.
- Store forecast snapshots with provider, fetch time, timezone and location metadata.
- Separate forecasts, user observations, historical records and recommendations in both UI and data model.
- Version IndexedDB schema changes and preserve existing v1.0.0 data.
- Add cloud authentication and synchronization only after local-first workflows are stable.
- Never publish a saved fishing spot without an explicit user action.

## Recommended release sequence

### v1.1.0 — Foundation
- Preserve v1.0.0 functionality and records.
- Improve responsive/mobile UI, accessibility and location selection.
- Improve API failure states, cache freshness and forecast provenance.
- Improve tide calibration validation and observation confidence.
- Add robust backup/restore and database migration tests.
- Add project documentation and release checks.

### v1.2.0 — Multi-technique gear and trip records
- Add fishing method and approach selection.
- Add multiple gear profiles.
- Add spinning, baitcasting, lure and bait-and-wait configuration paths.
- Link gear profiles and techniques to trips and catches.
- Add technique-specific validation and tests.

### v1.3.0 — Fishing intelligence
- Improve spot-specific observations and catch history.
- Add zero-catch comparisons and sample-size-aware insights.
- Add trip planning and a Philippines-first species reference.

### v1.4.0 — Public launch and affiliate shop
- Add curated product catalog and outbound merchant links.
- Add affiliate disclosures and price verification timestamps.
- Publish Privacy Policy, Terms of Service, copyright and attribution pages.
- Complete security, accessibility and real-device testing.
- Resolve commercial licensing for weather, marine, map and other providers before monetized use.

### Later releases
- Optional accounts and cloud synchronization.
- Explicit public fishing spot sharing.
- AI fish identification after accuracy and privacy evaluation.
- International provider coverage and additional fishing methods.

## Legal and privacy requirements

- Request GPS only after a user action; manual location selection must always be available.
- Keep saved spots and trip records private by default.
- Explain third-party coordinate requests and data flows.
- Provide local export and deletion controls.
- Do not claim cloud deletion or synchronization before those capabilities exist.
- Disclose affiliate relationships near product links.
- Do not imply that ZeroAngler sells or fulfils products; purchases occur with the merchant.
- Clearly state that forecasts, tide estimates, activity scores and AI suggestions are not guarantees.
- Follow third-party API, map tile, image, fish-data and library licenses.
- Display official safety advisories where a reliable authorized source is integrated; never treat an activity score as a safety clearance.

## Engineering rules

- Work directly on `main`; do not create feature branches or pull requests unless the owner changes this instruction.
- Preserve the previous working state and commit in small, understandable increments.
- Run syntax checks, unit tests, build checks and relevant end-to-end tests before release.
- Do not claim live API or physical-device verification based solely on mocked tests.
- Do not commit secrets, private coordinates, personal trip exports or user photos.
- Keep generated `dist/` output synchronized with source when a release build is committed.
- Bump the service-worker cache version whenever cached application assets change.

## v1.0.0 known limitations to address

- Tide calibration shifts event timing, not predicted tide height or tidal range.
- Planning score and jig-head advice are heuristics, not validated catch probabilities.
- Tide model resolution and nearshore accuracy are limited.
- Trip data is per browser and does not synchronize across devices.
- Open-Meteo free access is non-commercial; affiliate promotion requires a suitable commercial license or replacement provider.
- Map tile use is subject to the tile provider's terms and usage policy.
