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
