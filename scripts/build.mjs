#!/usr/bin/env node
// Produces dist/ — the deployable static site for GitHub Pages or Azure Static Web Apps.
//   SITE_BASE_PATH=/my-repo/ node scripts/build.mjs   (GitHub Pages project site)
//   node scripts/build.mjs                             (custom domain, user site or Azure SWA → "/")
import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');
let base = process.env.SITE_BASE_PATH || '/';
if (!base.startsWith('/')) base = `/${base}`;
if (!base.endsWith('/')) base += '/';

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const item of ['index.html', 'assets', 'content', 'staticwebapp.config.json', '.nojekyll', 'robots.txt']) {
  if (existsSync(join(ROOT, item))) await cp(join(ROOT, item), join(OUT, item), { recursive: true });
}

// 404.html needs absolute paths because it can be served from any depth.
let notFound = await readFile(join(ROOT, '404.html'), 'utf8');
notFound = notFound
  .replace('<meta name="site-base" content="/">', `<meta name="site-base" content="${base}">`)
  .replaceAll('href="/assets/', `href="${base}assets/`).replaceAll('src="/assets/', `src="${base}assets/`)
  .replace('id="home" href="/"', `id="home" href="${base}"`);
await writeFile(join(OUT, '404.html'), notFound);

// Optional: let the header link to the source repository (set by CI from github.repository).
if (process.env.SITE_REPO_URL) {
  const catPath = join(OUT, 'content', 'catalog.json');
  const cat = JSON.parse(await readFile(catPath, 'utf8'));
  cat.site = { ...(cat.site || {}), repoUrl: process.env.SITE_REPO_URL };
  await writeFile(catPath, JSON.stringify(cat, null, 2));
}

await writeFile(join(OUT, 'build.json'), JSON.stringify({ builtAt: new Date().toISOString(), base, commit: process.env.GITHUB_SHA || null }, null, 2));
console.log(`Built dist/ (base path ${base})`);
