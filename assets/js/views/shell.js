import { h, icon } from '../ui.js';

export const TABS = [
  { key: '', label: 'Overview', icon: 'home' },
  { key: 'notes', label: 'Study notes', icon: 'book' },
  { key: 'flashcards', label: 'Flashcards', icon: 'cards' },
  { key: 'quiz', label: 'Quizzes', icon: 'quiz' },
  { key: 'exam', label: 'Mock exam', icon: 'exam' },
  { key: 'resources', label: 'Resources', icon: 'docs' },
];

/** Exam header with breadcrumb, title and tab bar. */
export function examHeader(ctx, active, { counts = {}, compact = false } = {}) {
  const { exam, slug } = ctx;
  return h('header', { class: 'exam-header' }, h('div', { class: 'container' },
    h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, h('a', { href: '#/' }, 'All exams'), icon('chevronRight'), h('span', {}, `${exam.code}: ${exam.title}`)),
    compact ? null : h('div', { class: 'exam-title' },
      h('span', { class: 'code-chip', style: { '--exam-accent': exam.accent } }, exam.code),
      h('h1', {}, exam.title),
      h('span', { class: 'pill' }, exam.level)),
    h('nav', { class: 'tabs', 'aria-label': `${exam.code} sections` }, TABS.map((t) =>
      h('a', { href: `#/${slug}${t.key ? `/${t.key}` : ''}`, 'aria-current': active === t.key ? 'page' : null },
        icon(t.icon), t.label, counts[t.key] != null ? h('span', { class: 'count' }, String(counts[t.key])) : null)))));
}

export function emptyState(title, body, action) {
  return h('div', { class: 'empty-state' }, icon('info'), h('h2', {}, title), h('p', {}, body), action || null);
}
