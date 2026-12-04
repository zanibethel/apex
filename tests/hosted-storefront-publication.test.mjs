import test from "node:test";
import assert from "node:assert/strict";
import {makePublication,sanitizePublication,publicationToken} from "../src/lib/storefront-pilot/publication.mjs";

const brand={name:"Ridge & Trail",tagline:"Draft",logo:"data:image/png;base64,AAAA",
  requested_domain:"keep-private.test",supplier_id:"private",stripe_account:"private"};
const rows=[
 {sku:"BOTTLE",title:"Sample bottle",description:"One",price_cents:"2400",source_cost:10},
 {sku:"PACK",title:"Draft pack",description:"Two",price_cents:4800},
];
test("publication includes only selected storefront fields and never updates with draft edits",()=>{
 const snapshot=makePublication(brand,rows,["BOTTLE"]);
 assert.equal(snapshot.products.length,1);
 assert.deepEqual(snapshot.products[0],{sku:"BOTTLE",title:"Sample bottle",description:"One",price_cents:2400});
 assert.equal(snapshot.logo,brand.logo);
 for(const key of ["requested_domain","supplier_id","stripe_account"]) assert.equal(Object.hasOwn(snapshot,key),false);
 const newDraft={...brand,name:"Edited after publish"};
 assert.notEqual(snapshot.name,newDraft.name);
 assert.deepEqual(makePublication(brand,rows,[]).products,[]);
});
test("invalid selections and malformed payloads cannot be displayed",()=>{
 for(const selection of [["HARBOR"],["unknown"],["</script>"],Array.from({length:49},(_,i)=>"p"+i)])
  assert.equal(makePublication(brand,rows,selection),null);
 assert.equal(sanitizePublication({...brand,products:[{...rows[0],price_cents:-1}]}),null);
 assert.equal(sanitizePublication({...brand,products:[],logo:"https://other.test/logo"}).logo,null);
 assert.equal(sanitizePublication({...brand,products:[rows[1],rows[1]]}),null);
});
test("publishing requires the preview flag and server key, and is disabled in production",()=>{
 const env={APEX_SHARED_STOREFRONT_PILOT:"true",APEX_PILOT_PUBLICATION_READ_KEY:"a".repeat(64)};
 assert.equal(publicationToken({...env,VERCEL_ENV:"preview"}),env.APEX_PILOT_PUBLICATION_READ_KEY);
 for(const candidate of [env,{...env,VERCEL_ENV:"production"},{...env,VERCEL_ENV:"preview",APEX_SHARED_STOREFRONT_PILOT:"false"},{...env,VERCEL_ENV:"preview",APEX_PILOT_PUBLICATION_READ_KEY:"short"}])
  assert.equal(publicationToken(candidate),null);
});
