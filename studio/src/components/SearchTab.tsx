import { FormEvent, useEffect, useRef, useState } from "react";
import { Search as SearchIcon, ExternalLink, Loader2 } from "lucide-react";
import type { PostItem } from "../types";
import { MediaPoster } from "./MediaPoster";

interface SearchTabProps {
  onSelectPost: (post: PostItem) => void;
}

const QUICK_QUERIES = [
  "Inception",
  "Breaking Bad",
  "Spider",
  "Dune",
  "Oppenheimer",
  "Stranger Things",
];

export function SearchTab({ onSelectPost }: SearchTabProps) {
  const [input, setInput] = useState("Inception");
  const [activeQuery, setActiveQuery] = useState("Inception");
  const [mediaType, setMediaType] = useState<"all" | "movie" | "series">("all");
  const [items, setItems] = useState<PostItem[]>([]);
  const [movieCount, setMovieCount] = useState(0);
  const [seriesCount, setSeriesCount] = useState(0);
  const [cinejoyUrl, setCinejoyUrl] = useState("https://cinejoy.pk/search/Inception");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only the newest search may update the results.
  const latestRequest = useRef(0);

  const runSearch = async (query: string, typeFilter: "all" | "movie" | "series") => {
    const requestId = ++latestRequest.current;
    const trimmed = query.trim();
    if (!trimmed) {
      setItems([]);
      setMovieCount(0);
      setSeriesCount(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(trimmed)}&type=${typeFilter}&page=1`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (requestId !== latestRequest.current) return;
      setItems(Array.isArray(data.items) ? data.items : []);
      setMovieCount(data.movieCount || 0);
      setSeriesCount(data.seriesCount || 0);
      setCinejoyUrl(
        data.cinejoySearchUrl || `https://cinejoy.pk/search/${encodeURIComponent(trimmed)}`
      );
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : "Search failed");
      setItems([]);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    runSearch(activeQuery, mediaType);
  }, [activeQuery, mediaType]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActiveQuery(input.trim());
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#F2F4F7]">
          Exact Search Verifier
        </h2>
        <p className="text-sm text-[#9AA2B1] mt-1">
          Runs compiled <span className="font-mono text-xs text-[#C5CBD6]">getSearchPosts</span> across both movies and TV series with relevance ranking and partial title matching.
        </p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <SearchIcon className="w-4 h-4 text-[#8E96A4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search movie or TV series title (partial or full)..."
            aria-label="Search Cinejoy provider catalog"
            className="w-full h-11 pl-10 pr-4 rounded-lg bg-[#101215] border border-white/15 text-sm text-[#F2F4F7] placeholder:text-[#6E7684] focus:outline-none focus:border-[#95FF50]"
          />
        </div>
        <button
          type="submit"
          className="h-11 px-6 rounded-lg bg-[#95FF50] text-[#08090B] text-sm font-semibold hover:bg-[#79E038] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {loading ? "Searching..." : "Search Provider"}
        </button>
      </form>

      {/* Quick test queries + type filter */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#8E96A4] mr-1">Quick tests:</span>
          {QUICK_QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => {
                setInput(q);
                setActiveQuery(q);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeQuery.toLowerCase() === q.toLowerCase()
                  ? "bg-[#171D13] border-[#95FF50]/60 text-[#95FF50]"
                  : "bg-[#101215] border-white/[0.08] text-[#B0B7C4] hover:border-white/25"
              }`}
            >
              {q}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#101215] border border-white/[0.08] self-start">
          {(
            [
              { id: "all", label: `All (${movieCount + seriesCount})` },
              { id: "movie", label: `Movies (${movieCount})` },
              { id: "series", label: `TV Series (${seriesCount})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              onClick={() => setMediaType(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                mediaType === opt.id
                  ? "bg-[#95FF50] text-[#08090B]"
                  : "text-[#A6AEBC] hover:text-[#F2F4F7]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Comparison strip */}
      {activeQuery && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#9AA2B1]">
          <p>
            Showing <span className="font-mono text-[#F2F4F7] tabular-nums">{items.length}</span> ranked results for{" "}
            <span className="text-[#F2F4F7] font-medium">&ldquo;{activeQuery}&rdquo;</span>
          </p>
          <a
            href={cinejoyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[#95FF50] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Compare on cinejoy.pk/search/{activeQuery}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-3 py-12 justify-center text-sm text-[#9AA2B1]">
          <Loader2 className="w-4 h-4 animate-spin text-[#95FF50]" />
          <span>Querying live movie &amp; TV search endpoints...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="py-16 text-center border border-white/[0.08] rounded-xl bg-[#101215]">
          <p className="text-sm font-medium text-[#F2F4F7]">No matching titles returned</p>
          <p className="text-xs text-[#9AA2B1] mt-1">
            Try another movie title, partial keyword, or TV series name.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {items.map((item) => (
            <button
              key={`${item.type}-${item.id}`}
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
                  {item.id ? ` · ${item.id}` : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
