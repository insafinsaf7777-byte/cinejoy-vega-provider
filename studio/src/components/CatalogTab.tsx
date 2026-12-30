import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import type { CatalogDef, PostItem } from "../types";
import { MediaPoster } from "./MediaPoster";

interface CatalogTabProps {
  onSelectPost: (post: PostItem) => void;
}

export function CatalogTab({ onSelectPost }: CatalogTabProps) {
  const [catalogs, setCatalogs] = useState<CatalogDef[]>([]);
  const [genres, setGenres] = useState<CatalogDef[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>("/catalog/movie/top?sort=trending");
  const [selectedLabel, setSelectedLabel] = useState<string>("Trending Movies");
  const [mode, setMode] = useState<"feeds" | "genres">("feeds");
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/catalogs")
      .then((res) => res.json())
      .then((data) => {
        setCatalogs(Array.isArray(data.catalog) ? data.catalog : []);
        setGenres(Array.isArray(data.genres) ? data.genres : []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/posts?filter=${encodeURIComponent(selectedFilter)}&page=${page}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setItems(Array.isArray(data.items) ? data.items : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load catalog");
        setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedFilter, page]);

  const selectFeed = (feed: CatalogDef) => {
    setSelectedFilter(feed.filter);
    setSelectedLabel(feed.title);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F2F4F7]">
            Live Catalog Browser
          </h2>
          <p className="text-sm text-[#9AA2B1] mt-1">
            Powered directly by compiled <span className="font-mono text-xs text-[#C5CBD6]">catalog.js</span> and{" "}
            <span className="font-mono text-xs text-[#C5CBD6]">posts.js</span>. Select any title to inspect metadata, episodes, and subtitles.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#101215] border border-white/[0.08] self-start">
          <button
            onClick={() => setMode("feeds")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === "feeds" ? "bg-[#95FF50] text-[#08090B]" : "text-[#A6AEBC] hover:text-[#F2F4F7]"
            }`}
          >
            Primary Feeds ({catalogs.length || 10})
          </button>
          <button
            onClick={() => setMode("genres")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === "genres" ? "bg-[#95FF50] text-[#08090B]" : "text-[#A6AEBC] hover:text-[#F2F4F7]"
            }`}
          >
            Genres ({genres.length || 41})
          </button>
        </div>
      </div>

      {/* Category or Genre Selector */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-white/[0.08]">
        {(mode === "feeds" ? catalogs : genres).map((feed) => {
          const active = feed.filter === selectedFilter;
          return (
            <button
              key={feed.filter}
              onClick={() => selectFeed(feed)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? "bg-[#171D13] border-[#95FF50]/60 text-[#95FF50]"
                  : "bg-[#101215] border-white/[0.08] text-[#B0B7C4] hover:border-white/25 hover:text-[#F2F4F7]"
              }`}
            >
              {feed.title}
            </button>
          );
        })}
      </div>

      {/* Status + Pagination Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-[#C5CBD6]">
          <span className="font-medium text-[#F2F4F7]">{selectedLabel}</span>
          <span className="mx-2 text-[#646C79]" aria-hidden="true">·</span>
          <span className="text-xs text-[#9AA2B1] tabular-nums">
            Page {page} · {items.length} titles loaded
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-[#101215] border border-white/[0.1] text-[#F2F4F7] hover:border-white/30 transition-colors cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={loading || items.length < 20}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-[#101215] border border-white/[0.1] text-[#F2F4F7] hover:border-white/30 transition-colors cursor-pointer disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="space-y-2 animate-pulse">
              <div className="aspect-[2/3] rounded-lg bg-[#14171C]" />
              <div className="h-3.5 w-3/4 rounded bg-[#14171C]" />
              <div className="h-3 w-1/2 rounded bg-[#14171C]" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-white/[0.08] rounded-xl bg-[#101215]">
          <Loader2 className="w-5 h-5 text-[#646C79] mb-2 hidden" />
          <p className="text-sm font-medium text-[#F2F4F7]">No titles found on this page</p>
          <p className="text-xs text-[#9AA2B1] mt-1">Try returning to page 1 or picking another category feed.</p>
          {page > 1 && (
            <button
              onClick={() => setPage(1)}
              className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-[#95FF50] text-[#08090B] cursor-pointer"
            >
              Back to Page 1
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {items.map((item) => (
            <button
              key={item.link}
              onClick={() => onSelectPost(item)}
              className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#95FF50] rounded-lg cursor-pointer"
            >
              <div className="rounded-lg overflow-hidden border border-white/[0.08] group-hover:border-[#95FF50]/50 transition-colors">
                <MediaPoster src={item.image} alt={item.title} />
              </div>
              <div className="mt-2.5 space-y-0.5 px-0.5">
                <h3 className="text-sm font-medium text-[#F2F4F7] group-hover:text-[#95FF50] transition-colors truncate">
                  {item.title}
                </h3>
                <p className="text-xs text-[#8E96A4] tabular-nums truncate">
                  {item.type === "series" ? "TV Series" : "Movie"}
                  {item.year ? ` · ${item.year}` : ""}
                  {item.rating ? ` · ${item.rating}` : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
