# AGENT.md — Engineering & Design Rules for AI Coding Agents

## 1. Product & Architecture Principles
- **Client-side first:** Process files (PDFs, images, text, JSON, QR codes) in the browser whenever possible so users get instant results without mandatory sign-ups or server upload delays.
- **No login wall for core tools:** Navigation rails, tool workspaces, pinned favorites (`localStorage`), and recent tools (`localStorage`) must be accessible before login.
- **SEO per tool:** Every tool must have a dedicated route under `src/app/tools/[slug]/page.tsx`, registered in `src/config/tools.ts` with unique `title`, `description`, H1, and FAQ structured data.

## 2. Design System & Theme Rules (Dark + Light Mode)
- **Dual-theme mandatory:** Every component and tool must look clean and high-contrast in **both** Light Mode and Dark Mode. Never hardcode pure `#000000` or `#FFFFFF` surfaces when semantic tokens or `dark:` variants apply.
- **Use semantic CSS variables & Tailwind tokens:**
  - Canvas background: `bg-[var(--bg-canvas)]`
  - Collapsible icon rail: `bg-[var(--bg-rail)]`
  - Bento cards & tool panels: `bento-card` or `bg-[var(--bg-card)] border border-[var(--border-subtle)]`
  - Primary text: `text-[var(--text-primary)]`
  - Secondary / helper text: `text-[var(--text-secondary)]`
  - Monospace (JSON, code, hashes, file sizes): `font-mono`
- **Bento Grid & Navigation:**
  - Keep the left `IconRail` collapsible (`56px` collapsed, `220px` expanded) with category filters, pinned favorites, and the theme toggle.
  - Keep `Cmd+K` / `Ctrl+K` Spotlight search and drag-and-drop file routing non-blocking and keyboard-friendly.

## 3. Coding Standards
- **Tech stack:** Next.js (App Router), TypeScript (`strict: true`), Tailwind CSS, `next-themes`, and `lucide-react`.
- **Prefer actively maintained packages:** Check that suggested libraries are modern and actively maintained; avoid deprecated packages.
- **State & SSR safety:** Guard `window`, `document`, and `localStorage` access inside `useEffect` or client hooks (`src/hooks/useLocalStorage.ts`).
- **Error & empty states:** Always handle invalid inputs, corrupt/unsupported files, and empty states with clear, concise inline feedback.
- **Scope discipline:** Only modify files relevant to the requested task. Do not add unrequested backend servers, databases, or authentication flows unless explicitly asked.

## 4. Adding a New Tool Checklist
1. Add the tool definition (`slug`, `name`, `shortDesc`, `category`, `keywords`, `faqs`) to `src/config/tools.ts`.
2. Create the client component in `src/components/tools/<ToolName>.tsx` using `ToolLayout` and theme tokens.
3. Wire the component into `src/app/tools/[slug]/page.tsx` and optionally expose a live preview card in `src/components/bento/BentoGrid.tsx`.
4. Ensure keyboard accessibility (`button` vs `a` semantics, labels on inputs, visible focus rings) and test both Light and Dark modes.
