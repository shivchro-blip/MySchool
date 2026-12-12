// Compare word multisets: Markdown source (excluding mermaid + manual TOC) vs extracted text of the PDF / DOCX.
// Usage: node qa_words.js <md> <text-file> [label]
const fs = require('fs');
const { marked } = require('marked');
const [, , MD, TXT, LABEL] = process.argv;
const toks = marked.lexer(fs.readFileSync(MD, 'utf8'));
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
let out = [];
function inl(ts) { for (const t of ts || []) { if (t.tokens && t.type !== 'codespan') inl(t.tokens); else out.push(dec(t.text != null ? t.text : t.raw)); } }
let inToc = false;
for (const t of toks) {
  if (t.type === 'heading') { const h = t.text; inToc = h === 'Table of Contents'; if (inToc) continue; inl(t.tokens); }
  else if (inToc) continue;
  else if (t.type === 'paragraph') inl(t.tokens);
  else if (t.type === 'table') { t.header.forEach((c) => inl(c.tokens)); t.rows.forEach((r) => r.forEach((c) => inl(c.tokens))); }
  else if (t.type === 'list') { const w = (l) => l.items.forEach((i) => i.tokens.forEach((x) => (x.type === 'list' ? w(x) : inl(x.tokens || [x])))); w(t); }
  else if (t.type === 'code' && t.lang !== 'mermaid') out.push(t.text);
}
const norm = (s) => s.normalize('NFKC').replace(/[­]/g, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 0).map((w) => w.toLowerCase());
const count = (a) => a.reduce((m, w) => m.set(w, (m.get(w) || 0) + 1), new Map());
const A = count(norm(out.join(' ')));
const B = count(norm(fs.readFileSync(TXT, 'utf8')));
const missing = [];
let total = 0, miss = 0;
for (const [w, n] of A) { total += n; const m = B.get(w) || 0; if (m < n) { missing.push([w, n, m]); miss += n - m; } }
missing.sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]));
console.log(`${LABEL || TXT}: source words ${total}, missing occurrences ${miss}, distinct words short ${missing.length}`);
console.log(missing.slice(0, 60).map(([w, n, m]) => `${w}:${n}/${m}`).join('  '));
