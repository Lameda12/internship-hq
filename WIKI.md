# WIKI.md — Internship HQ Product Spec

This is the single source of truth for product decisions.
When CLAUDE.md and WIKI.md conflict, WIKI.md wins on product decisions.
When CLAUDE.md and WIKI.md conflict on code standards, CLAUDE.md wins.

---

## Who this is for

**Persona: Andi, 21, CS co-op student, Halifax**
- Applying to 30-60 internships in an 8-week window (Sep–Nov or Jan–Mar)
- Lives in Google Sheets or Notion today, hates both for this use case
- Laptop: MacBook Air M2 or a 5-year-old Windows laptop — app must feel fast on both
- Budget: will pay $12 once per season if it genuinely helps
- Pain: doesn't know where he's dying in the funnel, forgets to follow up, uses the wrong resume version, writes generic cover letters

---

## Design principles

1. **Zero friction on first open.** App loads, shows the pipeline, you add your first application in under 30 seconds.
2. **Urgency is visible.** Deadlines close in red. Follow-ups due show a banner. You should feel mild anxiety when you open the app — that's intentional.
3. **The AI is a tool, not the product.** Cover letter gen is one click, one screen. It doesn't take over. You paste, generate, edit, copy. Done.
4. **Nothing leaves the machine without consent.** The only outbound call is Groq API for cover letter generation. Everything else is local SQLite.
5. **Student aesthetic.** Not corporate SaaS. Not playful startup. Think: terminal meets Notion — dark mode default, monospace accents, clean type, zero decoration.

---

## Color system

Use these Tailwind classes. Nothing else.

### Dark mode (default)
| Purpose | Class |
|---|---|
| App background | `bg-zinc-950` |
| Sidebar background | `bg-zinc-900` |
| Card background | `bg-zinc-800` |
| Card hover | `bg-zinc-750` (use `hover:bg-zinc-700`) |
| Border | `border-zinc-700` |
| Text primary | `text-zinc-100` |
| Text secondary | `text-zinc-400` |
| Text muted | `text-zinc-600` |
| Accent / active | `text-emerald-400`, `bg-emerald-500` |
| Danger / red | `text-red-400`, `bg-red-500` |
| Warning / amber | `text-amber-400`, `bg-amber-500` |
| Info / blue | `text-sky-400`, `bg-sky-500` |
| Success / green | `text-emerald-400` |

### Status color mapping
| Pipeline stage | Badge color |
|---|---|
| `saved` | `bg-zinc-700 text-zinc-300` |
| `applied` | `bg-sky-900 text-sky-300` |
| `interview` | `bg-amber-900 text-amber-300` |
| `offer` | `bg-emerald-900 text-emerald-300` |
| `rejected` | `bg-zinc-800 text-zinc-500` |
| `ghosted` | `bg-zinc-800 text-zinc-500 italic` |

### Deadline urgency colors
| Days until deadline | Color |
|---|---|
| < 2 days | `text-red-400 font-semibold` |
| 2–5 days | `text-amber-400` |
| 5–14 days | `text-zinc-300` |
| > 14 days | `text-zinc-500` |

---

## Typography

- Body: `font-sans` (system font stack)
- Monospace accents (company names, role titles in cards): `font-mono text-sm`
- Headings: `font-semibold tracking-tight`
- Do NOT use a Google Font — offline app, no external requests

---

## Layout

```
┌─────────────────────────────────────────────────────────┐
│  Sidebar (240px)          │  Main content area          │
│                           │                             │
│  [logo]                   │  [active view]              │
│                           │                             │
│  Nav:                     │                             │
│  › Pipeline  (default)    │                             │
│  › Deadlines              │                             │
│  › Cover Letters          │                             │
│  › Analytics              │                             │
│                           │                             │
│  ─────────────────        │                             │
│  [Follow-up alerts]       │                             │
│  ─────────────────        │                             │
│  [Settings]               │                             │
└───────────────────────────┴─────────────────────────────┘
```

- Sidebar is fixed, not collapsible in MVP
- Main area scrolls vertically
- No top nav bar — sidebar handles all navigation

---

## Views

### 1. Pipeline (default view)

Horizontal kanban board. 5 columns:

```
[Saved] [Applied] [Interview] [Offer] [Rejected/Ghosted]
```

Each column:
- Header shows column name + count badge
- "Add application" button at top of Saved column only
- Cards are draggable between columns (use `@dnd-kit/core`)
- Column scrolls independently if overflow

**ApplicationCard** shows:
- Company name (monospace, prominent)
- Role title (smaller, zinc-400)
- Deadline badge (color-coded by urgency)
- Days-since-applied badge (on Applied+ cards)
- Resume version tag (if set)
- Hover: edit button appears

**Card click**: opens ApplicationModal

### 2. Deadlines view

Calendar-style urgency list. Not a real calendar — a sorted list grouped by week.

```
THIS WEEK (3)
  › Shopify – Backend Intern             DUE IN 2 DAYS [red]
  › Stripe – Software Engineer Intern    DUE IN 4 DAYS [amber]
  › Figma – Product Intern               DUE IN 6 DAYS

NEXT WEEK (2)
  › Vercel – DevEx Intern                DUE IN 9 DAYS
  ...

NO DEADLINE SET (8)
  ...
```

Click on any row opens the ApplicationModal.

### 3. Cover Letters view

Two-panel layout:

```
LEFT PANEL (40%)          RIGHT PANEL (60%)
─────────────────         ──────────────────────
[Select application]      [Generated cover letter]
                          
[Job description          [Edit inline]
 paste area]              
                          [Copy to clipboard btn]
[Generate button]         
```

Base story is set once in Settings. This view just selects an app + pastes JD + generates.

### 4. Analytics view

Three charts stacked vertically:

**Chart 1 — Funnel**
Horizontal bar chart showing count at each stage.
`Saved(14) → Applied(23) → Interview(3) → Offer(1)`

**Chart 2 — Response rate over time**
Line chart. X = week of recruiting season. Y = applications sent that week.
Shows if you're ramping up or coasting.

**Chart 3 — Time-to-response**
For closed applications: how many days between apply and first response.
Histogram. Tells you "most companies respond in 7–14 days or never."

### 5. Settings (sidebar bottom)

- Base story editor (textarea — this is the raw material for AI cover letters)
- Groq API key input (stored in OS keychain via stronghold)
- Resume files manager (upload PDFs, label them e.g. "general", "ml-focused", "swe-backend")
- Export data as CSV button

---

## Data schema

### `applications` table
```sql
CREATE TABLE IF NOT EXISTS applications (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  company     TEXT NOT NULL,
  role        TEXT NOT NULL,
  stage       TEXT NOT NULL DEFAULT 'saved',
    -- 'saved' | 'applied' | 'interview' | 'offer' | 'rejected' | 'ghosted'
  url         TEXT,
  deadline    TEXT,          -- ISO date string or null
  applied_at  TEXT,          -- ISO date string or null
  resume_id   TEXT,          -- FK to resumes.id or null
  notes       TEXT DEFAULT '',
  jd_text     TEXT DEFAULT '', -- job description for AI
  sort_order  INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);
```

### `resumes` table
```sql
CREATE TABLE IF NOT EXISTS resumes (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  label       TEXT NOT NULL,   -- e.g. "general", "ml-focused"
  filename    TEXT NOT NULL,
  path        TEXT NOT NULL,   -- absolute path in app data dir
  created_at  TEXT DEFAULT (datetime('now'))
);
```

### `contacts` table (v2 — do not build in MVP)
```sql
-- Placeholder: build in v2
```

### `follow_ups` table
```sql
CREATE TABLE IF NOT EXISTS follow_ups (
  id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  application_id  TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  due_at          TEXT NOT NULL,  -- ISO date
  sent_at         TEXT,           -- null until sent
  note            TEXT DEFAULT '',
  created_at      TEXT DEFAULT (datetime('now'))
);
```

---

## MVP features (build these, nothing else)

- [x] Application CRUD (create, read, update, delete)
- [x] Pipeline kanban with drag-and-drop
- [x] Deadline urgency display
- [x] Follow-up alert in sidebar (shows overdue/due-today follow-ups)
- [x] Cover letter generation via Groq API
- [x] Resume version tracking per application
- [x] Analytics funnel chart
- [x] Base story editor in Settings
- [x] Groq API key storage (OS keychain)
- [x] Export to CSV

---

## UX micro-decisions

- When an application moves to `applied`, automatically set `applied_at` to today if not already set
- When an application moves to `applied`, auto-create a follow-up for 5 business days later
- Follow-up alerts in sidebar show only today + overdue — not future ones
- Rejected/ghosted cards are visually muted (lower opacity) but not hidden by default
- "Ghosted" is a separate stage from "rejected" — student sets it manually after 3+ weeks of silence
- Empty state on first open: not a blank board. Show a welcome card in Saved with sample data that can be dismissed.
- Deleting an application requires confirmation ("Delete Shopify Backend Intern?") — no undo in MVP
- Groq API key field: password input type, show/hide toggle, test connection button that fires a small API call

---

## ApplicationModal fields

```
Company name          [text input, required]
Role title            [text input, required]
Job URL               [text input, optional]
Stage                 [select dropdown]
Deadline              [date picker]
Applied date          [date picker, auto-fills to today when stage → applied]
Resume used           [select from uploaded resumes]
Job description       [textarea — feeds into cover letter gen]
Notes                 [textarea — freeform]
Follow-ups            [list of follow-up records with date + sent checkbox]
─────────────────────────────────────────────────────────
[Delete]              [Cancel]  [Save]
```

---

## Follow-up logic

When `applied_at` is set:
- Calculate 5 business days forward (skip weekends)
- Create a `follow_ups` record with that `due_at`
- Show in sidebar under "Follow-ups due" if `due_at <= today` and `sent_at IS NULL`

Sidebar follow-up section:
```
FOLLOW-UPS DUE (2)
  › Shopify – Backend    Applied 12 days ago   [Mark sent]
  › Notion – PM Intern   Applied 6 days ago    [Mark sent]
```

"Mark sent" sets `sent_at = now()` and removes from the list.

---

## Groq API integration

- Endpoint: `https://api.groq.com/openai/v1/chat/completions`
- Model: `llama-3.1-70b-versatile`
- The actual prompt is in `PROMPTS.md`
- Call is made from Rust backend (Tauri command) to keep API key out of the JS runtime
- Response streams back to frontend via Tauri events for perceived speed
- If Groq is down or key is invalid, show: "Cover letter generation unavailable. Check your API key in Settings."

---

## Performance targets

- App cold start: < 400ms (Tauri default is fast — don't add startup overhead)
- DB queries: all synchronous reads should return in < 50ms (SQLite is fast at this scale)
- Cover letter generation: 2–5 seconds (Groq LLaMA 70B is fast) — show streaming text, not a spinner
- Drag-and-drop: 60fps, no jank

---

## Tauri permissions needed

In `tauri.conf.json`:
```json
"plugins": {
  "sql": { "preload": ["sqlite:internship-hq.db"] },
  "stronghold": {},
  "fs": {
    "scope": ["$APPDATA/internship-hq/resumes/**"]
  }
}
```
