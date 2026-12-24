"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowRight, Bookmark, ChevronDown, Menu, Moon, Search, Sun, Upload, UserRound, X } from "lucide-react";
import { categoryFor, categories } from "@/lib/categories";
import { resources } from "@/lib/mock-data";
import { Brand } from "@/components/ui/brand";
import { Dialog } from "@/components/ui/dialog";
import { useLibrary } from "@/components/ui/library-provider";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, username, setUsername } = useLibrary();
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [dialog, setDialog] = useState<"search" | "account" | null>(null);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    const handleKeys = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDialog("search");
      }
      if (event.key === "Escape") {
        setCategoryOpen(false);
        setMobile(false);
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, []);

  function closeMenus() {
    setCategoryOpen(false);
    setMobile(false);
    setDialog(null);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    closeMenus();
    router.push("/explore" + (query.trim() ? "?q=" + encodeURIComponent(query.trim()) : ""));
  }

  const suggestions = query.trim()
    ? resources.filter((item) => [item.title, categoryFor(item.category).label, ...item.tags].join(" ").toLowerCase().includes(query.trim().toLowerCase())).slice(0, 5)
    : resources.slice(0, 4);

  const navLinks = <>
    <Link href="/explore" aria-current={pathname === "/" || pathname === "/explore" ? "page" : undefined} onClick={closeMenus}>Explore</Link>
    <button className="nav-categories" aria-expanded={categoryOpen} aria-controls="nav-category-list" onClick={() => setCategoryOpen(!categoryOpen)}>Categories <ChevronDown size={13} /></button>
    <Link href="/creators" aria-current={pathname.startsWith("/creators") ? "page" : undefined} onClick={closeMenus}>Creators</Link>
    <Link href="/community" aria-current={pathname === "/community" ? "page" : undefined} onClick={closeMenus}>Community</Link>
  </>;

  return <header className="site-header">
    <div className="wrap nav-row">
      <Brand />
      <nav className="nav-links" aria-label="Main navigation">{navLinks}</nav>
      <div className="nav-actions">
        <button className="icon-button" aria-label="Search resources" onClick={() => setDialog("search")}><Search size={17} /></button>
        <button className="icon-button" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={toggleTheme}>{theme === "dark" ? <Moon size={16} /> : <Sun size={17} />}</button>
        <span className="nav-divider" aria-hidden="true" />
        <button className="account-button" onClick={() => setDialog("account")}>{username ? <><UserRound size={15} /><span>{username}</span></> : "Sign in"}</button>
        <Link href="/upload" className="button primary nav-upload" onClick={closeMenus}><Upload size={15} /> Upload</Link>
        <button className="icon-button mobile-toggle" aria-label={mobile ? "Close navigation" : "Open navigation"} aria-expanded={mobile} onClick={() => { setMobile(!mobile); setCategoryOpen(false); }}>{mobile ? <X size={19} /> : <Menu size={20} />}</button>
      </div>
      {mobile && <nav className="mobile-nav" aria-label="Mobile navigation">{navLinks}<button onClick={() => { closeMenus(); setDialog("account"); }}>{username || "Sign in"}</button><Link href="/upload" onClick={closeMenus}>Upload</Link></nav>}
      {categoryOpen && <>
        <button type="button" className="menu-backdrop" onClick={closeMenus} aria-label="Close categories" tabIndex={-1} />
        <div className={"category-menu" + (mobile ? " mobile-category-menu" : "")} id="nav-category-list">
          {categories.map(({ id, label, icon: Icon }) => <Link key={id} href={"/explore" + (id === "all" ? "" : "?category=" + id)} onClick={closeMenus}><Icon size={15} /> {label}</Link>)}
        </div>
      </>}
    </div>
    <Dialog title="Search RoStack" open={dialog === "search"} close={() => setDialog(null)}>
      <form className="dialog-search" onSubmit={submitSearch}>
        <Search size={18} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search resources, designs, animations..." aria-label="Search the library" />
        <button className="button primary" type="submit" aria-label="Submit search"><ArrowRight size={16} /></button>
      </form>
      <ul className="search-suggestions">
        {suggestions.map((item) => <li key={item.slug}><Link onClick={closeMenus} href={"/resource/" + item.slug}>
          <span>{item.title}<small>{categoryFor(item.category).label}</small></span><ArrowDownRight size={16} />
        </Link></li>)}
        {!suggestions.length && <li className="muted py-3 text-sm">No matching resources.</li>}
      </ul>
    </Dialog>
    <Dialog title={username ? "Your profile" : "Sign in to RoStack"} open={dialog === "account"} close={() => setDialog(null)}>
      {username ? <div className="account-panel">
        <p>Signed in locally as <strong>{username}</strong>.</p>
        <Link href="/explore?saved=1" onClick={closeMenus} className="button"><Bookmark size={15} /> Saved resources</Link>
        <button className="button" onClick={() => { setUsername(""); setName(""); closeMenus(); }}>Sign out</button>
      </div> : <form className="account-panel" onSubmit={(event) => { event.preventDefault(); if (name.trim().length >= 2) { setUsername(name.trim()); closeMenus(); } }}>
        <p>Choose a display name for this demo. Your profile and activity stay in this browser.</p>
        <label className="field">Display name<input required autoFocus minLength={2} maxLength={24} placeholder="Your display name" value={name} onChange={(event) => setName(event.target.value)} /></label>
        <button className="button primary" type="submit" disabled={name.trim().length < 2}>Continue</button>
      </form>}
    </Dialog>
  </header>;
}
