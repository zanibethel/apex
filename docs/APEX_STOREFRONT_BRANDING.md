# Apex storefront branding

Platform admins can open **Branding** in the Apex hamburger menu or Control Room. The public domain, catalog, accounts, orders, payments, and integrations remain independent of branding.

- The original Apex logo, text and colors remain active while the production row is at its defaults. Uploading only a logo does not opt into recoloring.
- **Restore Apex defaults** resets only the selected environment's appearance.
- When `APEX_BRANDING_PREVIEW=true` is set on an approved non-production branch, only a signed-in platform admin can see/edit that branch's preview appearance. Production reads the separate live row.
- The server selects the row from the deployment environment, not from a posted scope or hostname. RLS permits only platform-admin changes, and neither row's identity can be edited.
- Apply the additive branding migration before a release. Verify original visuals without custom settings and verify viewing/editing the preview does not alter the live row.
