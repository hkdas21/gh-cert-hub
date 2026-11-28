## What this domain tests
Practical use cases across the software development lifecycle: generating, refactoring and documenting code, learning unfamiliar code, creating sample data, modernizing legacy systems, and producing tests, edge cases and security/performance improvements. Questions are scenario based: "which Copilot feature or prompt fits this task?"

## Key concepts

**Copilot across the development lifecycle**

| Phase | Useful Copilot features |
|---|---|
| Plan | Plan mode, Chat on GitHub.com, Spaces, research tasks for the cloud agent |
| Code | Inline and next edit suggestions, inline chat, agent mode, Copilot CLI |
| Test | `/tests`, `/fixTestFailure`, agent mode running the test suite |
| Review | Copilot code review, PR summaries, `/review` in the CLI |
| Maintain | Refactoring prompts, documentation, cloud agent for backlog issues |

### Use Copilot for code generation, refactoring, and documentation

| Task | Good Copilot approach |
|---|---|
| Boilerplate / repetitive code | Inline suggestions from a descriptive comment or signature |
| New feature across files | Agent mode (IDE), Copilot CLI, or assign an issue to the cloud agent |
| Readability / maintainability | Chat: "suggest ways to make this easier to read" |
| Design patterns | Chat: "refactor this to use the strategy pattern" |
| Decouple layers | Cookbook: refactor data access layers, handle cross-cutting concerns, simplify inheritance |
| Documentation | `/doc` (Visual Studio), comment suggestions, "add docstrings", README rewrites, PR summaries |
| Explain code | `/explain` or `/explain #file:…` |

- Keep the prompt single-purpose; review every refactor with tests before and after.
- Next edit suggestions speed up ripple changes (rename a field → Copilot proposes the dependent edits).

### Accelerate learning and reduce context switching
- Ask Chat to explain unfamiliar code, libraries, regexes or error messages without leaving the editor.
- `@terminal` (VS Code) for shell help; Copilot CLI for Git operations and GitHub tasks ("list my open PRs", "summarize this week's commits").
- `@github` skills and `#web` (when enabled) for current information; Spaces for team knowledge (onboarding, runbooks).
- Copilot on GitHub.com: ask about a repository, issue or PR in place; generate PR summaries for reviewers.
- Plan mode: think through an approach before writing code.

**Pick the right mode for the job**

| Need | Best fit |
|---|---|
| Quick, scoped question about selected code | Inline chat or ask mode |
| Controlled edits to a few files you choose | Edit mode (Copilot Edits) |
| Multi-step change that needs commands and iteration | Agent mode or Copilot CLI |
| Backlog issue you want done asynchronously as a PR | Copilot cloud agent |
| Agree an approach first | Plan mode / `/plan` |

### Generate sample data and modernize legacy code
- **Sample/test data**: ask for realistic fixtures, JSON, CSV or SQL seed data that match a schema; ask for mock objects to isolate layers in unit tests. Never paste real customer data into prompts.
- **Templates**: generate issue/PR templates or project scaffolds.
- **Legacy modernization workflow**:
1. `/explain` each legacy file and ask for a high-level overview.
2. Use `@workspace` to chart data flow (e.g. a Mermaid sequence diagram).
3. Generate a **test plan** of current business logic to validate with stakeholders.
4. Translate code to the new language ("convert this Perl script to TypeScript; behaviour and output must be identical").
5. Generate unit and integration tests; run them; iterate until parity.

### Generate unit and integration tests
- `/tests` (or "generate unit tests for…") on a selection; `/fixTestFailure` to diagnose a failing test (VS Code).
- Be explicit about scope: "a comprehensive suite covering edge cases, exception handling and data validation".
- Integration tests: name the components that interact, which dependencies to mock, and the interactions or side effects to verify.
- Agent/plan modes can scaffold a test project, run the tests and fix failures in a loop.
- Ask Copilot how to run the tests ("How do I run these with unittest?").

### Identify edge cases and write assertions
- Prompt for boundaries: zero, negative, empty, null/None, max values, invalid types, duplicates, Unicode, time zones.
- Ask for both happy-path and **failure** assertions (`assertRaises`, `toThrow`) and for parameterized tests.
- Review assertions critically: generated tests can assert the *current* (possibly buggy) behaviour.

```python
def test_withdraw_more_than_balance_raises_error(self):
    self.account.deposit(100)
    with self.assertRaises(ValueError):
        self.account.withdraw(200)
```

### Suggest security improvements and performance optimizations
- Security: "find common vulnerabilities in this code and suggest fixes" (SQL injection, XSS, hard-coded secrets); ask for input validation and parameterized queries; ask Chat to help set up Dependabot or secure the repository.
- Performance: "refactor this for performance", `/optimize` (Visual Studio); ask for complexity analysis and alternatives; ask how to handle API rate limits with retries/backoff.
- Treat suggestions as hypotheses — confirm with benchmarks, profilers and security tooling (code scanning).

## Exam traps
- `/tests` generates tests; `/fix` proposes a fix; `/explain` explains; `/doc` documents (Visual Studio); `/optimize` improves running time (Visual Studio).
- Generated tests are not proof of correctness — they may encode existing bugs.
- Use **agent mode** for multi-step work that needs commands and iteration; use **ask mode/inline chat** for a quick, scoped question.
- Modernization starts with *understanding and a test plan*, not with an immediate rewrite.
- Copilot speeds up security reviews but does not replace code scanning or human review.

## Try it
**Test-first mini kata (20 min)**
1. Create `bank_account.py` with `deposit`, `withdraw` and `get_balance` that raise `ValueError` on invalid amounts.
2. Prompt: "Develop a comprehensive suite of unit tests for BankAccount covering edge cases, exception handling and data validation."
3. Run `python -m unittest`; ask `/fixTestFailure` (VS Code) for any failure.
4. Ask Copilot for three edge cases it missed and add them.
5. Ask: "Find security or performance issues in bank_account.py" and evaluate each suggestion.

**Docs:** [Writing tests with GitHub Copilot](https://docs.github.com/en/copilot/tutorials/write-tests) · [GitHub Copilot Cookbook](https://docs.github.com/en/copilot/tutorials/copilot-cookbook) · [Translating code to another language](https://docs.github.com/en/copilot/tutorials/copilot-cookbook/refactor-code/translate-code)

## Self-check
- Which slash commands generate tests, explain code and fix a failing test?
- What are the steps of a Copilot-assisted legacy modernization?
- Why can a generated test suite give false confidence?
- How would you ask Copilot for sample data safely?
- When is agent mode a better choice than ask mode for productivity?
