"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Upload,
  X,
  QrCode,
  Braces,
  Palette,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { TOOLS, CATEGORY_LABELS } from "@/config/tools";
import { detectToolForFile } from "@/lib/fileDetector";
import { setPendingFiles, setPendingText } from "@/lib/pendingInputStore";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ToolIcon } from "@/components/ui/ToolIcon";

interface TopSearchBarProps {
  onOpenSpotlight: () => void;
}

interface SearchResultItem {
  id: string;
  label: string;
  sublabel: string;
  badge: string;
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

function isHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

export function TopSearchBar({ onOpenSpotlight }: TopSearchBarProps) {
  const router = useRouter();
  const [, setRecentSlugs] = useLocalStorage<string[]>("onedrop:recent-tools", []);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const recordRecent = useCallback(
    (slug: string) => {
      setRecentSlugs((prev) =>
        [slug, ...prev.filter((s) => s !== slug)].slice(0, 16)
      );
    },
    [setRecentSlugs]
  );

  const results = useMemo<SearchResultItem[]>(() => {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    if (!q) return [];

    const items: SearchResultItem[] = [];

    if (isUrl(trimmed)) {
      items.push({
        id: "paste-qr",
        label: "Generate QR Code from URL",
        sublabel: trimmed,
        badge: "Pasted URL",
        icon: <QrCode className="h-4 w-4" aria-hidden="true" />,
        run: () => {
          recordRecent("link-to-qr-generator");
          setPendingText("link-to-qr-generator", trimmed);
          window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
          router.push("/link-to-qr-generator");
          setQuery("");
          setFocused(false);
        },
      });
    }

    if (isValidJson(trimmed)) {
      items.push({
        id: "paste-json",
        label: "Format pasted JSON",
        sublabel: `${trimmed.length} chars · Valid JSON`,
        badge: "Pasted JSON",
        icon: <Braces className="h-4 w-4" aria-hidden="true" />,
        run: () => {
          recordRecent("json-formatter");
          setPendingText("json-formatter", trimmed);
          window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
          router.push("/json-formatter");
          setQuery("");
          setFocused(false);
        },
      });
    }

    if (isHexColor(trimmed)) {
      items.push({
        id: "paste-color",
        label: `Inspect color ${trimmed.toUpperCase()}`,
        sublabel: "Open in Color Picker",
        badge: "Pasted HEX",
        icon: <Palette className="h-4 w-4" aria-hidden="true" />,
        run: () => {
          recordRecent("color-picker");
          setPendingText("color-picker", trimmed);
          window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
          router.push("/color-picker");
          setQuery("");
          setFocused(false);
        },
      });
    }

    const matchingTools = TOOLS.filter(
      (tool) =>
        tool.name.toLowerCase().includes(q) ||
        tool.shortDesc.toLowerCase().includes(q) ||
        CATEGORY_LABELS[tool.category].toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
    );

    for (const tool of matchingTools) {
      items.push({
        id: `tool-${tool.slug}`,
        label: tool.name,
        sublabel: tool.shortDesc,
        badge: CATEGORY_LABELS[tool.category],
        icon: <ToolIcon name={tool.iconName} className="h-4 w-4" />,
        run: () => {
          recordRecent(tool.slug);
          router.push(`/${tool.slug}`);
          setQuery("");
          setFocused(false);
        },
      });
    }

    return items;
  }, [query, router, recordRecent]);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileList = Array.from(files);
    const firstMatch = fileList
      .map((file) => ({ file, tool: detectToolForFile(file) }))
      .find((item) => item.tool !== null);

    if (!firstMatch || !firstMatch.tool) {
      setDropError(
        `Unsupported file "${fileList[0].name}". Try .pdf, .png, .jpg, .webp, or .json.`
      );
      return;
    }

    setDropError(null);
    const targetTool = firstMatch.tool;
    const matchingFiles = fileList.filter(
      (f) => detectToolForFile(f)?.slug === targetTool.slug
    );
    recordRecent(targetTool.slug);
    setPendingFiles(targetTool.slug, matchingFiles);
    window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
    router.push(`/${targetTool.slug}`);
  };

  return (
    <div className="relative flex w-full min-w-0 items-center gap-3">
      <div
        onDragOver={(e) => {
          if (e.dataTransfer?.types.includes("Files")) {
            e.preventDefault();
            e.stopPropagation();
            setDragOver(true);
          }
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOver(false);
        }}
        onDrop={(e) => {
          if (e.dataTransfer?.files?.length) {
            e.preventDefault();
            e.stopPropagation();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }
        }}
        className={`relative flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border px-4 transition-colors sm:h-12 ${
          dragOver
            ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
            : "border-[var(--border-subtle)] bg-[var(--bg-card)] focus-within:border-[var(--accent-primary)] hover:border-[var(--border-strong)]"
        }`}
      >
        <Search
          className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
          aria-hidden="true"
        />

        <input
          type="text"
          value={query}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            window.setTimeout(() => setFocused(false), 160);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setDropError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) {
              e.preventDefault();
              results[0].run();
            } else if (e.key === "Escape") {
              setQuery("");
              setFocused(false);
            }
          }}
          placeholder="Search tools, paste text or a URL, or drop a file anywhere"
          aria-label="Search tools, paste text, or drop a file"
          className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />

        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.webp,.json"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Drop or pick a file"
          className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:inline-flex"
        >
          <Upload className="h-3 w-3" aria-hidden="true" />
          <span>File</span>
        </button>

        <button
          type="button"
          onClick={onOpenSpotlight}
          title="Open command palette (⌘K)"
          className="hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:inline-flex"
        >
          ⌘K
        </button>

        {/* Inline Search / Paste Results Dropdown */}
        {focused && query.trim().length > 0 && (
          <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-spotlight)] shadow-xl">
            {results.length === 0 ? (
              <div className="px-4 py-4 text-center text-xs text-[var(--text-muted)]">
                No matching tools for &ldquo;{query.trim()}&rdquo;.
              </div>
            ) : (
              <ul className="max-h-72 overflow-y-auto p-1.5">
                {results.map((item, idx) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        item.run();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                        idx === 0
                          ? "bg-[var(--accent-soft)] text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-primary)]">
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                            {item.label}
                          </div>
                          <div className="truncate text-[11px] text-[var(--text-secondary)]">
                            {item.sublabel}
                          </div>
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                        <span>{item.badge}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Works offline badge beside the search bar */}
      <div className="hidden h-11 shrink-0 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-xs font-medium text-[var(--text-secondary)] sm:inline-flex sm:h-12">
        <span
          className="h-2 w-2 rounded-full bg-[var(--success)]"
          aria-hidden="true"
        />
        <span>Works offline</span>
      </div>

      {dropError && (
        <div
          role="status"
          className="absolute left-0 top-[calc(100%+6px)] z-40 flex items-center gap-2 rounded-lg border border-[var(--warning)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] shadow-md"
        >
          <AlertCircle className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
          <span>{dropError}</span>
          <button
            type="button"
            onClick={() => setDropError(null)}
            className="ml-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
