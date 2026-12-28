export type FileKind = "images" | "videos" | "assets";

const types = {
  images: { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" },
  videos: { mp4: "video/mp4", webm: "video/webm" },
  assets: { zip: "application/octet-stream", rbxm: "application/octet-stream", rbxmx: "application/octet-stream",
    json: "application/octet-stream", txt: "application/octet-stream", csv: "application/octet-stream", markdown: "application/octet-stream", md: "application/octet-stream" },
} satisfies Record<FileKind, Record<string, string>>;

export const fileLimits = {
  images: { count: 6, bytes: 10 * 1024 * 1024 },
  videos: { count: 2, bytes: 50 * 1024 * 1024 },
  assets: { count: 1, bytes: 25 * 1024 * 1024 },
};

export function fileExtension(name: string) {
  return name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? "";
}

export function fileMime(kind: FileKind, extension: string) {
  const formats: Record<string, string> = types[kind];
  return Object.hasOwn(formats, extension) ? formats[extension] : undefined;
}

export type SubmissionFile = { name: string; size: number; kind: FileKind };
export type UploadTarget = { bucket: string; path: string; mime: string };
export type SubmissionPlan = { draft: string; targets: UploadTarget[] };
