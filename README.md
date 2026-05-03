# Internship HQ

**Track every application. Never miss a follow-up. Write better cover letters.**

[![GitHub release](https://img.shields.io/github/v/release/Lameda12/internship-hq)](https://github.com/Lameda12/internship-hq/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
![Platform](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-lightgrey)

---

Internship HQ is a free, offline-first desktop app for anyone doing a serious job or internship search. It replaces the spreadsheet you keep abandoning — with a pipeline board, deadline tracking, AI-assisted cover letters, and follow-up reminders that actually work.

Built for people applying to 20–60+ roles in a short window: students, bootcamp grads, career changers, or anyone navigating a compressed hiring season.

---

## Features

- **Pipeline board** — drag applications through Saved → Applied → Interview → Offer → Closed
- **Deadline heat map** — see what's closing this week, color-coded by urgency
- **AI cover letters** — paste a job description, get a tailored 3-paragraph letter in seconds (powered by Groq)
- **Follow-up autopilot** — get nudged when it's been 5 business days with no response
- **Resume version tracking** — know exactly which resume each company saw
- **Rejection analytics** — see where you're losing in the funnel
- **100% local** — your data never leaves your machine

---

## Download

| Platform | Download |
|---|---|
| macOS (Apple Silicon + Intel) | [.dmg](https://github.com/Lameda12/internship-hq/releases) |
| Windows | [.msi](https://github.com/Lameda12/internship-hq/releases) |
| Linux | [.AppImage](https://github.com/Lameda12/internship-hq/releases) |

---

## Coming in v2

- Freemium model with cloud sync across devices
- AI powered by hosted models — no API key needed, just sign in
- Email parsing — forward your confirmation emails, app auto-logs the application
- Interview prep sheet — AI-generated question bank per role and company
- Offer comparison calculator — cost-of-living adjusted side-by-side

---

## Built with

Tauri · Rust · React · TypeScript · Tailwind CSS · SQLite · Groq API

---

## Local development

```bash
# Prerequisites: Rust toolchain, Node 20+
git clone https://github.com/Lameda12/internship-hq
cd internship-hq
pnpm install
pnpm tauri dev
```

---

## License

MIT
