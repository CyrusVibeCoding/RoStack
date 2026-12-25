import type { Category, difficulties, resourceTypes } from "./categories";

export type Creator = {
  uuid: string;
  id: string;
  name: string;
  bio: string;
  discipline: string;
  avatar: string | null;
  verified: boolean;
  demo: boolean;
  followers: number;
  following: number;
};

export type Resource = {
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
  image: string;
  images: string[];
  videos: string[];
  file: boolean;
};

export type Library = { liked: string[]; saved: string[]; following: string[] };
export type Collection = keyof Library;
export type Comment = { id: string; author: string; username: string; text: string; own: boolean };
