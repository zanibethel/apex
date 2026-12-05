"use client";

import {useState} from "react";
import {applyFixtureEvidence,displayUsd,fixtureEvidence,paymentOptions,startDemoOrder} from "@/lib/storefront-pilot/test-checkout.mjs";
import styles from "./demo.module.css";

const labels:Record<string,string>={stripe:"Stripe (card)",btcpay:"BTCPay (Bitcoin)"};
type Order=ReturnType<typeof startDemoOrder>;

// The demo is local to this tab. It collects no payment credentials or real customer data.
export function CheckoutFlow({source,mode}:{source:string;mode:string}) {
 const [order,setOrder]=useState<Order|null>(null);
 const [pending,setPending]=useState(false);

 function simulate(phase:"pending"|"settled"|"failed") {
  setPending(phase==="pending");
  setOrder(current=>current?applyFixtureEvidence(current,fixtureEvidence(current,phase)):current);
 }

 return <section className={styles.card} aria-label="Simulated payment">
  {!order ? <>
   <h2>Choose one payment method</h2>
   <p>{source==="buy-button"?"You arrived from a buy button on another site.":"You arrived from the Ridge & Trail storefront."}</p>
   <div className={styles.actions}>{paymentOptions(mode).map(provider=><button type="button" key={provider}
    onClick={()=>{setPending(false);setOrder(startDemoOrder({id:crypto.randomUUID(),mode,source,provider}));}}>
     Choose {labels[provider]}
   </button>)}</div>
  </> : <>
   <h2>{labels[order.provider]} simulation</h2>
   <p>Demo order <code>{order.id.slice(0,8)}</code> · {displayUsd(order.grossCents)}</p>
   {order.status==="awaiting_payment" && <>
    <p role="status">{pending?(order.provider==="stripe"?"Card payment not confirmed.":"Bitcoin seen, waiting for confirmations."):"Waiting for test payment."} Digital delivery is not ready.</p>
    <div className={styles.actions}>
     <button type="button" onClick={()=>simulate("pending")}>{order.provider==="stripe"?"Simulate unconfirmed card":"Simulate Bitcoin pending"}</button>
     <button type="button" onClick={()=>simulate("settled")}>{order.provider==="stripe"?"Simulate paid card":"Simulate Bitcoin settled"}</button>
     <button type="button" onClick={()=>simulate("failed")}>Simulate expired checkout</button>
    </div>
   </>}
   {order.status==="expired" && <p role="status">Test checkout expired. Nothing was paid or released for fulfillment.</p>}
   {order.status==="paid" && <>
    <p role="status">Test payment settled. Ready for seller fulfillment.</p>
    <dl className={styles.figures}>
     <div><dt>Demo sale</dt><dd>{displayUsd(order.grossCents)}</dd></div>
     <div><dt>Cooperative fee (10%)</dt><dd>{displayUsd(order.platformCents)}</dd></div>
     <div><dt>Seller share before provider fees</dt><dd>{displayUsd(order.sellerCents)}</dd></div>
    </dl>
    <p>Illustrative USD amounts. No payout, email, or file delivery was made.</p>
   </>}
   {order.status!=="awaiting_payment" && <button type="button" onClick={()=>{setOrder(null);setPending(false);}}>Start a new demo order</button>}
  </>}
 </section>;
}
