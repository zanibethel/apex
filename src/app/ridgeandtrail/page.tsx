import type {CSSProperties} from "react";
import Image from "next/image";
import Link from "next/link";
import {notFound} from "next/navigation";
import {pilotEnabled,pilotStoreUrl,pilotTheme,RIDGE_GUEST_PATH,RIDGE_PILOT_HOST,THEME_PRESETS} from "@/lib/storefront-pilot/settings.mjs";
import {getRidgePublication} from "@/lib/storefront-pilot/server";
import {PilotCatalog} from "../storefront-pilot/pilot-catalog";
import styles from "../storefront-pilot/theme.module.css";
import {checkoutPath,DEMO_PRODUCT,displayUsd,sandboxCheckoutEnabled} from "@/lib/storefront-pilot/test-checkout.mjs";

export const dynamic="force-dynamic";
export const metadata={title:"Ridge & Trail | Storefront Preview",robots:{index:false,follow:false}};

// Fictional default. Saving drafts or uploading a CSV does not publish them.
const sampleProducts=[
 {sku:"DEMO-BOTTLE",title:"Trail Water Bottle",description:"A reusable bottle for day hikes.",price_cents:2400},
 {sku:"DEMO-PACK",title:"Ridgeline Daypack",description:"A lightweight pack for weekend walks.",price_cents:4800},
];

export default async function RidgeAndTrailGuest(){
 if(!pilotEnabled())notFound();
 const published=await getRidgePublication();
 const name=published?.name??"Ridge & Trail";
 const tagline=published?.tagline??"Gear for wherever the trail takes you.";
 const logo=published?published.logo:"/storefront-pilot/ridge-and-trail-logo.png";
 return <div className={styles.pilotShell} style={pilotTheme(published??THEME_PRESETS.Woodland) as CSSProperties}>
  <header className={styles.pilotHeader}>
   <div className={"container "+styles.headerInner}>
    <Link className={styles.pilotBrand} href={RIDGE_GUEST_PATH} aria-label={name+" home"}>
     {logo?<Image unoptimized={Boolean(published)} src={logo} alt={name} width={192} height={96} priority/>:<span>{name}</span>}
    </Link>
    <span className={styles.pilotBadge}>Guest preview</span>
   </div>
  </header>
  <main className={"container "+styles.workspace}>
   <div className={styles.hero}>
    <p>STOREFRONT PREVIEW</p>
    <h1>{name}</h1>
    {tagline&&<p>{tagline}</p>}
   </div>
   <section className={styles.preview} aria-label={published?"Published preview catalog":"Sample catalog"}>
    <h2>{published?"Catalog":"Sample catalog"}</h2>
    <p>{published?"Selected by the store owner for this protected preview.":"This preview uses fictional products."} Checkout is disabled.</p>
    <PilotCatalog products={published?.products??sampleProducts}/>
   </section>
   {sandboxCheckoutEnabled()&&<section className={styles.preview} aria-label="Test digital product">
    <p className={styles.pilotLabel}>CHECKOUT SIMULATION · NO MONEY MOVES</p>
    <h2>{DEMO_PRODUCT.name}</h2>
    <p>{DEMO_PRODUCT.description} <strong>{displayUsd(DEMO_PRODUCT.amountCents)}</strong></p>
    <p><Link href={checkoutPath()}>Try the test checkout</Link></p>
    <p><Link href="/ridgeandtrail/button-demo">See the off-site buy button</Link></p>
   </section>}
  </main>
  <footer className={styles.pilotFooter}><div className="container">
   <span>{name} · Protected preview</span>
   <Link href={pilotStoreUrl(RIDGE_PILOT_HOST)}>Store owner setup</Link>
  </div></footer>
 </div>;
}
