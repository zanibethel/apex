import test from "node:test";
import assert from "node:assert/strict";
import {brandScope,CLASSIC,PRESETS,normalizeBrandForm,parseBrand,themeInk} from "../src/lib/branding/settings.mjs";

test("production, enabled preview and unrelated builds select distinct scopes",()=>{
 assert.equal(brandScope({VERCEL_ENV:"production",APEX_BRANDING_PREVIEW:"true"}),"live");
 assert.equal(brandScope({VERCEL_ENV:"preview",APEX_BRANDING_PREVIEW:"true"}),"preview");
 assert.equal(brandScope({VERCEL_ENV:"preview"}),null);
 assert.equal(brandScope({}),null);
});
test("missing/custom-off branding keeps the existing Apex design",()=>{
 assert.deepEqual(parseBrand(),{...CLASSIC,display_name:"",tagline:"",logo:null,custom_palette:false});
 assert.equal(parseBrand({...PRESETS.Woodland,custom_palette:false}).custom_palette,false);
 assert.equal(parseBrand({...PRESETS.Woodland,custom_palette:true}).custom_palette,true);
 assert.equal(parseBrand({...PRESETS.Woodland,background:"url(example.org)",custom_palette:true}).custom_palette,false);
 assert.equal(parseBrand({logo:"data:image/svg+xml;base64,AAAA"}).logo,null);
});
test("branding accepts only display fields and valid hex, ignoring domain and payment fields",()=>{
 const data=new FormData();
 for(const [key,value] of Object.entries({...PRESETS.Desert,display_name:" Apex ",tagline:" test ",scope:"live",domain:"evil.example",payments:"true",custom_palette:"on"}))data.set(key,value);
 assert.deepEqual(normalizeBrandForm(data),{...PRESETS.Desert,display_name:"Apex",tagline:"test",custom_palette:true});
 for(const role of Object.keys(CLASSIC)){
  const value=data.get(role);data.set(role,"#f00");assert.equal(normalizeBrandForm(data),null);data.set(role,value);
 }
});
test("theme colors pick solid readable black or white text",()=>{
 assert.equal(themeInk("#07080B"),"#FFFFFF");
 assert.equal(themeInk("#FFFFFF"),"#000000");
 assert.equal(themeInk("#767676"),"#000000");
});
