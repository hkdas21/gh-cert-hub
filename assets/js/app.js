// App bootstrap + hash router. Hash routing (#/gh-200/notes/d1) works unchanged on
// GitHub Pages (any base path), Azure Static Web Apps and a plain local web server.
import { h, icon, clear, setTitle, fill } from './ui.js';
import { data } from './data.js';
import { store } from './store.js';
import { homeView } from './views/home.js';
import { overviewView } from './views/overview.js';
import { notesIndexView, chapterView } from './views/notes.js';
import { flashcardsView } from './views/flashcards.js';
import { quizView } from './views/quiz.js';
import { mockView } from './views/mock.js';
import { resourcesView } from './views/resources.js';
import { aboutView } from './views/about.js';

const main = document.getElementById('main');
let cleanup = null;
let catalog = null;
let rendered = 0;

export function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#/, '');
  if (raw && !raw.startsWith('/')) return null; // in-page anchors, e.g. #main
  const [path, qs = ''] = (raw || '/').split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { parts, query: Object.fromEntries(new URLSearchParams(qs)) };
}

export function navigate(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (replace) { history.replaceState(null, '', target); render(); return; }
  if (location.hash === target) render(); else location.hash = target;
}

function setActiveNav(parts) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const key = a.getAttribute('data-nav');
    const on = (key === 'home' && parts.length === 0) || (key === 'about' && parts[0] === 'about') || (key === parts[0]);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

async function render() {
  const route = parseHash();
  if (!route) return;
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } }
  cleanup = null;
  document.querySelector('.nav-menu')?.removeAttribute('open');
  const { parts, query } = route;
  setActiveNav(parts);
  clear(main).append(h('div', { class: 'loading' }, h('div', {}, h('div', { class: 'spinner' }), 'Loading…')));
  try {
    catalog = catalog || await data.catalog();
    const ctx = { catalog, query, navigate };
    document.documentElement.style.removeProperty('--exam-accent');
    if (parts.length === 0) cleanup = await homeView(main, ctx);
    else if (parts[0] === 'about') cleanup = await aboutView(main, ctx);
    else {
      const entry = catalog.exams.find((e) => e.slug === parts[0]);
      if (!entry) return notFound();
      const exam = await data.exam(entry.slug);
      Object.assign(ctx, { slug: entry.slug, exam, entry });
      document.documentElement.style.setProperty('--exam-accent', exam.accent || '');
      const sub = parts[1] || '';
      if (sub === '') cleanup = await overviewView(main, ctx);
      else if (sub === 'notes' && parts[2]) cleanup = await chapterView(main, { ...ctx, chapterId: parts[2] });
      else if (sub === 'notes') cleanup = await notesIndexView(main, ctx);
      else if (sub === 'flashcards') cleanup = await flashcardsView(main, ctx);
      else if (sub === 'quiz') cleanup = await quizView(main, ctx);
      else if (sub === 'exam') cleanup = await mockView(main, ctx);
      else if (sub === 'resources') cleanup = await resourcesView(main, ctx);
      else return notFound();
    }
  } catch (err) {
    console.error(err);
    clear(main).append(h('div', { class: 'container section' }, h('div', { class: 'empty-state' }, icon('alert'),
      h('h2', {}, 'Something went wrong loading this page'), h('p', {}, String(err.message || err)),
      h('p', {}, h('a', { href: '#/' }, 'Back to home')))));
  }
  if (!query.keepScroll) window.scrollTo({ top: 0 });
  const heading = main.querySelector('h1');
  if (heading && rendered++ > 0) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
}

function notFound() {
  setTitle('Not found');
  clear(main).append(h('div', { class: 'container section' }, h('div', { class: 'empty-state' }, icon('info'),
    h('h1', {}, 'Page not found'), h('p', {}, 'That page does not exist in this study hub.'), h('a', { class: 'btn', href: '#/' }, 'Go to home'))));
}

/* ---------- Header: exams menu, theme toggle ---------- */
async function buildHeader() {
  const menu = document.getElementById('exam-menu');
  try {
    catalog = catalog || await data.catalog();
    fill(menu, ...catalog.exams.map((e) => h('a', { href: `#/${e.slug}`, 'data-nav': e.slug },
      h('span', { class: 'code-chip', style: { '--exam-accent': e.accent } }, e.code), h('span', {}, e.title))));
    const repo = catalog.site?.repoUrl;
    if (repo) {
      const a = document.getElementById('repo-link');
      a.href = repo; a.hidden = false;
    }
  } catch { /* header still usable */ }
  const themeBtn = document.getElementById('theme-toggle');
  const order = ['auto', 'light', 'dark'];
  const paint = () => {
    const t = store.theme();
    fill(themeBtn, icon(t === 'dark' ? 'moon' : t === 'light' ? 'sun' : 'monitor'));
    themeBtn.setAttribute('aria-label', `Theme: ${t}. Select to change.`);
    themeBtn.title = `Theme: ${t}`;
    if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  };
  themeBtn.addEventListener('click', () => { const t = store.theme(); store.setTheme(order[(order.indexOf(t) + 1) % order.length]); paint(); });
  paint();
  document.querySelector('.skip-link')?.addEventListener('click', (e) => { e.preventDefault(); main.focus(); });
  document.addEventListener('click', (e) => {
    const nav = document.querySelector('.nav-menu');
    if (nav?.open && !nav.contains(e.target)) nav.removeAttribute('open');
    const copy = e.target.closest?.('[data-copy]');
    if (copy) {
      const code = copy.closest('.code-block')?.querySelector('pre')?.innerText ?? '';
      navigator.clipboard?.writeText(code).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1500); }).catch(() => {});
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelector('.nav-menu')?.removeAttribute('open'); });
}

window.addEventListener('hashchange', render);
buildHeader();
render();
