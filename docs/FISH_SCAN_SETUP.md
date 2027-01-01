# Fish Scan status

**Disabled in the free-only ZeroAngler release.**

AI fish identification was removed from the Trips interface and its Supabase Edge Function was replaced with a fixed disabled response. The app no longer sends catch photos to Fishial.AI or any other recognition provider.

Use manual species entry instead. If uncertain, enter **Unknown** and optionally attach a photo to the trip. Trip photos remain in the local journal unless separately shared.

The Fishial developer FAQ currently describes its API as free, but that does not establish unlimited usage, guaranteed availability, retention terms acceptable to ZeroAngler, or a no-cost guarantee for all future usage. To honor the strict zero-spend requirement, this feature stays off.

No Fishial API credentials are required. Do not add Fishial credentials to Supabase secrets.

