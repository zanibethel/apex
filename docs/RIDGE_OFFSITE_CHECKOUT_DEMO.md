# Ridge & Trail off-site checkout pilot

Preview-only, fictional digital product: **Weekend Trail Planner**, $12.00 USD.
The product card on Ridge & Trail and the standalone fictional **Trail Notes**
partner page link to the same checkout, with a source tag. The partner page
shows the exact copy-and-paste HTML. This is hosted checkout, not an embedded
payment form. No real payment provider is contacted and no buyer data is collected.

## Try it locally

Run `APEX_SHARED_STOREFRONT_PILOT=true APEX_RIDGE_CHECKOUT_DEMO=true npm run dev`
and open `/ridgeandtrail`. Follow **See the off-site buy button**. For a protected
Vercel test preview only, set both flags on the exact preview branch. Do not attach
the public storefront domain to this branch. Both new routes return 404 when the
flags are off or the deployment is production.

- Stripe only, BTCPay only, and Both show the expected choices; in Both the buyer
  selects one method for the entire order.
- Pending/expired test attempts do not release fulfillment. A matching simulated
  settlement makes the sample order ready for seller fulfillment.
- The demonstration shows $1.20 platform fee and $10.80 sample seller proceeds
  before provider fees. These numbers are illustrative, not amounts transferred.
- State is browser-demo only; refresh resets it. Nothing is saved to a merchant
  account or order database, no file or email is sent, and no money moves.

## Gate for real provider sandbox tests

1. Stripe needs a dedicated test connected merchant with its required capabilities
   active, scoped test credentials, and Checkout Session plus signed-event and
   connected-account readback. The existing owner invoice sandbox is not a
   merchant Checkout integration. Use direct charges and a single application fee.
2. BTCPay needs a verified **regtest** instance, one scoped Ridge store, and
   exclusively regtest wallets. Reuse the existing Greenfield and Prism proof as
   a baseline, but do not use Apex's order records, wallet targets, or split policy.
   Check `Settled` and provider readback before treating an order as paid. Confirm
   the Prism splits against the regtest wallets independently of the order status.
3. Before involving either provider, add a durable test order store with one active
   payment attempt per order, merchant scoping, signed-event deduplication, replay
   safety, amount and currency readback, and an atomic order-to-fulfillment
   transition. Handle late Bitcoin payment and expiration explicitly; no automatic
   fallback or cross-provider handoff on an ambiguous payment.
4. Verify the same fixture product and off-site link on both test rails; confirm
   10% once, processing/network fees separately, refunds, and payout reconciliation.
   Live payment, payout, download fulfillment, merchant onboarding, and public API
   are separate releases.
