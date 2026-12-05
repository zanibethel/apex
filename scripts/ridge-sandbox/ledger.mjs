import { DatabaseSync } from "node:sqlite";
import { DEMO_PRODUCT, DEMO_STORE, feePreview, startDemoOrder } from "../../src/lib/storefront-pilot/test-checkout.mjs";

export const isMerchantId = (value) => /^acct_[A-Za-z0-9]+$/.test(value ?? "");
export const isOrderId = (value) => typeof value === "string" &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
export const isTestSessionId = (value) => /^cs_test_[A-Za-z0-9]+$/.test(value ?? "");

export function openRidgeLedger(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS ridge_orders (
      id TEXT PRIMARY KEY,
      merchant TEXT NOT NULL,
      source TEXT NOT NULL CHECK(source IN ('storefront','buy-button')),
      presentation TEXT NOT NULL CHECK(presentation IN ('embedded','hosted')),
      product_id TEXT NOT NULL,
      name TEXT NOT NULL,
      currency TEXT NOT NULL CHECK(currency = 'USD'),
      gross_cents INTEGER NOT NULL CHECK(gross_cents > 0),
      fee_cents INTEGER NOT NULL CHECK(fee_cents BETWEEN 0 AND gross_cents),
      created_at INTEGER NOT NULL,
      session_id TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'awaiting_payment'
        CHECK(status IN ('awaiting_payment','expired','paid','review_required'))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS ridge_allocations (
      order_id TEXT PRIMARY KEY REFERENCES ridge_orders(id),
      platform_cents INTEGER NOT NULL,
      seller_before_processing_cents INTEGER NOT NULL
    ) STRICT;
  `);
  const get = (id, merchant) => db.prepare(`
    SELECT o.*, a.platform_cents, a.seller_before_processing_cents
    FROM ridge_orders o LEFT JOIN ridge_allocations a ON a.order_id=o.id
    WHERE o.id=? AND o.merchant=?`).get(id, merchant);
  function reserve({ id, merchant, source, presentation, now = Date.now() }) {
    if (!isOrderId(id) || !isMerchantId(merchant) || !Number.isSafeInteger(now)) {
      throw new Error("Invalid sandbox order.");
    }
    startDemoOrder({ id, mode: "stripe", source, provider: "stripe", presentation });
    db.prepare(`INSERT INTO ridge_orders
        (id,merchant,source,presentation,product_id,name,currency,gross_cents,fee_cents,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`)
      .run(id, merchant, source, presentation, DEMO_PRODUCT.id, DEMO_PRODUCT.name,
        DEMO_PRODUCT.currency, DEMO_PRODUCT.amountCents, feePreview(DEMO_PRODUCT.amountCents).platformCents, now);
    const order = get(id, merchant);
    if (!order || order.source !== source || order.presentation !== presentation) {
      throw new Error("Sandbox order already belongs to a different checkout.");
    }
    return order;
  }
  function bind({ id, merchant, sessionId }) {
    if (!isTestSessionId(sessionId)) throw new Error("Expected a Stripe sandbox session.");
    const result = db.prepare(`UPDATE ridge_orders SET session_id=?
      WHERE id=? AND merchant=? AND (session_id IS NULL OR session_id=?)`)
      .run(sessionId, id, merchant, sessionId);
    if (result.changes !== 1) throw new Error("Stripe session does not match the recorded order.");
    return get(id, merchant);
  }
  // Only call with a fresh, server-read Stripe response; never a browser or return URL payload.
  function reconcile({ id, merchant }, session) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const order = get(id, merchant);
      if (!order?.session_id || session?.id !== order.session_id || session.livemode !== false ||
          session.client_reference_id !== id || session.mode !== "payment" ||
          session.ui_mode !== (order.presentation === "embedded" ? "elements" : "hosted_page") ||
          session.metadata?.ridge_store !== DEMO_STORE || session.metadata?.ridge_merchant !== merchant ||
          session.metadata?.ridge_product !== order.product_id || session.metadata?.ridge_source !== order.source ||
          session.amount_total !== order.gross_cents || session.currency !== order.currency.toLowerCase()) {
        throw new Error("Stripe sandbox settlement did not match the order.");
      }
      let status = order.status;
      if (status !== "paid" && status !== "review_required") {
        if (session.status === "complete" && session.payment_status === "paid") {
          const pi = session.payment_intent;
          if (!pi || pi.object !== "payment_intent" || pi.livemode !== false ||
            pi.status !== "succeeded" || pi.amount_received !== order.gross_cents ||
            pi.currency !== order.currency.toLowerCase() || pi.application_fee_amount !== order.fee_cents ||
            pi.metadata?.ridge_order !== id) throw new Error("Stripe payment or fee did not match the order.");
          // No automatic fulfillment for a payment observed after expiry.
          status = status === "expired" ? "review_required" : "paid";
          if (status === "paid") db.prepare("INSERT INTO ridge_allocations VALUES (?,?,?)")
            .run(id, order.fee_cents, order.gross_cents - order.fee_cents);
        } else if (session.status === "expired" && session.payment_status === "unpaid") {
          status = "expired";
        }
      }
      if (status !== order.status) db.prepare("UPDATE ridge_orders SET status=? WHERE id=? AND merchant=?")
        .run(status, id, merchant);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return get(id, merchant);
  }
  return { reserve, get, bind, reconcile, close: () => db.close() };
}
