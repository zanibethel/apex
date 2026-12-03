import Image from "next/image";
import {notFound} from "next/navigation";
import {pilotIdentity} from "@/lib/storefront-pilot/server";
import {pilotConfig,PLATFORM_FEE_BPS} from "@/lib/storefront-pilot/settings.mjs";
import {signInPilot,signOutPilot,savePilotBrand,uploadPilotProducts} from "./actions";

export const dynamic="force-dynamic";
export const metadata={title:"Hosted store pilot",robots:{index:false,follow:false}};
const currency=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});

export default async function StorefrontPilot({searchParams}:{searchParams:Promise<{store?:string;result?:string}>}){
 if(!pilotConfig())notFound();
 const q=await searchParams,client=await pilotIdentity();
 if(!client)return <main className="container supplier-shell">
  <h1>Hosted store pilot</h1><p>This isolated sandbox requires an invited test account.</p>
  {q.result&&<p role="status">{String(q.result).slice(0,180)}</p>}
  <form action={signInPilot} className="supplier-form">
   <label>Email<input type="email" name="email" autoComplete="username" required maxLength={254}/></label>
   <label>Password<input type="password" name="password" autoComplete="current-password" required maxLength={256}/></label>
   <button className="button primary">Sign in to pilot</button>
  </form>
 </main>;
 const {data:stores,error}=await client.from("pilot_storefronts")
  .select("id,slug,name,tagline,accent,logo,requested_domain").order("name").limit(30);
 if(error||!stores?.length)return <main className="container supplier-shell">
  <h1>No pilot store available</h1><p>Ask the sandbox administrator for an invitation.</p>
  <form action={signOutPilot}><button className="button secondary">Sign out</button></form>
 </main>;
 const store=q.store?stores.find(s=>s.slug===q.store):stores[0];
 if(!store)notFound();
 const [members,products]=await Promise.all([
  client.from("pilot_store_members").select("role").eq("store_id",store.id).maybeSingle(),
  client.from("pilot_store_products").select("sku,title,description,price_cents").eq("store_id",store.id).order("title").limit(100),
 ]);
 const owner=members.data?.role==="owner";
 const accent=/^#[0-9a-f]{6}$/i.test(store.accent)?store.accent:"#276752";
 return <main className="container supplier-shell">
  <p className="eyebrow">HOSTED STOREFRONT · PRIVATE PILOT</p>
  <h1>Store setup</h1>
  <p className="notice">No live catalog, checkout, shipping, or Bitcoin connection.</p>
  <form action={signOutPilot}><button className="button secondary">Sign out</button></form>
  {stores.length>1&&<nav className="actions" aria-label="Your assigned stores">{stores.map(s=>
   <a key={s.slug} href={"?store="+encodeURIComponent(s.slug)} className="button secondary" aria-current={s.slug===store.slug?"page":undefined}>{s.name}</a>)}</nav>}
  {q.result&&<p role="status">{String(q.result).slice(0,180)}</p>}
  <div className="feature-grid">
   <section className="supplier-panel"><h2>Branding</h2>
    {owner?<form className="supplier-form" action={savePilotBrand}>
     <input type="hidden" name="store" value={store.slug}/>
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
     <input type="hidden" name="store" value={store.slug}/>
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
   {products.error?<p>Products could not be loaded safely.</p>:products.data?.length?<div className="feature-grid">
    {products.data.map(p=><article className="feature-card" key={p.sku}><h3>{p.title}</h3>
     <p>{p.description}</p><strong>{currency.format(Number(p.price_cents)/100)}</strong></article>)}
   </div>:<p>Import your first fictional product to see it here.</p>}
  </section>
 </main>;
}
