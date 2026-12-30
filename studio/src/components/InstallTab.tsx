import { useState } from "react";
import { Copy, Check, Download, ExternalLink } from "lucide-react";
import type { PackageInfo } from "../types";

interface InstallTabProps {
  packageInfo: PackageInfo | null;
}

export function InstallTab({ packageInfo }: InstallTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const liveManifestUrl =
    typeof window !== "undefined" ? `${window.location.origin}/vega/manifest.json` : "/vega/manifest.json";

  const manifestJson = JSON.stringify(
    packageInfo?.manifest || [
      {
        display_name: "Cinejoy",
        value: "cinejoy",
        version: "1.0.1",
        icon: "https://cinejoy.pk/pwa-512.png",
        type: "global",
        disabled: false,
        hasSettings: false,
      },
    ],
    null,
    2
  );

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#F2F4F7]">
          Vega Installation Guide
        </h2>
        <p className="text-sm text-[#9AA2B1] mt-1">
          Add the validated Cinejoy provider package to Vega App on Android mobile or Android TV.
        </p>
      </div>

      {/* Direct Manifest URL */}
      <section className="p-6 rounded-xl bg-[#101215] border border-white/[0.08] space-y-3">
        <h3 className="font-display text-lg font-semibold text-[#F2F4F7]">
          01. Hosted Manifest Endpoint
        </h3>
        <p className="text-sm text-[#B0B7C4]">
          This server hosts the validated manifest, original logo assets, and compiled CommonJS bundles directly with CORS enabled for testing.
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <code className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/10 font-mono text-xs text-[#95FF50] truncate">
            {liveManifestUrl}
          </code>
          <button
            onClick={() => copyText("url", liveManifestUrl)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F2F4F7] hover:border-[#95FF50]/60 hover:text-[#95FF50] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedId === "url" ? <Check className="w-3.5 h-3.5 text-[#95FF50]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedId === "url" ? "Copied" : "Copy URL"}</span>
          </button>
          <a
            href="/vega/manifest.json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F2F4F7] hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Recommended GitHub Hosting Steps */}
      <section className="p-6 rounded-xl bg-[#101215] border border-white/[0.08] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-[#F2F4F7]">
            02. Permanent Installation via GitHub
          </h3>
          <a
            href="/api/download/cinejoy-vega-provider.zip"
            download="cinejoy-vega-provider.zip"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#95FF50] text-[#08090B] text-xs font-semibold hover:bg-[#79E038] transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download ZIP</span>
          </a>
        </div>

        <ol className="space-y-3 text-sm text-[#C5CBD6] list-decimal list-inside leading-relaxed">
          <li>Download and extract <span className="font-mono text-xs text-[#F2F4F7]">cinejoy-vega-provider.zip</span>.</li>
          <li>Push the contents of <span className="font-mono text-xs text-[#F2F4F7]">cinejoy-vega-provider/</span> to a public GitHub repository so <span className="font-mono text-xs text-[#F2F4F7]">manifest.json</span> and <span className="font-mono text-xs text-[#F2F4F7]">dist/cinejoy/*.js</span> sit at the repository root.</li>
          <li>Open Vega App and navigate to <strong className="text-[#F2F4F7] font-medium">Settings → Provider Manager → Available Providers</strong>.</li>
          <li>Paste <span className="font-mono text-xs text-[#F2F4F7]">https://github.com/insafinsaf7777-byte/cinejoy-vega-provider</span>.</li>
          <li>Enable <strong className="text-[#F2F4F7] font-medium">Cinejoy</strong> and return to the home screen to browse Movies, TV Shows, Trending, Popular, Top Rated, Latest Releases, and Genres.</li>
        </ol>
      </section>

      {/* Validated Manifest Preview */}
      <section className="p-6 rounded-xl bg-[#101215] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-[#F2F4F7]">
            03. Validated manifest.json
          </h3>
          <button
            onClick={() => copyText("manifest", manifestJson)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 text-xs font-medium text-[#F2F4F7] hover:border-[#95FF50]/60 hover:text-[#95FF50] transition-colors cursor-pointer"
          >
            {copiedId === "manifest" ? <Check className="w-3.5 h-3.5 text-[#95FF50]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedId === "manifest" ? "Copied" : "Copy JSON"}</span>
          </button>
        </div>
        <pre className="p-4 rounded-lg bg-[#08090B] border border-white/[0.08] font-mono text-xs leading-relaxed text-[#D7DCE4] overflow-x-auto">
          {manifestJson}
        </pre>
      </section>

      {/* Local rebuild commands */}
      <section className="p-6 rounded-xl bg-[#101215] border border-white/[0.08] space-y-3">
        <h3 className="font-display text-lg font-semibold text-[#F2F4F7]">
          04. Local Rebuild &amp; Live Testing
        </h3>
        <pre className="p-4 rounded-lg bg-[#08090B] border border-white/[0.08] font-mono text-xs leading-relaxed text-[#D7DCE4] overflow-x-auto">
{`npm install
npm run build
npm run validate`}
        </pre>
        <p className="text-xs leading-relaxed text-[#9AA2B1]">
          Playback is not included: this provider has no video source. Catalog, search, metadata and subtitle lookup are tested live.
        </p>
      </section>
    </div>
  );
}
