import type {CSSProperties} from "react";
import Image from "next/image";
import Link from "next/link";
import {notFound} from "next/navigation";
import {pilotEnabled,pilotStoreUrl,pilotTheme,RIDGE_GUEST_PATH,RIDGE_PILOT_HOST,THEME_PRESETS} from "@/lib/storefront-pilot/settings.mjs";
import {PilotCatalog} from "../storefront-pilot/pilot-catalog";
import styles from "../storefront-pilot/theme.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Ridge & Trail | Storefront Preview",robots:{index:false,follow:false}};

// The signed-out view deliberately uses fictional data. No merchant content is
// published by creating a pilot store, saving its branding, or uploading a CSV.
const products=[
 {sku:"DEMO-BOTTLE",title:"Trail Water Bottle",description:"A reusable bottle for day hikes.",price_cents:2400},
 {sku:"DEMO-PACK",title:"Ridgeline Daypack",description:"A lightweight pack for weekend walks.",price_cents:4800},
];

export default function RidgeAndTrailGuest(){
 if(!pilotEnabled())notFound();
 return <div className={styles.pilotShell} style={pilotTheme(THEME_PRESETS.Woodland) as CSSProperties}>
  <header className={styles.pilotHeader}>
   <div className={"container "+styles.headerInner}>
    <Link className={styles.pilotBrand} href={RIDGE_GUEST_PATH} aria-label="Ridge & Trail home">
     <Image src="/storefront-pilot/ridge-and-trail-logo.png" alt="Ridge & Trail" width={192} height={96} priority/>
    </Link>
    <span className={styles.pilotBadge}>Guest preview</span>
   </div>
  </header>
  <main className={"container "+styles.workspace}>
   <div className={styles.hero}>
    <p>STOREFRONT PREVIEW</p>
    <h1>Ridge &amp; Trail</h1>
    <p>Gear for wherever the trail takes you.</p>
   </div>
   <section className={styles.preview} aria-label="Sample catalog">
    <h2>Sample catalog</h2>
    <p>This preview uses fictional products. Checkout is disabled.</p>
    <PilotCatalog products={products}/>
   </section>
  </main>
  <footer className={styles.pilotFooter}><div className="container">
   <span>Ridge &amp; Trail · Demo storefront</span>
   <Link href={pilotStoreUrl(RIDGE_PILOT_HOST)}>Store owner setup</Link>
  </div></footer>
 </div>;
}
