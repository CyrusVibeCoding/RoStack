"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark, BookOpen, Search, Upload } from "lucide-react";
import { FloatingInput } from "@/components/ui/floating-input";
import { ResourceGrid } from "@/components/resource/resource-card";
import { useLibrary } from "@/components/ui/library-provider";
import type { Resource } from "@/lib/catalog-types";
import { categoryFor, skillCategories } from "@/lib/categories";

export function SkillLibrary({ items, query, category, bookmarked }: {
  items: Resource[]; query: string; category: string; bookmarked: boolean;
}) {
  const [q, setQ] = useState(query);
  const [selected, select] = useState(skillCategories.some(c => c.id === category) ? category : "all");
  const [savedOnly, showSaved] = useState(bookmarked);
  const [limit, setLimit] = useState(24);
  const { saved } = useLibrary();
  const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = items.filter(item => {
    const searchable = [item.title, item.description, item.creator.name, item.creator.id, categoryFor(item.category).label,
      ...(item.skill_info?.agents ?? []), ...item.tags, item.assetName].join(" ").toLowerCase();
    return (selected === "all" || selected === item.category) && terms.every(term => searchable.includes(term))
      && (!savedOnly || saved.includes(item.id));
  });
  function reset() { setQ(""); select("all"); showSaved(false); setLimit(24); }

  return <>
    <section className="hero skills-hero"><div className="wrap">
      <div className="hero-copy"><h1>Give your AI new skills.</h1><p className="hero-description">Discover community-built skills, instructions and knowledge vaults for AI-powered Roblox development.</p></div>
      <form role="search" className="hero-search" onSubmit={event => { event.preventDefault(); document.getElementById("skill-results")?.focus(); }}>
        <FloatingInput label="Search skills" name="q" icon={<Search />} value={q} onChange={value => { setQ(value); setLimit(24); }} />
      </form>
      <div className="categories-track" aria-label="Skill categories"><div className="category-pills">
        {skillCategories.map(({ id, label, icon: Icon }) => <button key={id} className="category-pill" aria-pressed={selected === id}
          onClick={() => { select(id); setLimit(24); }}><Icon size={14} />{label}</button>)}
      </div></div>
    </div></section>
    <section className="wrap results-section" id="skill-results" tabIndex={-1} aria-label="Skills library">
      <div className="results-heading"><div className="result-count" role="status"><strong>{results.length}</strong> {results.length === 1 ? "skill" : "skills"}</div>
        <div className="skill-actions"><button className="filter-toggle" aria-pressed={savedOnly} onClick={() => { showSaved(!savedOnly); setLimit(24); }}><Bookmark size={14} /> Saved</button>
          <Link className="button primary" href="/upload?kind=skill"><Upload size={14} /> Publish a skill</Link></div></div>
      {results.length ? <ResourceGrid items={results.slice(0,limit)} /> : <div className="empty-state"><BookOpen size={27} />
        <h2>{!items.length ? "No skills published yet." : "No matching skills."}</h2>
        <p>{!items.length ? "Share a skill, set of instructions, or knowledge vault with other Roblox developers." : savedOnly ? "Bookmark a skill to find it here, or adjust your filters." : "Try another search or category."}</p>
        {items.length > 0 && <button className="button" onClick={reset}>Clear filters</button>}
      </div>}
      {results.length > limit && <button className="button" onClick={() => setLimit(limit + 24)}>Load more skills</button>}
    </section>
  </>;
}

