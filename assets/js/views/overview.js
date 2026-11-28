import { h, icon, setTitle, progressBar, extLink, domainColor, fill } from '../ui.js';
import { data, optional } from '../data.js';
import { store } from '../store.js';
import { examHeader } from './shell.js';

export async function overviewView(main, ctx) {
  const { exam, slug } = ctx;
  setTitle(`${exam.code}: ${exam.title}`);
  const [chapters, cards, quiz, mock, res] = await Promise.all([
    optional(data.chapters(slug), []), optional(data.flashcards(slug), []), optional(data.quiz(slug), []),
    optional(data.mock(slug), { questions: [], caseStudies: [] }), optional(data.resources(slug), {})]);
  const s = store.summary(slug);
  const done = store.notesDone(slug);
  const counts = { notes: chapters.length, flashcards: cards.length, quiz: quiz.length, exam: mock.questions.length };

  const action = (href, ic, title, body) => h('a', { class: 'card card-link action-card', href }, h('div', { class: 'ic' }, icon(ic)), h('div', {}, h('h3', {}, title), h('p', {}, body)));

  const domainRows = exam.domains.map((d, i) => {
    const ch = chapters.find((c) => c.domain === d.id);
    return h('tr', {},
      h('td', {}, h('div', { class: 'row' }, h('span', { class: 'dot', style: { '--dot': domainColor(i) } }),
        ch ? h('a', { href: `#/${slug}/notes/${ch.id}` }, d.title) : h('span', {}, d.title),
        ch && done[ch.id] ? h('span', { class: 'pill pill-success' }, icon('check'), 'Read') : null),
        h('details', { class: 'domain-detail' }, h('summary', {}, 'Skills measured'),
          h('ul', { class: 'objectives' }, d.objectives.flatMap((g) => [h('li', {}, h('strong', {}, g.group)), ...g.items.map((it) => h('li', {}, it))])))),
      h('td', { class: 'num nowrap' }, d.weight),
      h('td', {}, h('div', { class: 'weight-bar' }, progressBar(d.weightMid * 3, 'progress-accent'))));
  });

  const official = res.official || [];
  const paths = res.learningPaths || [];

  fill(main, 
    examHeader(ctx, '', { counts }),
    h('div', { class: 'container section-sm' },
      h('div', { class: 'overview-grid' },
        h('div', { class: 'stack' },
          h('p', { class: 'muted' }, exam.tagline),
          h('div', { class: 'grid grid-2' },
            action(`#/${slug}/notes`, 'book', 'Study notes', `${chapters.length} chapters mapped to the official skills outline.`),
            action(`#/${slug}/flashcards`, 'cards', 'Flashcards', `${cards.length} cards with a docs link on every answer.`),
            action(`#/${slug}/quiz`, 'quiz', 'Quizzes', `${quiz.length} knowledge checks by skill area, with instant feedback.`),
            action(`#/${slug}/exam`, 'exam', 'Mock exam', `${mock.questions.length} questions, ${mock.caseStudies.length} case studies, timed simulation.`)),
          h('h2', { style: { marginTop: '28px' } }, 'Skills at a glance'),
          h('p', { class: 'muted small' }, `From the official study guide — skills measured as of ${exam.skillsAsOf}. Always check the study guide for the latest changes.`),
          h('div', { class: 'table-wrap' }, h('table', {},
            h('thead', {}, h('tr', {}, h('th', {}, 'Skill area'), h('th', { class: 'num' }, 'Weight'), h('th', {}, ''))),
            h('tbody', {}, domainRows)))),
        h('aside', { class: 'stack' },
          h('div', { class: 'card' },
            h('h3', {}, 'Exam details'),
            h('dl', { class: 'kv' },
              h('dt', {}, 'Exam'), h('dd', {}, `${exam.code}: ${exam.title}`),
              h('dt', {}, 'Level'), h('dd', {}, exam.level),
              h('dt', {}, 'Passing score'), h('dd', {}, `${exam.passingScore} / ${exam.maxScore}`),
              h('dt', {}, 'Skills as of'), h('dd', {}, exam.skillsAsOf),
              h('dt', {}, 'Audience'), h('dd', { class: 'small' }, exam.audience)),
            h('div', { class: 'row', style: { marginTop: '14px' } }, extLink(exam.studyGuide, 'Official study guide', { class: 'btn btn-sm' }))),
          h('div', { class: 'card' },
            h('h3', {}, 'Your progress'),
            h('p', { class: 'small muted' }, 'Saved in this browser only.'),
            h('div', { class: 'small' }, `Chapters read: ${s.notesDone} of ${chapters.length}`), progressBar(chapters.length ? (100 * s.notesDone) / chapters.length : 0),
            h('div', { class: 'small', style: { marginTop: '10px' } }, `Flashcards known: ${s.cardsKnown} of ${cards.length}`), progressBar(cards.length ? (100 * s.cardsKnown) / cards.length : 0, 'progress-accent'),
            h('dl', { class: 'kv', style: { marginTop: '12px' } },
              h('dt', {}, 'Quizzes taken'), h('dd', {}, String(s.quizzes)),
              h('dt', {}, 'Mock exams'), h('dd', {}, String(s.attempts)),
              h('dt', {}, 'Best mock score'), h('dd', {}, s.bestScore != null ? `${s.bestScore} / 1000` : '—'))),
          official.length || paths.length ? h('div', { class: 'card' },
            h('h3', {}, 'Official course pages'),
            h('ul', { class: 'link-list' }, [...official, ...paths].slice(0, 7).map((r) => h('li', {}, extLink(r.url, r.title), r.description ? h('p', {}, r.description) : null))),
            h('a', { href: `#/${slug}/resources`, class: 'small' }, 'All resources →')) : null))));
  return null;
}
