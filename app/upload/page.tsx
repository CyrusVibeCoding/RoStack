import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UploadForm } from "@/components/upload/upload-form";
import { accountContext } from "@/lib/catalog";

export const metadata: Metadata = { title: "Publish to RoStack" };

export default async function UploadPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const skill = (await searchParams).kind === "skill";
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const { data: creator, error } = await client.from("creators").select("id").eq("id", user.id).maybeSingle();
  if (error) throw new Error("Could not load your developer profile.", { cause: error });
  if (!creator) redirect("/account");
  return <div className="wrap page-shell upload-page">
    <div className="page-heading"><h1>{skill ? "Publish a skill" : "Upload a resource"}</h1></div>
    <nav className="publish-kind" aria-label="Listing type"><Link className="category-pill" aria-current={!skill ? "page" : undefined} href="/upload">Resource</Link>
      <Link className="category-pill" aria-current={skill ? "page" : undefined} href="/upload?kind=skill">Skill</Link></nav>
    <UploadForm key={String(skill)} skill={skill} />
  </div>;
}
