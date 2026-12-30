import { Info, Link, ProviderContext } from "../types";
import { throwProviderError } from "../providerErrors";
import { formatEpisodeTitle, toValidEpisode, toValidSeason } from "../tracking";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";
const CINEJOY_ORIGIN = "https://cinejoy.pk";

interface CinemetaVideo {
  id?: string;
  name?: string;
  season?: number;
  number?: number;
  episode?: number;
  overview?: string;
  description?: string;
  thumbnail?: string;
  released?: string;
  firstAired?: string;
}

interface CinemetaMeta {
  id?: string;
  imdb_id?: string;
  moviedb_id?: number;
  name?: string;
  type?: string;
  description?: string;
  background?: string;
  poster?: string;
  logo?: string;
  genres?: string[];
  genre?: string[];
  cast?: string[];
  imdbRating?: string;
  runtime?: string;
  year?: string | number;
  releaseInfo?: string;
  videos?: CinemetaVideo[];
}

function parseLinkRequest(link: string): { id: string; type: "movie" | "series" } {
  const imdbMatch = link.match(/tt\d+/);
  const type: "movie" | "series" = /\b(series|tv)\b/i.test(link) ? "series" : "movie";
  if (imdbMatch) {
    return { id: imdbMatch[0], type };
  }
  const tmdbMatch = link.match(/(?:movie|tv)\/(\d+)/i) || link.match(/^(\d+)$/);
  if (tmdbMatch) {
    return { id: tmdbMatch[1], type };
  }
  throw new Error(`Invalid metadata link: ${link}`);
}

function createStreamPayload(
  imdbId: string,
  type: "movie" | "series",
  meta: CinemetaMeta,
  video?: CinemetaVideo
): string {
  const videoParts = video?.id?.split(":") || [];
  return JSON.stringify({
    title: meta.name || "",
    imdbId,
    tmdbId: meta.moviedb_id ? String(meta.moviedb_id) : "",
    type,
    year: meta.year ?? meta.releaseInfo ?? "",
    season: video?.season ? String(video.season) : videoParts[1] || "",
    episode: (video?.episode ?? video?.number)
      ? String(video?.episode ?? video?.number)
      : videoParts[2] || "",
  });
}

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  provider?: string;
  providerContext: ProviderContext;
}): Promise<Info> {
  try {
    const { id, type } = parseLinkRequest(link);
    const metaUrl = `${CINEMETA_BASE}/meta/${type}/${id}.json`;

    const res = await providerContext.axios.get(metaUrl, {
      headers: providerContext.commonHeaders,
      timeout: 12000,
    });

    const meta: CinemetaMeta | undefined = res.data?.meta;
    if (!meta || !meta.name) {
      return {
        title: id,
        synopsis: "",
        image: "",
        imdbId: id.startsWith("tt") ? id : "",
        type,
        linkList: [],
      };
    }

    const imdbId = meta.imdb_id || (id.startsWith("tt") ? id : "");
    const tmdbId = meta.moviedb_id;
    const effectiveType: "movie" | "series" = meta.type === "series" ? "series" : "movie";
    const linkList: Link[] = [];

    if (effectiveType === "series") {
      const seasonsMap = new Map<number, NonNullable<Link["directLinks"]>>();
      const now = Date.now();

      for (const video of meta.videos || []) {
        const episode = video.episode ?? video.number;
        if (!video.season || video.season <= 0 || !episode) continue;

        const releaseStr = video.released || video.firstAired;
        if (releaseStr) {
          const releaseTime = new Date(releaseStr).getTime();
          if (!Number.isNaN(releaseTime) && releaseTime > now) {
            continue;
          }
        }

        const seasonNum = toValidSeason(video.season);
        const epNum = toValidEpisode(episode);
        const episodes = seasonsMap.get(video.season) || [];
        episodes.push({
          ...(seasonNum !== undefined ? { seasonNumber: seasonNum } : {}),
          ...(epNum !== undefined ? { episodeNumber: epNum } : {}),
          title: formatEpisodeTitle(episode, video.name),
          type: "series",
          link: createStreamPayload(imdbId, "series", meta, video),
          ...(video.description || video.overview
            ? { description: video.description || video.overview }
            : {}),
          ...(video.thumbnail ? { image: video.thumbnail } : {}),
        });
        seasonsMap.set(video.season, episodes);
      }

      const sortedSeasons = [...seasonsMap.keys()].sort((a, b) => a - b);
      for (const season of sortedSeasons) {
        const eps = (seasonsMap.get(season) || []).sort(
          (a, b) => (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0)
        );
        if (eps.length === 0) continue;
        linkList.push({
          seasonNumber: toValidSeason(season),
          title: `Season ${season}`,
          directLinks: eps,
        });
      }
    } else {
      linkList.push({
        title: meta.name || "Movie",
        directLinks: [
          {
            title: meta.name || "Movie",
            type: "movie",
            link: createStreamPayload(imdbId, "movie", meta),
            ...(meta.description ? { description: meta.description } : {}),
            ...(meta.background || meta.poster
              ? { image: meta.background || meta.poster }
              : {}),
          },
        ],
      });
    }

    const poster =
      meta.poster ||
      (imdbId ? `https://images.metahub.space/poster/medium/${imdbId}/img` : "");
    const backdrop =
      meta.background ||
      (imdbId ? `https://images.metahub.space/background/medium/${imdbId}/img` : poster);
    const logo =
      meta.logo ||
      (imdbId ? `https://images.metahub.space/logo/medium/${imdbId}/img` : undefined);
    const webUrl = tmdbId
      ? `${CINEJOY_ORIGIN}/${effectiveType === "series" ? "series" : "movie"}/${tmdbId}`
      : `${CINEJOY_ORIGIN}/search/${encodeURIComponent(meta.name)}`;

    return {
      title: meta.name,
      synopsis: meta.description || "",
      image: backdrop,
      poster,
      ...(logo ? { logo } : {}),
      imdbId,
      ...(tmdbId ? { tmdbId: String(tmdbId) } : {}),
      type: effectiveType,
      tags: meta.genres || meta.genre || undefined,
      cast: meta.cast || undefined,
      rating: meta.imdbRating || undefined,
      ...(meta.runtime ? { runtime: meta.runtime } : {}),
      ...(meta.year || meta.releaseInfo
        ? { year: String(meta.year ?? meta.releaseInfo) }
        : {}),
      webUrl,
      linkList,
    };
  } catch (err) {
    throwProviderError("Cinejoy", "metadata", err);
  }
};
