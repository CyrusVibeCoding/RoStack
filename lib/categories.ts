import { Blocks, Box, Code2, Gamepad2, Grid2X2, ImageIcon, LayoutPanelTop, Mountain, PersonStanding, Sparkles, WandSparkles, Waves } from "lucide-react";

export const categories = [
  { id: "all", label: "All", icon: Grid2X2 },
  { id: "ui-design", label: "UI Design", icon: LayoutPanelTop },
  { id: "builder", label: "Builder", icon: Mountain },
  { id: "vfx-artist", label: "VFX Artist", icon: Sparkles },
  { id: "animator", label: "Animator", icon: PersonStanding },
  { id: "scripting", label: "Scripting", icon: Code2 },
  { id: "gfx-artist", label: "GFX Artist", icon: ImageIcon },
  { id: "game-designer", label: "Game Designer", icon: Gamepad2 },
  { id: "3d-models", label: "3D Models", icon: Box },
  { id: "game-systems", label: "Game Systems", icon: Blocks },
  { id: "audio", label: "Audio", icon: Waves },
  { id: "ai-prompts", label: "AI Recreation Prompts", icon: WandSparkles },
] as const;

export type Category = Exclude<(typeof categories)[number]["id"], "all">;
export const categoryFor = (id: string) => categories.find((entry) => entry.id === id) ?? categories[0];
export const resourceTypes = ["Template", "Asset pack", "Showcase", "Tutorial", "Reference", "Prompt"] as const;
export const difficulties = ["Beginner", "Intermediate", "Advanced"] as const;
