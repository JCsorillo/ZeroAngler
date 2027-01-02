# Changelog

## 1.8.0 — learn to fish, and richer trip records

- Fixed the 1.7.1 techniques guide, whose code error stopped the app from loading and blocked publishing.
- Gear is split into My setup, Techniques, Rigs and knots, and Reel care.
- Added six rig layouts, five knots and a short responsible-fishing section.
- "What to tie on" takes water clarity and adds a tide-stage tip.
- Trips can record hours, size, kept or released, lure colour and clarity, and show fish per hour.

## 1.7.0 — where you fish from

- "What to tie on" now asks where you fish from: beach, island reef flat, rocks, pier, kayak, boat or open sea, plus riverbank, lake or boat for freshwater, each with its own methods and safety note.
- Safety limits now depend on the spot (stricter for kayaks, boats and rocks) and the warning names what is over the limit. Added an "Over 20 m" depth for boats.

## 1.6.3 — visual cleanup

- Shop: removed the dot label that crowded the button, developer notes shown to visitors, and duplicate Gear buttons.
- Removed all-caps labels and decorative chips on public pages, section entrance animations and extra gradients.
- Replaced text symbols used as icons with drawn icons, and evened out spacing in the lure and maintenance panels.

## 1.6.2 — reel maintenance corrections and publish fix

- Fixed the browser test that had blocked every publish since 1.6.0, so the location text link, wider footer, lure guidance and Gear guides now go live.
- Reel maintenance: separate spinning and baitcasting steps for oil, grease, both or neither; drag is now tightened before rinsing; added benefits, risks and a light versus heavy use schedule.
- Attractant guide cites one published scent study and its limits.

## 1.5.7 — Fish Scan safeguards and interaction polish

- Require fresh, per-scan photo consent in the browser and at the Edge Function boundary.
- Re-encode scan images to strip embedded metadata and reject pathological image dimensions before canvas allocation.
- Add a brief, accessible confirmation pulse and preserve manual species correction.
- Add provider privacy, secret-management and safety documentation.
- Add a durable, hashed-IP scan quota enforced by a service-role-only database function.

## 1.5.6 — photo moderation and hourly chart fixes

- Community photos can no longer be deleted and re-uploaded under the same name after a post uses them (new Supabase migration, applied to the live project).
- Today's Activity by hour chart shows the full day, with past hours faded, so bars line up with the 12 am to 12 am scale.

## 1.5.5 — desktop-site mobile and responsive cleanup

- Improved touch-device detection for Android browsers that report a wide desktop-site viewport, including 980px layout-screen reports.
- Apply a compact one-column layout to Forecast, Shop, Trips, Community, Gear and Admin on touch devices using desktop-site mode.
- Keep forecast cards and admin overview panels sized to their content rather than stretching to neighboring cards.
- Force the Gear weight converter to use the full available row on touch devices and medium-width desktop browsers.
- Expanded browser tests to cover the 980px desktop-site viewport case and the private Admin sign-in layout.

## 1.5.4 — X-inspired Community timeline

- Reworked Community into a timeline-first layout with a compact identity header, composer, chronological post stream and a responsive community-guidelines rail.
- Posts now use clearer author metadata, date/time stamps, category labels, media presentation, and expandable reply/report actions. No fake likes or engagement counts are shown.
- Kept public browsing, sign-in, profile setup, approval workflow, reporting and comment submission intact.
- Responsive Community layout collapses cleanly on phones and phone browsers using desktop-site mode.
- Bumped the service-worker cache to v1.5.4.


## 1.5.3 — Responsive layout and sample-data cleanup

- Reworked the dashboard layout so cards size to their content instead of stretching to neighboring cards, reducing empty card space.
- Explicitly placed the Gear setup, reel reference and weight converter in a balanced desktop grid; fixed the converter's narrow auto-placement column.
- Added a touch-device viewport recovery for phones using browser desktop-site mode, so the public pages and admin workspace return to a phone-width layout.
- Made the trip log start with blank fish-count, method and approach fields; examples remain placeholders, not saved values.
- Removed the default shallow-water assumption until the angler selects a depth; tackle guidance now labels an unset depth honestly.
- Added coverage for narrow touch layouts, blank sample fields, page overflow and gear converter placement.
- Bumped the service-worker cache to v1.5.3.


## 1.5.0 — Admin workspace and affiliate catalog

- Added a unified, role-protected Admin workspace for Community moderation and affiliate product management.
- Added Supabase-backed affiliate products with draft, published and archived states, featured placement, ordering, HTTPS merchant links, optional PHP price fields and product image uploads.
- Added a live public Shop catalog with category filtering, text search, merchant outbound links and a clear affiliate disclosure.
- Added an RLS-protected public image bucket; only admins can upload, replace, list or delete product images.
- Bumped the service-worker cache to v1.5.0.

## v1.4.5 - 2027-01-01
- Added a conservative daily planning-score cap for significant wave heights so dangerous seas cannot retain a misleading Good or Very good label.
- Today's recommended windows now exclude sessions that have already started, not only windows that have fully ended.
- Added a timeout and explicit error for blocked or stalled external Community SDK loads.
- Hardened password-reset and password-update network errors, and added a safe late-day forecast fallback when no future hourly slots remain.
- Restored the grams-to-ounces weight converter on the Gear page and added browser coverage for both directions.
- Expanded automated coverage for severe-wave score caps, future-only best windows, map reopen behavior, saving a spot without clearing typed trip notes, and blocked Community retry handling.

## v1.4.4 - 2026-12-31
- Added wave-height penalties and rough-sea warnings to fishing outlook scoring; high-wave hours are excluded from recommended windows.
- Today's fishing windows and daily score now use remaining hours only and omit windows that have already ended.
- Suppressed rod/lure compatibility warnings until a valid rod rating and lure weight are saved.
- Community photo uploads are re-encoded before upload to remove embedded GPS/EXIF metadata.
- Added a complete Supabase password-recovery form and retry/error handling when the Community client fails to load.
- Added report submission, related reported-content context for moderators, and hide actions for reported posts/comments.
- Reopening the map restores its hidden container; saving a spot no longer redraws the Trips form and erases typed notes.
- Updated privacy copy to accurately describe local browser data and optional Supabase Community accounts, content and photos.

# Changelog

## v1.4.3 - 2026-12-31
- Rebuilt Gear as a reel-type-first form with tailored specifications for spinning, baitcasting, conventional, spincast, fly, centerpin and handline setups.
- Preserved saved gear details when switching reel types and clarified that examples are placeholders.
- Replaced the theme toggle's font moon glyph with accessible inline SVG icons and reset header horizontal scroll on theme changes.
- Updated end-to-end coverage for the adaptive Gear form and corrected stale checks that blocked Pages deployment.

# Changelog

## v1.4.2 - 2026-12-31
- Redesigned desktop and tablet layouts with responsive bento grids for Forecast, Trips, Community, Gear and About.
- Rebalanced the Community sign-in hero into a two-column layout and constrained form widths to eliminate large unused areas.
- Added a centered floating desktop navigation dock while retaining the existing mobile navigation.
- Added fluid card spacing, content widths and breakpoints for resizable laptop and desktop viewports.


## v1.4.2 - 2026-12-31
- Reworked desktop and tablet layouts into responsive bento grids across Community, Trips, Gear, About and Admin.
- Balanced the Community sign-in card into a two-column introduction and account form, removing unused desktop whitespace.
- Arranged community posts, trip intelligence, gear reference and admin review panels into resizable responsive columns.
- Introduced a floating desktop navigation dock while preserving the compact mobile navigation.
- Kept layouts fluid with minimum-width-safe cards and single-column mobile fallbacks.


## v1.4.2 - 2026-12-31
- Reworked desktop and tablet layouts into responsive, resizable bento grids across Community, Trips, Gear, About and Admin.
- Split the desktop Community sign-in panel into a balanced introduction and sign-in area instead of leaving a large unused half-card.
- Balanced trip journal and fishing intelligence cards, and added a compact gear-type reference panel.
- Preserved the mobile single-column layout and existing app navigation.


## v1.4.1 - 2026-12-31
- Removed sample-looking prefilled gear values for new users; examples now appear as placeholders and are not saved data.
- Added fly, centerpin/float and handline/hand-spool options alongside spinning, baitcasting, conventional/overhead and spincast.
- Kept existing saved gear profiles intact when upgrading.


## v1.4.0 - 2026-12-31
- Added selectable reel types: spinning, baitcasting, conventional/overhead, spincast and other.
- Kept existing saved reel sizes and gear settings compatible.
- Removed an unintended `>` character between the fishing-intelligence and trips cards.
- Hardened form and textarea sizing for Chrome on Android to prevent notes fields and file inputs from overflowing their cards.
- Refreshed the service-worker cache and generated site bundle.


## v1.3.9 - 2026-12-31
- Fix the community profile setup form, which previously had no submit handler.
- Validate username and display name, show actionable save errors, and confirm profile persistence.
- Improve mobile profile setup autofill hints and align Save profile and Sign out actions to the card width.
- Refresh the service-worker cache so installed PWAs receive the fix.


## v1.3.8 - 2026-12-31
- Add canonical SEO metadata, descriptive page title and search description.
- Add Open Graph/Twitter previews and WebApplication structured data.
- Add crawlable HTML introduction, robots.txt, sitemap.xml and llms.txt.
- Copy crawler discovery files into the generated production build.
- Document security boundaries, responsible disclosure and remaining production hardening checks.


## v1.3.7 - 2026-12-31
- Align gear setup fields with consistent spacing and full-width controls.
- Use a single-column gear setup on narrow screens to prevent uneven label wrapping.
- Make the Save setup action span the full content width.


## v1.0.0 - 2026-12-31
- Location: auto-detect, town search, map pin, saved spots
- 7-day forecast: planning score, best windows, tide curve, hourly weather, moon periods
- Spot-calibrated tide timing from your own high/low observations
- Jig head suggestion for spinning gear
- Offline trip log with photos and catch patterns
- Backup, restore and delete data; installable PWA

## v1.2.1 - 2026-12-31
- Rebuild and publish the generated production bundle after source changes.
- Include the fish-shaped ZeroAngler brand mark in the deployed output.
- Add responsive compact mobile header and dashboard spacing.
- Use a fresh PWA cache version so updated assets replace stale cached files.
- Deploy the validated dist build to GitHub Pages from main.
- Regenerate the checked-in `dist/` snapshot so repository preview files match the source.

## v1.2.2 - 2026-12-31
- Add a visible Install ZeroAngler action with the native browser install prompt where supported.
- Add guided Android, iOS and desktop installation steps when no native prompt is exposed.
- Hide the install action when the app is already running in standalone installed mode.
- Expand PWA manifest metadata and rotate the service-worker cache to v1.2.2.
- Document local browser storage and the absence of an advertising/analytics cookie banner.

## v1.2.3 - 2026-12-31
- Move the compact circular theme control into the open space beside the brand mark.
- Keep location details and location action on their own clean row.
- Add a short, organic water-ripple transition when switching color themes.
- Respect reduced-motion preferences and bump the service-worker cache.

## v1.3.0 - 2026-12-31
- Generate square app icons and a 1200x630 share-preview image from the full fish wordmark.
- Add Open Graph and Twitter metadata for uncropped Messenger/social previews.
- Center location dialogs and improve mobile layout and form alignment.
- Open the detailed OpenStreetMap view in a large modal with current-location centering.
- Add a Supabase-backed community with pending posts/comments, reports and admin moderation using RLS and private media.

## v1.3.1 - 2026-12-31
- Add a share-preview image with a centered logo sized for social cards that crop wide images.
- Generate a square social-preview alternative from the original vector wordmark.
- Strengthen mobile dialog centering, safe viewport sizing and Leaflet map control styling.
- Keep the detailed OpenStreetMap layer and improve the full-screen map layout.
- Improve browser-test diagnostics so startup failures include console errors and failed requests.

## v1.3.2 - 2026-12-31
- Replace the bottom navigation with a five-destination dock and a raised, icon-only circular Home control.
- Move About, privacy, safety and copyright information into a dedicated footer.
- Fix the low-contrast Create account button and form-label contrast in the community sign-in panel.
- Add mobile browser regression checks for navigation, footer and community action visibility.
- Rotate the service-worker cache to v1.3.2.

## v1.3.3 - 2026-12-31
- Add a branded launch splash with the complete horizontal ZeroAngler logo and animated water-progress accent; it hands off to the existing structure-matched skeleton loaders.
- Generate horizontal, square and circular logo variants, plus square/circular install icons and landscape/square social preview assets with crop-safe margins.
- Refresh the Messenger/Open Graph image URL to bypass stale preview caches and preserve the full fish head, wordmark and tail.
- Refine bottom navigation with consistent icons and non-clipping responsive labels.
- Fix Home navigation activation using attribute presence rather than an empty data-attribute value.
- Rotate the service-worker cache to v1.3.3.
