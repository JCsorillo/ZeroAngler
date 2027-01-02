# ZeroAngler

**Fishing forecasts, trip planning and personal fishing intelligence.**

ZeroAngler is an installable, local-first fishing website with a compact bottom navigation dock and a dedicated footer for product information. It combines weather, marine conditions, modeled tides, solunar windows, saved fishing spots, trip records and gear guidance. The product is Philippines-first, designed for public use, with international expansion planned.

## Brand assets

The production build creates horizontal, square and circular full-wordmark logo variants, square and circular app icons, and landscape/square social preview images. The landscape preview uses generous crop-safe margins so the complete fish head, wordmark and tail remain visible in Messenger and other link previews. The app also shows a branded cold-start splash before handing off to its structure-matched loading skeletons.

## Product principles

- Public access; no account required for core use.
- Philippines-first coverage, with international expansion planned.
- GPS is optional; search and manual map pins remain available.
- Fishing spots are private by default; public sharing must be an explicit opt-in.
- Local-first storage and user-controlled backup/restore.
- Spinning is the initial default, with support planned for baitcasting, lure fishing and bait-and-wait configurations.
- ZeroAngler is designed to run without paid integrations or subscriptions. The Shop is a static catalogue of manually supplied affiliate links; it does not use a product API or database.
- Forecast scores are planning aids, never catch probabilities or safety guarantees.

## Current prototype (v1.8.3)

The supplied prototype includes:
- Current-location detection, town/city search, map pin and saved spots.
- Seven-day weather forecast, hourly weather and planning windows.
- Modeled marine tide curve and user-entered high/low tide observations.
- Moon phase, sunrise/sunset and calculated solunar periods.
- Condition-aware lure and live-bait starting suggestions, with saltwater/freshwater and fishing-location context.
- Interactive Techniques & Rigs Guide covering lure retrieves, topwater, shore and vertical jigging, bottom and float rigs, bait fishing, sabiki, trolling and eging.
- Local trip journal, photo compression, sample-aware personal fishing intelligence, catch/zero-catch comparisons and JSON backup/restore.
- Content-shaped skeleton loading for forecast and trip journal views, matched to the responsive dashboard grid.
- Branded fish-wordmark header and compact mobile controls for smaller screens.
- Installable PWA with a generated web-app manifest, offline-aware service worker, square app icons and a 1200×630 share-preview image built from the full fish wordmark.
- Supabase-backed community with an X-inspired chronological timeline, user profiles, expandable replies, pending posts/comments, reporting and admin moderation. Content is not public until approved.
- Trips use manual fish identification and optional locally stored catch photos; external AI recognition is disabled.
- Protected Admin workspace for Community moderation. Affiliate product administration is dormant while the Shop is paused.
- Shop/affiliate catalogue uses a static list in `src/app.js`; merchants and product links are added manually. Affiliate links can make use of some third-party free APIs commercial—check their terms before enabling monetized links.

## Fish identification and UX safeguards

See [docs/FISH_SCAN_SETUP.md](docs/FISH_SCAN_SETUP.md) for the disabled AI fish-scanning status and manual identification workflow.

## Quick start

Requirements: Python 3 and Pillow for icon generation; Node.js for the core tests.

```bash
python3 build.py
python3 -m http.server -d dist 8080
# Open http://localhost:8080
node tests/core.test.js
```

The `main` branch deploy workflow builds and publishes `dist/` to GitHub Pages after validation. ZeroAngler is a website that can optionally be added to a device's home screen as an app-like PWA. The browser's native installation invitation is shown to eligible visitors on first visit, then after a 14-day cooldown if the site has not been installed. **Install ZeroAngler** in the footer reopens the installation dialog at any time. Supported browsers can show their native install prompt; iOS Safari users can use Share → Add to Home Screen. ZeroAngler does not need a cookie-consent banner for its current functionality: preferences and fishing records are stored locally using browser storage, and no advertising or analytics cookies are set. Deploy the contents of `dist/` to another HTTPS static host if using a different host. HTTPS is required for geolocation. Do not edit generated `dist/index.html` directly; edit `src/` and rebuild.

## SEO and AI search readiness

The production build includes a canonical URL, search description, social sharing metadata, WebApplication structured data, a crawlable HTML introduction, `robots.txt`, an XML sitemap and an informational `llms.txt`. These help search engines and AI-assisted discovery systems understand the public product, but do not guarantee indexing, rankings or citations. Private fishing spots, trip records and pending community content are not published in the sitemap or AI context file.

Submit the sitemap to [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters/) after deployment. See [docs/SEO_SECURITY_AUDIT.md](docs/SEO_SECURITY_AUDIT.md) for the verification checklist, [docs/PRODUCTION_HARDENING.md](docs/PRODUCTION_HARDENING.md) for the current production security register and owner actions, and [SECURITY.md](SECURITY.md) for responsible disclosure and security boundaries.

GitHub Pages does not enforce arbitrary security headers from repository files. Stronger Content Security Policy and other response headers require a compatible CDN or hosting layer; do not assume they are active without checking the live response.

## Repository layout

```text
src/          Website source, styles, calculations and PWA shell
tests/        Core and browser end-to-end tests
docs/         Product plan, research, architecture and legal planning
dist/         Generated deployable assets
build.py      Generates the production build and icons
```

## Development roadmap

1. **v1.1.0 Foundation:** preserve v1.0.0 behavior, improve reliability, location handling, cache/freshness states, tide-observation confidence, migrations and mobile QA.
2. **v1.2.0 Fishing methods:** introduce technique/approach-aware profiles for spinning, baitcasting, lure fishing and bait-and-wait.
3. **v1.3.0 Intelligence expansion:** deeper spot history, species reference data, gear performance and technique-specific comparisons.
4. **v1.4.2 Public launch:** curated affiliate shop, legal pages, provider licensing, privacy/security review and production deployment.
5. **Later:** optional accounts, cloud sync, controlled public spot sharing and international data sources.

See [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md), [docs/FISH_ACTIVITY_RESEARCH.md](docs/FISH_ACTIVITY_RESEARCH.md) and [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

## Known limitations

- The prototype's marine tide data is model-derived; coastal, river and estuary accuracy may be limited.
- Current tide calibration shifts event timing only; it does not correct tide height or tidal range.
- The planning score and tackle advice are heuristics, not validated catch probabilities.
- There is no cloud sync or account system in the prototype; records remain in the browser.
- Weather/marine API terms, map-tile terms and merchant affiliate terms must be checked before monetized public operation. Open-Meteo's free access is non-commercial.
- A PWA cannot guarantee background GPS, emergency delivery or navigation-grade accuracy.

## Fish Scan

Trips includes an optional **Scan fish** camera flow for AI-assisted species suggestions. It opens the rear camera on supported mobile browsers (or allows an image selection), sends a resized, metadata-stripped JPEG to Fishial.AI only after per-scan consent, and lets the angler review or correct the suggested species. The image is not stored in ZeroAngler unless the angler separately opts to attach it to the trip. Fish Scan requires the server-side `FISHIAL_CLIENT_ID` and `FISHIAL_CLIENT_SECRET` Supabase Edge Function secrets; never put them in the public repository. Provider processing and retention are subject to Fishial.AI's terms and API-key settings. The identification is not a safety, edibility or legal-retention determination. See [Fish Scan privacy and safeguards](docs/FISH_SCAN_PRIVACY.md).

## Engineering rules

- Work directly on `main`; no feature branches or pull requests.
- Preserve user data and existing working behavior.
- Run core tests, build checks and browser tests where available before committing.\n- Save each coherent, verified change as a small commit directly on `main`; report its commit SHA and the exact remaining work before continuing. Never leave a long uncommitted batch of changes.
- Never commit API secrets, private fishing coordinates, trip backups or personal catch photographs.
- Increment the service-worker cache name whenever cached assets change.
- Keep third-party license notices intact.

## License

Copyright (c) 2026 Jolan Clark Sorillo (xLarck). All rights reserved; see [LICENSE](LICENSE). Third-party components keep their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).


## Responsive desktop layout\n\nDesktop and tablet layouts use content-sized bento grids for the forecast, trip journal, community, gear, account and Admin pages. Small touch devices are kept at their physical viewport width even when the browser's desktop-site mode is requested. Forms use blank fields with examples as placeholders rather than prefilled sample records.\n\n## Admin workspace and affiliate shop

Sign in through Community with the account assigned the server-managed `app_metadata.role = admin` claim. After signing out and back in, the Admin navigation appears. The Admin workspace contains Community moderation and Affiliate products. Product images are stored in the public `shop-products` bucket; only admins can upload, replace or delete them. Public visitors can read published product rows only. Product writes and image mutations are enforced by Supabase RLS, not by hiding the Admin link. Published listings require an HTTPS merchant/affiliate URL. Do not upload images or product descriptions unless you have permission to use them. Keep merchant prices and stock claims current, and follow each affiliate program's disclosure and link rules.

The first administrator is assigned using the trusted Supabase Dashboard SQL Editor, following [docs/COMMUNITY_ADMIN_SETUP.md](docs/COMMUNITY_ADMIN_SETUP.md). Never put a service-role or secret key in the static site.

## Community setup

The community uses a dedicated Supabase project in Singapore. Its browser key is publishable only; all exposed tables use Row Level Security and uploaded media is private. Posts and comments are held as pending until a moderator approves them. Automated sexual-image classification is not enabled, so human review is required.

To enable the admin console: create and confirm your account in Community, then use the Supabase SQL Editor to find your user ID (`select id,email from auth.users where email='YOUR_EMAIL';`) and set trusted app metadata (`update auth.users set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||'{\"role\":\"admin\"}'::jsonb where id='YOUR_USER_UUID';`). Sign out and back in. Never set roles in user-editable metadata or expose a service-role key.

## Free-only operating mode

ZeroAngler is intentionally limited to free tiers and non-commercial operation. The Supabase organization is on the Free plan, the development branch was not created, GitHub Pages uses the default free `github.io` URL, AI fish scanning is disabled, and the affiliate Shop is a manually maintained static catalogue. See [the zero-cost operating policy](docs/PRODUCTION_HARDENING.md#zero-cost-operating-policy).

## v1.8.3 improvements

- Shorter, cleaner soft-bait weight label on the mobile gear form.
- Beginner glossary for gear specifications, line, leader and rod ratings.
- Expanded bait-and-wait guidance with prepared and pantry bait alternatives, plus handling and local-rule cautions.
- Reel and handline care guidance for spinning, baitcasting, conventional, spincast, fly, centerpin and handline setups.
- Updated service-worker cache to refresh installed copies of the app.

