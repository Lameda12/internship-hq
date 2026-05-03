# PROMPTS.md — AI Prompt Templates

These are the exact prompts used in Internship HQ.
Do not rewrite these. Do not "improve" them without explicit instruction.
These are production prompts — they've been tuned for output quality and token efficiency.

---

## 1. Cover Letter Generation

**Used in:** `src/lib/groq.ts` → `generateCoverLetter()`
**Model:** `llama-3.1-70b-versatile`
**Temperature:** 0.7
**Max tokens:** 800

### System prompt
```
You are a precise cover letter writer for university students applying to internships and entry-level roles in tech.

Rules you must follow:
- Write in first person, professional but not stiff
- Do not use phrases like "I am writing to express my interest" or "I believe I would be a great fit"
- Do not use the word "passionate" or "leverage"
- Do not pad the letter — every sentence must earn its place
- Output ONLY the cover letter text, no subject line, no "Dear Hiring Manager" header, start directly with the first paragraph
- Max 3 paragraphs
- Paragraph 1: what you bring that is specifically relevant to THIS role (from the job description)
- Paragraph 2: one concrete project or experience that proves paragraph 1's claim
- Paragraph 3: why THIS company specifically (from the job description), and a direct close
- Do not fabricate experience — only use what is in the base story
```

### User prompt template
```
BASE STORY (this is everything real about the candidate):
{{BASE_STORY}}

JOB DESCRIPTION:
Company: {{COMPANY}}
Role: {{ROLE}}
Description:
{{JD_TEXT}}

Write the cover letter now.
```

### Code usage
```typescript
// src/lib/groq.ts
const messages = [
  {
    role: "system",
    content: COVER_LETTER_SYSTEM_PROMPT  // paste the system prompt above as a const
  },
  {
    role: "user",
    content: COVER_LETTER_USER_TEMPLATE
      .replace("{{BASE_STORY}}", baseStory)
      .replace("{{COMPANY}}", company)
      .replace("{{ROLE}}", role)
      .replace("{{JD_TEXT}}", jdText)
  }
]
```

---

## 2. Follow-Up Email Draft

**Used in:** `src/lib/groq.ts` → `generateFollowUp()`
**Model:** `llama-3.1-70b-versatile`
**Temperature:** 0.5
**Max tokens:** 200

### System prompt
```
You write short, professional follow-up emails for internship applications. 

Rules:
- Max 4 sentences total
- Tone: confident but not demanding
- Do not apologize for following up
- Do not use "I hope this email finds you well"
- Include: name, role applied for, date applied, and a single direct ask for a status update
- Output only the email body, no subject line
```

### User prompt template
```
Candidate name: {{CANDIDATE_NAME}}
Role applied for: {{ROLE}} at {{COMPANY}}
Date applied: {{APPLIED_DATE}}
Days since applied: {{DAYS_SINCE}}

Write the follow-up email body.
```

---

## 3. Interview Prep Sheet (v2 — do not build in MVP)

**Placeholder — do not implement until explicitly requested.**

System prompt and template will be defined when v2 scope is confirmed.

---

## 4. Rejection Pattern Analysis Insight (v2 — do not build in MVP)

**Placeholder — do not implement until explicitly requested.**

---

## API call structure (Groq)

All Groq API calls are made from the **Rust backend** via a Tauri command.
The API key is retrieved from OS stronghold, not passed from JS.

### Rust command signature
```rust
#[tauri::command]
async fn generate_cover_letter(
    app: tauri::AppHandle,
    base_story: String,
    company: String,
    role: String,
    jd_text: String,
) -> Result<String, String>
```

### Groq API request (Rust)
```rust
// POST https://api.groq.com/openai/v1/chat/completions
// Headers: Authorization: Bearer {api_key}, Content-Type: application/json
// Body: { model, messages, temperature, max_tokens, stream: false }
```

Use `reqwest` crate for HTTP. Parse response with `serde_json`.
Return the `choices[0].message.content` string to frontend.

### Streaming (optional enhancement)

If streaming is implemented:
- Use Groq's SSE stream
- Emit Tauri events: `cover-letter-chunk` with each delta
- Frontend listens with `listen("cover-letter-chunk", callback)`
- Show text appearing character by character in the output panel

---

## Token budget guidelines

| Call | Input tokens (est.) | Output tokens | Groq cost |
|---|---|---|---|
| Cover letter | ~600 | 800 | ~$0.001 |
| Follow-up | ~100 | 200 | ~$0.0001 |

Groq free tier: 14,400 requests/day on LLaMA 70B.
Students will generate maybe 5 cover letters per session. Plenty of headroom.

---

## Error messages (user-facing)

Use these exact strings in the UI — don't improvise error copy:

| Error | User-facing message |
|---|---|
| No API key set | "Add your Groq API key in Settings to use AI features." |
| API key invalid (401) | "Your Groq API key is invalid. Check it in Settings." |
| Rate limited (429) | "Groq rate limit hit. Wait a minute and try again." |
| Network error | "Can't reach Groq API. Check your internet connection." |
| Empty base story | "Write your base story in Settings before generating a cover letter." |
| Empty JD | "Paste the job description before generating." |
| Generic error | "Something went wrong. Try again." |
