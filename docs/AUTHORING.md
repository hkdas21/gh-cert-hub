# Content authoring guide

All study content lives in `content/<exam-slug>/` (for example `content/gh-200/`). The site is
fully data-driven: add or edit files here and the site picks them up. No build step is needed.

```
content/
  catalog.json                 # list of exams shown on the home page
  gh-200/
    exam.json                  # exam metadata + official skills outline (domains d1..dn)
    resources.json             # official course pages, learning paths, hands-on labs
    notes/
      chapters.json            # chapter manifest + the "Official docs" box for each chapter
      01-author-and-manage-workflows.md
      02-...
    flashcards.json
    quiz.json                  # per-domain knowledge checks (instant feedback)
    mock-exam.json             # exam bank + case studies (timed simulation)
```

Run `node scripts/validate-content.mjs` (or `npm run validate`) after every change.

---

## Source and documentation-link guardrails (mandatory)

| Guardrail | How to apply it |
|---|---|
| **Official GitHub documentation for every lesson** | Every chapter ends with a clearly labeled **Official docs** box. The site renders it from the `docs` array in `notes/chapters.json`, so every chapter must list its links there. Hands-on "Try it" projects also carry their own documentation links. |
| **Link to the specific concept** | Prefer the official page for the feature being taught — workflow syntax, status checks, environments, secure use, push protection, custom agents — never a generic documentation home page such as `https://docs.github.com/en` or `https://docs.github.com/en/actions`. Use several official links when a lesson spans several features. |
| **Every flashcard and question cites a doc** | Each flashcard has one `docs` link; each quiz / exam question has a `docs` array (1–3 links) pointing at the page that proves the answer. |
| **Allowed sources** | `docs.github.com`, `learn.microsoft.com`, `github.com` (e.g. `github.com/skills/...`, `github.com/github/...`), `resources.github.com`, `github.blog` (changelog only), `codeql.github.com`, `code.visualstudio.com`, `modelcontextprotocol.io`. |
| **Original wording** | Write notes, cards and questions in your own words. Never copy real exam questions ("dumps") and never paste documentation text verbatim. |
| **Current product names** | Use the names the current docs use (for example *Secret Protection*, *Code Security*, *Copilot cloud agent*, *Copilot CLI*). Mention a former name once if it helps ("formerly secret scanning"). |

## Notes (`notes/*.md` + `notes/chapters.json`)

Notes are short and meaningful — a revision workbook, not a textbook. One chapter per exam domain.

`notes/chapters.json`:

```json
{
  "chapters": [
    {
      "id": "d1",
      "domain": "d1",
      "title": "Author and manage workflows",
      "file": "01-author-and-manage-workflows.md",
      "summary": "One sentence that says what this chapter covers.",
      "docs": [
        { "title": "Workflow syntax for GitHub Actions", "url": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax", "note": "on, jobs, steps, permissions, concurrency" },
        { "title": "Events that trigger workflows", "url": "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows", "note": "push, pull_request, schedule, workflow_dispatch" }
      ]
    }
  ]
}
```

Each chapter (`.md`) uses this skeleton (GitHub-flavoured Markdown subset: `##`/`###` headings,
paragraphs, `-` and `1.` lists, tables, fenced code blocks with a language, `> ` callouts,
`**bold**`, `*italic*`, `` `code` `` and `[links](https://...)`):

```markdown
## What this domain tests
Two or three sentences.

## Key concepts
### <Objective group from the skills outline>
- Short bullets, a small table, or a tiny YAML/CLI example.

## Exam traps
- Common confusions and how to tell them apart.

## Try it
A 10–20 minute hands-on mini project (numbered steps).
**Docs:** [Page title](https://docs.github.com/...) · [Page title](https://...)

## Self-check
- Question a learner should be able to answer?
```

Do **not** add an "Official docs" heading inside the Markdown — the site renders that box
from `chapters.json` at the end of every chapter. Use `> **Note:**` / `> **Tip:**` /
`> **Warning:**` for callouts.

## Flashcards (`flashcards.json`)

```json
{
  "cards": [
    {
      "id": "gh200-fc-001",
      "domain": "d1",
      "front": "Which key limits the GITHUB_TOKEN scopes for a whole workflow?",
      "back": "`permissions:` at the workflow (top) level; a job-level `permissions:` overrides it for that job.",
      "docs": { "title": "Workflow syntax: permissions", "url": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions" }
    }
  ]
}
```

`front` is a question or term; `back` is a crisp answer (inline Markdown allowed, one to three short sentences).

## Questions (`quiz.json` and `mock-exam.json`)

Common fields for every question:

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Unique, e.g. `gh200-q-001` (quiz) or `gh200-x-001` (mock exam) |
| `domain` | yes | `d1`…`dn` from `exam.json` |
| `type` | yes | `single`, `multiple`, `yesno`, `sequence`, `match`, `dragcode`, `dropdown` |
| `stem` | yes | The question text (inline Markdown allowed) |
| `exhibit` | optional | `{ "lang": "yaml", "code": "..." }` — a code/config/log exhibit shown under the stem |
| `explanation` | yes | Why the correct answer is right and why the tempting distractor is wrong |
| `docs` | yes | 1–3 `{ "title", "url" }` links to the specific concept |
| `caseStudy` | optional | Case-study id (mock exam only) |

Type-specific fields and scoring (mirrors the real exam engine):

| Type | Fields | Points |
|---|---|---|
| `single` — multiple choice | `options` (4 strings), `answer` `[index]` | 1, all-or-nothing |
| `multiple` — multiple answer | `options` (4–6), `answer` `[i, j]` (2–3 indices). End the stem with "Each correct answer presents part of the solution. Choose two." | 1 per correct selection |
| `yesno` — Yes / No | `statements`: `[{ "text", "answer": true/false }]` (3–4) | 1 per statement |
| `sequence` — drag and drop: sequence | `items` in the **correct** order (3–6), optional `distractors` | 1, all-or-nothing |
| `match` — drag and drop: match | `targets`: `[{ "text", "answer" }]`, `values`: all answers + 1–3 distractors | 1 per target |
| `dragcode` — drag and drop: complete the code | `exhibit.code` with `[[1]]`, `[[2]]`… placeholders, `blanks`: `["answer1", "answer2"]`, `values`: answers + distractors | 1 per blank |
| `dropdown` — complete the code | `exhibit.code` with `[[1]]`… placeholders, `blanks`: `[{ "options": [..], "answer": index }]` | 1 per blank |

### Examples

```json
{ "id": "gh200-x-010", "domain": "d1", "type": "single",
  "stem": "A workflow must run every weekday at 06:00 UTC. Which trigger should you use?",
  "options": ["on: schedule with cron: '0 6 * * 1-5'", "on: workflow_dispatch", "on: push with branches: [main]", "on: repository_dispatch"],
  "answer": [0],
  "explanation": "schedule uses POSIX cron in UTC; 1-5 is Monday–Friday. workflow_dispatch is manual only.",
  "docs": [{ "title": "Events that trigger workflows: schedule", "url": "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule" }] }

{ "id": "gh200-x-020", "domain": "d1", "type": "dropdown",
  "stem": "Complete the workflow so that the deploy job runs only after build succeeds on main.",
  "exhibit": { "lang": "yaml", "code": "jobs:\n  deploy:\n    [[1]]: build\n    if: github.ref [[2]] 'refs/heads/main'" },
  "blanks": [ { "options": ["needs", "uses", "requires"], "answer": 0 }, { "options": ["==", "=", "contains"], "answer": 0 } ],
  "explanation": "needs creates the dependency; == compares strings in expressions.",
  "docs": [{ "title": "Using jobs: needs", "url": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds" }] }

{ "id": "gh200-x-030", "domain": "d5", "type": "match",
  "stem": "Match each requirement to the control that meets it.",
  "targets": [ { "text": "Require a reviewer before production deploys", "answer": "Environment protection rules" },
               { "text": "Avoid long-lived cloud credentials", "answer": "OpenID Connect" } ],
  "values": ["Environment protection rules", "OpenID Connect", "Repository variables"],
  "explanation": "...", "docs": [ ... ] }
```

### Case studies (`mock-exam.json` only)

```json
{
  "caseStudies": [
    {
      "id": "cs1",
      "title": "Contoso Pharmaceuticals",
      "sections": [
        { "heading": "Overview", "body": "One paragraph." },
        { "heading": "Existing environment", "bullets": ["...", "..."] },
        { "heading": "Requirements", "bullets": ["...", "..."] },
        { "heading": "Problem statements", "bullets": ["..."] }
      ]
    }
  ],
  "questions": [ { "...": "...", "caseStudy": "cs1" } ]
}
```

Use fictional Microsoft sample company names (Contoso, Fabrikam, Northwind Traders, Tailspin Toys,
Woodgrove Bank, Adventure Works, Wide World Importers, Litware, Proseware, Alpine Ski House).

### Sizing targets per exam

| File | Target |
|---|---|
| `flashcards.json` | 8–10 cards per domain |
| `quiz.json` | 6–8 questions per domain (mostly `single`, `multiple`, `yesno`, a few `dropdown`) |
| `mock-exam.json` | ≥ 56 standalone questions spread by domain weight using all 7 types, plus 2 case studies with 5 questions each |

The exam simulation draws `simulation.questions` items (default 50) by domain weight and appends
one case study at the end, like the real exam. "Full question bank" mode serves every question.
