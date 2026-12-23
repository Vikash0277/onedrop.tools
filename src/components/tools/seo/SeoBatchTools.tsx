"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  buildMetaTags,
  buildOpenGraphTags,
  buildRobotsTxt,
  buildUtmUrl,
} from "@/lib/engines/seo";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textInputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";
const outputClass =
  "max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

function OutputCard({
  value,
  fileName,
  mimeType,
  placeholder,
}: {
  value: string;
  fileName: string;
  mimeType: string;
  placeholder: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          Generated code
        </span>
        <ResultActions value={value} fileName={fileName} mimeType={mimeType} />
      </div>
      <pre className={outputClass}>{value || placeholder}</pre>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Meta Tag Generator                                                  */
/* ------------------------------------------------------------------ */

export function MetaTagGenerator() {
  const [title, setTitle] = useState("tooldrop — Free Private Online Tools");
  const [description, setDescription] = useState(
    "Convert files, format code and calculate everyday numbers in your browser. Fast, free tools that never upload your data."
  );
  const [keywords, setKeywords] = useState("online tools, file converter, privacy first");
  const [author, setAuthor] = useState("");
  const [robots, setRobots] = useState("index, follow");
  const [canonical, setCanonical] = useState("https://example.com/");
  const [viewport, setViewport] = useState("width=device-width, initial-scale=1");
  const [includeViewport, setIncludeViewport] = useState(true);

  const outcome = useMemo(() => {
    try {
      return {
        tags: buildMetaTags({
          title,
          description,
          keywords,
          author,
          robots,
          canonical,
          viewport: includeViewport ? viewport : undefined,
        }),
        error: null as string | null,
      };
    } catch (error) {
      return {
        tags: "",
        error: error instanceof Error ? error.message : "Could not build meta tags.",
      };
    }
  }, [author, canonical, description, includeViewport, keywords, robots, title, viewport]);

  const titleLength = title.trim().length;
  const descriptionLength = description.trim().length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="meta-title" className={labelClass}>
              Page title
            </label>
            <span
              className={`font-mono text-[11px] ${
                titleLength > 60 ? "text-[var(--danger)]" : "text-[var(--text-muted)]"
              }`}
            >
              {titleLength} / 60
            </span>
          </div>
          <input
            id="meta-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Your page title"
            className={`mt-1 ${textInputClass}`}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="meta-description" className={labelClass}>
              Meta description
            </label>
            <span
              className={`font-mono text-[11px] ${
                descriptionLength > 160
                  ? "text-[var(--danger)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              {descriptionLength} / 160
            </span>
          </div>
          <textarea
            id="meta-description"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="A short summary that appears in search results."
            className={`mt-1 ${textInputClass}`}
          />
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Aim for 50–60 characters for the title and 120–160 for the description
            so search engines do not cut them off.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="meta-keywords" className={labelClass}>
              Keywords (comma separated)
            </label>
            <input
              id="meta-keywords"
              value={keywords}
              onChange={(event) => setKeywords(event.target.value)}
              placeholder="tool, converter, free"
              className={`mt-1 ${textInputClass}`}
            />
          </div>
          <div>
            <label htmlFor="meta-author" className={labelClass}>
              Author (optional)
            </label>
            <input
              id="meta-author"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              placeholder="Your name or brand"
              className={`mt-1 ${textInputClass}`}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="meta-robots" className={labelClass}>
              Robots directive
            </label>
            <select
              id="meta-robots"
              value={robots}
              onChange={(event) => setRobots(event.target.value)}
              className={`mt-1 ${selectClass}`}
            >
              <option value="index, follow">index, follow</option>
              <option value="noindex, follow">noindex, follow</option>
              <option value="index, nofollow">index, nofollow</option>
              <option value="noindex, nofollow">noindex, nofollow</option>
            </select>
          </div>
          <div>
            <label htmlFor="meta-canonical" className={labelClass}>
              Canonical URL (optional)
            </label>
            <input
              id="meta-canonical"
              value={canonical}
              onChange={(event) => setCanonical(event.target.value)}
              placeholder="https://example.com/page"
              className={`mt-1 ${inputClass}`}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={includeViewport}
              onChange={(event) => setIncludeViewport(event.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            Include responsive viewport meta tag
          </label>
          {includeViewport && (
            <input
              aria-label="Viewport content"
              value={viewport}
              onChange={(event) => setViewport(event.target.value)}
              className={inputClass}
            />
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setTitle("Your page title");
            setDescription("Describe your page in about 150 characters for search results.");
            setKeywords("");
            setAuthor("");
            setRobots("index, follow");
            setCanonical("");
            setViewport("width=device-width, initial-scale=1");
          }}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset to a blank example
        </button>
      </div>

      <div className="min-w-0 space-y-4">
        {outcome.error && <ErrorAlert message={outcome.error} />}
        <OutputCard
          value={outcome.tags}
          fileName="meta-tags.html"
          mimeType="text/html"
          placeholder="Fill in a title or description to generate meta tags."
        />
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Search result preview
          </div>
          <div className="mt-2 truncate text-base font-medium text-[var(--text-primary)]">
            {title.trim() || "Page title"}
          </div>
          <div className="truncate font-mono text-xs text-[var(--success)]">
            {canonical.trim() || "https://example.com/"}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
            {description.trim() || "Meta description preview appears here."}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Open Graph Tag Generator                                            */
/* ------------------------------------------------------------------ */

export function OpenGraphTagGenerator() {
  const [title, setTitle] = useState("tooldrop — Free Private Online Tools");
  const [description, setDescription] = useState(
    "Convert files, format code and calculate in your browser with tools that never upload your data."
  );
  const [url, setUrl] = useState("https://example.com/");
  const [image, setImage] = useState("https://example.com/og-image.png");
  const [siteName, setSiteName] = useState("tooldrop");
  const [type, setType] = useState("website");
  const [twitterCard, setTwitterCard] = useState<"summary" | "summary_large_image">(
    "summary_large_image"
  );

  const outcome = useMemo(() => {
    try {
      return {
        tags: buildOpenGraphTags({
          title,
          description,
          url,
          image,
          siteName,
          type,
          twitterCard,
        }),
        error: null as string | null,
      };
    } catch (error) {
      return {
        tags: "",
        error: error instanceof Error ? error.message : "Could not build Open Graph tags.",
      };
    }
  }, [description, image, siteName, title, twitterCard, type, url]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <div>
          <label htmlFor="og-title" className={labelClass}>
            Share title
          </label>
          <input
            id="og-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Page title shown on social cards"
            className={`mt-1 ${textInputClass}`}
          />
        </div>

        <div>
          <label htmlFor="og-description" className={labelClass}>
            Share description
          </label>
          <textarea
            id="og-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="One or two sentences about the page."
            className={`mt-1 ${textInputClass}`}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="og-url" className={labelClass}>
              Canonical page URL
            </label>
            <input
              id="og-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/page"
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="og-image" className={labelClass}>
              Preview image URL (optional)
            </label>
            <input
              id="og-image"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://example.com/og.png"
              className={`mt-1 ${inputClass}`}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="og-site-name" className={labelClass}>
              Site name
            </label>
            <input
              id="og-site-name"
              value={siteName}
              onChange={(event) => setSiteName(event.target.value)}
              placeholder="Your brand"
              className={`mt-1 ${textInputClass}`}
            />
          </div>
          <div>
            <label htmlFor="og-type" className={labelClass}>
              Content type
            </label>
            <select
              id="og-type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              className={`mt-1 ${selectClass}`}
            >
              <option value="website">website</option>
              <option value="article">article</option>
              <option value="product">product</option>
              <option value="profile">profile</option>
              <option value="video.other">video.other</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="og-twitter-card" className={labelClass}>
            X / Twitter card style
          </label>
          <select
            id="og-twitter-card"
            value={twitterCard}
            onChange={(event) =>
              setTwitterCard(event.target.value as "summary" | "summary_large_image")
            }
            className={`mt-1 ${selectClass}`}
          >
            <option value="summary_large_image">summary_large_image (big image)</option>
            <option value="summary">summary (small square image)</option>
          </select>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          Recommended share image size is 1200×630 pixels and under 5 MB. Use an
          absolute https URL so every platform can fetch it.
        </p>
      </div>

      <div className="min-w-0 space-y-4">
        {outcome.error && <ErrorAlert message={outcome.error} />}
        <OutputCard
          value={outcome.tags}
          fileName="open-graph-tags.html"
          mimeType="text/html"
          placeholder="Enter a title and URL to generate Open Graph tags."
        />

        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <div className="flex h-36 items-center justify-center border-b border-[var(--border-subtle)] bg-[var(--bg-card-hover)] px-4 text-center font-mono text-[11px] break-all text-[var(--text-muted)]">
            {image.trim() || "No preview image URL provided"}
          </div>
          <div className="space-y-1 p-4">
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              {siteName.trim() || "Website"} · {type}
            </div>
            <div className="text-base font-semibold text-[var(--text-primary)]">
              {title.trim() || "Share title"}
            </div>
            <div className="text-sm text-[var(--text-secondary)]">
              {description.trim() || "Share description preview."}
            </div>
            <div className="font-mono text-xs text-[var(--text-muted)]">
              {url.trim() || "https://example.com/"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Robots.txt Generator                                                */
/* ------------------------------------------------------------------ */

interface RobotsRuleDraft {
  id: string;
  userAgent: string;
  allow: string;
  disallow: string;
  crawlDelay: string;
}

function splitLines(value: string): string[] {
  return value
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function RobotsTxtGenerator() {
  const [rejectAll, setRejectAll] = useState(false);
  const [rules, setRules] = useState<RobotsRuleDraft[]>([
    {
      id: "rule-1",
      userAgent: "*",
      allow: "",
      disallow: "/admin\n/private",
      crawlDelay: "",
    },
  ]);
  const [sitemaps, setSitemaps] = useState("https://example.com/sitemap.xml");

  const outcome = useMemo(() => {
    try {
      const text = buildRobotsTxt({
        disallowAll: rejectAll,
        rules: rules.map((rule) => ({
          userAgent: rule.userAgent,
          allow: splitLines(rule.allow),
          disallow: splitLines(rule.disallow),
          crawlDelay: rule.crawlDelay,
        })),
        sitemaps: splitLines(sitemaps),
      });
      return { text, error: null as string | null };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not build robots.txt.",
      };
    }
  }, [rejectAll, rules, sitemaps]);

  const updateRule = (id: string, patch: Partial<RobotsRuleDraft>) => {
    setRules((prev) =>
      prev.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule))
    );
  };

  const addRule = () => {
    setRules((prev) => [
      ...prev,
      {
        id: `rule-${Date.now()}`,
        userAgent: "Googlebot",
        allow: "",
        disallow: "",
        crawlDelay: "",
      },
    ]);
  };

  const applyPreset = (preset: "allow" | "wordpress" | "reject") => {
    if (preset === "reject") {
      setRejectAll(true);
      return;
    }
    setRejectAll(false);
    if (preset === "allow") {
      setRules([
        {
          id: "rule-1",
          userAgent: "*",
          allow: "",
          disallow: "",
          crawlDelay: "",
        },
      ]);
      return;
    }
    setRules([
      {
        id: "rule-1",
        userAgent: "*",
        allow: "/wp-admin/admin-ajax.php",
        disallow:
          "/wp-admin/\n/wp-login.php\n/wp-content/plugins/\n/wp-content/themes/\n/?s=",
        crawlDelay: "",
      },
    ]);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset("allow")}
            className={secondaryButton}
          >
            Allow everything
          </button>
          <button
            type="button"
            onClick={() => applyPreset("wordpress")}
            className={secondaryButton}
          >
            WordPress site
          </button>
          <button
            type="button"
            onClick={() => applyPreset("reject")}
            className={secondaryButton}
          >
            Block all crawlers
          </button>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={rejectAll}
            onChange={(event) => setRejectAll(event.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          Disallow all robots (staging or private site)
        </label>

        {!rejectAll && (
          <div className="space-y-3">
            {rules.map((rule, index) => (
              <div
                key={rule.id}
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Rule group {index + 1}
                  </span>
                  {rules.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setRules((prev) => prev.filter((item) => item.id !== rule.id))
                      }
                      className="inline-flex items-center gap-1 text-xs text-[var(--danger)] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${rule.id}-agent`} className={labelClass}>
                      User-agent
                    </label>
                    <input
                      id={`${rule.id}-agent`}
                      value={rule.userAgent}
                      onChange={(event) =>
                        updateRule(rule.id, { userAgent: event.target.value })
                      }
                      placeholder="* or Googlebot"
                      className={`mt-1 ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${rule.id}-delay`} className={labelClass}>
                      Crawl-delay seconds (optional)
                    </label>
                    <input
                      id={`${rule.id}-delay`}
                      type="number"
                      min={0}
                      step="any"
                      value={rule.crawlDelay}
                      onChange={(event) =>
                        updateRule(rule.id, { crawlDelay: event.target.value })
                      }
                      placeholder="e.g. 5"
                      className={`mt-1 ${inputClass}`}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${rule.id}-allow`} className={labelClass}>
                      Allow paths (one per line)
                    </label>
                    <textarea
                      id={`${rule.id}-allow`}
                      rows={3}
                      value={rule.allow}
                      onChange={(event) =>
                        updateRule(rule.id, { allow: event.target.value })
                      }
                      placeholder="/public/"
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${rule.id}-disallow`} className={labelClass}>
                      Disallow paths (one per line)
                    </label>
                    <textarea
                      id={`${rule.id}-disallow`}
                      rows={3}
                      value={rule.disallow}
                      onChange={(event) =>
                        updateRule(rule.id, { disallow: event.target.value })
                      }
                      placeholder="/admin/"
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
                    />
                  </div>
                </div>
              </div>
            ))}

            <button type="button" onClick={addRule} className={secondaryButton}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add rule group
            </button>
          </div>
        )}

        <div>
          <label htmlFor="robots-sitemaps" className={labelClass}>
            Sitemap URLs (one per line)
          </label>
          <textarea
            id="robots-sitemaps"
            rows={2}
            value={sitemaps}
            onChange={(event) => setSitemaps(event.target.value)}
            placeholder="https://example.com/sitemap.xml"
            className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        {outcome.error && <ErrorAlert message={outcome.error} />}
        <OutputCard
          value={outcome.text}
          fileName="robots.txt"
          mimeType="text/plain"
          placeholder="Your robots.txt output will appear here."
        />
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          Upload the downloaded file to the root of your domain so it is served at
          <code className="mx-1 rounded bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[var(--text-primary)]">
            /robots.txt
          </code>
          . Longer path prefixes win over shorter ones, and every rule group
          applies only to the user-agent listed above it.
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* UTM Link Builder                                                    */
/* ------------------------------------------------------------------ */

const UTM_PRESETS = [
  { label: "Google Ads", source: "google", medium: "cpc", campaign: "brand-search" },
  { label: "Email newsletter", source: "newsletter", medium: "email", campaign: "weekly-digest" },
  { label: "Instagram bio", source: "instagram", medium: "social", campaign: "profile-link" },
  { label: "Partner blog", source: "partner", medium: "referral", campaign: "guest-post" },
];

export function UtmLinkBuilder() {
  const [baseUrl, setBaseUrl] = useState("https://example.com/landing-page");
  const [source, setSource] = useState("google");
  const [medium, setMedium] = useState("cpc");
  const [campaign, setCampaign] = useState("spring-sale");
  const [term, setTerm] = useState("");
  const [content, setContent] = useState("");

  const outcome = useMemo(() => {
    try {
      const url = buildUtmUrl(baseUrl, { source, medium, campaign, term, content });
      return { url, error: null as string | null };
    } catch (error) {
      return {
        url: "",
        error: error instanceof Error ? error.message : "Could not build UTM link.",
      };
    }
  }, [baseUrl, campaign, content, medium, source, term]);

  const breakdown = [
    { key: "utm_source", label: "Source", value: source.trim().toLowerCase() },
    { key: "utm_medium", label: "Medium", value: medium.trim().toLowerCase() },
    { key: "utm_campaign", label: "Campaign", value: campaign.trim().toLowerCase() },
    { key: "utm_term", label: "Term", value: term.trim().toLowerCase() },
    { key: "utm_content", label: "Content", value: content.trim().toLowerCase() },
  ].filter((item) => item.value);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <div>
          <label htmlFor="utm-base" className={labelClass}>
            Destination URL
          </label>
          <input
            id="utm-base"
            value={baseUrl}
            onChange={(event) => setBaseUrl(event.target.value)}
            placeholder="https://example.com/page"
            className={`mt-1 ${inputClass}`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {UTM_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setSource(preset.source);
                setMedium(preset.medium);
                setCampaign(preset.campaign);
              }}
              className={secondaryButton}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="utm-source" className={labelClass}>
              Campaign source (utm_source)
            </label>
            <input
              id="utm-source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder="google"
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="utm-medium" className={labelClass}>
              Campaign medium (utm_medium)
            </label>
            <input
              id="utm-medium"
              value={medium}
              onChange={(event) => setMedium(event.target.value)}
              placeholder="cpc"
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="utm-campaign" className={labelClass}>
              Campaign name (utm_campaign)
            </label>
            <input
              id="utm-campaign"
              value={campaign}
              onChange={(event) => setCampaign(event.target.value)}
              placeholder="spring-sale"
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="utm-term" className={labelClass}>
              Paid keyword (utm_term, optional)
            </label>
            <input
              id="utm-term"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="running shoes"
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="utm-content" className={labelClass}>
              Ad or link variant (utm_content, optional)
            </label>
            <input
              id="utm-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="blue-button"
              className={`mt-1 ${inputClass}`}
            />
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          Keep source, medium and campaign consistent and lowercase so analytics
          tools report them as one channel instead of several.
        </p>
      </div>

      <div className="min-w-0 space-y-4">
        {outcome.error && <ErrorAlert message={outcome.error} />}
        <OutputCard
          value={outcome.url}
          fileName="utm-link.txt"
          mimeType="text/plain"
          placeholder="Enter a destination URL and campaign details."
        />

        {breakdown.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            <div className="border-b border-[var(--border-subtle)] px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Parameter breakdown
            </div>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {breakdown.map((item) => (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <span className="text-[var(--text-secondary)]">{item.label}</span>
                  <code className="break-all font-mono text-[var(--text-primary)]">
                    {item.key}={item.value}
                  </code>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setBaseUrl("https://example.com/landing-page");
            setSource("google");
            setMedium("cpc");
            setCampaign("spring-sale");
            setTerm("");
            setContent("");
          }}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset example
        </button>
      </div>
    </div>
  );
}
