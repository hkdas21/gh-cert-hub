## What this domain tests
Planning and tracking work on GitHub (5–10%): what GitHub Projects is and its three layouts, configuring fields, labels, milestones and built-in workflows, speeding up communication with saved replies and assignees, and reading project insights to track progress.

## Key concepts
### GitHub Projects and layouts
- A **project** is an adaptable table, board and roadmap that pulls in **issues, pull requests and draft issues** at the **user or organization** level — so one project can span many repositories.
- Sync is two-way: change an assignee or field in the project and the issue changes too (and vice versa).
- Save multiple **views**; each view has its own filter, sort, grouping and layout.

| Layout | Looks like | Good for | Key detail |
|---|---|---|---|
| **Table** | Spreadsheet | Backlogs, triage, bulk edits | Group, sort, filter; show or hide fields |
| **Board** | Kanban columns | Day-to-day flow (Todo → In progress → Done) | Columns come from **Status** or any single-select or iteration field; dragging a card updates that field |
| **Roadmap** | Timeline | Release and sprint planning | Uses **date** and **iteration** fields; markers for iterations, milestones and item dates |

**Fields** — up to 50 per project, built-in plus custom:

| Custom field type | Example use |
|---|---|
| Single select | Priority: Low / Medium / High |
| Number | Estimate or complexity |
| Date | Target ship date |
| Text | Quick note |
| Iteration | Sprints of any length, with breaks; filter with `@current`, `@previous`, `@next` |

- Creating an iteration field auto-creates three iterations. Group by iteration to balance work and bulk-move unfinished items to the next sprint.
- Extras: **project templates** for an organization (views, fields, draft issues, workflows except auto-add, insights), **status updates** (On track / At risk, start and target dates) and a project README.

### Labels, milestones and workflows
| Tool | Scope | What it does | Permissions |
|---|---|---|---|
| **Labels** | One repository | Categorize issues, pull requests and discussions | Create/edit/delete: write; apply/dismiss: triage |
| **Milestones** | One repository | Group issues and PRs toward a goal with a due date, completion % and open/closed counts | Create: moderate or write; apply: triage |
| **Project fields** | One project | Team-specific metadata across repositories | Project write access |

- Default labels in every new repository: `bug`, `documentation`, `duplicate`, `enhancement`, `good first issue`, `help wanted`, `invalid`, `question`, `wontfix` (plus `accessibility`). Organization owners can change the defaults for new repositories.
- Issues labeled `good first issue` populate the repository's *contribute* page.
- Drag issues within a milestone to prioritize them (up to 500 open issues).

**Built-in project workflows** (project menu → *Workflows*):
- On by default: item **closed → Status Done** and pull request **merged → Status Done**.
- Others you can enable: set Status when an item is **added**, **auto-close** an issue when its Status changes, **auto-archive** items that match criteria, **auto-add** items from a repository that match a filter.
- Need more? Use the GraphQL API or GitHub Actions to automate projects.

### Saved replies and assignees
- **Saved replies** are reusable comments for issues, pull requests and discussions. They belong to **your personal account**, work across all repositories and organizations, max 100. GitHub provides a built-in *Duplicate issue* reply.
- **Assignees** make ownership visible: up to 10 per issue or pull request. Filter lists by assignee, group a project view by assignee, and drag cards between groups to reassign. You can also assign Copilot.

### Project insights
- **Insights** builds charts from project items; anyone who can view the project can see saved charts.

| Chart type | Shows | Example |
|---|---|---|
| Current | Snapshot of items now | Items per assignee, issues per upcoming iteration |
| Historical (X-axis = Time) | How item states change over time | Default **Burn up** chart: completed vs remaining work |

- Apply filters (labels, assignees, iterations) to focus a chart. Insights do **not** track archived or deleted items.
- Use them to spot bottlenecks, uneven workload and trends during a sprint or release.

### Choosing the right tool
| Scenario | Best fit |
|---|---|
| Track a cross-repository backlog for the whole team | Organization-level **project** (table view) |
| Visualize work moving through stages | Project **board** view grouped by Status |
| Show what ships in which sprint or quarter | Project **roadmap** with an iteration or date field |
| Group issues for a single release in one repository | **Milestone** with a due date |
| Mark issue category (bug, docs, question) | **Label** |
| Answer the same question repeatedly | **Saved reply** |
| Make ownership explicit | **Assignee** (up to 10) |
| Report progress to stakeholders | **Insights** chart plus a project **status update** |

## Exam traps
- Labels and milestones belong to a **repository**; a project can span repositories and live at user or organization level.
- Board columns are not limited to Status — any single-select or iteration field works.
- A roadmap needs date or iteration fields to place items on the timeline.
- Saved replies are personal, not shared repository settings.
- Applying a label needs only **triage**; creating labels needs more.
- Archived items disappear from insights charts.
- Built-in workflows only update fields or archive/add items — complex automation needs Actions or the API.

## Try it
**Mini project: plan a mini release (15 min)**
1. Create a new project from the **Projects** tab of your profile and add three issues from your practice repository plus one draft issue.
2. Add custom fields: **Priority** (single select), **Estimate** (number) and **Sprint** (iteration, 1 week).
3. Create three views: a table grouped by Priority, a board using Status, and a roadmap using Sprint.
4. Open **Workflows**, enable *Item added to project* to set Status = Todo, and check that the two default Done workflows are on.
5. In the repository, create a `needs-triage` label and a `v1.0` milestone with a due date; apply both to an issue and assign yourself.
6. Create a saved reply ("Thanks! We'll triage this soon.") and use it in an issue comment.
7. Open **Insights**, look at the burn up chart, and add a chart of items per assignee.

**Docs:** [About Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects) · [About iteration fields](https://docs.github.com/en/issues/planning-and-tracking-with-projects/understanding-fields/about-iteration-fields) · [Using the built-in automations](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-built-in-automations) · [Managing labels](https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels) · [About saved replies](https://docs.github.com/en/get-started/writing-on-github/working-with-saved-replies/about-saved-replies) · [Assigning issues and pull requests](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/assigning-issues-and-pull-requests-to-other-github-users) · [About insights for Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/about-insights-for-projects)

## Self-check
- What three item types can a project contain?
- Describe each project layout and one situation where it is the best choice.
- Which field types can become board columns?
- What do the two default built-in workflows do?
- How is a milestone different from an iteration field?
- Who owns a saved reply and where can it be used?
- What is the difference between a current chart and a historical chart?
