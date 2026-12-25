"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { setSocial } from "@/app/library-actions";
import type { Collection, Library } from "@/lib/catalog-types";

type Theme = "dark" | "light";
type LibraryContext = Library & {
  userId: string | null;
  theme: Theme;
  toggle: (collection: Collection, id: string) => void;
  toggleTheme: () => void;
};
const Context = createContext<LibraryContext | null>(null);

export function LibraryProvider({ children, initial, userId }: { children: ReactNode; initial: Library; userId: string | null }) {
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>("dark");
  const [status, setStatus] = useState("");
  const pending = useRef(new Set<string>());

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

  async function toggle(collection: Collection, id: string) {
    if (!userId) {
      router.push("/auth/login");
      return;
    }
    const key = collection + ":" + id;
    if (pending.current.has(key)) return;
    pending.current.add(key);
    setStatus("");
    try {
      const error = await setSocial(collection, id, !initial[collection].includes(id));
      if (error) setStatus(error);
      else router.refresh();
    } catch {
      setStatus("Could not update your library. Try again.");
    } finally {
      pending.current.delete(key);
    }
  }

  return <Context.Provider value={{ ...initial, userId, theme, toggle, toggleTheme }}>
    {status && <div className="wrap field-error" role="alert">{status} <button type="button" onClick={() => setStatus("")}>Dismiss</button></div>}
    {children}
  </Context.Provider>;
}

export function useLibrary() {
  const context = useContext(Context);
  if (!context) throw new Error("LibraryProvider required");
  return context;
}
