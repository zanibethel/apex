import Link from "next/link";
import {notFound} from "next/navigation";
import {checkoutPath,DEMO_PRODUCT,displayUsd,makeBuyButton,sandboxCheckoutEnabled} from "@/lib/storefront-pilot/test-checkout.mjs";
import styles from "../checkout/demo.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Cooperative Stores | Buy button demo",robots:{index:false,follow:false}};

export default function DemoButton() {
 if(!sandboxCheckoutEnabled())notFound();
 return <div className={styles.shell}><main className={styles.main}>
  <header className={styles.head}><Link href="/ridgeandtrail">Back to Ridge &amp; Trail</Link><span className={styles.badge}>EXAMPLE WEBSITE · TEST ONLY</span></header>
  <section className={styles.card}>
   <h1>Trail Notes</h1>
   <p>This fictional partner website shows how an outside site can sell the same Ridge &amp; Trail product.</p>
   <h2>{DEMO_PRODUCT.name}</h2><p>{DEMO_PRODUCT.description} <strong>{displayUsd(DEMO_PRODUCT.amountCents)}</strong></p>
   <Link className={styles.cta} href={checkoutPath("buy-button")}>Buy the Weekend Trail Planner</Link>
  </section>
  <section className={styles.card}><h2>Example HTML for a partner website</h2>
   <p>This illustrates the copy-and-paste button. The destination will not accept real payments.</p>
   <pre className={styles.code}><code>{makeBuyButton()}</code></pre>
  </section>
 </main></div>;
}
