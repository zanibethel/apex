import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("guest cart uses only a fixed fixture; admin quote still requires an admin",()=>{
 const guest=read("src/app/api/guest-cart-test/quote/route.ts");
 const admin=read("src/app/api/admin/cart-qa/quote/route.ts");
 const page=read("src/app/guest-cart-test/page.tsx");
 const ui=read("src/app/admin/cart-qa/controlled-cart-qa.tsx");
 assert.match(guest,/product_id:QA_PRODUCT_ID/);
 assert.match(guest,/canPlaceOrder:false,canPay:false/);
 assert.match(guest,/export function GET/);
 assert.doesNotMatch(guest,/POST|supabase|fetch\(|payment|Authorization/i);
 assert.match(admin,/isVerifiedPlatformAdmin\(data.user\)/);
 assert.match(page,/<ControlledCartQa guest\/>/);
 assert.doesNotMatch(page,/auth\.getUser|redirect\(/);
 assert.match(ui,/credentials:"omit"/);
 assert.match(ui,/review\?\.ok\?"Applied code":review\?"Code not applied"/);
});
test("percent-off inputs use a whole-number step anchored at one percent",()=>{
 const ui=read("src/app/chat-operations-tools.tsx");
 assert.match(ui,/min=\{discount.kind==="percentage"\?1:0\.01\}/);
 assert.match(ui,/step=\{discount.kind==="percentage"\?"1":"0\.01"\}/);
});
