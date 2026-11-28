import { h, icon, setTitle, progressBar, extLink, fill } from '../ui.js';
import { data, optional } from '../data.js';
import { renderMarkdown } from '../md.js';
import { store } from '../store.js';
import { examHeader, emptyState } from './shell.js';

export async function notesIndexView(main, ctx) {
  const { exam, slug } = ctx;
  setTitle('Study notes', exam.code);
  const chapters = await optional(data.chapters(slug), []);
  const done = store.notesDone(slug);
  const count = Object.keys(done).filter((k) => chapters.some((c) => c.id === k)).length;
  const body = chapters.length
    ? h('div', { class: 'stack' },
      h('div', { class: 'row' }, h('span', { class: 'muted' }, `${count} of ${chapters.length} chapters read`), h('div', { class: 'spacer' }),
        extLink(exam.studyGuide, 'Official study guide', { class: 'btn btn-sm' })),
      progressBar(chapters.length ? (100 * count) / chapters.length : 0),
      h('div', { class: 'grid grid-2', style: { marginTop: '20px' } }, chapters.map((c, i) => {
        const d = exam.domains.find((x) => x.id === c.domain);
        return h('a', { class: 'card card-link res-card', href: `#/${slug}/notes/${c.id}` },
          h('div', { class: 'row' }, h('span', { class: 'pill' }, `Chapter ${i + 1}`), d ? h('span', { class: 'pill pill-accent' }, d.weight) : null,
            done[c.id] ? h('span', { class: 'pill pill-success' }, icon('check'), 'Read') : null),
          h('h3', {}, c.title), c.summary ? h('p', {}, c.summary) : null,
          h('small', {}, `${(c.docs || []).length} official docs links`));
      })))
    : emptyState('Notes are on the way', 'No chapters have been published for this exam yet.');
  fill(main, examHeader(ctx, 'notes', { counts: { notes: chapters.length } }), h('div', { class: 'container section-sm' }, body));
  return null;
}

export async function chapterView(main, ctx) {
  const { exam, slug, chapterId } = ctx;
  const chapters = await data.chapters(slug);
  const idx = chapters.findIndex((c) => c.id === chapterId);
  if (idx < 0) { fill(main, examHeader(ctx, 'notes'), h('div', { class: 'container section' }, emptyState('Chapter not found', 'Pick a chapter from the list.', h('a', { class: 'btn', href: `#/${slug}/notes` }, 'All chapters')))); return null; }
  const ch = chapters[idx];
  const domain = exam.domains.find((d) => d.id === ch.domain);
  setTitle(ch.title, `${exam.code} notes`);
  const md = await data.chapterMd(slug, ch.file);
  const { html, headings } = renderMarkdown(md);
  const done = store.notesDone(slug);

  const nav = h('nav', { class: 'chapter-nav', 'aria-label': 'Chapters' }, h('h2', {}, `${exam.code} chapters`), h('ol', {}, chapters.map((c, i) =>
    h('li', {}, h('a', { href: `#/${slug}/notes/${c.id}`, 'aria-current': c.id === ch.id ? 'page' : null },
      h('span', { class: 'num' }, String(i + 1)), h('span', {}, c.title), done[c.id] ? h('span', { class: 'done', title: 'Read' }, icon('check')) : null)))));

  const tocLinks = headings.map((hd) => h('li', { class: `lvl-${hd.level}` }, h('a', { href: `#/${slug}/notes/${ch.id}`, 'data-target': hd.id }, hd.text)));
  const toc = h('nav', { class: 'toc', 'aria-label': 'On this page' }, h('h2', {}, 'On this page'), h('ul', {}, tocLinks));
  toc.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-target]');
    if (!a) return;
    e.preventDefault();
    document.getElementById(a.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const skills = domain ? h('details', { class: 'skills-box' },
    h('summary', {}, icon('target'), `Skills measured · ${domain.title} (${domain.weight})`),
    domain.objectives.map((g) => [h('h4', {}, g.group), h('ul', {}, g.items.map((it) => h('li', {}, it)))])) : null;

  const docs = ch.docs || [];
  const docsBox = h('section', { class: 'docs-box', 'aria-labelledby': 'official-docs' },
    h('h2', { id: 'official-docs' }, icon('docs', 'icon icon-lg'), 'Official docs'),
    h('p', {}, 'Read these GitHub Docs pages for the exact syntax and current product behavior behind this chapter.'),
    h('ul', {}, docs.map((d) => h('li', {}, extLink(d.url, d.title), d.note ? h('span', {}, d.note) : null))));

  const doneBtn = h('button', { type: 'button', class: `btn ${done[ch.id] ? 'is-active' : 'btn-primary'}` });
  const paintDone = () => {
    const isDone = !!store.notesDone(slug)[ch.id];
    doneBtn.className = `btn ${isDone ? 'is-active' : 'btn-primary'}`;
    fill(doneBtn, icon(isDone ? 'checkCircle' : 'check'), isDone ? 'Marked as read' : 'Mark chapter as read');
    doneBtn.setAttribute('aria-pressed', String(isDone));
  };
  doneBtn.addEventListener('click', () => { store.setNoteDone(slug, ch.id, !store.notesDone(slug)[ch.id]); paintDone(); });
  paintDone();

  const prev = chapters[idx - 1]; const next = chapters[idx + 1];
  const article = h('article', { class: 'article' },
    h('div', { class: 'article-head' },
      h('div', { class: 'row small muted' }, `Chapter ${idx + 1} of ${chapters.length}`, domain ? h('span', { class: 'pill pill-accent' }, `Weight ${domain.weight}`) : null),
      h('h1', {}, ch.title), ch.summary ? h('p', { class: 'summary' }, ch.summary) : null),
    skills,
    h('div', { class: 'prose', html }),
    docsBox,
    h('div', { class: 'chapter-footer' }, doneBtn, h('div', { class: 'spacer' }),
      h('a', { class: 'btn', href: `#/${slug}/flashcards?domain=${ch.domain}` }, icon('cards'), 'Flashcards for this domain'),
      h('a', { class: 'btn', href: `#/${slug}/quiz?domain=${ch.domain}` }, icon('quiz'), 'Quiz this domain')),
    h('nav', { class: 'pager', 'aria-label': 'Chapter navigation' },
      prev ? h('a', { href: `#/${slug}/notes/${prev.id}` }, h('small', {}, '← Previous'), prev.title) : h('span'),
      next ? h('a', { class: 'next', href: `#/${slug}/notes/${next.id}` }, h('small', {}, 'Next →'), next.title)
        : h('a', { class: 'next', href: `#/${slug}/exam` }, h('small', {}, 'Finished the notes?'), 'Take the mock exam')));

  fill(main, examHeader(ctx, 'notes', { compact: true }), h('div', { class: 'container notes-layout' }, nav, article, toc));

  // scroll-spy for the table of contents
  let observer = null;
  if ('IntersectionObserver' in window && headings.length) {
    const links = new Map(tocLinks.map((li) => [li.firstChild.dataset.target, li.firstChild]));
    observer = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { links.forEach((a) => a.classList.remove('is-active')); links.get(en.target.id)?.classList.add('is-active'); }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    headings.forEach((hd) => { const el = document.getElementById(hd.id); if (el) observer.observe(el); });
  }
  return () => observer?.disconnect();
}
