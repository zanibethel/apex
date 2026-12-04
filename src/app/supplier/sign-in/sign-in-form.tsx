"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signInSupplier, type SignInState } from "./actions";
import { SignInPasswordField } from "@/components/auth/sign-in-password-field";

const initialState: SignInState = { error: "" };
export function SupplierSignIn({pilotStore}:{pilotStore?:string}) {
  const [state, action, pending] = useActionState(signInSupplier, initialState);
  return (
    <main className="container supplier-shell">
      <Link href="/" className="back">← Apex home</Link>
      <section className="supplier-panel">
        <p className="eyebrow">SUPPLIER PORTAL / PRIVATE PREVIEW</p>
        <h1>Supplier sign in.</h1>
        <p className="lead">Access is by invitation and verified supplier membership only. No public registration or sales are enabled.</p>
        <form action={action} className="supplier-form">
          {pilotStore!==undefined&&<input type="hidden" name="pilotStore" value={pilotStore}/>}
          <label htmlFor="supplier-email">Email</label>
          <input id="supplier-email" name="email" type="email" autoComplete="username" maxLength={254} required />
          <SignInPasswordField id="supplier-password" />
          <p className="notice"><Link href="/account/forgot-password">Forgot password?</Link></p>
          <button className="button primary" type="submit" disabled={pending}>{pending ? "Checking access…" : "Sign in securely"}</button>
          {state.error && <p role="alert" className="supplier-error">{state.error}</p>}
        </form>
        <p className="notice">Need access? Contact the administrator. No public account registration is available.</p>
      </section>
    </main>
  );
}
