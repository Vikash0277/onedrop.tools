"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Search,
  X,
  SunMoon,
  RotateCcw,
  Pin,
  QrCode,
  Braces,
  CornerDownLeft,
} from "lucide-react";
import { TOOLS, CATEGORY_LABELS } from "@/config/tools";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { setPendingText } from "@/lib/pendingInputStore";
import { ToolIcon } from "@/components/ui/ToolIcon";

interface SpotlightModalProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  sublabel: string;
  badge: string;
  group: "Smart Action" | "Action" | "Tool";
  icon: React.ReactNode;
  run: () => void;
}

function isUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value.trim());
}

function isValidJson(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return false;
  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return false;
  }
}

export function SpotlightModal({ open, onClose }: SpotlightModalProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [pinnedSlugs, setPinnedSlugs] = useLocalStorage<string[]>(
    "onedrop:pinned-tools",
    []
  );
  const [recentSlugs, setRecentSlugs] = useLocalStorage<string[]>(
    "onedrop:recent-tools",
    []
  );
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const recordRecent = useCallback(
    (slug: string) => {
      setRecentSlugs((prev) =>
        [slug, ...prev.filter((s) => s !== slug)].slice(0, 16)
      );
    },
    [setRecentSlugs]
  );

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    const list: PaletteItem[] = [];

    // 1. Recent Tools (when query is empty)
    if (!q && recentSlugs.length > 0) {
      for (const slug of recentSlugs) {
        const recentTool = TOOLS.find((t) => t.slug === slug);
        if (!recentTool) continue;
        list.push({
          id: `recent-${recentTool.slug}`,
          label: recentTool.name,
          sublabel: recentTool.shortDesc,
          badge: "Recent",
          group: "Tool",
          icon: <ToolIcon name={recentTool.iconName} className="h-4 w-4" />,
          run: () => {
            recordRecent(recentTool.slug);
            router.push(`/${recentTool.slug}`);
            onClose();
          },
        });
      }
    }

    // 2. Smart Paste / Input Recognition
    if (trimmed && isUrl(trimmed)) {
      list.push({
        id: "smart-qr",
        label: "Generate QR Code from URL",
        sublabel: trimmed,
        badge: "Instant QR",
        group: "Smart Action",
        icon: <QrCode className="h-4 w-4" aria-hidden="true" />,
        run: () => {
          recordRecent("link-to-qr-generator");
          setPendingText("link-to-qr-generator", trimmed);
          window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
          router.push("/link-to-qr-generator");
          onClose();
        },
      });
    }

    if (trimmed && isValidJson(trimmed)) {
      list.push({
        id: "smart-json",
        label: "Format pasted JSON",
        sublabel: `${trimmed.length} chars · Valid JSON detected`,
        badge: "Instant Format",
        group: "Smart Action",
        icon: <Braces className="h-4 w-4" aria-hidden="true" />,
        run: () => {
          recordRecent("json-formatter");
          setPendingText("json-formatter", trimmed);
          window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
          router.push("/json-formatter");
          onClose();
        },
      });
    }

    // 3. Tools
    const matchingTools = !q
      ? TOOLS.filter((t) => !recentSlugs.includes(t.slug))
      : TOOLS.filter(
          (tool) =>
            tool.name.toLowerCase().includes(q) ||
            tool.shortDesc.toLowerCase().includes(q) ||
            tool.category.toLowerCase().includes(q) ||
            tool.keywords.some((k) => k.toLowerCase().includes(q))
        );

    for (const tool of matchingTools) {
      list.push({
        id: `tool-${tool.slug}`,
        label: tool.name,
        sublabel: tool.shortDesc,
        badge: CATEGORY_LABELS[tool.category],
        group: "Tool",
        icon: <ToolIcon name={tool.iconName} className="h-4 w-4" />,
        run: () => {
          recordRecent(tool.slug);
          router.push(`/${tool.slug}`);
          onClose();
        },
      });
    }

    // 3. Global & Pin Actions
    const actions: PaletteItem[] = [
      {
        id: "action-theme",
        label: "Toggle Theme (Light / Dark / System)",
        sublabel: `Current: ${theme ?? "system"}`,
        badge: "Action",
        group: "Action",
        icon: <SunMoon className="h-4 w-4" aria-hidden="true" />,
        run: () => {
          const order = ["system", "light", "dark"] as const;
          const idx = order.indexOf((theme as (typeof order)[number]) ?? "system");
          setTheme(order[(idx + 1) % order.length]);
          onClose();
        },
      },
      {
        id: "action-reset",
        label: "Reset Workspace",
        sublabel: "Clear pinned tools and return to dashboard",
        badge: "Action",
        group: "Action",
        icon: <RotateCcw className="h-4 w-4" aria-hidden="true" />,
        run: () => {
          setPinnedSlugs([]);
          router.push("/");
          onClose();
        },
      },
      ...TOOLS.map((tool) => {
        const isPinned = pinnedSlugs.includes(tool.slug);
        return {
          id: `pin-${tool.slug}`,
          label: `${isPinned ? "Unpin" : "Pin"} ${tool.name}`,
          sublabel: isPinned ? "Remove from sidebar" : "Pin to sidebar",
          badge: "Pin",
          group: "Action" as const,
          icon: <Pin className="h-4 w-4" aria-hidden="true" />,
          run: () => {
            setPinnedSlugs((prev) =>
              prev.includes(tool.slug)
                ? prev.filter((s) => s !== tool.slug)
                : [...prev, tool.slug]
            );
            onClose();
          },
        };
      }),
    ];

    const matchingActions = !q
      ? actions.slice(0, 2)
      : actions.filter(
          (a) =>
            a.label.toLowerCase().includes(q) ||
            a.sublabel.toLowerCase().includes(q)
        );

    list.push(...matchingActions);
    return list;
  }, [
    query,
    router,
    onClose,
    theme,
    setTheme,
    pinnedSlugs,
    setPinnedSlugs,
    recentSlugs,
    recordRecent,
  ]);

  if (!open) return null;

  const safeIndex = items.length ? Math.min(selectedIndex, items.length - 1) : 0;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        items.length ? (prev - 1 + items.length) % items.length : 0
      );
    } else if (e.key === "Enter" && items[safeIndex]) {
      e.preventDefault();
      items[safeIndex].run();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-spotlight)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Jump to tool, run action, or paste URL / JSON..."
            aria-label="Command palette search"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="max-h-84 overflow-y-auto p-2" role="listbox">
          {items.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-[var(--text-muted)]">
              No matching tools or actions.
            </li>
          ) : (
            items.map((item, index) => {
              const isSelected = index === safeIndex;
              return (
                <li key={item.id} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={item.run}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? "bg-[var(--accent-soft)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-primary)]">
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {item.label}
                        </div>
                        <div className="truncate text-xs text-[var(--text-secondary)]">
                          {item.sublabel}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)]">
                      {item.badge}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2 font-mono text-[10px] text-[var(--text-muted)]">
          <span>↑↓ Navigate · ↵ Run · Esc Close</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
            <span>Paste URL or JSON for instant action</span>
          </span>
        </div>
      </div>
    </div>
  );
}
