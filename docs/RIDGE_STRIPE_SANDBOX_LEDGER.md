# Ridge & Trail Stripe sandbox ledger

This is an operator-only, local step after the browser simulation in
[the off-site checkout demo](./RIDGE_OFFSITE_CHECKOUT_DEMO.md). It is not imported
by the application, creates no deployed route, and never connects to Supabase.
Nothing changes for live Apex, Cooperative Stores, RaiseHub, or BTCPay.

## What's implemented

- The storefront and off-site buy button carry different source labels for the
  same fixed $12 fictional product. The local operator picks a source. No buyer
  or card details are stored by the harness.
- Both Stripe request shapes use test-mode Connect direct charges on a distinct
  seller account: Stripe-hosted Checkout and Checkout Sessions with Elements.
  The CLI opens only the hosted flow. There is no embedded live form; the
  protected demo remains simulated.
- An on-disk SQLite ledger records one immutable selection and one provider
  session per order. A retry uses the same Stripe idempotency key. The same
  order cannot switch merchant or presentation, and there is no cross-rail
  fallback. Stale unlinked attempts are held rather than silently recreated.
- An operator refresh reads the session and expanded PaymentIntent from the
  configured seller's Stripe account. Both must agree with the recorded test
  mode, sale, amount, and 10% fee. Pending/expired orders have no allocation,
  repeat refreshes don't duplicate the split, and payment after recorded expiry
  goes to review. A confirmed test payment records $1.20 Cooperative and $10.80
  seller **before processing fees**. This is a recorded allocation, not payout
  confirmation. Do not use this tool as a fulfillment or accounting system.

## How to run a real sandbox smoke test

Use Node 22.13+ or Node 24, a dedicated Stripe sandbox platform, and its own
Accounts v2 connected test seller with active merchant card capability. Inject
a sandbox-only restricted key from a secret store, with platform/account read
and connected-account Checkout Session read/create and PaymentIntent read.
Use `RIDGE_STRIPE_SANDBOX_PLATFORM` and `RIDGE_STRIPE_SANDBOX_MERCHANT` for
their distinct account IDs, `RIDGE_STRIPE_SANDBOX_KEY` for the injected
credential and `RIDGE_STRIPE_SANDBOX_ENABLED=1` to opt in locally. Never paste a
key into chat, a command argument, or the repository. Do not use RaiseHub or Apex
credentials. The harness refuses production, Vercel, live keys and live sessions.

In an untracked scratch directory:

```sh
db="$(mktemp -d)/orders.sqlite"
id="$(node -p 'require("node:crypto").randomUUID()')"
node scripts/ridge-sandbox/cli.mjs start "$db" "$id" buy-button
# Open the returned checkout.stripe.com URL. Use a Stripe test card only.
node scripts/ridge-sandbox/cli.mjs refresh "$db" "$id"
node scripts/ridge-sandbox/cli.mjs refresh "$db" "$id"
```

The local return URL is informational, not a settlement signal. The first
refresh while unpaid must show no allocation. After paying with a test card,
both refreshes must yield the same paid result. Keep the SQLite file private;
it is throwaway test state. Confirm the Stripe application fee and seller
balance in the sandbox before claiming the fee moved. The default automated
tests exercise the actual Stripe SDK request serialization against an in-process
fixture; they do not call Stripe or verify Connect onboarding, payment or payout.

Next: acquire a dedicated sandbox connected seller, run the real test above,
wire the protected on-page test UI to a sandbox database and authenticated,
signed Connect webhook handler with provider readback and idempotent settlement.
Test refund/dispute and async payment handling before any buyer-facing use.
Test BTCPay separately against a dedicated disposable regtest store and wallet.
