import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { searchCourses, searchLessons, searchModules, type SearchResult } from "../services/search.service";
import { useTypewriterText } from "../hooks/useTypewriterText";

interface GlobalSearchBarProps {
  placeholder?: string;
  shortcutLabel?: string;
}

export default function GlobalSearchBar({
  placeholder = "Search courses…",
  shortcutLabel,
}: GlobalSearchBarProps) {
  const navigate = useNavigate();
  const animatedPlaceholder = useTypewriterText([
    placeholder,
    "Search lessons, topics, and instructors…",
  ]);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestVersion = useRef(0);

  useEffect(() => {
    if (!shortcutLabel) return;
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, [shortcutLabel]);

  useEffect(() => {
    const text = query.trim();
    const version = ++requestVersion.current;
    if (text.length < 2) {
      const timer = window.setTimeout(() => { setSuggestions([]); setLoading(false); }, 0);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => {
      setLoading(true);
      void Promise.allSettled([
        searchCourses({ q: text, limit: 4, sort: "newest" }),
        searchModules({ q: text, limit: 3 }),
        searchLessons({ q: text, limit: 3 }),
      ]).then((responses) => {
          if (version !== requestVersion.current) return;
          const results: SearchResult[] = [];
          for (const response of responses) {
            if (response.status === "fulfilled") results.push(...response.value.results);
          }
          setSuggestions(results.slice(0, 7)); setOpen(true); setActiveIndex(-1);
        })
        .finally(() => { if (version === requestVersion.current) setLoading(false); });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const submit = (value = query) => {
    const text = value.trim();
    if (text.length < 2) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(text)}`);
  };
  const choose = (result: SearchResult) => {
    setQuery(result.title); setOpen(false);
    navigate(`/search?q=${encodeURIComponent(result.title)}`);
  };

  return <div className="relative w-full max-w-md">
    <form role="search" onSubmit={(event) => { event.preventDefault(); submit(); }} className="relative">
      <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/>
      <label htmlFor="global-search" className="sr-only">Search courses</label>
      <input ref={inputRef} id="global-search" role="combobox" aria-autocomplete="list" aria-expanded={open && suggestions.length > 0} aria-controls="global-search-suggestions" aria-activedescendant={activeIndex >= 0 ? `global-search-option-${activeIndex}` : undefined} value={query} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} onFocus={() => { if (suggestions.length) setOpen(true); }} onKeyDown={(event) => {
        if (event.key === "Escape") { setOpen(false); setActiveIndex(-1); }
        if (event.key === "ArrowDown" && suggestions.length) { event.preventDefault(); setActiveIndex((index) => (index + 1) % suggestions.length); setOpen(true); }
        if (event.key === "ArrowUp" && suggestions.length) { event.preventDefault(); setActiveIndex((index) => index <= 0 ? suggestions.length - 1 : index - 1); setOpen(true); }
        if (event.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) { event.preventDefault(); choose(suggestions[activeIndex]); }
      }} placeholder={animatedPlaceholder} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-xs outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100 sm:py-2.5 sm:text-sm"/>
      {loading ? <LoaderCircle size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-indigo-500"/> : query ? <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); setSuggestions([]); setOpen(false); }} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200"><X size={15}/></button> : shortcutLabel && <kbd title="Focus search with Command or Control K" className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-400 sm:inline-flex">{shortcutLabel}</kbd>}
    </form>
    {open && query.trim().length >= 2 && <>
      <button type="button" tabIndex={-1} aria-label="Close search suggestions" onClick={() => setOpen(false)} className="fixed inset-0 z-40 cursor-default"/>
      <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {suggestions.length ? <ul id="global-search-suggestions" role="listbox" aria-label="Search suggestions" className="max-h-80 overflow-y-auto p-1.5">{suggestions.map((result, index) => <li key={`${result.type}-${result._id}`} id={`global-search-option-${index}`} role="option" aria-selected={activeIndex === index}><button type="button" onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(result)} className={`w-full rounded-xl px-3 py-2.5 text-left ${activeIndex === index ? "bg-indigo-50" : "hover:bg-slate-50"}`}><span className="block truncate text-sm font-semibold text-slate-900">{result.title}</span><span className="mt-0.5 block truncate text-xs capitalize text-slate-500">{result.type}{result.type === "course" ? ` · ${result.category} · ${result.instructor?.name || ""}` : result.course?.title ? ` · ${result.course.title}` : ""}</span></button></li>)}</ul> : <p className="px-4 py-4 text-sm text-slate-500">{loading ? "Searching…" : "No matching resources."}</p>}
        <button type="button" onClick={() => submit()} className="w-full border-t border-slate-100 px-4 py-3 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50">See all results for “{query.trim()}”</button>
      </div>
    </>}
  </div>;
}
