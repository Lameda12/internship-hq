# CLAUDE.md — Internship HQ

Read this entire file before writing a single line of code.
If you skip this, you will make wrong decisions about architecture, styling, and feature scope.

---

## What this app is

**Internship HQ** is a desktop app for university students to track job/internship applications during recruiting season.
It is NOT a general job-search tool. It is NOT enterprise software. It is for a 21-year-old applying to 40 internships in 8 weeks.

Built with: **Tauri 2 (Rust backend) + React 18 (TypeScript) + Tailwind CSS**

---

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Tauri 2 | Offline-first, tiny binary, OS-level APIs |
| Frontend | React 18 + TypeScript | Familiar, fast to iterate |
| Styling | Tailwind CSS v3 | Utility-first, no design system overhead |
| DB | SQLite via `tauri-plugin-sql` | Local, persistent, no cloud |
| AI | Groq API (LLaMA 3.1 70B) | Fast inference, free tier, covers letter generation |
| State | Zustand | Minimal, no boilerplate |
| Icons | Lucide React | Clean, MIT licensed |
| Charts | Recharts | Simple, composable |

---

## Project structure

```
internship-hq/
├── src/                        # React frontend
│   ├── components/
│   │   ├── Pipeline.tsx        # Kanban board — main view
│   │   ├── ApplicationCard.tsx # Single app card
│   │   ├── ApplicationModal.tsx# Detail/edit modal
│   │   ├── CoverLetterGen.tsx  # AI cover letter panel
│   │   ├── DeadlineHeatmap.tsx # Calendar urgency view
│   │   ├── RejectionsChart.tsx # Funnel breakdown
│   │   ├── FollowUpAlert.tsx   # Nudge banner
│   │   └── Layout.tsx          # Sidebar + main area
│   ├── store/
│   │   └── useAppStore.ts      # Zustand global state
│   ├── lib/
│   │   ├── db.ts               # All SQL queries
│   │   ├── groq.ts             # Groq API calls
│   │   └── dates.ts            # Date utils
│   ├── types.ts                # All TypeScript types
│   └── App.tsx
├── src-tauri/
│   ├── src/
│   │   ├── main.rs             # Tauri entry point
│   │   └── commands.rs         # Rust commands exposed to frontend
│   ├── tauri.conf.json
│   └── Cargo.toml
├── CLAUDE.md                   # This file — always read first
├── WIKI.md                     # Product decisions and UX spec
└── PROMPTS.md                  # AI prompt templates
```

---

## Coding rules — follow without exception

### General
- **TypeScript strict mode** — no `any`, no implicit returns
- Every function needs a return type annotation
- No inline styles — Tailwind only
- No `console.log` in committed code — use proper error handling
- All database calls go through `src/lib/db.ts` — never call `invoke` directly from components

### Tauri
- Rust commands live in `commands.rs`, registered in `main.rs`
- API keys (Groq) stored in OS keychain via `tauri-plugin-stronghold` — never in localStorage, never in a .env in the app bundle
- File I/O (resume PDFs) uses `tauri-plugin-fs` scoped to app data dir only
- IPC: always use `invoke` with typed generics, never raw fetch

### React
- No class components
- Hooks only — `useState`, `useEffect`, `useCallback`, `useMemo` where appropriate
- No prop drilling beyond 2 levels — lift to Zustand store
- Loading states: every async operation needs a loading boolean and error state
- Modal open/close via Zustand, not local state

### SQL
- All schema migrations in `db.ts` `initDB()` — runs on app start
- Use parameterized queries always — no string interpolation
- Column naming: `snake_case`
- Every table has `created_at` and `updated_at` timestamps

### Tailwind
- Color palette is defined in `WIKI.md` — use only those classes
- No arbitrary values like `w-[347px]` unless there is no Tailwind equivalent
- Responsive: desktop-only app, no mobile breakpoints needed
- Dark mode via `class` strategy — `dark:` prefix

---

## What NOT to build (MVP scope guard)

Do not build these until v2 is explicitly requested:
- Email integration / OAuth
- Chrome extension for job board scraping
- Cloud sync / backup
- Mobile version
- Interview scheduling / calendar export
- Browser-based web app version
- Team sharing features

If a feature is not in WIKI.md under "MVP Features", do not build it.
Ask before adding scope.

---

## AI cover letter rules

- Model: `llama-3.1-70b-versatile` via Groq
- Temperature: 0.7
- Max tokens: 800
- The prompt template is in `PROMPTS.md` — use it exactly, do not improvise
- Never send the full application history to the AI — only send base story + job description
- Always show the user the generated text before any copy action — no silent clipboard writes

---

## Error handling

- DB errors: show inline error message in the component, never crash the app
- Groq API errors: show "AI unavailable — try again" toast, graceful degradation
- File read errors: alert the user, do not silently fail
- All `invoke` calls wrapped in try/catch with typed error

---

## When you receive a build instruction

1. Read CLAUDE.md (this file)
2. Read WIKI.md for the feature spec
3. Read PROMPTS.md if the task involves AI calls
4. Write the code
5. Do not add unrequested features
6. Do not refactor unrelated files
7. If something is ambiguous, ask before assuming
