# Fish Scan: privacy, safety and operations

Fish Scan is an optional camera-assisted species suggestion in Trips. It is not a live video classifier: the angler captures a still image with the rear camera (or chooses an existing image), reviews the possible matches, and decides whether to use a suggestion.

## User safeguards

- A separate, unchecked consent box is required for every scan. The browser sends a consent-version header, and the Edge Function rejects requests without it.
- The browser re-encodes the image to JPEG at a maximum 900-pixel longest edge. Canvas re-encoding removes embedded EXIF metadata, including normal GPS metadata.
- The browser rejects images larger than 12 MB before processing and rejects extreme image dimensions before allocating the resized canvas.
- The Edge Function accepts JPEG only and enforces a 5 MB request limit.
- The scan image is sent to Fishial.AI through the ZeroAngler Edge Function. It is not saved by ZeroAngler unless the angler separately checks **Attach scan photo to this trip**.
- Fishing coordinates, saved spot names, trip notes, account details and catch location are not included in the recognition request.
- A result is a suggestion, not a confirmed identification. Anglers must review it and can edit the species field or leave it blank.
- Anglers are told to frame only the fish and avoid people, faces, boat registration numbers, documents or other identifying details.
- A scan is never treated as proof that a fish is safe to eat, legal to retain, or correctly identified. Follow local BFAR/LGU rules and authoritative species guidance.

## Service-side protections

The `zeroangler-fish-identify` Supabase Edge Function:

- Keeps Fishial credentials in server-side environment variables; never put them in `src/app.js` or other public files.
- Allows the production GitHub Pages origin only. Update the origin allowlist before deploying to another domain.
- Requires the Supabase publishable key in the expected request headers and a per-scan consent-version header. The publishable key is public and is not user authentication.
- Limits request size, validates JPEG magic bytes, enforces a durable quota of eight scans per IP per rolling hour, and times out provider requests.
- Hashes the client IP with SHA-256 before storing the quota key; raw IP addresses are not stored in the quota table.
- Uses a private service-role-only database function for quota checks. The table has RLS enabled, and anon/authenticated roles have no table privileges or quota-function execute permission.
- Does not write images or recognition responses to the ZeroAngler database or storage.

The quota table prunes records older than 24 hours during scan requests. The public publishable key and CORS allowlist are not authentication; the durable quota is an abuse-control layer, not identity verification.

## Configure Fishial

1. Create a Fishial developer account and obtain the API client ID and secret from its official developer portal.
2. In the Supabase Dashboard for the ZeroAngler project, open **Edge Functions → Secrets**.
3. Add `FISHIAL_CLIENT_ID` and `FISHIAL_CLIENT_SECRET`. Never add these to GitHub, a browser bundle, a screenshot, or this chat.
4. Redeploy `zeroangler-fish-identify` if required by the dashboard/runtime. The function returns a clear configuration response when either secret is missing.
5. Test with a non-sensitive sample image. Verify that a scan succeeds, that a missing-consent request is rejected, and that a scan does not create a trip photo unless the attachment checkbox is selected.

## Provider and user privacy

Fishial.AI is an independent third party. Its API terms and API-key-specific upload/retention settings govern its processing. Review those terms and settings before enabling the feature for the public. ZeroAngler does not control the provider's retention, model quality, or availability. The privacy page in the app describes the image flow and third-party processing.

## Accessibility and interaction

The scan action is a prominent, large touch target. The same result panel expands to show progress and suggestions, rather than navigating away. Candidate selection gives brief confirmation feedback; keyboard focus remains visible, and reduced-motion preferences are respected. Manual species entry remains available throughout.
