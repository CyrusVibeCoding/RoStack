import { cache } from "react";
import type { Creator, Resource, Comment, Library } from "./catalog-types";
import { serverSupabase } from "./supabase/server";

const creatorFields = "id,username,name,bio,discipline,avatar,verified,is_demo,followers,following";
const resourceFields = `id,slug,title,description,category,type,difficulty,tags,prompt,credits,likes,saves,views,free,published_at,demo_image,demo_download,creators!resources_creator_id_fkey!inner(${creatorFields}),resource_files!resource_files_resource_id_fkey(id,kind,position)` as const;

type CreatorRow = Omit<Creator, "uuid" | "id" | "demo"> & { id: string; username: string; is_demo: boolean };
type ResourceRow = Omit<Resource, "creator" | "uploaded" | "image" | "images" | "videos" | "file"> & {
  creators: CreatorRow;
  published_at: string;
  demo_image: string | null;
  demo_download: string | null;
  resource_files: { id: string; kind: string; position: number }[];
};

function creatorFrom(row: CreatorRow): Creator {
  return { uuid: row.id, id: row.username, name: row.name, bio: row.bio, discipline: row.discipline,
    avatar: row.avatar, demo: row.is_demo, verified: row.verified, followers: row.followers, following: row.following };
}

function resourceFrom({ creators, resource_files, demo_image, demo_download, published_at, ...row }: ResourceRow): Resource {
  const media = (kind: string) => resource_files.filter((file) => file.kind === kind)
    .sort((a, b) => a.position - b.position).map((file) => "/api/media/" + file.id);
  const images = demo_image ? [demo_image] : media("images");
  return { ...row, creator: creatorFrom(creators), uploaded: published_at, image: images[0], images,
    videos: media("videos"), file: Boolean(demo_download || media("assets").length) };
}

export const accountContext = cache(async () => {
  const client = await serverSupabase();
  if (!client) return { client, user: null };
  const { data, error } = await client.auth.getUser();
  return { client, user: error ? null : data.user };
});

export const getResources = cache(async (): Promise<Resource[]> => {
  const { client } = await accountContext();
  if (!client) return [];
  const result: Resource[] = [];
  for (let offset = 0;; offset += 100) {
    const { data, error } = await client.from("resources").select(resourceFields).eq("status", "published")
      .order("published_at", { ascending: false }).order("id").range(offset, offset + 99);
    if (error) throw new Error("Could not load resources.", { cause: error });
    result.push(...(data as unknown as ResourceRow[]).map(resourceFrom));
    if (data.length < 100) return result;
  }
});

export const getResource = cache(async (slug: string): Promise<Resource | null> => {
  const { client } = await accountContext();
  if (!client || !/^[a-z0-9][a-z0-9-]{2,110}$/.test(slug)) return null;
  const { data, error } = await client.from("resources").select(resourceFields).eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) throw new Error("Could not load resource.", { cause: error });
  return data ? resourceFrom(data as unknown as ResourceRow) : null;
});

export const getCreators = cache(async () => {
  const { client } = await accountContext();
  if (!client) return [];
  const result: Creator[] = [];
  for (let offset = 0;; offset += 100) {
    const { data, error } = await client.from("creators").select(creatorFields).order("followers", { ascending: false })
      .order("id").range(offset, offset + 99);
    if (error) throw new Error("Could not load creators.", { cause: error });
    result.push(...data.map(creatorFrom));
    if (data.length < 100) return result;
  }
});

export async function getLibrary(): Promise<Library> {
  const { client, user } = await accountContext();
  const library: Library = { liked: [], saved: [], following: [] };
  if (!client || !user) return library;

  await Promise.all(([
    ["liked", "resource_likes", "resource_id"],
    ["saved", "resource_bookmarks", "resource_id"],
    ["following", "creator_follows", "creator_id"],
  ] as const).map(async ([key, table, column]) => {
    for (let offset = 0;; offset += 100) {
      const { data, error } = await client.from(table).select("*").order(column).range(offset, offset + 99);
      if (error) throw new Error("Could not load your library.", { cause: error });
      library[key].push(...data.map((row) => row[column] as string));
      if (data.length < 100) return;
    }
  }));
  return library;
}

export async function getComments(resource: string): Promise<Comment[]> {
  const { client, user } = await accountContext();
  if (!client) return [];
  const result: Comment[] = [];
  for (let offset = 0;; offset += 100) {
    const { data, error } = await client.from("resource_comments").select("id,user_id,body,creators!resource_comments_user_id_fkey!inner(username,name)")
      .eq("resource_id", resource).order("created_at").order("id").range(offset, offset + 99);
    if (error) throw new Error("Could not load comments.", { cause: error });
    const rows = data as unknown as { id: string; user_id: string; body: string; creators: { username: string; name: string } }[];
    result.push(...rows.map((row) => ({ id: row.id, author: row.creators.name, username: row.creators.username, text: row.body, own: row.user_id === user?.id })));
    if (data.length < 100) return result;
  }
}
