import Link from "next/link";
import {notFound} from "next/navigation";
import {checkoutPath,DEFAULT_CARD_LAYOUT,DEMO_PRODUCT,displayUsd,paymentOptions,sandboxCheckoutEnabled,stripePresentations} from "@/lib/storefront-pilot/test-checkout.mjs";
import {CheckoutFlow} from "./checkout-flow";
import styles from "./demo.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Ridge & Trail | Test checkout",robots:{index:false,follow:false}};

export default async function DemoCheckout({searchParams}:{searchParams:Promise<{source?:string;methods?:string;card?:string}>}){
 if(!sandboxCheckoutEnabled())notFound();
 const query=await searchParams;
 const source=query.source??"storefront";
 const mode=query.methods??"both";
 const cardLayout=query.card??DEFAULT_CARD_LAYOUT;
 if(typeof source!=="string"||typeof mode!=="string"||!["storefront","buy-button"].includes(source)||!paymentOptions(mode).length||typeof cardLayout!=="string"||!stripePresentations(cardLayout).length)notFound();
 return <div className={styles.shell}><main className={styles.main}>
   <header className={styles.head}><Link href="/ridgeandtrail">Ridge &amp; Trail</Link><span className={styles.badge}>SIMULATION · NO MONEY MOVES</span></header>
   <section className={styles.card}><h1>{DEMO_PRODUCT.name}</h1><p>{DEMO_PRODUCT.description}</p><p><strong>{displayUsd(DEMO_PRODUCT.amountCents)}</strong> · Demo digital product</p></section>
   <CheckoutFlow key={source+":"+mode+":"+cardLayout} source={source} mode={mode} cardLayout={cardLayout}/>
   <nav className={styles.actions} aria-label="Test seller settings">
    <span>Preview seller options:</span>
    <Link aria-current={mode==="stripe"?"page":undefined} href={checkoutPath(source,"stripe",cardLayout)}>Stripe only</Link>
    <Link aria-current={mode==="btcpay"?"page":undefined} href={checkoutPath(source,"btcpay",cardLayout)}>BTCPay only</Link>
    <Link aria-current={mode==="both"?"page":undefined} href={checkoutPath(source,"both",cardLayout)}>Both</Link>
   </nav>
   {paymentOptions(mode).includes("stripe")&&<nav className={styles.actions} aria-label="Test Stripe layouts">
    <span>Preview card layout:</span>
    <Link aria-current={cardLayout==="embedded"?"page":undefined} href={checkoutPath(source,mode,"embedded")}>On-page only</Link>
    <Link aria-current={cardLayout==="hosted"?"page":undefined} href={checkoutPath(source,mode,"hosted")}>Hosted only</Link>
    <Link aria-current={cardLayout==="both"?"page":undefined} href={checkoutPath(source,mode)}>Both card layouts</Link>
   </nav>}
 </main></div>;
}
