"use server";

import {redirect} from "next/navigation";
import {pilotIdentity} from "@/lib/storefront-pilot/server";
import {normalizeBrand,pilotProducts,previewHostname} from "@/lib/storefront-pilot/settings.mjs";

const home="/storefront-pilot";
const to=(slug:string,message:string)=>redirect(home+"?store="+encodeURIComponent(slug)+"&result="+encodeURIComponent(message));
const value=(data:FormData,key:string)=>String(data.get(key)??"");

async function scopedStore(input:string){
 const host=previewHostname(input),client=await pilotIdentity();
 if(!client||!host)return null;
 const {data,error}=await client.from("pilot_storefronts").select("id").eq("preview_hostname",host).maybeSingle();
 return !error&&data?{client,id:data.id as string}:null;
}

async function logoData(file:File){
 if(file.size>128000)return null;
 const b=Buffer.from(await file.arrayBuffer());
 let type="";
 if(b.length>=12&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))type="png";
 else if(b.length>=4&&b[0]===255&&b[1]===216&&b[2]===255)type="jpeg";
 else if(b.length>=12&&b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WEBP")type="webp";
 return type?"data:image/"+type+";base64,"+b.toString("base64"):null;
}

export async function savePilotBrand(data:FormData){
 const slug=value(data,"store"), store=await scopedStore(slug);
 if(!store)return to("","Store unavailable.");
 const brand=normalizeBrand(Object.fromEntries(data));
 if(!brand)return to(slug,"Check the name, theme colors, and domain.");
 const file=data.get("logo");
 const logo=file instanceof File&&file.size>0?await logoData(file):undefined;
 if(logo===null)return to(slug,"Use a PNG, JPEG or WebP logo of 128 KB or less.");
 const {data:updated,error}=await store.client.from("pilot_storefronts").update({...brand,...(logo?{logo}:{})})
  .eq("id",store.id).select("id").maybeSingle();
 return to(slug,error||!updated?"Only an approved store owner can save branding.":"Branding saved.");
}

export async function uploadPilotProducts(data:FormData){
 const slug=value(data,"store"), store=await scopedStore(slug), file=data.get("csv");
 if(!store)return to("","Store unavailable.");
 if(!(file instanceof File)||!file.size||file.size>256000)return to(slug,"Choose a CSV of 256 KB or less.");
 const parsed=pilotProducts(await file.text());
 if(parsed.error)return to(slug,parsed.error);
 const {error}=await store.client.from("pilot_store_products")
  .upsert(parsed.rows.map(row=>({...row,store_id:store.id})),{onConflict:"store_id,sku",ignoreDuplicates:true});
 return to(slug,error?"Products could not be imported.":"CSV imported. Existing SKUs were kept unchanged.");
}
