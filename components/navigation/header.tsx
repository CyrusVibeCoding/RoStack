"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowRight, Bell, ChevronDown, Menu, Moon, Search, Sun, X } from "lucide-react";
import { categoryFor, categories } from "@/lib/categories";
import type { Resource } from "@/lib/catalog-types";
import { Brand } from "@/components/ui/brand";
import { Dialog } from "@/components/ui/dialog";
import { DiscordIcon, discordInvite } from "@/components/ui/discord";
import { useLibrary } from "@/components/ui/library-provider";

export function Header({ authenticated = false, resources }: { authenticated?: boolean; resources: Pick<Resource, "slug" | "title" | "category" | "tags">[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useLibrary();
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [dialog, setDialog] = useState<"search" | "notifications" | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const breakpoint = window.matchMedia("(max-width: 880px)");
    function resetMenus() { setMobile(false); setCategoryOpen(false); }
    breakpoint.addEventListener("change", resetMenus);
    const handleKeys = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDialog("search");
      }
      if (event.key === "Escape") {
        if (categoryOpen || mobile) document.querySelector<HTMLButtonElement>(mobile ? ".mobile-toggle" : ".nav-categories")?.focus();
        setCategoryOpen(false);
        setMobile(false);
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => {
      breakpoint.removeEventListener("change", resetMenus);
      window.removeEventListener("keydown", handleKeys);
    };
  }, [mobile, categoryOpen]);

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

  const categoryList = categoryOpen && <div className="category-menu" id="nav-category-list">
    {categories.map(({ id, label, icon: Icon }) => <Link key={id} href={"/explore" + (id === "all" ? "" : "?category=" + id)} onClick={closeMenus}><Icon size={15} /> {label}</Link>)}
  </div>;
  const navLinks = (compact: boolean) => <>
    <Link href="/explore" aria-current={pathname === "/explore" ? "page" : undefined} onClick={closeMenus}>Explore</Link>
    <button className="nav-categories" aria-expanded={categoryOpen} aria-controls={categoryOpen ? "nav-category-list" : undefined} onClick={() => setCategoryOpen(!categoryOpen)}>Categories <ChevronDown size={13} /></button>
    {compact === mobile && categoryList}
    <Link href="/creators" aria-current={pathname.startsWith("/creators") ? "page" : undefined} onClick={closeMenus}>Creators</Link>
    <Link href="/community" aria-current={pathname === "/community" ? "page" : undefined} onClick={closeMenus}>Community</Link>
  </>;

  return <header className="site-header">
    <div className="wrap nav-row" onClick={event => {
      if ((event.target as Element).closest(".brand, .nav-actions > :not(.mobile-toggle)")) {
        setMobile(false);
        setCategoryOpen(false);
      }
    }} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
        setMobile(false);
        setCategoryOpen(false);
      }
    }}>
      <Brand href={authenticated ? "/home" : "/"} />
      <nav className="nav-links" aria-label="Main navigation">{navLinks(false)}</nav>
      <div className="nav-actions">
        <button className="icon-button nav-search" aria-label="Search" onClick={() => setDialog("search")}><Search size={16} /></button>
        <a className="icon-button nav-discord" href={discordInvite} target="_blank" rel="noopener noreferrer" aria-label="Join the RoStack Discord">
          <DiscordIcon size={16} />
        </a>
        <button type="button" className="icon-button" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={toggleTheme}>{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
        <button type="button" className="icon-button" aria-label="Notifications" aria-haspopup="dialog" onClick={() => setDialog("notifications")}><Bell size={16} /></button>
        <Link href={authenticated ? "/dashboard" : "/auth/login"} className="button nav-dashboard" aria-label={authenticated ? "Dashboard" : "Sign in"} aria-current={pathname === "/dashboard" ? "page" : undefined} onClick={closeMenus}>
          {authenticated && <span className="nav-dashboard-icon" aria-hidden="true">&#128081;</span>}<span className="nav-dashboard-label">{authenticated ? "Dashboard" : "Sign in"}</span>
        </Link>
        <button className="icon-button mobile-toggle" aria-controls={mobile ? "mobile-navigation" : undefined} aria-label={mobile ? "Close navigation" : "Open navigation"} aria-expanded={mobile} onClick={() => { setMobile(!mobile); setCategoryOpen(false); }}>{mobile ? <X size={19} /> : <Menu size={20} />}</button>
      </div>
      {mobile && <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">
        {navLinks(true)}
        {authenticated && <Link onClick={closeMenus} href="/account">Account</Link>}
        <a href={discordInvite} target="_blank" rel="noopener noreferrer"><DiscordIcon size={16} /> Discord</a>
        <Link href="/upload" onClick={closeMenus}>Upload</Link>
        <button type="button" onClick={() => { closeMenus(); setDialog("search"); }}><Search size={15} /> Search</button>
      </nav>}
      {(mobile || categoryOpen) && <button className="menu-backdrop" aria-label="Close menu" tabIndex={-1} onClick={closeMenus} />}
    </div>
    <Dialog title={dialog === "notifications" ? "Notifications" : "Search RoStack"} open={dialog !== null} close={() => setDialog(null)}>
      {dialog === "notifications" ? <p className="muted text-sm">No notifications to show.</p> : <>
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
      </>}
    </Dialog>
  </header>;
}
