import esbuild from "esbuild";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const manifestPath = path.join(rootDir, "manifest.json");
const providersDir = path.join(rootDir, "providers");
const distDir = path.join(rootDir, "dist");

function extractManifestProviders(parsed) {
  const items = Array.isArray(parsed)
    ? parsed
    : parsed && Array.isArray(parsed.providers)
      ? parsed.providers
      : [];
  return items.filter((entry) => entry && !(entry.type === "source" && !entry.value));
}

function createProviderHeader(entry) {
  if (
    !entry ||
    typeof entry.value !== "string" ||
    typeof entry.version !== "string" ||
    !/^[A-Za-z0-9_.-]+$/.test(entry.value) ||
    !/^[A-Za-z0-9_.+-]+$/.test(entry.version)
  ) {
    throw new Error("Each built provider needs a valid manifest ID and version");
  }
  return `// @vega-provider ${entry.value}\n// @vega-version ${entry.version}\n`;
}

function transformExportsForReactNative(code) {
  let out = code.replace(/require\(['"]node:.*?['"]\)/g, "{}");
  const exportMatch = out.match(/__export\((\w+),\s*\{([^}]+)\}\);/);
  if (exportMatch) {
    const exportsContent = exportMatch[2];
    const exportEntries = exportsContent
      .split(",")
      .map((entry) => {
        const match = entry.trim().match(/(\w+):\s*\(\)\s*=>\s*(\w+)/);
        return match ? { exportName: match[1], localName: match[2] } : null;
      })
      .filter(Boolean);

    out = out.replace(/module\.exports\s*=\s*__toCommonJS\((\w+)\);/g, "");
    const directExports = exportEntries
      .map(({ exportName, localName }) => `exports.${exportName} = ${localName};`)
      .join("\n");

    if (out.includes("// Annotate the CommonJS export names for ESM import in node:")) {
      out = out.replace(
        /\/\/ Annotate the CommonJS export names for ESM import in node:/,
        `${directExports}\n// Annotate the CommonJS export names for ESM import in node:`
      );
    } else {
      out += `\n${directExports}\n`;
    }
  }
  out = out.replace(/0\s*&&\s*\(module\.exports\s*=\s*\{[^}]*\}\);?/g, "");
  return out;
}

async function main() {
  const manifest = extractManifestProviders(JSON.parse(fs.readFileSync(manifestPath, "utf8")));
  const cinejoyEntry = manifest.find((entry) => entry.value === "cinejoy");
  if (!cinejoyEntry) {
    throw new Error("manifest.json is missing entry with value 'cinejoy'");
  }
  const header = createProviderHeader(cinejoyEntry);

  const outProviderDir = path.join(distDir, "cinejoy");
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(outProviderDir, { recursive: true });

  const modules = ["catalog", "posts", "meta", "stream"];
  const built = [];

  for (const mod of modules) {
    const entryFile = path.join(providersDir, "cinejoy", `${mod}.ts`);
    if (!fs.existsSync(entryFile)) throw new Error(`Missing source file: ${entryFile}`);

    const result = await esbuild.build({
      entryPoints: [entryFile],
      bundle: true,
      platform: "node",
      format: "cjs",
      target: "es2015",
      write: false,
      external: [],
      minify: false,
      keepNames: true,
      treeShaking: true,
      outfile: `${mod}.js`,
    });

    const transformed = header + transformExportsForReactNative(result.outputFiles[0].text);
    const outPath = path.join(outProviderDir, `${mod}.js`);
    fs.writeFileSync(outPath, transformed, "utf8");
    built.push({ module: `${mod}.js`, bytes: Buffer.byteLength(transformed, "utf8") });
  }

  console.log(`Built ${built.length} Cinejoy Vega modules:`);
  for (const item of built) {
    console.log(`  dist/cinejoy/${item.module} (${(item.bytes / 1024).toFixed(2)} KB)`);
  }
}

main().catch((err) => {
  console.error("Build failed:", err);
  process.exit(1);
});
