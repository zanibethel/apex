import Link from "next/link";
import {ControlledCartQa} from "../admin/cart-qa/controlled-cart-qa";
import "../admin/cart-qa/cart-qa.css";

export const metadata={title:"Guest Cart Test | Apex",robots:{index:false,follow:false}};

export default function GuestCartTestPage(){
 return <main className="container supplier-shell apex-cart-qa">
  <Link href="/" className="back">← Back to storefront</Link>
  <p className="eyebrow">APEX / GUEST / CHECKOUT REHEARSAL</p>
  <h1>Guest cart test</h1>
  <p className="notice"><strong>No sign-in or purchase.</strong> This test cart uses a fictional product and built-in test
   codes TEST10 and SHIPFREE. It does not use your storefront cart, admin account,
   real inventory, or live discounts. Nothing is ordered, charged, or shipped.</p>
  <ControlledCartQa guest/>
 </main>;
}
