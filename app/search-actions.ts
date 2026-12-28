"use server";

import { accountContext, getResources } from "@/lib/catalog";

export async function getSearchSuggestions() {
  const { client, user } = await accountContext();
  if (!client || !user) return [];
  if (user.app_metadata.beta_access !== true && (await client.rpc("rostack_is_admin")).data !== true) return [];

  return (await getResources()).map(({ slug, title, category, tags }) => ({ slug, title, category, tags }));
}
