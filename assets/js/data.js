// Content loader. All paths are relative so the site works from any base path
// (GitHub Pages project sites like /<repo>/, user sites, Azure Static Web Apps, local server).
const cache = new Map();

function load(path, kind) {
  if (!cache.has(path)) {
    const p = fetch(path, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
      return kind === 'json' ? r.json() : r.text();
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path);
}
const json = (p) => load(p, 'json');
const text = (p) => load(p, 'text');

const SLUG = /^[a-z0-9-]+$/;
const base = (slug) => { if (!SLUG.test(slug)) throw new Error('Invalid exam'); return `content/${slug}`; };

export const data = {
  catalog: () => json('content/catalog.json'),
  exam: (slug) => json(`${base(slug)}/exam.json`),
  chapters: (slug) => json(`${base(slug)}/notes/chapters.json`).then((x) => x.chapters || []),
  chapterMd: (slug, file) => {
    if (!/^[\w.-]+\.md$/.test(file)) return Promise.reject(new Error('Invalid chapter file'));
    return text(`${base(slug)}/notes/${file}`);
  },
  flashcards: (slug) => json(`${base(slug)}/flashcards.json`).then((x) => x.cards || []),
  quiz: (slug) => json(`${base(slug)}/quiz.json`).then((x) => x.questions || []),
  mock: (slug) => json(`${base(slug)}/mock-exam.json`).then((x) => ({ questions: x.questions || [], caseStudies: x.caseStudies || [] })),
  resources: (slug) => json(`${base(slug)}/resources.json`),
};

export async function optional(promise, fallback) {
  try { return await promise; } catch { return fallback; }
}
