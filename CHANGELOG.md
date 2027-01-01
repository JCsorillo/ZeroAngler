# Changelog

## 1.5.0 — Admin workspace and affiliate catalog

- Added a unified, role-protected Admin workspace for Community moderation and affiliate product management.
- Added Supabase-backed affiliate products with draft, published and archived states, featured placement, ordering, HTTPS merchant links, optional PHP price fields and product image uploads.
- Added a live public Shop catalog with category filtering, text search, merchant outbound links and an affiliate disclosure.
- Added an RLS-protected public image bucket; public reads are limited to published catalog rows and all product writes/image mutations require the server-managed admin claim.
- Bumped the service-worker cache to v1.5.0.

