// @vega-provider cinejoy
// @vega-version 1.1.3
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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

// providers/cinejoy/catalog.ts
var catalog_exports = {};
__export(catalog_exports, {
  catalog: () => catalog,
  genres: () => genres
});

var catalog = [
  {
    title: "Free to Watch (Public Domain)",
    filter: "/public-domain"
  },
  {
    title: "Featured Movies",
    filter: "/catalog/movie/imdbRating",
    hero: true
  },
  {
    title: "Trending Movies",
    filter: "/catalog/movie/top?sort=trending"
  },
  {
    title: "Trending TV Shows",
    filter: "/catalog/series/top?sort=trending"
  },
  {
    title: "Popular Movies",
    filter: "/catalog/movie/top"
  },
  {
    title: "Popular TV Shows",
    filter: "/catalog/series/top"
  },
  {
    title: "Top Rated Movies",
    filter: "/catalog/movie/imdbRating?sort=rating"
  },
  {
    title: "Top Rated TV Shows",
    filter: "/catalog/series/imdbRating?sort=rating"
  },
  {
    title: "Latest Movie Releases",
    filter: "/catalog/movie/year?latest=true"
  },
  {
    title: "Latest TV Releases",
    filter: "/catalog/series/year?latest=true"
  },
  {
    title: "Featured TV Shows",
    filter: "/catalog/series/imdbRating"
  }
];
var MOVIE_GENRES = [
  "Action",
  "Adventure",
  "Animation",
  "Biography",
  "Comedy",
  "Crime",
  "Documentary",
  "Drama",
  "Family",
  "Fantasy",
  "History",
  "Horror",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Sport",
  "Thriller",
  "War",
  "Western"
];
var SERIES_GENRES = [
  ...MOVIE_GENRES,
  "Reality-TV",
  "Talk-Show",
  "Game-Show"
];
var genres = [
  ...MOVIE_GENRES.map((genre) => ({
    title: `${genre} (Movies)`,
    filter: `/catalog/movie/top/genre=${encodeURIComponent(genre)}`
  })),
  ...SERIES_GENRES.map((genre) => ({
    title: `${genre} (TV)`,
    filter: `/catalog/series/top/genre=${encodeURIComponent(genre)}`
  }))
];
exports.catalog = catalog;
exports.genres = genres;
// Annotate the CommonJS export names for ESM import in node:

