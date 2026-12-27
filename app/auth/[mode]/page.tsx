import { notFound, redirect } from "next/navigation";
import { AuthForm } from "@/components/ui/auth-form";
import { serverSupabase } from "@/lib/supabase/server";

export default async function AuthPage({ params, searchParams }: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { mode } = await params;
  const titles = { login: "Sign in", register: "Create an account", recover: "Recover your password", update: "Choose a new password", terms: "RoStack account terms" };
  if (!Object.hasOwn(titles, mode)) notFound();
  if (mode === "update") {
    const client = await serverSupabase();
    const result = await client?.auth.getUser();
    if (!result?.data.user) redirect("/auth/login?status=invalid-link");
  }
  return <section className="wrap page-shell max-w-md">
    <div className="page-heading"><h1>{titles[mode as keyof typeof titles]}</h1></div>
    {mode === "terms" ? <div className="content-panel"><p>Use RoStack lawfully and respect other creators. Share work only when you own it or have permission, and provide any required attribution.</p></div> : <AuthForm key={mode} mode={mode} invalidLink={(await searchParams).status === "invalid-link"} />}
  </section>;
}
