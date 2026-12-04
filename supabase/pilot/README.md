# Apex shared-database storefront pilot

Apex stays on its current domain and codebase. This private, opt-in preview reuses the existing Apex Supabase session, canonical store IDs, and supplier memberships. It adds only private branding and staged preview products; it does not read or mutate the live catalog or change checkout, chat, stock, payment, or payout code.

- Review `hosted_storefront.sql` first in a disposable Postgres database with the existing Apex catalog foundation. Then, for an authorized shared-project preview, provision two **private fictional** stores and owner memberships through the existing admin process; separately add explicit `.test` hostname mappings. Never map Apex or an existing public store to the pilot. Store owners may request a domain but cannot change the routing mapping.
- Set server-only `APEX_SHARED_STOREFRONT_PILOT=true` in a private Vercel **preview**, using the normal Apex connection. The production build is always disabled. In the preview visit `/storefront-pilot?store=ridge-and-trail.test` with an assigned supplier account. A different owner must not be able to use that hostname. Use the same fake SKU in both previews; catalog lookups and local cart totals remain separate.
- No DNS entries, actual custom domain recognition, public routing, or production migration are made here. Before connecting a public domain, verify DNS ownership and route only approved registered domains; scope the live catalog/cart and CoOperative Chat independently. Keep checkout and BTCPay off until a separate release.
- The 10% platform share is displayed as a policy only. Real payouts and gross/net fee calculations are not part of this pilot.

`verify_hosted_storefront.sql` is a disposable-only test fixture. Do not run fake Auth inserts in the hosted database.

For four-color themes, apply `hosted_storefront_colors.sql` after the base pilot schema and before deploying its preview. Existing accents stay intact; new roles default to Woodland. Verify an owner can save all four colors only within their own pilot store. In Branding, choose Woodland, Desert, or Alpine Night, or edit any color; then select **Save branding**. The Ridge & Trail sample PNG can be downloaded and uploaded through the logo field.

In the same preview, open `/ridgeandtrail` to see the shopper layout without signing into Apex (Vercel preview protection may still require Vercel sign-in). This path uses only built-in Ridge & Trail demo branding and products: no private store records, owner uploads, or Apex catalog items are published. Use **Store owner setup** to return to the supplier-protected preview. Paths are intentionally explicit at this stage; no public domain or arbitrary slug is accepted.
