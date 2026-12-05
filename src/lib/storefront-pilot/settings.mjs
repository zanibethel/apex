import {parseProductCsv} from "../catalog/product-csv.mjs";

export const PLATFORM_FEE_BPS=1000;
export function pilotEnabled(env=process.env){
 return env.APEX_SHARED_STOREFRONT_PILOT==="true" && env.VERCEL_ENV!=="production";
}
export const PILOT_PATH="/storefront-pilot";
export const RIDGE_PILOT_HOST="ridge-and-trail.test";
export const RIDGE_GUEST_PATH="/ridgeandtrail";

export function pilotGuestPath(input){
 return previewHostname(input)===RIDGE_PILOT_HOST?RIDGE_GUEST_PATH:null;
}

export function pilotTheme(input){
 const p=paletteFor(input);
 return Object.fromEntries(Object.entries({bg:p.background,surface:p.surface,accent:p.accent,secondary:p.secondary}).flatMap(([role,color])=>[
  ["--pilot-"+role,color],["--pilot-"+role+"-ink",themeInk(color)],
 ]));
}
export function isPilotChromeRoute(pathname,enabled){
 return enabled===true && [PILOT_PATH,PILOT_PATH+"/",RIDGE_GUEST_PATH,RIDGE_GUEST_PATH+"/",RIDGE_GUEST_PATH+"/checkout",RIDGE_GUEST_PATH+"/checkout/",RIDGE_GUEST_PATH+"/button-demo",RIDGE_GUEST_PATH+"/button-demo/"].includes(pathname);
}
export function pilotStoreUrl(input){
 const host=previewHostname(input);
 return PILOT_PATH+(host?"?store="+encodeURIComponent(host):"");
}
export function matchingPilotLogo(value){
 return typeof value==="string"&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)?value:null;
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

export const COLOR_ROLES=[["accent","Primary"],["secondary","Secondary"],["background","Background"],["surface","Product cards"]];
export const THEME_PRESETS={
 "Woodland":{accent:"#276752",secondary:"#B45309",background:"#F3F1E7",surface:"#FFFFFF"},
 "Desert":{accent:"#A33D28",secondary:"#D6A253",background:"#FFF0DC",surface:"#FFFAF3"},
 "Alpine Night":{accent:"#93DDDB",secondary:"#A5B4FC",background:"#131C2D",surface:"#22324B"}
};
const isColor=(color)=>typeof color==="string"&&/^#[0-9a-f]{6}$/i.test(color);
export function paletteFor(input){
 const defaults=THEME_PRESETS.Woodland;
 const pick=(key)=>isColor(input[key])?input[key].toUpperCase():defaults[key];
 return {accent:pick("accent"),secondary:pick("secondary"),background:pick("background"),surface:pick("surface")};
}
export function themeInk(color){
 const rgb=(isColor(color)?color:"#FFFFFF").slice(1).match(/../g).map(pair=>{
  const v=Number.parseInt(pair,16)/255;
  return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
 });
 const luminance=0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
 return luminance>Math.sqrt(0.05*1.05)-0.05?"#000000":"#FFFFFF";
}

export function normalizeBrand(input){
 const s=Object.fromEntries(["name","tagline","accent","secondary","background","surface","requested_domain"].map(key=>[key,typeof input[key]==="string"?input[key].trim():""]));
 const domain=s.requested_domain.toLowerCase();
 if(s.name.length<2||s.name.length>60||s.tagline.length>160||!COLOR_ROLES.every(([key])=>isColor(s[key])))return null;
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
