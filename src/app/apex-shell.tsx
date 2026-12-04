"use client";

import type {ReactNode} from "react";
import {usePathname} from "next/navigation";
import {CustomerCartProvider} from "./cart/cart-provider";
import {isPilotChromeRoute} from "@/lib/storefront-pilot/settings.mjs";

export function ApexShell({pilotOn,header,footer,children}:{
 pilotOn:boolean;header:ReactNode;footer:ReactNode;children:ReactNode;
}){
 const pathname=usePathname();
 if(isPilotChromeRoute(pathname,pilotOn))return <>{children}</>;
 return <CustomerCartProvider>{header}{children}{footer}</CustomerCartProvider>;
}
