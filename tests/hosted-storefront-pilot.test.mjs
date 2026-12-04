import test from "node:test";
import assert from "node:assert/strict";
import {pilotEnabled,previewHostname,previewProductMatches,normalizeBrand,pilotProducts,PLATFORM_FEE_BPS,paletteFor,themeInk,THEME_PRESETS,isPilotChromeRoute,pilotStoreUrl,matchingPilotLogo} from "../src/lib/storefront-pilot/settings.mjs";

test("preview is opt-in and can never switch the Apex production host",()=>{
 const env={APEX_SHARED_STOREFRONT_PILOT:"true"};
 assert.equal(pilotEnabled(env),true);
 assert.equal(pilotEnabled({...env,VERCEL_ENV:"production"}),false);
 assert.equal(pilotEnabled({}),false);
 assert.equal(previewHostname(" Ridge-And-Trail.TEST. "),"ridge-and-trail.test");
 for(const host of ["apexanabolics.co","www.apexanabolics.co","ridge.test:443","https://ridge.test","ridge.test/abc","evil.ridge.test"])
  assert.equal(previewHostname(host),null);
});
test("product finder filters only the supplied store catalog",()=>{
 const ridge=[{title:"Bottle",description:"Trail gear"}], harbor=[{title:"Notebook",description:"Stationery"}];
 assert.deepEqual(previewProductMatches(ridge,"notebook"),[]);
 assert.deepEqual(previewProductMatches(harbor,"notebook"),harbor);
});
test("brand setup accepts a domain request and rejects Apex and non-color CSS input",()=>{
 const draft={name:"  Trail Goods  ",tagline:"Fictional test",...THEME_PRESETS.Woodland,requested_domain:"Shop.Example.com"};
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

test("palette roles are independently configurable and validate as hex colors",()=>{
 const preset=THEME_PRESETS.Desert;
 const data={name:"Ridge & Trail",tagline:"Fictional test",...preset};
 assert.deepEqual(paletteFor(normalizeBrand(data)),preset);
 for(const key of Object.keys(preset)) {
  assert.equal(normalizeBrand({...data,[key]:"url(example.com)"}),null);
  assert.equal(normalizeBrand({...data,[key]:undefined}),null);
 }
 assert.deepEqual(paletteFor({accent:"#112233"}),{...THEME_PRESETS.Woodland,accent:"#112233"});
});
test("each theme role automatically gets accessible black or white text",()=>{
 assert.equal(themeInk("#000000"),"#FFFFFF");
 assert.equal(themeInk("#FFFFFF"),"#000000");
 assert.equal(themeInk("#767676"),"#000000");
 for(const palette of Object.values(THEME_PRESETS)) for(const color of Object.values(palette)){
  const n=color.slice(1).match(/../g).map(pair=>parseInt(pair,16)/255)
   .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  const luminance=n[0]*.2126+n[1]*.7152+n[2]*.0722;
  const ratio=themeInk(color)==="#000000"?(luminance+.05)/.05:1.05/(luminance+.05);
  assert.ok(ratio>=4.5);
 }
});

test("pilot chrome is isolated from the production layout, sign-in and asset paths",()=>{
 assert.equal(isPilotChromeRoute("/storefront-pilot",true),true);
 assert.equal(isPilotChromeRoute("/storefront-pilot/",true),true);
 assert.equal(isPilotChromeRoute("/storefront-pilot",pilotEnabled({VERCEL_ENV:"production",APEX_SHARED_STOREFRONT_PILOT:"true"})),false);
 for(const path of ["/","/supplier","/supplier/sign-in","/storefront-pilot/ridge-and-trail-logo.png"]){
  assert.equal(isPilotChromeRoute(path,true),false);
 }
});
test("pilot sign-in returns to the selected store without accepting external redirects",()=>{
 assert.equal(pilotStoreUrl("Ridge-and-Trail.TEST"),"/storefront-pilot?store=ridge-and-trail.test");
 for(const input of ["//example.org","https://example.org","ridge.test?to=//example.org","/supplier",undefined]){
  assert.equal(pilotStoreUrl(input),"/storefront-pilot");
 }
});
test("only saved raster logo data can be rendered in the header",()=>{
 assert.equal(matchingPilotLogo("data:image/png;base64,AAAA"),"data:image/png;base64,AAAA");
 for(const logo of ["https://example.org/mark.png","javascript:alert(1)","data:image/svg+xml;base64,AAAA",null]){
  assert.equal(matchingPilotLogo(logo),null);
 }
});

test("only Ridge & Trail resolves to the guest preview path",async()=>{
 const {pilotGuestPath,RIDGE_GUEST_PATH,pilotTheme}=await import("../src/lib/storefront-pilot/settings.mjs");
 assert.equal(pilotGuestPath("RIDGE-AND-TRAIL.test"),RIDGE_GUEST_PATH);
 for(const other of ["harbor-notes.test","apexanabolics.co","ridgeandtrail","https://ridge-and-trail.test",undefined]){
  assert.equal(pilotGuestPath(other),null);
 }
 for(const enabled of [true,false]){
  assert.equal(isPilotChromeRoute(RIDGE_GUEST_PATH,enabled),enabled);
  assert.equal(isPilotChromeRoute(RIDGE_GUEST_PATH+"/",enabled),enabled);
  assert.equal(isPilotChromeRoute(RIDGE_GUEST_PATH+"/admin",enabled),false);
 }
 assert.equal(pilotTheme(THEME_PRESETS.Woodland)["--pilot-bg"],THEME_PRESETS.Woodland.background);
});
