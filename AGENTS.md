# AGENTS.md — tooldrop (tooldrop.online)

Engineering and design rules for every AI coding agent in this repo. This replaces `AGENT.md`. Keep one file only, named `AGENTS.md`, in the project root. If a task conflicts with a rule here, stop and say so instead of working around it.

---

## 0. Copy-paste prompt (for starting any agent)

> You are working on tooldrop, a free, privacy-first toolbox of browser-based utilities. Follow `AGENTS.md` exactly.
>
> **Design is fixed:** pages are built from **bento cards**, and the site has **exactly three themes: `light`, `dark` and `sketch` (sketchbook)**. Do not add, invent or imitate any other theme or a non-bento layout. Themes differ only in CSS tokens and a few scoped CSS rules in `globals.css`. Components never know which theme is active.
>
> Use semantic tokens (`var(--bg-card)` and friends), never hardcoded colors. Before you finish, check your work in all three themes at desktop, tablet and phone widths. Never upload user files anywhere. Report what you changed and what you tested.

---

## 1. Product and architecture principles

- **Client-side first:** process files (PDFs, images, text, JSON, QR codes) in the browser so users get instant results with no upload delay.
- **No uploads, ever:** never send user files or pasted content to a server, API, log or analytics event. Page-view analytics only, never file names, sizes or contents.
- **No login wall for core tools:** the navigation rail, tool workspaces, pinned favorites (`localStorage`) and recent tools (`localStorage`) work before any login. There are no required accounts.
- **Works offline** after first load. No runtime CDN or Google Fonts requests. Fonts are self-hosted through `next/font`.
- **SEO per tool:** every tool has its own route at `src/app/tools/[slug]/page.tsx`, registered in `src/config/tools.ts` with a unique `title`, `description`, H1 and FAQ structured data.
- **Do not copy competitors:** no code, copy, layouts, icons or tool lists from other sites. Write original text and code.
- **Scope discipline:** change only files relevant to the task. Do not add backend servers, databases or authentication unless explicitly asked.

---

## 2. Design law: bento cards and three themes

### 2.1 Bento is mandatory

- The main content of every page is a **bento grid of bento cards** (`BentoGrid` and the `bento-card` class). Do not rebuild them.
- Every block of content (tool preview, category, info, FAQ, sponsor, stats) is one `bento-card`. Give the most important card the biggest size.
- Allowed outside cards: the `IconRail`, the top search bar, breadcrumbs, the page title row and the footer.
- **Forbidden layouts:** stacked full-width sections with no cards, plain bullet or table lists as a page layout, carousels or masonry, hero banners with background images, or layouts borrowed from other design systems. Ask first if a design needs something that is not a card.

### 2.2 Exactly three themes

| Theme | Applied as | Look |
| --- | --- | --- |
| Light | `:root` (class `light`) | Clean, high-contrast, soft shadows |
| Dark | `.dark` | Same layout, dark surfaces, brighter accents |
| Sketchbook | `.sketch` | Paper with a dot grid, thick ink outlines, uneven corners, hard offset shadows, handwritten headings |

- Themes are switched by `next-themes` with `attribute="class"` and `themes={["light", "dark", "sketch"]}`. The class goes on `<html>`. The default follows the system (`light` or `dark`). `sketch` is chosen by the user and remembered.
- The theme toggle in the `IconRail` offers exactly three options: Light, Dark, Sketch.
- **Do not add, propose or imitate any other theme** (terminal, glass, brutalist, blueprint, neon, retro, pastel, newsprint, Dracula or similar). Mockups of those on the design canvas are explorations only. They are not part of the product.

### 2.3 Themes are CSS-only

- A theme is a block of token values plus a few scoped rules in `globals.css`. Components, markup and props are identical in every theme.
- **Never** write `if (theme === "sketch")`, per-theme JSX, or different components per theme.
- Allowed per-theme differences: colors, borders, radii, shadows, fonts, the page background pattern, and small decorations (card tilt, tape strip) written under `.sketch`.
- **Every token defined in `:root` must also be defined in `.dark` and in `.sketch`.** If you add a token, add it to all three in the same change.

### 2.4 Tokens

| Token | Use |
| --- | --- |
| `--bg-canvas` | page background |
| `--bg-rail` | collapsible icon rail |
| `--bg-card` | bento cards and tool panels |
| `--border-subtle` | card and control borders |
| `--text-primary` | main text |
| `--text-secondary` | helper text |
| `--text-muted` | captions, meta |
| `--accent-primary` | brand accent (currently green) |
| `--accent-soft` | soft accent fills |

Code, JSON, hashes and file sizes use `font-mono`.

### 2.5 Tailwind rules

Tailwind is for layout. Theme values come from tokens.

- **Allowed:** flex, grid, gap, padding, margin, sizing, text size, truncation, responsive prefixes, and token-backed colors such as `bg-[var(--bg-card)]`, `text-[var(--text-primary)]`, `border-[var(--border-subtle)]`.
- **Forbidden:** hex or rgb values (`bg-[#fff]`, `rgba(...)` in CSS), Tailwind's built-in palette (`bg-gray-100`, `text-green-600`), and `dark:` variants for color. A `dark:` variant does nothing in the sketch theme, so use tokens instead.
- Never hardcode pure `#000000` or `#FFFFFF` surfaces.
- In custom CSS (like `.category-tool-*`), mix colors from tokens, for example `color-mix(in srgb, var(--accent-primary) 16%, transparent)`, and do not duplicate rules under `.dark`.

### 2.6 Sketch rules

- Headings and card titles use the handwritten display font (Caveat). Body text uses Patrick Hand. Code and tool output use Courier Prime.
- **Tool inputs, textareas and results stay easy to read:** at least 16px, ink on paper, never the handwritten font for long output.
- Text contrast is at least 4.5:1 in all three themes.
- Card tilt is decoration only. It is removed on hover and with `prefers-reduced-motion`. Do not tilt anything a user must edit.
- At most 2 cards per screen use the `tape` class.

### 2.7 Navigation and interaction

- Keep the left `IconRail` collapsible (56px collapsed, 220px expanded) with category filters, pinned favorites and the theme toggle.
- Keep `Cmd+K` / `Ctrl+K` Spotlight search and drag-and-drop file routing non-blocking and keyboard-friendly.
- Motion is short (about 180ms) and respects `prefers-reduced-motion`.
- Icons come from `lucide-react`. No emoji as icons.

---

## 3. Fonts (self-hosted)

In the root layout, load fonts with `next/font` and put the variables on `<html>`:

```tsx
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Caveat, Patrick_Hand, Courier_Prime } from "next/font/google";

const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });
const patrick = Patrick_Hand({ weight: "400", subsets: ["latin"], variable: "--font-patrick" });
const courier = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-courier" });
// <html className={`${GeistSans.variable} ${GeistMono.variable} ${caveat.variable} ${patrick.variable} ${courier.variable}`} suppressHydrationWarning>
```

Theme provider:

```tsx
<ThemeProvider attribute="class" themes={["light", "dark", "sketch"]} defaultTheme="system" enableSystem>
```

---

## 4. Coding standards

- **Stack:** Next.js (App Router), TypeScript (`strict: true`), Tailwind CSS, `next-themes`, `lucide-react`.
- **Dependencies:** prefer modern, actively maintained packages. Avoid deprecated ones. Check bundle size, and lazy-load heavy libraries only on the tool that needs them.
- **SSR safety:** guard `window`, `document` and `localStorage` inside `useEffect` or client hooks (`src/hooks/useLocalStorage.ts`).
- **Heavy work** (large PDFs, images) runs in a Web Worker with progress and a cancel button for files over 50 MB.
- **Errors and empty states:** always handle invalid input, corrupt or unsupported files and empty states with clear, short inline feedback.
- Pure logic lives in separate functions from UI so it can be tested.
- No `any` without a comment saying why. Conventional commits (`feat:`, `fix:`, `chore:`).

---

## 5. Adding a new tool (checklist)

1. Add the definition (`slug`, `name`, `shortDesc`, `category`, `keywords`, `faqs`) to `src/config/tools.ts`.
2. Create the client component at `src/components/tools/<ToolName>.tsx` using `ToolLayout` and theme tokens.
3. Wire it into `src/app/tools/[slug]/page.tsx`. Optionally expose a live preview card in `src/components/bento/BentoGrid.tsx`.
4. Make it accessible: `button` versus `a` semantics, labels on inputs, visible focus rings.
5. Handle empty, huge and invalid input, and offer copy and download.
6. Test in **light, dark and sketch**, at desktop and phone widths, with keyboard only, and offline.
7. Never rename or delete an existing `slug` (URLs are public). Redirect instead.

---

## 6. Universal drop

- Detect by MIME type or extension first, then sniff pasted text (JSON, CSV, Base64, JWT, URL, HTML, SQL, Markdown, color codes).
- Show matching tools. One click opens the tool with the file or text already loaded (pass it through an in-memory store, never the URL or `localStorage`).
- Never run a transform automatically. The user picks the tool.

---

## 7. Sponsors

A sponsor slot is one bento card labeled "Sponsor": a static image and a link. No third-party scripts, no tracking pixels, no ads inside tool input or output cards.

---

## 8. Definition of done

An agent may not call a UI task finished until all are true:

- [ ] Layout uses bento cards only (section 2.1)
- [ ] No hardcoded colors, no Tailwind palette classes, no `dark:` color variants
- [ ] Looks correct in **light, dark and sketch** at about 1440, 900 and 390 px wide
- [ ] Any new token exists in `:root`, `.dark` and `.sketch`
- [ ] No per-theme logic or markup in components, and no fourth theme
- [ ] Contrast is 4.5:1 or better and focus rings are visible in all three themes
- [ ] Works offline and sends no request containing user data
- [ ] Typecheck, lint and tests pass
- [ ] The final message lists the files changed and what to test

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
