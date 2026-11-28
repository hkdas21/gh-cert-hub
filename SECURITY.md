# Security

This is a static site with no server-side code, accounts or data collection. Progress is stored only in
the visitor's browser (`localStorage`).

Security measures in this repository:

- Strict Content Security Policy: scripts, styles, fonts and data come from the site's own origin only (`staticwebapp.config.json` on Azure; `<meta>` CSP on GitHub Pages).
- Markdown is rendered by a small built-in renderer that escapes all HTML and only emits `http(s)`, relative and `#anchor` links.
- External links open with `rel="noopener noreferrer"`.
- Workflows use least-privilege `permissions`; deployment credentials are scoped to the deploy jobs.

If you find a vulnerability, please report it privately via **Security → Report a vulnerability** on the repository
(GitHub private vulnerability reporting) rather than opening a public issue.
