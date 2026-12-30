import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

async function runTests() {
  const axios = require("axios");
  const results = [];

  const check = async (name, fn) => {
    const started = Date.now();
    try {
      const detail = await fn();
      results.push({ name, passed: true, durationMs: Date.now() - started, detail });
      console.log(`PASS  ${name} (${Date.now() - started}ms) - ${detail}`);
    } catch (err) {
      results.push({
        name,
        passed: false,
        durationMs: Date.now() - started,
        detail: err instanceof Error ? err.message : String(err),
      });
      console.error(`FAIL  ${name} (${Date.now() - started}ms) - ${err}`);
    }
  };

  const providerContext = {
    axios,
    commonHeaders: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
  };

  await check("Manifest schema & fields", async () => {
    const raw = JSON.parse(fs.readFileSync(path.join(rootDir, "manifest.json"), "utf8"));
    if (!Array.isArray(raw)) throw new Error("manifest.json must be an array");
    const entry = raw.find((item) => item.value === "cinejoy");
    if (!entry) throw new Error("Missing cinejoy entry");
    const required = ["display_name", "value", "version", "icon", "type", "disabled"];
    for (const key of required) {
      if (!(key in entry)) throw new Error(`Missing required field: ${key}`);
    }
    if (raw.length !== 1) throw new Error("Every manifest entry must be a provider");
    if (entry.display_name !== "Cinejoy") throw new Error("display_name must be Cinejoy");
    if (!entry.icon.startsWith("https://cinejoy.pk/")) {
      throw new Error("icon must reference official cinejoy.pk logo");
    }
    return `version ${entry.version}, type ${entry.type}, hasSettings=${entry.hasSettings}`;
  });

  await check("Original logo assets present", async () => {
    const files = ["cinejoy.svg", "cinejoy.png", "cinejoy-192.png"];
    for (const f of files) {
      const p = path.join(rootDir, "assets", f);
      if (!fs.existsSync(p) || fs.statSync(p).size === 0) {
        throw new Error(`Missing asset: assets/${f}`);
      }
    }
    return files.map((f) => `${f} (${(fs.statSync(path.join(rootDir, "assets", f)).size / 1024).toFixed(1)}KB)`).join(", ");
  });

  await check("Compiled CJS bundles & Vega headers", async () => {
    const expected = {
      "catalog.js": ["catalog", "genres"],
      "posts.js": ["getPosts", "getSearchPosts"],
      "meta.js": ["getMeta"],
      "stream.js": ["getStream"],
    };
    for (const [file, exportsList] of Object.entries(expected)) {
      const fullPath = path.join(rootDir, "dist", "cinejoy", file);
      if (!fs.existsSync(fullPath)) throw new Error(`Missing ${file}`);
      const src = fs.readFileSync(fullPath, "utf8");
      if (!src.startsWith("// @vega-provider cinejoy\n// @vega-version ")) {
        throw new Error(`${file} missing Vega version header comment`);
      }
      const { version } = JSON.parse(fs.readFileSync(path.join(rootDir, "manifest.json"), "utf8")).find((e) => e.value === "cinejoy");
      if (!src.includes(`// @vega-version ${version}\n`)) {
        throw new Error(`${file} was built for another version; run npm run build`);
      }
      const mod = require(fullPath);
      for (const exp of exportsList) {
        if (!(exp in mod)) throw new Error(`${file} missing export ${exp}`);
      }
    }
    return "4/4 modules load cleanly in CommonJS with valid Vega headers";
  });

  await check("Catalog & genres exports", async () => {
    const { catalog, genres } = require(path.join(rootDir, "dist", "cinejoy", "catalog.js"));
    if (!Array.isArray(catalog) || catalog.length < 8) throw new Error("Catalog incomplete");
    if (!Array.isArray(genres) || genres.length < 30) throw new Error("Genres incomplete");
    return `${catalog.length} catalogs, ${genres.length} genre feeds`;
  });

  await check("Live Popular Movies catalog + pagination", async () => {
    const { getPosts } = require(path.join(rootDir, "dist", "cinejoy", "posts.js"));
    const page1 = await getPosts({
      filter: "/catalog/movie/top",
      page: 1,
      providerValue: "cinejoy",
      providerContext,
    });
    const page2 = await getPosts({
      filter: "/catalog/movie/top",
      page: 2,
      providerValue: "cinejoy",
      providerContext,
    });
    if (page1.length < 20) throw new Error(`Expected >= 20 movies, got ${page1.length}`);
    if (page2.length < 20) throw new Error(`Expected >= 20 movies on page 2, got ${page2.length}`);
    if (page1[0].id === page2[0].id) throw new Error("Page 2 duplicated page 1");
    return `page 1: ${page1.length} (${page1[0].title}), page 2: ${page2.length} (${page2[0].title})`;
  });

  await check("Live movie search (Inception)", async () => {
    const { getSearchPosts } = require(path.join(rootDir, "dist", "cinejoy", "posts.js"));
    const res = await getSearchPosts({
      searchQuery: "inception",
      page: 1,
      providerValue: "cinejoy",
      providerContext,
    });
    if (!res.some((p) => p.id === "tt1375666")) throw new Error("Missing Inception tt1375666");
    return `${res.length} matches, top hit: ${res[0].title} (${res[0].year})`;
  });

  await check("Live TV search (Breaking Bad)", async () => {
    const { getSearchPosts } = require(path.join(rootDir, "dist", "cinejoy", "posts.js"));
    const res = await getSearchPosts({
      searchQuery: "breaking bad",
      page: 1,
      providerValue: "cinejoy",
      providerContext,
    });
    if (!res.some((p) => p.id === "tt0903747" && p.type === "series")) {
      throw new Error("Missing Breaking Bad tt0903747");
    }
    return `${res.length} matches, top hit: ${res[0].title} (${res[0].type})`;
  });

  await check("Live movie metadata (Inception)", async () => {
    const { getMeta } = require(path.join(rootDir, "dist", "cinejoy", "meta.js"));
    const meta = await getMeta({
      link: "https://v3-cinemeta.strem.io/meta/movie/tt1375666.json",
      providerContext,
    });
    if (!meta.title || !meta.poster || !meta.synopsis || !meta.tmdbId) {
      throw new Error("Incomplete metadata fields");
    }
    return `${meta.title}, TMDB ${meta.tmdbId}, IMDb ${meta.rating}, ${meta.runtime}, ${meta.cast?.length || 0} cast`;
  });

  await check("Live TV episodes metadata (Breaking Bad)", async () => {
    const { getMeta } = require(path.join(rootDir, "dist", "cinejoy", "meta.js"));
    const meta = await getMeta({
      link: "https://v3-cinemeta.strem.io/meta/series/tt0903747.json",
      providerContext,
    });
    const totalEps = meta.linkList.reduce((acc, s) => acc + (s.directLinks?.length || 0), 0);
    if (meta.linkList.length < 5 || totalEps < 50) {
      throw new Error(`Expected >= 5 seasons & >= 50 episodes, got ${meta.linkList.length}/${totalEps}`);
    }
    return `${meta.linkList.length} seasons, ${totalEps} episodes`;
  });

  await check("Every catalog and genre feed returns titles", async () => {
    const { catalog, genres } = require(path.join(rootDir, "dist", "cinejoy", "catalog.js"));
    const { getPosts } = require(path.join(rootDir, "dist", "cinejoy", "posts.js"));
    const empty = [];
    for (const feed of [...catalog, ...genres]) {
      const posts = await getPosts({ filter: feed.filter, page: 1, providerValue: "cinejoy", providerContext });
      if (posts.length === 0) empty.push(feed.title);
    }
    if (empty.length) throw new Error(`Empty feeds: ${empty.join(", ")}`);
    return `${catalog.length + genres.length} feeds returned titles`;
  });

  await check("Network failure is reported, not shown as empty", async () => {
    const { getPosts, getSearchPosts } = require(path.join(rootDir, "dist", "cinejoy", "posts.js"));
    const offline = { ...providerContext, axios: { get: async () => { throw new Error("offline"); } } };
    for (const run of [
      () => getPosts({ filter: "/catalog/movie/top", page: 1, providerContext: offline }),
      () => getSearchPosts({ searchQuery: "batman", page: 1, providerContext: offline }),
    ]) {
      let message = "";
      try { await run(); } catch (e) { message = e.message; }
      if (!message.includes("offline")) throw new Error("Failure was hidden");
    }
    return "catalog and search both report the error";
  });

  await check("Live Cinejoy subtitles API (subs.wing.st)", async () => {
    const { fetchSubtitles } = require(path.join(rootDir, "dist", "cinejoy", "stream.js"));
    const subs = await fetchSubtitles({ tmdbId: "27205", isMovie: true }, providerContext);
    if (subs.length === 0) throw new Error("No subtitles returned for TMDB 27205");
    return `${subs.length} tracks returned (${[...new Set(subs.map((s) => s.language))].slice(0, 6).join(", ")})`;
  });

  await check("TV subtitles match the show, not a film with the same ID", async () => {
    const { fetchSubtitles } = require(path.join(rootDir, "dist", "cinejoy", "stream.js"));
    const subs = await fetchSubtitles({ tmdbId: "1396", isMovie: false, season: 1, episode: 1 }, providerContext);
    const matching = subs.filter((s) => /breaking.?bad|pilot/i.test(s.title)).length;
    if (matching < 5) throw new Error(`Only ${matching} of ${subs.length} tracks match Breaking Bad S1E1`);
    return `${subs.length} tracks for Breaking Bad S1E1`;
  });

  const play = async (link, type) => {
    const { getStream } = require(path.join(rootDir, "dist", "cinejoy", "stream.js"));
    return getStream({ link: JSON.stringify(link), type, providerContext });
  };
  const confirmVideo = async (stream) => {
    const res = await axios.get(stream.link, { headers: { Range: "bytes=0-1023" }, responseType: "arraybuffer", timeout: 30000 });
    if (Buffer.from(res.data).toString("latin1", 4, 8) !== "ftyp") throw new Error(`Not an MP4: ${stream.link}`);
  };

  await check("Public-domain films resolve to real MP4 video", async () => {
    const found = [];
    for (const imdbId of ["tt0063350", "tt0017925", "tt0017136"]) {
      const streams = await play({ imdbId, type: "movie" }, "movie");
      await confirmVideo(streams[0]);
      found.push(`${imdbId}: ${streams.length}`);
    }
    return found.join(", ");
  });

  await check("Public-domain TV episode resolves, other episodes do not", async () => {
    const streams = await play({ imdbId: "tt0043238", type: "series", season: "1", episode: "1" }, "series");
    await confirmVideo(streams[0]);
    let wrong = true;
    try { await play({ imdbId: "tt0043238", type: "series", season: "1", episode: "2" }, "series"); } catch { wrong = false; }
    if (wrong) throw new Error("Episode 2 returned episode 1's video");
    return streams[0].link;
  });

  await check("Titles without an authorized source give a clear error", async () => {
    for (const [link, type] of [[{ imdbId: "tt1375666", type: "movie" }, "movie"], [{ imdbId: "tt0903747", type: "series", season: "1", episode: "1" }, "series"]]) {
      let message = "";
      try { await play(link, type); } catch (e) { message = e.message; }
      if (!/no authorized video source/.test(message)) throw new Error(`Unexpected: ${message}`);
    }
    return "Inception and Breaking Bad are refused";
  });

  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSummary: ${results.length - failed}/${results.length} checks passed`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
