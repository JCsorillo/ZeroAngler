# ZeroAngler production hardening register

**Updated:** 1 January 2027  
**Scope:** production Supabase project `zeroangler-community` and the public GitHub Pages app.  
**Status:** engineering controls are partly implemented. This register is not a penetration-test certificate or legal opinion.

## Applied in production

- **Input validation:** database constraints limit community usernames, display names, post/comment bodies, report reasons, product fields and HTTPS affiliate URLs. Fish Scan validates method, origin, consent, JPEG content type/signature and a 5 MB maximum.
- **Rate limits:** Admin passphrase login is limited to five attempts per client fingerprint per 15 minutes. Fish Scan uses a database-backed limit of eight scans per hashed source IP per rolling hour and fails closed if the quota RPC is unavailable.
- **Timeouts:** Fishial auth/recognition requests have abort timeouts; quota RPC has an 8-second timeout. Recognition POST is not automatically retried because a retry could upload the same image a second time. The user can manually retry after an error.
- **Upload limits:** private community-media and public shop-products buckets are limited to 5 MB and accept JPEG, PNG and WebP only. Fish Scan accepts JPEG only, maximum 5 MB.
- **Storage privacy:** community-media is private and its read policy only exposes media associated with approved content, the author's own content, or an admin. shop-products is public because published catalogue images must render publicly; writes are admin-only.
- **Private tables:** Fish Scan quota, admin login-attempt and admin-session tables have RLS enabled without client policies. Direct table privileges for anon/authenticated have also been revoked; trusted Edge Functions use server-side credentials.
- **Admin security:** passphrase is checked server-side, minimum 20 characters; five failed attempts per 15-minute window; 256-character maximum; random 256-bit session token; only token hash stored; eight-hour session expiry; origin allowlist; no-store responses; server-side admin role remains required for data mutations.
- **Database performance:** indexes were added for all foreign-key relationships reported by the Supabase linter in affiliate, community, moderation and report tables.
- **Searchable operations logs:** Supabase log stream is queryable across Edge, Postgres, PostgREST, Auth, Storage and Realtime sources. Application logs must remain metadata-only: never log credentials, passphrases, session tokens, raw IPs, images, exact private fishing coordinates or full form bodies.
- **No payment surface:** ZeroAngler Shop currently links out to merchants; it does not take payment. Double-submit payment/idempotency protection is therefore not applicable yet. If direct checkout is added, use a payment provider, server-side idempotency keys and a final order review/confirmation step.
- **No session replay:** no session replay, keystroke recording or advertising pixel is present in the reviewed application source. Do not add these without a privacy impact assessment and required consent.

## Checklist inspired by the supplied engineering video

| Area | Status | Notes |
|---|---|---|
| App resilience and error states | Implemented in current product flows; regression testing ongoing | Failures should preserve user-entered content and offer recovery. |
| Readable errors | Implemented for Fish Scan and Admin endpoints | Avoid exposing raw provider/database details. |
| Timeouts | Implemented for Fishial and quota calls | Other external browser fetches still need a complete request-by-request audit. |
| Automatic retries | Deliberately restricted | Never automatically retry non-idempotent image uploads or future payments. Use bounded retries only for safe/idempotent operations. |
| Empty states | Implemented across main Community, Shop, Trips and Admin surfaces | Keep empty, loading, error and populated states distinct. |
| Database backups | Platform daily backups are documented by Supabase; project plan/retention and restore test not verified here | Owner must verify the actual plan and run a restore drill. Consider PITR for business-critical data. |
| Secrets | Supabase Edge Function Secrets; no secret values in Git | Fishial credentials are not configured in this project until provider retention settings are reviewed. |
| Separate dev/live data | Not complete | Production is the only verified ZeroAngler Supabase project. Use a separate staging project/branch before schema or auth experiments. |
| Searchable logs | Available | Keep log fields sanitized and set retention/alerting expectations. |
| Upload limits | Applied | 5 MB buckets and Fish Scan; image MIME and signature checks. |
| Double-submit/payment protection | Not applicable today | No direct checkout or payment API. Must be designed before enabling payments. |
| Real-device testing | Existing CI has mobile browser tests | A physical Android/iOS device test remains a release check. |
| Adversarial testing | Automated regression checks exist; independent penetration test not done | Test auth bypass, IDOR, XSS, SQL injection attempts, upload abuse, session replay/reuse, CORS and rate-limit evasion in staging. |
| Field validation | Database constraints and server validation applied to high-risk forms | Continue validation at both client and server boundaries. |
| API rate limits | Applied to Admin login and Fish Scan | Auth CAPTCHA and broader endpoint abuse controls remain owner configuration items. |

## Items requiring owner action or external review

1. **Supabase Auth leaked-password protection is currently disabled.** Enable it in Supabase Dashboard → Authentication → Settings → Password Security. This project connector cannot change that Auth setting. Also enable a supported CAPTCHA provider for sign-up/sign-in/password reset after configuring its site and secret keys.
2. **Verify backup plan and retention** in Supabase Dashboard → Database → Backups. Daily backups are a platform feature, but the actual retention available depends on plan. Perform a restore test in an isolated project before relying on backups.
3. **Create a separate staging Supabase project or preview branch** before future schema/auth changes. Do not use production user data for routine QA.
4. **Fishial activation remains blocked** until the owner configures the API credentials as Supabase Edge Function Secrets and confirms the provider's upload-folder/retention settings and terms.
5. **Legal notices remain drafts until the operator supplies a monitored privacy contact and confirms provider retention, data-transfer and merchant details.** Obtain qualified Philippine privacy/e-commerce counsel review before public launch or child-directed features.
6. **Child privacy:** Community does not yet have verified age assurance or parental-consent controls. Do not target children or claim child-safe/child-compliant operation until a child-specific impact assessment and proportionate controls are completed.
7. **Commercial data licensing:** confirm Open-Meteo's current commercial terms and all affiliate programme/product-image permissions before monetized public use.

## Operational incident checklist

- Rotate any exposed Supabase secret/API key immediately; never paste it into GitHub, issue reports or chat.
- Revoke admin sessions and rotate the admin passphrase if compromise is suspected.
- Preserve sanitized logs and relevant timestamps; do not export raw personal content unless necessary and authorized.
- Contain the affected endpoint, assess affected data and follow the applicable breach-assessment/notification process.
- Restore only after verifying a clean backup and the integrity of restored data.
