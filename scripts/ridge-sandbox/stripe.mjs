import Stripe from "stripe";
import { DEMO_STORE } from "../../src/lib/storefront-pilot/test-checkout.mjs";
import { isMerchantId, isTestSessionId } from "./ledger.mjs";

const SAFE_RETURN = "http://localhost:3000/ridgeandtrail/checkout";
const API_VERSION = "2026-11-18.endive";

export function openStripeSandbox(env = process.env, Client = Stripe) {
  const key = env.RIDGE_STRIPE_SANDBOX_KEY;
  const merchant = env.RIDGE_STRIPE_SANDBOX_MERCHANT;
  const platform = env.RIDGE_STRIPE_SANDBOX_PLATFORM;
  if (env.RIDGE_STRIPE_SANDBOX_ENABLED !== "1" || env.VERCEL || env.VERCEL_ENV ||
      env.NODE_ENV === "production" || !/^(rk|sk)_test_[A-Za-z0-9]+$/.test(key ?? "") ||
      !isMerchantId(merchant) || !isMerchantId(platform) || merchant === platform) {
    throw new Error("Configure a local Stripe sandbox and a distinct connected test merchant.");
  }

  const stripe = new Client(key, { apiVersion: API_VERSION, timeout: 10_000, maxNetworkRetries: 1 });
  const context = { stripeAccount: merchant };
  async function assertAccount() {
    const owner = await stripe.accounts.retrieve();
    if (owner.id !== platform) throw new Error("Wrong Stripe sandbox platform.");
    const account = await stripe.v2.core.accounts.retrieve(merchant, { include: ["configuration.merchant"] });
    if (account.id !== merchant || account.livemode !== false || account.closed ||
        account.configuration?.merchant?.capabilities?.card_payments?.status !== "active") {
      throw new Error("Stripe sandbox merchant is not ready to accept cards.");
    }
  }
  const read = (sessionId) => {
    if (!isTestSessionId(sessionId)) throw new Error("Only Stripe sandbox sessions are accepted.");
    return stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] }, context);
  };

  return {
    async start(ledger, { id, source, presentation }) {
      let order = ledger.reserve({ id, merchant, source, presentation });
      if (order.session_id) {
        const session = await read(order.session_id);
        order = ledger.reconcile({ id, merchant }, session);
        return { order, session };
      }
      // Don't mint another Stripe session after the idempotency key retention window.
      if (Date.now() - order.created_at >= 20 * 60 * 60 * 1000) {
        throw new Error("Unlinked test order is too old to retry automatically.");
      }
      await assertAccount();
      const embedded = presentation === "embedded";
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        adaptive_pricing: { enabled: false },
        ui_mode: embedded ? "elements" : "hosted_page",
        integration_identifier: "ridge_sandbox_vnrdqkls",
        ...(embedded ? { return_url: SAFE_RETURN } : { success_url: SAFE_RETURN, cancel_url: SAFE_RETURN }),
        line_items: [{ quantity: 1, price_data: {
          currency: order.currency.toLowerCase(), unit_amount: order.gross_cents, product_data: { name: order.name },
        } }],
        client_reference_id: id,
        metadata: { ridge_store: DEMO_STORE, ridge_merchant: merchant, ridge_product: order.product_id, ridge_source: source },
        payment_intent_data: { application_fee_amount: order.fee_cents, metadata: { ridge_order: id } },
      }, { ...context, idempotencyKey: "ridge-sandbox-order-" + id });
      if (!isTestSessionId(session.id) || session.livemode !== false) throw new Error("Stripe did not return a sandbox session.");
      // Persist the association before releasing the checkout URL or client secret.
      order = ledger.bind({ id, merchant, sessionId: session.id });
      return { order, session };
    },

    async refresh(ledger, id) {
      const order = ledger.get(id, merchant);
      if (!order?.session_id) throw new Error("No Stripe sandbox session recorded for this order.");
      return ledger.reconcile({ id, merchant }, await read(order.session_id));
    },
  };
}

export function hostedCheckoutUrl(session) {
  if (session?.livemode !== false || session.status !== "open" || !session.url) return undefined;
  const url = new URL(session.url);
  if (url.origin !== "https://checkout.stripe.com" || url.username || url.password) {
    throw new Error("Unexpected Stripe sandbox checkout URL.");
  }
  return url.href;
}
