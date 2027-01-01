# ZeroAngler production hardening register

**Updated:** 1 January 2027  
**Scope:** production Supabase project `zeroangler-community` and the public GitHub Pages app.  
**Status:** engineering controls are partly implemented. This register is not a penetration-test certificate or legal opinion.

## Applied in production

- **Input validation:** database constraints limit community usernames, display names, post/comment bodies, report reasons, product fields and HTTPS affiliate URLs. AI Fish Scan is disabled; its endpoint returns HTTP 410 without making external requests. Community uploads remain server-validated.
- **Rate limits:** Admin passphrase login is limited to five attempts per client fingerprint per 15 minutes. The former Fish Scan quota objects remain dormant and are not called by the disabled endpoint.
- **Timeouts:** Admin database requests have an 8-second timeout. No external AI recognition requests are made.
- **Upload limits:** Private community-media and public shop-products buckets are limited to 5 MB and accept JPEG, PNG and WebP only. Shop is paused in the public app.
- **Storage privacy:** community-media is private and its read policy only exposes media associated with approved content, the author's own content, or an admin. shop-products is public because published catalogue images must render publicly; writes are admin-only.
- **Private tables:** Former Fish Scan quota, admin login-attempt and admin-session tables have RLS enabled without client policies. Direct table privileges for anon/authenticated have also been revoked; trusted Edge Functions use server-side credentials.
- **Admin security:** passphrase is checked server-side, minimum 20 characters; five failed attempts per 15-minute window; 256-character maximum; random 256-bit session token; only token hash stored; eight-hour session expiry; origin allowlist; no-store responses; server-side admin role remains required for data mutations.
- **Database performance:** indexes were added for all foreign-key relationships reported by the Supabase linter in affiliate, community, moderation and report tables.
- **Searchable operations logs:** Supabase log stream is queryable across Edge, Postgres, PostgREST, Auth, Storage and Realtime sources. Application logs must remain metadata-only: never log credentials, passphrases, session tokens, raw IPs, images, exact private fishing coordinates or full form bodies.
- **No payment surface:** ZeroAngler Shop and affiliate outbound links are paused; the app does not take payment. Double-submit payment/idempotency protection is therefore not applicable yet. If direct checkout is added, use a payment provider, server-side idempotency keys and a final order review/confirmation step.
- **No session replay:** no session replay, keystroke recording or advertising pixel is present in the reviewed application source. Do not add these without a privacy impact assessment and required consent.

## Checklist inspired by the supplied engineering video

| Area | Status | Notes |
|---|---|---|
| App resilience and error states | Implemented in current product flows; regression testing ongoing | Failures should preserve user-entered content and offer recovery. |
| Readable errors | Implemented for Admin endpoints | Avoid exposing raw provider/database details. |
| Timeouts | Implemented for Admin database calls | Other external browser fetches still need a complete request-by-request audit. |
| Automatic retries | Deliberately restricted | Never automatically retry non-idempotent image uploads or future payments. Use bounded retries only for safe/idempotent operations. |
| Empty states | Implemented across main Community, Shop, Trips and Admin surfaces | Keep empty, loading, error and populated states distinct. |
| Database backups | Supabase Free does not include automatic database backups or PITR; user trip records have local JSON export/restore, but Community database backups require manual export | Owner must verify the actual plan and run a restore drill. Consider PITR for business-critical data. |
| Secrets | Supabase Edge Function Secrets; no secret values in Git | Fishial credentials are not used; AI fish scanning is disabled. |
| Separate dev/live data | Not complete | Production is the only verified ZeroAngler Supabase project. Use a separate staging project/branch before schema or auth experiments. |
| Searchable logs | Available | Keep log fields sanitized and set retention/alerting expectations. |
| Upload limits | Applied | 5 MB buckets for Community media and Shop assets; AI Fish Scan is disabled. |
| Double-submit/payment protection | Not applicable today | No direct checkout or payment API. Must be designed before enabling payments. |
| Real-device testing | Existing CI has mobile browser tests | A physical Android/iOS device test remains a release check. |
| Adversarial testing | Automated regression checks exist; independent penetration test not done | Test auth bypass, IDOR, XSS, SQL injection attempts, upload abuse, session replay/reuse, CORS and rate-limit evasion in staging. |
| Field validation | Database constraints and server validation applied to high-risk forms | Continue validation at both client and server boundaries. |
| API rate limits | Applied to Admin login; Fish Scan is disabled. | Auth CAPTCHA and broader endpoint abuse controls remain owner configuration items. |

## Items requiring owner action or external review

1. **Supabase Auth leaked-password protection is plan-gated.** Supabase documents this as Pro-and-above only, so it is intentionally not enabled and we will not upgrade. Use the free-plan password-strength settings available to the project (minimum length and character requirements), keep rate limits, and do not claim breached-password screening is active.
2. **Verify backup plan and retention** in Supabase Dashboard → Database → Backups. Daily backups are a platform feature, but the actual retention available depends on plan. Perform a restore test in an isolated project before relying on backups.
3. **Create a separate staging Supabase project or preview branch** before future schema/auth changes. Do not use production user data for routine QA.
4. **AI fish scanning is disabled** to avoid reliance on a third-party API's quotas, usage terms or future pricing.
5. **Legal notices remain drafts until the operator supplies a monitored privacy contact and confirms provider retention, data-transfer and merchant details.** Obtain qualified Philippine privacy/e-commerce counsel review before public launch or child-directed features.
6. **Child privacy:** Community does not yet have verified age assurance or parental-consent controls. Do not target children or claim child-safe/child-compliant operation until a child-specific impact assessment and proportionate controls are completed.
7. **Commercial data licensing:** confirm Open-Meteo's current commercial terms and all affiliate programme/product-image permissions before monetized public use.

## Operational incident checklist

- Rotate any exposed Supabase secret/API key immediately; never paste it into GitHub, issue reports or chat.
- Revoke admin sessions and rotate the admin passphrase if compromise is suspected.
- Preserve sanitized logs and relevant timestamps; do not export raw personal content unless necessary and authorized.
- Contain the affected endpoint, assess affected data and follow the applicable breach-assessment/notification process.
- Restore only after verifying a clean backup and the integrity of restored data.

## Zero-cost operating policy

- The Supabase organization plan has been verified as **Free**. The ZeroAngler project is active on that Free organization. No development branch was created because branching requested hourly payment approval; branches remain empty.
- GitHub Pages is using the public `github.io` address; no custom domain purchase is required.
- AI Fish Scan has been removed from the public UI and its Edge Function now returns HTTP 410 without calling an external AI provider. No Fishial API credentials are required or used.
- Affiliate Shop is restored as a static manually maintained catalogue. It makes no product API or database requests. Each outbound merchant link uses `rel="sponsored noopener noreferrer"` and an affiliate disclosure. This also avoids the commercial-use conflict with Open-Meteo's free API, which is limited to non-commercial use.
- Open-Meteo public endpoints are free only for non-commercial use and have request limits (600/minute, 5,000/hour, 10,000/day, 300,000/month). Keep caching and sensible refresh intervals; do not advertise unlimited usage.
- Supabase Free includes finite quotas (database 500 MB, storage 1 GB, egress 5 GB, Edge Function invocations 500,000/month). Free projects may pause after a week of inactivity. Free-plan quota exhaustion can lead to service restrictions after notification/grace period; it does not use paid-plan overage billing. Do not upgrade or enable paid add-ons.
- No zero-cost provider can guarantee unlimited traffic. If a quota is reached, features may be throttled or paused rather than automatically upgraded.
- No paid domain, AI subscription, paid map tiles, paid analytics, or paid monitoring should be added without explicit owner approval.

## Affiliate Shop: static, no-subscription design

The public Shop is restored. Product entries are maintained in the `SHOP_PRODUCTS` array in `src/app.js`; no Supabase query, paid product feed, merchant API, or additional service is used. Use only HTTPS merchant URLs and images. Outbound links use `rel="sponsored noopener noreferrer"` and the page displays an affiliate disclosure. No commission is guaranteed and merchants determine their own terms.

**Separate licensing warning:** a zero-cost affiliate page can still be commercial activity under a data provider's terms. Open-Meteo explicitly treats affiliate links as commercial use, even where visitors do not pay and traffic or revenue is low. Before activating affiliate links, either obtain the appropriate weather API licence (not compatible with the current $0 rule) or replace the weather/geocoding dependency with a source whose terms permit the intended use at no cost. Do not assume the affiliate page itself creates a hosting subscription.
