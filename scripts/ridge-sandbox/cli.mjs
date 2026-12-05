import { openRidgeLedger, isOrderId } from "./ledger.mjs";
import { hostedCheckoutUrl, openStripeSandbox } from "./stripe.mjs";

let ledger;
try {
  const [command, file, id, source] = process.argv.slice(2);
  if (!["start", "refresh"].includes(command) || !file || !isOrderId(id) ||
      (command === "start" && !["storefront", "buy-button"].includes(source)) ||
      (command === "refresh" && source !== undefined)) {
    throw new Error("Usage: start <scratch database path> <order UUID> <storefront|buy-button>, or refresh <path> <UUID>.");
  }
  const stripe = openStripeSandbox();
  process.umask(0o077);
  ledger = openRidgeLedger(file);
  const summarize = (order) => ({
    id: order.id, source: order.source, status: order.status, grossCents: order.gross_cents,
    platformCents: order.platform_cents, sellerBeforeProcessingCents: order.seller_before_processing_cents,
  });
  if (command === "start") {
    const { order, session } = await stripe.start(ledger, { id, source, presentation: "hosted" });
    console.log(JSON.stringify({ ...summarize(order), checkoutUrl: hostedCheckoutUrl(session) }, null, 2));
  } else {
    console.log(JSON.stringify(summarize(await stripe.refresh(ledger, id)), null, 2));
  }
} catch (error) {
  // Stripe SDK error objects can contain request details; don't print them.
  console.error(error?.type?.startsWith("Stripe") ? "Stripe sandbox request failed. Check sandbox permissions and account configuration." : error.message);
  process.exitCode = 1;
} finally {
  ledger?.close();
}
