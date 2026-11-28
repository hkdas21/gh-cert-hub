// Safe, dependency-free Markdown renderer for study notes (GitHub-flavoured subset).
// All text is HTML-escaped first; only https/http/relative/#anchor links are emitted.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export function slugify(s) {
  return String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/[`*_~[\]()]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-');
}

function safeUrl(u) {
  const url = u.replace(/&amp;/g, '&').trim();
  if (/^(https?:)?\/\//i.test(url) || /^#/.test(url) || /^\.{0,2}\/?[\w./#?=&-]*$/.test(url)) {
    if (/^\s*(javascript|data|vbscript):/i.test(url)) return null;
    return url;
  }
  return null;
}

function linkHtml(text, url) {
  const safe = safeUrl(url);
  if (!safe) return text;
  const external = /^https?:\/\//i.test(safe);
  const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
  return `<a href="${escapeHtml(safe)}"${attrs}>${text}</a>`;
}

/** Inline Markdown → HTML (escaped). */
export function inline(src) {
  if (src == null) return '';
  const tokens = [];
  const stash = (html) => { tokens.push(html); return `\u0000${tokens.length - 1}\u0000`; };
  let s = String(src);
  // code spans first (content is literal)
  s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, _t, c) => stash(`<code>${escapeHtml(c.trim() === '' ? c : c.replace(/^ (.*) $/, '$1'))}</code>`));
  s = escapeHtml(s);
  // links [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, t, u) => stash(linkHtml(emph(t), u)));
  // autolinks <https://...>
  s = s.replace(/&lt;(https?:\/\/[^\s&]+(?:&amp;[^\s&]+)*)&gt;/g, (_, u) => stash(linkHtml(u, u)));
  s = emph(s);
  s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => tokens[Number(n)]);
  // restore nested placeholders (links containing code)
  s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => tokens[Number(n)]);
  return s;
}

function emph(s) {
  return s
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/__(?=\S)([\s\S]*?\S)__(?!\w)/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?=[^\s*])([^*]*?[^\s*])\*(?![*\w])/g, '$1<em>$2</em>')
    .replace(/(^|[^\w\u0000])_(?=[^\s_])([^_]*?[^\s_])_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');
}

/* ---------------- Syntax highlighting (light, line based) ---------------- */
const KW = /\b(true|false|null|yes|no|on|off|if|then|else|fi|for|in|do|done|echo|export|const|let|var|function|return|await|async|import|from)\b/g;

function hlExpr(escaped) {
  return escaped.replace(/\$\{\{[\s\S]*?\}\}/g, (m) => `<span class="tok-expr">${m}</span>`);
}

function hlYamlLine(line) {
  // comment detection outside quotes
  let inS = false, inD = false, cut = -1;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (c === '#' && !inS && !inD && (i === 0 || /\s/.test(line[i - 1]))) { cut = i; break; }
  }
  const code = cut >= 0 ? line.slice(0, cut) : line;
  const comment = cut >= 0 ? line.slice(cut) : '';
  let out;
  const m = code.match(/^(\s*(?:-\s+)?)([^\s:#][^:#]*?|"[^"]*"|'[^']*')(:)(\s.*|$)/);
  if (m && !/^\s*-\s*$/.test(m[1] + m[2])) {
    out = escapeHtml(m[1]) + `<span class="tok-key">${escapeHtml(m[2])}</span><span class="tok-punc">:</span>` + hlValue(m[4]);
  } else {
    out = hlValue(code);
  }
  return out + (comment ? `<span class="tok-com">${escapeHtml(comment)}</span>` : '');
}

function hlValue(v) {
  if (!v) return '';
  let s = escapeHtml(v);
  s = s.replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="tok-str">$1</span>');
  s = hlExpr(s);
  s = s.replace(/(^|[\s[,])(\d+(?:\.\d+)?)(?=[\s\],]|$)/g, '$1<span class="tok-num">$2</span>');
  s = s.replace(/(^|[\s[,])(true|false|null)(?=[\s\],]|$)/g, '$1<span class="tok-kw">$2</span>');
  return s;
}

function hlJsonLine(line) {
  let s = escapeHtml(line);
  s = s.replace(/(&quot;(?:[^&]|&(?!quot;))*?&quot;)(\s*:)/g, '<span class="tok-key">$1</span>$2');
  s = s.replace(/(:\s*|\[\s*|,\s*)(&quot;(?:[^&]|&(?!quot;))*?&quot;)/g, '$1<span class="tok-str">$2</span>');
  s = s.replace(/(:\s*|\[\s*|,\s*)(-?\d+(?:\.\d+)?|true|false|null)\b/g, '$1<span class="tok-num">$2</span>');
  return s;
}

function hlShellLine(line) {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) return `<span class="tok-com">${escapeHtml(line)}</span>`;
  let s = escapeHtml(line);
  s = s.replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="tok-str">$1</span>');
  s = hlExpr(s);
  s = s.replace(/(\$[A-Z_][A-Z0-9_]*|\$\{[A-Z_][A-Z0-9_]*\})/g, '<span class="tok-var">$1</span>');
  s = s.replace(/(^|\s)(--?[a-zA-Z][\w-]*)/g, '$1<span class="tok-key">$2</span>');
  return s;
}

export function highlight(code, lang = '') {
  const l = (lang || '').toLowerCase();
  const lines = String(code).split('\n');
  if (['yaml', 'yml'].includes(l)) return lines.map(hlYamlLine).join('\n');
  if (['json', 'jsonc'].includes(l)) return lines.map(hlJsonLine).join('\n');
  if (['bash', 'sh', 'shell', 'console', 'zsh', 'powershell', 'pwsh', 'cli'].includes(l)) return lines.map(hlShellLine).join('\n');
  if (['js', 'javascript', 'ts', 'typescript'].includes(l)) {
    return lines.map((ln) => {
      const i = ln.indexOf('//');
      const body = i >= 0 ? ln.slice(0, i) : ln;
      let s = escapeHtml(body).replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;|`[^`]*`)/g, '<span class="tok-str">$1</span>').replace(KW, '<span class="tok-kw">$1</span>');
      return s + (i >= 0 ? `<span class="tok-com">${escapeHtml(ln.slice(i))}</span>` : '');
    }).join('\n');
  }
  if (['md', 'markdown'].includes(l)) {
    return lines.map((ln) => /^\s*#/.test(ln) ? `<span class="tok-key">${escapeHtml(ln)}</span>` : /^---\s*$/.test(ln) ? `<span class="tok-punc">${escapeHtml(ln)}</span>` : escapeHtml(ln)).join('\n');
  }
  return escapeHtml(code);
}

export function codeBlockHtml(code, lang) {
  const label = lang ? escapeHtml(lang) : 'text';
  return `<div class="code-block"><div class="code-head"><span>${label}</span><button type="button" class="btn btn-ghost btn-sm copy-btn" data-copy>Copy</button></div><pre><code>${highlight(code, lang)}</code></pre></div>`;
}

/* ---------------- Block parser ---------------- */
const RE_FENCE = /^(\s*)(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
const RE_HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const RE_LIST = /^(\s*)([-*+]|\d{1,3}[.)])\s+(.*)$/;
const RE_HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const RE_TABLE_SEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;

function splitRow(row) {
  let s = row.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = []; let cur = ''; let inCode = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
    if (c === '`') inCode = !inCode;
    if (c === '|' && !inCode) { cells.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

function isBlockStart(line, next) {
  return RE_FENCE.test(line) || RE_HEADING.test(line) || RE_HR.test(line) || /^\s*>/.test(line) || RE_LIST.test(line)
    || (line.includes('|') && next !== undefined && RE_TABLE_SEP.test(next) && next.includes('-'));
}

export function renderMarkdown(src, opts = {}) {
  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  const headings = [];
  const usedIds = new Set();
  const html = parseBlocks(lines, { headings, usedIds, skipFirstH1: opts.skipFirstH1 !== false });
  return { html, headings };
}

function parseBlocks(lines, ctx) {
  let out = '';
  let i = 0;
  let first = true;
  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*$/.test(line)) { i++; continue; }

    let m = line.match(RE_FENCE);
    if (m) {
      const fence = m[2]; const lang = m[3]; const indent = m[1].length; const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence)) {
        buf.push(lines[i].slice(Math.min(indent, lines[i].length - lines[i].trimStart().length)));
        i++;
      }
      i++;
      out += codeBlockHtml(buf.join('\n'), lang);
      first = false; continue;
    }

    m = line.match(RE_HEADING);
    if (m) {
      const level = m[1].length;
      i++;
      if (level === 1 && first && ctx.skipFirstH1) { first = false; continue; }
      const text = inline(m[2]);
      let id = slugify(m[2]) || `section-${i}`;
      while (ctx.usedIds.has(id)) id += '-1';
      ctx.usedIds.add(id);
      if (level === 2 || level === 3) ctx.headings.push({ level, id, text: m[2].replace(/[`*_]/g, '') });
      out += `<h${level} id="${id}">${text}</h${level}>`;
      first = false; continue;
    }

    if (RE_HR.test(line) && !RE_LIST.test(line)) { out += '<hr>'; i++; first = false; continue; }

    if (line.includes('|') && i + 1 < lines.length && RE_TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const header = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /^-+:$/.test(c) ? 'right' : ''));
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && !/^\s*$/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      const cls = (k) => (aligns[k] ? ` class="align-${aligns[k]}"` : '');
      out += '<table><thead><tr>' + header.map((c, k) => `<th${cls(k)}>${inline(c)}</th>`).join('') + '</tr></thead><tbody>'
        + rows.map((r) => '<tr>' + header.map((_, k) => `<td${cls(k)}>${inline(r[k] ?? '')}</td>`).join('') + '</tr>').join('')
        + '</tbody></table>';
      first = false; continue;
    }

    if (/^\s*>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
      out += renderQuote(buf, ctx);
      first = false; continue;
    }

    if (RE_LIST.test(line)) {
      const r = parseList(lines, i, ctx);
      out += r.html; i = r.next; first = false; continue;
    }

    // paragraph
    const buf = [line.trim()];
    i++;
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStart(lines[i], lines[i + 1])) { buf.push(lines[i].trim()); i++; }
    out += `<p>${buf.map((b) => inline(b.replace(/\s{2,}$/, ''))).join(' ')}</p>`;
    first = false;
  }
  return out;
}

function renderQuote(buf, ctx) {
  let kind = null; let title = '';
  const firstLine = buf[0] || '';
  let m = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i);
  if (m) { kind = m[1].toLowerCase(); title = m[1][0] + m[1].slice(1).toLowerCase(); buf = buf.slice(1); }
  else {
    m = firstLine.match(/^\*\*(Note|Tip|Important|Warning|Caution|Trap|Exam trap|Remember|Key point)s?:?\*\*:?\s*/i);
    if (m) {
      const k = m[1].toLowerCase();
      kind = k.includes('trap') ? 'trap' : ['remember', 'key point'].includes(k) ? 'tip' : k;
      title = m[1];
      buf = [firstLine.slice(m[0].length), ...buf.slice(1)];
    }
  }
  const inner = parseBlocks(buf, { ...ctx, skipFirstH1: false, headings: [] });
  if (!kind) return `<blockquote>${inner}</blockquote>`;
  return `<div class="callout callout-${kind}" role="note"><div class="callout-title">${escapeHtml(title)}</div>${inner}</div>`;
}

function parseList(lines, start, ctx) {
  const items = [];
  let i = start;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*$/.test(l)) {
      const nx = lines[i + 1];
      if (nx !== undefined && (RE_LIST.test(nx) || (/^\s{2,}\S/.test(nx) && items.length))) { i++; continue; }
      break;
    }
    const m = l.match(RE_LIST);
    if (m) {
      const ordered = /\d/.test(m[2]);
      items.push({ indent: m[1].replace(/\t/g, '    ').length, ordered, start: ordered ? parseInt(m[2], 10) : 1, text: m[3], extra: [] });
      i++; continue;
    }
    if (items.length && /^\s+\S/.test(l)) {
      const fm = l.match(RE_FENCE);
      if (fm) {
        const fence = fm[2]; const lang = fm[3]; const ind = fm[1].length; const buf = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith(fence)) {
          const raw = lines[i];
          const lead = raw.length - raw.trimStart().length;
          buf.push(raw.slice(Math.min(ind, lead)));
          i++;
        }
        i++;
        items[items.length - 1].extra.push(codeBlockHtml(buf.join('\n'), lang));
        continue;
      }
      const last = items[items.length - 1];
      if (last.extra.length) last.extra.push(`<p>${inline(l.trim())}</p>`); else last.text += ' ' + l.trim();
      i++; continue;
    }
    if (items.length && !isBlockStart(l, lines[i + 1]) && !/^\s*$/.test(lines[i - 1] || '')) {
      // lazy continuation
      items[items.length - 1].text += ' ' + l.trim();
      i++; continue;
    }
    break;
  }
  let idx = 0;
  const build = (level) => {
    const head = items[idx];
    let out = head.ordered ? `<ol${head.start > 1 ? ` start="${head.start}"` : ''}>` : '<ul>';
    while (idx < items.length && items[idx].indent >= level) {
      const it = items[idx]; idx++;
      const task = it.text.match(/^\[( |x|X)\]\s+(.*)$/);
      const body = task ? `<input type="checkbox" disabled${task[1] !== ' ' ? ' checked' : ''}> ${inline(task[2])}` : inline(it.text);
      out += `<li>${body}${it.extra.join('')}`;
      if (idx < items.length && items[idx].indent > it.indent) out += build(items[idx].indent);
      out += '</li>';
    }
    return out + (head.ordered ? '</ol>' : '</ul>');
  };
  let html = '';
  while (idx < items.length) html += build(items[idx].indent);
  return { html, next: i };
}

/** Strip Markdown to plain text (for previews). */
export function plain(src) {
  return String(src || '').replace(/```[\s\S]*?```/g, ' ').replace(/`([^`]*)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_#>]/g, '').replace(/\s+/g, ' ').trim();
}
