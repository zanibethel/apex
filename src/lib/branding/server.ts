import "server-only";
import {cache} from "react";
import {createSupplierServerClient} from "@/lib/supabase/server";
import {isVerifiedPlatformAdmin} from "@/lib/auth/admin-access";
import {brandScope,BRAND_SCOPES,parseBrand} from "./settings.mjs";

export const getBranding=cache(async ()=>{
 const scope=brandScope(),client=scope?await createSupplierServerClient():null;
 if(!client||!scope)return {brand:parseBrand(),scope,available:false};
 const {data,error}=await client.from("apex_storefront_branding").select(
  "display_name,tagline,custom_palette,primary,secondary,background,surface,logo",
 ).eq("scope",scope).maybeSingle();
 return {brand:parseBrand(data??{}),scope,available:!error&&Boolean(data)};
});

export async function getBrandingEditor(){
 const scope=brandScope(),client=scope?await createSupplierServerClient():null;
 if(!client||!scope)return null;
 const {data,error}=await client.auth.getUser();
 if(error||!isVerifiedPlatformAdmin(data.user))return null;
 return {scope,client};
}

export function brandingIsLive(scope:string){
 return scope===BRAND_SCOPES.LIVE;
}
