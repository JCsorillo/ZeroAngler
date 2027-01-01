# ZeroAngler privacy, child-safety and legal readiness

**Review date:** 1 January 2027  
**Status:** Engineering safeguards in progress; this is not a legal-compliance certification or legal advice.

This review applies the useful themes in the supplied UI/UX and legal-risk videos to the current ZeroAngler implementation. It distinguishes safeguards already visible in the code from items that require owner decisions, provider settings, or qualified legal review.

## 1. Privacy engineering baseline

### Implemented / verified in the repository
- The current application and HTML template contain no PostHog, Hotjar, Microsoft Clarity, FullStory, Mixpanel, Google Analytics, Meta Pixel, session-replay, or keystroke-recording integration.
- Local fishing spots, trip records, gear settings and trip photos are stored in the user's browser unless the user explicitly shares information through Community or an external provider.
- Fish Scan requires a fresh, unchecked consent control for each scan. The selected image is resized and re-encoded in the browser, which removes EXIF/GPS metadata. The saved fishing coordinates are not sent to Fishial.
- A scan image remains temporary in page memory unless the user separately chooses to attach it to a trip.
- AI fish scanning is disabled; no Fishial API secret is used by the app.
- Community posts and comments are queued for human moderation. Pending community media is private.
- Admin authorization uses a server-managed `app_metadata.role`, a separate passphrase gate, short-lived server-issued session tokens, and rate-limited failed login attempts. Do not move authorization roles into user-editable metadata.
- There is no ZeroAngler newsletter, bulk marketing email, or direct card-payment checkout in the current app.

### Ongoing rules
- Do not add session replay, keystroke capture, heatmaps, ad pixels, or behavioral analytics without a documented privacy impact assessment, an appropriate lawful basis, clear notice, and a consent mechanism where required. Passwords, passphrases, email fields, messages, location and trip data must never be recorded by replay tools.
- Do not log passwords, passphrases, auth tokens, API secrets, uploaded image bytes, private fishing coordinates, or full user-submitted form bodies.
- Collect only the minimum data needed for a declared purpose. Set and document retention periods; delete data when it is no longer needed, subject to legitimate legal-retention requirements.
- Keep service-role/secret keys server-side. Never place them in `src/`, `dist/`, GitHub Pages, browser storage, issue reports or screenshots.
- Keep external providers and their data flows disclosed in a just-in-time privacy notice.

## 2. Child and teen privacy

ZeroAngler is a general fishing tool, but its Community includes public profiles, user-generated posts, images, comments and potential location disclosures. Children may access fishing content even if they are not the intended audience.

Before expanding Community to a child audience or knowingly processing children's personal data:
1. Complete and retain a Privacy Impact Assessment and a child-specific impact assessment proportionate to the feature and risks.
2. Define intended and likely age ranges and decide which features, if any, are suitable for children.
3. Implement privacy-preserving age assurance appropriate to the risk. A self-declared checkbox alone may be inadequate for high-risk processing.
4. If parental/guardian involvement or consent is required for a particular processing activity, implement a verifiable process before collecting the child's data.
5. Use high-privacy defaults for child accounts: no public exact coordinates, private profiles by default, minimal public profile fields, no behavioral profiling, and clear age-appropriate explanations.
6. Provide a documented way for a child or guardian to exercise access, correction, deletion, objection and withdrawal rights where applicable.
7. Review moderation, direct contact, harassment, image sharing, reporting and escalation procedures for child safety.

**Current release limitation:** the existing Community implementation has public usernames/display names and approved public posts. It does not yet provide age assurance, a verified parental-consent flow, or child-specific privacy profiles. Do not market Community as child-safe or claim child-data compliance. Obtain qualified Philippine privacy counsel's review before deliberately targeting children or enabling child-specific accounts.

Relevant references:
- Philippine NPC, Data Privacy Act and IRR: https://privacy.gov.ph/data-privacy-act/ and https://privacy.gov.ph/implementing-rules-regulations-data-privacy-act-2012/
- Philippine NPC, child-oriented transparency guidance (2024): https://privacy.gov.ph/wp-content/uploads/2024/12/Advisory-2024.12.17-Guidelines-on-Child-Oriented-Transparency-w-SGD.pdf
- Philippine NPC, digital-platform advisory (23 September 2026): https://privacy.gov.ph/public-advisory-npc-calls-on-digital-platforms-to-ensure-compliance/
- US FTC COPPA guidance: https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions
- EU GDPR Article 8: https://eur-lex.europa.eu/eli/reg/2016/679/oj

COPPA is not a blanket rule that every website must ban every user under 13; its application depends on whether a service is child-directed or has actual knowledge that it collects personal information from children under 13. GDPR child-consent ages also vary by EU Member State between 13 and 16 where Article 8 applies. Do not copy one country's age threshold into a global policy without legal analysis.

## 3. Fish Scan provider disclosure and controls

Fish Scan sends the selected, processed JPEG to Fishial.AI through the `zeroangler-fish-identify` Supabase Edge Function only after the user checks the consent box for that scan.

- Client-side image re-encoding removes embedded EXIF/GPS metadata.
- The Edge Function accepts only the ZeroAngler GitHub Pages origin, checks the public app key and per-scan consent header, validates JPEG content and limits the request body to 5 MB.
- The Edge Function applies a database-backed limit of eight scans per hashed source IP per rolling hour. The private rate-limit table stores a SHA-256 hash rather than the raw IP and removes rows older than 24 hours during subsequent scan requests. This hash is pseudonymous personal data, not anonymized data, and should be handled accordingly. The function fails closed if the quota service is unavailable.
- The Edge Function does not intentionally log image bytes, credentials or provider tokens.
- Fishial's API documentation says an image may be added to an upload folder configured for the API key. Review the provider account's upload/retention settings and terms before enabling credentials.
- Never send the user's fishing coordinates to the recognition API.
- Do not send images containing people, faces, identity documents, registration numbers or unrelated personal information.
- AI output is only a suggestion. It must not be presented as authoritative species identification, edibility advice, a legal size/season determination, or permission to retain a catch.

Fishial API references:
- https://docs.fishial.ai/api/api_reference
- https://docs.fishial.ai/api/api_tutorial

### Secrets required to activate recognition
In Supabase Dashboard → Project `nvtlofdxzqrhzhvuetlr` → Edge Function Secrets, set:
- `FISHIAL_CLIENT_ID`
- `FISHIAL_CLIENT_SECRET`

Do not put these values in GitHub or this document. The Edge Function is deployed, but recognition returns a safe configuration-unavailable response until both secrets are present. The key must be configured with an upload/retention policy acceptable to ZeroAngler before the feature is enabled for general users.

The current Edge Function uses a durable database-backed quota RPC and a private rate-limit table. It hashes the source IP before storage and retains the hash for up to 24 hours. This is a limited abuse-control measure, not identity verification or a complete bot defense. Before broad public launch, assess whether CAPTCHA/anti-automation controls or gateway-level quotas are warranted, and monitor provider quotas without logging personal image content.

## 4. Email, forms and account flows

- The current product sends authentication and password-reset emails through Supabase Auth; it does not send ZeroAngler marketing campaigns.
- Do not add a newsletter or promotional email flow without a separate, optional opt-in, a clear sender identity, a working unsubscribe mechanism, and records of consent.
- Never place a password, passphrase, private fishing coordinates or full form contents in email notifications or analytics.
- Keep password fields masked and use appropriate browser autocomplete values. Do not collect date of birth unless a documented age-assurance assessment establishes that it is necessary and lawful.
- Use generic password-reset responses to avoid account enumeration.
- Provide clear errors beside the relevant form and do not silently discard user-entered data.

## 5. Shop, affiliate links and purchase safety

The current Shop is an affiliate catalogue that sends users to third-party merchants. ZeroAngler does not currently take payment or operate a checkout.

Before public monetization:
- Clearly label affiliate links and explain that ZeroAngler may earn a commission, without increasing the user's price where that is the program's arrangement.
- Identify the actual merchant before the user leaves ZeroAngler; link to the merchant's own terms, shipping, returns, warranty and support information where available.
- Show the currency and the time the price/availability was last checked. Do not imply live inventory or a guaranteed price without verification.
- Do not create fake checkout or purchase buttons. Use clear outbound wording such as “View at merchant”.
- Use only product images, descriptions, logos and trademarks that the publisher or affiliate program authorizes.
- Do not list regulated or prohibited products without confirming applicable licensing and legal restrictions.

If ZeroAngler later sells directly, takes deposits, processes payments or becomes an e-marketplace, pause implementation until Philippine counsel reviews RA 11967 (Internet Transactions Act), the Consumer Act, tax/invoicing, merchant disclosures, refunds/cancellations, complaint handling, payment security and cross-border obligations. A direct checkout must show the full payable price and material terms before final confirmation, provide a clear review step, and use a reputable payment processor; do not store card data.

References:
- RA 11967: https://lawphil.net/statutes/repacts/ra2023/ra_11967_2023.html
- DTI E-Commerce Code of Conduct: https://ecommerce.dti.gov.ph/wp-content/uploads/2024/06/Joint-Administrative-Order-No.-24-03-1.pdf

## 6. Public legal notices — release blockers

The current About page contains a concise operational privacy summary and safety disclaimer; it is **not yet a complete Privacy Notice or Terms of Service**.

Before a broad public launch, publish reviewed legal pages that accurately state:
- the controller/operator's legal identity and privacy contact details;
- categories of personal data, purposes and lawful bases;
- recipients/processors and international data transfers (including Supabase, Fishial when enabled, Open-Meteo, map tiles and any other active provider);
- retention periods or criteria for determining them;
- data-subject rights and how to exercise them;
- security incident/breach contact and complaint route;
- Community content licence, moderation rules, reporting, prohibited content and account closure;
- fishing forecast/AI limitations and safety disclaimers;
- affiliate disclosures, merchant responsibility and price freshness;
- terms, governing law and dispute/contact process, reviewed by counsel.

Do not publish invented contact details, retention periods, guarantees or blanket liability waivers. The operator must supply a monitored privacy contact and confirm the actual retention settings of each provider before these notices can be finalized.

## 7. UI/UX principles from the first video

Apply these principles when polishing interactions, not as gratuitous animation:
- provide immediate, subtle confirmation after a successful save or selection;
- keep related transitions spatially consistent and preserve context;
- use focus states and masks to guide attention rather than animate everything;
- keep primary actions easy to reach on touch screens (Fitts's law);
- reduce competing choices in each step (Hick's law);
- keep feedback responsive and respect `prefers-reduced-motion`;
- make repeated actions predictable and provide undo/confirmation for destructive actions.

## 8. Release checklist

- [ ] Complete a Privacy Impact Assessment and child-specific assessment for Community.
- [ ] Decide the intended age range and implement proportionate age assurance / guardian flows if required.
- [ ] Confirm Supabase Auth email confirmation, CAPTCHA and rate limits.
- [ ] Confirm RLS policies, Storage policies, admin roles and backup/restore behavior.
- [ ] Configure Fishial secrets only after provider retention and terms are reviewed.
- [ ] Add durable Fish Scan abuse controls before broad exposure.
- [ ] Publish complete, counsel-reviewed Privacy Notice and Terms with real contact details.
- [ ] Confirm Open-Meteo commercial licensing before monetized use.
- [ ] Verify all affiliate program terms, disclosures, product assets and prices.
- [ ] Keep direct checkout disabled until the merchant/legal/payment work is completed.
- [ ] Run accessibility, responsive, security and end-to-end tests on mobile and desktop.

## Free-only service policy

ZeroAngler is currently configured as a non-commercial, free-only project. The AI fish-identification endpoint is disabled and the public Shop/affiliate catalogue is paused. Open-Meteo's public API is free only for non-commercial use and imposes request limits; adding advertising, affiliate promotions or other commercial activity may require a commercial licence. Do not re-enable monetization or paid APIs without an explicit owner decision and a clear price review.
