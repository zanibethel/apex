export const BRAND_SCOPES={LIVE:"live",PREVIEW:"preview"};
export const CLASSIC={primary:"#C60038",secondary:"#BBC2CC",background:"#07080B",surface:"#121318"};
export const PRESETS={
 "Apex Classic":CLASSIC,
 Woodland:{primary:"#276752",secondary:"#B45309",background:"#F3F1E7",surface:"#FFFFFF"},
 Desert:{primary:"#A33D28",secondary:"#D6A253",background:"#FFF0DC",surface:"#FFFAF3"},
 "Alpine Night":{primary:"#93DDDB",secondary:"#A5B4FC",background:"#131C2D",surface:"#22324B"},
};
export const ROLES=[["primary","Primary"],["secondary","Secondary"],["background","Background"],["surface","Cards"]];
export const DEFAULT_NAME="Apex Anabolics";
export const DEFAULT_LOGO="/apex-logo.png";

export function brandScope(env=process.env){
 if(env.VERCEL_ENV==="production")return BRAND_SCOPES.LIVE;
 if(env.APEX_BRANDING_PREVIEW==="true")return BRAND_SCOPES.PREVIEW;
 return null;
}
export const isColor=(value)=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value);
const safeLogo=(value)=>typeof value==="string"&&value.length<=175000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)?value:null;
function paletteValues(row){
 const get=(key)=>isColor(row[key])?row[key].toUpperCase():CLASSIC[key];
 return {primary:get("primary"),secondary:get("secondary"),background:get("background"),surface:get("surface")};
}
export function parseBrand(row={}){
 const colors=paletteValues(row);
 return {
  ...colors,
  custom_palette:row.custom_palette===true&&ROLES.every(([key])=>isColor(row[key])),
  display_name:typeof row.display_name==="string"?row.display_name.trim().slice(0,60):"",
  tagline:typeof row.tagline==="string"?row.tagline.trim().slice(0,160):"",
  logo:safeLogo(row.logo),
 };
}
export function normalizeBrandForm(form){
 const read=(key)=>typeof form.get(key)==="string"?form.get(key).trim():"";
 const display_name=read("display_name"),tagline=read("tagline");
 const input={primary:read("primary"),secondary:read("secondary"),background:read("background"),surface:read("surface")};
 if(display_name.length===1||display_name.length>60||tagline.length>160||!ROLES.every(([key])=>isColor(input[key])))return null;
 return {...paletteValues(input),display_name,tagline,custom_palette:form.get("custom_palette")==="on"};
}
export function themeInk(value){
 const rgb=(isColor(value)?value:"#FFFFFF").slice(1).match(/../g).map(pair=>{
  const v=Number.parseInt(pair,16)/255;
  return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
 });
 const luminance=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 return luminance>Math.sqrt(.05*1.05)-.05?"#000000":"#FFFFFF";
}
