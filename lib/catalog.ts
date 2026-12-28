import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Creator, Resource, Comment, Library } from "./catalog-types";
import { serverSupabase } from "./supabase/server";

const creatorFields = "id,username,name,bio,discipline,avatar,verified,specialties,followers,following";
const resourceFields = `id,listing_kind,skill_info,slug,title,description,category,type,difficulty,tags,prompt,credits,likes,saves,views,free,created_at,published_at,download_requests,creators!resources_creator_id_fkey!inner(${creatorFields}),resource_files!resource_files_resource_id_fkey(id,kind,position,original_name)` as const;

type CreatorRow = Omit<Creator, "uuid" | "id"> & { id: string; username: string };
type ResourceRow = Omit<Resource, "creator" | "uploaded" | "published" | "image" | "images" | "videos" | "file"> & {
  creators: CreatorRow;
  published_at: string;
  created_at: string;
  resource_files: { id: string; kind: string; position: number; original_name: string }[];
};

function creatorFrom(row: CreatorRow): Creator {
  return { uuid: row.id, id: row.username, name: row.name, bio: row.bio, discipline: row.discipline,
    avatar: row.avatar, specialties: row.specialties, verified: row.verified, followers: row.followers, following: row.following };
}

function resourceFrom({ creators, resource_files, created_at, published_at, ...row }: ResourceRow): Resource {
  const media = (kind: string) => resource_files.filter((file) => file.kind === kind)
    .sort((a, b) => a.position - b.position).map((file) => "/api/media/" + file.id);
  const images = media("images");
  return { ...row, assetName: resource_files.find(f => f.kind === "assets")?.original_name, creator: creatorFrom(creators), uploaded: created_at, published: published_at, image: images[0], images,
    videos: media("videos"), file: resource_files.some((file) => file.kind === "assets") };
}

export const accountContext = cache(async () => {
  const client = await serverSupabase();
  if (!client) return { client, user: null };
  const { data, error } = await client.auth.getUser();
  return { client, user: error ? null : data.user };
});

function publishedResources(client: SupabaseClient) {
  return client.from("resources").select(resourceFields)
    .eq("status", "published").eq("creators.is_demo", false);
}

async function catalogClient() {
  const { client } = await accountContext();
  if (!client) throw new Error("The catalog is unavailable.");
  return client;
}

export const getResources = cache(async (creatorId?: string, kind: Resource["listing_kind"] | "both" = "resource"): Promise<Resource[]> => {
  const client = await catalogClient();
  const result: Resource[] = [];
  for (let offset = 0;; offset += 100) {
    const query = publishedResources(client);
    if (kind !== "both") query.eq("listing_kind", kind);
    if (creatorId) query.eq("creator_id", creatorId);
    const { data, error } = await query.order("published_at", { ascending: false }).order("id").range(offset, offset + 99);
    if (error) throw new Error("Could not load resources.", { cause: error });
    result.push(...(data as unknown as ResourceRow[]).map(resourceFrom));
    if (data.length < 100) return result;
  }
});

export const getResource = cache(async (slug: string): Promise<Resource | null> => {
  if (!/^[a-z0-9][a-z0-9-]{2,110}$/.test(slug)) return null;
  const { data, error } = await publishedResources(await catalogClient()).eq("slug", slug).maybeSingle();
  if (error) throw new Error("Could not load resource.", { cause: error });
  return data ? resourceFrom(data as unknown as ResourceRow) : null;
});

export async function getRecentResources(limit: number) {
  const { data, error } = await publishedResources(await catalogClient())
    .order("published_at", { ascending: false }).order("id").limit(limit);
  if (error) throw new Error("Could not load recent resources.", { cause: error });
  return (data as unknown as ResourceRow[]).map(resourceFrom);
}

export async function getRelatedResources(resource: Resource) {
  const client = await catalogClient();
  const related = (sameCategory: boolean) => {
    const query = publishedResources(client).eq("listing_kind", resource.listing_kind).neq("id", resource.id);
    return (sameCategory ? query.eq("category", resource.category) : query.neq("category", resource.category))
      .order("likes", { ascending: false }).order("published_at", { ascending: false }).order("id");
  };
  const { data, error } = await related(true).limit(5);
  if (error) throw new Error("Could not load related resources.", { cause: error });
  if (data.length === 5) return (data as unknown as ResourceRow[]).map(resourceFrom);
  const more = await related(false).limit(5 - data.length);
  if (more.error) throw new Error("Could not load related resources.", { cause: more.error });
  return ([...data, ...more.data] as unknown as ResourceRow[]).map(resourceFrom);
}

export const creatorPageSize = 24;

export async function getCreators(search: string, page: number) {
  const client = await catalogClient();
  const query = client.from("creators").select(creatorFields, { count: "exact" })
    .eq("is_demo", false).order("followers", { ascending: false }).order("id");
  for (const term of search.trim().split(/\s+/).filter(Boolean)) {
    const escaped = term.replace(/^@(?=\w)/, "").replace(/[\\%_*]/g, "\\$&").replace(/["\\]/g, "\\$&");
    const pattern = '"%' + escaped + '%"';
    query.or(["username", "name", "discipline", "specialties"].map(field => field + ".ilike." + pattern).join(","));
  }
  const offset = (page - 1) * creatorPageSize;
  const { data, count, error, status } = await query.range(offset, offset + creatorPageSize - 1);
  if (status === 416 && page > 1) return { creators: [], count: null };
  if (error) throw new Error("Could not load creators.", { cause: error });
  if (!data.length) return { creators: [], count: count ?? 0 };

  const counts = await client.rpc("rostack_published_counts", { creator_ids: data.map(row => row.id) });
  if (counts.error) throw new Error("Could not load creator resource counts.", { cause: counts.error });
  const resources = new Map<string, number>(counts.data.map((row: { creator_id: string; resource_count: number }) =>
    [row.creator_id, row.resource_count]));
  return {
    creators: data.map(row => ({ ...creatorFrom(row), resources: resources.get(row.id) ?? 0 })),
    count: count ?? data.length,
  };
}

export const getCreator = cache(async (id: string, by: "username" | "id" = "username") => {
  if (by === "username" && !/^[a-z0-9_]{3,24}$/.test(id)) return null;
  const { data, error } = await (await catalogClient()).from("creators")
    .select(`${creatorFields},member_since,social_links`).eq("is_demo", false).eq(by, id).maybeSingle();
  if (error) throw new Error("Could not load creator.", { cause: error });
  if (!data) return null;
  const { member_since, social_links, specialties } = data;
  return { creator: creatorFrom(data), details: { member_since, specialties, social_links } };
});

export const getLibrary = cache(async (): Promise<Library> => {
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
});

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
