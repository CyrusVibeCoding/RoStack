"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";
import { fieldValue as value, usernamePattern, validEmail, validPassword } from "@/lib/supabase/validation";

type State = { message: string; success?: boolean };

async function origin() {
  const host = (await headers()).get("host") ?? "";
  if (host === "rostack.lol" || host === "www.rostack.lol") return "https://" + host;
  if (host === process.env.VERCEL_URL) return "https://" + host;
  if (/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host)) return "http://" + host;
  return null;
}

export async function submitAuth(mode: string, _previous: State, data: FormData): Promise<State> {
  if (!["login", "register", "recover", "update"].includes(mode)) return { message: "Unknown authentication action." };
  const email = value(data, "email").trim();
  const password = value(data, "password");
  if (mode !== "update" && !validEmail(email)) return { message: "Enter a valid email address." };
  if (mode === "login" && (!password || new TextEncoder().encode(password).length > 72)) return { message: "Enter a valid password." };
  if (mode === "register" || mode === "update") {
    if (!validPassword(password)) return { message: "Use at least 8 characters and at most 72 bytes for your password." };
    if (value(data, "confirm") !== password) return { message: "Passwords do not match." };
  }
  const remember = value(data, "remember") === "on";
  const supabase = await serverSupabase(mode === "login" ? remember : undefined);
  if (!supabase) return { message: "Authentication is unavailable in this environment." };

  if (mode === "login") {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { message: error.code === "email_not_confirmed" ? "Verify your email before signing in." : "Sign-in failed. Check your email and password and try again." };
    (await cookies()).set("rostack-remember", remember ? "persistent" : "session", {
      httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production",
      ...(remember ? { maxAge: 60 * 60 * 24 * 365 } : {}),
    });
    redirect("/dashboard");
  }

  if (mode === "update") {
    const { data: session } = await supabase.auth.getUser();
    if (!session.user) return { message: "Open a valid recovery link or sign in first." };
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { message: "The password could not be updated. Try a different password or request a fresh link." };
    redirect("/account");
  }

  const base = await origin();
  if (!base) return { message: "Email links are unavailable on this host." };
  if (mode === "recover") {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: base + "/auth/callback?flow=recovery" });
    if (error && error.status !== 404) return { message: "Recovery could not be requested. Try again shortly." };
    return { success: true, message: "If the address has an account, check its inbox for a recovery link." };
  }

  const username = value(data, "username").trim().toLowerCase();
  if (!usernamePattern.test(username)) return { message: "Use 3–24 letters, numbers, or underscores for your username." };
  if (value(data, "terms") !== "on") return { message: "Accept the terms to create an account." };
  const { data: signup, error } = await supabase.auth.signUp({
    email, password, options: { data: { username }, emailRedirectTo: base + "/auth/callback" },
  });
  if (error) return { message: "Registration failed. Try another username or check the email and password." };
  if (signup.session) redirect("/account");
  return { success: true, message: "Check your inbox for a verification link." };
}

export async function signOut() {
  const supabase = await serverSupabase();
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) redirect("/account?status=signout-failed");
  }
  (await cookies()).delete("rostack-remember");
  redirect("/auth/login");
}
