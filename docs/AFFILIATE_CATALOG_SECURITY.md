# ZeroAngler affiliate product catalog

The catalog is stored in `public.affiliate_products`. RLS is enabled. The Data API grants are explicit because new public-schema tables are not automatically exposed by default on current Supabase projects.

- Anonymous and authenticated visitors can read rows with `status = 'published'`.
- Admins with the server-managed `app_metadata.role = admin` claim can read all rows and create/update/delete catalog entries.
- The `shop-products` Storage bucket is public for image delivery, while all object mutations are admin-only.
- Published products require an HTTPS affiliate URL.
- Never expose service-role or secret keys in the static client.
