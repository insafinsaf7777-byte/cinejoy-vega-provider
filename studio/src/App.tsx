import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import type { ActiveTab, PackageInfo, PostItem, ValidationReport } from "./types";
import { OverviewTab } from "./components/OverviewTab";
import { CatalogTab } from "./components/CatalogTab";
import { SearchTab } from "./components/SearchTab";
import { PackageTab } from "./components/PackageTab";
import { InstallTab } from "./components/InstallTab";
import { DetailsModal } from "./components/DetailsModal";

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "catalog", label: "Catalog" },
  { id: "search", label: "Search" },
  { id: "package", label: "Package" },
  { id: "install", label: "Install" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [packageInfo, setPackageInfo] = useState<PackageInfo | null>(null);
  const [validation, setValidation] = useState<ValidationReport | null>(null);
  const [validating, setValidating] = useState(false);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);

  const runValidation = async () => {
    setValidating(true);
    try {
      const res = await fetch("/api/validate", { method: "POST" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const report: ValidationReport = await res.json();
      setValidation(report);
    } catch {
      // Ignore network errors cleanly; previous report remains visible
    } finally {
      setValidating(false);
    }
  };

  useEffect(() => {
    fetch("/api/package/info")
      .then((res) => res.json())
      .then((data: PackageInfo) => setPackageInfo(data))
      .catch(() => {});

    runValidation();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#08090B] text-[#F2F4F7]">
      {/* Exact 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-[#08090B]/95 backdrop-blur-md">
        <div className="max-w-[1320px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark */}
          <button
            onClick={() => setActiveTab("overview")}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#95FF50] rounded-md"
          >
            <img
              src="/cinejoy/favicon.svg"
              alt="Cinejoy logo"
              className="w-7 h-7 object-contain shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#F2F4F7]">
              Cinejoy
            </span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "border-[#95FF50] text-[#F2F4F7]"
                      : "border-transparent text-[#9AA2B1] hover:text-[#F2F4F7]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <a
            href="/api/download/cinejoy-vega-provider.zip"
            download="cinejoy-vega-provider.zip"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#95FF50] text-[#08090B] text-xs font-semibold hover:bg-[#79E038] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download ZIP</span>
          </a>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <div className="md:hidden border-b border-white/[0.08] bg-[#0B0D10] overflow-x-auto">
        <div className="flex items-center gap-1 px-4 py-2 min-w-max">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? "bg-[#95FF50] text-[#08090B]" : "text-[#A6AEBC]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-8 md:py-10">
        {activeTab === "overview" && (
          <OverviewTab
            packageInfo={packageInfo}
            validation={validation}
            validating={validating}
            onRunValidation={runValidation}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === "catalog" && (
          <CatalogTab onSelectPost={(post) => setSelectedPost(post)} />
        )}
        {activeTab === "search" && (
          <SearchTab onSelectPost={(post) => setSelectedPost(post)} />
        )}
        {activeTab === "package" && <PackageTab packageInfo={packageInfo} />}
        {activeTab === "install" && <InstallTab packageInfo={packageInfo} />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] py-6">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8E96A4]">
          <span>Cinejoy Vega Provider · Original branding sourced from cinejoy.pk</span>
          <a
            href="/api/download/cinejoy-vega-provider.zip"
            download="cinejoy-vega-provider.zip"
            className="hover:text-[#95FF50] transition-colors"
          >
            cinejoy-vega-provider.zip
          </a>
        </div>
      </footer>

      {selectedPost && (
        <DetailsModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
        />
      )}
    </div>
  );
}
