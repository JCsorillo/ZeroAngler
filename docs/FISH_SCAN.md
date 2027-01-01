# Fish Scan: implementation, safeguards and release checklist

## Current implementation

The Trips page has a camera-first **Scan fish** entry point. Mobile browsers are asked to open the rear camera; desktop browsers can use a webcam or select an image. The image is normalized to JPEG in the browser at a maximum 900-pixel long edge. Canvas re-encoding removes embedded EXIF metadata, including GPS coordinates, before the image leaves the device.

The browser sends the image to the ZeroAngler Supabase Edge Function `zeroangler-fish-identify`. The function forwards image bytes to Fishial Recognition API v2, returns only the common name, scientific name and confidence for up to three suggestions, and does not write image bytes or recognition results to the ZeroAngler database. The API secret stays in Supabase and is never sent to the browser.

The user must:
1. Explicitly consent to sending the image to Fishial.AI for analysis.
2. Choose a suggested species themselves; a suggestion never silently overwrites a confirmed catch.
3. Choose separately whether to attach the compressed image to their local trip record.

Manual species entry and trip logging without a scan remain available. A failed scan does not block saving a trip.

## Safeguards

- Consent is unchecked by default and is requested before opening the camera/file picker.
- GPS EXIF is removed through browser-side image re-encoding; ZeroAngler does not pass coordinates to Fishial.
- Images are resized and constrained to 5 MB before the request.
- The Edge Function validates origin, API key, content type, JPEG magic bytes and request size.
- Fishial credentials and short-lived bearer tokens remain server-side.
- The function returns only a small, allow-listed species result; it does not return image URLs, polygons or provider metadata.
- The local trip image attachment is opt-in and remains in the browser's IndexedDB journal.
- Species matches are suggestions, not definitive identification, legal advice or food-safety guidance.
- If provider credentials are absent or the service fails, manual logging remains usable.

### Third-party image processing notice

A scan photo is sent to Fishial.AI after the user opts in. Fishial's API tutorial says that images may also be added to an upload folder when one is configured for the API key. Before enabling credentials, review the API key's upload-folder configuration and Fishial's current privacy policy and terms. Do not describe the service as zero-retention unless the provider confirms that in writing. The recognition request deliberately omits GPS/location headers and portal collection metadata.

## Configuration required to activate scans

In the Supabase Dashboard for project `nvtlofdxzqrhzhvuetlr`, open **Edge Function Secrets** and add:

- `FISHIAL_CLIENT_ID` — the API Key ID from the Fishial developer portal.
- `FISHIAL_CLIENT_SECRET` — the API Secret Key from the Fishial developer portal.

Never add these values to GitHub, the frontend, an issue, or this chat. The deployed function is intentionally configured to return a clear 503 response until both secrets exist.

Fishial's developer API credentials are available through [portal.fishial.ai](https://portal.fishial.ai/). See the [Fishial API v2 reference](https://docs.fishial.ai/api/api_reference) and [tutorial](https://docs.fishial.ai/api/api_tutorial).

## Known release limitation

The current Edge Function applies an in-memory per-IP scan limit (8 requests per hour per warm function instance). This is a basic abuse brake, not a durable global quota: serverless cold starts and multiple instances can reset or split the counter. Before a broad public launch, replace it with a durable database-backed rate limiter or provider-side quota enforcement, and test abuse controls under concurrent requests.

The provider's published v10 species list currently describes 865 supported species. Coverage may be incomplete for Philippine reef, estuary and freshwater species. A low confidence score or no match must be treated as inconclusive; never infer that a fish is safe to eat or legal to keep.

## UX principles taken from the supplied video

The video presents ten interaction-design ideas. ZeroAngler applies the relevant ones as follows:

1. **Pulse to confirm:** a restrained progress pulse communicates that a scan is working, without pretending the result is ready.
2. **Expand the same element:** results appear directly below the Scan fish action instead of navigating to a separate screen.
3. **Crossfade icons with blur:** use subtle state transitions rather than abrupt icon swaps; avoid motion when reduced motion is preferred.
4. **Rubber-band past the edge:** preserve native scrolling and avoid trapping users in a nested scan panel.
5. **Reveal with masks:** show the results panel only when the user starts a scan.
6. **Stage the focus:** lead with one primary action, then reveal candidate species and confirmation details.
7. **Frequency of use:** keep Scan fish near the species field in the trip workflow.
8. **Fitts's law:** use a wide, high-contrast touch target with a generous minimum height.
9. **Hick's law:** show no more than three candidates at once to keep selection manageable.
10. **Doherty threshold:** provide immediate feedback after a tap and a clear loading state while the network request runs.

These principles are interaction guidance, not a substitute for responsive testing with real devices and users.

## Pre-release verification

- [ ] Configure Fishial API credentials as Supabase secrets.
- [ ] Confirm Fishial API key does not upload scans to a collection unless that is explicitly intended and disclosed.
- [ ] Test camera capture on Android Chrome and iOS Safari.
- [ ] Test desktop webcam and image picker fallback.
- [ ] Confirm EXIF/GPS metadata is absent from the JPEG sent by the browser.
- [ ] Test zero matches, low confidence, multiple fish, invalid image, offline, provider timeout, 429 and missing secrets.
- [ ] Verify manual trip logging works when scans are unavailable.
- [ ] Verify scanned images are not attached unless the checkbox is selected.
- [ ] Add durable rate limiting before public promotion.
