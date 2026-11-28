// Local progress store. Everything stays in this browser (localStorage); nothing is sent anywhere.
const KEY = 'ghcert:v1';
const ACTIVE = (slug) => `ghcert:v1:active:${slug}`;

function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function write(key, value) {
  try { if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota or disabled */ }
}

let db = read(KEY, {});
const persist = () => write(KEY, db);
const bucket = (slug) => {
  db.exams ??= {};
  const b = (db.exams[slug] ??= {});
  b.notesDone ??= {}; b.cards ??= {}; b.quiz ??= []; b.attempts ??= [];
  return b;
};

export const store = {
  theme() { try { return localStorage.getItem('ghcert:theme') || 'auto'; } catch { return 'auto'; } },
  setTheme(t) { try { if (t === 'auto') localStorage.removeItem('ghcert:theme'); else localStorage.setItem('ghcert:theme', t); } catch { /* ignore */ } },

  notesDone(slug) { return { ...bucket(slug).notesDone }; },
  setNoteDone(slug, id, done) { const b = bucket(slug); if (done) b.notesDone[id] = Date.now(); else delete b.notesDone[id]; persist(); },

  cards(slug) { return { ...bucket(slug).cards }; },
  setCard(slug, id, state) { bucket(slug).cards[id] = { s: state, t: Date.now() }; persist(); },
  resetCards(slug) { bucket(slug).cards = {}; persist(); },

  quizHistory(slug) { return [...bucket(slug).quiz]; },
  addQuiz(slug, result) { const b = bucket(slug); b.quiz.unshift(result); b.quiz = b.quiz.slice(0, 30); persist(); },

  attempts(slug) { return [...bucket(slug).attempts]; },
  attempt(slug, id) { return bucket(slug).attempts.find((a) => a.id === id) || null; },
  addAttempt(slug, attempt) { const b = bucket(slug); b.attempts.unshift(attempt); b.attempts = b.attempts.slice(0, 12); persist(); },
  clearAttempts(slug) { bucket(slug).attempts = []; persist(); },

  active(slug) { return read(ACTIVE(slug), null); },
  setActive(slug, state) { write(ACTIVE(slug), state); },

  summary(slug) {
    const b = bucket(slug);
    const best = b.attempts.reduce((m, a) => Math.max(m, a.score), -1);
    return {
      notesDone: Object.keys(b.notesDone).length,
      cardsKnown: Object.values(b.cards).filter((c) => c.s === 'known').length,
      quizzes: b.quiz.length,
      attempts: b.attempts.length,
      bestScore: best >= 0 ? best : null,
      lastScore: b.attempts[0]?.score ?? null,
    };
  },

  exportAll() { return JSON.stringify({ exported: new Date().toISOString(), data: db }, null, 2); },
  resetAll() {
    db = {}; persist();
    try { Object.keys(localStorage).filter((k) => k.startsWith('ghcert:v1:active:')).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
  },
};
