"use client";

import {useState} from "react";
import {previewProductMatches} from "@/lib/storefront-pilot/settings.mjs";
type Product={sku:string;title:string;description:string;price_cents:number};
const money=(cents:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);

export function PilotCatalog({products}:{products:Product[]}){
 const [search,setSearch]=useState("");
 const [cart,setCart]=useState<Record<string,number>>({});
 const matches=previewProductMatches(products,search) as Product[];
 const lines=products.filter(p=>cart[p.sku]);
 const total=lines.reduce((sum,p)=>sum+p.price_cents*cart[p.sku],0);
 return <>
  <label>Find products in this preview<input type="search" value={search} maxLength={60} onChange={e=>setSearch(e.target.value)}/></label>
  <p className="notice">The finder only searches this store’s preview products. It is not connected to live chat.</p>
  {matches.length?<div className="feature-grid">{matches.map(p=><article className="feature-card" key={p.sku}>
   <h3>{p.title}</h3><p>{p.description}</p><strong>{money(p.price_cents)}</strong>
   <button className="button secondary" type="button" onClick={()=>setCart(c=>({...c,[p.sku]:Math.min((c[p.sku]??0)+1,10)}))}>Add to test cart</button>
  </article>)}</div>:<p>No matching preview products.</p>}
  <h3>Test cart</h3>
  {lines.map(p=><div key={p.sku}>{p.title} × {cart[p.sku]} <button type="button" className="button secondary"
   aria-label={"Remove "+p.title} onClick={()=>setCart(c=>({...c,[p.sku]:0}))}>Remove</button></div>)}
  <p aria-live="polite">Preview total: {money(total)}. Nothing can be purchased.</p>
 </>;
}
