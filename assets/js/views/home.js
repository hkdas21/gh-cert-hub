import { h, icon, setTitle, progressBar, fill } from '../ui.js';
import { data, optional } from '../data.js';
import { store } from '../store.js';

export async function homeView(main, { catalog }) {
  setTitle();
  const exams = catalog.exams;
  const cards = exams.map((e) => {
    const stats = h('div', { class: 'stats' }, h('span', {}, icon('layers'), `${e.domainCount} skill areas`));
    const prog = h('div', {});
    const card = h('a', { class: 'card card-link exam-card', href: `#/${e.slug}`, style: { '--exam-accent': e.accent } },
      h('div', { class: 'meta' }, h('span', { class: 'code-chip' }, e.code), h('span', { class: 'pill' }, e.level)),
      h('h3', {}, e.title), h('p', {}, e.tagline), prog, stats);
    // fill in counts + local progress lazily
    Promise.all([optional(data.chapters(e.slug), []), optional(data.flashcards(e.slug), []), optional(data.quiz(e.slug), []), optional(data.mock(e.slug), { questions: [] })])
      .then(([ch, fc, qz, mk]) => {
        fill(stats, 
          h('span', {}, icon('book'), `${ch.length} chapters`),
          h('span', {}, icon('cards'), `${fc.length} cards`),
          h('span', {}, icon('quiz'), `${qz.length} quiz`),
          h('span', {}, icon('exam'), `${mk.questions.length} exam`));
        const s = store.summary(e.slug);
        if (ch.length && (s.notesDone || s.attempts)) {
          fill(prog, h('div', { class: 'row small muted' }, `Notes ${s.notesDone}/${ch.length}`, s.bestScore != null ? ` · Best mock ${s.bestScore}` : ''),
            progressBar((100 * s.notesDone) / ch.length, 'progress-thin'));
        }
      });
    return card;
  });

  fill(main, 
    h('section', { class: 'hero' }, h('div', { class: 'container' },
      h('div', { class: 'eyebrow' }, 'GitHub certifications · Microsoft Learn'),
      h('h1', {}, 'Study smarter for your GitHub certification exams'),
      h('p', { class: 'lead' }, 'Concise study notes mapped to the official skills outlines, flashcards, domain quizzes and timed exam simulations — every lesson linked to the official GitHub documentation.'),
      h('div', { class: 'row' },
        h('a', { class: 'btn btn-primary btn-lg', href: '#exams', onclick: (ev) => { ev.preventDefault(); document.getElementById('exams')?.scrollIntoView({ behavior: 'smooth' }); } }, 'Choose an exam', icon('arrowRight')),
        h('a', { class: 'btn btn-lg', href: '#/about' }, 'How this site works')),
      h('div', { class: 'hero-stats' },
        h('div', {}, h('strong', {}, String(exams.length)), h('span', {}, 'certification exams')),
        h('div', {}, h('strong', {}, '7'), h('span', {}, 'exam question formats')),
        h('div', {}, h('strong', {}, '700'), h('span', {}, 'passing score out of 1000')),
        h('div', {}, h('strong', {}, '100%'), h('span', {}, 'official docs references'))))),
    h('section', { class: 'section', id: 'exams', tabindex: '-1' }, h('div', { class: 'container' },
      h('div', { class: 'section-title' }, h('h2', {}, 'Certification exams')),
      h('div', { class: 'grid grid-3' }, cards))),
    h('section', { class: 'section', style: { background: 'var(--bg-subtle)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' } }, h('div', { class: 'container' },
      h('div', { class: 'section-title' }, h('h2', {}, 'A simple study loop')),
      h('div', { class: 'grid grid-4 steps' },
        step('Read the notes', 'One short chapter per official skill area. Each ends with an Official docs box linking the exact feature pages.'),
        step('Drill flashcards', 'Flip, self-grade and focus on the cards you are still learning. Progress is saved in your browser.'),
        step('Take domain quizzes', 'Instant feedback with explanations and a documentation link for every answer.'),
        step('Sit a mock exam', 'Timed simulation weighted like the real blueprint, with case studies, drag-and-drop and a scaled score.')))),
    h('section', { class: 'section' }, h('div', { class: 'container' },
      h('div', { class: 'grid grid-3' },
        feature('shield', 'Grounded in official sources', 'Content follows the Microsoft Learn study guides. Every chapter, flashcard and question links to the specific GitHub Docs page for the concept.'),
        feature('exam', 'Real exam formats', 'Multiple choice, multiple answer, Yes/No, sequence, match, drag-and-drop code and drop-down code completion — scored with partial credit.'),
        feature('lab', 'Hands-on practice', 'Each chapter includes a short “Try it” mini project, and the resources page lists GitHub Skills exercises and Microsoft Learn paths.')))));
  return null;
}

function step(title, body) { return h('div', { class: 'step' }, h('h3', {}, title), h('p', {}, body)); }
function feature(ic, title, body) {
  return h('div', { class: 'card action-card' }, h('div', { class: 'ic' }, icon(ic)), h('div', {}, h('h3', {}, title), h('p', {}, body)));
}
