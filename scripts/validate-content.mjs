#!/usr/bin/env node
// Validates every exam folder under content/. Zero dependencies.
// Usage: node scripts/validate-content.mjs [slug ...] [--strict]
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = join(ROOT, 'content');
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const only = args.filter(a => !a.startsWith('--'));

const ALLOWED_HOSTS = ['docs.github.com', 'learn.microsoft.com', 'github.com', 'resources.github.com',
  'github.blog', 'codeql.github.com', 'code.visualstudio.com', 'modelcontextprotocol.io', 'skills.github.com',
  'examregistration.github.com', 'aka.ms'];
const TYPES = ['single', 'multiple', 'yesno', 'sequence', 'match', 'dragcode', 'dropdown'];

let errors = 0, warnings = 0;
const err = (f, m) => { errors++; console.log(`  ✖ ${f}: ${m}`); };
const warn = (f, m) => { warnings++; console.log(`  ⚠ ${f}: ${m}`); };
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const isStr = (s) => typeof s === 'string' && s.trim().length > 0;

function checkUrl(file, where, url) {
  if (!isStr(url)) return err(file, `${where}: missing url`);
  let u; try { u = new URL(url); } catch { return err(file, `${where}: invalid url ${url}`); }
  if (u.protocol !== 'https:') err(file, `${where}: url must be https (${url})`);
  if (!ALLOWED_HOSTS.includes(u.hostname)) err(file, `${where}: host not on the official allow-list (${u.hostname})`);
  if (u.hostname === 'docs.github.com') {
    const segs = u.pathname.split('/').filter(Boolean).filter(s => !/^(en|enterprise-cloud@latest|enterprise-server@[\d.]+|free-pro-team@latest)$/.test(s));
    if (segs.length < 2) (strict ? err : warn)(file, `${where}: generic docs page — link the specific concept (${url})`);
  }
  if (u.hostname === 'learn.microsoft.com' && /^\/(en-us\/)?$/.test(u.pathname)) err(file, `${where}: generic Learn home page`);
}
function checkDocs(file, where, docs, min = 1) {
  const list = Array.isArray(docs) ? docs : (docs ? [docs] : []);
  if (list.length < min) return err(file, `${where}: needs at least ${min} official doc link(s)`);
  list.forEach((d, i) => { if (!isStr(d.title)) err(file, `${where}: docs[${i}] missing title`); checkUrl(file, `${where} docs[${i}]`, d.url); });
}

function pointsFor(q) {
  switch (q.type) {
    case 'single': case 'sequence': return 1;
    case 'multiple': return (q.answer || []).length;
    case 'yesno': return (q.statements || []).length;
    case 'match': return (q.targets || []).length;
    case 'dragcode': case 'dropdown': return (q.blanks || []).length;
    default: return 0;
  }
}

function checkQuestion(file, q, domains, ids, caseIds) {
  const w = `question ${q.id || '(no id)'}`;
  if (!isStr(q.id)) err(file, `${w}: missing id`); else if (ids.has(q.id)) err(file, `${w}: duplicate id`); else ids.add(q.id);
  if (!domains.has(q.domain)) err(file, `${w}: unknown domain ${q.domain}`);
  if (!TYPES.includes(q.type)) return err(file, `${w}: unknown type ${q.type}`);
  if (!isStr(q.stem)) err(file, `${w}: missing stem`);
  if (!isStr(q.explanation)) err(file, `${w}: missing explanation`);
  checkDocs(file, w, q.docs, 1);
  if (q.exhibit && !isStr(q.exhibit.code)) err(file, `${w}: exhibit needs code`);
  if (q.caseStudy && !caseIds.has(q.caseStudy)) err(file, `${w}: unknown caseStudy ${q.caseStudy}`);
  const placeholders = (code) => [...new Set((code || '').match(/\[\[(\d+)\]\]/g) || [])].length;
  switch (q.type) {
    case 'single':
      if (!Array.isArray(q.options) || q.options.length < 3) err(file, `${w}: single needs ≥3 options`);
      if (!Array.isArray(q.answer) || q.answer.length !== 1 || !(q.answer[0] in (q.options || []))) err(file, `${w}: single needs answer [index]`);
      break;
    case 'multiple':
      if (!Array.isArray(q.options) || q.options.length < 4) err(file, `${w}: multiple needs ≥4 options`);
      if (!Array.isArray(q.answer) || q.answer.length < 2 || q.answer.length >= (q.options || []).length) err(file, `${w}: multiple needs 2+ answers (fewer than options)`);
      (q.answer || []).forEach(a => { if (!(a in (q.options || []))) err(file, `${w}: answer index ${a} out of range`); });
      if (new Set(q.answer).size !== (q.answer || []).length) err(file, `${w}: duplicate answer index`);
      break;
    case 'yesno':
      if (!Array.isArray(q.statements) || q.statements.length < 2) err(file, `${w}: yesno needs ≥2 statements`);
      (q.statements || []).forEach((s, i) => { if (!isStr(s.text) || typeof s.answer !== 'boolean') err(file, `${w}: statement ${i} needs text + boolean answer`); });
      break;
    case 'sequence':
      if (!Array.isArray(q.items) || q.items.length < 3) err(file, `${w}: sequence needs ≥3 items`);
      if (q.distractors && !Array.isArray(q.distractors)) err(file, `${w}: distractors must be an array`);
      break;
    case 'match': {
      if (!Array.isArray(q.targets) || q.targets.length < 2) err(file, `${w}: match needs ≥2 targets`);
      const vals = new Set(q.values || []);
      if (vals.size !== (q.values || []).length) err(file, `${w}: duplicate values`);
      (q.targets || []).forEach((t, i) => { if (!isStr(t.text) || !vals.has(t.answer)) err(file, `${w}: target ${i} answer must be one of values`); });
      break; }
    case 'dragcode': {
      const n = placeholders(q.exhibit?.code);
      if (!n) err(file, `${w}: dragcode needs exhibit.code with [[1]] placeholders`);
      if (!Array.isArray(q.blanks) || q.blanks.length !== n) err(file, `${w}: blanks (${(q.blanks||[]).length}) must match placeholders (${n})`);
      const vals = new Set(q.values || []);
      (q.blanks || []).forEach((b, i) => { if (!vals.has(b)) err(file, `${w}: blank ${i + 1} answer missing from values`); });
      break; }
    case 'dropdown': {
      const n = placeholders(q.exhibit?.code);
      if (!n) err(file, `${w}: dropdown needs exhibit.code with [[1]] placeholders`);
      if (!Array.isArray(q.blanks) || q.blanks.length !== n) err(file, `${w}: blanks (${(q.blanks||[]).length}) must match placeholders (${n})`);
      (q.blanks || []).forEach((b, i) => { if (!Array.isArray(b.options) || b.options.length < 2 || !(b.answer in b.options)) err(file, `${w}: blank ${i + 1} needs options + valid answer index`); });
      break; }
  }
}

const catalog = readJson(join(CONTENT, 'catalog.json'));
const slugs = only.length ? only : catalog.exams.map(e => e.slug);
const summary = [];

for (const slug of slugs) {
  const dir = join(CONTENT, slug);
  console.log(`\n▶ ${slug}`);
  if (!existsSync(join(dir, 'exam.json'))) { err(slug, 'missing exam.json'); continue; }
  const exam = readJson(join(dir, 'exam.json'));
  const domains = new Set(exam.domains.map(d => d.id));
  const row = { exam: exam.code, chapters: 0, flashcards: 0, quiz: 0, mock: 0, cases: 0 };

  // resources
  const rp = join(dir, 'resources.json');
  if (!existsSync(rp)) err('resources.json', 'missing'); else {
    const r = readJson(rp);
    for (const key of ['official', 'learningPaths']) {
      if (!Array.isArray(r[key]) || !r[key].length) err('resources.json', `${key} must be a non-empty array`);
    }
    for (const key of ['official', 'learningPaths', 'handsOn', 'docs']) (r[key] || []).forEach((x, i) => { if (!isStr(x.title)) err('resources.json', `${key}[${i}] missing title`); checkUrl('resources.json', `${key}[${i}]`, x.url); });
  }

  // notes
  const cp = join(dir, 'notes', 'chapters.json');
  if (!existsSync(cp)) err('notes/chapters.json', 'missing'); else {
    const { chapters = [] } = readJson(cp);
    row.chapters = chapters.length;
    const covered = new Set();
    chapters.forEach((c, i) => {
      const w = `chapter ${c.id || i}`;
      if (!domains.has(c.domain)) err('chapters.json', `${w}: unknown domain`); else covered.add(c.domain);
      if (!isStr(c.title)) err('chapters.json', `${w}: missing title`);
      checkDocs('chapters.json', w, c.docs, 2);
      const mp = join(dir, 'notes', c.file || '');
      if (!c.file || !existsSync(mp)) err('chapters.json', `${w}: markdown file not found (${c.file})`);
      else {
        const md = readFileSync(mp, 'utf8');
        if (md.trim().length < 400) warn(c.file, 'very short chapter');
        if (/^#{1,3}\s*official docs/im.test(md)) warn(c.file, 'remove the in-file "Official docs" heading — the site renders it from chapters.json');
        if (!/##\s*Try it/i.test(md)) warn(c.file, 'missing "## Try it" mini project');
        for (const m of md.matchAll(/\]\((https?:[^)\s]+)\)/g)) checkUrl(c.file, 'inline link', m[1]);
      }
    });
    exam.domains.forEach(d => { if (!covered.has(d.id)) err('chapters.json', `no chapter for domain ${d.id}`); });
  }

  // flashcards
  const fp = join(dir, 'flashcards.json');
  if (!existsSync(fp)) err('flashcards.json', 'missing'); else {
    const { cards = [] } = readJson(fp); row.flashcards = cards.length; const ids = new Set();
    cards.forEach((c, i) => {
      const w = `card ${c.id || i}`;
      if (!isStr(c.id) || ids.has(c.id)) err('flashcards.json', `${w}: missing or duplicate id`); else ids.add(c.id);
      if (!domains.has(c.domain)) err('flashcards.json', `${w}: unknown domain`);
      if (!isStr(c.front) || !isStr(c.back)) err('flashcards.json', `${w}: front/back required`);
      checkDocs('flashcards.json', w, c.docs, 1);
    });
  }

  // quiz
  const qp = join(dir, 'quiz.json');
  if (!existsSync(qp)) err('quiz.json', 'missing'); else {
    const { questions = [] } = readJson(qp); row.quiz = questions.length; const ids = new Set();
    questions.forEach(q => checkQuestion('quiz.json', q, domains, ids, new Set()));
    exam.domains.forEach(d => { if (!questions.some(q => q.domain === d.id)) err('quiz.json', `no quiz questions for ${d.id}`); });
  }

  // mock exam
  const mp = join(dir, 'mock-exam.json');
  if (!existsSync(mp)) err('mock-exam.json', 'missing'); else {
    const { questions = [], caseStudies = [] } = readJson(mp); const ids = new Set();
    const caseIds = new Set(caseStudies.map(c => c.id));
    caseStudies.forEach(c => {
      if (!isStr(c.title) || !Array.isArray(c.sections) || !c.sections.length) err('mock-exam.json', `case study ${c.id}: needs title + sections`);
      const n = questions.filter(q => q.caseStudy === c.id).length;
      if (n < 3) err('mock-exam.json', `case study ${c.id}: needs ≥3 questions (has ${n})`);
    });
    questions.forEach(q => checkQuestion('mock-exam.json', q, domains, ids, caseIds));
    const standalone = questions.filter(q => !q.caseStudy);
    row.mock = questions.length; row.cases = caseStudies.length;
    if (standalone.length < (exam.simulation?.questions || 50) - 5) warn('mock-exam.json', `only ${standalone.length} standalone questions (simulation draws ${exam.simulation?.questions})`);
    for (const t of TYPES) if (!questions.some(q => q.type === t)) warn('mock-exam.json', `no "${t}" questions`);
    exam.domains.forEach(d => { if (!standalone.some(q => q.domain === d.id)) err('mock-exam.json', `no questions for ${d.id}`); });
    row.points = questions.reduce((s, q) => s + pointsFor(q), 0);
  }
  summary.push(row);
}

console.log('\nSummary');
console.table(summary);
console.log(`${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
