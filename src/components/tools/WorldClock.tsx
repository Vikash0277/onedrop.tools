"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  Globe2,
  GripVertical,
  LayoutGrid,
  List,
  MapPin,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import { downloadBlob } from "@/lib/image";
import {
  DEFAULT_CITIES,
  DEFAULT_WORKING_HOURS,
  MAX_CITY_COUNT,
  PLANNER_SLOT_COUNT,
  PLANNER_SLOT_MINUTES,
  buildIcsInvite,
  buildPlannerDay,
  buildPlannerView,
  formatClockTime,
  formatDateLongInZone,
  getCitySnapshot,
  getLocalDateKey,
  getLocalTimeZone,
  isValidDateString,
  isValidTimeZone,
  moveCity,
  msUntilNextSecond,
  normalizeWorkingHours,
  parseStoredCities,
  parseZonesParam,
  resolveCityForZone,
  searchCities,
  serializeStoredCities,
  serializeZonesParam,
  snapPlannerMinutes,
  type CityDefinition,
  type WorkingHours,
} from "@/lib/worldClock";

const STORAGE_CITIES = "tooldrop:world-clock:cities";
const STORAGE_HOURS = "tooldrop:world-clock:hours";
const STORAGE_PREFS = "tooldrop:world-clock:prefs";
const SELECT_OPTION_LIMIT = 10;

const sectionTitle =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]";

const secondaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50";

const toggleButtonBase =
  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors";

const iconButton =
  "inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40";

const startHours = Array.from({ length: 24 }, (_, index) => index);
const endHours = Array.from({ length: 24 }, (_, index) => index + 1);

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatHourOption(hour: number): string {
  return `${pad2(hour)}:00`;
}

async function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to the legacy path.
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function WorldClock() {
  const [now, setNow] = useState<Date | null>(null);
  const [localZone, setLocalZone] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [cities, setCities] = useState<CityDefinition[]>(() => [...DEFAULT_CITIES]);
  const [hour12, setHour12] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");

  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [plannerDate, setPlannerDate] = useState("");
  const [markerMinutes, setMarkerMinutes] = useState(10 * 60);
  const [draggingMarker, setDraggingMarker] = useState(false);
  const [workingHoursMap, setWorkingHoursMap] = useState<Record<string, WorkingHours>>({});

  const [copyState, setCopyState] = useState<"idle" | "summary" | "failed">("idle");
  const copyTimer = useRef<number | null>(null);

  /* --------------------------- Initial hydration --------------------------- */
  useEffect(() => {
    const zone = getLocalTimeZone();
    const initialNow = new Date();

    let loadedCities: CityDefinition[] = [...DEFAULT_CITIES];
    let loadedFromUrl = false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("zones")) {
        const urlZones = parseZonesParam(params.get("zones"));
        if (urlZones.length > 0) {
          loadedCities = urlZones.map((zoneId) => resolveCityForZone(zoneId));
          loadedFromUrl = true;
        }
      }
      if (!loadedFromUrl) {
        const raw = window.localStorage.getItem(STORAGE_CITIES);
        if (raw !== null) {
          const stored = parseStoredCities(raw);
          if (stored.length > 0 || raw.trim() === "[]") loadedCities = stored;
        }
      }
    } catch {
      // Ignore storage or URL parsing errors and keep defaults.
    }

    let loadedHour12: boolean | null = null;
    let loadedView: "grid" | "list" | null = null;
    try {
      const prefsRaw = window.localStorage.getItem(STORAGE_PREFS);
      if (prefsRaw) {
        const prefs: unknown = JSON.parse(prefsRaw);
        if (prefs && typeof prefs === "object") {
          const record = prefs as { hour12?: unknown; view?: unknown };
          if (typeof record.hour12 === "boolean") loadedHour12 = record.hour12;
          if (record.view === "list" || record.view === "grid") loadedView = record.view;
        }
      }
    } catch {
      // Ignore invalid saved preferences.
    }

    let loadedHours: Record<string, WorkingHours> | null = null;
    try {
      const hoursRaw = window.localStorage.getItem(STORAGE_HOURS);
      if (hoursRaw) {
        const parsed: unknown = JSON.parse(hoursRaw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const next: Record<string, WorkingHours> = {};
          for (const [zoneId, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (!isValidTimeZone(zoneId) || !value || typeof value !== "object") continue;
            const rawHours = value as { start?: unknown; end?: unknown };
            if (typeof rawHours.start !== "number" || typeof rawHours.end !== "number") continue;
            next[zoneId] = normalizeWorkingHours({
              start: rawHours.start,
              end: rawHours.end,
            });
          }
          loadedHours = next;
        }
      }
    } catch {
      // Ignore invalid saved working hours.
    }

    const hydratedDate = getLocalDateKey(initialNow, zone);
    queueMicrotask(() => {
      setLocalZone(zone);
      setPlannerDate(hydratedDate);
      setCities(loadedCities);
      if (loadedHour12 !== null) setHour12(loadedHour12);
      if (loadedView !== null) setView(loadedView);
      if (loadedHours !== null) setWorkingHoursMap(loadedHours);
      setHydrated(true);
    });
  }, []);

  /* -------------------- Second-boundary clock with resync ------------------- */
  useEffect(() => {
    let timeoutId: number | undefined;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      setNow(new Date());
      timeoutId = window.setTimeout(tick, msUntilNextSecond(Date.now()));
    };

    const resync = () => {
      if (cancelled) return;
      window.clearTimeout(timeoutId);
      setNow(new Date());
      timeoutId = window.setTimeout(tick, msUntilNextSecond(Date.now()));
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") resync();
    };

    resync();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", resync);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", resync);
    };
  }, []);

  /* ----------------------- Persist cities and share URL --------------------- */
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_CITIES, serializeStoredCities(cities));
    } catch {
      // Ignore storage errors (private mode or quota).
    }

    const zones = cities.map((city) => city.zone);
    const isDefault =
      serializeZonesParam(zones) === serializeZonesParam(DEFAULT_CITIES.map((city) => city.zone));
    const url = new URL(window.location.href);
    const hadZonesParam = url.searchParams.has("zones");

    if (isDefault && !hadZonesParam) return;

    url.searchParams.delete("zones");
    let search = url.searchParams.toString();
    if (!isDefault) {
      // IANA zone IDs are URL-safe once validated by Intl; keep the commas readable.
      search += `${search ? "&" : ""}zones=${serializeZonesParam(zones)}`;
    }
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${search ? `?${search}` : ""}${url.hash}`
    );
  }, [cities, hydrated]);

  /* ----------------------------- Persist prefs ------------------------------ */
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_PREFS, JSON.stringify({ hour12, view }));
    } catch {
      // Ignore storage errors.
    }
  }, [hour12, view, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_HOURS, JSON.stringify(workingHoursMap));
    } catch {
      // Ignore storage errors.
    }
  }, [workingHoursMap, hydrated]);

  /* ---------------------------- Picker behaviour ---------------------------- */
  useEffect(() => {
    if (!pickerOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [pickerOpen]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const selectedZones = useMemo(() => cities.map((city) => city.zone), [cities]);
  const pickerResults = useMemo(
    () => searchCities(query, selectedZones, SELECT_OPTION_LIMIT),
    [query, selectedZones]
  );
  const activeResultIndex = Math.min(activeIndex, Math.max(0, pickerResults.length - 1));
  const pickerFull = cities.length >= MAX_CITY_COUNT;

  const handleAddCity = useCallback(
    (entry: CityDefinition) => {
      setCities((prev) => {
        if (prev.length >= MAX_CITY_COUNT) return prev;
        if (prev.some((city) => city.zone === entry.zone)) return prev;
        return [...prev, resolveCityForZone(entry.zone)];
      });
      setQuery("");
      setPickerOpen(false);
      setActiveIndex(0);
    },
    []
  );

  const onSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!pickerOpen) setPickerOpen(true);
      else setActiveIndex((prev) => Math.min(pickerResults.length - 1, prev + 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
      return;
    }
    if (event.key === "Enter") {
      if (pickerOpen && pickerResults[activeResultIndex]) {
        event.preventDefault();
        handleAddCity(pickerResults[activeResultIndex]);
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setPickerOpen(false);
      return;
    }
    if (event.key === "Tab") {
      setPickerOpen(false);
    }
  };

  /* ------------------------------- City actions ----------------------------- */
  const handleRemoveCity = (zone: string) => {
    setCities((prev) => prev.filter((city) => city.zone !== zone));
  };

  const handleMoveCity = (from: number, to: number) => {
    setCities((prev) => moveCity(prev, from, to));
  };

  const handleDragStart = (
    event: ReactDragEvent<HTMLSpanElement>,
    index: number
  ) => {
    setDragIndex(index);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));
  };

  const handleDrop = (event: ReactDragEvent<HTMLElement>, toIndex: number) => {
    event.preventDefault();
    const fromIndex = dragIndex ?? Number(event.dataTransfer.getData("text/plain"));
    if (Number.isInteger(fromIndex) && fromIndex >= 0) {
      setCities((prev) => moveCity(prev, fromIndex, toIndex));
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  /* ------------------------------ Time snapshots ---------------------------- */
  const localSnapshot = useMemo(() => {
    if (!now || !localZone) return null;
    return getCitySnapshot(now, localZone, localZone);
  }, [now, localZone]);

  const citySnapshots = useMemo(() => {
    if (!now || !localZone) {
      return cities.map((city) => ({ city, snapshot: null }));
    }
    return cities.map((city) => ({
      city,
      snapshot: getCitySnapshot(now, city.zone, localZone),
    }));
  }, [now, localZone, cities]);

  /* ------------------------------ Planner data ------------------------------ */
  const plannerDay = useMemo(() => {
    if (!localZone || !plannerDate || !isValidDateString(plannerDate)) return null;
    try {
      return buildPlannerDay({
        date: plannerDate,
        localZone,
        cities: cities.map((city) => ({
          city: city.city,
          zone: city.zone,
          workingHours: normalizeWorkingHours(
            workingHoursMap[city.zone] ?? DEFAULT_WORKING_HOURS
          ),
        })),
      });
    } catch {
      return null;
    }
  }, [cities, localZone, plannerDate, workingHoursMap]);

  const plannerView = useMemo(() => {
    if (!plannerDay) return null;
    return buildPlannerView(plannerDay, markerMinutes, hour12);
  }, [hour12, markerMinutes, plannerDay]);

  const updateWorkingHours = (zone: string, patch: Partial<WorkingHours>) => {
    setWorkingHoursMap((prev) => {
      const current = normalizeWorkingHours(prev[zone] ?? DEFAULT_WORKING_HOURS);
      return { ...prev, [zone]: normalizeWorkingHours({ ...current, ...patch }) };
    });
  };

  const markerLeft = `${(markerMinutes / 1440) * 100}%`;

  const updateMarkerFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    setMarkerMinutes(snapPlannerMinutes(ratio * 1440));
  };

  const onStripKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 60 : PLANNER_SLOT_MINUTES;
    let next = markerMinutes;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next += step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next -= step;
    else if (event.key === "PageUp") next += 60;
    else if (event.key === "PageDown") next -= 60;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 1440 - PLANNER_SLOT_MINUTES;
    else return;
    event.preventDefault();
    setMarkerMinutes(snapPlannerMinutes(next));
  };

  const handleCopySummary = async () => {
    if (!plannerView) return;
    const ok = await copyText(plannerView.summary);
    setCopyState(ok ? "summary" : "failed");
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("idle"), 1800);
  };

  const handleDownloadIcs = () => {
    if (!plannerDay || !plannerView) return;
    const hours = Math.floor(plannerView.markerMinutes / 60);
    const minutes = plannerView.markerMinutes % 60;
    const ics = buildIcsInvite({
      title: "Meeting — world clock planner",
      description: plannerView.summary,
      start: plannerView.markerInstant,
      durationMinutes: 60,
    });
    downloadBlob(
      new Blob([ics], { type: "text/calendar;charset=utf-8" }),
      `meeting-${plannerDay.date}-${pad2(hours)}${pad2(minutes)}.ics`
    );
  };

  /* ---------------------------------- Render -------------------------------- */
  return (
    <div className="space-y-4">
      {/* ------------------------------- Hero card ------------------------------ */}
      <section className="bento-card p-4 sm:p-5 lg:p-6" aria-labelledby="world-clock-local-heading">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 id="world-clock-local-heading" className={sectionTitle}>
              Your local time
            </h2>
            <p className="mt-2 font-mono text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl xl:text-6xl">
              {localSnapshot
                ? formatClockTime(localSnapshot.parts, hour12, true)
                : "--:--:--"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] sm:text-sm">
              <span>
                {now && localZone
                  ? formatDateLongInZone(now, localZone)
                  : "Loading local date…"}
              </span>
              {localSnapshot && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  <Globe2 className="h-3 w-3" aria-hidden="true" />
                  {localSnapshot.utcOffsetLabel}
                </span>
              )}
            </div>
            {localZone && (
              <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                {localZone}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <div
              className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
              role="group"
              aria-label="Hour format"
            >
              <button
                type="button"
                onClick={() => setHour12(false)}
                aria-pressed={!hour12}
                className={`${toggleButtonBase} ${
                  !hour12
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                24h
              </button>
              <button
                type="button"
                onClick={() => setHour12(true)}
                aria-pressed={hour12}
                className={`${toggleButtonBase} ${
                  hour12
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                12h
              </button>
            </div>

            <div
              className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
              role="group"
              aria-label="City layout"
            >
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                className={`${toggleButtonBase} ${
                  view === "grid"
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-pressed={view === "list"}
                className={`${toggleButtonBase} ${
                  view === "list"
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                List
              </button>
            </div>
          </div>
        </div>

        {/* Add-city search */}
        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
          <div ref={pickerRef} className="relative max-w-xl">
            <label htmlFor="world-clock-city-search" className={`block ${sectionTitle}`}>
              Add a city
            </label>
            <div className="relative mt-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="world-clock-city-search"
                type="text"
                role="combobox"
                aria-expanded={pickerOpen}
                aria-controls="world-clock-city-list"
                aria-autocomplete="list"
                aria-activedescendant={
                  pickerOpen && pickerResults[activeResultIndex]
                    ? `world-clock-city-option-${activeResultIndex}`
                    : undefined
                }
                autoComplete="off"
                spellCheck={false}
                disabled={pickerFull}
                value={query}
                placeholder={
                  pickerFull
                    ? "City limit reached — remove one to add another"
                    : "Search city, country or IANA zone…"
                }
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                  setPickerOpen(true);
                }}
                onFocus={() => {
                  if (!pickerFull) {
                    setActiveIndex(0);
                    setPickerOpen(true);
                  }
                }}
                onClick={() => {
                  if (!pickerFull) setPickerOpen(true);
                }}
                onKeyDown={onSearchKeyDown}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 pl-9 pr-9 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear city search"
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {pickerOpen && !pickerFull && (
              <ul
                id="world-clock-city-list"
                role="listbox"
                aria-label="Matching cities"
                className="world-clock-menu absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5"
              >
                {pickerResults.length === 0 ? (
                  <li
                    role="presentation"
                    className="px-3 py-3 text-sm text-[var(--text-muted)]"
                  >
                    No matching cities. Try a city, country or IANA zone name.
                  </li>
                ) : (
                  pickerResults.map((entry, index) => {
                    const active = index === activeResultIndex;
                    return (
                      <li
                        key={entry.zone}
                        id={`world-clock-city-option-${index}`}
                        role="option"
                        aria-selected={active}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => handleAddCity(entry)}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                          active
                            ? "bg-[var(--accent-soft)] text-[var(--text-primary)]"
                            : "text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                              aria-hidden="true"
                            />
                            <span className="truncate">{entry.city}</span>
                          </span>
                          <span className="mt-0.5 block truncate pl-5 text-[11px] text-[var(--text-muted)]">
                            {entry.country ? `${entry.country} · ` : ""}
                            <span className="font-mono">{entry.zone}</span>
                          </span>
                        </span>
                        <span className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                          Add
                        </span>
                      </li>
                    );
                  })
                )}
              </ul>
            )}
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            {pickerFull
              ? `You can compare up to ${MAX_CITY_COUNT} cities. Remove one to add another.`
              : `${cities.length} of ${MAX_CITY_COUNT} cities · Saved locally and shared in the page URL.`}
          </p>
        </div>
      </section>

      {/* ------------------------------- City cards ----------------------------- */}
      <section aria-label="World clocks">
        <h2 className="sr-only">World clocks</h2>
        {citySnapshots.length === 0 ? (
          <div className="bento-card flex flex-col items-center justify-center gap-2 p-8 text-center">
            <Clock className="h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No cities yet
            </p>
            <p className="max-w-sm text-xs text-[var(--text-secondary)]">
              Search above to add a city and compare its time with yours.
            </p>
            <button
              type="button"
              onClick={() => searchInputRef.current?.focus()}
              className={`${secondaryButton} mt-2`}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Find a city
            </button>
          </div>
        ) : (
          <div
            className={
              view === "list"
                ? "grid grid-cols-1 gap-2"
                : "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            }
          >
            {citySnapshots.map(({ city, snapshot }, index) => {
              const isDragTarget =
                dragOverIndex === index && dragIndex !== null && dragIndex !== index;
              const relationClass =
                snapshot?.relation === "today"
                  ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "bg-[var(--warning-soft)] text-[var(--warning)]";
              return (
                <article
                  key={city.zone}
                  onDragOver={(event) => {
                    if (dragIndex === null) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    setDragOverIndex(index);
                  }}
                  onDrop={(event) => handleDrop(event, index)}
                  className={`bento-card min-w-0 p-4 ${
                    view === "list"
                      ? "flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5"
                      : "flex flex-col gap-3"
                  } ${
                    isDragTarget ? "border-[var(--accent-primary)]" : ""
                  } ${dragIndex === index ? "opacity-50" : ""}`}
                >
                  <div
                    className={`flex flex-wrap items-start justify-between gap-2 ${
                      view === "list" ? "sm:min-w-0 sm:flex-1 sm:flex-nowrap" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <h3 className="break-words text-base font-semibold leading-tight text-[var(--text-primary)]">
                        {city.city}
                      </h3>
                      <p className="mt-0.5 break-words text-[11px] leading-snug text-[var(--text-muted)]">
                        {city.country ? `${city.country} · ` : ""}
                        <span className="font-mono">{city.zone}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        draggable
                        onDragStart={(event) => handleDragStart(event, index)}
                        onDragEnd={() => {
                          setDragIndex(null);
                          setDragOverIndex(null);
                        }}
                        title="Drag to reorder"
                        aria-hidden="true"
                        className="inline-flex h-7 w-7 cursor-grab items-center justify-center rounded-lg text-[var(--text-muted)] active:cursor-grabbing"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMoveCity(index, index - 1)}
                        disabled={index === 0}
                        aria-label={`Move ${city.city} earlier`}
                        title="Move earlier"
                        className={iconButton}
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveCity(index, index + 1)}
                        disabled={index === cities.length - 1}
                        aria-label={`Move ${city.city} later`}
                        title="Move later"
                        className={iconButton}
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveCity(city.zone)}
                        aria-label={`Remove ${city.city}`}
                        title="Remove city"
                        className={`${iconButton} hover:text-[var(--danger)]`}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div
                    className={`flex flex-wrap items-end justify-between gap-3 ${
                      view === "list"
                        ? "sm:flex-nowrap sm:items-center sm:justify-end sm:gap-4"
                        : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                        {snapshot
                          ? formatClockTime(snapshot.parts, hour12, true)
                          : "--:--:--"}
                      </p>
                      {snapshot && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[var(--text-secondary)]">
                            {snapshot.dateShort}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-medium ${relationClass}`}
                          >
                            {snapshot.relationLabel}
                          </span>
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[var(--text-secondary)]">
                            {snapshot.offsetLabel}
                          </span>
                        </div>
                      )}
                    </div>
                    {snapshot && (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${
                          snapshot.dayState === "day"
                            ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                            : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                        }`}
                        title={`${city.city}: ${snapshot.dayStateLabel}`}
                      >
                        {snapshot.dayState === "day" ? (
                          <Sun className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Moon className="h-3 w-3" aria-hidden="true" />
                        )}
                        {snapshot.dayStateLabel}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ----------------------------- Meeting planner -------------------------- */}
      <section
        className="bento-card p-4 sm:p-5"
        aria-labelledby="world-clock-planner-heading"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="world-clock-planner-heading"
              className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
            >
              <Clock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              Meeting planner
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Drag the marker or use the slider to find a time that fits everyone&apos;s
              working hours.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label htmlFor="world-clock-planner-date" className="block">
              <span className={`block ${sectionTitle}`}>Date</span>
              <span className="mt-1 flex items-center gap-1.5">
                <Calendar
                  className="h-4 w-4 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="world-clock-planner-date"
                  type="date"
                  value={plannerDate}
                  onChange={(event) => setPlannerDate(event.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] sm:text-sm"
                />
              </span>
            </label>
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              disabled={!plannerView}
              className={secondaryButton}
            >
              {copyState === "summary" ? (
                <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copyState === "summary"
                ? "Copied"
                : copyState === "failed"
                  ? "Copy failed"
                  : "Copy summary"}
            </button>
            <button
              type="button"
              onClick={handleDownloadIcs}
              disabled={!plannerView}
              className={primaryButton}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export .ics
            </button>
          </div>
        </div>

        {!plannerView ? (
          <p className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-secondary)]">
            Choose a valid date to build the meeting timeline.
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Your time: {plannerView.localTimeAtMarker}
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
                Overlap: {plannerView.overlapLabel}
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-muted)]">
                60-minute meeting · {plannerView.dateLabel}
              </span>
            </div>

            {/* Ruler */}
            <div className="mt-4 px-3" aria-hidden="true">
              <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                {plannerView.rulerMarks.map((mark) => (
                  <span key={mark.minute}>{mark.label}</span>
                ))}
                <span>24</span>
              </div>
            </div>

            {/* Shared overlap strip */}
            <div className="mt-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={sectionTitle}>Everyone&apos;s working hours</span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {plannerView.overlapLabel}
                </span>
              </div>
              <div
                className="world-clock-strip relative mt-2 h-6 touch-none overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]"
                aria-hidden="true"
              >
                <div
                  className="grid h-full w-full"
                  style={{ gridTemplateColumns: `repeat(${PLANNER_SLOT_COUNT}, minmax(0, 1fr))` }}
                >
                  {plannerView.overlapSlots.map((active, slotIndex) => (
                    <span
                      key={slotIndex}
                      className={active ? "world-clock-overlap" : ""}
                    />
                  ))}
                </div>
                <span
                  className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[var(--text-primary)]"
                  style={{ left: markerLeft }}
                />
              </div>
            </div>

            {/* City strips */}
            <div className="mt-3 space-y-2">
              {plannerView.strips.map((strip) => {
                const hours = strip.workingHours;
                const workingStart = hours.start;
                const workingEnd = hours.end;
                return (
                  <div
                    key={strip.zone}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {strip.city}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          {strip.zone}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2 text-right">
                        <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                          {strip.localTimeAtMarker}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          {strip.localDateAtMarker}
                          {strip.relation !== "today" ? ` (${strip.relationLabel})` : ""}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            strip.isWorkingAtMarker
                              ? "bg-[var(--success-soft)] text-[var(--success)]"
                              : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)]"
                          }`}
                        >
                          {strip.isWorkingAtMarker ? "Working" : "Off hours"}
                        </span>
                      </div>
                    </div>

                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label={`Meeting time marker in ${strip.city}`}
                      aria-valuemin={0}
                      aria-valuemax={1440 - PLANNER_SLOT_MINUTES}
                      aria-valuenow={markerMinutes}
                      aria-valuetext={`${strip.localTimeAtMarker} in ${strip.city}`}
                      onPointerDown={(event) => {
                        event.currentTarget.setPointerCapture(event.pointerId);
                        setDraggingMarker(true);
                        updateMarkerFromPointer(event);
                      }}
                      onPointerMove={(event) => {
                        if (draggingMarker) updateMarkerFromPointer(event);
                      }}
                      onPointerUp={(event) => {
                        setDraggingMarker(false);
                        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                          event.currentTarget.releasePointerCapture(event.pointerId);
                        }
                      }}
                      onPointerCancel={() => setDraggingMarker(false)}
                      onKeyDown={onStripKeyDown}
                      className="world-clock-strip relative mt-2 h-7 cursor-pointer touch-none overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]"
                    >
                      <div
                        className="grid h-full w-full"
                        style={{
                          gridTemplateColumns: `repeat(${PLANNER_SLOT_COUNT}, minmax(0, 1fr))`,
                        }}
                      >
                        {strip.workingSlots.map((working, slotIndex) => (
                          <span
                            key={slotIndex}
                            className={working ? "world-clock-working" : ""}
                          />
                        ))}
                      </div>
                      <span
                        className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[var(--text-primary)]"
                        style={{ left: markerLeft }}
                      />
                      <span
                        className="pointer-events-none absolute top-0 h-3 w-3 -translate-x-1/2 rounded-full border border-[var(--bg-card)] bg-[var(--text-primary)]"
                        style={{ left: markerLeft }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                      <span>{strip.offsetLabel}</span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <label htmlFor={`world-clock-start-${strip.zone}`}>
                          Working
                        </label>
                        <select
                          id={`world-clock-start-${strip.zone}`}
                          aria-label={`${strip.city} working hours start`}
                          value={workingStart}
                          onChange={(event) =>
                            updateWorkingHours(strip.zone, {
                              start: Number(event.target.value),
                            })
                          }
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-1 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] sm:text-xs"
                        >
                          {startHours.map((hour) => (
                            <option key={hour} value={hour}>
                              {formatHourOption(hour)}
                            </option>
                          ))}
                        </select>
                        <span aria-hidden="true">–</span>
                        <select
                          aria-label={`${strip.city} working hours end`}
                          value={workingEnd}
                          onChange={(event) =>
                            updateWorkingHours(strip.zone, {
                              end: Number(event.target.value),
                            })
                          }
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-1 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] sm:text-xs"
                        >
                          {endHours.map((hour) => (
                            <option key={hour} value={hour}>
                              {formatHourOption(hour)}
                            </option>
                          ))}
                        </select>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {plannerView.strips.length === 0 && (
              <p className="mt-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-secondary)]">
                Add a city above to compare working hours in the planner.
              </p>
            )}

            {/* Shared range slider */}
            <label htmlFor="world-clock-marker" className="mt-4 block">
              <span className={`block ${sectionTitle}`}>
                Meeting time — {plannerView.localTimeAtMarker} your time
              </span>
              <input
                id="world-clock-marker"
                type="range"
                min={0}
                max={1440 - PLANNER_SLOT_MINUTES}
                step={PLANNER_SLOT_MINUTES}
                value={markerMinutes}
                onChange={(event) =>
                  setMarkerMinutes(snapPlannerMinutes(Number(event.target.value)))
                }
                aria-valuetext={`${plannerView.localTimeAtMarker} your time`}
                className="world-clock-range mt-2"
              />
            </label>
          </>
        )}
      </section>
    </div>
  );
}
