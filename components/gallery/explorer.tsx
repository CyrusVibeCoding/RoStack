"use client";

import { FloatingInput } from "@/components/ui/floating-input";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, Bookmark, ChevronDown, PackageOpen, Search, Sparkles, X } from "lucide-react";
import { IconWall } from "@/components/gallery/icon-wall";
import { ResourceGrid } from "@/components/resource/resource-card";
import { useLibrary } from "@/components/ui/library-provider";
import { categories, categoryFor, difficulties, resourceTypes } from "@/lib/categories";
import type { Resource } from "@/lib/catalog-types";

const sorting = [
  { value: "recent", label: "Most recent" },
  { value: "popular", label: "Most liked" },
  { value: "saved", label: "Most saved" },
];

function SelectFilter({ label, value, options, change, emphasized = false }: {
  label: string; value: string; options: { label: string; value: string }[]; change: (value: string) => void; emphasized?: boolean;
}) {
  return <label className={"select-filter" + (emphasized || value ? " emphasized" : "")}>
    <span className="sr-only">{label}</span>
    <select aria-label={label} value={value} onChange={(event) => change(event.target.value)}>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    <ChevronDown size={13} aria-hidden="true" />
  </label>;
}

function FilterToggle({ active, change, children }: { active: boolean; change: () => void; children: ReactNode }) {
  return <button type="button" className="filter-toggle" aria-pressed={active} onClick={change}>{children}</button>;
}

export function Explorer({ embedded = false, home = false, query = "", category = "all", sort = "recent", saved = false, promptOnly = false, resources, icons = [] }: {
  embedded?: boolean; home?: boolean; query?: string; category?: string; sort?: string; saved?: boolean; promptOnly?: boolean; resources: Resource[]; icons?: string[];
}) {
  const activeCategory = categories.find(option => option.id === category)?.id ?? "all";
  const activeSort = sorting.find((option) => option.value === sort)?.value ?? "recent";
  const filterKey = JSON.stringify([query, activeCategory, activeSort, saved, promptOnly]);
  return <ExplorerView embedded={embedded} key={filterKey} icons={icons} resources={resources} home={home} initialCategory={activeCategory}
    initialPrompt={promptOnly} initialQuery={query} initialSaved={saved} initialSort={activeSort} />;
}

function ExplorerView({ embedded, home, initialCategory, initialQuery, initialPrompt, initialSaved, initialSort, resources, icons }: {
  embedded: boolean; resources: Resource[]; icons: string[]; home: boolean; initialCategory: string; initialQuery: string; initialPrompt: boolean; initialSaved: boolean; initialSort: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(initialSort);
  const [type, setType] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [access, setAccess] = useState("");
  const [verified, setVerified] = useState(false);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [savedOnly, setSavedOnly] = useState(initialSaved);
  const { saved } = useLibrary();
  const reducedMotion = useReducedMotion();

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = resources.filter((item) => {
    const creator = item.creator;
    const text = [item.title, item.description, categoryFor(item.category).label, item.type, creator.name, "@" + creator.id, ...item.tags].join(" ").toLowerCase();
    return terms.every((term) => text.includes(term))
      && (category === "all" || item.category === category)
      && (!type || item.type === type)
      && (!difficulty || item.difficulty === difficulty)
      && (!verified || creator?.verified)
      && (!prompt || Boolean(item.prompt))
      && (!savedOnly || saved.includes(item.id))
      && (!access || (access === "free" ? item.free : Boolean(item.file)));
  });

  if (sort === "popular") filtered.sort((a, b) => b.likes - a.likes);
  if (sort === "saved") filtered.sort((a, b) => b.saves - a.saves);
  const hasFilter = Boolean(terms.length || category !== "all" || type || difficulty || access || verified || prompt || savedOnly);
  const pageSize = embedded ? 8 : home ? 10 : 24;
  const filters = JSON.stringify([query, category, sort, type, difficulty, access, verified, prompt, savedOnly]);
  const [pagination, setPagination] = useState({ filters, limit: pageSize });
  const limit = pagination.filters === filters ? pagination.limit : pageSize;
  const visible = filtered.slice(0, limit);
  const catalogEmpty = !resources.length;
  const savedCount = savedOnly ? resources.filter(item => saved.includes(item.id)).length : 0;

  function reset() {
    setQuery(""); setCategory("all"); setSort("recent"); setType(""); setDifficulty(""); setAccess("");
    setVerified(false); setPrompt(false); setSavedOnly(false);
    setPagination({ filters: "", limit: pageSize });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    document.getElementById("resource-results")?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth" });
  }

  return <>
    <section className={embedded ? "profile-search" : "hero"}>
      {!embedded && <IconWall icons={icons} />}
      <div className="wrap">
        {!embedded && <motion.div className="hero-copy" initial={reducedMotion ? false : { y: 6 }} animate={{ y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
          <p className="eyebrow">THE ROBLOX DEVELOPER RESOURCE LIBRARY</p>
          <h1>{home ? "Everything you need to build better." : "Explore resources"}</h1>
          <p className="hero-description">Discover high-quality Roblox development resources, visual inspiration and tools shared by creators.</p>
        </motion.div>}
        <form className="hero-search" role="search" onSubmit={submit}>
          <FloatingInput name="q" label="Search resources" value={query} onChange={setQuery} icon={<button className="search-trigger" type="submit" aria-label="Submit resource search"><Search /></button>}
            action={query ? <button className="float-action" type="button" aria-label="Clear search" onClick={() => setQuery("")}><X /></button>
              : <kbd aria-hidden="true"><span>Ctrl</span><span>K</span></kbd>} />
        </form>
        <div className="categories-track" aria-label="Resource categories">
          <div className="category-pills">
            {categories.map(({ id, label, icon: Icon }) => <button key={id} type="button" className="category-pill" aria-pressed={category === id} onClick={() => setCategory(id)}>
              <Icon size={14} strokeWidth={1.75} /> {label}
            </button>)}
          </div>
        </div>
      </div>
    </section>
    <section className="wrap results-section" id="resource-results" aria-label="Resource gallery">
      <div className="filter-toolbar" aria-label="Filter resources">
        <SelectFilter label="Sort resources" value={sort} options={sorting} change={setSort} emphasized />
        <span className="toolbar-divider" aria-hidden="true" />
        <FilterToggle active={verified} change={() => setVerified(!verified)}><BadgeCheck size={15} /> Verified creators</FilterToggle>
        <SelectFilter label="Resource type" value={type} options={[{ label: "Resource type", value: "" }, ...resourceTypes.map((value) => ({ label: value, value }))]} change={setType} />
        <SelectFilter label="Difficulty" value={difficulty} options={[{ label: "Difficulty", value: "" }, ...difficulties.map((value) => ({ label: value, value }))]} change={setDifficulty} />
        <SelectFilter label="Free or downloadable" value={access} options={[{ label: "Free / downloadable", value: "" }, { label: "Free resources", value: "free" }, { label: "Downloadable", value: "download" }]} change={setAccess} />
        <FilterToggle active={prompt} change={() => setPrompt(!prompt)}><Sparkles size={14} /> Includes AI Recreation Prompt</FilterToggle>
      </div>
      <div className="results-heading">
        <div className="result-count" aria-live="polite"><strong>{filtered.length}</strong> {filtered.length === 1 ? "resource" : "resources"}{hasFilter && <button type="button" onClick={reset} className="clear-filters">Clear filters <X size={12} /></button>}</div>
        <FilterToggle active={savedOnly} change={() => setSavedOnly(!savedOnly)}><Bookmark size={14} /> Saved{savedOnly && <span>{savedCount}</span>}</FilterToggle>
      </div>
      {visible.length ? <ResourceGrid items={visible} eager /> : <div className="empty-state">
        {catalogEmpty ? <PackageOpen size={27} aria-hidden="true" /> : savedOnly ? <Bookmark size={27} aria-hidden="true" /> : <Search size={27} aria-hidden="true" />}
        <h2>{catalogEmpty ? "Nothing here just yet." : savedOnly && !savedCount ? "Your saved resources will appear here." : "No resources found."}</h2>
        <p>{catalogEmpty ? "Be one of the first creators to share something." : savedOnly && !savedCount ? "Bookmark resources to come back to them later." : "Try another search or update your filters."}</p>
        {catalogEmpty ? !embedded && <Link className="button primary" href="/upload">Upload a resource</Link>
          : <button className="button" type="button" onClick={reset}>Browse all resources</button>}
      </div>}
      {visible.length < filtered.length && <div className="load-more"><button className="button" type="button" onClick={() => setPagination({ filters, limit: limit + pageSize })}>Show more resources <ChevronDown size={15} /></button></div>}
    </section>
  </>;
}
