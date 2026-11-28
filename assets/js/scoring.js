// Pure scoring + exam assembly logic (no DOM). Covered by tests/scoring.test.mjs.
//
// Response shapes:
//   single / multiple : number[]            (original option indices)
//   yesno             : (boolean|null)[]    (one per statement)
//   sequence          : string[]            (items in the order the candidate placed them)
//   match             : (string|null)[]     (one value per target)
//   dragcode          : (string|null)[]     (one value per blank)
//   dropdown          : (number|null)[]     (selected option index per blank)

export const TYPES = ['single', 'multiple', 'yesno', 'sequence', 'match', 'dragcode', 'dropdown'];

export const TYPE_LABELS = {
  single: 'Multiple choice',
  multiple: 'Multiple answer',
  yesno: 'Yes / No',
  sequence: 'Drag and drop: sequence',
  match: 'Drag and drop: match',
  dragcode: 'Drag and drop: complete the code',
  dropdown: 'Complete the code',
};

export function maxPoints(q) {
  switch (q.type) {
    case 'single': case 'sequence': return 1;
    case 'multiple': return q.answer.length;
    case 'yesno': return q.statements.length;
    case 'match': return q.targets.length;
    case 'dragcode': case 'dropdown': return q.blanks.length;
    default: return 0;
  }
}

export function emptyResponse(q) {
  switch (q.type) {
    case 'single': case 'multiple': case 'sequence': return [];
    case 'yesno': return q.statements.map(() => null);
    case 'match': return q.targets.map(() => null);
    case 'dragcode': case 'dropdown': return q.blanks.map(() => null);
    default: return [];
  }
}

export function isAnswered(q, r) {
  if (!r) return false;
  switch (q.type) {
    case 'single': case 'multiple': case 'sequence': return Array.isArray(r) && r.length > 0;
    default: return Array.isArray(r) && r.some((v) => v !== null && v !== undefined);
  }
}

/** Fully answered = every part has a value (used to enable "Check answer"). */
export function isComplete(q, r) {
  if (!r) return false;
  switch (q.type) {
    case 'single': return r.length === 1;
    case 'multiple': return r.length === q.answer.length;
    case 'sequence': return r.length >= 1;
    default: return Array.isArray(r) && r.every((v) => v !== null && v !== undefined);
  }
}

export function score(q, r) {
  const possible = maxPoints(q);
  let earned = 0;
  if (r && isAnswered(q, r)) {
    switch (q.type) {
      case 'single':
        earned = r.length === 1 && r[0] === q.answer[0] ? 1 : 0; break;
      case 'multiple': {
        const picked = [...new Set(r)].slice(0, q.answer.length); // never more selections than required
        earned = picked.filter((i) => q.answer.includes(i)).length; break;
      }
      case 'yesno':
        earned = q.statements.filter((s, i) => r[i] === s.answer).length; break;
      case 'sequence':
        earned = r.length === q.items.length && r.every((v, i) => v === q.items[i]) ? 1 : 0; break;
      case 'match':
        earned = q.targets.filter((t, i) => r[i] === t.answer).length; break;
      case 'dragcode':
        earned = q.blanks.filter((b, i) => r[i] === b).length; break;
      case 'dropdown':
        earned = q.blanks.filter((b, i) => r[i] === b.answer).length; break;
      default: earned = 0;
    }
  }
  return { earned, possible, full: possible > 0 && earned === possible };
}

export const scaled = (earned, possible) => (possible > 0 ? Math.round((1000 * earned) / possible) : 0);

/* ---------------- randomness ---------------- */
export function rngFrom(seed) {
  // mulberry32 — deterministic when a seed is supplied (tests), Math.random otherwise
  if (seed == null) return Math.random;
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Display permutation for a question so option order differs per attempt. */
export function makePerm(q, rng = Math.random) {
  switch (q.type) {
    case 'single': case 'multiple': return { options: q.shuffle === false ? q.options.map((_, i) => i) : shuffle(q.options.map((_, i) => i), rng) };
    case 'sequence': return { pool: shuffle([...q.items, ...(q.distractors || [])], rng) };
    case 'match': case 'dragcode': return { values: shuffle([...new Set(q.values)], rng) };
    case 'dropdown': return { blanks: q.blanks.map((b) => (q.shuffle === false ? b.options.map((_, i) => i) : shuffle(b.options.map((_, i) => i), rng))) };
    default: return {};
  }
}

/** Allocate `total` questions across domains by weight (largest remainder). */
export function allocate(domains, total) {
  const sum = domains.reduce((s, d) => s + (d.weightMid || 1), 0) || 1;
  const rows = domains.map((d) => {
    const exact = (total * (d.weightMid || 1)) / sum;
    return { id: d.id, n: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let left = total - rows.reduce((s, r) => s + r.n, 0);
  [...rows].sort((a, b) => b.rem - a.rem).forEach((r) => { if (left > 0) { r.n++; left--; } });
  return Object.fromEntries(rows.map((r) => [r.id, r.n]));
}

/**
 * Build an exam simulation: questions drawn by skill-area weight + one case study at the end.
 * @returns {{ questionIds: string[], caseStudy: string|null }}
 */
export function drawSimulation(exam, bank, { total, rng = Math.random } = {}) {
  const want = total ?? exam.simulation?.questions ?? 50;
  const cases = bank.caseStudies || [];
  const cs = cases.length ? cases[Math.floor(rng() * cases.length)] : null;
  const csQs = cs ? bank.questions.filter((q) => q.caseStudy === cs.id) : [];
  const standalone = bank.questions.filter((q) => !q.caseStudy);
  const target = Math.min(standalone.length, Math.max(0, want - csQs.length));
  const quota = allocate(exam.domains, target);

  const chosen = [];
  const leftovers = [];
  for (const d of exam.domains) {
    const pool = shuffle(standalone.filter((q) => q.domain === d.id), rng);
    chosen.push(...pool.slice(0, quota[d.id] || 0));
    leftovers.push(...pool.slice(quota[d.id] || 0));
  }
  // domains with fewer questions than their quota: top up from the rest
  const others = shuffle([...leftovers, ...standalone.filter((q) => !exam.domains.some((d) => d.id === q.domain))], rng);
  while (chosen.length < target && others.length) chosen.push(others.shift());

  return { questionIds: [...shuffle(chosen, rng).map((q) => q.id), ...csQs.map((q) => q.id)], caseStudy: cs ? cs.id : null };
}

/** Every question in the bank: standalone (shuffled) then each case study block. */
export function drawFullBank(bank, { rng = Math.random } = {}) {
  const standalone = shuffle(bank.questions.filter((q) => !q.caseStudy), rng).map((q) => q.id);
  const caseIds = (bank.caseStudies || []).flatMap((c) => bank.questions.filter((q) => q.caseStudy === c.id).map((q) => q.id));
  return { questionIds: [...standalone, ...caseIds], caseStudy: null };
}

export function summarize(exam, questions, responses, passing = exam.passingScore ?? 700) {
  let earned = 0, possible = 0, fullyCorrect = 0, answered = 0;
  const byDomain = Object.fromEntries(exam.domains.map((d) => [d.id, { id: d.id, title: d.title, earned: 0, possible: 0, questions: 0 }]));
  const perQuestion = {};
  for (const q of questions) {
    const r = responses[q.id];
    const s = score(q, r);
    perQuestion[q.id] = { ...s, answered: isAnswered(q, r) };
    earned += s.earned; possible += s.possible;
    if (s.full) fullyCorrect++;
    if (isAnswered(q, r)) answered++;
    const bd = byDomain[q.domain];
    if (bd) { bd.earned += s.earned; bd.possible += s.possible; bd.questions++; }
  }
  const total = scaled(earned, possible);
  return {
    earned, possible, score: total, passed: total >= passing, fullyCorrect, answered, total: questions.length,
    byDomain: Object.values(byDomain).filter((d) => d.questions > 0).map((d) => ({ ...d, pct: d.possible ? Math.round((100 * d.earned) / d.possible) : 0 })),
    perQuestion,
  };
}
