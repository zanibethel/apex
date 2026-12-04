import type { Metadata } from "next";
import type { CSSProperties } from "react";
import {getBranding} from "@/lib/branding/server";
import {DEFAULT_LOGO,DEFAULT_NAME,themeInk} from "@/lib/branding/settings.mjs";
import Link from "next/link";
import { createSupplierServerClient } from "@/lib/supabase/server";
import { isVerifiedPlatformAdmin } from "@/lib/auth/admin-access";
import { AccountMenu } from "./account-menu";
import { ApexAssistant } from "./apex-assistant";
import { StorefrontNoticeRotator } from "./storefront-notice-rotator";
import {CustomerCartLink} from "./cart/cart-provider";
import {ApexShell} from "./apex-shell";
import {pilotEnabled} from "@/lib/storefront-pilot/settings.mjs";
import "./cart/customer-cart.css";
import "./globals.css";
import "./storefront-branding.css";

export const metadata: Metadata = {
  title: "Apex Anabolics | Product Catalog",
  description: "Explore the Apex Anabolics catalog and product availability.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const client = await createSupplierServerClient();
  const [{data},{brand,scope}]=await Promise.all([
    client?client.auth.getUser():{data:{user:null}},
    getBranding(),
  ]);
  const storeName=brand.display_name||DEFAULT_NAME;
  const palette=brand.custom_palette?{
    "--apex-brand-primary":brand.primary,"--apex-brand-primary-ink":themeInk(brand.primary),
    "--apex-brand-secondary":brand.secondary,"--apex-brand-secondary-ink":themeInk(brand.secondary),
    "--apex-brand-background":brand.background,"--apex-brand-background-ink":themeInk(brand.background),
    "--apex-brand-surface":brand.surface,"--apex-brand-surface-ink":themeInk(brand.surface),
  } as CSSProperties:undefined;
  const user = data.user && !data.user.is_anonymous && data.user.email_confirmed_at ? data.user : null;
  const admin = isVerifiedPlatformAdmin(user);
  const membership = user && !admin && client ? await client.from("supplier_memberships").select("supplier_id,role").limit(20) : null;
  const supplier = Boolean(membership && !membership.error && membership.data?.length);
  const notices = client ? await client.rpc("get_apex_public_notices") : null;
  const supplierCanManage = Boolean(membership && !membership.error && membership.data?.some(m => m.role === "owner" || m.role === "manager"));
  return (
    <html lang="en">
      <body data-apex-palette={palette?"custom":undefined} style={palette}>
        <ApexShell pilotOn={pilotEnabled()} header={<>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="brand apex-logo-link" aria-label={storeName+" home"}><img src={brand.logo??DEFAULT_LOGO} alt={storeName} width="210" height="50" /></Link>
            <nav aria-label="Main navigation" className="apex-navigation">
              <CustomerCartLink />
              <AccountMenu signedIn={Boolean(user)} admin={admin} supplier={supplier} branding={Boolean(scope&&admin)} />
            </nav>
            <span className="demo-chip">CHECKOUT UNAVAILABLE</span>
          </div>
        </header>
        <StorefrontNoticeRotator notices={notices&&!notices.error?notices.data:[]}/>
        </>} footer={<>
        <footer className="site-footer">
          <div className="container footer-inner">
            <span>{brand.display_name||"APEX ANABOLICS"}{brand.tagline&&<> · {brand.tagline}</>}</span>
            <span>Catalog browsing only · Ordering and payments are unavailable.</span>
          </div>
        </footer>
        <ApexAssistant supplierCanManage={supplierCanManage} adminCanManage={admin}/>
        </>}>{children}</ApexShell>
      </body>
    </html>
  );
}
