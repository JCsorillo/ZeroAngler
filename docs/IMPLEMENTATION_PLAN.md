# ZeroAngler implementation plan

## Working agreement

- Repository: JCsorillo/ZeroAngler
- Default branch: main
- Direct-to-main workflow only; do not create branches or pull requests.
- Treat the extracted v1.0.0 archive as the baseline source of truth.
- Preserve existing local records and backup compatibility.

## Immediate source import

Import the supplied archive as an extracted source tree, not as a nested ZIP:
- `src/`
- `tests/`
- `build.py`
- `CHANGELOG.md`
- `README.md`
- Generated `dist/` assets where required for deployment.
- Exclude local caches, temporary files, personal backups and test screenshots.

## v1.1.0 — Foundation

1. Establish source-controlled baseline and document exact current behavior.
2. Add a versioned IndexedDB migration path before changing stores.
3. Make weather and marine timestamps/data availability visible.
4. Handle partial marine responses and missing hourly values without invalid indexing.
5. Add tide observation metadata: type, observed time, matched model event, offset, location and recorded-at time.
6. Show observation count, age and confidence; do not imply timing offset corrects tide height.
7. Improve location search, GPS permission messaging, manual pin and saved-spot UX.
8. Add explicit privacy defaults and ensure no spot is published by default.
9. Add test fixtures for stale cache, missing tide, malformed API responses and date boundaries.
10. Build and test at narrow mobile widths and on actual Android/iOS browsers.

## v1.2.0 — Technique and approach profiles

Model equipment method separately from fishing approach:
- Method: spinning or baitcasting.
- Approach: lure or bait-and-wait.
- Store rod length, power, action, rated casting range, reel type, line and leader.
- Store lure family/weight or bait, hook, rig and sinker configuration.
- Validate total casting weight against the rod manufacturer's rating.
- Never recommend gear outside entered specifications.

## v1.3.0 — Personal intelligence

- Trip plans and actual trip records.
- Catch and zero-catch sessions.
- Species and lure/bait outcomes.
- Spot-specific historical conditions.
- Sample-size-aware summaries.
- Optional species guide with source and license provenance.

## v1.4.0 — Public launch

- Curated admin-managed affiliate product catalog.
- Visible affiliate disclosure near product links.
- Price last-checked timestamp and original merchant destination.
- Privacy policy, terms, safety disclaimer and copyright notices.
- Commercial permission or replacement for every monetized data provider.
- Security, accessibility, performance and real-device QA.

## Later releases

Optional accounts, cloud synchronization, controlled public spot sharing and international data providers are deliberately deferred until the local-first core is reliable.

## Release gate

A release is not complete until core tests pass, build succeeds, the production bundle is inspected, critical flows work on a real phone, privacy and attribution are accurate, and the previous deployable build can be restored.
