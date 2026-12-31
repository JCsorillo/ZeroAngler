# ZeroAngler

An installable, local-first fishing forecast and gear-planning web app. ZeroAngler combines weather, marine conditions, tide observations and solunar windows with fishing-trip records, technique-aware gear guidance and a curated affiliate tackle shop.

## Product direction

- Public access; accounts are optional and planned for a later stage.
- Philippines-first, with international expansion later.
- Private fishing spots by default.
- Local-first use without mandatory registration.
- Spinning and baitcasting methods, with lure fishing and bait-and-wait approaches.
- Curated affiliate products from trusted stores for the first public release, subject to commercial data licensing.

See [PROJECT_PLAN.md](docs/PROJECT_PLAN.md) for the approved product specification, architecture principles, roadmap and privacy requirements.

## Build and run

```bash
python3 build.py
python3 -m http.server -d dist 8080
node tests/core.test.js
```

Open `http://localhost:8080`. HTTPS is required for browser geolocation and normal PWA installation outside localhost.

The build script needs Pillow to regenerate icon assets. The repository includes the existing generated `dist/` output.

## Current baseline

The imported v1.0.0 prototype includes:
- GPS location, town search, map pin and saved spots.
- Seven-day forecast, planning score, best windows and hourly weather.
- Modeled tide curve and manual high/low tide timing observations.
- Solunar periods and moon information.
- A basic spinning jig-head suggestion.
- Local trip journal, photo compression, catch patterns and backup/restore.
- PWA manifest and service worker.

## Known limitations

- Tide calibration shifts event timing only; it does not correct tide height or tidal range.
- Planning scores and tackle advice are heuristics, not validated catch probabilities.
- Marine model accuracy can be limited near coasts, rivers and estuaries.
- Records are local to the browser; there is no cloud synchronization yet.
- Open-Meteo free access is non-commercial. A suitable commercial license or replacement provider is required before affiliate promotion or other commercial use.
- Map tiles are governed by the selected tile provider's usage terms.

## Engineering rules

- Work directly on `main`; no feature branches or pull requests.
- Preserve existing user data and working behavior.
- Run tests and build checks before committing.
- Do not commit secrets, private fishing coordinates, trip exports or personal photos.
- Increment the service-worker cache version whenever cached assets change.
