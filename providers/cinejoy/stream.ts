import { ProviderContext, Stream, TextTracks } from "../types";
import { throwProviderError } from "../providerErrors";
import { publicDomainMovies, publicDomainSeries } from "./publicDomain";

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

const ARCHIVE = "https://archive.org";
const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

interface StreamPayload {
  title?: string;
  imdbId?: string;
  tmdbId?: string;
  type?: string;
  year?: string | number;
  season?: string;
  episode?: string;
}

interface ArchiveFile {
  name?: string;
  height?: string;
  length?: string;
  private?: string;
}

function hasPublicDomainLicense(value: unknown): boolean {
  const licenses = Array.isArray(value) ? value : [value];
  return licenses.some(
    (license) =>
      typeof license === "string" &&
      /^https?:\/\/creativecommons\.org\/publicdomain\/(?:mark|zero)\/1\.0\/?$/i.test(license.trim())
  );
}

function getHeader(headers: Record<string, any>, name: string): string {
  const key = Object.keys(headers || {}).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  return key ? String(headers[key] || "") : "";
}

function getBytes(data: unknown): Uint8Array | null {
  if (typeof data === "string") return Uint8Array.from(data, (char) => char.charCodeAt(0) & 0xff);
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  return null;
}

function isMp4Response(response: { status: number; headers: Record<string, any>; data: unknown }): boolean {
  if (response.status !== 206) return false;
  const range = getHeader(response.headers, "content-range").match(/^bytes 0-(\d+)\/(\d+|\*)$/i);
  if (!range) return false;
  const contentType = getHeader(response.headers, "content-type").toLowerCase();
  if (!contentType.includes("video/mp4") && !contentType.includes("application/octet-stream")) return false;
  const bytes = getBytes(response.data);
  if (!bytes || bytes.byteLength < 8 || bytes.byteLength !== Number(range[1]) + 1) return false;
  if (range[2] !== "*" && Number(range[2]) <= Number(range[1])) return false;
  const brand = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
  return brand === "ftyp" || brand === "styp";
}

function isHlsResponse(response: { status: number; headers: Record<string, any>; data: unknown }): boolean {
  if (response.status !== 200 && response.status !== 206) return false;
  const bytes = getBytes(response.data);
  if (!bytes || bytes.byteLength === 0 || bytes.byteLength > 16384) return false;
  const playlist = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("").replace(/^\uFEFF/, "").trimStart();
  if (!playlist.startsWith("#EXTM3U")) return false;
  const contentType = getHeader(response.headers, "content-type").toLowerCase();
  return (
    contentType.includes("mpegurl") ||
    contentType.includes("vnd.apple.mpegurl") ||
    contentType.includes("text/plain")
  );
}

async function isPlayableArchiveFile(
  id: string,
  name: string,
  providerContext: ProviderContext,
  signal?: AbortSignal
): Promise<boolean> {
  const type = streamType(name);
  if (!type) return false;
  const response = await providerContext.axios.get(fileUrl(id, name), {
    headers: { Range: "bytes=0-4095" },
    responseType: type === "mp4" ? "arraybuffer" : "text",
    timeout: 15000,
    maxContentLength: 16384,
    signal,
  });
  return type === "mp4" ? isMp4Response(response) : isHlsResponse(response);
}

function parsePayload(link: string): StreamPayload {
  try {
    const parsed = JSON.parse(link);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    // Not JSON: accept a plain IMDb ID or a metadata URL.
  }
  const imdb = link.match(/tt\d+/);
  return imdb ? { imdbId: imdb[0] } : {};
}

const words = (text: string) =>
  text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Archive lengths are either seconds ("4714.31") or "h:mm:ss". */
function toSeconds(length?: string): number {
  return (length || "").split(":").reduce((total, part) => total * 60 + (Number(part) || 0), 0);
}

function streamType(name: string): "mp4" | "m3u8" | null {
  if (/\.mp4$/i.test(name)) return "mp4";
  if (/\.m3u8$/i.test(name)) return "m3u8";
  return null;
}

function normalizeArchiveTitle(value: string): string {
  return words(
    value
      .replace(/\b(?:18|19|20)\d{2}\b/g, " ")
      .replace(/\b(?:480|720|1080|2160)p\b/gi, " ")
      .replace(/\b(?:full\s+)?movie\b/gi, " ")
  );
}

function parseYear(value: unknown): number | undefined {
  const match = String(value || "").match(/\b(?:18|19|20)\d{2}\b/);
  return match ? Number(match[0]) : undefined;
}

async function findArchiveItems(
  title: string,
  providerContext: ProviderContext,
  signal?: AbortSignal
): Promise<string[]> {
  const safeTitle = title.replace(/["\\]/g, " ").trim();
  const query = `title:"${safeTitle}" AND mediatype:movies`;
  const params = new URLSearchParams({
    q: query,
    "fl[]": "identifier",
    rows: "10",
    page: "1",
    output: "json",
  });
  const response = await providerContext.axios.get(`${ARCHIVE}/advancedsearch.php?${params.toString()}`, {
    timeout: 12000,
    signal,
  });
  const docs = response.data?.response?.docs;
  if (!Array.isArray(docs)) return [];
  return [...new Set(
    docs
      .map((item: any) => item?.identifier)
      .filter((id: unknown): id is string => typeof id === "string" && /^[A-Za-z0-9._-]+$/.test(id))
  )].slice(0, 10);
}

const fileUrl = (id: string, name: string) =>
  `${ARCHIVE}/download/${id}/${name.split("/").map(encodeURIComponent).join("/")}`;

async function resolveArchiveItem(
  id: string,
  matchTitle: string,
  providerContext: ProviderContext,
  signal?: AbortSignal,
  strictTitle = false,
  expectedYear?: number
): Promise<Stream[]> {
  const res = await providerContext.axios.get(`${ARCHIVE}/metadata/${id}`, { timeout: 15000, signal });
  const meta = res.data?.metadata;
  const files: ArchiveFile[] = Array.isArray(res.data?.files) ? res.data.files : [];
  if (
    !meta ||
    String(res.data?.is_dark).toLowerCase() === "true" ||
    String(meta["access-restricted-item"]).toLowerCase() === "true"
  ) return [];
  if (String(meta.mediatype || res.data?.mediatype || "").toLowerCase() !== "movies") return [];
  if (!hasPublicDomainLicense(meta.licenseurl || res.data?.licenseurl)) return [];

  // The upload must name the requested film or episode.
  if (strictTitle) {
    if (normalizeArchiveTitle(String(meta.title || "")) !== normalizeArchiveTitle(matchTitle)) return [];
  } else if (!words(`${id} ${meta.title || ""}`).includes(words(matchTitle))) {
    return [];
  }
  const archiveYear = parseYear(meta.year || meta.date);
  if (expectedYear && archiveYear && expectedYear !== archiveYear) return [];

  const candidates = files
    .filter((f) => f.name && String(f.private).toLowerCase() !== "true" && streamType(f.name) && !/trailer|sample|colou?ri[sz]ed/i.test(f.name))
    .map((f) => ({ name: f.name as string, height: Number(f.height) || 0, seconds: toSeconds(f.length) }));
  const longest = Math.max(0, ...candidates.map((v) => v.seconds));
  // Several long files are versions of the film; shorter ones are clips or parts.
  const full = candidates.filter((v) => v.seconds >= longest * 0.9).sort((a, b) => b.height - a.height);
  const verified: typeof full = [];
  let probeError: unknown;
  for (const candidate of full) {
    try {
      if (await isPlayableArchiveFile(id, candidate.name, providerContext, signal)) verified.push(candidate);
    } catch (error) {
      probeError ??= error;
    }
  }
  if (verified.length === 0 && probeError) throw probeError;

  const own: TextTracks = files
    .filter((f) => f.name && String(f.private).toLowerCase() !== "true" && /\.(srt|vtt)$/i.test(f.name))
    .map((f) => ({
      title: f.name as string,
      language: "en",
      type: /\.vtt$/i.test(f.name as string) ? "text/vtt" : "application/x-subrip",
      uri: fileUrl(id, f.name as string),
    }));

  return verified.slice(0, 3).map((v) => ({
    server: `Internet Archive${v.height ? ` ${v.height}p` : ""}`,
    link: fileUrl(id, v.name),
    type: streamType(v.name) as string,
    ...(v.height ? { quality: String(v.height) } : {}),
    ...(own.length ? { subtitles: own } : {}),
  }));
}

/**
 * Plays only titles recorded as public domain, from the Internet Archive.
 * Everything else reports that no authorized source exists.
 */
export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const payload = parsePayload(link);
  const isMovie = (payload.type || type) !== "series";
  const entry = (isMovie ? publicDomainMovies : publicDomainSeries).find((e) => e[0] === payload.imdbId);
  if (!isMovie && !entry) {
    throw new Error(
      "Cinejoy: no authorized video source for this title. Only public-domain titles can be played; see the Free to Watch row."
    );
  }

  let matchTitle = entry?.[1] || String(payload.title || "").trim();
  let archiveIds = entry?.[3] || [];
  let matchYear = entry?.[2] || parseYear(payload.year);
  if (!entry && isMovie) {
    if (!matchTitle) {
      throw new Error(
        "Cinejoy: no authorized video source for this title. Only public-domain titles can be played; see the Free to Watch row."
      );
    }
    try {
      archiveIds = await findArchiveItems(matchTitle, providerContext, signal);
    } catch (error) {
      throwProviderError("Cinejoy", "Internet Archive search", error);
    }
    if (archiveIds.length === 0) {
      throw new Error("Cinejoy: no authorized video source was found for this movie.");
    }
  }
  if (!isMovie && entry) {
    try {
      const res = await providerContext.axios.get(`${CINEMETA_BASE}/meta/series/${entry[0]}.json`, { timeout: 12000, signal });
      const video = (res.data?.meta?.videos || []).find(
        (v: any) => String(v.season) === String(payload.season) && String(v.episode ?? v.number) === String(payload.episode)
      );
      matchTitle = video?.name || "";
    } catch (err) {
      throwProviderError("Cinejoy", "episode lookup", err);
    }
    if (!words(matchTitle)) throw new Error("Cinejoy: this episode could not be identified.");
  }

  const results = await Promise.allSettled(
    archiveIds
      .slice(0, 10)
      .map((id) => resolveArchiveItem(id, matchTitle, providerContext, signal, !entry, matchYear))
  );
  const streams: Stream[] = [];
  for (const r of results) if (r.status === "fulfilled") streams.push(...r.value);

  if (streams.length === 0) {
    const failed = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    if (failed) throwProviderError("Cinejoy", "Internet Archive lookup", failed.reason);
    throw new Error("Cinejoy: the public-domain copy of this title is not available right now.");
  }

  streams.sort((a, b) => Number(b.quality || 0) - Number(a.quality || 0));
  const extra = payload.tmdbId
    ? await fetchSubtitles(
        { tmdbId: String(payload.tmdbId), isMovie, season: payload.season, episode: payload.episode },
        providerContext,
        signal
      )
    : [];
  return streams.map((s) => {
    const subtitles = [...(s.subtitles || []), ...extra];
    return subtitles.length ? { ...s, subtitles } : s;
  });
};
