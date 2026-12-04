import {matchingPilotLogo,paletteFor,pilotEnabled} from "./settings.mjs";

export const RIDGE_STORE_ID="65dbffd1-5bc0-4eaf-9179-b784261f3721";
export const MAX_PUBLISHED_PRODUCTS=48;
const skuPattern=/^[A-Za-z0-9._-]{1,60}$/;
const text=(v,n)=>typeof v==="string"?v.slice(0,n):"";

export function publicationToken(env=process.env){
 const key=env.APEX_PILOT_PUBLICATION_READ_KEY;
 return pilotEnabled(env)&&env.VERCEL_ENV==="preview"&&typeof key==="string"&&/^[0-9a-f]{64}$/.test(key)?key:null;
}
export function sanitizePublication(value){
 if(!value||typeof value!=="object"||!Array.isArray(value.products)||value.products.length>MAX_PUBLISHED_PRODUCTS)return null;
 const name=text(value.name,60).trim();
 if(name.length<2)return null;
 const seen=new Set(),products=[];
 for(const p of value.products){
  if(!p||typeof p.sku!=="string"||!skuPattern.test(p.sku)||seen.has(p.sku))return null;
  const title=text(p.title,120).trim(),price=p.price_cents;
  if(!title||!Number.isSafeInteger(price)||price<1||price>999999999)return null;
  seen.add(p.sku);
  products.push({sku:p.sku,title,description:text(p.description,1500),price_cents:price});
 }
 const logo=typeof value.logo==="string"&&value.logo.length<=175000?matchingPilotLogo(value.logo):null;
 return {name,tagline:text(value.tagline,160),...paletteFor(value),logo,products};
}
export function makePublication(brand,rows,requested){
 const selected=new Set(requested);
 if(selected.size>MAX_PUBLISHED_PRODUCTS||[...selected].some(s=>typeof s!=="string"||!skuPattern.test(s)))return null;
 const products=rows.filter(p=>selected.has(p.sku)).map(p=>({...p,price_cents:Number(p.price_cents)}));
 if(products.length!==selected.size)return null;
 return sanitizePublication({...brand,products});
}
