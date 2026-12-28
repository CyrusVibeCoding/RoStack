import { agents } from "./categories";
import type { SkillInfo } from "./catalog-types";

export function readSkillInfo(form: FormData): SkillInfo | null {
  const field = (key: string) => String(form.get(key) ?? "").trim();
  const supported = [...new Set(form.getAll("agents").map(String))];
  const info = { agents: supported, version: field("version"), license: field("license"),
    installation: field("installation"), usage: field("usage") };
  if (!supported.length || supported.some(value => !agents.some(agent => agent === value)) ||
    !info.version || info.version.length > 40 || !info.license || info.license.length > 120 ||
    info.installation.length > 4000 || info.usage.length > 4000) return null;
  return info;
}

