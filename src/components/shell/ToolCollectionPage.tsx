"use client";

import Link from "next/link";
import {
  Star,
  Clock,
  Pin,
  Trash2,
  ArrowRight,
  Plus,
  X,
} from "lucide-react";
import { TOOLS, CATEGORY_META, ToolDefinition } from "@/config/tools";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { AppShell } from "@/components/shell/AppShell";
import { ToolIcon } from "@/components/ui/ToolIcon";
import { ToolPreview } from "@/components/bento/ToolPreview";

interface ToolCollectionPageProps {
  mode: "favorites" | "recent";
}

export function ToolCollectionPage({ mode }: ToolCollectionPageProps) {
  const [pinnedSlugs, setPinnedSlugs, pinnedHydrated] = useLocalStorage<string[]>(
    "onedrop:pinned-tools",
    []
  );
  const [recentSlugs, setRecentSlugs, recentHydrated] = useLocalStorage<string[]>(
    "onedrop:recent-tools",
    []
  );

  const isFavorites = mode === "favorites";
  const isHydrated = isFavorites ? pinnedHydrated : recentHydrated;

  const items: ToolDefinition[] = (isFavorites ? pinnedSlugs : recentSlugs)
    .map((slug) => TOOLS.find((t) => t.slug === slug))
    .filter((t): t is ToolDefinition => Boolean(t));

  const unpinnedTools = isFavorites
    ? TOOLS.filter((t) => !pinnedSlugs.includes(t.slug))
    : [];

  const togglePin = (slug: string) => {
    setPinnedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const removeRecent = (slug: string) => {
    setRecentSlugs((prev) => prev.filter((s) => s !== slug));
  };

  const clearAll = () => {
    if (isFavorites) {
      setPinnedSlugs([]);
    } else {
      setRecentSlugs([]);
    }
  };

  return (
    <AppShell pinnedSlugs={pinnedSlugs}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-primary)]">
              {isFavorites ? (
                <Star className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Clock className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                  {isFavorites ? "Favorites" : "Recent Tools"}
                </h1>
                {isHydrated && (
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    {items.length}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {isFavorites
                  ? "Your pinned tools saved locally in this browser."
                  : "Tools you recently opened, ordered from most recent."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isHydrated && items.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isFavorites ? "Clear favorites" : "Clear history"}</span>
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>All tools</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Main Collection Grid */}
        {!isHydrated ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bento-card h-36 animate-pulse bg-[var(--bg-card)] p-4"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="bento-card flex flex-col items-center justify-center p-10 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              {isFavorites ? (
                <Star className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Clock className="h-6 w-6" aria-hidden="true" />
              )}
            </span>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {isFavorites ? "No favorite tools yet" : "No recent tools yet"}
            </h2>
            <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
              {isFavorites
                ? "Pin any tool using the list below or from a tool's header to keep it one click away."
                : "Open any tool from the dashboard or search bar and it will appear here automatically."}
            </p>
            {!isFavorites && (
              <Link
                href="/"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
              >
                <span>Explore tools</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((tool, index) => {
              const catMeta = CATEGORY_META[tool.category];
              const isPinned = pinnedSlugs.includes(tool.slug);
              return (
                <div
                  key={tool.slug}
                  className="bento-card flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="tool-card-banner mb-3">
                      <ToolPreview preview={tool.preview} />
                      <span className="tool-card-icon-badge" aria-hidden="true">
                        <ToolIcon name={tool.iconName} className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <Link
                        href={`/${tool.slug}`}
                        className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                      >
                        {tool.name}
                      </Link>

                      <div className="flex items-center gap-1">
                        {!isFavorites && (
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            #{index + 1}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => togglePin(tool.slug)}
                          title={isPinned ? "Unpin from favorites" : "Pin to favorites"}
                          aria-label={isPinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                          className={`rounded-lg p-1.5 transition-colors ${
                            isPinned
                              ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                              : "text-[var(--text-muted)] hover:bg-[var(--bg-canvas)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {!isFavorites && (
                          <button
                            type="button"
                            onClick={() => removeRecent(tool.slug)}
                            title="Remove from recent"
                            aria-label={`Remove ${tool.name} from recent`}
                            className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-canvas)] hover:text-[var(--danger)]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {tool.shortDesc}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                      <span className={catMeta.dotClass} aria-hidden="true" />
                      <span>{catMeta.label}</span>
                      {tool.acceptedExtensions.length > 0 && (
                        <span className="font-mono text-[10px]">
                          · {tool.acceptedExtensions.slice(0, 2).join(" ")}
                        </span>
                      )}
                    </span>

                    <Link
                      href={`/${tool.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Quick Pin Section on Favorites page */}
        {isFavorites && isHydrated && unpinnedTools.length > 0 && (
          <section className="pt-4" aria-labelledby="quick-pin-heading">
            <h2
              id="quick-pin-heading"
              className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Add to Favorites
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {unpinnedTools.map((tool) => (
                <button
                  key={tool.slug}
                  type="button"
                  onClick={() => togglePin(tool.slug)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5 text-left transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-card-hover)]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <ToolIcon
                      name={tool.iconName}
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                    />
                    <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {tool.name}
                    </span>
                  </span>
                  <Plus
                    className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
