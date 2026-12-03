"use server";

import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {getBrandingEditor} from "@/lib/branding/server";
import {CLASSIC,normalizeBrandForm} from "@/lib/branding/settings.mjs";

const path="/admin/branding";
const result=(status:string)=>redirect(path+"?status="+encodeURIComponent(status));

async function readLogo(file:File){
 if(file.size>128000)return null;
 const bytes=Buffer.from(await file.arrayBuffer());
 const type=bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString("ascii",12,16)==="IHDR"?"png":
  bytes.length>=4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255?"jpeg":
  bytes.length>=16&&bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP"?"webp":null;
 return type?"data:image/"+type+";base64,"+bytes.toString("base64"):null;
}

export async function saveBranding(form:FormData){
 const editor=await getBrandingEditor();
 if(!editor)return redirect("/admin/sign-in");
 const values=normalizeBrandForm(form);
 if(!values)return result("invalid");
 const file=form.get("logo"),uploaded=file instanceof File&&file.size>0?await readLogo(file):undefined;
 if(uploaded===null)return result("logo");
 const logo=uploaded?{logo:uploaded}:form.get("original_logo")==="on"?{logo:null}:{};
 const {data,error}=await editor.client.from("apex_storefront_branding").update({...values,...logo})
  .eq("scope",editor.scope).select("scope").maybeSingle();
 if(error||!data)return result("unavailable");
 revalidatePath("/","layout");
 return result("saved");
}

export async function restoreBrandingDefaults(){
 const editor=await getBrandingEditor();
 if(!editor)return redirect("/admin/sign-in");
 const {data,error}=await editor.client.from("apex_storefront_branding").update({
  ...CLASSIC,display_name:"",tagline:"",logo:null,custom_palette:false,
 }).eq("scope",editor.scope).select("scope").maybeSingle();
 if(error||!data)return result("unavailable");
 revalidatePath("/","layout");
 return result("restored");
}
