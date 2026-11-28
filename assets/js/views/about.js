import { h, icon, setTitle, confirmDialog, toast, fill } from '../ui.js';
import { store } from '../store.js';

export async function aboutView(main, { catalog }) {
  setTitle('About');
  const exportBtn = h('button', { type: 'button', class: 'btn' }, icon('download'), 'Export my progress');
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([store.exportAll()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'github-cert-study-progress.json' });
    document.body.append(a); a.click(); a.remove();
  });
  const resetBtn = h('button', { type: 'button', class: 'btn btn-danger' }, icon('trash'), 'Reset all progress');
  resetBtn.addEventListener('click', async () => {
    if (await confirmDialog({ title: 'Reset all progress?', body: 'Clears chapters read, flashcard marks, quiz history and mock exam attempts for every exam in this browser.', confirm: 'Reset everything', danger: true })) { store.resetAll(); toast('Progress reset'); }
  });
  const sc = (k, d) => h('tr', {}, h('td', {}, ...k.map((x, i) => [i ? ' ' : '', h('kbd', {}, x)])), h('td', {}, d));

  fill(main, h('div', { class: 'container section', style: { maxWidth: '900px' } }, h('div', { class: 'prose' },
    h('h1', {}, 'About this study hub'),
    h('p', { class: 'muted' }, catalog.site?.description || ''),
    h('h2', {}, 'How the content is built'),
    h('ul', {},
      h('li', {}, h('strong', {}, 'Mapped to the official skills outline. '), 'Each exam’s skill areas, weights and objectives come from its Microsoft Learn study guide. Notes have one chapter per skill area.'),
      h('li', {}, h('strong', {}, 'Official GitHub documentation for every lesson. '), 'Every chapter ends with a clearly labeled Official docs box, and the hands-on “Try it” projects carry their own documentation links.'),
      h('li', {}, h('strong', {}, 'Links to the specific concept. '), 'We link the page for the feature being taught — workflow syntax, status checks, environments, secure use, push protection, custom agents — rather than a documentation home page. Lessons that span several features link several pages.'),
      h('li', {}, h('strong', {}, 'Every flashcard and question cites its source. '), 'Answers show an explanation plus the documentation page that proves it.'),
      h('li', {}, h('strong', {}, 'Original practice items. '), 'Questions are written from the documentation. They are not real exam questions and are not collected from exam takers.')),
    h('h2', {}, 'Mock exam formats and scoring'),
    h('p', {}, 'The exam simulation draws questions by skill-area weight and finishes with one case study, like the live exam. Seven formats are supported: multiple choice, multiple answer, Yes/No, drag-and-drop sequence, drag-and-drop match, drag-and-drop code completion and drop-down code completion. Multi-part items earn partial credit per correct part; multiple choice and sequence items are all-or-nothing. Scores are scaled to 1000 with 700 as the pass mark.'),
    h('h2', {}, 'Keyboard shortcuts'),
    h('div', { class: 'table-wrap' }, h('table', {}, h('tbody', {},
      sc(['Space'], 'Flashcards: flip the card'), sc(['←', '→'], 'Flashcards: previous / next card'), sc(['K'], 'Flashcards: I know this'), sc(['L'], 'Flashcards: still learning'),
      sc(['Enter'], 'Quizzes: check answer / next question'), sc(['Tab'], 'Drag and drop: move between values and targets; press Enter to pick and place')))),
    h('h2', {}, 'Privacy'),
    h('p', {}, 'There are no accounts, cookies, analytics or third-party requests. Your progress is stored only in this browser’s local storage.'),
    h('div', { class: 'row' }, exportBtn, resetBtn),
    h('h2', {}, 'Disclaimer'),
    h('p', {}, 'This is an independent study resource. Exam names, product names and trademarks belong to their respective owners. Exam content changes over time — always confirm the current skills measured in the official study guide before you book your exam.'))));
  return null;
}
