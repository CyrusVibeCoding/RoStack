import { storageAdmin } from "./supabase/admin";

export async function clearRetiredFiles(actor: string) {
  try {
    const admin = storageAdmin();
    const { data, error } = await admin.rpc("rostack_retired_files", { actor, removed: [] });
    if (error) throw error;
    const files = data as { path: string; kind: string }[];
    const removed: string[] = [];
    for (const kind of ["assets","images","videos"]) {
      const paths = files.filter(f => f.kind === kind && f.path.startsWith(actor + "/")).map(f => f.path);
      if (paths.length && !(await admin.storage.from("rostack-" + kind).remove(paths)).error) removed.push(...paths);
    }
    if (removed.length) await admin.rpc("rostack_retired_files", { actor, removed });
  } catch { console.error("RoStack storage cleanup deferred."); }
}

