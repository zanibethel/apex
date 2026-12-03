import {pilotEnabled,previewHostname} from "@/lib/storefront-pilot/settings.mjs";
import {SupplierSignIn} from "./sign-in-form";

export default async function Page({searchParams}:{searchParams:Promise<{pilotStore?:string}>}){
 const {pilotStore}=await searchParams;
 return <SupplierSignIn pilotStore={pilotEnabled()&&typeof pilotStore==="string"
  ?previewHostname(pilotStore)??"":undefined}/>;
}
