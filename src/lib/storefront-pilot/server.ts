import "server-only";
import {createSupplierServerClient} from "@/lib/supabase/server";
import {pilotEnabled} from "./settings.mjs";

export async function pilotIdentity(){
 if(!pilotEnabled())return null;
 const client=await createSupplierServerClient();
 if(!client)return null;
 const {data,error}=await client.auth.getUser();
 return !error&&data.user?.email_confirmed_at&&!data.user.is_anonymous?client:null;
}

import {createClient} from "@supabase/supabase-js";
import {getSupplierAuthConfig} from "@/lib/supabase/session-config";
import {publicationToken,RIDGE_STORE_ID,sanitizePublication} from "./publication.mjs";

export async function getRidgePublication(){
 const key=publicationToken(),config=getSupplierAuthConfig();
 if(!key||!config)return null;
 // Intentionally ignore browser cookies and use only the public project key.
 // The second capability is server-only and grants access to one snapshot.
 try {
  const client=createClient(config.url,config.key,{
   auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
   global:{headers:{"x-apex-pilot-reader":key},fetch:(input,init)=>fetch(input,{...init,cache:"no-store"})},
  });
  const {data,error}=await client.from("pilot_store_publications").select("snapshot").eq("store_id",RIDGE_STORE_ID).maybeSingle();
  return !error&&data?sanitizePublication(data.snapshot):null;
 } catch {return null;}
}
