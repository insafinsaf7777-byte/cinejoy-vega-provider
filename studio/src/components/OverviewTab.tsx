import { Download, Play, CheckCircle2, XCircle, Loader2, ArrowUpRight, Copy, Check } from "lucide-react";
import { useState } from "react";
import type { ActiveTab, PackageInfo, ValidationReport } from "../types";

interface OverviewTabProps {
  packageInfo: PackageInfo | null;
  validation: ValidationReport | null;
  validating: boolean;
  onRunValidation: () => void;
  onNavigate: (tab: ActiveTab) => void;
}

export function OverviewTab({
  packageInfo,
  validation,
  validating,
  onRunValidation,
  onNavigate,
}: OverviewTabProps) {
  const [copiedSha, setCopiedSha] = useState(false);

  const handleCopySha = async () => {
    if (!packageInfo?.zip.sha256) return;
    await navigator.clipboard.writeText(packageInfo.zip.sha256);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 1800);
  };

  const providerEntry = packageInfo?.manifest.find((m) => m.value === "cinejoy");
  const zipSizeKb = packageInfo ? `${(packageInfo.zip.sizeBytes / 1024).toFixed(1)} KB` : "—";

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-8 flex flex-col justify-between p-8 rounded-xl bg-[#101215] border border-white/[0.08]">
          <div className="space-y-5">
            <p className="text-xs font-medium text-[#95FF50]">
              Vega Provider · Version {providerEntry?.version || "1.1.0"}
            </p>
            <h1
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#F2F4F7] tracking-tight leading-[1.08]"
              style={{ textWrap: "balance" }}
            >
              Complete Cinejoy Provider Package for Vega
            </h1>
            <p className="text-[15px] leading-relaxed text-[#B0B7C4] max-w-2xl">
              Built with the exact original logo from cinejoy.pk, 11 primary catalog feeds, 41 movie
              and TV genre feeds, ranked movie and series search, full episode metadata, subtitle lookup, and CommonJS bundles compiled for Vega. Public-domain films play from the Internet Archive.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-8">
            <a
              href="/api/download/cinejoy-vega-provider.zip"
              download="cinejoy-vega-provider.zip"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#95FF50] text-[#08090B] text-sm font-semibold hover:bg-[#79E038] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download ZIP ({zipSizeKb})</span>
            </a>

            <button
              onClick={onRunValidation}
              disabled={validating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16191E] border border-white/15 text-[#F2F4F7] text-sm font-medium hover:border-[#95FF50]/60 hover:text-[#95FF50] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {validating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{validating ? "Running Checks..." : "Run Validation Suite"}</span>
            </button>

            <button
              onClick={() => onNavigate("catalog")}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-[#B0B7C4] hover:text-[#F2F4F7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Browse Live Catalog</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Original Branding Identity Card */}
        <div className="lg:col-span-4 flex flex-col justify-between p-8 rounded-xl bg-[#101215] border border-white/[0.08]">
          <div className="flex items-center gap-5">
            <div className="w-24 h-24 rounded-xl bg-[#050505] border border-white/10 p-3 flex items-center justify-center shrink-0">
              <img
                src="/cinejoy/pwa-512.png"
                alt="Original Cinejoy logo from cinejoy.pk"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-[#F2F4F7]">Cinejoy</h2>
              <p className="text-xs text-[#9AA2B1] mt-1">Original website mark</p>
              <a
                href="https://cinejoy.pk/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#95FF50] hover:underline mt-2"
              >
                <span>cinejoy.pk</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#8E96A4]">Theme Color</span>
              <span className="font-mono text-[#F2F4F7] flex items-center gap-2">
                <span
                  className="inline-block w-3 h-3 rounded-sm border border-white/20"
                  style={{ backgroundColor: "#95FF50" }}
                />
                #95FF50
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8E96A4]">Assets Included</span>
              <span className="font-mono text-[#F2F4F7]">SVG · 192 · 512 PNG</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#8E96A4] shrink-0">SHA-256</span>
              <button
                onClick={handleCopySha}
                className="inline-flex items-center gap-1.5 font-mono text-[#C5CBD6] hover:text-[#95FF50] transition-colors cursor-pointer min-w-0"
                title={packageInfo?.zip.sha256 || ""}
              >
                <span className="truncate">
                  {packageInfo?.zip.sha256 ? `${packageInfo.zip.sha256.slice(0, 14)}…` : "—"}
                </span>
                {copiedSha ? <Check className="w-3.5 h-3.5 text-[#95FF50] shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl bg-[#101215] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <div className="p-6">
          <p className="text-xs text-[#9AA2B1]">Catalog &amp; Genre Feeds</p>
          <p className="font-display text-3xl font-semibold text-[#F2F4F7] mt-1.5 tabular-nums">
            52
          </p>
          <p className="text-xs text-[#8E96A4] mt-1">11 primary · 41 genres</p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[#9AA2B1]">Playback</p>
          <p className="font-display text-3xl font-semibold text-[#F2F4F7] mt-1.5">Free films</p>
          <p className="text-xs text-[#8E96A4] mt-1">Public-domain titles only</p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[#9AA2B1]">Live Validation</p>
          <p className="font-display text-3xl font-semibold text-[#95FF50] mt-1.5 tabular-nums">
            {validation ? `${validation.passed}/${validation.total}` : "—"}
          </p>
          <p className="text-xs text-[#8E96A4] mt-1">
            {validation ? `${validation.failed} failed checks` : "Run suite to verify"}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[#9AA2B1]">Compiled Modules</p>
          <p className="font-display text-3xl font-semibold text-[#F2F4F7] mt-1.5 tabular-nums">
            4
          </p>
          <p className="text-xs text-[#8E96A4] mt-1">
            {packageInfo ? `${packageInfo.fileCount} files in ZIP` : "ES2015 CommonJS"}
          </p>
        </div>
      </section>

      {/* Live Validation Results Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F2F4F7]">
              Live Verification Results
            </h2>
            <p className="text-sm text-[#9AA2B1] mt-1">
              Executed directly against the compiled CommonJS bundles in{" "}
              <span className="font-mono text-xs text-[#C5CBD6]">dist/cinejoy/</span> and live Cinejoy endpoints.
            </p>
          </div>
          {validation && (
            <p className="text-xs font-mono text-[#8E96A4] tabular-nums">
              Checked {new Date(validation.checkedAt).toLocaleTimeString()}
            </p>
          )}
        </div>

        <div className="overflow-x-auto border border-white/[0.08] rounded-xl bg-[#101215]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#9AA2B1]">
                <th className="py-3 px-4 w-24">Result</th>
                <th className="py-3 px-4">Check</th>
                <th className="py-3 px-4 hidden md:table-cell">Category</th>
                <th className="py-3 px-4">Verified Output</th>
                <th className="py-3 px-4 text-right w-24">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {validating && !validation && (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center text-[#9AA2B1]">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2 text-[#95FF50]" />
                    Running live checks across catalog, search, metadata, and subtitles...
                  </td>
                </tr>
              )}
              {!validating && !validation && (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center text-[#9AA2B1]">
                    Click Run Validation Suite to execute live verification tests.
                  </td>
                </tr>
              )}
              {validation?.results.map((check) => (
                <tr key={check.name} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap">
                    {check.passed ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#95FF50]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Pass
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400">
                        <XCircle className="w-3.5 h-3.5" />
                        Fail
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#F2F4F7] whitespace-nowrap">
                    {check.name}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#9AA2B1] hidden md:table-cell whitespace-nowrap">
                    {check.category}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#C5CBD6] font-mono">
                    {check.detail}
                  </td>
                  <td className="py-3 px-4 text-right text-xs font-mono text-[#9AA2B1] tabular-nums whitespace-nowrap">
                    {check.durationMs} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
