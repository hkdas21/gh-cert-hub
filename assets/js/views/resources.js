import { h, icon, setTitle, extLink, fill } from '../ui.js';
import { data, optional } from '../data.js';
import { examHeader, emptyState } from './shell.js';

const KIND = { certification: 'Certification', 'study-guide': 'Study guide', course: 'Instructor-led course', practice: 'Practice assessment', sandbox: 'Exam sandbox', 'learning-path': 'Learning path' };

export async function resourcesView(main, ctx) {
  const { exam, slug } = ctx;
  setTitle('Resources', exam.code);
  const res = await optional(data.resources(slug), {});
  const section = (title, intro, items, ic) => items?.length ? h('section', { class: 'section-sm' },
    h('div', { class: 'section-title' }, h('h2', {}, title)), intro ? h('p', { class: 'muted' }, intro) : null,
    h('div', { class: 'grid grid-3' }, items.map((r) => h('div', { class: 'card res-card' },
      r.kind ? h('span', { class: 'pill pill-accent kind' }, KIND[r.kind] || r.kind) : null,
      h('h3', {}, icon(ic), extLink(r.url, r.title)), r.description ? h('p', {}, r.description) : null, h('small', {}, r.url))))) : null;

  const any = ['official', 'learningPaths', 'handsOn', 'docs'].some((k) => res[k]?.length);
  fill(main, examHeader(ctx, 'resources'), h('div', { class: 'container', style: { paddingBottom: '48px' } },
    any ? [
      section('Official exam pages', 'Certification details, the official study guide and instructor-led training.', res.official, 'cap'),
      section('Microsoft Learn learning paths', 'Free, self-paced training recommended by the study guide.', res.learningPaths, 'book'),
      section('Hands-on exercises', 'Practise in a real repository.', res.handsOn, 'lab'),
      section('Key documentation', 'The GitHub Docs pages you will return to most for this exam.', res.docs, 'docs'),
    ] : h('div', { class: 'section' }, emptyState('No resources yet', 'Resources for this exam have not been published.'))));
  return null;
}
