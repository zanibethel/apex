import test from "node:test";
import assert from "node:assert/strict";
import {
 DEMO_PRODUCT,STOREFRONT_ORIGIN,applyFixtureEvidence,checkoutPath,feePreview,fixtureEvidence,makeBuyButton,
 paymentOptions,sandboxCheckoutEnabled,startDemoOrder,stripePresentations
} from "../src/lib/storefront-pilot/test-checkout.mjs";
import {isPilotChromeRoute} from "../src/lib/storefront-pilot/settings.mjs";

const id="8cde7311-0f1c-4de8-a2d2-bfaedcfab124";
const start=(provider,mode="both",source="buy-button")=>startDemoOrder({id,mode,source,provider});
test("demo is gated independently and unavailable on production or unknown environments",()=>{
 const cfg={APEX_SHARED_STOREFRONT_PILOT:"true",APEX_RIDGE_CHECKOUT_DEMO:"true"};
 assert.equal(sandboxCheckoutEnabled({...cfg,VERCEL_ENV:"preview"}),true);
 assert.equal(sandboxCheckoutEnabled({...cfg,NODE_ENV:"development"}),true);
 assert.equal(sandboxCheckoutEnabled({...cfg,VERCEL_ENV:"production",NODE_ENV:"development"}),false);
 assert.equal(sandboxCheckoutEnabled(cfg),false);
 assert.equal(sandboxCheckoutEnabled({...cfg,VERCEL_ENV:"preview",APEX_RIDGE_CHECKOUT_DEMO:"false"}),false);
 assert.equal(sandboxCheckoutEnabled({VERCEL_ENV:"preview",APEX_RIDGE_CHECKOUT_DEMO:"true"}),false);
 assert.equal(isPilotChromeRoute("/ridgeandtrail/checkout",true),true);
 assert.equal(isPilotChromeRoute("/ridgeandtrail/button-demo",false),false);
});
test("buyers can use only one of the offered methods; product and money do not come from a URL",()=>{
 assert.deepEqual(paymentOptions("stripe"),["stripe"]);
 assert.deepEqual(paymentOptions("btcpay"),["btcpay"]);
 assert.deepEqual(paymentOptions("both"),["stripe","btcpay"]);
 assert.deepEqual(paymentOptions("__proto__"),[]);
 assert.throws(()=>start("btcpay","stripe"));
 assert.throws(()=>start("stripe","btcpay"));
 assert.throws(()=>start("stripe","both","https://malicious.invalid"));
 const stripe=start("stripe");
 const btc=start("btcpay","btcpay","storefront");
 assert.equal(stripe.productId,DEMO_PRODUCT.id);
 assert.equal(btc.productId,stripe.productId);
 assert.equal(stripe.grossCents,1200);
 assert.equal(btc.grossCents,stripe.grossCents);
});
test("both routes and the HTML snippet resolve to the one protected checkout",()=>{
 assert.equal(checkoutPath(),"/ridgeandtrail/checkout?source=storefront&methods=both");
 assert.equal(checkoutPath("buy-button"),"/ridgeandtrail/checkout?source=buy-button&methods=both");
 assert.equal(makeBuyButton({}),'<a href="'+STOREFRONT_ORIGIN+'/ridgeandtrail/checkout?source=buy-button&amp;methods=both">Buy the Weekend Trail Planner</a>');
 assert.match(makeBuyButton({VERCEL_ENV:"preview",VERCEL_BRANCH_URL:"apex-preview.vercel.app"}),/https:\/\/apex-preview\.vercel\.app\/ridgeandtrail/);
 assert.doesNotMatch(makeBuyButton({VERCEL_ENV:"preview",VERCEL_BRANCH_URL:'bad".vercel.app'}),/bad/);
 assert.throws(()=>checkoutPath("javascript:alert(1)"));
});
test("10% once, integer rounding conserves the gross, pending and expired don't fulfill",()=>{
 assert.deepEqual(feePreview(1200),{grossCents:1200,platformCents:120,sellerCents:1080});
 assert.deepEqual(feePreview(999),{grossCents:999,platformCents:99,sellerCents:900});
 for(const provider of ["stripe","btcpay"]){
  const order=start(provider);
  assert.equal(applyFixtureEvidence(order,fixtureEvidence(order,"pending")),order);
  const expired=applyFixtureEvidence(order,fixtureEvidence(order,"failed"));
  assert.equal(expired.fulfillment,"not_ready");
  assert.equal(applyFixtureEvidence(expired,fixtureEvidence(expired,"settled")),expired);
  const paid=applyFixtureEvidence(order,fixtureEvidence(order,"settled"));
  assert.equal(paid.fulfillment,"seller_ready");
  assert.equal(paid.status,"paid");
  assert.equal(applyFixtureEvidence(paid,fixtureEvidence(paid,"settled")),paid);
  const receipt=fixtureEvidence(order,"settled");
  for(const mismatch of [{provider:"other"},{amount:1},{currency:"EUR"},{store:"other"},{orderId:"other"},{testFixture:false}]){
   assert.throws(()=>applyFixtureEvidence(order,{...receipt,...mismatch}));
  }
 }
});

test("on-page and hosted card checkout are layouts of one Stripe payment rail",()=>{
 assert.deepEqual(stripePresentations("embedded"),["embedded"]);
 assert.deepEqual(stripePresentations("hosted"),["hosted"]);
 assert.deepEqual(stripePresentations("both"),["embedded","hosted"]);
 assert.deepEqual(stripePresentations("constructor"),[]);
 assert.equal(checkoutPath("buy-button","stripe","embedded"),"/ridgeandtrail/checkout?source=buy-button&methods=stripe&card=embedded");
 const input={id,mode:"both",source:"buy-button",provider:"stripe"};
 assert.throws(()=>startDemoOrder({...input,cardLayout:"embedded",presentation:"hosted"}));
 assert.throws(()=>startDemoOrder({...input,mode:"btcpay",presentation:"embedded"}));
 assert.throws(()=>startDemoOrder({...input,provider:"btcpay",presentation:"embedded"}));
 const embedded=startDemoOrder({...input,cardLayout:"embedded",presentation:"embedded"});
 const hosted=startDemoOrder({...input,cardLayout:"hosted",presentation:"hosted"});
 assert.equal(embedded.provider,"stripe");
 assert.equal(embedded.presentation,"embedded");
 assert.equal(hosted.presentation,"hosted");
 assert.equal(embedded.platformCents,hosted.platformCents);
 assert.equal(applyFixtureEvidence(embedded,fixtureEvidence(embedded,"pending")).fulfillment,"not_ready");
 assert.equal(applyFixtureEvidence(embedded,fixtureEvidence(embedded,"settled")).fulfillment,"seller_ready");
});
