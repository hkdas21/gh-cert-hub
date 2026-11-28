import { h, icon, setTitle, progressBar, fmtDate, fill } from '../ui.js';
import { data, optional } from '../data.js';
import { shuffle, makePerm, score, isComplete, emptyResponse } from '../scoring.js';
import { store } from '../store.js';
import { stemEl, inputEl, reviewEl, explanationEl, feedbackEl, typeLabel, rerenderKeepingFocus } from '../questions.js';
import { examHeader, emptyState } from './shell.js';

export async function quizView(main, ctx) {
  const { exam, slug, query } = ctx;
  setTitle('Quizzes', exam.code);
  const bank = await optional(data.quiz(slug), []);
  const body = h('div', { class: 'container section-sm' });
  fill(main, examHeader(ctx, 'quiz', { counts: { quiz: bank.length } }), body);
  if (!bank.length) { body.append(emptyState('No quiz questions yet', 'Quiz questions for this exam have not been published.')); return null; }
  const domainTitle = (id) => exam.domains.find((d) => d.id === id)?.title || id;

  let selected = query.domain && exam.domains.some((d) => d.id === query.domain) ? query.domain : 'all';
  let size = '10';
  let run = null;
  let onKey = null;

  function setup() {
    const history = store.quizHistory(slug).slice(0, 6);
    const chip = (id, label, n) => h('button', { type: 'button', class: 'chip-toggle', 'aria-pressed': String(selected === id), onclick: () => { selected = id; setup(); } }, label, h('span', { class: 'n' }, String(n)));
    const pool = bank.filter((q) => selected === 'all' || q.domain === selected);
    const sizeSel = h('select', { 'aria-label': 'Number of questions' }, ['5', '10', '20', 'all'].map((v) => h('option', { value: v, selected: size === v }, v === 'all' ? `All (${pool.length})` : `${v} questions`)));
    sizeSel.addEventListener('change', () => { size = sizeSel.value; });
    fill(body, h('div', { class: 'quiz-wrap stack' },
      h('h2', {}, 'Practice by skill area'),
      h('p', { class: 'muted' }, 'Knowledge checks with instant feedback. Each answer shows an explanation and the official documentation page that backs it up.'),
      h('div', { class: 'row' }, chip('all', 'All skill areas', bank.length), exam.domains.map((d) => chip(d.id, d.title, bank.filter((q) => q.domain === d.id).length))),
      h('div', { class: 'row' }, sizeSel,
        h('button', { type: 'button', class: 'btn btn-primary', disabled: !pool.length, onclick: () => start(pool) }, icon('play'), 'Start quiz')),
      history.length ? h('div', {}, h('h3', { style: { marginTop: '24px' } }, 'Recent quizzes'),
        h('div', { class: 'table-wrap' }, h('table', {},
          h('thead', {}, h('tr', {}, h('th', {}, 'Date'), h('th', {}, 'Skill area'), h('th', { class: 'num' }, 'Fully correct'), h('th', { class: 'num' }, 'Points'))),
          h('tbody', {}, history.map((r) => h('tr', {}, h('td', {}, fmtDate(r.date)), h('td', {}, r.domain === 'all' ? 'All skill areas' : domainTitle(r.domain)),
            h('td', { class: 'num' }, `${r.correct} / ${r.total}`), h('td', { class: 'num' }, `${r.pct}%`))))))) : null));
  }

  function start(pool, fixed) {
    const qs = fixed || shuffle(pool).slice(0, size === 'all' ? pool.length : Number(size));
    run = { qs, i: 0, responses: {}, checked: {}, perms: Object.fromEntries(qs.map((q) => [q.id, makePerm(q)])) };
    paintQuestion();
  }

  function paintQuestion() {
    const { qs, i } = run;
    const q = qs[i];
    const r = run.responses[q.id] ?? emptyResponse(q);
    const checked = !!run.checked[q.id];
    const card = h('div', { class: 'q-card' });
    const build = () => {
      const cur = run.responses[q.id] ?? emptyResponse(q);
      const ready = isComplete(q, cur);
      fill(card, 
        h('div', { class: 'q-head' }, h('span', { class: 'q-num' }, `Question ${i + 1} of ${qs.length}`), h('span', { class: 'pill' }, `${domainTitle(q.domain)} · ${typeLabel(q)}`)),
        stemEl(q),
        inputEl(q, cur, run.perms[q.id], (nr) => { run.responses[q.id] = nr; rerenderKeepingFocus(card, build); }, { locked: checked }),
        checked ? [feedbackEl(q, cur), reviewEl(q, cur, run.perms[q.id]), explanationEl(q)] : null,
        h('div', { class: 'q-nav' },
          h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { run = null; setup(); } }, icon('x'), 'End quiz'),
          checked
            ? h('button', { type: 'button', class: 'btn btn-primary', 'data-next': '', onclick: next }, i + 1 < qs.length ? 'Next question' : 'See results', icon('arrowRight'))
            : h('button', { type: 'button', class: 'btn btn-primary', disabled: !ready, onclick: check }, icon('check'), 'Check answer')));
    };
    const check = () => { run.checked[q.id] = true; paintQuestion(); body.querySelector('.feedback')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); body.querySelector('[data-next]')?.focus({ preventScroll: true }); };
    const next = () => { if (run.i + 1 < run.qs.length) { run.i++; paintQuestion(); window.scrollTo({ top: 0 }); } else results(); };
    build();
    fill(body, h('div', { class: 'quiz-wrap' },
      h('div', { class: 'quiz-progress' }, h('span', {}, `${i + (checked ? 1 : 0)} of ${qs.length} answered`), progressBar((100 * (i + (checked ? 1 : 0))) / qs.length, 'progress-accent')),
      card));
    void r;
  }

  function results() {
    const { qs } = run;
    let earned = 0, possible = 0, full = 0;
    const missed = [];
    qs.forEach((q) => { const s = score(q, run.responses[q.id]); earned += s.earned; possible += s.possible; if (s.full) full++; else missed.push(q); });
    const pct = possible ? Math.round((100 * earned) / possible) : 0;
    store.addQuiz(slug, { date: Date.now(), domain: selected, correct: full, total: qs.length, pct });
    const ring = h('div', { class: 'score-ring', style: { '--p': String(pct), '--ring': pct >= 70 ? 'var(--success)' : pct >= 50 ? 'var(--attention)' : 'var(--danger)' } }, h('div', {}, `${pct}%`));
    fill(body, h('div', { class: 'quiz-wrap stack' },
      h('div', { class: 'card', style: { textAlign: 'center' } }, ring,
        h('h2', {}, pct >= 70 ? 'Nice work!' : 'Keep going'),
        h('p', { class: 'muted' }, `${full} of ${qs.length} fully correct · ${earned} of ${possible} points`),
        h('div', { class: 'row', style: { justifyContent: 'center' } },
          missed.length ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => start(null, shuffle(missed)) }, icon('refresh'), `Retry ${missed.length} missed`) : null,
          h('button', { type: 'button', class: 'btn', onclick: () => { run = null; setup(); } }, 'New quiz'),
          h('a', { class: 'btn', href: `#/${slug}/notes` }, icon('book'), 'Review notes'))),
      missed.length ? h('h3', {}, 'Review what you missed') : null,
      missed.map((q) => h('div', { class: 'rv-card' },
        h('div', { class: 'q-head' }, h('span', { class: 'pill' }, `${domainTitle(q.domain)} · ${typeLabel(q)}`)),
        stemEl(q), reviewEl(q, run.responses[q.id], run.perms[q.id]), explanationEl(q)))));
    window.scrollTo({ top: 0 });
  }

  onKey = (e) => {
    if (!run || e.key !== 'Enter' || e.target.closest?.('button, a, select, input')) return;
    const btn = body.querySelector('.q-nav .btn-primary:not([disabled])');
    if (btn) { e.preventDefault(); btn.click(); }
  };
  document.addEventListener('keydown', onKey);
  setup();
  return () => document.removeEventListener('keydown', onKey);
}
