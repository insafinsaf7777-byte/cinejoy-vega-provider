// @vega-provider cinejoy
// @vega-version 1.0.1
"use strict";
var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};

// providers/cinejoy/meta.ts
var meta_exports = {};
__export(meta_exports, {
  getMeta: () => getMeta
});


// providers/providerErrors.ts
function getErrorMessage(error) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch (e) {
    return String(error);
  }
}
__name(getErrorMessage, "getErrorMessage");
function throwProviderError(provider, operation, error) {
  var _a, _b;
  const response = error == null ? void 0 : error.response;
  const status = response == null ? void 0 : response.status;
  const statusText = response == null ? void 0 : response.statusText;
  const url = ((_a = response == null ? void 0 : response.config) == null ? void 0 : _a.url) || ((_b = error == null ? void 0 : error.config) == null ? void 0 : _b.url);
  const details = [
    status ? `HTTP ${status}${statusText ? ` ${statusText}` : ""}` : "",
    url ? `URL ${url}` : "",
    getErrorMessage(error)
  ].filter(Boolean);
  throw new Error(`${provider} ${operation} failed: ${details.join(" | ")}`);
}
__name(throwProviderError, "throwProviderError");

// providers/tracking.ts
function parseStrictInt(value) {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) ? value : void 0;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return void 0;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : void 0;
  }
  return void 0;
}
__name(parseStrictInt, "parseStrictInt");
function toValidSeason(value) {
  const n = parseStrictInt(value);
  return n !== void 0 && n >= 0 && n <= 999 ? n : void 0;
}
__name(toValidSeason, "toValidSeason");
function toValidEpisode(value) {
  const n = parseStrictInt(value);
  return n !== void 0 && n >= 1 && n <= 9999 ? n : void 0;
}
__name(toValidEpisode, "toValidEpisode");
function formatEpisodeTitle(episode, name) {
  const epNum = Number(episode);
  if (!name || !name.trim()) {
    return `Episode ${episode}`;
  }
  let cleanName = name.trim();
  cleanName = cleanName.replace(/^(?:s\d+\s*e\d+|\d+x\d+)\s*[:.-]\s*/i, "");
  cleanName = cleanName.replace(new RegExp(`^episodes?\\s*0*${epNum}\\s*[:.-]\\s*`, "i"), "");
  if (new RegExp(`^0*${epNum}\\s*\\.\\s*`, "i").test(cleanName)) {
    return cleanName;
  }
  if (new RegExp(`^0*${epNum}\\s*[:.-]\\s*`, "i").test(cleanName)) {
    return `${epNum}. ${cleanName.replace(new RegExp(`^0*${epNum}\\s*[:.-]\\s*`, "i"), "")}`;
  }
  if (new RegExp(`^episodes?\\s*0*${epNum}$`, "i").test(cleanName)) {
    return `Episode ${epNum}`;
  }
  return `${epNum}. ${cleanName}`;
}
__name(formatEpisodeTitle, "formatEpisodeTitle");

// providers/cinejoy/meta.ts
var CINEMETA_BASE = "https://v3-cinemeta.strem.io";
var CINEJOY_ORIGIN = "https://cinejoy.pk";
function parseLinkRequest(link) {
  const imdbMatch = link.match(/tt\d+/);
  const type = /\b(series|tv)\b/i.test(link) ? "series" : "movie";
  if (imdbMatch) {
    return { id: imdbMatch[0], type };
  }
  const tmdbMatch = link.match(/(?:movie|tv)\/(\d+)/i) || link.match(/^(\d+)$/);
  if (tmdbMatch) {
    return { id: tmdbMatch[1], type };
  }
  throw new Error(`Invalid metadata link: ${link}`);
}
__name(parseLinkRequest, "parseLinkRequest");
function createStreamPayload(imdbId, type, meta, video) {
  var _a, _b, _c, _d, _e;
  const videoParts = ((_a = video == null ? void 0 : video.id) == null ? void 0 : _a.split(":")) || [];
  return JSON.stringify({
    title: meta.name || "",
    imdbId,
    tmdbId: meta.moviedb_id ? String(meta.moviedb_id) : "",
    type,
    year: (_c = (_b = meta.year) != null ? _b : meta.releaseInfo) != null ? _c : "",
    season: (video == null ? void 0 : video.season) ? String(video.season) : videoParts[1] || "",
    episode: ((_d = video == null ? void 0 : video.episode) != null ? _d : video == null ? void 0 : video.number) ? String((_e = video == null ? void 0 : video.episode) != null ? _e : video == null ? void 0 : video.number) : videoParts[2] || ""
  });
}
__name(createStreamPayload, "createStreamPayload");
var getMeta = /* @__PURE__ */ __name(function(_0) {
  return __async(this, arguments, function* ({
    link,
    providerContext
  }) {
    var _a, _b, _c;
    try {
      const { id, type } = parseLinkRequest(link);
      const metaUrl = `${CINEMETA_BASE}/meta/${type}/${id}.json`;
      const res = yield providerContext.axios.get(metaUrl, {
        headers: providerContext.commonHeaders,
        timeout: 12e3
      });
      const meta = (_a = res.data) == null ? void 0 : _a.meta;
      if (!meta || !meta.name) {
        return {
          title: id,
          synopsis: "",
          image: "",
          imdbId: id.startsWith("tt") ? id : "",
          type,
          linkList: []
        };
      }
      const imdbId = meta.imdb_id || (id.startsWith("tt") ? id : "");
      const tmdbId = meta.moviedb_id;
      const effectiveType = meta.type === "series" ? "series" : "movie";
      const linkList = [];
      if (effectiveType === "series") {
        const seasonsMap = /* @__PURE__ */ new Map();
        const now = Date.now();
        for (const video of meta.videos || []) {
          const episode = (_b = video.episode) != null ? _b : video.number;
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
          episodes.push(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues({}, seasonNum !== void 0 ? { seasonNumber: seasonNum } : {}), epNum !== void 0 ? { episodeNumber: epNum } : {}), {
            title: formatEpisodeTitle(episode, video.name),
            type: "series",
            link: createStreamPayload(imdbId, "series", meta, video)
          }), video.description || video.overview ? { description: video.description || video.overview } : {}), video.thumbnail ? { image: video.thumbnail } : {}));
          seasonsMap.set(video.season, episodes);
        }
        const sortedSeasons = [...seasonsMap.keys()].sort((a, b) => a - b);
        for (const season of sortedSeasons) {
          const eps = (seasonsMap.get(season) || []).sort(
            (a, b) => {
              var _a2, _b2;
              return ((_a2 = a.episodeNumber) != null ? _a2 : 0) - ((_b2 = b.episodeNumber) != null ? _b2 : 0);
            }
          );
          if (eps.length === 0) continue;
          linkList.push({
            seasonNumber: toValidSeason(season),
            title: `Season ${season}`,
            directLinks: eps
          });
        }
      } else {
        linkList.push({
          title: meta.name || "Movie",
          directLinks: [
            __spreadValues(__spreadValues({
              title: meta.name || "Movie",
              type: "movie",
              link: createStreamPayload(imdbId, "movie", meta)
            }, meta.description ? { description: meta.description } : {}), meta.background || meta.poster ? { image: meta.background || meta.poster } : {})
          ]
        });
      }
      const poster = meta.poster || (imdbId ? `https://images.metahub.space/poster/medium/${imdbId}/img` : "");
      const backdrop = meta.background || (imdbId ? `https://images.metahub.space/background/medium/${imdbId}/img` : poster);
      const logo = meta.logo || (imdbId ? `https://images.metahub.space/logo/medium/${imdbId}/img` : void 0);
      const webUrl = tmdbId ? `${CINEJOY_ORIGIN}/${effectiveType === "series" ? "series" : "movie"}/${tmdbId}` : `${CINEJOY_ORIGIN}/search/${encodeURIComponent(meta.name)}`;
      return __spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues({
        title: meta.name,
        synopsis: meta.description || "",
        image: backdrop,
        poster
      }, logo ? { logo } : {}), {
        imdbId
      }), tmdbId ? { tmdbId: String(tmdbId) } : {}), {
        type: effectiveType,
        tags: meta.genres || meta.genre || void 0,
        cast: meta.cast || void 0,
        rating: meta.imdbRating || void 0
      }), meta.runtime ? { runtime: meta.runtime } : {}), meta.year || meta.releaseInfo ? { year: String((_c = meta.year) != null ? _c : meta.releaseInfo) } : {}), {
        webUrl,
        linkList
      });
    } catch (err) {
      throwProviderError("Cinejoy", "metadata", err);
    }
  });
}, "getMeta");
exports.getMeta = getMeta;
// Annotate the CommonJS export names for ESM import in node:

