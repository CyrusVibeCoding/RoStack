"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AtSign } from "lucide-react";
import { FloatingInput } from "./floating-input";
import { submitAuth } from "@/app/auth/actions";

export function AuthForm({ mode, invalidLink }: { mode: string; invalidLink: boolean }) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, action, pending] = useActionState(async (previous: { message: string; success?: boolean }, data: FormData) => {
    const result = await submitAuth(mode, previous, data);
    if (result.success) {
      setPassword("");
      setConfirm("");
    }
    return result;
  }, { message: "" });
  const register = mode === "register";
  const login = mode === "login";
  const recovery = mode === "recover";
  return <form action={action} className="content-panel grid gap-5">
    {mode !== "update" && <FloatingInput name="email" type="email" label="Email" autoComplete="email"
      value={email} onChange={setEmail} maxLength={254} required />}
    {register && <FloatingInput name="username" label="Username" icon={<AtSign />} autoComplete="username"
      value={username} onChange={setUsername} pattern="[A-Za-z0-9_]{3,24}" hint="3–24 letters, numbers or underscores." required />}
    {!recovery && <FloatingInput name="password" type="password" label={mode === "update" ? "New password" : "Password"}
      autoComplete={login ? "current-password" : "new-password"} value={password} onChange={setPassword} required />}
    {(register || mode === "update") && <FloatingInput name="confirm" type="password" label="Confirm password"
      autoComplete="new-password" value={confirm} onChange={setConfirm} required />}
    {login && <label className="ownership"><input name="remember" type="checkbox" defaultChecked /> Remember me</label>}
    {register && <label className="ownership"><input name="terms" type="checkbox" required /><span>I accept the <Link className="underline" href="/auth/terms" target="_blank">RoStack account terms</Link>.</span></label>}
    {register && <p className="muted text-sm">Your new RoStack account automatically follows @cyrus. You can unfollow anytime.</p>}
    {(state.message || invalidLink) && <p role={state.success ? "status" : "alert"}>{state.message || "This email link is invalid or expired. Request a fresh link."}</p>}
    <button className="button primary" disabled={pending}>{pending ? "Please wait…" : register ? "Create account" : login ? "Sign in" : recovery ? "Send recovery link" : "Update password"}</button>
    <div className="flex flex-wrap gap-3">{login ? <><Link className="text-link" href="/auth/register">Create account</Link><Link className="text-link" href="/auth/recover">Forgot password?</Link></> : <Link className="text-link" href="/auth/login">Back to sign in</Link>}</div>
  </form>;
}
