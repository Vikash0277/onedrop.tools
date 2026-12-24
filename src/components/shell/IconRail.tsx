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
  Briefcase,
  FileText,
  Image as ImageIcon,
  Code2,
  Type,
  Table2,
  Palette,
  Wrench,
  HeartPulse,
  GraduationCap,
  Home,
  Scale,
} from "lucide-react";
import {
  TOOLS,
  CATEGORY_ORDER,
  CATEGORY_META,
  ToolCategory,
} from "@/config/tools";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { TooldropSketchMark } from "@/components/ui/TooldropSketchMark";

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
  health: HeartPulse,
  students: GraduationCap,
  "real-estate": Home,
  legal: Scale,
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
        expanded
          ? "w-56 px-3 max-md:w-14 max-md:items-center max-md:px-2"
          : "w-14 items-center px-2"
      }`}
    >
      <div className="flex w-full flex-col gap-3 overflow-y-auto overflow-x-hidden pr-0.5 max-md:items-center max-md:pr-0">
        {/* Top Brand + Collapse Toggle */}
        <div
          className={`mb-1 flex items-center ${
            expanded
              ? "justify-between px-1 max-md:justify-center max-md:px-0"
              : "justify-center"
          }`}
        >
          {expanded && (
            <Link
              href="/"
              onClick={(e) => handleCategoryClick(e, "all")}
              className="hidden items-center gap-1.5 text-sm font-bold tracking-tight text-[var(--text-primary)] md:flex"
            >
              <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-[10px] shadow-sm">
                <TooldropSketchMark className="h-full w-full" />
              </span>
              <span>tooldrop</span>
            </Link>
          )}

          <Link
            href="/"
            onClick={(e) => handleCategoryClick(e, "all")}
            aria-label="tooldrop home"
            className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-[10px] shadow-sm md:hidden"
          >
            <TooldropSketchMark className="h-full w-full" />
          </Link>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            title={expanded ? "Collapse sidebar" : "Expand sidebar"}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] max-md:hidden"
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
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
              isHome && activeCategory === "all"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            } ${expanded ? "justify-start" : "justify-center"} max-md:justify-center`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            {expanded && <span className="truncate max-md:hidden">All tools</span>}
          </Link>

          {/* Favorites */}
          <Link
            href="/favorites"
            title="Favorites"
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
              pathname === "/favorites"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            } ${expanded ? "justify-between" : "justify-center"} max-md:justify-center`}
          >
            <span className="flex items-center gap-2.5">
              <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
              {expanded && <span className="max-md:hidden">Favorites</span>}
            </span>
            {expanded && pinnedCount > 0 && (
              <span className="font-mono text-[10px] text-[var(--text-muted)] max-md:hidden">
                {pinnedCount}
              </span>
            )}
          </Link>

          {/* Recent */}
          <Link
            href="/recent"
            title="Recent"
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
              pathname === "/recent"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            } ${expanded ? "justify-between" : "justify-center"} max-md:justify-center`}
          >
            <span className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              {expanded && <span className="max-md:hidden">Recent</span>}
            </span>
            {expanded && recentCount > 0 && (
              <span className="font-mono text-[10px] text-[var(--text-muted)] max-md:hidden">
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
            <div className="mb-1 px-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] max-md:hidden">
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
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
                  isActive
                    ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
                } ${expanded ? "justify-start" : "justify-center"} max-md:justify-center`}
              >
                <CatIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                {expanded && (
                  <span className="flex flex-1 items-center justify-between gap-2 truncate max-md:hidden">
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

      {/* Bottom Privacy Badge + Theme Switcher */}
      <div className="flex w-full flex-col gap-2.5 pt-3">
        {expanded && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--success)] bg-[var(--success-soft)] px-2.5 py-2 text-xs text-[var(--success)] max-md:hidden">
            <span className="flex items-center gap-1.5 leading-tight">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Processed on your device</span>
            </span>
            <span className="shrink-0 font-mono text-[10px] font-semibold">
              0 B up
            </span>
          </div>
        )}
        <div
          title="Processed on your device · 0 B up"
          className={`${expanded ? "hidden max-md:flex" : "flex"} h-8 w-full items-center justify-center rounded-lg text-[var(--success)]`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </div>

        <ThemeToggle expanded={expanded} />
      </div>
    </aside>
  );
}
