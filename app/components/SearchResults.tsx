"use client";

import type { SearchResult } from "../types";

type Props = {
  results: SearchResult[];
  loading: boolean;
  total: number;
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (r: SearchResult) => void;
};

export function SearchResults({
  results,
  loading,
  total,
  page,
  totalPages,
  onPrev,
  onNext,
  onSelect,
}: Props) {
  return (
    <div className="absolute left-0 right-0 top-full mt-1 z-10 bg-(--color-bg-elev) border border-(--color-border) rounded-md shadow-xl max-h-[60vh] flex flex-col">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-(--color-border)/60 text-[11px] text-(--color-text-dim)">
        <span>
          {loading
            ? "Searching…"
            : total === 0
              ? "No matches"
              : `${total} match${total === 1 ? "" : "es"}`}
        </span>
        {total > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={page === 0}
              className="px-2 py-0.5 rounded hover:bg-(--color-bg-chat) disabled:opacity-30 disabled:hover:bg-transparent"
            >
              ‹ Prev
            </button>
            <span>
              {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              onClick={onNext}
              disabled={page >= totalPages - 1}
              className="px-2 py-0.5 rounded hover:bg-(--color-bg-chat) disabled:opacity-30 disabled:hover:bg-transparent"
            >
              Next ›
            </button>
          </div>
        )}
      </div>
      <ul className="overflow-y-auto scroll-thin">
        {results.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onSelect(r)}
              className="w-full text-left px-3 py-2 hover:bg-(--color-bg-chat) border-b border-(--color-border)/60 last:border-b-0"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium truncate">
                  {r.title || r.username || `#${r.conv_id}`}
                  {r.sender ? <span className="text-(--color-text-dim)"> · {r.sender}</span> : null}
                </span>
                <span className="text-[10px] text-(--color-text-dim) shrink-0">
                  {new Date(r.ts_ms).toLocaleDateString()}
                </span>
              </div>
              <div
                className="text-xs text-(--color-text-dim) line-clamp-2"
                // FTS5 snippet markers were sanitized server-side before being
                // swapped back to <mark>, so this html is safe to render.
                dangerouslySetInnerHTML={{ __html: r.snippet || "" }}
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
