## What this domain tests
How a prompt travels from your editor to a model and back: what context is collected, which filters run before and after the model, what is retained or used for training, and why LLM output has built-in limits. Questions are usually conceptual ("which step removes…", "which data is used to train…").

## Key concepts

### Describe data handling and flow

**Is my data used to train models?**

| Plan | Training on prompts/suggestions | Notes |
|---|---|---|
| Copilot Business / Enterprise | **No** | Protected by GitHub's Data Protection Agreement; the opt-out setting isn't even shown |
| Copilot Free / Pro / Pro+ / Max | **Yes, unless you opt out** (since April 24, 2026) | *Copilot settings → "Allow GitHub to use my data for AI model training" → Disabled* |

- Opting out applies from that date forward; it doesn't change what GitHub may do with content in public repositories under other terms.
- GitHub does not let third-party model providers train on your inputs/outputs for their own purposes.

**Who hosts the models?**

| Model family | Hosted by | Data commitment (summary) |
|---|---|---|
| OpenAI | OpenAI and GitHub's Azure infrastructure | Zero data retention (ZDR) agreement with OpenAI |
| Anthropic | AWS Bedrock, Anthropic, Google Cloud | ZDR for generally available features (some preview models/features excluded) |
| Google Gemini | Google Cloud | Not used for training; cached up to 24 h, encrypted |
| xAI | xAI | ZDR API policy |
| Microsoft MAI | Azure in GitHub's tenant | Business/Enterprise data never used for training |

> **Note:** Whatever model you pick, every request and response still passes through GitHub Copilot's content filtering systems (harmful/offensive content and, when enabled, public-code matching).

**Retention and sharing examples you should recognise**
- Cloud chat/agent sessions: GitHub Actions–based sessions keep chat data 28 days; cloud-sandbox sessions keep it for the life of the account.
- Content exclusion: the client sends only the current repository URL to fetch the right policy; those URLs are not logged.
- Audit logs record settings, seats and agent activity — not the prompts a user types locally.

### Describe input processing and prompt building
- **Inline suggestions**: code around the cursor + snippets from *open tabs* (and other editor context) are pre-processed into a prompt.
- **Chat**: your message + active file or selection + explicit references (`#file`, `@workspace`, attachments) + custom instructions + conversation history.
- **Agents**: the model calls tools (search, read files, run commands, MCP servers) to gather more context as it works; long sessions are summarized ("compacted") to fit the context window.
- **Customizations** are injected automatically (instructions files) or on demand (prompt files, skills).
- The model is given a narrow task and output format for inline suggestions — only code edits, not free-form chat.

### Explain proxy filtering and post-processing
The Learn module *Introduction to prompt engineering with GitHub Copilot* describes the flow as secure transmission → filtering → model → post-processing:

1. Editor gathers context and sends the prompt over HTTPS to the GitHub Copilot service (a **proxy** between client and model).
2. Inbound: the proxy screens the prompt — for example attempts to manipulate the system, or harmful content — before it reaches the model.
3. The LLM generates candidate completions.
4. Outbound post-processing: a toxicity/content filter removes harmful or offensive output and the proxy applies final quality and security checks; the **duplication/public-code filter** blocks — or annotates with a code reference — suggestions that match public code (~150 characters of surrounding context are compared).
5. The result is formatted and returned; the client shows it as ghost text or a chat response.

### Visualize the code suggestion lifecycle
```text
 you type / prompt
       │
 [1] context gathering (cursor code, open tabs, instructions)
       │
 [2] prompt built ──HTTPS──▶ [3] Copilot service / proxy (auth, policy, filters)
                                   │
                              [4] LLM generates
                                   │
                              [5] post-processing (content filter, public-code match)
       ◀──────────────────────────┘
 [6] suggestion shown (ghost text / chat)
       │
 [7] you accept, partially accept, cycle or dismiss ──▶ telemetry & code-reference log
```
- Code referencing checks only **accepted, unchanged** inline suggestions and logs matches (license + repository URL).
- Nothing is written to your file until you accept.

### Describe limitations of LLMs and Copilot

| Limitation | Consequence |
|---|---|
| Probabilistic, non-deterministic | Same prompt can give different answers; may hallucinate |
| Finite context window | Large files/PRs may not fit; earlier history gets summarized or dropped |
| Training-data coverage | Better for well-represented languages (e.g. JavaScript); weaker for niche ones |
| Training-data bias | Can reproduce biased or outdated patterns |
| No real understanding of architecture | Inline suggestions only see local context |
| Training snapshot | May lack knowledge of very new technologies — Chat on GitHub can use Bing web search when you enable it |
| Security | Can produce vulnerable code; scanning and review still required |
| Public-code index | Excludes private and non-GitHub code; refreshed periodically, so may be stale |

## Exam traps
- Business/Enterprise **never** train on customer data; individual plans train **unless** opted out — don't mix them up.
- The public-code filter runs on the *output* (post-processing), not on your prompt.
- Content filters ≠ content exclusion: filters inspect generated output; exclusion keeps files out of the input context.
- Matches to public code are rare (typically under 1% of inline suggestions).
- Choosing a third-party model doesn't bypass GitHub's filters.

## Try it
**Trace one request (15 min)**
1. In VS Code open *Output → GitHub Copilot Log (Code References)*.
2. Make sure your public-code setting is *Allow* (personal account) so references are logged.
3. In a new `fizzbuzz.js`, type `function fizzBuzz() ` and accept the suggestion.
4. Check the log for a match (license and URL), then switch the setting to *Block* and repeat — note that a matching suggestion is no longer shown.
5. Sketch the seven-step lifecycle above and label where the matching happened.

**Docs:** [Find matching public code](https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/copilot-for-common-tasks/find-matching-code) · [Manage policies as an individual](https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies#enabling-or-disabling-suggestions-matching-public-code) · [Model hosting](https://docs.github.com/en/copilot/reference/ai-models/model-hosting)

## Self-check
- Which plans may have their interaction data used for training, and how is it turned off?
- What two kinds of filtering happen after the model responds?
- What context does an inline suggestion use compared with Chat?
- Why can the same prompt produce different code twice?
- What does the client send to GitHub to look up content exclusion rules?
