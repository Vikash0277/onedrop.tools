"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Sun, Moon, NotebookPen } from "lucide-react";

interface ThemeToggleProps {
  expanded?: boolean;
}

const emptySubscribe = () => () => {};

const THEMES = [
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
  { id: "sketch", label: "Sketch", Icon: NotebookPen },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];

export function ThemeToggle({ expanded = false }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const current: ThemeId = !mounted
    ? "light"
    : resolvedTheme === "dark"
      ? "dark"
      : resolvedTheme === "sketch"
        ? "sketch"
        : "light";

  const index = THEMES.findIndex((theme) => theme.id === current);
  const next = THEMES[(index + 1) % THEMES.length];
  const CurrentIcon = THEMES[index].Icon;

  const cycleButton = (extraClass = "") => (
    <button
      type="button"
      onClick={() => setTheme(next.id)}
      title={`Theme: ${THEMES[index].label}. Switch to ${next.label}`}
      aria-label={`Theme: ${THEMES[index].label}. Switch to ${next.label}`}
      className={`h-9 w-full items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${extraClass}`}
    >
      <CurrentIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
    </button>
  );

  if (!expanded) {
    return cycleButton("flex");
  }

  return (
    <div className="w-full">
      {/* Compact rail on small screens cycles through the three themes. */}
      {cycleButton("flex md:hidden")}
      <div
        role="group"
        aria-label="Color theme"
        className="hidden grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1 md:grid"
      >
        {THEMES.map(({ id, label, Icon }) => {
          const isActive = current === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              aria-pressed={isActive}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
                isActive
                  ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
