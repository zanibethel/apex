"use client";

import {useState} from "react";
import {CLASSIC,PRESETS,ROLES,themeInk} from "@/lib/branding/settings.mjs";
import styles from "./editor.module.css";

type Palette=typeof CLASSIC;
const presets:Readonly<Record<string,Palette>>=PRESETS;

export function PaletteFields({initial,enabled}:{initial:Palette;enabled:boolean}){
 const [colors,setColors]=useState(initial);
 const [active,setActive]=useState(enabled);
 const match=Object.entries(presets).find(([,p])=>Object.entries(p).every(([key,value])=>colors[key as keyof Palette]===value));
 return <fieldset className={styles.fieldset}>
  <legend>Storefront colors</legend>
  <label className={styles.checkbox}><input type="checkbox" name="custom_palette" checked={active} onChange={e=>setActive(e.target.checked)}/> Apply this palette to the storefront</label>
  <label>Color scheme<select value={active?(match?.[0]??"custom"):"original"} onChange={e=>{
   const selection=e.target.value;
   if(selection==="original"){setActive(false);return;}
   const next=presets[selection];
   if(next){setColors(next);setActive(true);}
  }}>
   <option value="original">Original Apex theme</option>
   <option value="custom" disabled>Custom colors</option>
   {Object.keys(presets).map(label=><option key={label}>{label}</option>)}
  </select></label>
  <div className={styles.swatches}>{ROLES.map(([key,label])=>{
   const role=key as keyof Palette;
   return <label key={role}>{label}<input type="color" name={role} value={colors[role]} onChange={e=>{
    const value=e.target.value.toUpperCase();
    setColors(current=>({...current,[role]:value}));
    setActive(true);
   }}/></label>;
  })}</div>
  <div aria-label="Palette preview" className={styles.sample} style={{background:colors.background,color:themeInk(colors.background)}}>
   {(["primary","secondary","surface"] as const).map(role=><span key={role} style={{background:colors[role],color:themeInk(colors[role])}}>
    {role==="surface"?"Card":role}
   </span>)}
  </div>
 </fieldset>;
}
