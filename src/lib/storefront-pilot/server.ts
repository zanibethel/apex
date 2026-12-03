import "server-only";
import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {pilotConfig} from "./settings.mjs";

export async function pilotClient(){
 const config=pilotConfig();
 if(!config)return null;
 const jar=await cookies();
 return createServerClient(config.url,config.key,{
  cookies:{getAll:()=>jar.getAll(),setAll(values){
   try{for(const {name,value,options} of values)jar.set(name,value,options);}catch{/* Server Components cannot write cookies. */}
  }},
 });
}

export async function pilotIdentity(){
 const client=await pilotClient();
 if(!client)return null;
 const {data,error}=await client.auth.getUser();
 return !error&&data.user?.email_confirmed_at&&!data.user.is_anonymous?client:null;
}
