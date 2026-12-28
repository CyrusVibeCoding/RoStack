import CRC32 from "crc-32";
import { fromBufferPromise, type Entry, type ZipFile } from "yauzl";
import type { SkillPreview } from "./catalog-types";

const MiB = 1024 * 1024;
export const markdownLimit = 512 * 1024;
const textFiles = /\.(md|markdown|txt|json|canvas|base|ya?ml|toml|csv|css|lua[u]?|py|[cm]?[jt]sx?|sh|ps1|xml|mdc)$/i;
const attachmentFiles = /\.(png|jpe?g|webp|gif|avif|pdf|mp3|ogg|wav|m4a|mp4|webm)$/i;
const privateName = /^(?:\.env(?:\..*)?|credentials?(?:\..*)?|secrets?(?:\..*)?|auth\.json|mcp\.json|settings\.local\.json|id_(?:rsa|dsa|ecdsa|ed25519).*|.*\.(?:pem|p12|pfx|key|kdbx)|service[-_]?account.*\.json)$/i;
const secretText = /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-(?:proj-|ant-)?|sb_secret_)[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}|(?:postgres(?:ql)?|mongodb(?:\+srv)?):\/\/[^/\s:]+:[^@\s/]+@/;
const privateConfig = /(?:^|\/)(?:node_modules|__pycache__|__MACOSX)(?:\/|$)|(?:^|\/)\.obsidian\/(?:plugins|workspace[^/]*|sync\.json|community-plugins\.json)(?:\/|$)/i;

export class PackageError extends Error {}
function reject(message: string): never { throw new PackageError(message); }

function checkPath(name: string) {
  const path = name.replace(/\/$/, "");
  const parts = path.split("/");
  if (path.length > 320 || parts.length > 24 || privateConfig.test(path) || parts.some(part =>
    !part || /[\x00-\x1f\x7f<>:"\\|?*\u202a-\u202e\u2066-\u2069]/.test(part) ||
    /[. ]$/.test(part) || /^(con|aux|prn|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part) ||
    privateName.test(part) || (part.startsWith(".") && ![".obsidian", ".agents", ".claude", ".cursor", ".github"].includes(part))
  )) reject("Remove private configuration, hidden files, or unsafe paths from the package.");
  if (/(?:^|\/)\.(?:claude|cursor|agents|github)\/(?!skills(?:\/|$)|rules(?:\/|$)|instructions(?:\/|$)|agents(?:\/|$)|copilot-instructions\.md$)/i.test(path))
    reject("Include only shareable instructions from agent configuration folders.");
}

function decodeText(bytes: Buffer) {
  let text: string;
  try { text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { return reject("Text files must contain valid UTF-8."); }
  if (/[\x00-\x08\x0b\x0e-\x1f]/.test(text)) reject("Unexpected binary content in a text file.");
  if (secretText.test(text)) reject("Remove credentials or private keys before publishing.");
  return text;
}

function previewRank(name: string) {
  const base = name.split("/").pop()!.toUpperCase();
  return ["SKILL.MD", "AGENTS.MD", "CLAUDE.MD", "README.MD", "INDEX.MD"].indexOf(base) + 1 || 6;
}

async function entryBytes(zip: ZipFile, entry: Entry) {
  const stream = await zip.openReadStreamPromise(entry);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > entry.uncompressedSize || size > 25 * MiB) reject("A package entry exceeds the size limit.");
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (size !== entry.uncompressedSize || (CRC32.buf(bytes) >>> 0) !== entry.crc32) reject("The ZIP contains a damaged file.");
  return bytes;
}

export async function inspectPackage(name: string, bytes: Buffer, kind: "skill" | "resource"): Promise<SkillPreview> {
  checkPath(name);
  if (/\.(?:md|markdown)$/i.test(name)) {
    if (bytes.length > markdownLimit) reject("Markdown files must be 512 KB or smaller.");
    const markdown = decodeText(bytes);
    if (!markdown.trim()) reject("Add Markdown content before publishing.");
    return { markdown, name, paths: [name] };
  }
  if (!/\.zip$/i.test(name) || bytes.length > 25 * MiB) reject("Choose a Markdown file or a ZIP of up to 25 MB.");
  const zip = await fromBufferPromise(bytes, { lazyEntries: true, strictFileNames: true, validateEntrySizes: true });
  const preview: SkillPreview = { markdown: "", name: "", paths: [] };
  const seen = new Map<string, boolean>();
  const explicit = new Set<string>();
  const spans: [number, number][] = [];
  let total = 0;
  let centralSize = 0;
  try {
    if (zip.entryCount > 1024) reject("Packages may contain up to 1,024 entries.");
    for await (const entry of zip.eachEntry()) {
      const name = entry.fileName;
      centralSize += 46 + entry.fileNameLength + entry.extraFieldLength + entry.fileCommentLength;
      checkPath(name);
      const dir = name.endsWith("/");
      const mode = (entry.externalFileAttributes >>> 16) & 0xf000;
      if ((mode && mode !== (dir ? 0x4000 : 0x8000)) || (entry.externalFileAttributes & 0x400) ||
        entry.generalPurposeBitFlag & ~0x80e || ![0, 8].includes(entry.compressionMethod))
        reject("Use ordinary files and folders in an unencrypted ZIP.");
      const key = name.replace(/\/$/, "").normalize("NFC").toLowerCase();
      if (explicit.has(key)) reject("The ZIP contains duplicate paths.");
      explicit.add(key);
      const parts = key.split("/");
      for (let n = 1; n <= parts.length; n++) {
        const prefix = parts.slice(0,n).join("/");
        const directory = n < parts.length || dir;
        if (seen.has(prefix) && seen.get(prefix) !== directory) reject("The ZIP contains conflicting paths.");
        seen.set(prefix, directory);
      }
      total += entry.uncompressedSize;
      if (total > 64 * MiB || entry.uncompressedSize > 25 * MiB ||
        entry.uncompressedSize > Math.max(1 * MiB, entry.compressedSize * 200))
        reject("The package exceeds the expanded size or compression limit.");
      const local = await zip.readLocalFileHeaderPromise(entry);
      if (!local.fileName.equals(entry.fileNameRaw) || local.generalPurposeBitFlag !== entry.generalPurposeBitFlag ||
          local.compressionMethod !== entry.compressionMethod || entry.extraFields.some(f => [0x7075,0x756e,0x000d].includes(f.id)))
        reject("The ZIP contains inconsistent file headers.");
      for (let pos = 0; pos < local.extraField.length;) {
        const id = local.extraField.readUInt16LE(pos);
        const length = local.extraField.readUInt16LE(pos + 2);
        pos += 4 + length;
        if (![0x5455,0x7875,0x000a,0x5855,0x7855].includes(id) || pos > local.extraField.length)
          reject("Export the package without custom ZIP metadata.");
      }
      let end = local.fileDataStart + entry.compressedSize;
      if (entry.generalPurposeBitFlag & 8) {
        if (bytes.readUInt32LE(end) === 0x08074b50) end += 4;
        if (bytes.readUInt32LE(end) !== entry.crc32 || bytes.readUInt32LE(end+4) !== entry.compressedSize ||
          bytes.readUInt32LE(end+8) !== entry.uncompressedSize) reject("Invalid ZIP data descriptor.");
        end += 12;
      } else if (local.compressedSize !== entry.compressedSize || local.uncompressedSize !== entry.uncompressedSize || local.crc32 !== entry.crc32)
        reject("The ZIP contains inconsistent sizes.");
      spans.push([entry.relativeOffsetOfLocalHeader,end]);
      preview.paths.push(name);
      if (dir && entry.uncompressedSize) reject("Invalid directory entry.");
      if (dir) {
        if (entry.compressedSize) await entryBytes(zip, entry);
        continue;
      }
      if (kind === "skill" && !textFiles.test(name) && !attachmentFiles.test(name) && !/(?:^|\/)LICENSE$/i.test(name))
        reject("Remove unsupported files or nested archives from the package.");
      if (/\.(?:zip|rar|7z|tar|gz|bz2|exe|dll|msi|scr|lnk|com|iso|dmg|bat|cmd|jar)$/i.test(name))
        reject("Remove executable binaries, shortcuts, or nested archives.");
      const content = await entryBytes(zip, entry);
      if (textFiles.test(name) || /(?:^|\/)LICENSE$/i.test(name)) {
        const text = decodeText(content);
        if (/\.(?:md|markdown)$/i.test(name) && content.length <= markdownLimit && text.trim() &&
          (!preview.name || previewRank(name) < previewRank(preview.name))) {
          preview.name = name;
          preview.markdown = text;
        }
      } else if ((kind === "skill" || attachmentFiles.test(name)) && !validAttachment(name, content)) reject("An attachment does not match its file type.");
    }
    spans.sort((a,b) => a[0]-b[0]);
    let end = 0;
    for (const [start,next] of spans) {
      if (start !== end) reject("The ZIP contains overlapping or unlisted entries.");
      end = next;
    }
    const eocd = bytes.length - 22 - Buffer.byteLength(zip.comment, "latin1");
    if (eocd < end || bytes.readUInt32LE(eocd) !== 0x06054b50 || bytes.readUInt32LE(eocd+16) !== end ||
        bytes.readUInt32LE(eocd+12) !== centralSize || centralSize + end !== eocd) reject("Use a standard single-volume ZIP.");
    if (kind === "skill" && !preview.name) reject("Include at least one nonempty Markdown note of 512 KB or less.");
    return preview;
  } finally { zip.close(); }
}

function validAttachment(name: string, bytes: Buffer) {
  const ext = name.split(".").pop()!.toLowerCase();
  const prefix = bytes.subarray(0,12).toString("latin1");
  switch (ext) {
    case "png": return bytes.subarray(0,8).toString("hex") === "89504e470d0a1a0a";
    case "jpg": case "jpeg": return bytes.subarray(0,3).toString("hex") === "ffd8ff";
    case "gif": return /^GIF8[79]a/.test(prefix);
    case "webp": return /^RIFF....WEBP/s.test(prefix);
    case "wav": return /^RIFF....WAVE/s.test(prefix);
    case "ogg": return prefix.startsWith("OggS");
    case "pdf": return prefix.startsWith("%PDF-");
    case "webm": return bytes.subarray(0,4).toString("hex") === "1a45dfa3";
    case "mp3": return prefix.startsWith("ID3") || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    default: return prefix.slice(4,8) === "ftyp";
  }
}

