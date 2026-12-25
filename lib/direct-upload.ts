import { Upload } from "tus-js-client";
import { browserSupabase } from "@/lib/supabase/browser";
import { supabaseConfig } from "@/lib/supabase/config";
import type { UploadTarget } from "./submission";

export async function uploadAttachment(file: File, target: UploadTarget) {
  const client = browserSupabase();
  if (file.size <= 6 * 1024 * 1024) {
    const { error } = await client.storage.from(target.bucket).upload(target.path, await file.arrayBuffer(), {
      contentType: target.mime, cacheControl: "0",
    });
    if (error && !["409", "Duplicate", "ResourceAlreadyExists"].includes(String(error.statusCode))) throw error;
    return;
  }

  const config = supabaseConfig();
  const { data } = await client.auth.getSession();
  if (!config || !data.session) throw new Error("Your session has expired.");
  const url = new URL(config.url);
  if (/^[a-z0-9]+\.supabase\.co$/.test(url.hostname)) url.hostname = url.hostname.replace(".supabase.co", ".storage.supabase.co");
  return new Promise<void>((resolve, reject) => {
    const upload = new Upload(file, {
      endpoint: new URL("/storage/v1/upload/resumable", url).href,
      headers: { authorization: "Bearer " + data.session.access_token, apikey: config.key },
      metadata: { bucketName: target.bucket, objectName: target.path, contentType: target.mime, cacheControl: "0" },
      chunkSize: 6 * 1024 * 1024,
      retryDelays: [0, 1000, 3000, 5000],
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      fingerprint: async () => "rostack:" + target.path,
      onError: (error) => {
        if ("originalResponse" in error && error.originalResponse?.getStatus() === 409) resolve();
        else reject(error);
      },
      onSuccess: () => resolve(),
    });
    upload.findPreviousUploads().then(([previous]) => {
      if (previous) upload.resumeFromPreviousUpload(previous);
      upload.start();
    }).catch(reject);
  });
}
