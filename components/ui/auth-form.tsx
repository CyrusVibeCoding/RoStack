"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitAuth } from "@/app/auth/actions";

export function AuthForm({ mode, invalidLink }: { mode: string; invalidLink: boolean }) {
  const [state, action, pending] = useActionState(submitAuth.bind(null, mode), { message: "" });
  const register = mode === "register";
  const login = mode === "login";
  const recovery = mode === "recover";
  return <form action={action} className="content-panel form-panel">
    {mode !== "update" && <label className="field">Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>}
    {register && <label className="field">Username<input name="username" autoComplete="username" pattern="[A-Za-z0-9_]{3,24}" required /></label>}
    {!recovery && <label className="field">Password<input name="password" type="password" autoComplete={login ? "current-password" : "new-password"} required /></label>}
    {(register || mode === "update") && <label className="field">Confirm password<input name="confirm" type="password" autoComplete="new-password" required /></label>}
    {login && <label className="ownership"><input name="remember" type="checkbox" defaultChecked /> Remember me</label>}
    {register && <label className="ownership"><input name="terms" type="checkbox" required /><span>I accept the <Link className="underline" href="/auth/terms" target="_blank">RoStack account terms</Link>.</span></label>}
    {(state.message || invalidLink) && <p role={state.success ? "status" : "alert"}>{state.message || "This email link is invalid or expired. Request a fresh link."}</p>}
    <button className="button primary" disabled={pending}>{pending ? "Please wait…" : register ? "Create account" : login ? "Sign in" : recovery ? "Send recovery link" : "Update password"}</button>
    <div className="flex flex-wrap gap-3">{login ? <><Link className="text-link" href="/auth/register">Create account</Link><Link className="text-link" href="/auth/recover">Forgot password?</Link></> : <Link className="text-link" href="/auth/login">Back to sign in</Link>}</div>
  </form>;
}
