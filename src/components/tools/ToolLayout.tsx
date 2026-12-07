"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Pin } from "lucide-react";
import { ToolDefinition, CATEGORY_LABELS } from "@/config/tools";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { AppShell } from "@/components/shell/AppShell";
import { ToolIcon } from "@/components/ui/ToolIcon";

interface ToolLayoutProps {
  tool: ToolDefinition;
  children: React.ReactNode;
}

export function ToolLayout({ tool, children }: ToolLayoutProps) {
  const [pinnedSlugs, setPinnedSlugs] = useLocalStorage<string[]>(
    "onedrop:pinned-tools",
    []
  );
  const [, setRecentSlugs] = useLocalStorage<string[]>(
    "onedrop:recent-tools",
    []
  );
  const isPinned = pinnedSlugs.includes(tool.slug);

  useEffect(() => {
    setRecentSlugs((prev) => {
      if (prev[0] === tool.slug) return prev;
      return [tool.slug, ...prev.filter((s) => s !== tool.slug)].slice(0, 16);
    });
  }, [tool.slug, setRecentSlugs]);

  const togglePin = () => {
    setPinnedSlugs((prev) =>
      prev.includes(tool.slug)
        ? prev.filter((s) => s !== tool.slug)
        : [...prev, tool.slug]
    );
  };

  return (
    <AppShell pinnedSlugs={pinnedSlugs}>
      <div className="space-y-6">
        {/* Breadcrumb & Tool Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Tools</span>
            </Link>

            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-primary)]">
                <ToolIcon name={tool.iconName} className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                    {tool.name}
                  </h1>
                  <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                    {CATEGORY_LABELS[tool.category]}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                  {tool.shortDesc}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={togglePin}
            className={`inline-flex items-center gap-1.5 self-start rounded-xl border px-3 py-2 text-xs font-medium transition-colors sm:self-auto ${
              isPinned
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isPinned ? "Pinned" : "Pin tool"}</span>
          </button>
        </div>

        {/* Main Tool Workspace */}
        <section className="bento-card p-5 sm:p-6">{children}</section>

        {/* FAQs */}
        {tool.faqs.length > 0 && (
          <section className="bento-card p-5 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Frequently Asked Questions
            </h2>
            <dl className="mt-4 space-y-4">
              {tool.faqs.map((faq) => (
                <div key={faq.question}>
                  <dt className="text-sm font-medium text-[var(--text-primary)]">
                    {faq.question}
                  </dt>
                  <dd className="mt-1 text-sm text-[var(--text-secondary)]">
                    {faq.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </AppShell>
  );
}
