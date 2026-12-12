// Every table row, list item, paragraph and code line of the source must appear in the extracted text (whitespace/punctuation-insensitive).
const fs = require('fs'); const { marked } = require('marked');
const [, , MD, TXT, LABEL] = process.argv;
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const pl = (ts) => (ts || []).map((t) => (t.tokens && t.type !== 'codespan' ? pl(t.tokens) : dec(t.text != null ? t.text : t.raw))).join('');
const C = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const hay = C(fs.readFileSync(TXT, 'utf8'));
const toks = marked.lexer(fs.readFileSync(MD, 'utf8'));
let checks = 0; const fails = [];
const chk = (s, where) => { const c = C(s); if (!c) return; checks++; if (!hay.includes(c)) fails.push(`${where}: ${s.slice(0, 90)}`); };
let inToc = false, h = '';
for (const t of toks) {
  if (t.type === 'heading') { h = t.text; inToc = h === 'Table of Contents'; if (!inToc) chk(pl(t.tokens), 'heading'); continue; }
  if (inToc) continue;
  if (t.type === 'paragraph') chk(pl(t.tokens), 'para@' + h);
  if (t.type === 'table') { t.header.forEach((c) => chk(pl(c.tokens), 'th@' + h)); t.rows.forEach((r, i) => r.forEach((c) => chk(pl(c.tokens), `td r${i + 1}@` + h))); }
  if (t.type === 'list') { const w = (l) => l.items.forEach((it) => it.tokens.forEach((x) => (x.type === 'list' ? w(x) : x.tokens && chk(pl(x.tokens), 'li@' + h)))); w(t); }
  if (t.type === 'code' && t.lang !== 'mermaid') t.text.split('\n').forEach((l) => chk(l, 'code@' + h));
}
console.log(`${LABEL}: ${checks} checks, ${fails.length} not found`); fails.slice(0, 40).forEach((f) => console.log('  ' + f));
