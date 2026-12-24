"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type Theme = "dark" | "light";
type Collection = "saved" | "liked" | "following";
type Comment = { id: string; author: string; text: string };
type Library = Record<Collection, string[]> & {
  theme: Theme;
  username: string;
  comments: Record<string, Comment[]>;
};
type LibraryContext = Library & {
  toggle: (collection: Collection, id: string) => void;
  toggleTheme: () => void;
  setUsername: (name: string) => void;
  addComment: (slug: string, text: string) => void;
};

const defaults: Library = { saved: [], liked: [], following: [], theme: "dark", username: "", comments: {} };
const storageKey = "rostack-library-v1";
const Context = createContext<LibraryContext | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState(defaults);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) setLibrary({ ...defaults, ...JSON.parse(stored) });
    } catch {
      // The library remains usable with in-memory state.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = library.theme;
    try {
      localStorage.setItem(storageKey, JSON.stringify(library));
    } catch {
      // Storage can be unavailable in private browsing.
    }
  }, [ready, library]);

  const toggle = useCallback((collection: Collection, id: string) => setLibrary((current) => ({
    ...current,
    [collection]: current[collection].includes(id)
      ? current[collection].filter((item) => item !== id)
      : [...current[collection], id],
  })), []);

  function addComment(slug: string, text: string) {
    const id = crypto.randomUUID();
    setLibrary((current) => ({
      ...current,
      comments: {
        ...current.comments,
        [slug]: [...(current.comments[slug] ?? []), { id, text, author: current.username || "Guest developer" }],
      },
    }));
  }

  return <Context.Provider value={{
    ...library, toggle, addComment,
    toggleTheme: () => setLibrary((current) => ({ ...current, theme: current.theme === "dark" ? "light" : "dark" })),
    setUsername: (username) => setLibrary((current) => ({ ...current, username })),
  }}>{children}</Context.Provider>;
}

export function useLibrary() {
  const context = useContext(Context);
  if (!context) throw new Error("LibraryProvider is required");
  return context;
}
