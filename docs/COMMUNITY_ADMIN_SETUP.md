# ZeroAngler Admin workspace

The Admin tab is visible only to a signed-in user whose Supabase Auth JWT contains the server-managed claim `app_metadata.role = admin`. The same claim is checked again by PostgreSQL row-level security policies for product reads, inserts, updates and deletes, and by Storage policies for product-image mutations.

## Enter the Admin workspace

1. Open ZeroAngler and sign in from Community.
2. If the account does not already have the role, use the Supabase Dashboard for project `zeroangler-community` and open SQL Editor.
3. Identify the account UUID:
   `select id,email from auth.users where email='YOUR_EMAIL';`
4. Assign the role to that exact UUID:
   `update auth.users set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||'{"role":"admin"}'::jsonb where id='YOUR_USER_UUID';`
5. Sign out of ZeroAngler and sign back in to refresh the access token.
6. Open Admin from the navigation. Choose **Community moderation** or **Affiliate products**.

Never assign roles through user-editable metadata. Never put a Supabase service-role or secret key in the browser.

## Manage affiliate products

Open **Admin → Affiliate products**. The editor supports:

- Product name and slug
- Description, category and brand
- Merchant/store name and HTTPS affiliate URL
- Optional PHP price and price note
- JPG, PNG or WebP image upload (up to 5 MB)
- Image description, featured placement and sort order
- Draft, published and archived states

Save as Draft while preparing a listing. A product can be Published only when it has a valid HTTPS affiliate URL. Published products appear in the public Shop page; drafts and archived products remain visible only to admins. Unpublish returns a product to Draft. Deleting a product removes its database record and its image object.

The `shop-products` bucket is public for image delivery, but only admins can upload, replace, list or delete objects. Public product reads are restricted to published rows by RLS. Prices are informational and should be checked against the merchant listing. Disclose affiliate relationships clearly and use only images/copy you have permission to publish.
