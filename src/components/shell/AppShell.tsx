"use client";

import { useEffect, useState } from "react";
import { ToolCategory } from "@/config/tools";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { IconRail } from "@/components/shell/IconRail";
import { SpotlightModal } from "@/components/shell/SpotlightModal";
import { DropAnywhere } from "@/components/shell/DropAnywhere";
import { TopSearchBar } from "@/components/shell/TopSearchBar";

interface AppShellProps {
  children: React.ReactNode;
  activeCategory?: ToolCategory | "all";
  onSelectCategory?: (cat: ToolCategory | "all") => void;
  pinnedSlugs?: string[];
}

export function AppShell({
  children,
  activeCategory = "all",
  onSelectCategory,
  pinnedSlugs: controlledPinned,
}: AppShellProps) {
  const [railExpanded, setRailExpanded] = useLocalStorage("onedrop:rail-expanded", true);
  const [storedPinned] = useLocalStorage<string[]>("onedrop:pinned-tools", []);
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  const pinnedSlugs = controlledPinned ?? storedPinned;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <IconRail
        expanded={railExpanded}
        onToggleExpand={() => setRailExpanded((prev) => !prev)}
        activeCategory={activeCategory}
        onSelectCategory={onSelectCategory ?? (() => {})}
        pinnedSlugs={pinnedSlugs}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Search, Paste & Drop Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="mx-auto w-full max-w-6xl">
            <TopSearchBar onOpenSpotlight={() => setSpotlightOpen(true)} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>

      <SpotlightModal open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
      <DropAnywhere />
    </div>
  );
}
