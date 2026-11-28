# Contributing

Thanks for helping candidates prepare! Most contributions are content: notes, flashcards and questions.

1. Read [`docs/AUTHORING.md`](docs/AUTHORING.md). It covers the file formats and the **documentation-link guardrails**:
   - every chapter ends with an **Official docs** box (from `notes/chapters.json`);
   - every flashcard and question links the *specific* official page that proves the answer;
   - wording is original — no copied documentation paragraphs and never real exam questions.
2. Run locally:
   ```bash
   npm start            # http://localhost:4280
   npm run validate     # schema + guardrail checks (must pass)
   npm test             # scoring engine tests
   ```
3. Open a pull request and complete the checklist. CI runs the same checks.

To report a wrong answer or a broken link, open a **Content issue** and include the official documentation link.
