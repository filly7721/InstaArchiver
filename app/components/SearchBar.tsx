"use client";

import { useEffect, useRef, useState } from "react";
import type { SearchResult } from "../types";
import { SearchResults } from "./SearchResults";

type Props = {
  scopeConvId: number | null;
  onJump: (r: SearchResult) => void;
};

type Sort = "rank" | "desc" | "asc";
const PAGE_SIZE = 20;

export function SearchBar({ scopeConvId, onJump }: Props) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("rank");
  const [page, setPage] = useState(0);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Reset to page 0 when the query, scope, or sort changes.
  useEffect(() => {
    setPage(0);
  }, [query, scopeConvId, sort]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const url = new URL("/api/search", window.location.origin);
        url.searchParams.set("q", q);
        url.searchParams.set("sort", sort);
        url.searchParams.set("limit", String(PAGE_SIZE));
        url.searchParams.set("offset", String(page * PAGE_SIZE));
        if (scopeConvId != null) url.searchParams.set("conv", String(scopeConvId));
        const res = await fetch(url, { signal: ctrl.signal });
        const data: { results: SearchResult[]; total: number } = await res.json();
        setResults(data.results ?? []);
        setTotal(data.total ?? 0);
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setResults([]);
          setTotal(0);
        }
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [query, scopeConvId, sort, page]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div ref={wrapRef} className="relative flex items-center gap-2">
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={
          scopeConvId != null ? "Search in this conversation…" : "Search all conversations…"
        }
        className="flex-1 bg-(--color-bg-elev) border border-(--color-border) rounded-md px-3 py-1.5 text-sm placeholder:text-(--color-text-dim) focus:outline-none focus:border-(--color-accent)"
      />
      <select
        value={sort}
        onChange={(e) => setSort(e.target.value as Sort)}
        className="bg-(--color-bg-elev) border border-(--color-border) rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-(--color-accent)"
        title="Sort search results"
      >
        <option value="rank">Best match</option>
        <option value="desc">Newest</option>
        <option value="asc">Oldest</option>
      </select>
      {open && query.trim() && (
        <SearchResults
          results={results}
          loading={loading}
          total={total}
          page={page}
          totalPages={totalPages}
          onPrev={() => setPage((p) => Math.max(0, p - 1))}
          onNext={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          onSelect={(r) => {
            onJump(r);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
