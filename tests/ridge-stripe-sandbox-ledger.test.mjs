import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import Stripe from "stripe";
import { openRidgeLedger } from "../scripts/ridge-sandbox/ledger.mjs";
import { openStripeSandbox, hostedCheckoutUrl } from "../scripts/ridge-sandbox/stripe.mjs";

const env = {
  RIDGE_STRIPE_SANDBOX_ENABLED: "1",
  RIDGE_STRIPE_SANDBOX_KEY: ["rk", "test", "notasecret"].join("_"),
  RIDGE_STRIPE_SANDBOX_PLATFORM: "acct_platform",
  RIDGE_STRIPE_SANDBOX_MERCHANT: "acct_ridge",
};

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "ridge-test-"));
  const file = join(dir, "orders.sqlite");
  let current = openRidgeLedger(file);
  const sessions = new Map();
  const requests = [];
  const creates = new Map();
  let loseCreateReply = false;
  let ready = true;
  let correctPlatform = true;
  class FixtureClient {
    constructor(key, options) {
      return new Stripe(key, { ...options, maxNetworkRetries: 0, httpClient: Stripe.createFetchHttpClient(
        async (url, init) => {
          const { pathname, searchParams } = new URL(url);
          const headers = new Headers(init.headers);
          const form = new URLSearchParams(init.body);
          const respond = (data, status = 200) => new Response(JSON.stringify(data), { status });
          requests.push({ url, method: init.method, pathname, searchParams, headers, form });
          if (pathname === "/v1/account") return respond({ id: correctPlatform ? "acct_platform" : "acct_other" });
          if (pathname === "/v2/core/accounts/acct_ridge") {
            return respond({ id: "acct_ridge", livemode: false,
              configuration: { merchant: { capabilities: { card_payments: { status: ready ? "active" : "pending" } } } } });
          }
          if (pathname === "/v1/checkout/sessions" && init.method === "POST") {
            const key = headers.get("idempotency-key");
            if (!creates.has(key)) {
              const id = "cs_test_" + creates.size;
              const ui = form.get("ui_mode");
              creates.set(key, id);
              sessions.set(id, {
                id, mode: "payment", livemode: false, status: "open", payment_status: "unpaid", ui_mode: ui,
                currency: "usd", amount_total: 1200, client_reference_id: form.get("client_reference_id"),
                metadata: Object.fromEntries([...form].filter(([k]) => k.startsWith("metadata[")).map(([k,v]) => [k.slice(9,-1),v])),
                url: ui === "hosted_page" ? "https://checkout.stripe.com/c/pay/" + id : null,
              });
            }
            if (loseCreateReply) { loseCreateReply = false; throw new Error("fixture dropped response after acceptance"); }
            return respond(sessions.get(creates.get(key)));
          }
          const session = sessions.get(pathname.split("/").at(-1));
          if (session) return respond(session);
          return respond({ error: { message: "Unexpected test route" } }, 400);
        },
      ) });
    }
  }
  t.after(() => { current.close(); rmSync(dir, { recursive: true, force: true }); });
  return {
    file, get ledger() { return current; },
    reopen() { current.close(); current = openRidgeLedger(file); },
    declineCapabilities() { ready = false; },
    setWrongPlatform() { correctPlatform = false; },
    loseCreateReply() { loseCreateReply = true; },
    requests, creates, sessions, service: openStripeSandbox(env, FixtureClient),
  };
}

const order = (source = "buy-button", presentation = "hosted") => ({ id: randomUUID(), source, presentation });
const asPaid = (session) => ({
  ...session, status: "complete", payment_status: "paid",
  payment_intent: { id: "pi_fixture", object: "payment_intent", livemode: false, status: "succeeded",
    amount_received: 1200, currency: "usd", application_fee_amount: 120, metadata: { ridge_order: session.client_reference_id } },
});

test("Ridge sandbox rejects live keys, production and deployed previews before client creation", () => {
  for (const overrides of [
    { NODE_ENV: "production" }, { VERCEL_ENV: "preview" }, { VERCEL: "1" },
    { RIDGE_STRIPE_SANDBOX_KEY: ["sk", "live", "fake"].join("_") },
    { RIDGE_STRIPE_SANDBOX_MERCHANT: env.RIDGE_STRIPE_SANDBOX_PLATFORM },
    { RIDGE_STRIPE_SANDBOX_ENABLED: "0" },
  ]) assert.throws(() => openStripeSandbox({ ...env, ...overrides }, class {
    constructor() { assert.fail("Stripe client should not be initialized"); }
  }), /local Stripe sandbox/);
  assert.throws(() => hostedCheckoutUrl({ livemode: false, status: "open", url: "https://checkout.stripe.com.evil.invalid/" }), /Unexpected/);
});

test("Ridge offsite and storefront sessions use the same seller, amount and fee, with distinct Stripe presentations", async (t) => {
  const f = fixture(t);
  for (const [source, presentation] of [["buy-button", "hosted"], ["storefront", "embedded"]]) {
    const input = order(source, presentation);
    const result = await f.service.start(f.ledger, input);
    assert.equal(result.order.status, "awaiting_payment");
    assert.equal(result.order.platform_cents, null);
    assert.equal(Boolean(hostedCheckoutUrl(result.session)), presentation === "hosted");
    const [account, readiness, request] = f.requests.slice(-3);
    assert.equal(account.pathname, "/v1/account");
    assert.equal(readiness.searchParams.get("include[0]"), "configuration.merchant");
    assert.equal(request.headers.get("stripe-account"), "acct_ridge");
    assert.equal(request.headers.get("stripe-version"), "2026-11-18.endive");
    assert.equal(request.form.get("metadata[ridge_source]"), source);
    assert.equal(request.form.get("ui_mode"), presentation === "hosted" ? "hosted_page" : "elements");
    assert.equal(request.form.has("return_url"), presentation === "embedded");
    assert.equal(request.form.has("success_url"), presentation === "hosted");
    assert.equal(request.form.get("adaptive_pricing[enabled]"), "false");
    assert.equal(request.form.get("line_items[0][price_data][unit_amount]"), "1200");
    assert.equal(request.form.get("payment_intent_data[application_fee_amount]"), "120");
    assert.equal(request.form.get("payment_intent_data[metadata][ridge_order]"), input.id);
    assert.equal(request.form.get("transfer_data[destination]"), null);
  }
});

test("Ridge settlement survives a restart and allocates once from matched paid evidence, not pending or browser return", async (t) => {
  const f = fixture(t);
  const input = order();
  const { session } = await f.service.start(f.ledger, input);
  f.reopen();
  f.sessions.set(session.id, { ...session, status: "complete" });
  assert.equal((await f.service.refresh(f.ledger, input.id)).platform_cents, null);
  for (const mismatch of [
    { amount_total: 1100 }, { livemode: true }, { currency: "eur" },
    { metadata: { ...session.metadata, ridge_merchant: "acct_other" } },
    { payment_intent: { ...asPaid(session).payment_intent, application_fee_amount: 0 } },
    { payment_intent: { ...asPaid(session).payment_intent, amount_received: 1 } },
  ]) {
    f.sessions.set(session.id, { ...asPaid(session), ...mismatch });
    await assert.rejects(f.service.refresh(f.ledger, input.id), /did not match/);
    assert.equal(f.ledger.get(input.id, "acct_ridge").platform_cents, null);
  }
  f.sessions.set(session.id, asPaid(session));
  const results = await Promise.all([f.service.refresh(f.ledger, input.id), f.service.refresh(f.ledger, input.id)]);
  assert.deepEqual(results[0], results[1]);
  assert.equal(results[0].status, "paid");
  assert.equal(results[0].platform_cents, 120);
  assert.equal(results[0].seller_before_processing_cents, 1080);
  assert.equal(f.requests.at(-1).headers.get("stripe-account"), "acct_ridge");
  assert.equal(f.requests.at(-1).searchParams.get("expand[0]"), "payment_intent");
  f.sessions.set(session.id, session);
  assert.equal((await f.service.refresh(f.ledger, input.id)).status, "paid");
});

test("Ridge rail selection and merchant are immutable, and retry after lost response reuses the same Stripe session", async (t) => {
  const f = fixture(t);
  const input = order();
  f.loseCreateReply();
  await assert.rejects(f.service.start(f.ledger, input));
  f.reopen();
  const { session } = await f.service.start(f.ledger, input);
  assert.equal(f.creates.size, 1);
  assert.equal(f.ledger.get(input.id, "acct_other"), undefined);
  assert.throws(() => f.ledger.reserve({ ...input, merchant: "acct_other" }), /different checkout/);
  await assert.rejects(f.service.start(f.ledger, { ...input, presentation: "embedded" }), /different checkout/);
  assert.equal((await f.service.start(f.ledger, input)).session.id, session.id);
});

test("Ridge does not create sessions for an inactive seller, different platform, or stale unlinked attempt", async (t) => {
  const f = fixture(t);
  f.setWrongPlatform();
  await assert.rejects(f.service.start(f.ledger, order()), /Wrong Stripe sandbox platform/);
  assert.equal(f.requests.length, 1);
  const other = fixture(t);
  other.declineCapabilities();
  await assert.rejects(other.service.start(other.ledger, order()), /not ready/);
  const stale = order();
  other.ledger.reserve({ ...stale, merchant: "acct_ridge", now: Date.now() - 21 * 60 * 60 * 1000 });
  await assert.rejects(other.service.start(other.ledger, stale), /too old/);
  assert.equal(other.creates.size, 0);
});

test("Ridge expiry remains unfulfilled and late paid evidence moves to review, not allocation", async (t) => {
  const f = fixture(t);
  const input = order();
  const { session } = await f.service.start(f.ledger, input);
  f.sessions.set(session.id, { ...session, status: "expired" });
  assert.equal((await f.service.refresh(f.ledger, input.id)).status, "expired");
  f.sessions.set(session.id, asPaid(session));
  const reconciled = await f.service.refresh(f.ledger, input.id);
  assert.equal(reconciled.status, "review_required");
  assert.equal(reconciled.platform_cents, null);
});

test("Ridge operator command refuses to run without sandbox configuration", (t) => {
  const f = fixture(t);
  const proc = spawnSync(process.execPath, ["scripts/ridge-sandbox/cli.mjs", "start", f.file, randomUUID(), "buy-button"], { env: {}, encoding: "utf8" });
  assert.equal(proc.status, 1);
  assert.match(proc.stderr, /local Stripe sandbox/);
  assert.equal(proc.stdout, "");
});
