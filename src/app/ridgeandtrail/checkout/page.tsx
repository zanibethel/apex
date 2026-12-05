import Link from "next/link";
import {notFound} from "next/navigation";
import {checkoutPath,DEMO_PRODUCT,displayUsd,paymentOptions,sandboxCheckoutEnabled} from "@/lib/storefront-pilot/test-checkout.mjs";
import {CheckoutFlow} from "./checkout-flow";
import styles from "./demo.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Ridge & Trail | Test checkout",robots:{index:false,follow:false}};

export default async function DemoCheckout({searchParams}:{searchParams:Promise<{source?:string;methods?:string}>}){
 if(!sandboxCheckoutEnabled())notFound();
 const query=await searchParams;
 const source=query.source??"storefront";
 const mode=query.methods??"both";
 if(typeof source!=="string"||typeof mode!=="string"||!["storefront","buy-button"].includes(source)||!paymentOptions(mode).length)notFound();
 return <div className={styles.shell}><main className={styles.main}>
   <header className={styles.head}><Link href="/ridgeandtrail">Ridge &amp; Trail</Link><span className={styles.badge}>SIMULATION · NO MONEY MOVES</span></header>
   <section className={styles.card}><h1>{DEMO_PRODUCT.name}</h1><p>{DEMO_PRODUCT.description}</p><p><strong>{displayUsd(DEMO_PRODUCT.amountCents)}</strong> · Demo digital product</p></section>
   <CheckoutFlow key={source+":"+mode} source={source} mode={mode}/>
   <nav className={styles.actions} aria-label="Test seller settings">
    <span>Preview seller options:</span>
    <Link aria-current={mode==="stripe"?"page":undefined} href={checkoutPath(source,"stripe")}>Stripe only</Link>
    <Link aria-current={mode==="btcpay"?"page":undefined} href={checkoutPath(source,"btcpay")}>BTCPay only</Link>
    <Link aria-current={mode==="both"?"page":undefined} href={checkoutPath(source,"both")}>Both</Link>
   </nav>
 </main></div>;
}
