import type {CSSProperties} from "react";
import Image from "next/image";
import Link from "next/link";
import {notFound} from "next/navigation";
import {pilotIdentity} from "@/lib/storefront-pilot/server";
import {pilotEnabled,PLATFORM_FEE_BPS,previewHostname,paletteFor,pilotTheme,pilotStoreUrl,matchingPilotLogo,pilotGuestPath} from "@/lib/storefront-pilot/settings.mjs";
import {publicationToken,RIDGE_STORE_ID,sanitizePublication,MAX_PUBLISHED_PRODUCTS} from "@/lib/storefront-pilot/publication.mjs";
import {savePilotBrand,uploadPilotProducts,changePilotPublication} from "./actions";

export const dynamic="force-dynamic";
export const metadata={title:"Hosted store pilot",robots:{index:false,follow:false}};
import {PilotCatalog} from "./pilot-catalog";
import {ThemeControls} from "./theme-controls";
import {PilotMenu} from "./pilot-menu";
import styles from "./theme.module.css";

export default async function StorefrontPilot({searchParams}:{searchParams:Promise<{store?:string;result?:string}>}){
 if(!pilotEnabled())notFound();
 const q=await searchParams,client=await pilotIdentity();
 if(!client)return <main className="container supplier-shell">
  <h1>Hosted store pilot</h1><p>Sign in with an approved Apex supplier account.</p>
  <Link className="button primary" href={{pathname:"/supplier/sign-in",query:{pilotStore:previewHostname(q.store)??""}}}>Supplier sign-in</Link>
 </main>;
 const {data:stores,error}=await client.from("pilot_storefronts")
  .select("id,preview_hostname,name,tagline,accent,secondary,background,surface,logo,requested_domain").order("name").limit(30);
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
 const palette=paletteFor(store);
 const logo=matchingPilotLogo(store.logo);
 const theme=pilotTheme(store) as CSSProperties;
 const guestPath=pilotGuestPath(store.preview_hostname);
 const eligible=owner&&store.id===RIDGE_STORE_ID&&Boolean(publicationToken());
 const publication=eligible
  ?await client.from("pilot_store_publications").select("snapshot").eq("store_id",store.id).maybeSingle():null;
 const active=publication&&!publication.error?sanitizePublication(publication.data?.snapshot):null;
 const selected=new Set(active?.products.map(p=>p.sku)??[]);
 return <div className={styles.pilotShell} style={theme}>
  <header className={styles.pilotHeader}>
   <div className={"container "+styles.headerInner}>
    <Link className={styles.pilotBrand} href={pilotStoreUrl(store.preview_hostname)} aria-label={store.name+" store setup"}>
     {logo?<Image unoptimized src={logo} width={192} height={96} alt={store.name} priority/>:<span>{store.name}</span>}
    </Link>
    <span className={styles.pilotBadge}>Private preview</span>
    <PilotMenu owner={owner} publishing={Boolean(publication)}/>
   </div>
  </header>
  <main className={"container "+styles.workspace}>
  <p className={styles.pilotLabel}>HOSTED STOREFRONT · PRIVATE PILOT</p>
  <h1>Store setup</h1>
  <p className="notice">Private routing test for {store.preview_hostname}. Apex’s public domain is unchanged.</p>
  {guestPath&&<p><a href={guestPath}>Open guest preview</a></p>}
  {stores.length>1&&<nav className="actions" aria-label="Your assigned stores">{stores.map(s=>
   <a key={s.preview_hostname} href={"?store="+encodeURIComponent(s.preview_hostname)} className="button secondary" aria-current={s.preview_hostname===store.preview_hostname?"page":undefined}>{s.name}</a>)}</nav>}
  {q.result&&<p role="status">{String(q.result).slice(0,180)}</p>}
  <div className={styles.setupGrid}>
   <section className={styles.panel} id="branding" tabIndex={-1}><h2>Branding</h2>
    {owner?<form className="supplier-form" action={savePilotBrand}>
     <input type="hidden" name="store" value={store.preview_hostname}/>
     <label>Store name<input name="name" required minLength={2} maxLength={60} defaultValue={store.name}/></label>
     <label>Tagline<input name="tagline" maxLength={160} defaultValue={store.tagline}/></label>
     <ThemeControls key={JSON.stringify(palette)} initial={palette}/>
     <label>Logo (PNG, JPEG, WebP, up to 128 KB)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
     {store.preview_hostname==="ridge-and-trail.test"&&<a download="ridge-and-trail-logo.png" href="/storefront-pilot/ridge-and-trail-logo.png">Download the Ridge &amp; Trail sample logo</a>}
     <label>Requested domain<input name="requested_domain" maxLength={253} placeholder="shop.example.com" defaultValue={store.requested_domain??""}/></label>
     <p className="notice">A domain request does not connect or verify a domain.</p>
     <button className="button primary">Save branding</button>
    </form>:<p>Only the store owner can change its branding.</p>}
   </section>
   <section className={styles.panel} id="products" tabIndex={-1}><h2>Products</h2>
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
  {publication&&<section className={styles.panel+" "+styles.publication} id="publishing" tabIndex={-1}>
   <h2>Guest publishing</h2>
   {publication.error?<p>Publishing is temporarily unavailable.</p>:<>
    <p>{active?"Published in the protected guest preview.":"Not published. Guests see the sample storefront."}</p>
    <p>Save branding first, then choose which products to show. Draft edits stay private until you publish again.</p>
    <form action={changePilotPublication} key={JSON.stringify([...selected])} className="supplier-form">
     <input type="hidden" name="store" value={store.preview_hostname}/>
     <fieldset className={styles.controls}>
      <legend>Products guests can see (up to {MAX_PUBLISHED_PRODUCTS})</legend>
      {products.error?<p>Products could not be loaded.</p>:(products.data??[]).length?
        (products.data??[]).map(p=><label className={styles.publishChoice} key={p.sku}>
         <input type="checkbox" name="sku" value={p.sku} defaultChecked={selected.has(p.sku)}/> {p.title} ({p.sku})
        </label>):<p>No draft products yet. You can publish branding alone.</p>}
     </fieldset>
     <input type="hidden" name="intent" value="publish"/>
     <button type="submit" className="button primary" disabled={Boolean(products.error)}>
      {active?"Update guest preview":"Publish to guest preview"}
     </button>
    </form>
    {active&&<form action={changePilotPublication} className="supplier-form">
     <input type="hidden" name="store" value={store.preview_hostname}/>
     <input type="hidden" name="intent" value="unpublish"/>
     <button type="submit" className="button secondary">Unpublish</button>
    </form>}
   </>}
  </section>}
  <section className={styles.preview} id="storefront-preview" tabIndex={-1} aria-label="Private storefront preview">
   <header className={styles.hero}>
   <p>PRIVATE STOREFRONT PREVIEW</p>

   <h2>{store.name}</h2>{store.tagline&&<p>{store.tagline}</p>}
   </header>
   {products.error?<p>Products could not be loaded safely.</p>:
    <PilotCatalog key={store.id} products={(products.data??[]).map(p=>({...p,price_cents:Number(p.price_cents)}))}/>}
  </section>
 </main>
 <footer className={styles.pilotFooter}><div className="container">
  <span>{store.name}</span><span>Private pilot · Checkout disabled</span>
 </div></footer>
 </div>;
}
