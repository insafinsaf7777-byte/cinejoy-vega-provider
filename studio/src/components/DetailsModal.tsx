import { useEffect, useState } from "react";
import { X, ExternalLink, Subtitles, PlayCircle, Loader2, Tv, Film } from "lucide-react";
import type { EpisodeItem, MetaInfo, PostItem, SubtitleInspection } from "../types";
import { MediaPoster } from "./MediaPoster";

interface DetailsModalProps {
  post: PostItem;
  onClose: () => void;
}

export function DetailsModal({ post, onClose }: DetailsModalProps) {
  const [meta, setMeta] = useState<MetaInfo | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [selectedEpisode, setSelectedEpisode] = useState<EpisodeItem | null>(null);

  const [streamData, setStreamData] = useState<SubtitleInspection | null>(null);
  const [streamLoading, setStreamLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setMetaLoading(true);
    setMetaError(null);
    setStreamData(null);
    setSelectedEpisode(null);

    fetch(`/api/meta?link=${encodeURIComponent(post.link)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data: MetaInfo) => {
        if (cancelled) return;
        setMeta(data);
        if (data.type === "series" && data.linkList.length > 0) {
          const firstSeason = data.linkList[0].seasonNumber ?? 1;
          setSelectedSeason(firstSeason);
          const firstEp = data.linkList[0].directLinks?.[0] || null;
          setSelectedEpisode(firstEp);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setMetaError(err instanceof Error ? err.message : "Failed to load metadata");
      })
      .finally(() => {
        if (!cancelled) setMetaLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [post.link]);

  const inspectStreams = async (episode?: EpisodeItem | null) => {
    if (!meta) return;
    setStreamLoading(true);
    try {
      const params = new URLSearchParams({
        tmdbId: meta.tmdbId ? String(meta.tmdbId) : "",
        imdbId: meta.imdbId || "",
        type: meta.type || "movie",
        title: meta.title,
        year: meta.year || "",
      });
      if (meta.type === "series" && episode) {
        if (episode.seasonNumber) params.set("season", String(episode.seasonNumber));
        if (episode.episodeNumber) params.set("episode", String(episode.episodeNumber));
      }
      const res = await fetch(`/api/subtitles?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: SubtitleInspection = await res.json();
      setStreamData(data);
    } catch {
      setStreamData({
        subtitleCount: 0,
        subtitleLanguages: [],
        sampleSubtitles: [],
      });
    } finally {
      setStreamLoading(false);
    }
  };

  useEffect(() => {
    if (meta) {
      inspectStreams(meta.type === "series" ? selectedEpisode : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta?.imdbId, selectedEpisode?.seasonNumber, selectedEpisode?.episodeNumber]);

  const currentSeason = meta?.linkList.find(
    (s) => (s.seasonNumber ?? 1) === selectedSeason
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={post.title}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#0D0F13] border border-white/10 rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-4 right-4 z-20 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-black/70 text-[#F2F4F7] border border-white/15 hover:bg-black hover:text-[#95FF50] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Hero backdrop */}
        <div className="relative w-full h-56 md:h-72 bg-[#14171C] overflow-hidden">
          {(meta?.image || post.background || post.image) && (
            <img
              src={meta?.image || post.background || post.image}
              alt={`${post.title} backdrop`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F13] via-[#0D0F13]/55 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex items-end gap-5">
            <div className="hidden sm:block w-24 shrink-0 rounded-lg overflow-hidden border border-white/15">
              <MediaPoster
                src={meta?.poster || post.image}
                alt={meta?.title || post.title}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-[#C5CBD6] mb-1.5">
                {meta?.type === "series" || post.type === "series" ? (
                  <Tv className="w-3.5 h-3.5" />
                ) : (
                  <Film className="w-3.5 h-3.5" />
                )}
                <span>{meta?.type === "series" || post.type === "series" ? "TV Series" : "Movie"}</span>
                {(meta?.year || post.year) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{meta?.year || post.year}</span>
                  </>
                )}
                {(meta?.rating || post.rating) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-[#95FF50]">IMDb {meta?.rating || post.rating}</span>
                  </>
                )}
                {meta?.runtime && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{meta.runtime}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F2F4F7] tracking-tight truncate">
                {meta?.title || post.title}
              </h2>
              {meta?.tags && meta.tags.length > 0 && (
                <p className="text-sm text-[#A6AEBC] mt-1 truncate">
                  {meta.tags.join(" · ")}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {metaLoading && (
            <div className="flex items-center gap-3 py-8 text-sm text-[#A6AEBC]">
              <Loader2 className="w-4 h-4 animate-spin text-[#95FF50]" />
              <span>Fetching live metadata from compiled meta.js...</span>
            </div>
          )}

          {metaError && (
            <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-200">
              {metaError}
            </div>
          )}

          {meta && (
            <>
              {/* Synopsis + identifiers */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-6 border-b border-white/[0.08]">
                <div className="lg:col-span-2 space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-[#F2F4F7] mb-2">Synopsis</h3>
                    <p className="text-sm leading-relaxed text-[#C5CBD6]">
                      {meta.synopsis || "No synopsis available from metadata source."}
                    </p>
                  </div>
                  {meta.cast && meta.cast.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-[#F2F4F7] mb-1.5">Cast</h3>
                      <p className="text-sm text-[#A6AEBC]">{meta.cast.join(" · ")}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-[#8E96A4]">IMDb ID</span>
                    <span className="font-mono text-xs text-[#F2F4F7]">{meta.imdbId || "—"}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-[#8E96A4]">TMDB ID</span>
                    <span className="font-mono text-xs text-[#F2F4F7]">{meta.tmdbId || "—"}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-[#8E96A4]">Seasons</span>
                    <span className="font-mono text-xs text-[#F2F4F7] tabular-nums">
                      {meta.type === "series" ? meta.linkList.length : "Feature film"}
                    </span>
                  </div>
                  {meta.webUrl && (
                    <a
                      href={meta.webUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg border border-white/15 text-xs font-medium text-[#F2F4F7] hover:border-[#95FF50]/60 hover:text-[#95FF50] transition-colors"
                    >
                      <span>Open on Cinejoy.pk</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Seasons & Episodes for TV series */}
              {meta.type === "series" && meta.linkList.length > 0 && (
                <div className="space-y-4 pb-6 border-b border-white/[0.08]">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h3 className="font-display text-lg font-semibold text-[#F2F4F7]">
                      Seasons &amp; Episodes
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {meta.linkList.map((s) => {
                        const num = s.seasonNumber ?? 1;
                        const active = num === selectedSeason;
                        return (
                          <button
                            key={num}
                            onClick={() => {
                              setSelectedSeason(num);
                              setSelectedEpisode(s.directLinks?.[0] || null);
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                              active
                                ? "bg-[#95FF50] text-[#08090B]"
                                : "bg-[#15181C] text-[#B0B7C4] hover:text-[#F2F4F7]"
                            }`}
                          >
                            {s.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                    {(currentSeason?.directLinks || []).map((ep) => {
                      const isSelected =
                        selectedEpisode?.seasonNumber === ep.seasonNumber &&
                        selectedEpisode?.episodeNumber === ep.episodeNumber;
                      return (
                        <button
                          key={`${ep.seasonNumber}-${ep.episodeNumber}`}
                          onClick={() => setSelectedEpisode(ep)}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg text-left transition-colors cursor-pointer border ${
                            isSelected
                              ? "bg-[#151A13] border-[#95FF50]/50"
                              : "bg-[#12151A] border-white/[0.06] hover:border-white/20"
                          }`}
                        >
                          <div className="w-28 shrink-0 rounded overflow-hidden">
                            <MediaPoster
                              src={ep.image || meta.image}
                              alt={ep.title}
                              aspectClass="aspect-video"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#F2F4F7] line-clamp-1">
                              {ep.title}
                            </p>
                            <p className="text-xs text-[#9AA2B1] line-clamp-2 mt-1 leading-relaxed">
                              {ep.description || "Aired episode."}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Subtitle check */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#F2F4F7]">
                    Subtitles Check
                    {meta.type === "series" && selectedEpisode && (
                      <span className="ml-2 text-sm font-normal text-[#9AA2B1]">
                        S{selectedEpisode.seasonNumber} E{selectedEpisode.episodeNumber}
                      </span>
                    )}
                  </h3>
                  <button
                    onClick={() => inspectStreams(selectedEpisode)}
                    disabled={streamLoading}
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-[#F2F4F7] hover:border-[#95FF50]/60 hover:text-[#95FF50] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {streamLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <PlayCircle className="w-3.5 h-3.5" />
                    )}
                    <span>Recheck Subtitles</span>
                  </button>
                </div>

                {streamLoading && !streamData && (
                  <div className="flex items-center gap-2 text-sm text-[#9AA2B1] py-4">
                    <Loader2 className="w-4 h-4 animate-spin text-[#95FF50]" />
                    <span>Querying subs.wing.st/subtitles...</span>
                  </div>
                )}

                {streamData && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <p className="p-3.5 self-start rounded-lg border border-white/[0.08] bg-[#111418] text-xs leading-relaxed text-[#B0B7C4]">
                      Playback is not available: this provider has no video source.
                    </p>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#C5CBD6]">
                        <Subtitles className="w-3.5 h-3.5 text-[#95FF50]" />
                        <span className="tabular-nums">
                          Live Subtitle Tracks ({streamData.subtitleCount})
                        </span>
                      </div>
                      {streamData.subtitleLanguages.length > 0 && (
                        <p className="text-xs text-[#9AA2B1]">
                          Languages: {streamData.subtitleLanguages.slice(0, 14).join(" · ")}
                          {streamData.subtitleLanguages.length > 14 ? " · …" : ""}
                        </p>
                      )}
                      <div className="max-h-48 overflow-y-auto divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg bg-[#111418]">
                        {streamData.sampleSubtitles.length === 0 ? (
                          <div className="px-4 py-3 text-xs text-[#9AA2B1]">
                            No subtitle tracks returned for this title/episode.
                          </div>
                        ) : (
                          streamData.sampleSubtitles.map((sub, i) => (
                            <div
                              key={`${sub.uri}-${i}`}
                              className="flex items-center justify-between gap-3 px-4 py-2 text-xs"
                            >
                              <span className="text-[#E2E6ED] truncate">{sub.title}</span>
                              <span className="font-mono text-[#95FF50] shrink-0 uppercase">
                                {sub.language}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
