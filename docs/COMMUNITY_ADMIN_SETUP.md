# ZeroAngler community moderation

## Data model
- `community_profiles`: public display name and unique username, linked to Auth user.
- `community_posts`: catch reports, gear, technique, spot and question posts.
- `community_comments`: comments on approved posts.
- `community_reports`: user-submitted moderation reports.
- `community_moderation_log`: audit trail of moderator actions.
- `community-media`: private Storage bucket. Files are stored beneath the uploader's Auth UUID.

## Moderation rules
All user posts and comments enter as `pending`. The public feed reads only `approved` rows. The author can see their own pending/rejected content. Only accounts with `app_metadata.role = admin` can see the moderation queue and approve/reject content. User-editable `user_metadata` is never used for authorization.

The current moderation flow is human review, not automated AI image classification. The private bucket and post RLS ensure pending images are not publicly readable. The upload flow accepts JPG, PNG or WebP up to 5 MB. Do not advertise automatic detection of nudity or sexual imagery until a server-side moderation provider has been configured and tested.

## Grant first admin
1. Sign up and confirm an account through the Community tab.
2. In Supabase Dashboard > SQL Editor, identify the account:
   `select id,email from auth.users where email='YOUR_EMAIL';`
3. Assign the server-managed role to that exact UUID:
   `update auth.users set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||'{"role":"admin"}'::jsonb where id='YOUR_USER_UUID';`
4. Sign out and sign back in so the access token refreshes.

Never place a service-role key in the static website. The publishable key is intentionally public and relies on RLS. Enable email confirmation and Auth CAPTCHA/rate limits in the Supabase dashboard before broad public launch.


## Admin workspace and affiliate products

The Admin tab also includes **Affiliate products**. It uses the same server-managed `app_metadata.role = admin` claim and PostgreSQL RLS policies as Community moderation.

Open Admin → Affiliate products to create, edit, publish, unpublish, archive or delete catalog listings. Supported fields include product name and slug, description, category, brand, merchant/store, HTTPS affiliate URL, optional PHP price/price note, image, image alt text, featured flag and sort order.

The `shop-products` bucket is public for image delivery, but only admins can upload, replace, list or delete objects. Public product reads are limited to rows with `status = 'published'`; drafts and archived products are visible only to admins. Published listings require a valid HTTPS affiliate URL.

Product prices can change. Verify the seller's current price and availability, follow affiliate-program rules, disclose affiliate links, and use only product images and copy you have permission to publish. Never put a Supabase service-role or secret key in the static site.
