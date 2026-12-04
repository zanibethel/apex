"use client";

import {useEffect,useRef,useState} from "react";
import styles from "./theme.module.css";

export function PilotMenu({owner,publishing=false}:{owner:boolean;publishing?:boolean}){
 const [open,setOpen]=useState(false);
 const nav=useRef<HTMLElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  if(!open)return;
  const closeOutside=(event:PointerEvent)=>{
   if(event.target instanceof Node&&!nav.current?.contains(event.target))setOpen(false);
  };
  const closeOnEscape=(event:KeyboardEvent)=>{
   if(event.key==="Escape"){setOpen(false);trigger.current?.focus();}
  };
  document.addEventListener("pointerdown",closeOutside);
  document.addEventListener("keydown",closeOnEscape);
  return ()=>{
   document.removeEventListener("pointerdown",closeOutside);
   document.removeEventListener("keydown",closeOnEscape);
  };
 },[open]);
 return <nav ref={nav} className={styles.pilotNav} aria-label="Store navigation">
  <button ref={trigger} type="button" aria-label="Store menu" aria-expanded={open}
   aria-controls="pilot-menu-links" className={styles.menuToggle} onClick={()=>setOpen(value=>!value)}>
   <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 6h16M4 12h16M4 18h16"/>
   </svg>
  </button>
  <div id="pilot-menu-links" hidden={!open} className={styles.menuLinks}>
   {owner&&<a href="#branding" onClick={()=>setOpen(false)}>Branding</a>}
   <a href="#products" onClick={()=>setOpen(false)}>Manage products</a>
   {publishing&&<a href="#publishing" onClick={()=>setOpen(false)}>Guest publishing</a>}
   <a href="#storefront-preview" onClick={()=>setOpen(false)}>Storefront preview</a>
  </div>
 </nav>;
}
