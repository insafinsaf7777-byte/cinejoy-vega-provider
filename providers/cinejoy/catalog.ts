import { Catalog } from "../types";

export const catalog: Catalog[] = [
  {
    title: "Free to Watch (Public Domain)",
    filter: "/public-domain",
  },
  {
    title: "Featured Movies",
    filter: "/catalog/movie/imdbRating",
    hero: true,
  },
  {
    title: "Trending Movies",
    filter: "/catalog/movie/top?sort=trending",
  },
  {
    title: "Trending TV Shows",
    filter: "/catalog/series/top?sort=trending",
  },
  {
    title: "Popular Movies",
    filter: "/catalog/movie/top",
  },
  {
    title: "Popular TV Shows",
    filter: "/catalog/series/top",
  },
  {
    title: "Top Rated Movies",
    filter: "/catalog/movie/imdbRating?sort=rating",
  },
  {
    title: "Top Rated TV Shows",
    filter: "/catalog/series/imdbRating?sort=rating",
  },
  {
    title: "Latest Movie Releases",
    filter: "/catalog/movie/year?latest=true",
  },
  {
    title: "Latest TV Releases",
    filter: "/catalog/series/year?latest=true",
  },
  {
    title: "Featured TV Shows",
    filter: "/catalog/series/imdbRating",
  },
];

const MOVIE_GENRES = [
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
  "Western",
];

const SERIES_GENRES = [
  ...MOVIE_GENRES,
  "Reality-TV",
  "Talk-Show",
  "Game-Show",
];

export const genres: Catalog[] = [
  ...MOVIE_GENRES.map((genre) => ({
    title: `${genre} (Movies)`,
    filter: `/catalog/movie/top/genre=${encodeURIComponent(genre)}`,
  })),
  ...SERIES_GENRES.map((genre) => ({
    title: `${genre} (TV)`,
    filter: `/catalog/series/top/genre=${encodeURIComponent(genre)}`,
  })),
];
