import type { Category, difficulties, resourceTypes } from "./categories";

export type Creator = {
  uuid: string;
  id: string;
  name: string;
  bio: string;
  discipline: string;
  avatar: string | null;
  verified: boolean;
  specialties: string;
  followers: number;
  following: number;
};

export type SkillInfo = {
  agents: string[];
  version: string;
  license: string;
  installation: string;
  usage: string;
};
export type SkillPreview = { markdown: string; name: string; paths: string[] };

export type Resource = {
  listing_kind: "resource" | "skill";
  skill_info: SkillInfo | null;
  assetName: string | undefined;
  id: string;
  slug: string;
  title: string;
  creator: Creator;
  description: string;
  category: Category;
  type: (typeof resourceTypes)[number];
  difficulty: (typeof difficulties)[number];
  tags: string[];
  prompt: string | null;
  credits: string | null;
  likes: number;
  saves: number;
  views: number;
  free: boolean;
  uploaded: string;
  published: string;
  download_requests: number | null;
  image: string | undefined;
  images: string[];
  videos: string[];
  file: boolean;
};

export type Library = { liked: string[]; saved: string[]; following: string[] };
export type Collection = keyof Library;
export type Comment = { id: string; author: string; username: string; text: string; own: boolean };
