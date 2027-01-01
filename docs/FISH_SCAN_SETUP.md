# Fish Scan setup

The `zeroangler-fish-identify` Supabase Edge Function is deployed in project `nvtlofdxzqrhzhvuetlr`. It is intentionally not usable for recognition until the owner configures Fishial API credentials.

## Before enabling

1. Create or sign in to a Fishial developer account at https://portal.fishial.ai/.
2. Review the current API terms, privacy/retention behavior and account upload-folder settings.
3. The Fishial API documentation states that recognition images may be added to an upload folder configured for the API key. Configure the key so the provider's retention behavior is acceptable, or do not enable scans.
4. Never use a key or secret in browser code, GitHub, a public issue, or a chat message.

## Configure protected secrets

In Supabase Dashboard → Project Settings / Edge Function Secrets for project `nvtlofdxzqrhzhvuetlr`, add:

- `FISHIAL_CLIENT_ID` — the Fishial API Key ID.
- `FISHIAL_CLIENT_SECRET` — the Fishial API Secret Key.

Do not add these to GitHub. Supabase Edge Functions read them server-side. The current deployed function uses these exact names.

## Current safeguards

- Browser asks for a fresh explicit consent checkbox on every scan.
- Client image re-encoding strips embedded EXIF/GPS metadata.
- No fishing coordinates are sent to Fishial.
- Edge Function only accepts the production GitHub Pages origin.
- The function requires the public app key and a specific per-scan consent header.
- Only JPEG is accepted; the request body is capped at 5 MB.
- Durable database-backed limit: eight scans per hashed source IP per rolling hour. The rate-limit table stores a SHA-256 hash rather than the raw IP and purges entries older than 24 hours when new scans are processed. This hash is pseudonymous personal data, not anonymous data. The function fails closed if the quota service is unavailable.
- API credentials remain server-side; the browser never receives the Fishial secret.
- No image bytes or API credentials are intentionally logged by the function.
- A scan is not saved to the trip unless the angler separately selects “Attach scan photo to this trip”.

## Known limitations / launch conditions

- The public endpoint still uses a public app key and a consent header, which are not user authentication. The database-backed IP quota is an abuse control, not identity verification; assess CAPTCHA/anti-automation before high-volume launch.
- The provider recognition POST is not automatically retried to avoid duplicate image uploads. The UI should show a clear retry action after a failure.
- Do not send photos containing people, faces, documents, boat registration numbers or other identifying details.
- Fishial suggestions are not authoritative species determinations. They must not be used as legal advice on minimum size, closed seasons, protected species, possession limits, edibility or food safety.
- If Fishial credentials are absent or invalid, the app should show an unavailable message and allow manual species entry. Never silently fall back to another image-recognition provider.
- Test the deployed function after configuring secrets with a non-personal sample fish image. Verify provider retention settings and the full browser consent flow before announcing the feature as live.

## Provider documentation

- API reference: https://docs.fishial.ai/api/api_reference
- API tutorial: https://docs.fishial.ai/api/api_tutorial
- Developer portal: https://portal.fishial.ai/

## Operational hardening

See [Production hardening register](PRODUCTION_HARDENING.md) for timeout, upload, logging, backup, staging, authentication, and release-check status. The deployed quota is database-backed, not in-memory. Supabase logs can be searched by function and status; do not log image bytes, tokens, raw IP addresses or fishing coordinates.
