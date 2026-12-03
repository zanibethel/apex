import Image from "next/image";
import Link from "next/link";
import {notFound} from "next/navigation";
import {pilotIdentity} from "@/lib/storefront-pilot/server";
import {pilotEnabled,PLATFORM_FEE_BPS,previewHostname} from "@/lib/storefront-pilot/settings.mjs";
import {savePilotBrand,uploadPilotProducts} from "./actions";

export const dynamic="force-dynamic";
export const metadata={title:"Hosted store pilot",robots:{index:false,follow:false}};
import {PilotCatalog} from "./pilot-catalog";

export default async function StorefrontPilot({searchParams}:{searchParams:Promise<{store?:string;result?:string}>}){
 if(!pilotEnabled())notFound();
 const q=await searchParams,client=await pilotIdentity();
 if(!client)return <main className="container supplier-shell">
  <h1>Hosted store pilot</h1><p>Sign in with an approved Apex supplier account.</p>
  <Link className="button primary" href="/supplier/sign-in">Supplier sign-in</Link>
 </main>;
 const {data:stores,error}=await client.from("pilot_storefronts")
  .select("id,preview_hostname,name,tagline,accent,logo,requested_domain").order("name").limit(30);
 if(error||!stores?.length)return <main className="container supplier-shell">
  <h1>No pilot store available</h1><p>Ask the sandbox administrator for an invitation.</p>
 </main>;
 const store=q.store?stores.find(s=>s.preview_hostname===previewHostname(q.store)):stores[0];
 if(!store)notFound();
 const [members,products]=await Promise.all([
  client.from("stores").select("supplier_id").eq("id",store.id).maybeSingle(),
  client.from("pilot_store_products").select("sku,title,description,price_cents").eq("store_id",store.id).order("title").limit(100),
 ]);
 const {data:membership}=members.data?await client.from("supplier_memberships")
  .select("role").eq("supplier_id",members.data.supplier_id).maybeSingle():{data:null};
 const owner=membership?.role==="owner";
 const accent=/^#[0-9a-f]{6}$/i.test(store.accent)?store.accent:"#276752";
 return <main className="container supplier-shell">
  <p className="eyebrow">HOSTED STOREFRONT · PRIVATE PILOT</p>
  <h1>Store setup</h1>
  <p className="notice">Private routing test for {store.preview_hostname}. Apex’s public domain is unchanged.</p>
  {stores.length>1&&<nav className="actions" aria-label="Your assigned stores">{stores.map(s=>
   <a key={s.preview_hostname} href={"?store="+encodeURIComponent(s.preview_hostname)} className="button secondary" aria-current={s.preview_hostname===store.preview_hostname?"page":undefined}>{s.name}</a>)}</nav>}
  {q.result&&<p role="status">{String(q.result).slice(0,180)}</p>}
  <div className="feature-grid">
   <section className="supplier-panel"><h2>Branding</h2>
    {owner?<form className="supplier-form" action={savePilotBrand}>
     <input type="hidden" name="store" value={store.preview_hostname}/>
     <label>Store name<input name="name" required minLength={2} maxLength={60} defaultValue={store.name}/></label>
     <label>Tagline<input name="tagline" maxLength={160} defaultValue={store.tagline}/></label>
     <label>Theme color<input type="color" name="accent" defaultValue={accent}/></label>
     <label>Logo (PNG, JPEG, WebP, up to 128 KB)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
     <label>Requested domain<input name="requested_domain" maxLength={253} placeholder="shop.example.com" defaultValue={store.requested_domain??""}/></label>
     <p className="notice">A domain request does not connect or verify a domain.</p>
     <button className="button primary">Save branding</button>
    </form>:<p>Only the store owner can change its branding.</p>}
   </section>
   <section className="supplier-panel"><h2>Products</h2>
    <a download="pilot-products.csv" href={"data:text/csv;charset=utf-8,"+encodeURIComponent("sku,title,price,description\nDEMO-BOTTLE,Trail Water Bottle,24.00,Fictional sample item\n")}>Download the sample CSV</a>
    <form className="supplier-form" action={uploadPilotProducts}>
     <input type="hidden" name="store" value={store.preview_hostname}/>
     <label>Upload product CSV<input type="file" name="csv" accept=".csv,text/csv" required/></label>
     <button className="button primary">Import test products</button>
    </form>
    <p className="notice">Each SKU is unique within this store. Re-uploading a SKU keeps the existing product.</p>
    <p className="notice">Platform share: {PLATFORM_FEE_BPS/100}% (policy only; no payments in this pilot).</p>
   </section>
  </div>
  <section className="supplier-panel" aria-label="Private storefront preview" style={{borderTop:"6px solid "+accent,marginTop:24}}>
   <p className="eyebrow">PRIVATE STOREFRONT PREVIEW</p>
   {store.logo&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(store.logo)&&
    <Image unoptimized src={store.logo} width={100} height={100} alt={store.name+" logo"} style={{objectFit:"contain"}}/>}
   <h2>{store.name}</h2>{store.tagline&&<p>{store.tagline}</p>}
   {products.error?<p>Products could not be loaded safely.</p>:
    <PilotCatalog key={store.id} products={(products.data??[]).map(p=>({...p,price_cents:Number(p.price_cents)}))}/>}
  </section>
 </main>;
}
