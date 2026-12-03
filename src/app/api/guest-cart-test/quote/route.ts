import {NextRequest,NextResponse} from "next/server";
import {QA_AVAILABLE_UNITS,QA_PRODUCT_ID,buildControlledCartQaReview} from "@/lib/cart/controlled-cart-qa.mjs";

const HEADERS={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};

export function GET(request:NextRequest){
 const params=request.nextUrl.searchParams;
 const quantity=params.get("quantity")??"";
 const code=params.get("code")??"";
 if(!/^(?:[1-9]|10)$/.test(quantity)||(code&&!/^[A-Z0-9_-]{3,24}$/.test(code))||
    params.getAll("quantity").length!==1||params.getAll("code").length>1||
    [...params.keys()].some(key=>key!=="quantity"&&key!=="code")){
  return NextResponse.json({ok:false,reason:"Invalid guest test cart",canPlaceOrder:false,canPay:false},{status:400,headers:HEADERS});
 }
 const review=buildControlledCartQaReview({items:[{product_id:QA_PRODUCT_ID,quantity:Number(quantity)}],code});
 return NextResponse.json({...review,synthetic:true,availableUnits:QA_AVAILABLE_UNITS,canPlaceOrder:false,canPay:false},{
  status:review.ok?200:409,headers:HEADERS,
 });
}
