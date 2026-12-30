export interface ManifestEntry {
  type: string;
  name?: string;
  display_name?: string;
  value?: string;
  version?: string;
  icon?: string;
  disabled?: boolean;
  hasSettings?: boolean;
}

export interface PackageFileEntry {
  path: string;
  sizeBytes: number;
  category: "config" | "source" | "compiled" | "asset" | "script";
}

export interface PackageInfo {
  manifest: ManifestEntry[];
  zip: {
    filename: string;
    sizeBytes: number;
    sha256: string;
    downloadUrl: string;
  };
  fileCount: number;
  files: PackageFileEntry[];
}

export interface CatalogDef {
  title: string;
  filter: string;
  hero?: boolean;
}

export interface PostItem {
  id?: string;
  title: string;
  type?: "movie" | "series";
  provider?: string;
  link: string;
  image: string;
  background?: string;
  logo?: string;
  description?: string;
  genres?: string[];
  year?: number;
  rating?: number;
  cornerTag?: string;
  ids?: {
    imdb?: string;
    tmdb?: number;
  };
}

export interface EpisodeItem {
  seasonNumber?: number;
  episodeNumber?: number;
  title: string;
  link: string;
  type?: "movie" | "series";
  description?: string;
  image?: string;
}

export interface SeasonLink {
  seasonNumber?: number;
  title: string;
  directLinks?: EpisodeItem[];
}

export interface MetaInfo {
  title: string;
  synopsis: string;
  image: string;
  poster?: string;
  logo?: string;
  imdbId: string;
  tmdbId?: string | number;
  type: string;
  tags?: string[];
  cast?: string[];
  rating?: string;
  runtime?: string;
  year?: string;
  webUrl?: string;
  linkList: SeasonLink[];
}

export interface SubtitleTrack {
  title: string;
  language: string;
  type: string;
  uri: string;
}

export interface SubtitleInspection {
  subtitleCount: number;
  subtitleLanguages: string[];
  sampleSubtitles: SubtitleTrack[];
}

export interface ValidationCheck {
  name: string;
  category: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

export interface ValidationReport {
  checkedAt: string;
  passed: number;
  total: number;
  failed: number;
  results: ValidationCheck[];
}

export type ActiveTab = "overview" | "catalog" | "search" | "package" | "install";
