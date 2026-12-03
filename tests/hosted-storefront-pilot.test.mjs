import test from "node:test";
import assert from "node:assert/strict";
import {pilotConfig,normalizeBrand,pilotProducts,PLATFORM_FEE_BPS} from "../src/lib/storefront-pilot/settings.mjs";

test("pilot cannot target the live Apex project or Vercel production",()=>{
 const env={APEX_STOREFRONT_PILOT:"true",APEX_PILOT_SUPABASE_URL:"https://abcdefghijklmnopqrst.supabase.co",APEX_PILOT_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fixture"};
 assert.ok(pilotConfig(env));
 assert.equal(pilotConfig({...env,VERCEL_ENV:"production"}),null);
 assert.equal(pilotConfig({...env,NEXT_PUBLIC_SUPABASE_URL:env.APEX_PILOT_SUPABASE_URL}),null);
 assert.equal(pilotConfig({...env,APEX_PILOT_SUPABASE_URL:"https://fhqpkpztercadcxspdkg.supabase.co"}),null);
 assert.equal(pilotConfig({...env,APEX_PILOT_SUPABASE_PUBLISHABLE_KEY:"sb_secret_fixture"}),null);
 assert.equal(pilotConfig({...env,APEX_STOREFRONT_PILOT:"false"}),null);
});
test("brand setup accepts a domain request and rejects Apex and non-color CSS input",()=>{
 const draft={name:"  Trail Goods  ",tagline:"Fictional test",accent:"#276752",requested_domain:"Shop.Example.com"};
 assert.deepEqual(normalizeBrand(draft),{...draft,name:"Trail Goods",requested_domain:"shop.example.com"});
 assert.equal(normalizeBrand({...draft,requested_domain:"shop.apexanabolics.co"}),null);
 assert.equal(normalizeBrand({...draft,requested_domain:"https://shop.example.com"}),null);
 assert.equal(normalizeBrand({...draft,accent:"url(example.com)"}),null);
 assert.equal(PLATFORM_FEE_BPS,1000);
});
test("shared CSV parser imports only supported product fields and rejects ID reuse",()=>{
 assert.deepEqual(pilotProducts("sku,title,price,source_cost\ntrail,Trail bottle,24.99,10.00"),
  {error:null,rows:[{sku:"TRAIL",title:"Trail bottle",description:"",price_cents:2499}]});
 for(const csv of ["sku,title,price\ntrail,A,1\nTRAIL,B,2","sku,title,price,product_id\nA,A,1,11111111-1111-4111-a111-111111111111","sku,title,price\nA,=1+1,1","sku,title,price,store_id\nA,A,1,x"]){
  assert.ok(pilotProducts(csv).error);
 }
});
