# Fish Activity Checker — feature review

**Reviewed:** 2026-12-31  
**Product identified:** Fish Activity Checker, Android app by Mykola Brozhyna  
**Reference:** https://play.google.com/store/apps/details?id=com.mbapp.fishactivitychecker

## Publicly described features

The app listing describes:
- Daily and hourly fishing-activity forecasts (hourly forecast described as freshwater-only).
- Weather inputs including temperature and wind.
- Moon and barometric-pressure information.
- A general fishing-activity forecast rather than a guarantee of catches.
- Free daily activity and weather forecasts, with hourly forecasts behind an in-app purchase.

This review is based on public store-listing text, not reverse engineering, private APIs, source code or a hands-on audit of the app.

## What ZeroAngler should learn

1. **Explain the factors:** show which environmental inputs influence an activity estimate, rather than presenting only one unexplained number.
2. **Hourly and daily views:** let users compare a day-level summary with the hourly pattern.
3. **Pressure trend:** evaluate barometric pressure and its direction of change as an additional forecast input when a reliable provider is available.
4. **Freshwater-aware behavior:** do not assume marine tide data applies to lakes and inland waters. Offer river/lake water-level and flow data only where a trustworthy gauge/provider exists.
5. **Honest uncertainty:** label activity as an estimate, show data freshness and missing inputs, and never describe the score as catch probability.

## ZeroAngler differentiation

- Separate environmental forecast factors from user-specific fishing-method suitability.
- Keep technique and approach configurable: spinning, baitcasting, lure fishing and bait-and-wait.
- Use the user's own trip records, including zero-catch trips, to surface personal patterns.
- Calibrate tide timing from observations at each private spot, with sample count and observation age.
- Explain score contributions and reduce confidence when key inputs are missing.
- Philippines-first source selection and local terminology, with international expansion later.

## Proposed scoring design

Do not copy Fish Activity Checker's formula. Build and document an original, testable model.

Keep two concepts distinct:
- **Conditions index:** a transparent environmental summary derived from available weather, pressure, moon/solunar and water-condition inputs.
- **Technique suitability:** a separate estimate of how well conditions align with the selected method, approach, tackle and target species.

A later combined planning view may present both, but must show the underlying factors and data confidence. Trip history can personalize insights only after enough relevant observations exist; always show sample size and avoid implying causation.

## Validation requirements

- Confirm provider coverage for pressure, water temperature, wave/current and freshwater gauges in the Philippines.
- Test saltwater and freshwater locations separately.
- Verify units, timestamps, time zones, missing-value behavior and API licensing.
- Compare forecasts with recorded observations over multiple seasons before claiming predictive performance.
- Do not market the score as scientifically validated until an appropriate validation study supports that claim.
