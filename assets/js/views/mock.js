// Mock exam: start screen → timed runner (navigator, mark for review, pause, review screen) → results.
// Screens are addressable: #/<exam>/exam, #/<exam>/exam?run=1, #/<exam>/exam?attempt=<id>
import { h, icon, setTitle, progressBar, fmtDuration, fmtDate, confirmDialog, toast, domainColor, fill } from '../ui.js';
import { data, optional } from '../data.js';
import { plain, renderMarkdown, inline } from '../md.js';
import { TYPES, TYPE_LABELS, drawSimulation, drawFullBank, makePerm, summarize, isAnswered, score } from '../scoring.js';
import { store } from '../store.js';
import { stemEl, inputEl, reviewEl, explanationEl, typeLabel, rerenderKeepingFocus } from '../questions.js';
import { emptyState } from './shell.js';

const MODE_LABEL = { simulation: 'Exam simulation', full: 'Full question bank' };

export async function mockView(main, ctx) {
  const { exam, slug, query, navigate } = ctx;
  const bank = await optional(data.mock(slug), { questions: [], caseStudies: [] });
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  const caseById = new Map(bank.caseStudies.map((c) => [c.id, c]));
  const dIndex = (id) => Math.max(0, exam.domains.findIndex((d) => d.id === id));
  const dTitle = (id) => exam.domains.find((d) => d.id === id)?.title || id;
  const sim = exam.simulation || { questions: 50, minutes: 100 };

  const slimHeader = (label) => h('header', { class: 'exam-header', style: { paddingBottom: '14px', paddingTop: '18px' } }, h('div', { class: 'container row' },
    h('span', { class: 'code-chip', style: { '--exam-accent': exam.accent } }, exam.code), h('strong', {}, `${exam.code} Mock Exam`), label ? h('span', { class: 'pill' }, label) : null,
    h('div', { class: 'spacer' }), h('a', { class: 'small', href: `#/${slug}` }, `← ${exam.code} overview`)));

  if (!bank.questions.length) {
    fill(main, slimHeader(), h('div', { class: 'container section' }, emptyState('No mock exam yet', 'Exam questions for this certification have not been published.')));
    return null;
  }

  const standalone = bank.questions.filter((q) => !q.caseStudy);
  const caseLen = Math.max(0, ...bank.caseStudies.map((c) => bank.questions.filter((q) => q.caseStudy === c.id).length));
  const simCount = Math.min(standalone.length, Math.max(0, sim.questions - caseLen)) + caseLen;
  const simMinutes = Math.max(10, Math.round((sim.minutes * simCount) / sim.questions));
  const fullMinutes = Math.max(10, Math.round((sim.minutes * bank.questions.length) / sim.questions));

  /* ---------------- start a new attempt ---------------- */
  async function begin(mode) {
    if (store.active(slug) && !(await confirmDialog({ title: 'Discard the exam in progress?', body: 'Starting a new exam discards your unsubmitted answers.', confirm: 'Start new exam', danger: true }))) return;
    const draw = mode === 'full' ? drawFullBank(bank) : drawSimulation(exam, bank, { total: sim.questions });
    const minutes = mode === 'full' ? fullMinutes : Math.max(10, Math.round((sim.minutes * draw.questionIds.length) / sim.questions));
    const perms = Object.fromEntries(draw.questionIds.map((id) => [id, makePerm(byId.get(id))]));
    store.setActive(slug, {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, mode, questionIds: draw.questionIds, caseStudy: draw.caseStudy,
      perms, responses: {}, marked: [], current: 0, view: 'question', filter: 'all',
      durationMs: minutes * 60000, remainingMs: minutes * 60000, startedAt: Date.now(), paused: false,
    });
    navigate(`/${slug}/exam?run=1`);
  }

  /* ---------------- start screen ---------------- */
  function startScreen() {
    setTitle('Mock exam', exam.code);
    const active = store.active(slug);
    let mode = 'simulation';
    const typeCounts = TYPES.map((t) => [t, bank.questions.filter((q) => q.type === t).length]).filter(([, n]) => n > 0);
    const perDomain = exam.domains.map((d, i) => ({ d, i, n: bank.questions.filter((q) => q.domain === d.id).length }));
    const most = [...perDomain].sort((a, b) => b.n - a.n)[0];

    const modeCard = (key, title, line, note) => {
      const input = h('input', { type: 'radio', name: 'mode', value: key, checked: mode === key });
      const card = h('label', { class: `mode-card${mode === key ? ' is-selected' : ''}` }, input, h('div', {}, h('strong', {}, title), h('span', {}, line), h('small', {}, note)));
      input.addEventListener('change', () => { mode = key; fill(startBtn, `Start ${key === 'full' ? 'full question bank' : 'exam simulation'}`, icon('arrowRight')); cards.querySelectorAll('.mode-card').forEach((c) => c.classList.toggle('is-selected', c.contains(input))); });
      return card;
    };
    const startBtn = h('button', { type: 'button', class: 'btn btn-primary btn-lg', onclick: () => begin(mode) }, 'Start exam simulation', icon('arrowRight'));
    const cards = h('div', { class: 'mode-cards' },
      modeCard('simulation', 'Exam simulation', `${simCount} questions · ${simMinutes} minutes`, bank.caseStudies.length ? 'One case study; questions drawn by skill-area weight' : 'Questions drawn by skill-area weight'),
      modeCard('full', 'Full question bank', `${bank.questions.length} questions · ${fullMinutes} minutes`, `Every question${bank.caseStudies.length ? `, including all ${bank.caseStudies.length} case studies` : ''}`));

    const attempts = store.attempts(slug);
    const attemptsBox = h('aside', {},
      h('h2', { class: 'h3', style: { fontSize: '1.05rem' } }, 'Past attempts'),
      attempts.length ? attempts.map((a) => h('a', { class: 'attempt', href: `#/${slug}/exam?attempt=${a.id}` },
        h('strong', {}, String(a.score)), h('div', {}, h('div', {}, MODE_LABEL[a.mode] || a.mode), h('small', {}, `${fmtDate(a.date)} · ${a.total} questions`)), h('div', { class: 'spacer' }),
        h('span', { class: `pill ${a.passed ? 'pill-success' : 'pill-danger'}` }, a.passed ? 'Passed' : 'Not passed'))) : h('p', { class: 'muted' }, 'No attempts yet'),
      h('details', { class: 'small muted', style: { marginTop: '8px' } }, h('summary', {}, 'Stored in this browser'),
        h('p', { style: { marginTop: '6px' } }, 'Attempts and answers are saved in this browser’s local storage only. Nothing is uploaded.'),
        attempts.length ? h('button', { type: 'button', class: 'btn btn-sm btn-danger', onclick: async () => { if (await confirmDialog({ title: 'Clear attempt history?', body: `Removes all saved ${exam.code} mock exam attempts from this browser.`, confirm: 'Clear history', danger: true })) { store.clearAttempts(slug); startScreen(); } } }, icon('trash'), 'Clear history') : null));

    fill(main, slimHeader(), h('div', { class: 'container' }, h('div', { class: 'mx-start' },
      h('div', {},
        h('h1', {}, `${exam.code}: ${exam.title}`),
        h('div', { class: 'stat-row' },
          h('div', {}, h('small', {}, 'Question bank'), h('strong', {}, String(bank.questions.length))),
          h('div', {}, h('small', {}, 'Case studies'), h('strong', {}, String(bank.caseStudies.length))),
          h('div', {}, h('small', {}, 'Question formats'), h('strong', {}, String(typeCounts.length))),
          h('div', {}, h('small', {}, 'Passing score'), h('strong', {}, `${exam.passingScore} / ${exam.maxScore}`))),
        active ? h('div', { class: 'resume-banner', role: 'status' }, icon('clock', 'icon icon-lg'),
          h('div', {}, h('strong', {}, 'You have an exam in progress'), h('div', { class: 'small' }, `${MODE_LABEL[active.mode]} · ${Object.keys(active.responses).filter((id) => byId.has(id) && isAnswered(byId.get(id), active.responses[id])).length} of ${active.questionIds.length} answered · ${fmtDuration(active.remainingMs)} left`)),
          h('div', { class: 'spacer' }),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => navigate(`/${slug}/exam?run=1`) }, icon('play'), 'Resume'),
          h('button', { type: 'button', class: 'btn', onclick: async () => { if (await confirmDialog({ title: 'Discard this exam?', body: 'Your unsubmitted answers will be lost.', confirm: 'Discard', danger: true })) { store.setActive(slug, null); startScreen(); } } }, 'Discard')) : null,
        h('h2', { style: { fontSize: '1.1rem' } }, 'Choose an exam'),
        cards, startBtn,
        h('h2', { style: { fontSize: '1.1rem', marginTop: '36px' } }, 'Question blueprint'),
        h('p', { class: 'muted small' }, `${bank.questions.length} questions across ${exam.domains.length} skill areas; ${most.d.title.toLowerCase()} has the most (${most.n}).`),
        h('div', { class: 'blueprint', role: 'img', 'aria-label': 'Questions per skill area' }, perDomain.filter((x) => x.n).map((x) => h('span', { title: `${x.d.title}: ${x.n}`, style: { '--dot': domainColor(x.i), flexGrow: String(x.n) } }, String(x.n)))),
        h('div', { class: 'table-wrap' }, h('table', {},
          h('thead', {}, h('tr', {}, h('th', {}, 'Skill area'), h('th', { class: 'num' }, 'Official weight'), h('th', { class: 'num' }, 'Questions'))),
          h('tbody', {}, perDomain.map((x) => h('tr', {}, h('td', {}, h('span', { class: 'dot', style: { '--dot': domainColor(x.i) } }), x.d.title), h('td', { class: 'num' }, x.d.weight), h('td', { class: 'num' }, String(x.n))))))),
        h('div', { class: 'two-col' },
          h('div', {}, h('h2', { style: { fontSize: '1.1rem' } }, 'Question formats'), h('div', { class: 'table-wrap' }, h('table', {},
            h('thead', {}, h('tr', {}, h('th', {}, 'Format'), h('th', { class: 'num' }, 'Questions'))),
            h('tbody', {}, typeCounts.map(([t, n]) => h('tr', {}, h('td', {}, TYPE_LABELS[t]), h('td', { class: 'num' }, String(n)))))))),
          h('div', {}, h('h2', { style: { fontSize: '1.1rem' } }, 'Exam rules'), h('ul', { class: 'rules' }, [
            'Answers are scored only when you submit.',
            'The exam submits automatically when the time limit is reached.',
            'Drag-and-drop matching, complete-the-code, Yes/No and multiple-answer items give partial credit for each correct part.',
            'Multiple-choice and sequence items score only when the whole answer is correct.',
            'Case study questions come last, with the scenario shown beside each question.',
            `Scores are scaled to ${exam.maxScore}; ${exam.passingScore} is the pass mark used here. The live exam uses its own scaled scoring model.`,
            'Questions are original practice items written from the official documentation — not actual exam questions.',
          ].map((t) => h('li', {}, icon('check'), h('span', {}, t))))))),
      attemptsBox)));
    return null;
  }

  /* ---------------- runner ---------------- */
  function runner() {
    let st = store.active(slug);
    if (!st) { navigate(`/${slug}/exam`, { replace: true }); return null; }
    st.questionIds = st.questionIds.filter((id) => byId.has(id));
    st.paused = false;
    const qs = st.questionIds.map((id) => byId.get(id));
    let submitted = false;
    const save = () => store.setActive(slug, st);
    save();
    setTitle('Exam in progress', exam.code);

    const timerEl = h('span', { class: 'timer', role: 'timer', 'aria-label': 'Time remaining' });
    const bar = h('div', { class: 'mx-bar' });
    const content = h('div', { class: 'container' });
    fill(main, slimHeader(MODE_LABEL[st.mode]), bar, content);

    const answeredCount = () => qs.filter((q) => isAnswered(q, st.responses[q.id])).length;
    const paintTimer = () => {
      fill(timerEl, icon('clock'), fmtDuration(st.remainingMs));
      timerEl.classList.toggle('is-low', st.remainingMs < 5 * 60000);
    };
    const paintBar = () => {
      const a = answeredCount();
      fill(bar, h('div', { class: 'container' },
        h('span', { class: 'qcount' }, st.view === 'review' ? 'Review' : `Question ${st.current + 1} of ${qs.length}`),
        progressBar((100 * a) / qs.length), h('span', { class: 'answered' }, `${a}/${qs.length} answered`),
        h('div', { class: 'spacer' }), timerEl,
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: togglePause, 'aria-pressed': String(st.paused) }, icon(st.paused ? 'play' : 'pause'), h('span', { class: 'lbl' }, st.paused ? 'Resume' : 'Pause')),
        h('button', { type: 'button', class: `btn${st.view === 'review' ? ' is-active' : ''}`, onclick: () => { st.view = st.view === 'review' ? 'question' : 'review'; save(); paint(); } }, icon('review'), h('span', { class: 'lbl' }, 'Review')),
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => submit(false) }, h('span', {}, 'Submit'))));
      paintTimer();
    };

    function togglePause() { st.paused = !st.paused; save(); paint(); }

    let last = performance.now(); let ticks = 0;
    const timer = setInterval(() => {
      const now = performance.now(); const dt = now - last; last = now;
      if (st.paused || submitted) return;
      st.remainingMs -= dt;
      if (st.remainingMs <= 0) { st.remainingMs = 0; submit(true); return; }
      paintTimer();
      if (++ticks % 5 === 0) save();
    }, 1000);

    const caseTitle = (q) => caseById.get(q.caseStudy)?.title || 'Case study';

    function casePanel(cs) {
      if (!cs) return null;
      return h('section', { class: 'case-panel', 'aria-label': `Case study: ${cs.title}`, tabindex: '0' },
        h('h2', {}, `Case study: ${cs.title}`),
        (cs.sections || []).map((s) => [h('h3', {}, s.heading),
          s.body ? h('div', { class: 'prose', html: renderMarkdown(s.body, { skipFirstH1: false }).html }) : null,
          s.bullets ? h('ul', {}, s.bullets.map((b) => h('li', { html: inline(b) }))) : null]));
    }

    function side() {
      const a = answeredCount();
      const m = st.marked.filter((id) => st.questionIds.includes(id)).length;
      const btn = (q, i) => {
        const ans = isAnswered(q, st.responses[q.id]); const mk = st.marked.includes(q.id);
        return h('button', { type: 'button', class: `${ans ? 'is-answered ' : ''}${mk ? 'is-marked ' : ''}${st.view === 'question' && i === st.current ? 'is-current' : ''}`,
          'aria-label': `Question ${i + 1}${ans ? ', answered' : ', open'}${mk ? ', marked for review' : ''}`, 'aria-current': st.view === 'question' && i === st.current ? 'step' : null,
          onclick: () => { st.current = i; st.view = 'question'; save(); paint(); window.scrollTo({ top: 0 }); } }, String(i + 1));
      };
      const groups = [];
      const solo = qs.map((q, i) => [q, i]).filter(([q]) => !q.caseStudy);
      groups.push(h('h3', {}, 'Questions'), h('div', { class: 'qgrid' }, solo.map(([q, i]) => btn(q, i))));
      const caseIds = [...new Set(qs.filter((q) => q.caseStudy).map((q) => q.caseStudy))];
      caseIds.forEach((cid) => groups.push(h('h3', {}, `Case study: ${caseById.get(cid)?.title || cid}`), h('div', { class: 'qgrid' }, qs.map((q, i) => [q, i]).filter(([q]) => q.caseStudy === cid).map(([q, i]) => btn(q, i)))));
      return h('aside', { class: 'mx-side', 'aria-label': 'Question navigator' },
        h('div', { class: 'counts' }, h('span', {}, `${a} answered`), h('span', {}, `${qs.length - a} open`), h('span', {}, `${m} marked`)),
        groups,
        h('div', { class: 'legend' }, h('span', {}, h('i', { class: 'a' }), 'Answered'), h('span', {}, h('i'), 'Open'), h('span', {}, h('i', { class: 'm' }), 'Marked')));
    }

    function questionScreen() {
      const q = qs[st.current];
      const isMarked = st.marked.includes(q.id);
      const markBtn = h('button', { type: 'button', class: `btn mark-btn${isMarked ? ' is-marked' : ''}`, 'aria-pressed': String(isMarked), onclick: () => {
        st.marked = isMarked ? st.marked.filter((x) => x !== q.id) : [...st.marked, q.id]; save(); paint();
      } }, icon('flag'), isMarked ? 'Marked for review' : 'Mark for review');
      const card = h('div', { class: 'q-card' });
      const build = () => {
        fill(card, 
          h('div', { class: 'q-head' }, h('span', { class: 'q-num' }, q.caseStudy ? `Question ${st.current + 1} · Case study: ${caseTitle(q)}` : `Question ${st.current + 1}`), markBtn),
          stemEl(q),
          inputEl(q, st.responses[q.id], st.perms[q.id], (nr) => {
            st.responses[q.id] = nr; save();
            rerenderKeepingFocus(card, build);
            paintBar(); content.querySelector('.mx-side')?.replaceWith(side());
          }),
          h('div', { class: 'q-nav' },
            h('button', { type: 'button', class: 'btn', disabled: st.current === 0, onclick: () => { st.current--; save(); paint(); window.scrollTo({ top: 0 }); } }, icon('arrowLeft'), 'Previous'),
            st.current + 1 < qs.length
              ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { st.current++; save(); paint(); window.scrollTo({ top: 0 }); } }, 'Next', icon('arrowRight'))
              : h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { st.view = 'review'; save(); paint(); } }, 'Review answers', icon('review'))));
      };
      build();
      return h('div', {}, q.caseStudy ? casePanel(caseById.get(q.caseStudy)) : null, card);
    }

    function reviewScreen() {
      const unanswered = qs.filter((q) => !isAnswered(q, st.responses[q.id]));
      const marked = qs.filter((q) => st.marked.includes(q.id));
      const filters = [['all', `All (${qs.length})`], ['unanswered', `Unanswered (${unanswered.length})`], ['marked', `Marked (${marked.length})`]];
      const rows = qs.map((q, i) => [q, i]).filter(([q]) => st.filter === 'unanswered' ? !isAnswered(q, st.responses[q.id]) : st.filter === 'marked' ? st.marked.includes(q.id) : true);
      return h('div', {},
        h('div', { class: 'row', style: { marginBottom: '14px' } }, h('h1', { style: { margin: 0, fontSize: '1.6rem' } }, 'Review your answers')),
        h('div', { class: 'row' },
          h('div', { class: 'review-filters' }, filters.map(([k, label]) => h('button', { type: 'button', class: 'chip-toggle', 'aria-pressed': String(st.filter === k), onclick: () => { st.filter = k; save(); paint(); } }, label))),
          h('div', { class: 'spacer' }),
          h('button', { type: 'button', class: 'btn', onclick: () => { st.view = 'question'; save(); paint(); } }, icon('arrowLeft'), 'Back to exam'),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => submit(false) }, 'Submit exam')),
        h('div', { class: 'review-list' }, rows.length ? rows.map(([q, i]) => {
          const ans = isAnswered(q, st.responses[q.id]);
          return h('div', { class: 'review-row' }, h('span', { class: 'n' }, String(i + 1)),
            h('span', { class: 's', title: plain(q.stem) }, plain(q.stem)),
            h('span', { class: 'row' }, st.marked.includes(q.id) ? h('span', { class: 'pill pill-attention' }, icon('flag'), 'Marked') : null, h('span', { class: `pill ${ans ? 'pill-success' : ''}` }, ans ? 'Answered' : 'Unanswered')),
            h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { st.current = i; st.view = 'question'; save(); paint(); window.scrollTo({ top: 0 }); } }, 'Open'));
        }) : h('p', { class: 'muted', style: { padding: '16px' } }, 'Nothing to show for this filter.')));
    }

    function paint() {
      paintBar();
      if (st.paused) {
        fill(content, h('div', { class: 'section' }, h('div', { class: 'paused-overlay' }, icon('pause'), h('h2', {}, 'Exam paused'),
          h('p', { class: 'muted' }, 'The timer is stopped and questions are hidden while the exam is paused.'),
          h('button', { type: 'button', class: 'btn btn-primary btn-lg', onclick: togglePause }, icon('play'), 'Resume exam'))));
        return;
      }
      const left = st.view === 'review' ? reviewScreen() : questionScreen();
      fill(content, h('div', { class: 'mx-body' }, left, side()));
    }

    async function submit(auto) {
      if (submitted) return;
      if (!auto) {
        const open = qs.length - answeredCount();
        const ok = await confirmDialog({ title: 'Submit your exam?', body: `${open ? `${open} question${open === 1 ? ' is' : 's are'} unanswered. ` : ''}You can't change your answers after you submit.`, confirm: 'Submit exam' });
        if (!ok || submitted) return;
      }
      submitted = true;
      clearInterval(timer);
      const sum = summarize(exam, qs, st.responses);
      const attempt = {
        id: st.id, date: Date.now(), mode: st.mode, questionIds: st.questionIds, perms: st.perms, responses: st.responses, marked: st.marked,
        timeUsedMs: st.durationMs - Math.max(0, st.remainingMs), durationMs: st.durationMs,
        score: sum.score, passed: sum.passed, earned: sum.earned, possible: sum.possible, fullyCorrect: sum.fullyCorrect, total: qs.length,
      };
      store.addAttempt(slug, attempt);
      store.setActive(slug, null);
      if (auto) toast('Time is up — your exam was submitted automatically.', 4000);
      navigate(`/${slug}/exam?attempt=${attempt.id}`);
    }

    paint();
    return () => {
      clearInterval(timer);
      if (!submitted && store.active(slug)?.id === st.id) { st.paused = true; save(); }
    };
  }

  /* ---------------- results ---------------- */
  function resultsScreen(id) {
    const a = store.attempt(slug, id);
    if (!a) { fill(main, slimHeader(), h('div', { class: 'container section' }, emptyState('Attempt not found', 'This attempt is not saved in this browser.', h('a', { class: 'btn', href: `#/${slug}/exam` }, 'Back to start')))); return null; }
    setTitle('Exam results', exam.code);
    const qs = a.questionIds.map((qid) => byId.get(qid)).filter(Boolean);
    const sum = summarize(exam, qs, a.responses);
    const pass = sum.passed;
    let filter = 'wrong';

    const passFill = h('div', { class: `fill${pass ? ' pass' : ''}`, style: { width: `${sum.score / 10}%` } });
    const domRows = sum.byDomain.map((d) => h('tr', {}, h('td', {}, d.title), h('td', { class: 'num nowrap' }, `${d.earned}/${d.possible}`),
      h('td', { style: { minWidth: '140px' } }, h('div', { class: 'weight-bar' }, progressBar(d.pct, d.pct >= 70 ? '' : 'progress-accent'), h('span', { class: 'small nowrap' }, `${d.pct}%`)))));

    const statusOf = (q) => {
      const r = a.responses[q.id];
      if (!isAnswered(q, r)) return 'unanswered';
      const s = score(q, r);
      return s.full ? 'correct' : s.earned > 0 ? 'partial' : 'incorrect';
    };
    const counts = {
      wrong: qs.filter((q) => statusOf(q) !== 'correct').length,
      correct: qs.filter((q) => statusOf(q) === 'correct').length,
      unanswered: qs.filter((q) => statusOf(q) === 'unanswered').length,
      marked: qs.filter((q) => (a.marked || []).includes(q.id)).length,
      all: qs.length,
    };
    const list = h('div', {});
    const filterBar = h('div', { class: 'review-filters' });
    const paintList = () => {
      fill(filterBar, ...[['wrong', 'Not fully correct'], ['correct', 'Correct'], ['unanswered', 'Unanswered'], ['marked', 'Marked'], ['all', 'All']].map(([k, label]) =>
        h('button', { type: 'button', class: 'chip-toggle', 'aria-pressed': String(filter === k), onclick: () => { filter = k; paintList(); } }, `${label} (${counts[k]})`)));
      const shown = qs.map((q, i) => [q, i]).filter(([q]) => {
        const s = statusOf(q);
        return filter === 'all' || (filter === 'wrong' && s !== 'correct') || (filter === 'correct' && s === 'correct') || (filter === 'unanswered' && s === 'unanswered') || (filter === 'marked' && (a.marked || []).includes(q.id));
      });
      const pill = { correct: ['pill-success', 'Correct'], partial: ['pill-attention', 'Partially correct'], incorrect: ['pill-danger', 'Incorrect'], unanswered: ['', 'Unanswered'] };
      fill(list, ...(shown.length ? shown.map(([q, i]) => {
        const s = statusOf(q); const sc = score(q, a.responses[q.id]);
        const cs = q.caseStudy ? caseById.get(q.caseStudy) : null;
        return h('article', { class: 'rv-card' },
          h('div', { class: 'q-head' }, h('div', { class: 'row' }, h('strong', {}, `Question ${i + 1}`), h('span', { class: `pill ${pill[s][0]}` }, s === 'partial' ? `${pill[s][1]} · ${sc.earned}/${sc.possible}` : pill[s][1]),
            (a.marked || []).includes(q.id) ? h('span', { class: 'pill pill-attention' }, icon('flag'), 'Marked') : null,
            h('span', { class: 'small muted' }, `${dTitle(q.domain)} · ${typeLabel(q)}`))),
          cs ? h('details', { class: 'small', style: { marginBottom: '10px' } }, h('summary', {}, `Case study: ${cs.title}`), casePanelStatic(cs)) : null,
          stemEl(q), reviewEl(q, a.responses[q.id], a.perms?.[q.id]), explanationEl(q));
      }) : [h('p', { class: 'muted' }, 'Nothing to show for this filter.')]));
    };
    paintList();

    fill(main, slimHeader('Results'), h('div', { class: 'container', style: { paddingBottom: '64px' } },
      h('div', { class: 'results-head' },
        h('div', {},
          h('h1', { style: { marginBottom: '4px' } }, 'Exam results'),
          h('p', { class: 'muted' }, `${MODE_LABEL[a.mode] || a.mode} · ${qs.length} questions · ${sum.earned} of ${sum.possible} points earned`),
          h('div', { class: 'big-score' }, h('strong', {}, String(sum.score)), h('span', {}, `/ ${exam.maxScore}`),
            h('span', { class: `pill ${pass ? 'pill-success' : 'pill-danger'}` }, icon(pass ? 'checkCircle' : 'xCircle'), pass ? 'Passed' : 'Not passed')),
          h('div', { class: 'passbar', 'aria-hidden': 'true' }, passFill, h('div', { class: 'mark', style: { left: `${exam.passingScore / 10}%` } }, h('span', {}, `Pass ${exam.passingScore}`))),
          h('div', { class: 'passbar-scale' }, h('span', {}, '0'), h('span', {}, String(exam.maxScore))),
          h('div', { class: 'result-facts' },
            h('div', {}, h('small', {}, 'Fully correct'), h('strong', {}, `${sum.fullyCorrect} of ${qs.length}`)),
            h('div', {}, h('small', {}, 'Time used'), h('strong', {}, fmtDuration(a.timeUsedMs))),
            h('div', {}, h('small', {}, 'Submitted'), h('strong', {}, fmtDate(a.date)))),
          h('div', { class: 'row' },
            h('button', { type: 'button', class: 'btn btn-primary', onclick: () => begin(a.mode) }, icon('refresh'), 'Retake exam'),
            h('a', { class: 'btn', href: `#/${slug}/exam` }, icon('arrowLeft'), 'Back to start'),
            h('a', { class: 'btn btn-ghost', href: `#/${slug}/notes` }, icon('book'), 'Study notes'))),
        h('div', {},
          h('h2', { style: { fontSize: '1.1rem' } }, 'Results by skill area'),
          h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Skill area'), h('th', { class: 'num' }, 'Points'), h('th', {}, '%'))), h('tbody', {}, domRows))),
          h('p', { class: 'small muted', style: { marginTop: '10px' } }, 'Focus your next study session on the lowest-scoring skill areas — each has a chapter, flashcards and a quiz.'))),
      h('h2', { style: { fontSize: '1.2rem', marginTop: '12px' } }, 'Answer review'),
      filterBar, h('div', { style: { marginTop: '14px' } }, list)));
    return null;
  }

  function casePanelStatic(cs) {
    return h('div', { class: 'case-panel', style: { maxHeight: 'none', marginTop: '8px' } },
      (cs.sections || []).map((s) => [h('h3', {}, s.heading), s.body ? h('div', { class: 'prose', html: renderMarkdown(s.body, { skipFirstH1: false }).html }) : null, s.bullets ? h('ul', {}, s.bullets.map((b) => h('li', { html: inline(b) }))) : null]));
  }

  if (query.attempt) return resultsScreen(query.attempt);
  if (query.run) return runner();
  return startScreen();
}
