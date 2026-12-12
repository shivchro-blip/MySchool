// Markdown (docs/MASTER_DESIGN_DOCUMENT.md) -> professional DOCX.
// Usage: node build.js <md> <diagramsDir> <out.docx> <manifest.json>
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const d = require('docx');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  BorderStyle, AlignmentType, HeadingLevel, PageOrientation, ImageRun, Header, Footer, PageNumber,
  NumberFormat, LevelFormat, Bookmark, TabStopType, VerticalAlign, PageBreak, TableLayoutType,
} = d;

const [, , MD, DG, OUT, MANIFEST] = process.argv;
const src = fs.readFileSync(MD, 'utf8');
const tokens = marked.lexer(src);

// ---------- design tokens ----------
const FONT = 'Arial', MONO = 'Courier New', SYMBOL_FONT = 'DejaVu Sans';
const C = { navy: '1F3864', blue: '2E5597', body: '262626', grey: '595959', rule: 'BFBFBF', alt: 'F2F2F2', code: 'F2F2F2', codeBorder: 'D9D9D9', white: 'FFFFFF' };
const A4W = 11906, A4H = 16838;
const MARGIN = { top: 1417, bottom: 1304, left: 1247, right: 1247, header: 624, footer: 567 };
const PORTRAIT_W = A4W - MARGIN.left - MARGIN.right;   // 9412 DXA
const LANDSCAPE_W = A4H - MARGIN.left - MARGIN.right;  // 14344 DXA
const SHORT_TITLE = 'AI Exam Coach — Master Functional & Technical Design Document';
const CLASS_SHORT = 'Internal';
const CLASSIFICATION = 'Internal engineering documentation';
const VERSION = '1.0';

// ---------- helpers ----------
const decode = (s) => String(s)
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
function plain(toks) {
  let s = '';
  for (const t of toks || []) {
    if (t.tokens && t.type !== 'codespan') s += plain(t.tokens);
    else if (t.type === 'br') s += ' ';
    else s += decode(t.text != null ? t.text : t.raw);
  }
  return s;
}
function runs(toks, o = {}) {
  const out = [];
  const size = o.size || 21, codeSize = o.codeSize || (size - 2);
  for (const t of toks || []) {
    switch (t.type) {
      case 'strong': out.push(...runs(t.tokens, { ...o, bold: true })); break;
      case 'em': out.push(...runs(t.tokens, { ...o, italics: true })); break;
      case 'codespan':
        out.push(new TextRun({ text: decode(t.text), font: MONO, size: codeSize, bold: o.bold, italics: o.italics, color: o.color }));
        break;
      case 'br': out.push(new TextRun({ break: 1 })); break;
      case 'link': out.push(...runs(t.tokens, o)); break;
      case 'text': case 'escape': case 'html':
        if (t.tokens && t.tokens.length) out.push(...runs(t.tokens, o));
        else {
          // symbol glyphs (check marks, half circles, warning sign) use a font that contains them
          for (const part of decode(t.text != null ? t.text : t.raw).split(/([\u25A0-\u27BF\uFE0F]+)/u)) {
            if (!part) continue;
            const sym = /^[\u25A0-\u27BF\uFE0F]+$/u.test(part);
            out.push(new TextRun({ text: part, font: sym ? SYMBOL_FONT : (o.font || FONT), size, bold: o.bold, italics: o.italics, color: o.color }));
          }
        }
        break;
      default: throw new Error('Unhandled inline token ' + t.type + ': ' + t.raw);
    }
  }
  return out;
}
const splitNum = (h) => { const m = h.match(/^(\d+(?:\.\d+)*)\.?\s+(.*)$/); return m ? { num: m[1], title: m[2] } : { num: null, title: h }; };

// ---------- manifest (bookmarks for TOC / LoF / LoT) ----------
const manifest = { headings: [], figures: [], tables: [] };
let hCount = 0, figCount = 0, tabCount = 0;

function heading(text, toks, level, { pageBreak = false, front = false } = {}) {
  const id = `_TocH${String(++hCount).padStart(3, '0')}`;
  manifest.headings.push({ id, level, text, front });
  const hl = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][level - 1];
  const sz = [44, 32, 26][level - 1];
  return new Paragraph({
    heading: hl,
    pageBreakBefore: pageBreak,
    children: [new Bookmark({ id, children: toks ? runs(toks, { size: sz, codeSize: sz - 2, bold: true }) : [new TextRun(text)] })],
  });
}
function para(toks, extra = {}) {
  return new Paragraph({ children: runs(toks), ...extra });
}
function caption(kind, text, extra = {}) {
  const n = kind === 'Figure' ? ++figCount : ++tabCount;
  const id = `_Toc${kind === 'Figure' ? 'F' : 'T'}${String(n).padStart(3, '0')}`;
  (kind === 'Figure' ? manifest.figures : manifest.tables).push({ id, n, text });
  return new Paragraph({
    style: 'Caption',
    ...extra,
    children: [new Bookmark({ id, children: [
      new TextRun({ text: `${kind} `, bold: true }),
      new TextRun({ text: `@@SEQ:${kind}:${n}@@`, bold: true }),
      new TextRun({ text: '. ', bold: true }),
      new TextRun({ text }),
    ] })],
  });
}

// ---------- tables ----------
function colWidths(header, rows, avail) {
  const n = header.length;
  const cells = [header, ...rows];
  const minC = Array(n).fill(0), maxC = Array(n).fill(0);
  for (const r of cells) r.forEach((c, i) => {
    const t = plain(c.tokens);
    maxC[i] = Math.max(maxC[i], t.length);
    const longest = t.split(/[\s]+/).reduce((a, w) => Math.max(a, w.length), 0);
    minC[i] = Math.max(minC[i], Math.min(longest, 22));
  });
  const CH = 92, PAD = 200; // DXA per char at ~9pt, cell padding
  const mn = minC.map((c) => c * CH + PAD), mx = maxC.map((c, i) => Math.max(c * CH + PAD, mn[i]));
  const sMin = mn.reduce((a, b) => a + b, 0), sMax = mx.reduce((a, b) => a + b, 0);
  let w;
  if (sMax <= avail) w = mx.map((x) => x * avail / sMax);
  else if (sMin >= avail) w = mn.map((x) => x * avail / sMin);
  else { const k = (avail - sMin) / (sMax - sMin); w = mn.map((x, i) => x + (mx[i] - x) * k); }
  w = w.map((x) => Math.floor(x));
  w[n - 1] += avail - w.reduce((a, b) => a + b, 0);
  return w;
}
function isWide(t) {
  const n = t.header.length;
  const avg = t.rows.reduce((a, r) => a + r.reduce((b, c) => b + plain(c.tokens).length, 0), 0) / Math.max(1, t.rows.length);
  return n >= 8 || (n >= 7 && avg >= 100) || (n >= 6 && avg >= 170);
}
function table(t, landscape) {
  const avail = landscape ? LANDSCAPE_W : PORTRAIT_W;
  const widths = colWidths(t.header, t.rows, avail);
  const size = t.header.length >= 6 ? 16 : 18;
  const border = { style: BorderStyle.SINGLE, size: 4, color: C.rule };
  const borders = { top: border, bottom: border, left: border, right: border };
  const margins = { top: 50, bottom: 50, left: 85, right: 85 };
  const align = (i) => (t.align && t.align[i] === 'center' ? AlignmentType.CENTER : t.align && t.align[i] === 'right' ? AlignmentType.RIGHT : AlignmentType.LEFT);
  // keep a table on one page only when it is clearly short enough (estimated height < ~45% of a page)
  const estH = [t.header, ...t.rows].reduce((a, r) => a + 6 + 11 * Math.max(...r.map((c, i) => Math.ceil((plain(c.tokens).length * 90 + 1) / Math.max(1, widths[i] - 170)))), 0);
  const keepAll = t.rows.length <= 12 && estH < (landscape ? 200 : 330);
  const mkCell = (c, i, hdr, shade, keep) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    borders, margins,
    verticalAlign: hdr ? VerticalAlign.CENTER : VerticalAlign.TOP,
    shading: hdr ? { type: ShadingType.CLEAR, color: 'auto', fill: C.navy } : shade ? { type: ShadingType.CLEAR, color: 'auto', fill: C.alt } : undefined,
    children: [new Paragraph({
      style: 'TableText', alignment: align(i), keepNext: !!keep,
      children: runs(c.tokens, { size, codeSize: size - 1, bold: hdr, color: hdr ? C.white : undefined }),
    })],
  });
  const rows = [
    new TableRow({ tableHeader: true, cantSplit: true, children: t.header.map((c, i) => mkCell(c, i, true, false, true)) }),
    ...t.rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => mkCell(c, i, false, ri % 2 === 1, keepAll ? ri < t.rows.length - 1 : ri === 0)) })),
  ];
  return new Table({ width: { size: avail, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED, rows });
}

// ---------- figures ----------
// diagram size and type are read from the rendered SVG and its Mermaid source
const svgSize = (file) => { const head = fs.readFileSync(path.join(DG, `${file}.svg`), 'utf8').slice(0, 2000); return { w: +head.match(/width="([\d.]+)"/)[1], h: +head.match(/height="([\d.]+)"/)[1] }; };
const firstLine = (file) => fs.readFileSync(path.join(DG, `${file}.mmd`), 'utf8').split('\n')[0].trim();
const PX = { pW: 627, pH: 810, lW: 955, lH: 520 }; // usable px at 96 dpi
let mermaidIdx = 0;
function figurePlan() {
  const n = String(++mermaidIdx).padStart(2, '0');
  let file = `figure-${n}`, variant = false;
  // Figure 2 (flowchart TB, ~3900 px wide) is published with its left-to-right layout variant
  if (fs.existsSync(path.join(DG, `${file}-publication-layout.svg`))) { file = `${file}-publication-layout`; variant = true; }
  const m = { ...svgSize(file), first: firstLine(file) };
  const sp = Math.min(1, PX.pW / m.w, PX.pH / m.h), sl = Math.min(1, PX.lW / m.w, PX.lH / m.h);
  const landscape = !(sp >= 0.62 || sp >= 0.85 * sl);
  return { n, file, variant, w: m.w, h: m.h, kind: m.first, landscape, scale: landscape ? sl : sp };
}
function figureBlock(f, title, headingPulled) {
  let s = f.scale;
  if (f.landscape && headingPulled) s = Math.min(s, (PX.lH - 45) / f.h);
  const w = Math.round(f.w * s), h = Math.round(f.h * s);
  const svg = fs.readFileSync(path.join(DG, `${f.file}.svg`));
  const png = fs.readFileSync(path.join(DG, `${f.file}.png`));
  const kindName = { flowchart: 'Flowchart', sequenceDiagram: 'Sequence diagram', erDiagram: 'Entity-relationship diagram' }[f.kind.split(' ')[0]] || 'Diagram';
  const capText = `${title}${f.variant ? ' (publication layout: left-to-right rendering of the same nodes and edges; the source diagram is top-to-bottom)' : ''}`;
  f.effPt = +(11.25 * s).toFixed(1);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 }, children: [new ImageRun({
      type: 'svg', data: svg, transformation: { width: w, height: h },
      fallback: { type: 'png', data: png },
      altText: { name: `Figure ${figCount + 1}`, title: `Figure ${figCount + 1}. ${title}`, description: `${kindName}: ${title}. Rendered from Mermaid source file diagrams/${f.file}.mmd.` },
    })] }),
    caption('Figure', capText, { alignment: AlignmentType.CENTER }),
  ];
}

// ---------- code ----------
function codeBlock(text) {
  const lines = decode(text).replace(/\t/g, '    ').split('\n');
  const b = { style: BorderStyle.SINGLE, size: 4, color: C.codeBorder, space: 4 };
  return lines.map((ln, i) => new Paragraph({
    style: 'Code', keepNext: i < lines.length - 1, keepLines: true,
    border: { top: i === 0 ? b : undefined, bottom: i === lines.length - 1 ? b : undefined, left: b, right: b },
    spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 160 : 0 },
    children: [new TextRun({ text: ln.length ? ln : ' ' })],
  }));
}

// ---------- lists ----------
let listInstance = 0;
function list(t, level = 0, inst = null) {
  const out = [];
  const instance = t.ordered ? (inst ?? ++listInstance) : 0;
  if (t.ordered && (t.start !== '' && t.start !== 1 && t.start !== undefined)) throw new Error('ordered list start ' + t.start);
  for (const it of t.items) {
    let first = true;
    for (const tk of it.tokens) {
      if (tk.type === 'list') { out.push(...list(tk, level + 1)); continue; }
      if (tk.type === 'space') continue;
      if (tk.type !== 'text' && tk.type !== 'paragraph') throw new Error('list item token ' + tk.type);
      out.push(new Paragraph({
        numbering: first ? (t.ordered ? { reference: 'num', level, instance } : { reference: 'bul', level }) : undefined,
        indent: first ? undefined : { left: 720 * (level + 1) },
        spacing: { after: 60 },
        children: runs(tk.tokens),
      }));
      first = false;
    }
  }
  return out;
}

// ---------- walk tokens into blocks ----------
// block: { kind, landscape?, make(firstInSection) -> children[] }
const front = [], body = [];
let i = 0;
const titleTok = tokens[i++]; if (titleTok.type !== 'heading' || titleTok.depth !== 1) throw new Error('title');
while (tokens[i].type === 'space') i++;
const infoTable = tokens[i++]; if (infoTable.type !== 'table') throw new Error('info table');
const info = Object.fromEntries(infoTable.rows.map((r) => [plain(r[0].tokens), r[1]]));

let curHeading = { num: null, title: '' }, tablesUnderHeading = [], target = front, inToc = false, inFront = true;
const pendingLabel = { tok: null };

// pre-count tables per heading for "part k of n"
const perHeading = new Map(); {
  let h = null;
  for (const t of tokens) {
    if (t.type === 'heading') h = t;
    if (t.type === 'table' && t !== infoTable) perHeading.set(h, (perHeading.get(h) || 0) + 1);
  }
}
let curHTok = null, curHIdx = 0;
const skipped = { hr: 0, tocLinks: 0 };
const tableLog = [], figLog = [];

function addTableBlock(t, labelText) {
  const total = perHeading.get(curHTok) || 1;
  curHIdx++;
  const where = curHeading.num ? ` (section ${curHeading.num})` : '';
  let text = curHeading.title;
  if (labelText) text += ` — ${labelText}`;
  else if (total > 1) text += `, part ${curHIdx} of ${total}`;
  text += where;
  const wide = isWide(t);
  tableLog.push({ n: tabCount + 1 + 0, cols: t.header.length, rows: t.rows.length, wide, text });
  target.push({ kind: 'table', landscape: wide, make: () => [caption('Table', text, { keepNext: true }), table(t, wide), new Paragraph({ style: 'AfterTable', children: [] })] });
}

for (; i < tokens.length; i++) {
  const t = tokens[i];
  if (t.type === 'space') continue;
  if (t.type === 'hr') { skipped.hr++; continue; }
  if (t.type === 'heading') {
    const text = plain(t.tokens);
    if (t.depth === 2 && text === 'Table of Contents') { inToc = true; continue; }
    if (t.depth === 2 && /^1\. /.test(text)) { inToc = false; inFront = false; target = body; }
    if (inToc) throw new Error('heading inside TOC');
    curHTok = t; curHIdx = 0; curHeading = splitNum(text);
    const level = t.depth - 1; // ## -> H1
    if (level < 1 || level > 3) throw new Error('heading depth ' + t.depth);
    const fr = inFront;
    target.push({ kind: 'h' + level, make: (first) => [heading(text, t.tokens, level, { pageBreak: level === 1 && !first, front: fr })] });
    if (fr && text === 'Document Control') {
      // Document information (source header table) first
      target.push({ kind: 'h2', make: () => [heading('Document information', null, 2, { front: true })] });
      const save = curHeading; curHeading = { num: null, title: 'Document information' }; curHTok = null;
      addTableBlock(infoTable, null);
      curHeading = save; curHTok = t;
    }
    continue;
  }
  if (inToc) { if (t.type === 'list') { skipped.tocLinks += t.items.length; continue; } throw new Error('unexpected in TOC ' + t.type); }
  if (t.type === 'paragraph') {
    const next = tokens.slice(i + 1).find((x) => x.type !== 'space');
    const isLabel = t.tokens.length === 1 && t.tokens[0].type === 'strong';
    const keep = next && (next.type === 'table' || next.type === 'code' || next.type === 'list');
    target.push({ kind: 'p', make: () => [para(t.tokens, { keepNext: !!keep })] });
    if (isLabel && next && next.type === 'table') pendingLabel.tok = plain(t.tokens);
    continue;
  }
  if (t.type === 'table') {
    addTableBlock(t, pendingLabel.tok); pendingLabel.tok = null;
    // after Version history table insert Review and approval
    if (curHeading.title === 'Version history') {
      target.push({ kind: 'h2', make: () => [heading('Review and approval', null, 2, { front: true })] });
      target.push({ kind: 'p', make: () => [new Paragraph({ keepNext: true, children: [new TextRun({ text: 'Publication note: this table was added when the document was formatted for publication. No review or approval is recorded in the source document; the fields below are intentionally blank and are to be completed by the document owner.', italics: true, color: C.grey })] })] });
      const save = curHeading; curHeading = { num: null, title: 'Review and approval' };
      const cell = (s) => ({ tokens: [{ type: 'text', text: s, raw: s }] });
      addTableBlock({ header: ['Role', 'Name', 'Signature', 'Date', 'Decision'].map(cell), rows: ['Author / owner', 'Technical reviewer', 'Approver'].map((r) => [cell(r), cell(''), cell(''), cell(''), cell('')]), align: [] }, null);
      curHeading = save;
    }
    continue;
  }
  if (t.type === 'code') {
    if (t.lang === 'mermaid') {
      const f = figurePlan();
      const title = curHeading.title + (curHeading.num ? ` (section ${curHeading.num})` : '');
      figLog.push(f);
      target.push({ kind: 'fig', landscape: f.landscape, fig: f, make: (first, pulled) => figureBlock(f, title, pulled) });
    } else {
      target.push({ kind: 'code', make: () => codeBlock(t.text) });
    }
    continue;
  }
  if (t.type === 'list') { target.push({ kind: 'list', make: () => list(t) }); continue; }
  throw new Error('Unhandled block ' + t.type);
}

// ---------- orientation grouping ----------
function group(blocks) {
  const L = blocks.map((b) => !!b.landscape);
  for (let k = 0; k < blocks.length; k++) {
    if (!blocks[k].landscape || (k > 0 && L[k - 1])) continue;
    const b = blocks[k];
    // pull back preceding heading(s) (+ up to 2 short text blocks for tables)
    let j = k - 1, text = 0;
    while (j >= 0 && !L[j] && (blocks[j].kind === 'p' || blocks[j].kind === 'list') && text < (b.kind === 'table' ? 2 : 0)) { j--; text++; }
    if (j >= 0 && !L[j] && /^h/.test(blocks[j].kind)) {
      while (j >= 0 && !L[j] && /^h/.test(blocks[j].kind)) { L[j] = true; blocks[j].pulled = true; j--; }
      for (let q = j + 1; q < k; q++) { L[q] = true; blocks[q].pulled = true; }
      b.headingPulled = true;
    }
  }
  // merge small portrait gaps between landscape runs
  for (let k = 0; k < blocks.length; k++) {
    if (L[k]) continue;
    let e = k; while (e < blocks.length && !L[e]) e++;
    if (k > 0 && e < blocks.length && e - k <= 3 && blocks.slice(k, e).every((x) => x.kind === 'p' || x.kind === 'list' || x.kind === 'h2' || x.kind === 'h3') && blocks.slice(k, e).some((x) => x.kind === 'p' || x.kind === 'list')) for (let q = k; q < e; q++) L[q] = true;
    k = e;
  }
  const groups = [];
  blocks.forEach((b, k) => {
    if (!groups.length || groups[groups.length - 1].landscape !== L[k]) groups.push({ landscape: L[k], blocks: [] });
    groups[groups.length - 1].blocks.push(b);
  });
  return groups;
}

// ---------- headers / footers ----------
function hdr(landscape) {
  const w = landscape ? LANDSCAPE_W : PORTRAIT_W;
  return new Header({ children: [new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: w }],
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.rule, space: 4 } },
    children: [new TextRun({ text: SHORT_TITLE, size: 16, color: C.grey }), new TextRun({ text: `\t${CLASS_SHORT}`, size: 16, color: C.grey, bold: true })],
  })] });
}
function ftr(landscape) {
  const w = landscape ? LANDSCAPE_W : PORTRAIT_W;
  return new Footer({ children: [new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: w }],
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.rule, space: 4 } },
    children: [new TextRun({ text: `Version ${VERSION}  ·  ${CLASSIFICATION}`, size: 16, color: C.grey }), new TextRun({ children: ['\tPage ', PageNumber.CURRENT], size: 16, color: C.grey })],
  })] });
}
const pageProps = (landscape, pageNumbers) => ({
  page: {
    size: { width: A4W, height: A4H, orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT },
    margin: MARGIN,
    ...(pageNumbers ? { pageNumbers } : {}),
  },
});
function sectionsFrom(groups, firstPageNumbers, fmt) {
  return groups.map((g, gi) => {
    const children = [];
    g.blocks.forEach((b, bi) => children.push(...b.make(bi === 0, !!b.headingPulled)));
    return {
      properties: pageProps(g.landscape, gi === 0 ? firstPageNumbers : { formatType: fmt }),
      headers: { default: hdr(g.landscape) }, footers: { default: ftr(g.landscape) },
      children,
    };
  });
}

// ---------- cover ----------
const infoVal = (k) => info[k];
const coverRows = [
  ['System', infoVal('System')],
  ['Document type', infoVal('Document type')],
  ['Repository', infoVal('Repository')],
  ['Baseline analysed', infoVal('Baseline analysed')],
  ['Document status', infoVal('Document status')],
  ['Version', { tokens: [{ type: 'text', text: '1.0 (see Version history)' }] }],
  ['Date', { tokens: [{ type: 'text', text: '2026-12-12' }] }],
  ['Author', { tokens: [{ type: 'text', text: 'Generated by Claude Code (reverse-engineering exercise)' }] }],
  ['Classification', infoVal('Classification')],
];
const noB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const coverTable = new Table({
  width: { size: PORTRAIT_W, type: WidthType.DXA }, columnWidths: [2300, PORTRAIT_W - 2300], layout: TableLayoutType.FIXED,
  borders: { top: noB, bottom: noB, left: noB, right: noB, insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'D9D9D9' }, insideVertical: noB },
  rows: coverRows.map(([k, v]) => new TableRow({ cantSplit: true, children: [
    new TableCell({ width: { size: 2300, type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 0, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: k, bold: true, size: 19, color: C.navy })] })] }),
    new TableCell({ width: { size: PORTRAIT_W - 2300, type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 120, right: 0 }, children: [new Paragraph({ children: runs(v.tokens, { size: 19, codeSize: 18 }) })] }),
  ] })),
});
const [titleA, titleB] = plain(titleTok.tokens).split(' — ');
const cover = {
  properties: { ...pageProps(false), titlePage: false },
  children: [
    new Paragraph({ spacing: { before: 1800, after: 120 }, children: [new TextRun({ text: titleA, size: 30, color: C.blue, bold: true })] }),
    new Paragraph({ spacing: { after: 240 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.navy, space: 10 } }, children: [new TextRun({ text: titleB, size: 52, color: C.navy, bold: true })] }),
    new Paragraph({ spacing: { after: 600 }, children: runs(info['Document type'].tokens, { size: 24, color: C.grey }) }),
    coverTable,
    new Paragraph({ spacing: { before: 1200 }, children: [new TextRun({ text: 'Handling: ', bold: true, size: 18, color: C.grey }), ...runs(info.Classification.tokens, { size: 18, codeSize: 17, color: C.grey })] }),
    new Paragraph({ spacing: { before: 120 }, children: [new TextRun({ text: 'Source: docs/MASTER_DESIGN_DOCUMENT.md. This DOCX/PDF is a formatted publication of that Markdown file; the technical content is unchanged.', size: 18, color: C.grey })] }),
  ],
};

// ---------- front matter + lists ----------
const frontGroups = group(front);
const frontSections = sectionsFrom(frontGroups, { start: 1, formatType: NumberFormat.LOWER_ROMAN }, NumberFormat.LOWER_ROMAN);
const listTitle = (t, pb) => new Paragraph({ style: 'TOCHeading', pageBreakBefore: pb, children: [new TextRun(t)] });
const listsSection = {
  properties: pageProps(false, { formatType: NumberFormat.LOWER_ROMAN }),
  headers: { default: hdr(false) }, footers: { default: ftr(false) },
  children: [
    listTitle('Contents', false), new Paragraph({ children: [new TextRun('@@TOC@@')] }),
    listTitle('List of Figures', true), new Paragraph({ children: [new TextRun('@@LOF@@')] }),
    listTitle('List of Tables', false), new Paragraph({ children: [new TextRun('@@LOT@@')] }), new Paragraph({ children: [] }),
  ],
};
if (frontSections.length !== 1) throw new Error('front matter must be portrait');
// lists section must come after front sections; its first page needs a new page (section break handles it)
const bodyGroups = group(body);
const bodySections = sectionsFrom(bodyGroups, { start: 1, formatType: NumberFormat.DECIMAL }, NumberFormat.DECIMAL);

// ---------- document ----------
const doc = new Document({
  creator: 'Claude Code', title: plain(titleTok.tokens), subject: 'Functional and Technical Design Document',
  description: 'Publication (DOCX/PDF) of docs/MASTER_DESIGN_DOCUMENT.md', keywords: 'FDD, TDD, AI Exam Coach, TN Exam Coach', lastModifiedBy: 'Claude Code',
  styles: {
    default: {
      document: { run: { font: FONT, size: 21, color: C.body, language: { value: 'en-GB' } }, paragraph: { spacing: { after: 120, line: 264, lineRule: d.LineRuleType.AUTO } } },
      heading1: { run: { font: FONT, size: 44, bold: true, color: C.navy }, paragraph: { spacing: { before: 0, after: 240 }, keepNext: true, keepLines: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: C.navy, space: 6 } } } },
      heading2: { run: { font: FONT, size: 32, bold: true, color: C.blue }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
      heading3: { run: { font: FONT, size: 26, bold: true, color: C.navy }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
    },
    paragraphStyles: [
      { id: 'Caption', name: 'Caption', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 18, color: C.grey }, paragraph: { spacing: { before: 60, after: 160 } } },
      { id: 'TableText', name: 'Table Text', basedOn: 'Normal', run: { font: FONT, size: 18 }, paragraph: { spacing: { before: 0, after: 0, line: 240, lineRule: d.LineRuleType.AUTO } } },
      { id: 'AfterTable', name: 'After Table', basedOn: 'Normal', run: { size: 8 }, paragraph: { spacing: { before: 0, after: 120, line: 240, lineRule: d.LineRuleType.AUTO } } },
      { id: 'Code', name: 'Code Block', basedOn: 'Normal', run: { font: MONO, size: 17, color: '1A1A1A' }, paragraph: { spacing: { before: 0, after: 0, line: 240, lineRule: d.LineRuleType.AUTO }, indent: { left: 113, right: 113 }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: C.code } } },
      { id: 'TOCHeading', name: 'TOC Heading', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 36, bold: true, color: C.navy }, paragraph: { spacing: { before: 0, after: 240 }, keepNext: true } },
      { id: 'TOC1', name: 'toc 1', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 21, bold: true, color: C.navy }, paragraph: { spacing: { before: 120, after: 40 }, tabStops: [{ type: TabStopType.RIGHT, position: PORTRAIT_W, leader: 'dot' }] } },
      { id: 'TOC2', name: 'toc 2', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 20 }, paragraph: { spacing: { before: 0, after: 30 }, indent: { left: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: PORTRAIT_W, leader: 'dot' }] } },
      { id: 'TOC3', name: 'toc 3', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 19, color: C.grey }, paragraph: { spacing: { before: 0, after: 20 }, indent: { left: 720 }, tabStops: [{ type: TabStopType.RIGHT, position: PORTRAIT_W, leader: 'dot' }] } },
      { id: 'TableofFigures', name: 'table of figures', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 19 }, paragraph: { spacing: { before: 0, after: 30 }, indent: { left: 1080, hanging: 1080 }, tabStops: [{ type: TabStopType.RIGHT, position: PORTRAIT_W, leader: 'dot' }] } },
    ],
  },
  numbering: { config: [
    { reference: 'bul', levels: [0, 1, 2].map((l) => ({ level: l, format: LevelFormat.BULLET, text: ['•', '–', '◦'][l], alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360 * (l + 1) + 360 * l, hanging: 300 } } } })) },
    { reference: 'num', levels: [0, 1, 2].map((l) => ({ level: l, format: [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][l], text: `%${l + 1}.`, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360 * (l + 1) + 360 * l, hanging: 360 } } } })) },
  ] },
  sections: [cover, ...frontSections, listsSection, ...bodySections],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  manifest.figLog = figLog.map((f, k) => ({ fig: k + 1, file: f.file, w: f.w, h: f.h, landscape: f.landscape, effPt: f.effPt }));
  manifest.tableLog = tableLog;
  manifest.skipped = skipped;
  manifest.sections = { front: frontGroups.map((g) => g.landscape), body: bodyGroups.map((g) => (g.landscape ? 'L' : 'P') + g.blocks.length).join(' ') };
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
  console.log('ok headings', manifest.headings.length, 'figures', manifest.figures.length, 'tables', manifest.tables.length, 'skipped', JSON.stringify(skipped));
  console.log('sections', manifest.sections.body);
  console.log('landscape tables', tableLog.filter((t) => t.wide).map((t) => t.text).join(' | '));
  console.log('figs', manifest.figLog.map((f) => `${f.fig}:${f.landscape ? 'L' : 'P'}:${f.effPt}pt`).join(' '));
});
