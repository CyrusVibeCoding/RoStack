import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UploadForm } from "@/components/upload/upload-form";
import { accountContext } from "@/lib/catalog";

export const metadata: Metadata = { title: "Upload a resource" };

export default async function UploadPage() {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const { data: creator, error } = await client.from("creators").select("id").eq("id", user.id).maybeSingle();
  if (error) throw new Error("Could not load your developer profile.", { cause: error });
  if (!creator) redirect("/account");
  return <div className="wrap page-shell upload-page">
    <div className="page-heading"><h1>Upload a resource</h1><p>Share a contribution with the Roblox developer library.</p></div>
    <UploadForm />
  </div>;
}
