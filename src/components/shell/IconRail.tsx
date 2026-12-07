"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Star,
  Clock,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Droplet,
  Briefcase,
  FileText,
  Image as ImageIcon,
  Code2,
  Type,
  Table2,
  Palette,
  Wrench,
} from "lucide-react";
import {
  TOOLS,
  CATEGORY_ORDER,
  CATEGORY_META,
  ToolCategory,
} from "@/config/tools";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export type CategoryFilter = ToolCategory | "all";

interface IconRailProps {
  expanded: boolean;
  onToggleExpand: () => void;
  pinnedSlugs: string[];
  recentSlugs?: string[];
  activeCategory?: CategoryFilter;
  onSelectCategory?: (cat: CategoryFilter) => void;
}

const CATEGORY_ICONS: Record<ToolCategory, typeof FileText> = {
  business: Briefcase,
  pdf: FileText,
  image: ImageIcon,
  developer: Code2,
  text: Type,
  data: Table2,
  security: ShieldCheck,
  design: Palette,
  utilities: Wrench,
};

export function IconRail({
  expanded,
  onToggleExpand,
  pinnedSlugs,
  recentSlugs: controlledRecent,
  activeCategory = "all",
  onSelectCategory,
}: IconRailProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [storedRecent] = useLocalStorage<string[]>("onedrop:recent-tools", []);
  const recentSlugs = controlledRecent ?? storedRecent;

  const pinnedCount = pinnedSlugs.length;
  const recentCount = recentSlugs.length;

  const handleCategoryClick = (
    e: React.MouseEvent,
    cat: CategoryFilter
  ) => {
    if (isHome && onSelectCategory) {
      e.preventDefault();
      onSelectCategory(cat);
    }
  };

  return (
    <aside
      aria-label="Primary Navigation"
      className={`sticky top-0 flex h-screen shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-rail)] py-4 transition-[width] duration-200 ${
        expanded ? "w-56 px-3" : "w-14 items-center px-2"
      }`}
    >
      <div className="flex w-full flex-col gap-3 overflow-y-auto overflow-x-hidden pr-0.5">
        {/* Top Brand + Collapse Toggle */}
        <div
          className={`mb-1 flex items-center ${
            expanded ? "justify-between px-1" : "justify-center"
          }`}
        >
          {expanded && (
            <Link
              href="/"
              onClick={(e) => handleCategoryClick(e, "all")}
              className="flex items-center gap-2 text-sm font-bold tracking-tight text-[var(--text-primary)]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white">
                <Droplet className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              </span>
              <span>OneDrop</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            title={expanded ? "Collapse sidebar" : "Expand sidebar"}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            {expanded ? (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* All tools · Favorites · Recent */}
        <div className="flex flex-col gap-0.5">
          <Link
            href="/"
            onClick={(e) => handleCategoryClick(e, "all")}
            title="All tools"
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
              isHome && activeCategory === "all"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            } ${expanded ? "justify-start" : "justify-center"}`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            {expanded && <span className="truncate">All tools</span>}
          </Link>

          {/* Favorites */}
          <Link
            href="/favorites"
            title="Favorites"
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
              pathname === "/favorites"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            } ${expanded ? "justify-between" : "justify-center"}`}
          >
            <span className="flex items-center gap-2.5">
              <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
              {expanded && <span>Favorites</span>}
            </span>
            {expanded && pinnedCount > 0 && (
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {pinnedCount}
              </span>
            )}
          </Link>

          {/* Recent */}
          <Link
            href="/recent"
            title="Recent"
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
              pathname === "/recent"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            } ${expanded ? "justify-between" : "justify-center"}`}
          >
            <span className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              {expanded && <span>Recent</span>}
            </span>
            {expanded && recentCount > 0 && (
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {recentCount}
              </span>
            )}
          </Link>
        </div>

        {/* All 8 Categories with Colored Dots */}
        <nav
          className="flex flex-col gap-0.5 border-t border-[var(--border-subtle)] pt-3"
          aria-label="Tool categories"
        >
          {expanded && (
            <div className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Categories
            </div>
          )}

          {CATEGORY_ORDER.map((cat) => {
            const meta = CATEGORY_META[cat];
            const CatIcon = CATEGORY_ICONS[cat];
            const count = TOOLS.filter((t) => t.category === cat).length;
            const isActive = isHome && activeCategory === cat;
            return (
              <Link
                key={cat}
                href={`/?category=${cat}`}
                onClick={(e) => handleCategoryClick(e, cat)}
                title={`${meta.label} (${count})`}
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
                  isActive
                    ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
                } ${expanded ? "justify-start" : "justify-center"}`}
              >
                <CatIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                {expanded && (
                  <span className="flex flex-1 items-center justify-between gap-2 truncate">
                    <span className="truncate">{meta.label}</span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                      {count}
                    </span>
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Privacy Badge + Light/Dark Switch */}
      <div className="flex w-full flex-col gap-2.5 pt-3">
        {expanded ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] px-2.5 py-2 text-[11px] text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            <span className="flex items-center gap-1.5 leading-tight">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Processed on your device</span>
            </span>
            <span className="shrink-0 font-mono text-[10px] font-semibold">
              0 B up
            </span>
          </div>
        ) : (
          <div
            title="Processed on your device · 0 B up"
            className="flex h-8 w-full items-center justify-center rounded-lg text-emerald-500"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
        )}

        <ThemeToggle expanded={expanded} />
      </div>
    </aside>
  );
}
