import { h, icon, setTitle, progressBar, extLink, confirmDialog, fill } from '../ui.js';
import { data, optional } from '../data.js';
import { inline } from '../md.js';
import { shuffle } from '../scoring.js';
import { store } from '../store.js';
import { examHeader, emptyState } from './shell.js';

export async function flashcardsView(main, ctx) {
  const { exam, slug, query } = ctx;
  setTitle('Flashcards', exam.code);
  const all = await optional(data.flashcards(slug), []);
  const domainTitle = (id) => exam.domains.find((d) => d.id === id)?.title || id;

  const state = { domain: query.domain || 'all', filter: 'all', deck: [], i: 0, flipped: false, shuffled: false, sessionKnown: 0, sessionLearning: 0 };
  const stage = h('div', {});
  const stats = h('div', { class: 'row small muted' });
  const domainSel = h('select', { 'aria-label': 'Skill area' }, h('option', { value: 'all' }, 'All skill areas'),
    exam.domains.map((d) => h('option', { value: d.id, selected: state.domain === d.id }, `${d.title} (${all.filter((c) => c.domain === d.id).length})`)));
  const filterSel = h('select', { 'aria-label': 'Cards to show' }, h('option', { value: 'all' }, 'All cards'), h('option', { value: 'learning' }, 'Still learning + new'), h('option', { value: 'known' }, 'Known only'));
  const shuffleBtn = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false' }, icon('shuffle'), 'Shuffle');
  const resetBtn = h('button', { type: 'button', class: 'btn btn-ghost' }, icon('refresh'), 'Reset progress');

  const build = () => {
    const marks = store.cards(slug);
    let deck = all.filter((c) => state.domain === 'all' || c.domain === state.domain);
    if (state.filter === 'learning') deck = deck.filter((c) => marks[c.id]?.s !== 'known');
    if (state.filter === 'known') deck = deck.filter((c) => marks[c.id]?.s === 'known');
    state.deck = state.shuffled ? shuffle(deck) : deck;
    state.i = 0; state.flipped = false; state.sessionKnown = 0; state.sessionLearning = 0;
    paint();
  };

  const paintStats = () => {
    const marks = store.cards(slug);
    const scope = all.filter((c) => state.domain === 'all' || c.domain === state.domain);
    const known = scope.filter((c) => marks[c.id]?.s === 'known').length;
    const learning = scope.filter((c) => marks[c.id]?.s === 'learning').length;
    fill(stats, h('span', { class: 'pill pill-success' }, `${known} known`), h('span', { class: 'pill pill-attention' }, `${learning} still learning`), h('span', { class: 'pill' }, `${scope.length - known - learning} new`));
  };

  const grade = (s) => {
    const c = state.deck[state.i];
    if (!c) return;
    store.setCard(slug, c.id, s);
    if (s === 'known') state.sessionKnown++; else state.sessionLearning++;
    state.i++; state.flipped = false; paint();
  };
  const flip = () => { state.flipped = !state.flipped; const card = stage.querySelector('.fc-card'); if (card) { card.classList.toggle('is-flipped', state.flipped); card.setAttribute('aria-pressed', String(state.flipped)); } stage.querySelector('[data-grade]')?.toggleAttribute('hidden', !state.flipped); };
  const go = (d) => { const n = state.i + d; if (n < 0 || n > state.deck.length) return; state.i = n; state.flipped = false; paint(); };

  function paint() {
    paintStats();
    const deck = state.deck;
    if (!all.length) { fill(stage, emptyState('No flashcards yet', 'Flashcards for this exam have not been published.')); return; }
    if (!deck.length) { fill(stage, emptyState('No cards match', 'Try a different skill area or filter.')); return; }
    if (state.i >= deck.length) {
      fill(stage, h('div', { class: 'card fc-done' }, icon('trophy', 'icon icon-lg'), h('h2', {}, 'Deck complete'),
        h('p', { class: 'muted' }, `This round: ${state.sessionKnown} known, ${state.sessionLearning} still learning.`),
        h('div', { class: 'row', style: { justifyContent: 'center' } },
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { filterSel.value = 'learning'; state.filter = 'learning'; build(); } }, 'Review still learning'),
          h('button', { type: 'button', class: 'btn', onclick: () => build() }, icon('refresh'), 'Restart deck'),
          h('a', { class: 'btn', href: `#/${slug}/quiz${state.domain !== 'all' ? `?domain=${state.domain}` : ''}` }, icon('quiz'), 'Take a quiz'))));
      return;
    }
    const c = deck[state.i];
    const mark = store.cards(slug)[c.id]?.s;
    const docs = Array.isArray(c.docs) ? c.docs : c.docs ? [c.docs] : [];
    const card = h('button', { type: 'button', class: `fc-card${state.flipped ? ' is-flipped' : ''}`, 'aria-pressed': String(state.flipped), 'aria-label': 'Flashcard. Select to flip.' },
      h('div', { class: 'fc-face fc-front' },
        h('div', { class: 'fc-label' }, h('span', {}, 'Question'), h('span', { class: 'pill' }, domainTitle(c.domain)), mark ? h('span', { class: `pill ${mark === 'known' ? 'pill-success' : 'pill-attention'}` }, mark === 'known' ? 'Known' : 'Learning') : null),
        h('div', { class: 'fc-text', html: inline(c.front) }),
        h('div', { class: 'fc-hint' }, 'Select the card or press Space to reveal the answer')),
      h('div', { class: 'fc-face fc-back' },
        h('div', { class: 'fc-label' }, 'Answer'),
        h('div', { class: 'fc-text', html: inline(c.back) }),
        docs.length ? h('div', { class: 'small' }, h('strong', {}, 'Official docs: '), docs.map((d) => extLink(d.url, d.title, { onclick: (e) => e.stopPropagation() }))) : null));
    card.addEventListener('click', (e) => { if (e.target.closest('a')) return; flip(); });
    fill(stage, 
      h('div', { class: 'fc-meta' }, h('span', {}, `Card ${state.i + 1} of ${deck.length}`), progressBar((100 * state.i) / deck.length, 'progress-accent')),
      h('div', { class: 'fc-stage' }, card),
      h('div', { class: 'fc-controls' },
        h('button', { type: 'button', class: 'btn', disabled: state.i === 0, onclick: () => go(-1) }, icon('arrowLeft'), 'Previous'),
        h('button', { type: 'button', class: 'btn', onclick: flip }, icon('refresh'), 'Flip'),
        h('span', { 'data-grade': '', hidden: !state.flipped, class: 'row' },
          h('button', { type: 'button', class: 'btn', onclick: () => grade('learning') }, icon('bulb'), 'Still learning'),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => grade('known') }, icon('check'), 'I know this')),
        h('button', { type: 'button', class: 'btn', onclick: () => go(1) }, 'Skip', icon('arrowRight'))),
      h('p', { class: 'kbd-help' }, h('kbd', {}, 'Space'), ' flip · ', h('kbd', {}, '←'), ' ', h('kbd', {}, '→'), ' previous / next · ', h('kbd', {}, 'K'), ' know it · ', h('kbd', {}, 'L'), ' still learning'));
  }

  domainSel.addEventListener('change', () => { state.domain = domainSel.value; build(); });
  filterSel.addEventListener('change', () => { state.filter = filterSel.value; build(); });
  shuffleBtn.addEventListener('click', () => { state.shuffled = !state.shuffled; shuffleBtn.setAttribute('aria-pressed', String(state.shuffled)); shuffleBtn.classList.toggle('is-active', state.shuffled); build(); });
  resetBtn.addEventListener('click', async () => {
    if (await confirmDialog({ title: 'Reset flashcard progress?', body: `This clears known / still learning marks for every ${exam.code} card in this browser.`, confirm: 'Reset', danger: true })) { store.resetCards(slug); build(); }
  });

  const onKey = (e) => {
    if (e.target.closest?.('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest?.('button:not(.fc-card), a')) return; e.preventDefault(); flip(); }
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key.toLowerCase() === 'k' && state.flipped) grade('known');
    else if (e.key.toLowerCase() === 'l' && state.flipped) grade('learning');
  };
  document.addEventListener('keydown', onKey);

  fill(main, examHeader(ctx, 'flashcards', { counts: { flashcards: all.length } }),
    h('div', { class: 'container section-sm' },
      h('div', { class: 'fc-toolbar' }, domainSel, filterSel, shuffleBtn, h('div', { class: 'spacer' }), stats, resetBtn),
      stage));
  build();
  return () => document.removeEventListener('keydown', onKey);
}
