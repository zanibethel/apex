import {parseProductCsv} from "../catalog/product-csv.mjs";

export const PLATFORM_FEE_BPS=1000;
export function pilotEnabled(env=process.env){
 return env.APEX_SHARED_STOREFRONT_PILOT==="true" && env.VERCEL_ENV!=="production";
}
export function previewHostname(input){
 if(typeof input!=="string")return null;
 const host=input.trim().toLowerCase().replace(/\.$/,"");
 return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.test$/.test(host)?host:null;
}
export function previewProductMatches(products, search){
 const term=typeof search==="string"?search.toLowerCase().trim().slice(0,60):"";
 return !term?products:products.filter(p=>(p.title+" "+p.description).toLowerCase().includes(term));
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
