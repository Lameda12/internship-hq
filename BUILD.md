# BUILD.md — MVP Build Order

This tells Claude Code exactly what to build, in what order, and how each piece connects.
Work through this sequentially. Do not skip phases. Do not build phase N+1 until phase N works.

---

## Before starting any phase

Run this checklist:
1. Is Rust toolchain installed? (`rustup show`)
2. Is Node 20+ installed? (`node --version`)
3. Is Tauri CLI installed? (`cargo tauri --version` or `npx tauri --version`)
4. Read CLAUDE.md
5. Read WIKI.md
6. Read PROMPTS.md (only needed for phases involving AI)

---

## Phase 0 — Scaffold

**Goal:** Working Tauri + React + Tailwind app that opens a window.

```bash
npm create tauri-app@latest internship-hq
# Options: pnpm, React, TypeScript
cd internship-hq
pnpm install
pnpm add tailwindcss @tailwindcss/vite lucide-react zustand @dnd-kit/core @dnd-kit/sortable recharts
pnpm add -D @types/node
```

Tailwind config: dark mode via `class`, no content purge of `src/`.

`src/App.tsx`: Just renders `<Layout />` with `"Pipeline"` as default view.

`src/components/Layout.tsx`:
- Left sidebar 240px fixed, `bg-zinc-900`
- Main area fills remaining width, `bg-zinc-950`
- Nav items: Pipeline, Deadlines, Cover Letters, Analytics
- Active nav item: `text-emerald-400 bg-zinc-800`
- Sidebar bottom section: Follow-up alerts + Settings link

Add `class="dark"` to `<html>` in `index.html`. Dark mode is always on in MVP.

**Done when:** `pnpm tauri dev` opens a dark window with sidebar + empty main area.

---

## Phase 1 — Database

**Goal:** SQLite connected, schema initialized, basic CRUD working.

Install Tauri SQL plugin:
```toml
# src-tauri/Cargo.toml
[dependencies]
tauri-plugin-sql = { version = "2", features = ["sqlite"] }
```

```bash
pnpm add @tauri-apps/plugin-sql
```

Create `src/lib/db.ts`:
- Import `Database` from `@tauri-apps/plugin-sql`
- Export `initDB()` — runs all CREATE TABLE IF NOT EXISTS from WIKI.md schema
- Export typed query functions:
  - `getApplications(): Promise<Application[]>`
  - `createApplication(data): Promise<Application>`
  - `updateApplication(id, data): Promise<void>`
  - `deleteApplication(id): Promise<void>`
  - `getResumes(): Promise<Resume[]>`
  - `getFollowUpsDue(): Promise<FollowUp[]>` — due_at <= today AND sent_at IS NULL

`src/types.ts` — define all TypeScript interfaces matching the SQL schema exactly.

`src/store/useAppStore.ts`:
- `applications: Application[]`
- `resumes: Resume[]`
- `followUpsDue: FollowUp[]`
- `selectedApp: Application | null`
- `isModalOpen: boolean`
- `activeView: 'pipeline' | 'deadlines' | 'covers' | 'analytics' | 'settings'`
- Actions: `loadAll()`, `addApp()`, `updateApp()`, `deleteApp()`, `openModal()`, `closeModal()`

Call `initDB()` then `loadAll()` in `App.tsx` on mount.

**Done when:** App starts without console errors, DB file created in app data dir.

---

## Phase 2 — Pipeline view

**Goal:** Kanban board with 5 columns, cards, drag-and-drop.

`src/components/Pipeline.tsx`:
- 5 columns: saved, applied, interview, offer, rejected
- Uses `@dnd-kit/core` — `DndContext` wraps all columns
- `useSortable` on each card for within-column sorting
- On card drop to different column: call `updateApplication(id, { stage: newStage })`
- If dropped into `applied` and `applied_at` is null: set `applied_at = today` and create follow-up

`src/components/ApplicationCard.tsx`:
- Company name: `font-mono text-sm text-zinc-100`
- Role: `text-xs text-zinc-400`
- Deadline badge: urgency color from WIKI.md color system
- Days-since-applied badge: shown only on applied+ cards
- Stage badge: colored per WIKI.md status color mapping
- Hover: show edit icon (pencil, Lucide) top-right
- Click anywhere on card: opens ApplicationModal

Column header:
- Stage name + count: `text-zinc-400 text-xs uppercase tracking-widest`
- "Add" button only on Saved column: small `+` icon button

**Add application flow:**
- Click `+` in Saved column
- Opens ApplicationModal in "create" mode with stage pre-set to "saved"

**Done when:** Can add, view, and drag cards between columns. Data persists on app restart.

---

## Phase 3 — ApplicationModal

**Goal:** Full CRUD modal with all fields from WIKI.md.

`src/components/ApplicationModal.tsx`:
- Opens as overlay, centered, `bg-zinc-900 border border-zinc-700`
- Two modes: create (empty form) and edit (pre-filled)
- Fields per WIKI.md ApplicationModal spec
- Resume select: dropdown of uploaded resumes from store, or "None"
- Follow-ups section: list of follow_ups for this application
  - Each row: date + "Sent?" checkbox
  - "Add follow-up" button: date picker + note
- Save: validates required fields, calls createApplication or updateApplication
- Delete: confirmation dialog inline ("Delete [company] [role]?") — two buttons: Cancel / Delete
- Clicking outside modal or pressing Escape: closes without saving (confirm if dirty)

Stage select onChange:
- If new stage is "applied" and applied_at is null: auto-fill applied_at with today
- If new stage is "applied": auto-create follow-up 5 business days out (call `addBusinessDays(today, 5)` from `src/lib/dates.ts`)

`src/lib/dates.ts`:
- `addBusinessDays(date: Date, days: number): Date` — skips Sat/Sun
- `daysUntil(date: Date): number` — returns negative if past
- `daysSince(date: Date): number`
- `formatDeadline(isoDate: string): string` — "DUE IN 2 DAYS", "DUE IN 1 WEEK", "OVERDUE"

**Done when:** Can create, edit, delete applications. Follow-ups auto-created on stage change to applied.

---

## Phase 4 — Deadlines view + Follow-up sidebar

**Goal:** Urgency list + sidebar follow-up alerts.

`src/components/DeadlineHeatmap.tsx` (named per project spec, but it's a list view):
- Sorted by deadline ascending
- Grouped by: "THIS WEEK", "NEXT WEEK", "LATER", "NO DEADLINE SET"
- Each row: company + role (left), deadline badge (right)
- Row click: open ApplicationModal for that application
- Overdue deadlines shown at top with `text-red-400`

Sidebar follow-up section (add to `Layout.tsx`):
- Query `followUpsDue` from store
- Show count badge: `FOLLOW-UPS DUE (2)`
- Each item: `[Company] – [Role]` + "Applied X days ago"
- "Mark sent" button: calls `updateFollowUp(id, { sent_at: now() })`
- If 0 due: show nothing (don't show empty section)

**Done when:** Deadlines list shows correctly, sidebar alerts appear and can be dismissed.

---

## Phase 5 — Settings + Groq API key

**Goal:** Base story editor, API key storage, resume manager.

`src/components/Settings.tsx`:

**Section 1: Your base story**
- Large textarea, placeholder: "Write 3–5 paragraphs about your background, skills, and what you're looking for. This is the raw material for AI-generated cover letters. Be specific. Include projects, languages, and what kind of work excites you."
- Auto-saves to `localStorage` (base story is not sensitive — does not go to DB or keychain)
- Character count displayed

**Section 2: Groq API key**
- Password input type with show/hide toggle (Eye icon from Lucide)
- Save button: stores to OS keychain via Tauri stronghold plugin
- Test connection button: makes a minimal Groq API call via Rust command, shows "✓ Connected" or error

**Section 3: Resumes**
- List of uploaded resume files with label + filename
- "Upload resume" button: opens file picker (PDF only, via `tauri-plugin-fs`)
- Label input appears after file selection
- Save: copies file to app data dir, inserts into resumes table
- Delete: removes from table (does not delete the file — keep it simple)

**Tauri Rust command: `test_groq_key`**
```rust
#[tauri::command]
async fn test_groq_key(api_key: String) -> Result<bool, String>
// Makes a minimal API call to Groq (e.g., 1-token completion)
// Returns Ok(true) if 200, Err(message) if not
```

**Done when:** Base story saves, API key can be stored and tested, resumes can be uploaded.

---

## Phase 6 — Cover Letter generation

**Goal:** Full AI cover letter flow working end-to-end.

`src/components/CoverLetterGen.tsx`:
- Left panel (40%):
  - Select application dropdown (searches by company + role)
  - When selected: shows JD text from that application (read-only preview)
  - If no JD on the application: inline warning "Add a job description to this application first"
  - "Generate cover letter" button: disabled if no app selected, no base story, no API key

- Right panel (60%):
  - Loading state: skeleton shimmer while generating
  - Generated text: editable `<textarea>` (user can tweak before copying)
  - Word count
  - "Copy to clipboard" button (Lucide Copy icon)
  - "Regenerate" button (re-runs with same inputs)

**Tauri Rust command: `generate_cover_letter`**
Per PROMPTS.md spec. Uses `reqwest` to call Groq.
Returns the full cover letter string.
Error cases mapped to user-facing messages from PROMPTS.md.

Add to `commands.rs` and register in `main.rs`.

**Done when:** Can select an application, click generate, see cover letter appear, edit it, copy it.

---

## Phase 7 — Analytics view

**Goal:** 3 charts from WIKI.md.

`src/components/Analytics.tsx` using Recharts:

**Chart 1: Funnel (horizontal bar)**
Data: count of applications at each stage
`BarChart` horizontal, stages on Y axis, count on X axis
Color each bar per the status color mapping in WIKI.md

**Chart 2: Applications over time (line chart)**
Group applications by `created_at` week
X = week label ("Week 1", "Week 2"...)
Y = cumulative count + weekly new count (two lines)
`LineChart` with `CartesianGrid`, `Tooltip`, `Legend`

**Chart 3: Time-to-response histogram (bar chart)**
For applications with stage = rejected or interview (have a response)
Calculate days between `applied_at` and `updated_at`
Bucket into: 0–7 days, 7–14, 14–21, 21–30, 30+
Show as vertical `BarChart`

All charts:
- Dark background: `bg-transparent`
- Text: `fill="#a1a1aa"` (zinc-400)
- Grid lines: `stroke="#3f3f46"` (zinc-700)
- No chart title inside the Recharts component — use a heading above it

**Done when:** All 3 charts render with real data from the DB.

---

## Phase 8 — Polish pass

**Goal:** App feels finished, not prototype-y.

Checklist:
- [ ] Empty states on all views (no blank screens)
- [ ] Loading skeletons on initial data load
- [ ] Keyboard shortcut: `Cmd/Ctrl+N` to add new application from anywhere
- [ ] Escape key closes modal
- [ ] All form inputs have proper placeholder text
- [ ] Error boundaries around each major view (crash one view, not the whole app)
- [ ] CSV export in Settings: generates a `applications_export.csv` with all fields
- [ ] App window title: "Internship HQ"
- [ ] App icon: set a simple icon in `tauri.conf.json` (can use a placeholder)
- [ ] Window min size: 900x600 in `tauri.conf.json`

**Done when:** All checklist items pass. App can be used for a real job search.

---

## Running the app

```bash
pnpm tauri dev          # development
pnpm tauri build        # production build for current platform
```

## Common issues

**SQLite plugin not found:** Make sure `tauri-plugin-sql` is in `Cargo.toml` AND registered in `main.rs` with `.plugin(tauri_plugin_sql::Builder::default().build())`

**Groq calls blocked:** Tauri CSP blocks outbound by default. In `tauri.conf.json` add `"connect-src": "https://api.groq.com"` to the CSP.

**DnD kit not dragging:** Make sure `DndContext`, `SortableContext`, and `useSortable` are all wired correctly. Card needs `{...attributes} {...listeners}` spread on the drag handle element, not the outer div.

**Dark mode not working:** `index.html` must have `class="dark"` on `<html>`. Tailwind config must have `darkMode: 'class'`.
