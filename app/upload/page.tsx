import type { Metadata } from "next";
import { UploadForm } from "@/components/upload/upload-form";

export const metadata: Metadata = { title: "Upload a resource" };

export default function UploadPage() {
  return <div className="wrap page-shell upload-page">
    <div className="page-heading"><h1>Upload a resource</h1><p>Prepare a contribution for the Roblox developer library. This demo previews your submission locally.</p></div>
    <UploadForm />
  </div>;
}
