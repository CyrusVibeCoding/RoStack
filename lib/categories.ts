import { BookOpen, Box, Boxes, Code2, FileText, FolderTree, Grid2X2, ImageIcon, LayoutPanelTop, Map, PanelsTopLeft, PersonStanding, Route, Sparkles, WandSparkles, Waves } from "lucide-react";

export const categories = [
  { id: "all", label: "All", icon: Grid2X2 },
  { id: "ui", label: "UI", icon: LayoutPanelTop },
  { id: "models", label: "Models", icon: Box },
  { id: "maps", label: "Maps", icon: Map },
  { id: "vfx", label: "VFX", icon: Sparkles },
  { id: "animations", label: "Animations", icon: PersonStanding },
  { id: "scripts-systems", label: "Scripts & Systems", icon: Code2 },
  { id: "audio", label: "Audio", icon: Waves },
  { id: "graphics", label: "Graphics", icon: ImageIcon },
  { id: "templates", label: "Templates", icon: PanelsTopLeft },
] as const;

export const skillCategories = [
  categories[0],
  { id: "agent-skills", label: "Agent Skills", icon: WandSparkles },
  { id: "obsidian-vaults", label: "Obsidian Vaults", icon: FolderTree },
  { id: "agent-instructions", label: "Agent Instructions", icon: FileText },
  { id: "workflows", label: "Workflows", icon: Route },
  { id: "knowledge-packs", label: "Knowledge Packs", icon: BookOpen },
] as const;

export const agents = ["Codex", "Claude Code", "Cursor", "Gemini CLI", "Other agents", "Agent-agnostic"] as const;
export type Category = Exclude<(typeof categories | typeof skillCategories)[number]["id"], "all"> | "pending";
export const categoryFor = (id: string) => [...categories, ...skillCategories].find(entry => entry.id === id)
  ?? { id: "pending", label: "Awaiting category", icon: Boxes } as const;
export const legacyCategories: Record<string, string> = {
  "ui-design": "ui", "vfx-artist": "vfx", animator: "animations", scripting: "scripts-systems",
  "gfx-artist": "graphics", "3d-models": "models", "game-systems": "scripts-systems",
};
export const resourceTypes = ["Template", "Asset pack", "Showcase", "Tutorial", "Reference", "Prompt"] as const;
export const difficulties = ["Beginner", "Intermediate", "Advanced"] as const;
