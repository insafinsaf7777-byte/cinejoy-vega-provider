import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import axios from "axios";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = __dirname;
const providerRoot = path.resolve(rootDir, "..");
const distCinejoyDir = path.join(providerRoot, "dist", "cinejoy");
const assetsDir = path.join(providerRoot, "assets");
const zipPath = path.join(rootDir, "public", "downloads", "cinejoy-vega-provider.zip");

const ALLOWED_DIST_FILES = new Set([
  "catalog.js",
  "posts.js",
  "meta.js",
  "stream.js",
]);

const ALLOWED_ASSET_FILES = new Set([
  "cinejoy.svg",
  "cinejoy.png",
  "cinejoy-192.png",
]);

const providerContext = {
  axios,
  commonHeaders: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  },
};

function loadProviderModule(name: string) {
  const fullPath = path.join(distCinejoyDir, name);
  return require(fullPath);
}

function collectPackageFiles(dir: string, baseDir: string): { path: string; sizeBytes: number; category: string }[] {
  const results: { path: string; sizeBytes: number; category: string }[] = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "studio"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectPackageFiles(full, baseDir));
    } else {
      const rel = path.relative(baseDir, full).replace(/\\/g, "/");
      const sizeBytes = fs.statSync(full).size;
      let category = "config";
      if (rel.startsWith("dist/")) category = "compiled";
      else if (rel.startsWith("providers/")) category = "source";
      else if (rel.startsWith("assets/")) category = "asset";
      else if (rel.startsWith("scripts/")) category = "script";
      results.push({ path: rel, sizeBytes, category });
    }
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

function isTextFile(relPath: string): boolean {
  return /\.(json|ts|js|mjs|md|svg)$/i.test(relPath);
}

async function runValidationSuite() {
  const results: {
    name: string;
    category: string;
    passed: boolean;
    durationMs: number;
    detail: string;
  }[] = [];

  const check = async (name: string, category: string, fn: () => Promise<string>) => {
    const started = Date.now();
    try {
      const detail = await fn();
      results.push({ name, category, passed: true, durationMs: Date.now() - started, detail });
    } catch (err) {
      results.push({
        name,
        category,
        passed: false,
        durationMs: Date.now() - started,
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  };

  await check("Manifest schema & required fields", "Spec", async () => {
    const raw = JSON.parse(fs.readFileSync(path.join(providerRoot, "manifest.json"), "utf8"));
    if (!Array.isArray(raw)) throw new Error("manifest.json must be an array");
    const entry = raw.find((item: any) => item.value === "cinejoy");
    if (!entry) throw new Error("Missing cinejoy entry");
    for (const key of ["display_name", "value", "version", "icon", "type", "disabled"]) {
      if (!(key in entry)) throw new Error(`Missing required field: ${key}`);
    }
    if (entry.display_name !== "Cinejoy") throw new Error("display_name must be Cinejoy");
    if (!String(entry.icon).startsWith("https://cinejoy.pk/")) {
      throw new Error("icon must reference official cinejoy.pk logo");
    }
    return `v${entry.version} · type: ${entry.type} · hasSettings: ${String(entry.hasSettings)}`;
  });

  await check("Original Cinejoy logo assets", "Branding", async () => {
    const files = ["cinejoy.svg", "cinejoy.png", "cinejoy-192.png"];
    const summary: string[] = [];
    for (const f of files) {
      const p = path.join(assetsDir, f);
      if (!fs.existsSync(p) || fs.statSync(p).size === 0) throw new Error(`Missing assets/${f}`);
      summary.push(`${f} (${(fs.statSync(p).size / 1024).toFixed(1)} KB)`);
    }
    return summary.join(" · ");
  });

  await check("Compiled CommonJS bundles & version headers", "Build", async () => {
    const expected: Record<string, string[]> = {
      "catalog.js": ["catalog", "genres"],
      "posts.js": ["getPosts", "getSearchPosts"],
      "meta.js": ["getMeta"],
      "stream.js": ["getStream"],
    };
    for (const [file, exps] of Object.entries(expected)) {
      const fullPath = path.join(distCinejoyDir, file);
      if (!fs.existsSync(fullPath)) throw new Error(`Missing dist/cinejoy/${file}`);
      const content = fs.readFileSync(fullPath, "utf8");
      if (!content.startsWith("// @vega-provider cinejoy\n// @vega-version ")) {
        throw new Error(`${file} missing @vega-provider header comment`);
      }
      const mod = loadProviderModule(file);
      for (const exp of exps) {
        if (!(exp in mod)) throw new Error(`${file} missing export ${exp}`);
      }
    }
    return "4/4 ES2015 CJS bundles load cleanly with valid Vega headers";
  });

  await check("Catalog & genre definitions", "Catalog", async () => {
    const { catalog, genres } = loadProviderModule("catalog.js");
    if (!Array.isArray(catalog) || catalog.length < 8) throw new Error("Catalog feeds incomplete");
    if (!Array.isArray(genres) || genres.length < 30) throw new Error("Genre feeds incomplete");
    return `${catalog.length} primary feeds · ${genres.length} movie & TV genre feeds`;
  });

  await check("Popular Movies feed & pagination", "Catalog", async () => {
    const { getPosts } = loadProviderModule("posts.js");
    const page1 = await getPosts({ filter: "/catalog/movie/top", page: 1, providerValue: "cinejoy", providerContext });
    const page2 = await getPosts({ filter: "/catalog/movie/top", page: 2, providerValue: "cinejoy", providerContext });
    if (page1.length < 20 || page2.length < 20) throw new Error(`Insufficient results: p1=${page1.length}, p2=${page2.length}`);
    if (page1[0].id === page2[0].id) throw new Error("Pagination returned duplicate page");
    return `Page 1: ${page1.length} items (e.g. ${page1[0].title}) · Page 2: ${page2.length} items (e.g. ${page2[0].title})`;
  });

  await check("Latest Releases feed", "Catalog", async () => {
    const { getPosts } = loadProviderModule("posts.js");
    const latest = await getPosts({ filter: "/catalog/movie/year?latest=true", page: 1, providerValue: "cinejoy", providerContext });
    if (latest.length < 10) throw new Error(`Expected >= 10 latest releases, got ${latest.length}`);
    return `${latest.length} items · first: ${latest[0].title} (${latest[0].year || "n/a"})`;
  });

  await check("Movie search accuracy (Inception)", "Search", async () => {
    const { getSearchPosts } = loadProviderModule("posts.js");
    const res = await getSearchPosts({ searchQuery: "inception", page: 1, providerValue: "cinejoy", providerContext });
    if (!res.some((p: any) => p.id === "tt1375666")) throw new Error("Missing expected IMDb tt1375666");
    return `${res.length} ranked results · top match: ${res[0].title} (${res[0].year || "n/a"})`;
  });

  await check("TV series search accuracy (Breaking Bad)", "Search", async () => {
    const { getSearchPosts } = loadProviderModule("posts.js");
    const res = await getSearchPosts({ searchQuery: "breaking bad", page: 1, providerValue: "cinejoy", providerContext });
    if (!res.some((p: any) => p.id === "tt0903747" && p.type === "series")) {
      throw new Error("Missing expected series tt0903747");
    }
    return `${res.length} ranked results · top match: ${res[0].title} (${res[0].type})`;
  });

  await check("Partial title search (spider)", "Search", async () => {
    const { getSearchPosts } = loadProviderModule("posts.js");
    const res = await getSearchPosts({ searchQuery: "spider", page: 1, providerValue: "cinejoy", providerContext });
    if (res.length < 5) throw new Error(`Expected >= 5 partial matches, got ${res.length}`);
    return `${res.length} matches · top 3: ${res.slice(0, 3).map((r: any) => r.title).join(", ")}`;
  });

  await check("Movie metadata & cast (Inception)", "Metadata", async () => {
    const { getMeta } = loadProviderModule("meta.js");
    const meta = await getMeta({ link: "https://v3-cinemeta.strem.io/meta/movie/tt1375666.json", providerContext });
    if (!meta.title || !meta.poster || !meta.synopsis || !meta.tmdbId) throw new Error("Incomplete metadata");
    return `${meta.title} · TMDB ${meta.tmdbId} · IMDb ${meta.rating} · ${meta.runtime} · ${meta.cast?.length || 0} cast`;
  });

  await check("TV seasons & episodes (Breaking Bad)", "Metadata", async () => {
    const { getMeta } = loadProviderModule("meta.js");
    const meta = await getMeta({ link: "https://v3-cinemeta.strem.io/meta/series/tt0903747.json", providerContext });
    const totalEps = meta.linkList.reduce((sum: number, s: any) => sum + (s.directLinks?.length || 0), 0);
    if (meta.linkList.length < 5 || totalEps < 50) throw new Error(`Unexpected count: ${meta.linkList.length} seasons / ${totalEps} episodes`);
    return `${meta.linkList.length} seasons · ${totalEps} aired episodes with thumbnails & descriptions`;
  });

  await check("Cinejoy subtitles API", "Playback", async () => {
    const { fetchSubtitles } = loadProviderModule("stream.js");
    const subs = await fetchSubtitles({ tmdbId: "27205", isMovie: true }, providerContext);
    if (subs.length === 0) throw new Error("subs.wing.st/subtitles returned no tracks");
    const langs = [...new Set(subs.map((s: any) => s.language))].slice(0, 8).join(", ");
    return `${subs.length} tracks · languages include ${langs}`;
  });

  await check("Downloadable ZIP integrity", "Package", async () => {
    if (!fs.existsSync(zipPath)) throw new Error("ZIP archive not found");
    const stat = fs.statSync(zipPath);
    if (stat.size < 10000) throw new Error("ZIP archive unexpectedly small");
    return `cinejoy-vega-provider.zip · ${(stat.size / 1024).toFixed(1)} KB`;
  });

  const passed = results.filter((r) => r.passed).length;
  return {
    checkedAt: new Date().toISOString(),
    passed,
    total: results.length,
    failed: results.length - passed,
    results,
  };
}

async function start() {
  const app = express();
  app.use(express.json());

  // CORS for direct Vega manifest fetching
  app.use("/vega", (_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    next();
  });

  app.get("/vega/manifest.json", (_req, res) => {
    res.sendFile(path.join(providerRoot, "manifest.json"));
  });

  app.get("/vega/dist/cinejoy/:file", (req, res) => {
    const file = req.params.file;
    if (!ALLOWED_DIST_FILES.has(file)) {
      res.status(404).json({ error: "Module not found" });
      return;
    }
    res.type("application/javascript").sendFile(path.join(distCinejoyDir, file));
  });

  app.get("/vega/assets/:file", (req, res) => {
    const file = req.params.file;
    if (!ALLOWED_ASSET_FILES.has(file)) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }
    res.sendFile(path.join(assetsDir, file));
  });

  app.get("/api/download/cinejoy-vega-provider.zip", (_req, res) => {
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: "ZIP archive not found" });
      return;
    }
    res.download(zipPath, "cinejoy-vega-provider.zip");
  });

  app.get("/api/package/info", async (_req, res) => {
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(providerRoot, "manifest.json"), "utf8"));
      const files = collectPackageFiles(providerRoot, providerRoot);
      const exists = fs.existsSync(zipPath);
      const buf = exists ? fs.readFileSync(zipPath) : Buffer.alloc(0);
      const sha256 = exists ? crypto.createHash("sha256").update(buf).digest("hex") : "";
      res.json({
        manifest,
        zip: {
          filename: "cinejoy-vega-provider.zip",
          sizeBytes: buf.length,
          sha256,
          downloadUrl: "/api/download/cinejoy-vega-provider.zip",
        },
        fileCount: files.length,
        files,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Failed to load package info" });
    }
  });

  app.get("/api/package/file", (req, res) => {
    const requested = String(req.query.path || "");
    if (!requested || requested.includes("\0")) {
      res.status(400).json({ error: "Missing file path" });
      return;
    }
    const resolved = path.resolve(providerRoot, requested);
    if (!resolved.startsWith(providerRoot + path.sep) || /(^|[\\/])(\.[^\\/]*|node_modules|studio)([\\/]|$)/.test(path.relative(providerRoot, resolved))) {
      res.status(403).json({ error: "Forbidden path" });
      return;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.status(404).json({ error: "File not found" });
      return;
    }
    const rel = path.relative(providerRoot, resolved).replace(/\\/g, "/");
    if (!isTextFile(rel)) {
      res.json({
        path: rel,
        binary: true,
        sizeBytes: fs.statSync(resolved).size,
        content: "",
        previewUrl: rel.startsWith("assets/") ? `/vega/${rel}` : undefined,
      });
      return;
    }
    const content = fs.readFileSync(resolved, "utf8");
    res.json({
      path: rel,
      binary: false,
      sizeBytes: Buffer.byteLength(content, "utf8"),
      content,
    });
  });

  app.get("/api/catalogs", (_req, res) => {
    const { catalog, genres } = loadProviderModule("catalog.js");
    res.json({ catalog, genres });
  });

  app.get("/api/posts", async (req, res) => {
    try {
      const filter = String(req.query.filter || "/catalog/movie/top");
      const page = Math.max(1, Number(req.query.page) || 1);
      const { getPosts } = loadProviderModule("posts.js");
      const items = await getPosts({
        filter,
        page,
        providerValue: "cinejoy",
        providerContext,
      });
      res.json({ filter, page, count: items.length, items });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Catalog request failed" });
    }
  });

  app.get("/api/search", async (req, res) => {
    try {
      const q = String(req.query.q || "").trim();
      const page = Math.max(1, Number(req.query.page) || 1);
      const mediaType = String(req.query.type || "all");
      if (!q) {
        res.json({ query: "", page, count: 0, movieCount: 0, seriesCount: 0, items: [] });
        return;
      }
      const { getSearchPosts } = loadProviderModule("posts.js");
      const allItems = await getSearchPosts({
        searchQuery: q,
        page,
        providerValue: "cinejoy",
        providerContext,
      });
      const movieCount = allItems.filter((i: any) => i.type === "movie").length;
      const seriesCount = allItems.filter((i: any) => i.type === "series").length;
      const filtered =
        mediaType === "movie"
          ? allItems.filter((i: any) => i.type === "movie")
          : mediaType === "series"
            ? allItems.filter((i: any) => i.type === "series")
            : allItems;

      res.json({
        query: q,
        page,
        count: filtered.length,
        movieCount,
        seriesCount,
        cinejoySearchUrl: `https://cinejoy.pk/search/${encodeURIComponent(q)}`,
        items: filtered,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Search request failed" });
    }
  });

  app.get("/api/meta", async (req, res) => {
    try {
      const link = String(req.query.link || "");
      if (!link || (!link.includes("cinemeta.strem.io") && !/^tt\d+$/.test(link))) {
        res.status(400).json({ error: "Invalid metadata link" });
        return;
      }
      const { getMeta } = loadProviderModule("meta.js");
      const meta = await getMeta({ link, providerContext });
      res.json(meta);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Metadata lookup failed" });
    }
  });

  app.get("/api/subtitles", async (req, res) => {
    try {
      const { fetchSubtitles } = loadProviderModule("stream.js");
      const subtitles = await fetchSubtitles(
        {
          tmdbId: String(req.query.tmdbId || ""),
          isMovie: String(req.query.type || "movie") !== "series",
          season: req.query.season ? String(req.query.season) : undefined,
          episode: req.query.episode ? String(req.query.episode) : undefined,
        },
        providerContext
      );
      res.json({
        subtitleCount: subtitles.length,
        subtitleLanguages: [...new Set(subtitles.map((s: any) => s.language))].filter(Boolean),
        sampleSubtitles: subtitles.slice(0, 12),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Subtitle lookup failed" });
    }
  });

  app.post("/api/validate", async (_req, res) => {
    try {
      const report = await runValidationSuite();
      res.json(report);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Validation failed" });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const clientDist = path.join(rootDir, "dist");
    app.use(express.static(clientDist));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(clientDist, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Cinejoy Vega Provider Studio listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
