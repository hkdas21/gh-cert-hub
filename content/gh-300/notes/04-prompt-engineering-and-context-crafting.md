## What this domain tests
How to write prompts that get useful results: what a good prompt contains, where Copilot gets its context, when to add examples (zero-shot vs few-shot), and how chat history helps or hurts. Expect "which prompt is better?" and "why did Copilot ignore my file?" questions.

## Key concepts

### Describe prompt structure and context
A prompt is any request to Copilot — a question, a task, a comment, or code for it to complete. Copilot combines the prompt with **context** (current file, selection, history, instructions).

A well-structured prompt:

| Part | Example |
|---|---|
| Goal (broad first) | "Write a JavaScript function that tells me if a number is prime." |
| Requirements (most important first) | "Take an integer; return `true` if prime." |
| Constraints / errors | "Throw if the input is not a positive integer." |
| Examples | Sample input → expected output, or unit tests |
| Output format | "Return the result as JSON." |

- Copilot gives extra weight to what appears at the **beginning and end** of a prompt.
- State rules directly ("Return JSON") instead of meta-instructions ("Remember to always return JSON").

**The 4 Ss (Microsoft Learn)**: **Single** (one task), **Specific** (explicit details), **Short** (concise), **Surround** (descriptive file names, related files open).

### Understand how context is determined

| Surface | How to supply context |
|---|---|
| Inline suggestions | Open relevant files, close irrelevant ones; descriptive names and comments around the cursor |
| Chat in IDE | Select code; `#file`/`#selection`; `@workspace` (VS Code/Visual Studio) or `@project` (JetBrains); attach images |
| Chat on GitHub.com | `@` to attach files, issues, PRs, repos; start from a file/PR; use a Space |
| Copilot CLI | `@path/file`, `#123` for issues/PRs; instructions files |
| Cloud agent | Choose repo + base branch; describe objective, acceptance criteria, relevant files |

Durable context sources (added automatically):
- `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md` (matched by `applyTo`), `AGENTS.md`.
- Personal and organization instructions on GitHub.com.

On-demand context: prompt files, Spaces, MCP servers, skills.

**Precedence on Copilot Chat in GitHub.com** (highest → lowest): personal → path-specific → repo-wide → agent instructions (`AGENTS.md`) → organization. Most IDEs and the CLI simply *combine* all applicable files.

### Use zero-shot and few-shot prompting
- **Zero-shot**: instruction only, no examples — the model relies on its existing knowledge. Good for common, well-defined tasks; fewer tokens.
- **One-shot**: one example to show the pattern.
- **Few-shot**: several examples of input → output — better consistency for custom formats, conventions or tricky parsing; longer prompts cost more tokens.

```text
Zero-shot:
  Write a Go function that finds all dates in a string and returns them in an array.

Few-shot:
  Write a Go function that finds all dates in a string. Dates can look like:
    05/02/24, 5/2/2024, 05-02-24
  Example: findDates("dentist on 11/14/2023 and book club on 12-1-23")
  Returns: ["11/14/2023", "12-1-23"]
```
> **Tip:** Unit tests make great examples: generate the tests first, then ask Copilot to write the function that satisfies them.

### Apply best practices for prompt crafting
1. Start general, then get specific.
2. Give examples (data, outputs, implementations, tests).
3. Break complex tasks into simple steps (grid → word search → puzzle).
4. Avoid ambiguity — name the function, file or response you mean instead of "this".
5. If you use an uncommon library, say what it does or set the imports first.
6. Provide relevant context; remove irrelevant context.
7. Experiment and iterate — refine the comment/prompt rather than fixing output by hand.
8. Keep history relevant — new task, new conversation.
9. Review Copilot's output as you would a colleague's.
10. Keep your own code clean: consistent style, descriptive names, comments, modular code, tests.

### Explain prompt engineering principles
- **Clarity + context + examples + iteration** is the core loop.
- **Role prompting**: tell Copilot which expert to act as ("You are a security reviewer…") to shape tone and focus.
- **Chain of steps**: ask for a plan first (plan mode or `/plan`), then implement step by step.
- **Persist what you repeat**: move recurring guidance into instructions files or prompt files.

### Describe prompt process flow and chat history usage
- Each chat turn sends the new prompt **plus prior conversation history** as context — earlier answers steer later ones.
- Stale or unrelated history can confuse results: use `/clear` or `/new` (IDE), a new session (`/new` in CLI), or delete/roll back turns (`/undo`, `/rewind` in CLI).
- Long sessions are compacted (`/compact`, automatic in the CLI) to fit the context window; check usage with `/context`.
- You can refer to earlier turns ("the code in your last response") instead of repeating them.
- Cloud agent: start the task from the chat when the discussion should carry over; otherwise put that background into the task prompt.

## Exam traps
- Zero-shot ≠ "no context": it means **no examples**; the file context still counts.
- Few-shot improves consistency but costs more tokens and can teach false patterns if examples are biased.
- Long, multi-task prompts violate *Single* — split them.
- Instructions files are automatic; prompt files must be invoked.
- Personal instructions beat repository instructions on GitHub.com; organization instructions are lowest.
- Leaving an unrelated chat thread open is a common reason for odd answers — start a new conversation.

## Try it
**Prompt clinic (15 min)**
1. Ask Chat: "write a date parser" — note the result.
2. Rewrite it using the table above (goal, requirements, constraints, output format) — compare.
3. Add three examples (few-shot) and compare again.
4. Open an unrelated chat thread, ask a follow-up, and see how stale history affects output; then `/clear` and retry.
5. Save your best prompt as `.github/prompts/date-parser.prompt.md` and run it from chat.

**Docs:** [Prompt engineering for GitHub Copilot](https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-engineering) · [Prompt files](https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-files) · [Custom instructions: precedence](https://docs.github.com/en/copilot/concepts/prompting-and-context/custom-instructions#precedence-of-custom-instructions) · [Zero-shot and few-shot learning](https://learn.microsoft.com/en-us/dotnet/ai/conceptual/zero-shot-learning)

## Self-check
- What are the 4 Ss and what does *Surround* mean in an IDE?
- When would you choose few-shot over zero-shot prompting?
- Where does Copilot get context for an inline suggestion vs a CLI prompt?
- Why should you start a new conversation for a new task?
- What is the precedence order of instructions in Copilot Chat on GitHub.com?
