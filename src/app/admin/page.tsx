import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupplierServerClient } from "@/lib/supabase/server";
import { isVerifiedPlatformAdmin } from "@/lib/auth/admin-access";
import {brandScope} from "@/lib/branding/settings.mjs";

export const dynamic = "force-dynamic";

const dashboardLinks = [
  { title: "Users", description: "Review registered accounts and invitations.", href: "/admin/users", icon: "👥" },
  { title: "Allocations", description: "Review proposed payout splits and recipient setup.", href: "/admin/splits", icon: "◫" },
  { title: "Product reviews", description: "Review private supplier submissions and request changes.", href: "/admin/product-reviews", icon: "▤" },
  { title: "Media readiness", description: "Inspect submitted images and outstanding public release evidence. No image approvals here.", href: "/admin/media-readiness", icon: "▣" },
  { title: "Listing controls", description: "Manage supplier publication requests, holds and republish approvals.", href: "/admin/listing-controls", icon: "🛡" },
  { title: "Promotions & banners", description: "Manage rotating notices, date schedules, and discount codes.", href: "/admin/promotions", icon: "◈" },
  { title: "Catalog release", description: "See public retail display and product-level restrictions.", href: "/admin/catalog-release", icon: "▦" },
  { title: "Display restrictions", description: "Add or remove product restrictions without blocking entire categories.", href: "/admin/catalog-release#visibility-restrictions", icon: "◈" },
  { title: "Category controls", description: "Publish or unpublish store categories with an audit trail.", href: "/admin/categories", icon: "▥" },
  { title: "Shipping rules", description: "USPS fees, free-shipping threshold and automatic padded-envelope item limit.", href: "/admin/checkout-rules", icon: "▧" },
  { title: "Supplier email reports", description: "Activate secure Resend delivery and review the daily 8 AM schedule.", href: "/admin/email-reports", icon: "✉" },
  { title: "Fulfillment QA", description: "Run the private two-day synthetic CSV, stale-edit, and report-preview acceptance checks.", href: "/admin/fulfillment-qa", icon: "▤" },
  { title: "Shipping & discount codes", description: "Manage free-shipping and merchandise promotion codes.", href: "/admin/shipping-promotions", icon: "▥" },
  { title: "Production checkout review", description: "Audit WAF, confirmed email, private retention and unpaid-hold expiration before customer submissions.", href: "/admin/checkout-production-readiness", icon: "🛡" },
  { title: "Cart & inventory QA", description: "Run an interactive synthetic in-stock cart test with price, stock, discount and shipping checks. No real orders.", href: "/admin/cart-qa", icon: "▧" },
  { title: "Checkout integration", description: "Review existing cart-to-order and BTCPay connections, unfinished handoffs and next steps.", href: "/admin/checkout-integration", icon: "◫" },
  { title: "Database connection check", description: "Verify the restricted production connection and permissions, read-only. Does not enable checkout.", href: "/admin/checkout-db-connection", icon: "◈" },
  { title: "Checkout readiness", description: "Read-only private product eligibility and payment launch gates. Real checkout remains disabled.", href: "/admin/checkout-readiness", icon: "▥" },
  { title: "Order admission", description: "Review multiple real products, stock, eligibility, USPS shipping and discount codes before any order is authorized.", href: "/admin/order-admission", icon: "▧" },
  { title: "BTCPay connection", description: "Verify store-scoped Greenfield credentials without creating invoices.", href: "/admin/btcpay", icon: "₿" },
  { title: "Payment monitor", description: "Read-only reporting, payout states and review attention. No live payment controls.", href: "/admin/payment-monitor", icon: "₿" },
  { title: "Storefront review", description: "Review actual product cards, prices and images in the customer-facing layout.", href: "/admin/storefront-preview", icon: "▧" },
  { title: "Supplier workspace", description: "Inspect supplier inventory and operations.", href: "/supplier", icon: "▣" },
];

export default async function AdminDashboard() {
  const client = await createSupplierServerClient();
  if (!client) redirect("/admin/sign-in");
  const { data, error } = await client.auth.getUser();
  if (error || !data.user || !isVerifiedPlatformAdmin(data.user)) redirect("/admin/sign-in");

  return <main className="container supplier-shell apex-branded-dashboard" style={{ minWidth: 0 }}>
    <p className="eyebrow">APEX ANABOLICS / PLATFORM ADMIN</p>
    <h1 style={{ fontSize: "clamp(2rem, 7vw, 3.5rem)", lineHeight: 1.1, overflowWrap: "anywhere" }}>CONTROL ROOM</h1>
    <p className="notice">Manage your storefront and supplier operations. Customer checkout is currently unavailable.</p>
    <section aria-label="Admin tools" className="apex-admin-grid">
      {brandScope()&&<Link href="/admin/branding" className="apex-admin-card"><span className="apex-admin-icon" aria-hidden="true">◈</span><span><strong>Branding</strong><small>Manage the Apex logo and color scheme.</small></span><span className="apex-admin-arrow" aria-hidden="true">→</span></Link>}
      {dashboardLinks.map(item => <Link key={item.href} href={item.href} className="apex-admin-card">
        <span className="apex-admin-icon" aria-hidden="true">{item.icon}</span>
        <span><strong>{item.title}</strong><small>{item.description}</small></span>
        <span className="apex-admin-arrow" aria-hidden="true">→</span>
      </Link>)}
    </section>
    <p className="notice">Need account details? <Link href="/account/profile">Open your profile</Link>.</p>
  </main>;
}
