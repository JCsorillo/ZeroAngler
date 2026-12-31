# Security

## Reporting a vulnerability

Please do not publish exploit details, credentials, private fishing coordinates or personal trip data in a public issue.

Use GitHub's Report a vulnerability option in the repository Security tab when it is available. If private vulnerability reporting is not enabled, contact the maintainer through the contact details on the maintainer's GitHub profile and request a private disclosure channel.

Include the affected component, impact, reproduction steps and any safe proof of concept. Allow time for investigation and a fix before public disclosure.

## Security model

- The public website is a static GitHub Pages application. Browser code and all values shipped to it must be treated as public.
- The Supabase publishable key is intentionally public. It is not an administrative secret and must only be used with correctly configured Row Level Security (RLS).
- Never commit a Supabase service-role key, database password, private API token, user export or private fishing coordinates.
- Community tables use RLS; public reads should expose only approved posts and comments. The community media bucket is private and access is policy-controlled.
- Admin authorization must use server-managed Supabase app_metadata, never user-editable user_metadata.
- Saved fishing spots and trip journal records are stored locally in the user's browser. Do not add telemetry or public sharing that exposes them without explicit opt-in.

## Required production checks

1. Verify RLS is enabled and test every table and Storage policy using anonymous, ordinary-user, post-owner and admin sessions.
2. Confirm the Supabase service-role key is absent from all client assets, Git history and build artifacts.
3. Enable email confirmation, CAPTCHA/bot protection and appropriate Auth rate limits in Supabase.
4. Restrict allowed Auth redirect URLs to the production site and approved development origins.
5. Review password reset, account recovery, admin-role assignment and moderator offboarding.
6. Test upload type/size enforcement and private media access, including rejected and pending posts.
7. Review dependency updates and run the repository's automated tests before deployment.
8. Configure response security headers at a host or CDN that supports them.

## Hosting limitation

GitHub Pages does not provide a repository-controlled mechanism for arbitrary HTTP response headers. A file named _headers is not automatically enforced by GitHub Pages. Therefore, headers such as Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, Permissions-Policy and frame protections must be configured at a supporting CDN or hosting layer if required. Do not claim those headers are active until verified against the live HTTP response.

## Scope and limitations

This document records the intended security posture, not a penetration-test certificate or guarantee that the live Supabase project is correctly configured. Security-sensitive database policies and dashboard settings must be tested in the actual project.
