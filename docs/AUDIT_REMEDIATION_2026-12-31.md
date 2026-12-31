# ZeroAngler v1.4.4 audit remediation

Date: 31 December 2026  
Source: user-provided *ZeroAngler: Site Audit* PDF and three tester screenshots. The report distinguishes issues tested against v1.4.3 from source-only findings.

## Remediated in v1.4.4

| Audit item | Change |
| --- | --- |
| 1. Large waves still scored as good | Added wave-height penalties to the hourly planning score. Hours with waves at or above 2.5 m are marked rough and excluded from suggested windows. The warning banner now reports wave conditions and timing. |
| 2. Past fishing windows remained recommended | Today's score and suggested windows now use only remaining hours; completed windows are excluded. |
| 3. Community catch photos could retain GPS metadata | Community images are decoded and re-encoded through the existing image shrinker before upload. The resulting JPEG does not carry the original file's EXIF/GPS metadata. |
| 4. Password reset had no completion screen | Added a recovery-link state and a new-password/confirm-password form using Supabase `auth.updateUser`. |
| 5. Map stayed hidden after closing Change location | `showMap()` explicitly unhides the Leaflet container before opening and sizing it. |
| 6. New users received a blank rod-rating warning | Rod compatibility checks are skipped until both a positive rod lure rating and a valid lure weight have been saved. |
| 7. Saving a spot erased typed trip notes | Saving a spot now updates the saved spot and header in place without re-rendering the Trips view. |
| 8. Reports did not show the reported content or allow action | The admin report queue now loads and displays the related post/comment and provides Hide actions. Report submission and comment submission are wired to the existing Supabase tables. |
| 9. Privacy text said there were no accounts | Privacy copy now describes local browser data and optional Supabase Community accounts, profiles, posts, comments and photos, plus external data providers. |
| 10. Community could remain on loading after script failure | Community now attempts to load its client on demand and displays a clear error/retry control if the script or service fails. |

## Verification

- Core tests now include severe-wave scoring and ended-window filtering.
- Browser tests include the empty-gear warning, map close/reopen, saving a spot while a trip note is typed, and reel-profile switching.
- GitHub Actions is configured to run core tests, build the production app, and run Chromium end-to-end tests before publishing GitHub Pages.

## Remaining verification limits

- Password recovery, real account sign-in, real Community photo upload, report moderation and hide actions require a real authenticated Supabase test account; they must be tested in the live service before calling those flows fully verified.
- Marine wave thresholds are conservative planning heuristics, not official marine warnings. Always follow PAGASA and local coast-guard/LGU advisories.
- The report's v1.3.9 live-site observations should not be assumed to describe v1.4.4 without a fresh live browser check.
