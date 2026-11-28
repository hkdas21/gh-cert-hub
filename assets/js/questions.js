// Interactive question renderer (shared by quizzes and the mock exam) + answer review renderer.
import { h, icon, extLink, fill } from './ui.js';
import { renderMarkdown, inline, highlight, escapeHtml, codeBlockHtml } from './md.js';
import { TYPE_LABELS, isComplete, score } from './scoring.js';

const LETTERS = 'ABCDEFGHIJ';
const picked = new Map(); // click-to-place selection per question id (keyboard/touch alternative to drag and drop)

function md(src) { return h('div', { class: 'prose', html: renderMarkdown(src, { skipFirstH1: false }).html }); }
function inl(src, tag = 'span', cls) { return h(tag, { class: cls, html: inline(src) }); }

export function typeLabel(q) { return TYPE_LABELS[q.type] || q.type; }

export function stemEl(q) {
  const wrap = h('div', { class: 'q-stem' }, md(q.stem));
  if (q.exhibit?.code && !['dragcode', 'dropdown'].includes(q.type)) {
    wrap.append(h('div', { html: codeBlockHtml(q.exhibit.code, q.exhibit.lang || '') }));
  }
  return wrap;
}

const INSTRUCTIONS = {
  multiple: (q) => /choose|select/i.test(q.stem.slice(-80)) ? null : `Each correct answer presents part of the solution. Choose ${q.answer.length}.`,
  yesno: () => 'For each of the following statements, select Yes if the statement is true. Otherwise, select No. NOTE: Each correct selection is worth one point.',
  sequence: () => 'To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.',
  match: (q) => /may be used/i.test(q.stem) ? 'Drag values to targets, or select a value and then a target.' : `To answer, drag the appropriate values to the correct targets (or select a value, then select a target). Each value may be used ${reusable(q) ? 'once, more than once,' : 'once'} or not at all. NOTE: Each correct match is worth one point.`,
  dragcode: (q) => /may be used/i.test(q.stem) ? 'Drag values to the blanks in the code, or select a value and then a blank.' : `To answer, drag the appropriate values to the correct targets in the code (or select a value, then select a blank). Each value may be used ${reusable(q) ? 'once, more than once,' : 'once'} or not at all. NOTE: Each correct selection is worth one point.`,
  dropdown: () => 'To answer, select the appropriate options in the answer area. NOTE: Each correct selection is worth one point.',
};

/** A value can be placed in several targets when the author says so or when answers repeat. */
function reusable(q) {
  if (q.reuse === true) return true;
  const answers = q.type === 'match' ? q.targets.map((t) => t.answer) : q.type === 'dragcode' ? q.blanks : [];
  return new Set(answers).size < answers.length;
}

/**
 * Render the answer area for a question.
 * @param {object} q question
 * @param {*} response current response
 * @param {object} perm display permutation
 * @param {(r:any)=>void} onChange called with the new response
 * @param {{locked?: boolean}} opts
 */
export function inputEl(q, response, perm = {}, onChange = () => {}, opts = {}) {
  const locked = !!opts.locked;
  const wrap = h('div', { class: 'q-input' });
  const ins = INSTRUCTIONS[q.type]?.(q);
  if (ins) wrap.append(h('p', { class: 'q-instructions' }, ins));
  const r = response;
  switch (q.type) {
    case 'single':
    case 'multiple': wrap.append(choiceEl(q, r || [], perm, onChange, locked)); break;
    case 'yesno': wrap.append(yesNoEl(q, r || q.statements.map(() => null), onChange, locked)); break;
    case 'sequence': wrap.append(sequenceEl(q, r || [], perm, onChange, locked)); break;
    case 'match': wrap.append(matchEl(q, r || q.targets.map(() => null), perm, onChange, locked)); break;
    case 'dragcode': wrap.append(dragCodeEl(q, r || q.blanks.map(() => null), perm, onChange, locked)); break;
    case 'dropdown': wrap.append(dropdownEl(q, r || q.blanks.map(() => null), perm, onChange, locked)); break;
    default: wrap.append(h('p', {}, `Unsupported question type: ${q.type}`));
  }
  return wrap;
}

function choiceEl(q, r, perm, onChange, locked) {
  const order = perm.options || q.options.map((_, i) => i);
  const multi = q.type === 'multiple';
  const limit = multi ? q.answer.length : 1;
  const list = h('div', { class: 'q-options', role: multi ? 'group' : 'radiogroup', 'aria-label': 'Answer choices' });
  order.forEach((oi, pos) => {
    const checked = r.includes(oi);
    const disabled = locked || (multi && !checked && r.length >= limit);
    const id = `q-${q.id}-o${oi}`;
    const input = h('input', { type: multi ? 'checkbox' : 'radio', name: `q-${q.id}`, id, checked, disabled, 'data-key': id });
    input.addEventListener('change', () => {
      if (!multi) onChange([oi]);
      else onChange(input.checked ? [...r, oi] : r.filter((x) => x !== oi));
    });
    list.append(h('label', { class: `q-option${checked ? ' is-selected' : ''}${disabled && !locked ? ' is-disabled' : ''}`, for: id },
      input, h('span', { class: 'q-letter' }, `${LETTERS[pos]}.`), inl(q.options[oi], 'span', 'q-option-text')));
  });
  return list;
}

function yesNoEl(q, r, onChange, locked) {
  const rows = q.statements.map((s, i) => {
    const cell = (val, label) => {
      const id = `q-${q.id}-s${i}-${label}`;
      const input = h('input', { type: 'radio', name: `q-${q.id}-s${i}`, id, checked: r[i] === val, disabled: locked, 'data-key': id });
      input.addEventListener('change', () => { const n = [...r]; n[i] = val; onChange(n); });
      return h('td', {}, h('label', { for: id, class: r[i] === val ? 'is-selected' : '' }, input, label));
    };
    return h('tr', {}, h('td', {}, inl(s.text)), cell(true, 'Yes'), cell(false, 'No'));
  });
  return h('div', { class: 'table-wrap' }, h('table', { class: 'q-yesno' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Statements'), h('th', {}, 'Yes'), h('th', {}, 'No'))), h('tbody', {}, rows)));
}

/* ---------- drag and drop plumbing ---------- */
function draggable(el, payload, enabled) {
  if (!enabled) return el;
  el.setAttribute('draggable', 'true');
  el.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
    el.classList.add('is-dragging');
  });
  el.addEventListener('dragend', () => el.classList.remove('is-dragging'));
  return el;
}
function dropzone(el, qid, onDrop, enabled) {
  if (!enabled) return el;
  el.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; el.classList.add('is-over'); });
  el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove('is-over'); });
  el.addEventListener('drop', (e) => {
    e.preventDefault(); e.stopPropagation(); el.classList.remove('is-over');
    let p; try { p = JSON.parse(e.dataTransfer.getData('text/plain')); } catch { return; }
    if (p && p.qid === qid) onDrop(p);
  });
  return el;
}

function sequenceEl(q, r, perm, onChange, locked) {
  const pool = (perm.pool || [...q.items, ...(q.distractors || [])]).filter((v) => !r.includes(v));
  const poolBox = dropzone(h('div', { class: 'dnd-pool', 'aria-label': 'Actions' }), q.id, (p) => {
    if (p.from === 'answer') onChange(r.filter((v) => v !== p.value));
  }, !locked);
  if (!pool.length) poolBox.append(h('span', { class: 'muted small' }, 'All actions placed.'));
  pool.forEach((v, i) => {
    const chip = h('button', { type: 'button', class: 'chip', disabled: locked, 'data-key': `pool-${q.id}-${v}`, 'aria-label': `Add to answer: ${v}` },
      icon('grip', 'icon grip'), inl(v));
    chip.addEventListener('click', () => onChange([...r, v]));
    poolBox.append(draggable(chip, { qid: q.id, value: v, from: 'pool' }, !locked));
  });

  const list = h('ol', {});
  if (!r.length) list.append(h('li', { class: 'empty' }, 'Drag actions here, or select an action to add it.'));
  r.forEach((v, i) => {
    const move = (d) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
    const li = h('li', {},
      h('span', { class: 'seq-n' }, `${i + 1}.`), inl(v, 'span', 'txt'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm btn-icon', title: 'Move up', 'aria-label': `Move up: ${v}`, disabled: locked || i === 0, 'data-key': `up-${q.id}-${v}`, onclick: () => move(-1) }, icon('arrowUp')),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm btn-icon', title: 'Move down', 'aria-label': `Move down: ${v}`, disabled: locked || i === r.length - 1, 'data-key': `down-${q.id}-${v}`, onclick: () => move(1) }, icon('arrowDown')),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm btn-icon', title: 'Remove', 'aria-label': `Remove: ${v}`, disabled: locked, 'data-key': `rm-${q.id}-${v}`, onclick: () => onChange(r.filter((x) => x !== v)) }, icon('x')));
    draggable(li, { qid: q.id, value: v, from: 'answer' }, !locked);
    dropzone(li, q.id, (p) => {
      const n = r.filter((x) => x !== p.value);
      const at = n.indexOf(v);
      n.splice(at < 0 ? n.length : at, 0, p.value);
      onChange(n);
    }, !locked);
    list.append(li);
  });
  const answer = dropzone(h('div', { class: 'dnd-answer' }, list), q.id, (p) => {
    onChange([...r.filter((x) => x !== p.value), p.value]);
  }, !locked);
  return h('div', { class: 'dnd' }, h('div', {}, h('h4', {}, 'Actions'), poolBox), h('div', {}, h('h4', {}, 'Answer area'), answer));
}

function valuesPool(q, r, perm, onChange, locked, rerender) {
  const used = reusable(q) ? new Set() : new Set(r.filter(Boolean));
  const values = (perm.values || [...new Set(q.values)]).filter((v) => !used.has(v));
  const sel = picked.get(q.id);
  const pool = dropzone(h('div', { class: 'dnd-pool', 'aria-label': 'Values' }), q.id, (p) => {
    if (typeof p.slot === 'number') { const n = [...r]; n[p.slot] = null; onChange(n); }
  }, !locked);
  if (!values.length) pool.append(h('span', { class: 'muted small' }, 'All values placed.'));
  values.forEach((v) => {
    const chip = h('button', { type: 'button', class: `chip${sel === v ? ' is-picked' : ''}`, disabled: locked, 'aria-pressed': String(sel === v), 'data-key': `val-${q.id}-${v}` },
      icon('grip', 'icon grip'), inl(v));
    chip.addEventListener('click', () => { picked.set(q.id, sel === v ? null : v); rerender(); });
    pool.append(draggable(chip, { qid: q.id, value: v }, !locked));
  });
  return pool;
}

function slotEl(q, r, i, onChange, locked, rerender, inlineSlot = false) {
  const val = r[i];
  const sel = picked.get(q.id);
  const place = (v, fromSlot) => {
    const n = [...r];
    if (typeof fromSlot === 'number') n[fromSlot] = val ?? null; // swap when dragging between slots
    else if (!reusable(q)) { const prev = n.indexOf(v); if (prev >= 0 && prev !== i) n[prev] = null; }
    n[i] = v;
    picked.set(q.id, null);
    onChange(n);
  };
  const label = inlineSlot ? `Blank ${i + 1}` : `Target ${i + 1}`;
  const slot = h('button', {
    type: 'button', class: `slot${inlineSlot ? ' slot-inline' : ''}${val ? ' is-filled' : ''}${!val && sel ? ' is-ready' : ''}`,
    disabled: locked, 'data-key': `slot-${q.id}-${i}`,
    'aria-label': val ? `${label}: ${val}. Select to remove.` : sel ? `${label}: place ${sel}` : `${label}: empty`,
  }, val ? [inl(val, 'span', 'slot-val'), icon('x')] : h('span', { class: 'slot-val' }, inlineSlot ? `[ ${i + 1} ]` : (sel ? 'Select to place' : 'Drop value here')));
  slot.addEventListener('click', () => {
    if (sel) place(sel);
    else if (val) { const n = [...r]; n[i] = null; onChange(n); }
  });
  if (val) draggable(slot, { qid: q.id, value: val, slot: i }, !locked);
  dropzone(slot, q.id, (p) => place(p.value, p.slot), !locked);
  return slot;
}

function matchEl(q, r, perm, onChange, locked) {
  const host = h('div', {});
  const draw = () => {
    fill(host, h('div', { class: 'dnd' },
      h('div', {}, h('h4', {}, 'Values'), valuesPool(q, r, perm, onChange, locked, draw)),
      h('div', {}, h('h4', {}, 'Answer area'), h('div', { class: 'dnd-answer' },
        ...q.targets.map((t, i) => h('div', { class: 'match-row' }, inl(t.text, 'div'), slotEl(q, r, i, onChange, locked, draw)))))));
  };
  draw();
  return host;
}

function codeWithBlanks(code, lang, renderBlank) {
  const pre = h('pre', {});
  const codeEl = h('code', {});
  const parts = String(code).split(/\[\[(\d+)\]\]/);
  parts.forEach((part, k) => {
    if (k % 2 === 0) { if (part) codeEl.append(h('span', { html: highlight(part, lang) })); }
    else codeEl.append(renderBlank(Number(part) - 1));
  });
  pre.append(codeEl);
  return h('div', { class: 'code-block code-interactive' }, h('div', { class: 'code-head' }, h('span', {}, lang || 'code')), pre);
}

function dragCodeEl(q, r, perm, onChange, locked) {
  const host = h('div', {});
  const draw = () => {
    fill(host, h('div', { class: 'dnd' },
      h('div', {}, h('h4', {}, 'Values'), valuesPool(q, r, perm, onChange, locked, draw)),
      h('div', {}, h('h4', {}, 'Answer area'), codeWithBlanks(q.exhibit.code, q.exhibit.lang, (i) => slotEl(q, r, i, onChange, locked, draw, true)))));
  };
  draw();
  return host;
}

function dropdownEl(q, r, perm, onChange, locked) {
  return h('div', {}, h('h4', { class: 'eyebrow' }, 'Answer area'), codeWithBlanks(q.exhibit.code, q.exhibit.lang, (i) => {
    const b = q.blanks[i];
    if (!b) return h('span', {}, '[?]');
    const sel = h('select', { 'aria-label': `Blank ${i + 1}`, disabled: locked, 'data-key': `dd-${q.id}-${i}` },
      h('option', { value: '' }, `Select…`), ...(perm.blanks?.[i] || b.options.map((_, k) => k)).map((k) => h('option', { value: String(k), selected: r[i] === k }, b.options[k])));
    sel.addEventListener('change', () => { const n = [...r]; n[i] = sel.value === '' ? null : Number(sel.value); onChange(n); });
    return sel;
  }));
}

/* ---------------- Review (after answering / after submit) ---------------- */
const mark = (ok) => icon(ok ? 'checkCircle' : 'xCircle', 'icon mark');

export function reviewEl(q, r, perm = {}) {
  const wrap = h('div', { class: 'q-review' });
  switch (q.type) {
    case 'single':
    case 'multiple': {
      const order = perm.options || q.options.map((_, i) => i);
      const chosen = r || [];
      wrap.append(h('div', { class: 'rv-options' }, order.map((oi, pos) => {
        const correct = q.answer.includes(oi);
        const mine = chosen.includes(oi);
        const cls = correct ? 'is-correct' : mine ? 'is-wrong' : '';
        const tag = correct && mine ? 'Your answer · Correct' : correct ? 'Correct answer' : mine ? 'Your answer' : '';
        return h('div', { class: `rv-option ${cls}` }, (correct || mine) ? mark(correct) : h('span', { class: 'mark' }),
          h('strong', {}, `${LETTERS[pos]}.`), inl(q.options[oi], 'span', 'q-option-text'), tag ? h('span', { class: 'tag' }, tag) : null);
      })));
      break;
    }
    case 'yesno': {
      const yn = (v) => (v === true ? 'Yes' : v === false ? 'No' : '—');
      wrap.append(h('div', { class: 'table-wrap' }, h('table', { class: 'rv-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Statement'), h('th', {}, 'Your answer'), h('th', {}, 'Correct answer'))),
        h('tbody', {}, q.statements.map((s, i) => {
          const mine = r?.[i] ?? null;
          return h('tr', {}, h('td', {}, inl(s.text)), h('td', { class: mine === s.answer ? 'ok' : 'bad' }, yn(mine)), h('td', {}, yn(s.answer)));
        })))));
      break;
    }
    case 'sequence': {
      const mine = r || [];
      wrap.append(h('div', { class: 'rv-cols' },
        h('div', {}, h('h4', { class: 'eyebrow' }, 'Your order'), mine.length ? h('ol', {}, mine.map((v, i) => h('li', { class: q.items[i] === v ? '' : 'bad', html: inline(v) }))) : h('p', { class: 'muted small' }, 'Not answered')),
        h('div', {}, h('h4', { class: 'eyebrow' }, 'Correct order'), h('ol', {}, q.items.map((v) => h('li', { html: inline(v) }))))));
      break;
    }
    case 'match': {
      wrap.append(h('div', { class: 'table-wrap' }, h('table', { class: 'rv-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Target'), h('th', {}, 'Your answer'), h('th', {}, 'Correct answer'))),
        h('tbody', {}, q.targets.map((t, i) => {
          const mine = r?.[i] ?? null;
          return h('tr', {}, h('td', {}, inl(t.text)), h('td', { class: mine === t.answer ? 'ok' : 'bad', html: mine ? inline(mine) : '—' }), h('td', { html: inline(t.answer) }));
        })))));
      break;
    }
    case 'dragcode':
    case 'dropdown': {
      const correctText = (i) => (q.type === 'dragcode' ? q.blanks[i] : q.blanks[i]?.options[q.blanks[i].answer]);
      const mineText = (i) => {
        const v = r?.[i];
        if (v == null) return null;
        return q.type === 'dragcode' ? v : q.blanks[i]?.options[v];
      };
      const filled = String(q.exhibit.code).replace(/\[\[(\d+)\]\]/g, (_, n) => correctText(Number(n) - 1) ?? '');
      wrap.append(h('div', { html: codeBlockHtml(filled, q.exhibit.lang || '') }));
      wrap.append(h('div', { class: 'table-wrap' }, h('table', { class: 'rv-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Blank'), h('th', {}, 'Your answer'), h('th', {}, 'Correct answer'))),
        h('tbody', {}, q.blanks.map((_, i) => {
          const mine = mineText(i);
          const ok = mine != null && mine === correctText(i);
          return h('tr', {}, h('td', {}, String(i + 1)), h('td', { class: ok ? 'ok' : 'bad' }, mine != null ? h('code', {}, mine) : '—'), h('td', {}, h('code', {}, correctText(i) ?? '')));
        })))));
      break;
    }
    default: break;
  }
  return wrap;
}

export function explanationEl(q) {
  const box = h('div', { class: 'explain' }, h('div', { class: 'prose' }, h('strong', {}, 'Explanation. '), h('span', { html: inline(q.explanation || '') })));
  const docs = Array.isArray(q.docs) ? q.docs : q.docs ? [q.docs] : [];
  if (docs.length) {
    box.append(h('div', { class: 'explain-docs' }, h('strong', {}, icon('docs'), 'Official docs:'), docs.map((d) => extLink(d.url, d.title))));
  }
  return box;
}

export function feedbackEl(q, r) {
  const s = score(q, r);
  const kind = s.full ? 'ok' : s.earned > 0 ? 'partial' : 'bad';
  const text = s.full ? 'Correct' : s.earned > 0 ? `Partially correct — ${s.earned} of ${s.possible} points` : 'Incorrect';
  return h('div', { class: `feedback ${kind}`, role: 'status' }, icon(s.full ? 'checkCircle' : 'xCircle', 'icon icon-lg'), text);
}

export { isComplete };

/** Re-render helper that keeps keyboard focus on the same logical control. */
export function rerenderKeepingFocus(container, build) {
  const key = document.activeElement?.getAttribute?.('data-key');
  const scrollY = window.scrollY;
  build();
  if (key) {
    const el = container.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }
  window.scrollTo({ top: scrollY });
}

export { escapeHtml };
