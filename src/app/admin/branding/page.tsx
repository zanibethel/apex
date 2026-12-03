import Image from "next/image";
import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {getBranding,getBrandingEditor,brandingIsLive} from "@/lib/branding/server";
import {brandScope,DEFAULT_LOGO,DEFAULT_NAME} from "@/lib/branding/settings.mjs";
import {restoreBrandingDefaults,saveBranding} from "./actions";
import {PaletteFields} from "./palette-fields";
import styles from "./editor.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Storefront branding | Apex",robots:{index:false,follow:false}};
const statuses={
 saved:"Branding saved.",restored:"Original Apex branding restored.",invalid:"Check the name, tagline, and four theme colors.",
 logo:"Choose a PNG, JPEG, or WebP logo up to 128 KB.",unavailable:"Branding could not be saved. No changes were made.",
} as const;

export default async function BrandingPage({searchParams}:{searchParams:Promise<{status?:string}>}){
 if(!brandScope())notFound();
 const editor=await getBrandingEditor();
 if(!editor)redirect("/admin/sign-in");
 const [{brand,available},{status}]=await Promise.all([getBranding(),searchParams]);
 const message=status&&Object.hasOwn(statuses,status)?statuses[status as keyof typeof statuses]:null;
 return <main className="container supplier-shell">
  <Link href="/admin" className="back">← Admin dashboard</Link>
  <section className="supplier-panel">
   <p className="eyebrow">APEX STOREFRONT / PLATFORM ADMIN</p>
   <h1>Branding</h1>
   <p>{brandingIsLive(editor.scope)?"Saving applies these display settings to the live Apex storefront.":"Saving applies to this preview only. The live Apex storefront is unchanged."}</p>
   <p className="notice">Apex stays on apexanabolics.co. These controls do not change products, users, checkout, or payments.</p>
   {message&&<p role="status">{message}</p>}
   {!available?<p role="alert">Branding settings are unavailable; the storefront is using its original appearance.</p>:<>
    <Image className={styles.logo} unoptimized src={brand.logo??DEFAULT_LOGO} alt="Current storefront logo" width={192} height={64}/>
    <form action={saveBranding} className="supplier-form">
     <label>Store name <input name="display_name" maxLength={60} placeholder={DEFAULT_NAME} defaultValue={brand.display_name}/></label>
     <label>Tagline <input name="tagline" maxLength={160} defaultValue={brand.tagline}/></label>
     <PaletteFields key={[brand.custom_palette,brand.primary,brand.secondary,brand.background,brand.surface].join("-")}
      enabled={brand.custom_palette} initial={{primary:brand.primary,secondary:brand.secondary,background:brand.background,surface:brand.surface}}/>
     <label>Logo (PNG, JPEG, WebP, up to 128 KB) <input name="logo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
     {brand.logo&&<label className={styles.checkbox}><input type="checkbox" name="original_logo"/> Use original Apex logo</label>}
     <button type="submit" className="button primary">Save branding</button>
    </form>
    <form action={restoreBrandingDefaults} className="supplier-form">
     <button type="submit" className="button secondary">Restore Apex defaults</button>
    </form>
    <p><Link href="/">View storefront →</Link></p>
   </>}
  </section>
 </main>;
}
