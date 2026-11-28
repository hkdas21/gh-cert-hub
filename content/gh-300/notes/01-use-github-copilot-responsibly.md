## What this domain tests
Whether you understand what generative AI can and cannot do, which harms it can cause, and how to work with Copilot so that a human stays accountable for every line that ships. Expect scenario questions: "a suggestion looks right but…", "which principle is at stake?", "what should the developer do next?".

## Key concepts

### Understand responsible AI principles

**Why generative AI is risky.** Copilot predicts likely tokens from context; it does not "know" whether code is correct. GitHub's application cards list these limitations:

| Risk | What it looks like | Mitigation |
|---|---|---|
| Hallucination / inaccurate code | Plausible code or text that is wrong, unsupported or invented | Read, run and test before accepting |
| Potential biases | Training data bias; bias toward popular languages or styles | Review against team standards; diverse reviewers |
| Security risks | Insecure patterns, exposed secrets, injectable queries | Secure-coding practices, code scanning, human review |
| Matches with public code | A suggestion closely matches code in the training set (rare) | Public-code filter or code referencing; check licenses |
| Limited scope | Weaker results for obscure languages; blind to wider architecture | Give context; keep architectural decisions human |
| Overreliance | Accepting output because it *looks* right | Treat Copilot as a tool, not a replacement |

**Microsoft and GitHub's six responsible AI principles** (GitHub's application cards state that GitHub follows them):

| Principle | In a Copilot context |
|---|---|
| Fairness | Output should not disadvantage groups of people (e.g. biased validation rules) |
| Reliability and safety | Behaves predictably; failures are caught by tests and review |
| Privacy and security | Protect personal data and code; respect exclusions and secrets |
| Inclusiveness | Usable by and beneficial to people of all abilities and backgrounds |
| Transparency | People know when AI is involved and how it works (application cards) |
| Accountability | Humans remain answerable for decisions and shipped code |

**Ethical and responsible usage**
- Take extra care in *sensitive domains* (finance, healthcare, housing, employment) and with *consequential decisions*; affected people should be able to understand and appeal outcomes.
- Evaluate legal and regulatory obligations before using AI in a given industry.
- Keep prompts on topic: inline suggestions are intended for code and code-related output.
- Be cautious with *agentic* AI where actions are irreversible.

**Potential harms → mitigation strategies**
- Insecure or buggy code → tests, linters, code scanning, peer review.
- IP / licensing exposure → block suggestions matching public code, or review code references and licenses.
- Data exposure → content exclusion, no secrets in prompts, plan-appropriate data terms.
- Over-automation → approval prompts for agent tools; avoid blanket approvals outside a sandbox.
- Prompt injection through untrusted content → do not pre-approve shell tools for skills or MCP servers you have not reviewed; allowlist only the tools a task needs.
- Unintended data use → individual-plan users (Free, Pro, Pro+, Max) can opt out of AI model training; Business and Enterprise data is not used for training.

**Agent-era responsibilities**

| Surface | Built-in safeguard | Your responsibility |
|---|---|---|
| Inline suggestions | Shown as ghost text; nothing applied without accept | Read before pressing Tab |
| Agent mode (IDE) | Terminal commands need approval by default | Review streamed edits; undo what you don't want |
| Copilot CLI | Trusted-directory prompt; per-tool approval | Don't launch from your home directory; avoid `--allow-all-tools` outside isolation |
| Cloud agent | Works on its own branch, opens a PR, logs every step | Review the PR like any contributor's; re-run CI |
| Code review | Comments and suggested fixes only | Keep a human reviewer in the approval path |

> **Note:** GitHub publishes *application cards* (inline suggestions, Chat, Agents) describing intended uses, limitations, evaluations (e.g. red teaming, jailbreak and code-vulnerability testing) and safety components.

### Validate and operate AI tools

**Why validate?** The terms are explicit: Output is provided "as-is", may be inaccurate, incomplete or non-functional, may resemble third-party code, and *you* are responsible for reviewing, testing and validating it. The inline-suggestions card adds that users assume all risks of generated code (vulnerabilities, bugs, IP infringement).

Validation checklist:
1. Understand it — ask Copilot to `/explain` anything you cannot explain yourself.
2. Run it — unit/integration tests, including edge cases.
3. Scan it — linters, code scanning, dependency checks.
4. Check provenance — code references (license + repository URL) when matches are allowed.
5. Review it — a human pull request review; Copilot code review is a supplement, not a gate.

**Operating Copilot responsibly (human-in-the-loop by design)**
- Inline suggestions are only applied when you explicitly accept them.
- Agent mode asks you to approve terminal commands by default; you can redirect or undo edits.
- Copilot CLI asks you to trust the launch directory and to approve tools; `--allow-all-tools` gives Copilot your own file and shell access — use only in a sandbox, VM or container.
- Cloud agent work arrives as a pull request with session logs; logs do not replace your own review and testing.
- Copilot code review approvals do not count toward required approvals unless an admin enables that.
- Stay up to date: extensions auto-update by default in VS Code, Visual Studio and JetBrains IDEs.

> **Tip:** When a question asks *how to reduce risk* rather than *how to remove it*, the answer is usually a human-in-the-loop control (review, tests, approvals) plus a technical guardrail (filters, exclusions, sandboxing).

## Exam traps
- **Fairness vs inclusiveness**: fairness = equitable *treatment/outcomes*; inclusiveness = *accessible and empowering to everyone*.
- **Transparency vs accountability**: transparency = being open about how AI works; accountability = a human owns the result.
- Blocking public-code matches reduces one IP risk; it does **not** make code secure, correct or license-cleared.
- Content filters reduce harmful or insecure output but are not a substitute for review.
- "Copilot reviewed the PR" ≠ "the PR is safe": Copilot code review is not guaranteed to find every issue.
- Hallucination is about *plausible but false* output — not about slow or refused responses.

## Try it
**Responsible-review drill (15 min)**
1. In any IDE with Copilot, write the comment `// build a SQL query that finds users by the name typed in the search box` and accept the suggestion.
2. Ask Chat: "What security risks does this code have?" Check whether it mentions SQL injection.
3. Ask Copilot to rewrite it with parameterized queries, then ask `/tests` for tests that include malicious input.
4. Run the tests and note anything Copilot got wrong.
5. Read sections 7 (Limitations) and 10 (Best practices) of the inline-suggestions application card and map each finding to one of the six principles.

**Docs:** [Application card: inline suggestions](https://docs.github.com/en/copilot/responsible-use/inline-suggestions) · [Responsible AI with GitHub Copilot (Learn)](https://learn.microsoft.com/en-us/training/modules/responsible-ai-with-github-copilot/) · [Prompt engineering: review Copilot's output](https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-engineering#review-copilots-output)

## Self-check
- Name the six responsible AI principles and give a Copilot example of each.
- What is overreliance, and why is it hard to detect?
- Which party is responsible for validating Copilot output under the GitHub terms?
- Why is a blocked public-code match not the same as a security review?
- What safeguards keep a human in the loop for inline suggestions, agent mode, the CLI and the cloud agent?
