# GitHub Certification Study Hub

A static study website for the GitHub certification exams on Microsoft Learn — **GH-900, GH-100, GH-200, GH-300,
GH-500 and GH-600** — with concise study notes, flashcards, domain quizzes and timed exam simulations.
Every lesson, flashcard and question links to the **official GitHub documentation** for the specific concept.

It is plain HTML, CSS and JavaScript modules with **no runtime dependencies and no build tooling to install**,
and it deploys unchanged to **GitHub Pages** and/or **Azure Static Web Apps**.

| Exam | Title | Level |
|---|---|---|
| GH-900 | GitHub Foundations | Beginner |
| GH-100 | GitHub Administration | Intermediate |
| GH-200 | GitHub Actions | Intermediate |
| GH-300 | GitHub Copilot | Intermediate |
| GH-500 | GitHub Advanced Security | Intermediate |
| GH-600 | Developing in Agentic AI Systems | Advanced |

## Features

- **Exam overview** – skills-at-a-glance with official weights and objectives, exam details, links to the official certification page, study guide, instructor-led course and Microsoft Learn paths.
- **Study notes** – one short chapter per official skill area (what it tests → key concepts → exam traps → *Try it* mini project → self-check). Each chapter ends with a clearly labeled **Official docs** box linking the exact feature pages. Includes a "Skills measured" panel, table of contents and read tracking.
- **Flashcards** – flip cards filtered by skill area, *I know this* / *Still learning* self-grading, shuffle and keyboard shortcuts. Every answer carries an official docs link.
- **Quizzes** – knowledge checks by skill area with instant feedback, an explanation and documentation links, plus *retry missed*.
- **Mock exam** – modelled on the Microsoft exam experience:
  - *Exam simulation* (questions drawn by skill-area weight + one case study at the end) or *Full question bank*.
  - Seven formats: multiple choice, multiple answer, Yes/No, drag-and-drop **sequence**, drag-and-drop **match**, drag-and-drop **complete the code**, and drop-down **complete the code** (drag-and-drop also works by click/keyboard).
  - Timer with auto-submit, pause, mark for review, question navigator, review screen with filters.
  - Partial credit like the live exam; score scaled to 1000 with a 700 pass mark; results by skill area; full answer review with explanations and docs links; attempt history.
- **Microsoft + GitHub design language** – GitHub Primer colour tokens, Microsoft Fluent 2 type ramp, spacing, radii and elevation; Segoe UI / Cascadia Code system fonts; light, dark and system themes.
- **Accessible** – semantic landmarks, skip link, visible focus, keyboard-operable drag-and-drop, `prefers-reduced-motion`, print styles.
- **Private by design** – progress lives in the browser's `localStorage`; no accounts, cookies, analytics or third-party requests. Strict Content Security Policy.

## Quick start

```bash
npm start              # http://localhost:4280  (Node 20+; zero dependencies)
npm run validate       # content schema + official-docs guardrails
npm test               # exam scoring engine tests
npm run build          # writes dist/ (the deployable site)
npm run preview        # build + serve dist/
npm run check-links    # verify every documentation URL still resolves (needs internet)
```

Opening `index.html` directly from disk does not work (browsers block `fetch` on `file://`); use `npm start`.

## Deploy

Both workflows are included and can run side by side. Full instructions: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

**GitHub Pages**
1. Push this repository to GitHub.
2. *Settings → Pages → Source:* **GitHub Actions**.
3. Push to `main` — `.github/workflows/deploy-github-pages.yml` validates, tests, builds and deploys.

**Azure Static Web Apps**
1. Create a Static Web App (deployment source *Other*) — portal, `az staticwebapp create`, or `infra/main.bicep`.
2. `gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN` (the app's deployment token) and `gh variable set ENABLE_AZURE_SWA --body true`.
3. Push to `main` — `.github/workflows/deploy-azure-static-web-apps.yml` deploys production; pull requests get preview environments.

## Repository layout

```
├── index.html                  # app shell (hash routing: #/gh-200/notes/d1)
├── 404.html                    # GitHub Pages deep-link fallback
├── staticwebapp.config.json    # Azure SWA: security headers, caching, MIME types, fallback
├── assets/
│   ├── css/styles.css          # design system (Primer tokens + Fluent type/spacing)
│   ├── img/                    # logo, favicon
│   └── js/
│       ├── app.js              # router + header
│       ├── md.js               # safe Markdown renderer + code highlighting
│       ├── scoring.js          # pure scoring / exam assembly (unit tested)
│       ├── questions.js        # interactive renderers for the 7 question formats + answer review
│       ├── store.js, data.js, ui.js
│       └── views/              # home, overview, notes, flashcards, quiz, mock, resources, about
├── content/
│   ├── catalog.json            # exams shown on the home page
│   └── gh-xxx/                 # one folder per exam
│       ├── exam.json           # official skills outline (domains, weights, objectives)
│       ├── resources.json      # official course pages, learning paths, hands-on labs, key docs
│       ├── notes/chapters.json # chapter list + "Official docs" links per chapter
│       ├── notes/*.md          # study notes
│       ├── flashcards.json
│       ├── quiz.json
│       └── mock-exam.json      # question bank + case studies
├── scripts/                    # serve, build, validate-content, check-links
├── tests/                      # node:test unit tests
├── infra/main.bicep            # Azure Static Web App resource
├── docs/AUTHORING.md           # content schema + documentation-link guardrails
├── docs/DEPLOYMENT.md          # GitHub Pages + Azure Static Web Apps guide
└── .github/                    # CI, deploy, weekly link check, Dependabot, templates
```

## Content guardrails

| Guardrail | How it is applied |
|---|---|
| **Official GitHub documentation for every lesson** | Every chapter ends with a clearly labeled **Official docs** box; *Try it* projects carry their own documentation links. |
| **Link to the specific concept** | Links point at the page for the feature being taught (workflow syntax, status checks, environments, secure use, push protection, custom agents…), never a generic docs home page. Lessons that span several features link several pages. |
| **Every answer is sourced** | Each flashcard and question has `docs` links to the page that proves the answer. |
| **Original practice items** | Questions are written from the documentation; they are not real exam questions. |

`npm run validate` enforces these rules (allowed official hosts, no generic docs pages, docs on every item, every
skill area covered, valid question structure) and CI blocks pull requests that break them. The weekly link check
catches documentation pages that move.

To add or update content, see **[docs/AUTHORING.md](docs/AUTHORING.md)**.

## Keeping content current

Exam outlines change (each `exam.json` records its *skills as of* date). When Microsoft Learn publishes a new study
guide: update `exam.json`, adjust the affected chapter, flashcards and questions, run `npm run validate`, and open a PR.

## Disclaimer

Independent study resource. Exam names, product names and trademarks belong to their owners. Always confirm the
current skills measured in the official study guide before booking an exam.

## License

[MIT](LICENSE)
