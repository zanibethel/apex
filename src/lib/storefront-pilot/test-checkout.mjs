import {pilotEnabled, PLATFORM_FEE_BPS, RIDGE_GUEST_PATH} from "./settings.mjs";

export const DEMO_PRODUCT = Object.freeze({
 id:"trail-planner-pdf", name:"Weekend Trail Planner",
 description:"A printable checklist for planning a weekend hike.", amountCents:1200, currency:"USD",
});
export const DEMO_STORE = "ridge-and-trail.test";
export const DEFAULT_PAYMENT_MODE = "both";
export const DEFAULT_CARD_LAYOUT = "both";
const cardLayouts=Object.freeze({embedded:Object.freeze(["embedded"]),hosted:Object.freeze(["hosted"]),both:Object.freeze(["embedded","hosted"])});
export const STOREFRONT_ORIGIN = "https://stores.cooperative.chat";
const modes = Object.freeze({stripe:Object.freeze(["stripe"]),btcpay:Object.freeze(["btcpay"]),both:Object.freeze(["stripe","btcpay"])});
const usd = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});

export function sandboxCheckoutEnabled(env=process.env) {
 // The demonstrator is restricted to an explicitly flagged preview or local development.
 return pilotEnabled(env) && env.APEX_RIDGE_CHECKOUT_DEMO==="true" &&
  (env.VERCEL_ENV==="preview" || (!env.VERCEL_ENV && env.NODE_ENV==="development"));
}
/** @param {string} mode @returns {readonly string[]} */
export function paymentOptions(mode) {
 return Object.hasOwn(modes,mode)?modes[mode]:[];
}
/** @param {string} setting @returns {readonly string[]} */
export function stripePresentations(setting) {
 return Object.hasOwn(cardLayouts,setting)?cardLayouts[setting]:[];
}
export function displayUsd(cents) {
 return usd.format(cents / 100);
}
export function checkoutPath(channel="storefront", mode=DEFAULT_PAYMENT_MODE, cardLayout=DEFAULT_CARD_LAYOUT) {
 if(!["storefront","buy-button"].includes(channel)||!paymentOptions(mode).length||!stripePresentations(cardLayout).length)throw new Error("Invalid demo checkout options.");
 return RIDGE_GUEST_PATH+"/checkout?source="+channel+"&methods="+mode+(cardLayout===DEFAULT_CARD_LAYOUT?"":"&card="+cardLayout);
}
export function makeBuyButton(env=process.env) {
 const host = env.VERCEL_BRANCH_URL ?? env.VERCEL_URL;
 const origin = env.VERCEL_ENV==="preview" && /^[a-z0-9-]+\.vercel\.app$/i.test(host??"")
  ? "https://"+host : (!env.VERCEL_ENV && env.NODE_ENV==="development") ? "http://localhost:3000" : STOREFRONT_ORIGIN;
 const url = origin + checkoutPath("buy-button");
 // Fixed absolute destination. Never accept buyer/merchant HTML or a redirect URL.
 return '<a href="'+url.replaceAll("&","&amp;")+'">Buy the Weekend Trail Planner</a>';
}
export function feePreview(amount) {
 if(!Number.isSafeInteger(amount)||amount<1||amount>100_000_000) throw new Error("Invalid amount.");
 const platform = Math.floor(amount*PLATFORM_FEE_BPS/10_000);
 return {grossCents:amount, platformCents:platform, sellerCents:amount-platform};
}
export function startDemoOrder({id,mode,source,provider,cardLayout=DEFAULT_CARD_LAYOUT,presentation=provider==="stripe"?"hosted":null}) {
 if(typeof id!=="string" || !/^[a-f0-9-]{36}$/i.test(id) || !["storefront","buy-button"].includes(source) ||
  !paymentOptions(mode).includes(provider)||!stripePresentations(cardLayout).length||
  (provider==="stripe"?(typeof presentation!=="string"||!stripePresentations(cardLayout).includes(presentation)):presentation!==null))throw new Error("That test payment method is not offered.");
 return {
  id, store:DEMO_STORE, productId:DEMO_PRODUCT.id, source, provider, presentation, currency:DEMO_PRODUCT.currency,
  ...feePreview(DEMO_PRODUCT.amountCents), status:"awaiting_payment",
  fulfillment:"not_ready", simulated:true
 };
}
// Only fictional test evidence exists in this UI. This is not a provider webhook, receipt, or payout.
export function fixtureEvidence(order, phase) {
 const status = order.provider==="stripe" ?
  {pending:"unpaid",failed:"expired",settled:"paid"} :
  {pending:"Processing",failed:"Expired",settled:"Settled"};
 if(!Object.hasOwn(status,phase))throw new Error("Unknown simulation state.");
 return {
  testFixture:true, orderId:order.id, provider:order.provider, store:order.store,
  amount:order.grossCents, currency:order.currency, status:status[phase],
 };
}
export function applyFixtureEvidence(order,evidence) {
 if(order?.simulated!==true || evidence?.testFixture!==true || order.id!==evidence.orderId ||
  order.provider!==evidence.provider || order.store!==evidence.store ||
  order.grossCents!==evidence.amount || order.currency!==evidence.currency)
  throw new Error("Test payment does not match the order.");
 if(order.status==="paid"||order.status==="expired")return order;
 const matching = order.provider==="stripe" ? {pay:"paid", expire:"expired"}:{pay:"Settled",expire:"Expired"};
 if(evidence.status===matching.pay)return {...order,status:"paid",fulfillment:"seller_ready"};
 if(evidence.status===matching.expire)return {...order,status:"expired",fulfillment:"not_ready"};
 return order;
}
