# ZeroAngler Admin security setup

The admin route is intentionally not linked from public navigation:

`https://jcsorillo.github.io/ZeroAngler/admin.html`

A hidden URL is not an access control. The admin workspace uses two independent checks:

1. The existing Supabase account must have the server-managed `app_metadata.role = admin` role. Do not grant this role to ordinary users.
2. A private passphrase is verified by the `zeroangler-admin` Supabase Edge Function. The passphrase is never stored in this repository or browser storage.

## Set your private passphrase (required once)

The Edge Function is deployed, but it will reject logins until the project secret is configured.

1. Open the [ZeroAngler Supabase Edge Function Secrets](https://supabase.com/dashboard/project/nvtlofdxzqrhzhvuetlr/functions/secrets) page.
2. Add a secret with this exact key: `ZEROANGLER_ADMIN_PASSPHRASE`.
3. Set its value to a unique passphrase of at least 20 characters. Use a password manager to generate/store it. Do not reuse your portfolio passphrase or another account password.
4. Save the secret. Supabase makes new secrets available to deployed Edge Functions without redeploying.
5. Open `https://jcsorillo.github.io/ZeroAngler/admin.html`, enter your passphrase, and unlock the workspace.

Do not paste the passphrase into GitHub, source files, issues, or chat. If the secret is exposed, rotate it in Supabase immediately.

## Session behavior

- The admin passphrase session is stored in `sessionStorage`, not persistent local storage.
- A server-issued random token expires after 8 hours and can be revoked with **Lock workspace**.
- The database stores only a SHA-256 hash of the token, not the raw token.
- Failed attempts are limited to 5 per client fingerprint in a 15-minute window; the raw fingerprint source is not logged.
- Stale login-attempt records older than 24 hours and expired sessions are pruned on login.
- Database requests from the Edge Function have an 8-second timeout; timeout and persistence failures return readable generic errors without exposing database details.
- Login responses are marked `no-store`.
- Session and attempt tables have RLS enabled and deny `anon` and `authenticated` access; only the Edge Function's server-side key can access them.
- The Supabase admin role check remains required after passphrase verification. A passphrase alone does not grant community or product permissions.

## If you were automatically logged in

Supabase Auth can restore an earlier signed-in Community session from the browser. That does not unlock the admin workspace anymore: the separate passphrase gate must also be passed. Use **Lock workspace** to revoke the passphrase session. Sign out of Community separately if you also want to clear the saved account session.

## Operational notes

- Keep the Edge Function `zeroangler-admin` deployed with JWT verification disabled because it validates its own short-lived opaque admin session token.
- Never expose `SUPABASE_SECRET_KEYS`, `SUPABASE_SERVICE_ROLE_KEY`, or any server-side key to the browser.
- The admin layout uses a responsive grid. On desktop, drag the divider beside the workspace sidebar or focus it and use the arrow keys to resize. The selected width is saved locally for that browser; mobile collapses to a full-width layout.
