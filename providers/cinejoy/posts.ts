import { Post, ProviderContext } from "../types";
import { throwProviderError } from "../providerErrors";
import { publicDomainMovies } from "./publicDomain";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";
const PAGE_SIZE = 50;

interface CinemetaItem {
  id?: string;
  imdb_id?: string;
  name?: string;
  type?: string;
  poster?: string;
  background?: string;
  logo?: string;
  description?: string;
  genres?: string[];
  genre?: string[];
  year?: string | number;
  releaseInfo?: string;
  imdbRating?: string | number;
  popularities?: {
    trakt?: number;
    moviedb?: number;
    stremio?: number;
  };
}

function parseYear(raw?: string | number): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  const match = String(raw).match(/\d{4}/);
  return match ? Number(match[0]) : undefined;
}

function parseRating(raw?: string | number): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(1)) : undefined;
}

function mapCinemetaItemToPost(item: CinemetaItem): Post | null {
  const id = item.imdb_id || item.id;
  const title = (item.name || "").trim();
  if (!id || !title) return null;
  const type: "movie" | "series" = item.type === "series" ? "series" : "movie";
  const image =
    item.poster ||
    (/^tt\d+$/.test(id)
      ? `https://images.metahub.space/poster/medium/${id}/img`
      : "");
  const background =
    item.background ||
    (/^tt\d+$/.test(id)
      ? `https://images.metahub.space/background/medium/${id}/img`
      : undefined);
  const logo =
    item.logo ||
    (/^tt\d+$/.test(id)
      ? `https://images.metahub.space/logo/medium/${id}/img`
      : undefined);
  const year = parseYear(item.year ?? item.releaseInfo);
  const rating = parseRating(item.imdbRating);
  const genres = Array.isArray(item.genres)
    ? item.genres
    : Array.isArray(item.genre)
      ? item.genre
      : undefined;

  return {
    id,
    title,
    type,
    provider: "cinejoy",
    link: `${CINEMETA_BASE}/meta/${type}/${id}.json`,
    image,
    ...(background ? { background } : {}),
    ...(logo ? { logo } : {}),
    ...(item.description ? { description: item.description } : {}),
    ...(genres && genres.length > 0 ? { genres } : {}),
    ...(year ? { year } : {}),
    ...(rating ? { rating } : {}),
    ...(rating ? { cornerTag: `${rating}` } : {}),
    ids: /^tt\d+$/.test(id) ? { imdb: id } : undefined,
  };
}

function buildCatalogUrl(filter: string, page: number, yearOverride?: number): string {
  const skip = Math.max(0, (page - 1) * PAGE_SIZE);
  const [rawPath, rawQuery] = filter.split("?");
  const params = new URLSearchParams(rawQuery || "");

  if (params.get("latest") === "true") {
    const year = yearOverride ?? new Date().getFullYear();
    const extra = skip > 0 ? `genre=${year}&skip=${skip}` : `genre=${year}`;
    return `${CINEMETA_BASE}${rawPath}/${extra}.json`;
  }

  if (rawPath.includes("/genre=")) {
    const extra = skip > 0 ? `${rawPath}&skip=${skip}` : rawPath;
    return `${CINEMETA_BASE}${extra}.json`;
  }

  if (rawPath.endsWith(".json")) {
    return rawPath.startsWith("http") ? rawPath : `${CINEMETA_BASE}${rawPath}`;
  }

  return skip > 0
    ? `${CINEMETA_BASE}${rawPath}/skip=${skip}.json`
    : `${CINEMETA_BASE}${rawPath}.json`;
}

function sortItems(items: CinemetaItem[], sortMode: string | null): CinemetaItem[] {
  const copy = [...items];
  if (sortMode === "trending") {
    copy.sort((a, b) => {
      const aScore = (a.popularities?.trakt ?? 0) * 1.5 + (a.popularities?.moviedb ?? 0) * 4;
      const bScore = (b.popularities?.trakt ?? 0) * 1.5 + (b.popularities?.moviedb ?? 0) * 4;
      return bScore - aScore;
    });
  } else if (sortMode === "rating") {
    copy.sort((a, b) => (Number(b.imdbRating) || 0) - (Number(a.imdbRating) || 0));
  }
  return copy;
}

export const getPosts = async function ({
  filter,
  page = 1,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  filters?: Record<string, unknown>;
  providerValue: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  if (filter === "/public-domain") {
    const start = Math.max(0, (page - 1) * PAGE_SIZE);
    return publicDomainMovies
      .slice(start, start + PAGE_SIZE)
      .map(([id, name, year]) => mapCinemetaItemToPost({ id, name, type: "movie", year: year || undefined }))
      .filter((post): post is Post => post !== null);
  }

  try {
    const [, rawQuery] = filter.split("?");
    const params = new URLSearchParams(rawQuery || "");
    const sortMode = params.get("sort");
    const isLatest = params.get("latest") === "true";

    let url = buildCatalogUrl(filter, page);
    let res = await providerContext.axios.get(url, {
      headers: providerContext.commonHeaders,
      timeout: 12000,
      signal,
    });

    let metas: CinemetaItem[] = Array.isArray(res.data?.metas) ? res.data.metas : [];

    // If current year returns empty on early-year boundary, fall back to previous year
    if (isLatest && metas.length === 0 && page === 1) {
      url = buildCatalogUrl(filter, page, new Date().getFullYear() - 1);
      res = await providerContext.axios.get(url, {
        headers: providerContext.commonHeaders,
        timeout: 12000,
        signal,
      });
      metas = Array.isArray(res.data?.metas) ? res.data.metas : [];
    }

    const sorted = sortItems(metas, sortMode);
    const seen = new Set<string>();
    const posts: Post[] = [];

    for (const item of sorted) {
      const post = mapCinemetaItemToPost(item);
      if (!post) continue;
      if (seen.has(post.link)) continue;
      seen.add(post.link);
      posts.push(post);
    }

    return posts;
  } catch (err) {
    throwProviderError("Cinejoy", "catalog", err);
  }
};

function scoreSearchMatch(item: CinemetaItem, normalizedQuery: string): number {
  const title = (item.name || "").toLowerCase().trim();
  if (!title) return 0;
  let score = 0;
  if (title === normalizedQuery) score += 1000;
  else if (title.startsWith(normalizedQuery)) score += 600;
  else if (title.includes(normalizedQuery)) score += 300;
  else {
    const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const matched = queryTokens.filter((token) => title.includes(token)).length;
    if (matched === 0) return -1;
    score += Math.round((matched / queryTokens.length) * 200);
  }
  const pop = (item.popularities?.trakt ?? 0) * 0.05 + (item.popularities?.moviedb ?? 0) * 0.2;
  const ratingBoost = (Number(item.imdbRating) || 0) * 4;
  return score + Math.min(pop, 200) + ratingBoost;
}

export const getSearchPosts = async function ({
  searchQuery,
  page = 1,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  try {
    const query = (searchQuery || "").trim();
    if (!query) return [];

    const encoded = encodeURIComponent(query);
    const movieUrl = `${CINEMETA_BASE}/catalog/movie/top/search=${encoded}.json`;
    const seriesUrl = `${CINEMETA_BASE}/catalog/series/top/search=${encoded}.json`;

    const [movieRes, seriesRes] = await Promise.allSettled([
      providerContext.axios.get(movieUrl, {
        headers: providerContext.commonHeaders,
        timeout: 12000,
        signal,
      }),
      providerContext.axios.get(seriesUrl, {
        headers: providerContext.commonHeaders,
        timeout: 12000,
        signal,
      }),
    ]);

    if (movieRes.status === "rejected" && seriesRes.status === "rejected") {
      throw movieRes.reason;
    }

    const rawItems: CinemetaItem[] = [];
    if (movieRes.status === "fulfilled" && Array.isArray(movieRes.value.data?.metas)) {
      rawItems.push(...movieRes.value.data.metas);
    }
    if (seriesRes.status === "fulfilled" && Array.isArray(seriesRes.value.data?.metas)) {
      rawItems.push(...seriesRes.value.data.metas);
    }

    const normalizedQuery = query.toLowerCase();
    const seen = new Set<string>();
    const scored: { item: CinemetaItem; score: number }[] = [];

    for (const item of rawItems) {
      const id = item.imdb_id || item.id;
      if (!id) continue;
      const key = `${item.type === "series" ? "series" : "movie"}:${id}`;
      if (seen.has(key)) continue;
      const score = scoreSearchMatch(item, normalizedQuery);
      if (score < 0) continue;
      seen.add(key);
      scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score);

    const start = Math.max(0, (page - 1) * PAGE_SIZE);
    const paged = scored.slice(start, start + PAGE_SIZE);

    const posts: Post[] = [];
    for (const entry of paged) {
      const post = mapCinemetaItemToPost(entry.item);
      if (post) posts.push(post);
    }

    return posts;
  } catch (err) {
    throwProviderError("Cinejoy", "search", err);
  }
};
