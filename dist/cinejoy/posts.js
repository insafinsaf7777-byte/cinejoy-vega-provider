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

// providers/cinejoy/posts.ts
var posts_exports = {};
__export(posts_exports, {
  getPosts: () => getPosts,
  getSearchPosts: () => getSearchPosts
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

// providers/cinejoy/posts.ts
var CINEMETA_BASE = "https://v3-cinemeta.strem.io";
var PAGE_SIZE = 50;
function parseYear(raw) {
  if (raw === void 0 || raw === null) return void 0;
  const match = String(raw).match(/\d{4}/);
  return match ? Number(match[0]) : void 0;
}
__name(parseYear, "parseYear");
function parseRating(raw) {
  if (raw === void 0 || raw === null || raw === "") return void 0;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(1)) : void 0;
}
__name(parseRating, "parseRating");
function mapCinemetaItemToPost(item) {
  var _a;
  const id = item.imdb_id || item.id;
  const title = (item.name || "").trim();
  if (!id || !title) return null;
  const type = item.type === "series" ? "series" : "movie";
  const image = item.poster || (/^tt\d+$/.test(id) ? `https://images.metahub.space/poster/medium/${id}/img` : "");
  const background = item.background || (/^tt\d+$/.test(id) ? `https://images.metahub.space/background/medium/${id}/img` : void 0);
  const logo = item.logo || (/^tt\d+$/.test(id) ? `https://images.metahub.space/logo/medium/${id}/img` : void 0);
  const year = parseYear((_a = item.year) != null ? _a : item.releaseInfo);
  const rating = parseRating(item.imdbRating);
  const genres = Array.isArray(item.genres) ? item.genres : Array.isArray(item.genre) ? item.genre : void 0;
  return __spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({
    id,
    title,
    type,
    provider: "cinejoy",
    link: `${CINEMETA_BASE}/meta/${type}/${id}.json`,
    image
  }, background ? { background } : {}), logo ? { logo } : {}), item.description ? { description: item.description } : {}), genres && genres.length > 0 ? { genres } : {}), year ? { year } : {}), rating ? { rating } : {}), rating ? { cornerTag: `${rating}` } : {}), {
    ids: /^tt\d+$/.test(id) ? { imdb: id } : void 0
  });
}
__name(mapCinemetaItemToPost, "mapCinemetaItemToPost");
function buildCatalogUrl(filter, page, yearOverride) {
  const skip = Math.max(0, (page - 1) * PAGE_SIZE);
  const [rawPath, rawQuery] = filter.split("?");
  const params = new URLSearchParams(rawQuery || "");
  if (params.get("latest") === "true") {
    const year = yearOverride != null ? yearOverride : (/* @__PURE__ */ new Date()).getFullYear();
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
  return skip > 0 ? `${CINEMETA_BASE}${rawPath}/skip=${skip}.json` : `${CINEMETA_BASE}${rawPath}.json`;
}
__name(buildCatalogUrl, "buildCatalogUrl");
function sortItems(items, sortMode) {
  const copy = [...items];
  if (sortMode === "trending") {
    copy.sort((a, b) => {
      var _a, _b, _c, _d, _e, _f, _g, _h;
      const aScore = ((_b = (_a = a.popularities) == null ? void 0 : _a.trakt) != null ? _b : 0) * 1.5 + ((_d = (_c = a.popularities) == null ? void 0 : _c.moviedb) != null ? _d : 0) * 4;
      const bScore = ((_f = (_e = b.popularities) == null ? void 0 : _e.trakt) != null ? _f : 0) * 1.5 + ((_h = (_g = b.popularities) == null ? void 0 : _g.moviedb) != null ? _h : 0) * 4;
      return bScore - aScore;
    });
  } else if (sortMode === "rating") {
    copy.sort((a, b) => (Number(b.imdbRating) || 0) - (Number(a.imdbRating) || 0));
  }
  return copy;
}
__name(sortItems, "sortItems");
var getPosts = /* @__PURE__ */ __name(function(_0) {
  return __async(this, arguments, function* ({
    filter,
    page = 1,
    signal,
    providerContext
  }) {
    var _a, _b;
    try {
      const [, rawQuery] = filter.split("?");
      const params = new URLSearchParams(rawQuery || "");
      const sortMode = params.get("sort");
      const isLatest = params.get("latest") === "true";
      let url = buildCatalogUrl(filter, page);
      let res = yield providerContext.axios.get(url, {
        headers: providerContext.commonHeaders,
        timeout: 12e3,
        signal
      });
      let metas = Array.isArray((_a = res.data) == null ? void 0 : _a.metas) ? res.data.metas : [];
      if (isLatest && metas.length === 0 && page === 1) {
        url = buildCatalogUrl(filter, page, (/* @__PURE__ */ new Date()).getFullYear() - 1);
        res = yield providerContext.axios.get(url, {
          headers: providerContext.commonHeaders,
          timeout: 12e3,
          signal
        });
        metas = Array.isArray((_b = res.data) == null ? void 0 : _b.metas) ? res.data.metas : [];
      }
      const sorted = sortItems(metas, sortMode);
      const seen = /* @__PURE__ */ new Set();
      const posts = [];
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
  });
}, "getPosts");
function scoreSearchMatch(item, normalizedQuery) {
  var _a, _b, _c, _d;
  const title = (item.name || "").toLowerCase().trim();
  if (!title) return 0;
  let score = 0;
  if (title === normalizedQuery) score += 1e3;
  else if (title.startsWith(normalizedQuery)) score += 600;
  else if (title.includes(normalizedQuery)) score += 300;
  else {
    const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const matched = queryTokens.filter((token) => title.includes(token)).length;
    if (matched === 0) return -1;
    score += Math.round(matched / queryTokens.length * 200);
  }
  const pop = ((_b = (_a = item.popularities) == null ? void 0 : _a.trakt) != null ? _b : 0) * 0.05 + ((_d = (_c = item.popularities) == null ? void 0 : _c.moviedb) != null ? _d : 0) * 0.2;
  const ratingBoost = (Number(item.imdbRating) || 0) * 4;
  return score + Math.min(pop, 200) + ratingBoost;
}
__name(scoreSearchMatch, "scoreSearchMatch");
var getSearchPosts = /* @__PURE__ */ __name(function(_0) {
  return __async(this, arguments, function* ({
    searchQuery,
    page = 1,
    signal,
    providerContext
  }) {
    var _a, _b;
    try {
      const query = (searchQuery || "").trim();
      if (!query) return [];
      const encoded = encodeURIComponent(query);
      const movieUrl = `${CINEMETA_BASE}/catalog/movie/top/search=${encoded}.json`;
      const seriesUrl = `${CINEMETA_BASE}/catalog/series/top/search=${encoded}.json`;
      const [movieRes, seriesRes] = yield Promise.allSettled([
        providerContext.axios.get(movieUrl, {
          headers: providerContext.commonHeaders,
          timeout: 12e3,
          signal
        }),
        providerContext.axios.get(seriesUrl, {
          headers: providerContext.commonHeaders,
          timeout: 12e3,
          signal
        })
      ]);
      if (movieRes.status === "rejected" && seriesRes.status === "rejected") {
        throw movieRes.reason;
      }
      const rawItems = [];
      if (movieRes.status === "fulfilled" && Array.isArray((_a = movieRes.value.data) == null ? void 0 : _a.metas)) {
        rawItems.push(...movieRes.value.data.metas);
      }
      if (seriesRes.status === "fulfilled" && Array.isArray((_b = seriesRes.value.data) == null ? void 0 : _b.metas)) {
        rawItems.push(...seriesRes.value.data.metas);
      }
      const normalizedQuery = query.toLowerCase();
      const seen = /* @__PURE__ */ new Set();
      const scored = [];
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
      const posts = [];
      for (const entry of paged) {
        const post = mapCinemetaItemToPost(entry.item);
        if (post) posts.push(post);
      }
      return posts;
    } catch (err) {
      throwProviderError("Cinejoy", "search", err);
    }
  });
}, "getSearchPosts");
exports.getPosts = getPosts;
exports.getSearchPosts = getSearchPosts;
// Annotate the CommonJS export names for ESM import in node:

