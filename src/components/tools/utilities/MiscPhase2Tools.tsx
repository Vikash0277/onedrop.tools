"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Printer, RefreshCw, Trash2 } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  WORLD_CLOCK_ZONES,
  buildArticleSchemaJsonLd,
  buildCalendarWeeks,
  buildFaqSchemaJsonLd,
  buildSitemapXml,
  calculateBusinessDays,
  generateRandomTeams,
  generateSecretSantaPairs,
  getIsoWeekNumber,
  pickYesOrNo,
} from "@/lib/engines/phase2Batch4";
import { parseNameList } from "@/lib/engines/random";
import { formatDateTimeInZone } from "@/lib/engines/timeTools";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-36 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function BusinessDaysCalculator() {
  const [start, setStart] = useState("2026-12-01");
  const [end, setEnd] = useState("2026-12-31");

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateBusinessDays(start, end), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid dates." };
    }
  }, [start, end]);

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="bd-s" className={labelClass}>Start date</label><input id="bd-s" type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="bd-e" className={labelClass}>End date</label><input id="bd-e" type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Business days (Mon–Fri)</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--accent-primary)]">{res.businessDays}</p></div>
          <div className={cardClass}><p className={labelClass}>Weekend days</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.weekendDays}</p></div>
          <div className={cardClass}><p className={labelClass}>Total calendar days</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.totalDays}</p></div>
        </div>
      )}
    </div>
  );
}

export function WorldClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {WORLD_CLOCK_ZONES.map((item) => (
        <div key={item.zone} className={cardClass}>
          <p className="text-sm font-semibold text-[var(--text-primary)]">{item.city}</p>
          <p className="mt-1 font-mono text-sm text-[var(--accent-primary)]">
            {formatDateTimeInZone(now, item.zone)}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">{item.zone}</p>
        </div>
      ))}
    </div>
  );
}

const MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function CalendarGenerator() {
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11);
  const weeks = useMemo(() => buildCalendarWeeks(year, month), [year, month]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label htmlFor="cal-mo" className={labelClass}>Month</label>
          <select id="cal-mo" value={month} onChange={(e) => setMonth(Number(e.target.value))} className={selectClass}>
            {MONTH_LABELS.map((m, idx) => (
              <option key={m} value={idx}>{m}</option>
            ))}
          </select>
        </div>
        <div className="w-28 space-y-1.5">
          <label htmlFor="cal-yr" className={labelClass}>Year</label>
          <input id="cal-yr" type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value) || 2026)} className={`${inputClass} font-mono`} />
        </div>
        <button type="button" onClick={() => window.print()} className={`${primaryButton} ml-auto`}>
          <Printer className="size-3.5" aria-hidden="true" />
          Print Calendar
        </button>
      </div>

      <div className={cardClass}>
        <p className="mb-3 text-center text-lg font-semibold text-[var(--text-primary)]">
          {MONTH_LABELS[month]} {year}
        </p>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[var(--text-muted)]">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {weeks.flat().map((day, idx) => (
            <div
              key={idx}
              className="flex h-14 items-start justify-end rounded-lg border border-[var(--border-subtle)] p-1.5 font-mono text-xs text-[var(--text-primary)]"
            >
              {day ?? ""}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WeekNumberCalculator() {
  const [dateIso, setDateIso] = useState("2026-12-23");

  const { res, error } = useMemo(() => {
    try {
      return { res: getIsoWeekNumber(dateIso), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid date." };
    }
  }, [dateIso]);

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="wk-date" className={labelClass}>Select date</label>
        <input id="wk-date" type="date" value={dateIso} onChange={(e) => setDateIso(e.target.value)} className={inputClass} />
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>ISO Week Number</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--accent-primary)]">Week {res.isoWeek}</p></div>
          <div className={cardClass}><p className={labelClass}>Day of Year</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">Day {res.dayOfYear}</p></div>
          <div className={cardClass}><p className={labelClass}>Weekday (ISO {res.isoYear})</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{res.weekday}</p></div>
        </div>
      )}
    </div>
  );
}

export function SchemaMarkupGenerator() {
  const [type, setType] = useState<"Article" | "Product" | "Organization" | "LocalBusiness">("Article");
  const [name, setName] = useState("Fast Offline Browser Tools");
  const [description, setDescription] = useState("Privacy-first utilities that run locally without server uploads.");
  const [url, setUrl] = useState("https://tooldrop.online");
  const [extra, setExtra] = useState("tooldrop Editorial");

  const output = useMemo(
    () => buildArticleSchemaJsonLd({ type, name, description, url, extra }),
    [type, name, description, url, extra]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="sch-type" className={labelClass}>Schema type</label>
          <select id="sch-type" value={type} onChange={(e) => setType(e.target.value as "Article" | "Product" | "Organization" | "LocalBusiness")} className={selectClass}>
            <option value="Article">Article</option>
            <option value="Product">Product</option>
            <option value="Organization">Organization</option>
            <option value="LocalBusiness">LocalBusiness</option>
          </select>
        </div>
        <div className="space-y-1.5"><label htmlFor="sch-name" className={labelClass}>Name / Headline</label><input id="sch-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="sch-url" className={labelClass}>Canonical URL</label><input id="sch-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="sch-extra" className={labelClass}>{type === "Article" ? "Author" : type === "Product" ? "Brand" : "Phone"}</label><input id="sch-extra" type="text" value={extra} onChange={(e) => setExtra(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5 sm:col-span-2"><label htmlFor="sch-desc" className={labelClass}>Description</label><input id="sch-desc" type="text" value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} /></div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className={labelClass}>JSON-LD markup</span>
          <ResultActions value={output} fileName="schema.html" mimeType="text/html" />
        </div>
        <textarea readOnly value={output} className={`${textareaClass} font-mono text-sm`} aria-label="Generated Schema JSON-LD" />
      </div>
    </div>
  );
}

export function FaqSchemaGenerator() {
  const [items, setItems] = useState([
    { question: "Are files uploaded to a server?", answer: "No. Everything runs locally in your browser." },
    { question: "Is this tool free to use?", answer: "Yes, completely free with no sign-up required." },
  ]);

  const { output, error } = useMemo(() => {
    try {
      return { output: buildFaqSchemaJsonLd(items), error: null };
    } catch (err) {
      return { output: "", error: err instanceof Error ? err.message : "Add an item." };
    }
  }, [items]);

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className={`${cardClass} space-y-2`}>
            <div className="flex items-center justify-between">
              <span className={labelClass}>FAQ #{idx + 1}</span>
              <button type="button" onClick={() => setItems((p) => p.filter((_, i) => i !== idx))} disabled={items.length <= 1} className={secondaryButton}>
                <Trash2 className="size-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
            <input
              type="text"
              value={item.question}
              onChange={(e) => setItems((p) => p.map((it, i) => (i === idx ? { ...it, question: e.target.value } : it)))}
              placeholder="Question…"
              className={inputClass}
            />
            <input
              type="text"
              value={item.answer}
              onChange={(e) => setItems((p) => p.map((it, i) => (i === idx ? { ...it, answer: e.target.value } : it)))}
              placeholder="Answer…"
              className={inputClass}
            />
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setItems((p) => [...p, { question: "", answer: "" }])} className={secondaryButton}>
        <Plus className="size-3.5" aria-hidden="true" />
        Add FAQ item
      </button>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className={labelClass}>FAQPage JSON-LD</span>
          <ResultActions value={output} fileName="faq-schema.html" mimeType="text/html" />
        </div>
        <textarea readOnly value={output} className={`${textareaClass} font-mono text-sm`} aria-label="FAQPage JSON-LD" />
      </div>
    </div>
  );
}

export function SitemapXmlGenerator() {
  const [urls, setUrls] = useState("https://tooldrop.online/\nhttps://tooldrop.online/json-formatter\nhttps://tooldrop.online/merge-pdf");
  const [freq, setFreq] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [priority, setPriority] = useState("0.8");

  const { output, error } = useMemo(() => {
    try {
      return { output: buildSitemapXml(urls, freq, priority), error: null };
    } catch (err) {
      return { output: "", error: err instanceof Error ? err.message : "Enter URLs." };
    }
  }, [urls, freq, priority]);

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="sm-freq" className={labelClass}>Change frequency</label>
          <select id="sm-freq" value={freq} onChange={(e) => setFreq(e.target.value as "daily" | "weekly" | "monthly")} className={selectClass}>
            <option value="daily">daily</option>
            <option value="weekly">weekly</option>
            <option value="monthly">monthly</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sm-prio" className={labelClass}>Priority</label>
          <select id="sm-prio" value={priority} onChange={(e) => setPriority(e.target.value)} className={selectClass}>
            <option value="1.0">1.0</option>
            <option value="0.8">0.8</option>
            <option value="0.5">0.5</option>
          </select>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="sm-urls" className={labelClass}>URLs (one per line)</label>
          <textarea id="sm-urls" value={urls} onChange={(e) => setUrls(e.target.value)} className={`${textareaClass} font-mono text-sm`} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className={labelClass}>sitemap.xml</span>
            <ResultActions value={output} fileName="sitemap.xml" mimeType="application/xml" />
          </div>
          <textarea readOnly value={output} className={`${textareaClass} font-mono text-sm`} aria-label="Generated sitemap.xml" />
        </div>
      </div>
    </div>
  );
}

export function RandomTeamGenerator() {
  const [namesText, setNamesText] = useState("Aarav\nBhavna\nChetan\nDiya\nEshan\nFarah");
  const [teamCount, setTeamCount] = useState(2);
  const [teams, setTeams] = useState<string[][]>([]);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      const names = parseNameList(namesText);
      setTeams(generateRandomTeams(names, teamCount));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate teams.");
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="rt-count" className={labelClass}>Number of teams</label>
          <input id="rt-count" type="number" min={2} max={20} value={teamCount} onChange={(e) => setTeamCount(Math.max(2, Number(e.target.value) || 2))} className={`${inputClass} font-mono`} />
        </div>
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Split into teams
        </button>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="rt-names" className={labelClass}>Participant names (one per line or comma-separated)</label>
        <textarea id="rt-names" value={namesText} onChange={(e) => setNamesText(e.target.value)} className={textareaClass} />
      </div>
      {teams.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((members, idx) => (
            <div key={idx} className={cardClass}>
              <p className="text-xs font-semibold text-[var(--accent-primary)]">Team {idx + 1}</p>
              <ul className="mt-2 space-y-1 text-sm text-[var(--text-primary)]">
                {members.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SecretSantaGenerator() {
  const [namesText, setNamesText] = useState("Alice\nBob\nCarol\nDave");
  const [pairs, setPairs] = useState<Array<{ giver: string; receiver: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      setPairs(generateSecretSantaPairs(parseNameList(namesText)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not pair participants.");
    }
  };

  const report = pairs.map((p) => `${p.giver} -> ${p.receiver}`).join("\n");

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Draw Secret Santa pairs
        </button>
        <ResultActions value={report} fileName="secret-santa.txt" mimeType="text/plain" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="ss-names" className={labelClass}>Participants (one per line)</label>
        <textarea id="ss-names" value={namesText} onChange={(e) => setNamesText(e.target.value)} className={textareaClass} />
      </div>
      {pairs.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {pairs.map((p) => (
            <div key={p.giver} className={`${cardClass} flex items-center justify-between text-sm`}>
              <span className="font-semibold text-[var(--text-primary)]">{p.giver}</span>
              <span className="font-mono text-xs text-[var(--text-muted)]">gifts to</span>
              <span className="font-semibold text-[var(--accent-primary)]">{p.receiver}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function YesOrNoPicker() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<"YES" | "NO" | null>(null);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="yn-q" className={labelClass}>Your question (optional)</label>
        <input
          id="yn-q"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Should we ship this today?"
          className={inputClass}
        />
      </div>
      <button type="button" onClick={() => setAnswer(pickYesOrNo())} className={primaryButton}>
        <RefreshCw className="size-3.5" aria-hidden="true" />
        Pick Yes or No
      </button>
      <div className={`${cardClass} text-center`}>
        {question.trim() && (
          <p className="mb-1 text-xs text-[var(--text-muted)]">{question}</p>
        )}
        <p className="font-mono text-4xl font-bold text-[var(--accent-primary)]">
          {answer ?? "—"}
        </p>
      </div>
    </div>
  );
}
