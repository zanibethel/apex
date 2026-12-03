"use client";

import {useState} from "react";
import {COLOR_ROLES,THEME_PRESETS,paletteFor,themeInk} from "@/lib/storefront-pilot/settings.mjs";
import styles from "./theme.module.css";

type Palette=ReturnType<typeof paletteFor>;
const presets:Readonly<Record<string,Palette>>=THEME_PRESETS;

export function ThemeControls({initial}:{initial:Palette}){
 const [colors,setColors]=useState(initial);
 const preset=Object.entries(presets).find(([,palette])=>
  Object.entries(palette).every(([key,value])=>colors[key as keyof Palette]===value)
 )?.[0]??"Custom";
 return <fieldset className={styles.controls}>
  <legend>Storefront theme</legend>
  <label>Color scheme<select value={preset} onChange={event=>{
   const next=presets[event.target.value];
   if(next)setColors(next);
  }}>
   <option value="Custom" disabled>Custom colors</option>
   {Object.keys(presets).map(name=><option key={name}>{name}</option>)}
  </select></label>
  <div className={styles.swatches}>
   {COLOR_ROLES.map(([key,label])=>{
    const role=key as keyof Palette;
    return <label key={role}>{label}
     <input type="color" name={role} value={colors[role]} onChange={event=>{
      const color=event.target.value.toUpperCase();
      setColors(previous=>({...previous,[role]:color}));
     }}/>
    </label>;
   })}
  </div>
  <div className={styles.sample} style={{background:colors.background,color:themeInk(colors.background)}} aria-label="Theme sample">
   <span style={{background:colors.accent,color:themeInk(colors.accent)}}>Primary</span>
   <span style={{background:colors.secondary,color:themeInk(colors.secondary)}}>Secondary</span>
   <span style={{background:colors.surface,color:themeInk(colors.surface)}}>Product card</span>
  </div>
  <p className="notice">Pick a preset or adjust each color. Save to update the storefront below.</p>
 </fieldset>;
}
