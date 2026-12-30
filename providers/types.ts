export interface Content {
  provider: string;
  [key: string]: unknown;
}

export interface PostPreview {
  url: string;
  type?: "video" | "gif" | "image";
  headers?: Record<string, string>;
}

export interface PostExternalIds {
  tmdb?: number;
  imdb?: string;
  anilist?: number;
  mal?: number;
}

export interface Post {
  title: string;
  link: string;
  image: string;
  provider?: string;
  aspectRatio?: number | string;
  borderRadius?: number;
  tag?: string;
  cornerTag?: string;
  preview?: string | PostPreview;
  id?: string;
  type?: "movie" | "series";
  year?: number;
  rating?: number;
  background?: string;
  logo?: string;
  description?: string;
  genres?: string[];
  isAnime?: boolean;
  ids?: PostExternalIds;
}

export type TextTracks = {
  title: string;
  language: string;
  type: "application/x-subrip" | "application/ttml+xml" | "text/vtt";
  uri: string;
}[];

export interface SkipInterval {
  title?: string;
  from: number;
  to: number;
}

export interface StreamDrm {
  type: "widevine" | "playready" | "clearkey" | "fairplay";
  licenseServer?: string;
  headers?: Record<string, string>;
  clearKeys?: Record<string, string>;
  multiDrm?: boolean;
  contentId?: string;
  certificateUrl?: string;
  base64Certificate?: boolean;
}

export interface Stream {
  server: string;
  link: string;
  type: string;
  quality?: "360" | "480" | "720" | "1080" | "2160" | string;
  tag?: string;
  tags?: string[];
  subtitles?: TextTracks;
  headers?: Record<string, string>;
  drm?: StreamDrm;
  skip?: SkipInterval[];
}

export interface EpisodeLink {
  seasonNumber?: number;
  episodeNumber?: number;
  title: string;
  link: string;
  description?: string;
  image?: string;
  quickDownload?: boolean;
  skip?: SkipInterval[];
}

export interface Link {
  seasonNumber?: number;
  title: string;
  quality?: string;
  episodesLink?: string;
  quickDownload?: boolean;
  directLinks?: {
    seasonNumber?: number;
    episodeNumber?: number;
    title: string;
    link: string;
    type?: "movie" | "series";
    description?: string;
    image?: string;
    quickDownload?: boolean;
    skip?: SkipInterval[];
  }[];
}

export interface Info {
  title: string;
  image: string;
  poster?: string;
  logo?: string;
  synopsis: string;
  isAnime?: boolean;
  imdbId: string;
  tmdbId?: number | string;
  type: string;
  quickDownload?: boolean;
  tags?: string[];
  cast?: string[];
  rating?: string;
  runtime?: string;
  year?: string;
  linkList: Link[];
  webUrl?: string;
}

export interface CatalogFilterOption {
  label: string;
  value: string;
}

export interface Catalog {
  title: string;
  filter: string;
  hero?: boolean;
}

export interface SettingsFieldBase {
  key: string;
  label: string;
  description?: string;
}

export interface SettingsToggleField extends SettingsFieldBase {
  type: "toggle";
  defaultValue?: boolean;
}

export interface SettingsSelectField extends SettingsFieldBase {
  type: "select";
  options: { label: string; value: string }[];
  defaultValue?: string;
}

export type SettingsField = SettingsToggleField | SettingsSelectField;

export interface ProviderKvStore {
  get: <T = unknown>(key: string) => Promise<T | undefined>;
  set: (key: string, value: unknown) => Promise<void>;
  delete: (key: string) => Promise<boolean>;
  keys: () => Promise<string[]>;
  clear: () => Promise<void>;
}

export interface AxiosLikeResponse<T = any> {
  data: T;
  status: number;
  statusText?: string;
  headers: Record<string, any>;
}

export interface AxiosLike {
  (config: Record<string, any>): Promise<AxiosLikeResponse>;
  get: <T = any>(url: string, config?: Record<string, any>) => Promise<AxiosLikeResponse<T>>;
}

export interface ProviderContext {
  axios: AxiosLike;
  commonHeaders: Record<string, string>;
  cheerio?: any;
  kvStore?: ProviderKvStore;
  getCookies?: (url: string) => Promise<Record<string, string>>;
}
