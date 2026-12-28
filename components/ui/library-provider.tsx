"use client";

import { useRouter } from "next/navigation";
import { createContext, startTransition, useContext, useEffect, useOptimistic, useRef, useState, type ReactNode } from "react";
import { setSocial } from "@/app/library-actions";
import type { Collection, Library } from "@/lib/catalog-types";

type Theme = "dark" | "light";
type Reaction = Exclude<Collection, "following">;
type ReactionChange = { collection: Reaction; id: string; active: boolean };
const noReactionChanges: ReactionChange[] = [];
type LibraryContext = Library & {
  userId: string | null;
  theme: Theme;
  toggle: (collection: Collection, id: string) => void;
  reactionCount: (collection: Reaction, id: string, count: number) => number;
  reactionPending: (collection: Reaction, id: string) => boolean;
  toggleTheme: () => void;
};
const Context = createContext<LibraryContext | null>(null);

export function LibraryProvider({ children, initial, userId }: { children: ReactNode; initial: Library; userId: string | null }) {
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>("dark");
  const [status, setStatus] = useState("");
  const pending = useRef(new Set<string>());
  const [reactions, queueReaction] = useOptimistic(noReactionChanges, (changes, change: ReactionChange) => [...changes, change]);
  const library = { ...initial };
  for (const { collection, id, active } of reactions) {
    library[collection] = active
      ? [...library[collection].filter((entry) => entry !== id), id]
      : library[collection].filter((entry) => entry !== id);
  }

  function reactionPending(collection: Reaction, id: string) {
    return reactions.some((change) => change.collection === collection && change.id === id);
  }

  function reactionCount(collection: Reaction, id: string, count: number) {
    return Math.max(0, count + Number(library[collection].includes(id)) - Number(initial[collection].includes(id)));
  }

  useEffect(() => {
    try {
      const previous = localStorage.getItem("rostack-theme");
      const legacy = JSON.parse(localStorage.getItem("rostack-library-v1") ?? "{}").theme;
      if ((previous ?? legacy) === "light") {
        setTheme("light");
        document.documentElement.dataset.theme = "light";
      }
    } catch {
      // The theme can still be changed during this visit.
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("rostack-theme", next); } catch { /* Browser storage is optional. */ }
  }

  function toggle(collection: Collection, id: string) {
    if (!userId) {
      router.push("/auth/login");
      return;
    }
    const key = collection + ":" + id;
    if (pending.current.has(key) || (collection !== "following" && reactionPending(collection, id))) return;
    pending.current.add(key);
    setStatus("");

    const active = !library[collection].includes(id);
    if (collection === "following") {
      void persist();
    } else {
      startTransition(async () => {
        queueReaction({ collection, id, active });
        await persist();
      });
    }

    async function persist() {
      try {
        const error = await setSocial(collection, id, active);
        if (error) setStatus(error);
        else if (collection === "following") router.refresh();
      } catch {
        setStatus("Could not update your library. Try again.");
      } finally {
        pending.current.delete(key);
      }
    }
  }

  return <Context.Provider value={{ ...library, userId, theme, toggle, toggleTheme, reactionCount, reactionPending }}>
    {status && <div className="wrap field-error" role="alert">{status} <button type="button" onClick={() => setStatus("")}>Dismiss</button></div>}
    {children}
  </Context.Provider>;
}

export function useLibrary() {
  const context = useContext(Context);
  if (!context) throw new Error("LibraryProvider required");
  return context;
}
