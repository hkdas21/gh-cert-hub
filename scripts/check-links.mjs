#!/usr/bin/env node
// Checks that every documentation / course URL referenced in content/ still resolves.
// Runs in CI on a weekly schedule so moved GitHub Docs pages are caught early.
//   node scripts/check-links.mjs [--json report.json]
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(json|md)$/.test(f)) files.push(p); } })(join(ROOT, 'content'));

const urls = new Map();
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(/https:\/\/[^\s"')<>\]]+/g)) {
    const u = m[0].replace(/[.,;]+$/, '');
    if (!urls.has(u)) urls.set(u, new Set());
    urls.get(u).add(f.replace(ROOT + '/', ''));
  }
}
const pages = new Map(); // strip anchors: check each page once
for (const u of urls.keys()) { const p = u.split('#')[0]; if (!pages.has(p)) pages.set(p, []); pages.get(p).push(u); }

const results = [];
const queue = [...pages.keys()];
async function check(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': 'gh-cert-hub-link-check' }, signal: AbortSignal.timeout(20000) });
      if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 1500 * (attempt + 1))); continue; }
      return { url, status: r.status, final: r.url };
    } catch (e) { if (attempt === 2) return { url, status: 0, error: e.cause?.code || e.message }; }
  }
  return { url, status: 0, error: 'retries exhausted' };
}
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) results.push(await check(queue.shift())); }));

const bad = results.filter((r) => r.status === 0 || r.status >= 400);
for (const r of results.sort((a, b) => a.url.localeCompare(b.url))) {
  const tag = r.status >= 200 && r.status < 400 ? 'ok ' : 'BAD';
  console.log(`${tag} ${r.status || '---'} ${r.url}${r.final && r.final.split('#')[0] !== r.url ? `  → ${r.final}` : ''}${r.error ? `  (${r.error})` : ''}`);
}
console.log(`\n${results.length} pages checked, ${bad.length} broken`);
if (bad.length) for (const b of bad) console.log(`  ✖ ${b.url}\n     used in: ${[...new Set(pages.get(b.url).flatMap((u) => [...urls.get(u)]))].join(', ')}`);
const jsonIdx = process.argv.indexOf('--json');
if (jsonIdx > 0) writeFileSync(process.argv[jsonIdx + 1], JSON.stringify({ checked: results.length, broken: bad }, null, 2));
process.exit(bad.length ? 1 : 0);
