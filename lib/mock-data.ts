import type { Category, difficulties, resourceTypes } from "./categories";

export const creators = [
  { id: "pixelrift", name: "PixelRift", discipline: "UI Designer", verified: true, followers: 2840, following: 84, bio: "I design game interfaces with an emphasis on readable layouts and tactile feedback. Currently building inventory systems and HUDs." },
  { id: "mapleforge", name: "MapleForge", discipline: "Environment Artist", verified: true, followers: 1920, following: 58, bio: "An environment artist making modular villages, harbors, and places that feel lived in." },
  { id: "novaflux", name: "NovaFlux", discipline: "VFX Artist", verified: true, followers: 3180, following: 109, bio: "I build combat effects and share breakdowns of timing, shape language, and particle budgets." },
  { id: "keyframekai", name: "KeyframeKai", discipline: "Animator", verified: false, followers: 936, following: 64, bio: "Character animator working on snappy combat and readable movement for stylized games." },
  { id: "luabyte", name: "Luabyte", discipline: "Scripter", verified: true, followers: 1570, following: 42, bio: "I document practical patterns for game systems, interface code, and tools in Studio." },
  { id: "framefoundry", name: "FrameFoundry", discipline: "GFX Artist", verified: false, followers: 861, following: 75, bio: "I make key art and thumbnails for games, with a focus on composition and posing." },
  { id: "terrastudio", name: "TerraStudio", discipline: "Game Designer", verified: false, followers: 722, following: 31, bio: "I sketch levels in graybox first, then turn the ones that play well into colorful worlds." },
  { id: "meshpilot", name: "MeshPilot", discipline: "3D Artist", verified: true, followers: 1450, following: 123, bio: "I model modular low-poly props and build sets that work at different scales." },
  { id: "soundgrove", name: "SoundGrove", discipline: "Sound Designer", verified: false, followers: 508, following: 47, bio: "I design interface and environment sound cues, and write about making rooms feel distinct." },
];

export type Creator = (typeof creators)[number];
export type Resource = {
  slug: string;
  title: string;
  creatorId: string;
  category: Category;
  type: (typeof resourceTypes)[number];
  difficulty: (typeof difficulties)[number];
  likes: number;
  views: number;
  saves: number;
  description: string;
  tags: string[];
  instructions?: string[];
  file?: string;
  free: boolean;
  uploaded: string;
  image: string;
};

type Seed = [
  string, string, number, Category, Resource["type"], Resource["difficulty"], number, number, number,
  string, string[], string[]?, string?,
];

const seeds: Seed[] = [
  ["rpg-inventory-ui-kit", "RPG Inventory UI Kit", 0, "ui-design", "Template", "Intermediate", 348, 12418, 482, "A dark inventory layout for loot-driven games, with a character panel, a rarity system, and a modular item grid. The panels are designed to reflow cleanly for controller and touch.", ["Inventory", "HUD", "RPG"], ["Build the item grid and equipment slots as separate reusable components.", "Use mock item data to demonstrate rarity, equipped state, and empty slots.", "Add visible focus for keyboard and controller navigation and verify a narrow layout."], "inventory-tokens.json"],
  ["sunhaven-harbor", "Sunhaven Harbor", 1, "builder", "Showcase", "Intermediate", 286, 10710, 361, "A coastal medieval harbor with layered rooftops, dockside stalls, and a readable waterfront route. A bright landmark leads players from the dock to town.", ["Environment", "Map", "Medieval"], ["Block out a walkable shoreline and establish the main path to the market.", "Create modular timber facades and place landmark roofs at different heights.", "Use golden daylight and mist to separate the waterfront from the upper town."], "harbor-blockout.csv"],
  ["arc-slash-vfx", "Arc Slash VFX", 2, "vfx-artist", "Reference", "Advanced", 512, 18360, 638, "A three-stage melee slash reference with tight anticipation, an icy-blue cut, and a clean spark decay. The bright edge reads from a distance while the center stays open for the rig.", ["Particles", "Combat", "Trails"], ["Separate the anticipation sparks, attack trail, and fade into independent emitters.", "Time the brightest trail to the hit window and let the sparks outlive the strike.", "Measure the effect with several simultaneous attacks before increasing emission."]],
  ["crimson-combat-animations", "Crimson Combat Animations", 3, "animator", "Showcase", "Advanced", 231, 7980, 289, "A reference for a short three-hit combo with strong silhouettes. The poses emphasize weight transfer, strike timing, and the settle after the final hit.", ["Combat", "R15", "Keyframes"], ["Block the anticipation, contact, and recovery poses before adding in-betweens.", "Use animation markers to align the effects with the contact pose.", "Preview transitions between attacks at different playback speeds."]],
  ["luau-data-patterns", "Luau Data Patterns", 4, "scripting", "Tutorial", "Intermediate", 195, 7520, 417, "A walkthrough of typed shapes for session state and a small persistence boundary. It focuses on defaults, schema changes, and handling unsuccessful saves.", ["Luau", "Data", "Architecture"], ["Describe the sample data model with explicit optional fields and defaults.", "Sketch a storage adapter that reports success or failure to its caller.", "Show how an older record is converted into the current shape."]],
  ["temple-runner-key-art", "Temple Runner Key Art", 5, "gfx-artist", "Showcase", "Beginner", 177, 9200, 171, "Thumbnail art for a fast platformer. Warm edges and a clear direction of motion keep the character readable when the art scales down.", ["Thumbnail", "Key Art", "Composition"]],
  ["verdant-isles-blockout", "Verdant Isles Blockout", 6, "game-designer", "Reference", "Beginner", 146, 6100, 221, "A small island level with a primary objective loop, two shortcuts, and optional ruins to explore. Each route opens a different view of the central landmark.", ["Level Design", "Blockout", "Navigation"], ["Identify a main route, a shortcut, and an optional detour.", "Place a landmark at the intersection of the routes.", "Time a first-time walkthrough and mark any confusing dead ends."]],
  ["outpost-prop-pack", "Outpost Prop Pack", 7, "3d-models", "Asset pack", "Intermediate", 356, 13900, 493, "An industrial prop study with cargo crates, canisters, and a maintenance bot. Shared proportions and repeated surfaces make the set easy to arrange in small sci-fi rooms.", ["Props", "Low Poly", "Sci-Fi"]],
  ["tower-defense-framework", "Tower Defense Framework", 4, "game-systems", "Reference", "Advanced", 436, 16900, 710, "An architectural overview of tower placement, enemy waves, targeting, and shared match state. Includes a compact test map concept for checking path intersections.", ["Tower Defense", "Waves", "Systems"], ["Represent the route and wave definitions as plain data.", "Validate placement within build zones and let the simulation own wave progress.", "Test targeting at corners where path segments overlap."]],
  ["ui-audio-cue-sheet", "UI Audio Cue Sheet", 8, "audio", "Reference", "Beginner", 109, 3400, 182, "A cue sheet for menu feedback covering confirms, dismissals, errors, and rewards. It includes suggestions for duration, volume priority, and avoiding fatigue in repeated actions.", ["Audio", "UI Feedback", "Cue Sheet"], undefined, "interface-cues.csv"],
  ["npc-dialogue-prompt", "NPC Dialogue Builder Prompt", 4, "ai-prompts", "Prompt", "Beginner", 261, 8640, 604, "An implementation prompt for an accessible branching conversation interface. The sample interaction sketches out NPC dialogue, reply choices, and an explicit exit.", ["Dialogue", "NPC", "Prompts"], ["Model the conversation as nodes with reply options and explicit destinations.", "Implement an input-agnostic dialogue panel with readable line lengths.", "Use a short sample conversation to test branching, cancellation, and invalid destinations."]],
  ["golden-hour-lighting", "Golden Hour Lighting Study", 1, "builder", "Reference", "Intermediate", 207, 6750, 253, "A lighting study of a masonry courtyard at sunset. Long warm shadows contrast with cool sky fill to keep narrow passages legible.", ["Lighting", "Environment", "Atmosphere"]],
  ["drone-control-hud", "Drone Control HUD", 0, "ui-design", "Showcase", "Intermediate", 305, 10400, 375, "A compact controller display with a central drone view and quick access to battery, signal, and equipment state.", ["HUD", "Sci-Fi", "Interface"], ["Group live telemetry and supplementary controls by reading order.", "Keep navigation and device status usable with large text.", "Preview the HUD with rapidly changing connection and battery states."]],
  ["maple-temple-district", "Maple Temple District", 1, "builder", "Showcase", "Advanced", 298, 12100, 296, "An autumn town built around a temple approach, layered gates, and small market alleys. Broad roof silhouettes lead the player toward the center.", ["Environment", "Village", "Map"]],
  ["plasma-orb-particles", "Plasma Orb Particles", 2, "vfx-artist", "Reference", "Intermediate", 246, 9200, 305, "A magic orb with branching lightning, a bright core, and a contained ground effect. The breakdown focuses on depth and contrast during its charge-up.", ["Particles", "Magic", "Lighting"]],
  ["block-rig-movement-study", "Block Rig Movement Study", 3, "animator", "Tutorial", "Beginner", 165, 4800, 250, "A jump timing study that makes the take-off, airborne pose, and landing read clearly on a blocky character rig.", ["Movement", "Rigging", "Keyframes"], ["Key the take-off and landing poses around a clear motion arc.", "Offset the arms so the silhouette reads at the jump apex.", "Verify the cycle at full speed and at half speed."]],
  ["woodland-market-props", "Woodland Market Props", 7, "3d-models", "Showcase", "Beginner", 181, 6900, 192, "A handmade collection of barrels, crates, and lanterns designed for a small forest market. Moss and edge wear tie the props together.", ["Props", "Medieval", "Low Poly"]],
  ["moonbase-key-art", "Moonbase Key Art", 5, "gfx-artist", "Showcase", "Beginner", 159, 5230, 129, "A playful thumbnail composition with oversized equipment and an astronaut hero. The simplified palette makes the image legible at small sizes.", ["Thumbnail", "Key Art", "Sci-Fi"]],
];

export const resources: Resource[] = seeds.map(([slug, title, creator, category, type, difficulty, likes, views, saves, description, tags, instructions, file], index) => ({
  slug, title, creatorId: creators[creator].id, category, type, difficulty, likes, views, saves,
  description, tags, instructions, file, free: type !== "Showcase" || Boolean(file) || index % 2 === 1,
  uploaded: new Date(Date.UTC(2026, 11, 24 - index)).toISOString(),
  image: "/previews/" + slug + ".webp",
}));

export const byCreator = (id: string) => creators.find((creator) => creator.id === id);
export const byResource = (slug: string) => resources.find((resource) => resource.slug === slug);
export const creatorResources = (id: string) => resources.filter((resource) => resource.creatorId === id);
export const popular = [...resources].sort((a, b) => b.likes - a.likes);
export const activity = [
  { creatorId: "pixelrift", verb: "published", slug: "rpg-inventory-ui-kit", time: "Today" },
  { creatorId: "terrastudio", verb: "saved", slug: "arc-slash-vfx", time: "Today" },
  { creatorId: "mapleforge", verb: "shared", slug: "sunhaven-harbor", time: "Yesterday" },
  { creatorId: "meshpilot", verb: "saved", slug: "woodland-market-props", time: "Yesterday" },
  { creatorId: "keyframekai", verb: "published", slug: "crimson-combat-animations", time: "3 days ago" },
];
