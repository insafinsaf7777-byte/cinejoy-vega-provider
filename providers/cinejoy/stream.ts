import { ProviderContext, Stream, TextTracks } from "../types";

const CINEJOY_ORIGIN = "https://cinejoy.pk";
const SUBTITLES_ENDPOINT = "https://subs.wing.st/subtitles";

const DEFAULT_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Origin: CINEJOY_ORIGIN,
  Referer: `${CINEJOY_ORIGIN}/`,
};

function mapSubtitleTrack(raw: any): TextTracks[number] | null {
  const uri = raw?.url || raw?.file;
  if (!uri || typeof uri !== "string") return null;
  if (!/^https?:\/\//i.test(uri)) return null;
  const langRaw = String(raw.language || raw.lang || "en");
  const isVtt = raw.type === "vtt" || /\.vtt(\?|$)/i.test(uri);
  return {
    title: String(raw.display || raw.label || langRaw || "Subtitle"),
    language: langRaw.slice(0, 2).toLowerCase(),
    type: isVtt ? "text/vtt" : "application/x-subrip",
    uri,
  };
}

export async function fetchSubtitles(
  params: { tmdbId: string; isMovie: boolean; season?: string | number; episode?: string | number },
  providerContext: ProviderContext,
  signal?: AbortSignal
): Promise<TextTracks> {
  if (!params.tmdbId) return [];
  try {
    const url = `${SUBTITLES_ENDPOINT}?tmdb=${encodeURIComponent(params.tmdbId)}${
      params.isMovie
        ? ""
        : `&type=tv&season=${encodeURIComponent(String(params.season || 1))}&episode=${encodeURIComponent(
            String(params.episode || 1)
          )}`
    }`;
    const res = await providerContext.axios.get(url, {
      headers: {
        ...DEFAULT_HEADERS,
        ...(providerContext.commonHeaders || {}),
      },
      timeout: 8000,
      signal,
    });
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.subtitles)
        ? res.data.subtitles
        : [];
    const seen = new Set<string>();
    const tracks: TextTracks = [];
    for (const item of rawList) {
      const mapped = mapSubtitleTrack(item);
      if (mapped && !seen.has(mapped.uri)) {
        seen.add(mapped.uri);
        tracks.push(mapped);
      }
    }
    return tracks;
  } catch {
    return [];
  }
}

/**
 * Playback is not implemented. The previous version requested
 * api2.wing.st/source/{server}/..., which does not exist (404 on every server).
 * Vega shows this message instead of a silent empty source list.
 */
export const getStream = async function (_params: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  throw new Error("Cinejoy: no video source is configured. Browsing and search only.");
};
