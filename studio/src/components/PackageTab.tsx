import { useEffect, useState } from "react";
import { Download, Copy, Check, FileCode2, FileJson, Image as ImageIcon, Loader2 } from "lucide-react";
import type { PackageFileEntry, PackageInfo } from "../types";

interface PackageTabProps {
  packageInfo: PackageInfo | null;
}

interface LoadedFile {
  path: string;
  binary: boolean;
  sizeBytes: number;
  content: string;
  previewUrl?: string;
}

const CATEGORY_ORDER: { key: PackageFileEntry["category"]; label: string }[] = [
  { key: "config", label: "Manifest & Config" },
  { key: "source", label: "Provider Source (TypeScript)" },
  { key: "compiled", label: "Compiled Vega Bundles (CJS)" },
  { key: "script", label: "Build & Validation Scripts" },
  { key: "asset", label: "Original Cinejoy Logo Assets" },
];

export function PackageTab({ packageInfo }: PackageTabProps) {
  const [selectedPath, setSelectedPath] = useState<string>("manifest.json");
  const [loadedFile, setLoadedFile] = useState<LoadedFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/package/file?path=${encodeURIComponent(selectedPath)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: LoadedFile) => {
        if (!cancelled) setLoadedFile(data);
      })
      .catch(() => {
        if (!cancelled) setLoadedFile(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPath]);

  const handleCopy = async () => {
    if (!loadedFile?.content) return;
    await navigator.clipboard.writeText(loadedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const files = packageInfo?.files || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F2F4F7]">
            Package Explorer
          </h2>
          <p className="text-sm text-[#9AA2B1] mt-1">
            Inspect every source file, validated <span className="font-mono text-xs text-[#C5CBD6]">manifest.json</span>, compiled CommonJS bundle, and original logo inside{" "}
            <span className="font-mono text-xs text-[#C5CBD6]">cinejoy-vega-provider.zip</span>.
          </p>
        </div>

        <a
          href="/api/download/cinejoy-vega-provider.zip"
          download="cinejoy-vega-provider.zip"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#95FF50] text-[#08090B] text-sm font-semibold hover:bg-[#79E038] transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <Download className="w-4 h-4" />
          <span>
            Download ZIP ({packageInfo ? `${(packageInfo.zip.sizeBytes / 1024).toFixed(1)} KB` : "—"})
          </span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.08] rounded-xl bg-[#101215] overflow-hidden">
        {/* File Tree */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-white/[0.08] max-h-[640px] overflow-y-auto p-3 space-y-5">
          {CATEGORY_ORDER.map((group) => {
            const groupFiles = files.filter((f) => f.category === group.key);
            if (groupFiles.length === 0) return null;
            return (
              <div key={group.key}>
                <h3 className="px-2.5 pb-1.5 text-xs font-medium text-[#8E96A4]">
                  {group.label}
                </h3>
                <div className="space-y-0.5">
                  {groupFiles.map((file) => {
                    const active = file.path === selectedPath;
                    const Icon = file.category === "asset"
                      ? ImageIcon
                      : file.path.endsWith(".json")
                        ? FileJson
                        : FileCode2;
                    return (
                      <button
                        key={file.path}
                        onClick={() => setSelectedPath(file.path)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? "bg-[#171D13] text-[#95FF50]"
                            : "text-[#C5CBD6] hover:bg-white/[0.04] hover:text-[#F2F4F7]"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span className="font-mono truncate">{file.path}</span>
                        </span>
                        <span className="text-[11px] font-mono text-[#7E8694] tabular-nums shrink-0">
                          {(file.sizeBytes / 1024).toFixed(1)}K
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>

        {/* File Viewer */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.08] bg-[#0D0F13]">
            <div className="min-w-0">
              <p className="font-mono text-xs text-[#F2F4F7] truncate">{selectedPath}</p>
              {loadedFile && (
                <p className="text-[11px] font-mono text-[#8E96A4] tabular-nums mt-0.5">
                  {loadedFile.sizeBytes.toLocaleString()} bytes
                </p>
              )}
            </div>
            {loadedFile && !loadedFile.binary && (
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-white/15 text-[#F2F4F7] hover:border-[#95FF50]/60 hover:text-[#95FF50] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#95FF50]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy File"}</span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-auto max-h-[580px] bg-[#0B0D10]">
            {loading ? (
              <div className="flex items-center justify-center py-20 text-sm text-[#9AA2B1]">
                <Loader2 className="w-4 h-4 animate-spin mr-2 text-[#95FF50]" />
                <span>Loading file contents...</span>
              </div>
            ) : loadedFile?.binary && loadedFile.previewUrl ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 gap-4">
                <div className="w-48 h-48 rounded-xl bg-[#050505] border border-white/10 p-6 flex items-center justify-center">
                  <img
                    src={loadedFile.previewUrl}
                    alt={loadedFile.path}
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-xs text-[#9AA2B1] font-mono">
                  Exact original asset retrieved from https://cinejoy.pk/
                </p>
              </div>
            ) : loadedFile ? (
              <pre className="p-5 font-mono text-xs leading-relaxed text-[#D7DCE4] whitespace-pre overflow-x-auto">
                {loadedFile.content}
              </pre>
            ) : (
              <div className="py-16 text-center text-sm text-[#9AA2B1]">
                Unable to load selected file.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
