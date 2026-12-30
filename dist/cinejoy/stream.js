// @vega-provider cinejoy
// @vega-version 1.0.1
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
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

// providers/cinejoy/stream.ts
var stream_exports = {};
__export(stream_exports, {
  fetchSubtitles: () => fetchSubtitles,
  getStream: () => getStream
});

var CINEJOY_ORIGIN = "https://cinejoy.pk";
var SUBTITLES_ENDPOINT = "https://subs.wing.st/subtitles";
var DEFAULT_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Origin: CINEJOY_ORIGIN,
  Referer: `${CINEJOY_ORIGIN}/`
};
function mapSubtitleTrack(raw) {
  const uri = (raw == null ? void 0 : raw.url) || (raw == null ? void 0 : raw.file);
  if (!uri || typeof uri !== "string") return null;
  if (!/^https?:\/\//i.test(uri)) return null;
  const langRaw = String(raw.language || raw.lang || "en");
  const isVtt = raw.type === "vtt" || /\.vtt(\?|$)/i.test(uri);
  return {
    title: String(raw.display || raw.label || langRaw || "Subtitle"),
    language: langRaw.slice(0, 2).toLowerCase(),
    type: isVtt ? "text/vtt" : "application/x-subrip",
    uri
  };
}
__name(mapSubtitleTrack, "mapSubtitleTrack");
function fetchSubtitles(params, providerContext, signal) {
  return __async(this, null, function* () {
    var _a;
    if (!params.tmdbId) return [];
    try {
      const url = `${SUBTITLES_ENDPOINT}?tmdb=${encodeURIComponent(params.tmdbId)}${params.isMovie ? "" : `&type=tv&season=${encodeURIComponent(String(params.season || 1))}&episode=${encodeURIComponent(
        String(params.episode || 1)
      )}`}`;
      const res = yield providerContext.axios.get(url, {
        headers: __spreadValues(__spreadValues({}, DEFAULT_HEADERS), providerContext.commonHeaders || {}),
        timeout: 8e3,
        signal
      });
      const rawList = Array.isArray(res.data) ? res.data : Array.isArray((_a = res.data) == null ? void 0 : _a.subtitles) ? res.data.subtitles : [];
      const seen = /* @__PURE__ */ new Set();
      const tracks = [];
      for (const item of rawList) {
        const mapped = mapSubtitleTrack(item);
        if (mapped && !seen.has(mapped.uri)) {
          seen.add(mapped.uri);
          tracks.push(mapped);
        }
      }
      return tracks;
    } catch (e) {
      return [];
    }
  });
}
__name(fetchSubtitles, "fetchSubtitles");
var getStream = /* @__PURE__ */ __name(function(_params) {
  return __async(this, null, function* () {
    throw new Error("Cinejoy: no video source is configured. Browsing and search only.");
  });
}, "getStream");
exports.fetchSubtitles = fetchSubtitles;
exports.getStream = getStream;
// Annotate the CommonJS export names for ESM import in node:

