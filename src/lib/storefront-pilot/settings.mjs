import {parseProductCsv} from "../catalog/product-csv.mjs";

export const PLATFORM_FEE_BPS=1000;
const APEX_PROJECT="fhqpkpztercadcxspdkg";

export function pilotConfig(env=process.env){
 if(env.APEX_STOREFRONT_PILOT!=="true"||env.VERCEL_ENV==="production"||env.NEXT_PUBLIC_SUPABASE_URL)return null;
 const url=env.APEX_PILOT_SUPABASE_URL??"", key=env.APEX_PILOT_SUPABASE_PUBLISHABLE_KEY??"";
 if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)||url.includes(APEX_PROJECT)||!key.startsWith("sb_publishable_"))return null;
 return {url,key};
}

export function normalizeBrand(input){
 const s=Object.fromEntries(["name","tagline","accent","requested_domain"].map(key=>[key,typeof input[key]==="string"?input[key].trim():""]));
 const domain=s.requested_domain.toLowerCase();
 if(s.name.length<2||s.name.length>60||s.tagline.length>160||!/^#[0-9a-f]{6}$/i.test(s.accent))return null;
 if(domain&&(domain.length>253||!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)||
    domain==="apexanabolics.co"||domain.endsWith(".apexanabolics.co")))return null;
 return {...s,requested_domain:domain||null};
}

export function pilotProducts(text){
 const parsed=parseProductCsv(text);
 if(parsed.errors.length)return {error:parsed.errors[0],rows:[]};
 const seen=new Set(),rows=[];
 for(const row of parsed.rows){
  const sku=row.sku?.toUpperCase();
  if(!sku||row.product_id||seen.has(sku))return {error:"Use a unique SKU on each row and leave product_id blank.",rows:[]};
  seen.add(sku);
  rows.push({sku,title:row.title,description:row.description??"",price_cents:Math.round(Number(row.price)*100)});
 }
 return rows.length?{error:null,rows}:{error:"Add at least one product row.",rows:[]};
}
