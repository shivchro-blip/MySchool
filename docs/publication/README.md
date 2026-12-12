# Publication: Master Functional & Technical Design Document

This folder holds the Word and PDF editions of [`docs/MASTER_DESIGN_DOCUMENT.md`](../MASTER_DESIGN_DOCUMENT.md).

The Markdown file is the source of truth and was not modified.

| File | What it is |
|---|---|
| `Final_Professional_Document.docx` | Word edition, built from the Markdown source |
| `Final_Professional_Document.pdf` | PDF edition, generated from the final `.docx` |
| `diagrams/figure-NN.mmd` | The 16 Mermaid diagram sources, extracted verbatim from the Markdown |
| `diagrams/figure-NN.svg` / `.png` | Rendered diagrams: vector SVG, and PNG at 3× resolution |
| `diagrams/figure-02-publication-layout.*` | Left-to-right layout of Figure 2, used in the publication (see the limitations below) |
| `tooling/` | The scripts that produced the files, so the publication can be rebuilt after the Markdown changes |

## Document layout

- **Page setup:** A4 portrait. Six wide tables and nine wide diagrams are on A4 landscape pages.
  - Margins are 2.5 cm at the top, 2.3 cm at the bottom and 2.2 cm at the sides.
- **Page sequence:**
  1. A cover page with no page number.
  2. Front matter numbered i–ix: Document Control, Contents, List of Figures and List of Tables.
  3. The body, numbered 1–97.
  - Each chapter starts on a new page.
- **Header:** the short title on the left and the classification ("Internal") on the right.
- **Footer:** "Version 1.0 · Internal engineering documentation" and an automatic page number.
- **Headings** use the native Word Heading 1–3 styles:
  - `##` becomes Heading 1, `###` becomes Heading 2, and `####` becomes Heading 3.
  - Heading numbers are kept exactly as written in the source. They are not Word auto-numbering, because that would number them twice.
- **Contents, List of Figures and List of Tables** are real Word fields (`TOC \o "1-3" \h \z \u`, `TOC \c "Figure"` and `TOC \c "Table"`).
  - They are stored with their page numbers and are hyperlinked to bookmarks.
  - In Word, right-click a list and choose **Update Field** to refresh it.
- **Captions** use numbered `SEQ` fields: "Table N." above each table and "Figure N." below each diagram. The caption text is taken from the section heading.
- **Tables:**
  - The header row repeats on every page and rows never split across pages.
  - Rows have alternating light-grey shading and column widths are fitted to the content.
  - Short tables are kept together on one page.
- **Typography:**
  - Body text is Arial 10.5 pt; table text is 8–9 pt.
  - Headings are 22 / 16 / 13 pt in navy and blue.
  - Code is Courier New 8.5 pt on grey shading.
- **Accessibility:**
  - Headings form a proper hierarchy, every diagram has alt text, and the document language is en-GB.
  - The PDF is tagged and has 146 outline bookmarks and 256 internal links.

## Items added to or changed from the Markdown presentation

None of these changes alter the technical content.

1. **Cover page**
   - It shows values taken from the source's header table and version history: system, document type, repository, baseline, status, version, date, author and classification.
   - There is no logo. The repository contains a "Yadhum" app logo (`frontend/web/public/logo.png`), but the source document never names that brand, so using it would have introduced branding.
2. **"Document information" heading**
   - It is a new Heading 2 under Document Control.
   - It holds the source's untitled header table, which comes before Document Control in the Markdown.
3. **"Review and approval" section**
   - It is new and is marked as added for publication.
   - Its table is deliberately blank: no reviewer, approver, signature or date is recorded anywhere in the source.
4. **Manual Table of Contents replaced**
   - The source's hand-written list of 26 anchor links was replaced by the native, updateable Word Contents.
   - The List of Figures and List of Tables are new.
5. **Horizontal rules not printed**
   - The 28 `---` separators were not reproduced, because chapter page breaks do the same job.
6. **Mermaid diagrams**
   - The 16 Mermaid code blocks appear as numbered figures, not as Mermaid source text.
   - The source text is kept verbatim in `diagrams/*.mmd`.
7. **Captions**
   - All 92 source tables and the added review table have numbered captions.
   - Where several tables share one heading, the caption adds either the table's bold lead-in label (for example "Relational tables — chapters") or "part k of n".

## Limitations

- **Fonts in the DOCX**
  - The DOCX uses Arial and Courier New, not Aptos and Consolas. Those two fonts are not available in the build environment, so their layout could not be checked.
  - Check marks and similar symbols (✔ ✖ ◐ ⚠) are set in DejaVu Sans. If that font is not installed, Word uses a substitute font.
- **Fonts in the PDF**
  - The PDF embeds Liberation Sans and Liberation Mono. These have the same character widths as Arial and Courier New.
- **PDF engine**
  - The PDF was produced by LibreOffice 24.2, not Microsoft Word.
  - Page numbers in the Contents and lists were taken from that layout and checked against the printed footer of every target page.
  - Word can paginate slightly differently. Update the fields (Ctrl+A, then F9) after editing in Word.
  - The DOCX was not opened in Microsoft Word here. It passes OOXML schema validation and renders correctly in LibreOffice.
- **Diagram formats**
  - Diagrams are embedded as SVG with a PNG fallback.
  - Word 2016 and Microsoft 365 show the vector SVG; older versions show the PNG.
- **Small diagram text**
  - Several diagrams had to be scaled down to fit the page. The table below gives the effective text size at 100 % zoom.
  - The PDF keeps diagrams as vectors, so their text is sharp at any zoom and can be searched.
  - The full-size SVGs are also in `diagrams/`.

| Figure | Diagram | Page | Text size |
|---|---|---|---|
| 13 | Entity-relationship diagram | portrait | ≈ 3.8 pt |
| 6 | WF-03 sequence | landscape | ≈ 4.7 pt |
| 2 | Functional module map | portrait | ≈ 5.4 pt |
| 1 | Context diagram | portrait | ≈ 5.7 pt |
| 11 | AIGate algorithm | portrait | ≈ 5.9 pt |
| All other figures | | | 6.0–8.7 pt |

- **Figure 2 re-layout**
  - The source declares Figure 2 as `flowchart TB`, which renders about 3,900 px wide and would print unreadably small.
  - The publication uses the same nodes, subgraphs and edges laid out left-to-right (`figure-02-publication-layout.mmd`). The caption says so.
  - The original source and its rendering are kept as `figure-02.*`.
- **Long code lines**
  - One shell command is 138 characters long. It wraps visually at the page margin; no line breaks were inserted.
- **Long identifiers in narrow columns**
  - Long file paths and identifiers in narrow table columns can break mid-word at the cell edge. The text itself is unchanged.
- **Standards**
  - No compliance with ISO, IEEE, PDF/UA or WCAG is claimed. The document has not been formally assessed against those standards.

## Inconsistencies flagged in the source

These were left unchanged in the documents.

1. **"The only file added"**
   - Method step 4 says "This document is the only file added."
   - That was true at the analysed baseline (HEAD `4b67797`). The repository has since gained `docs/investor/` and this `docs/publication/` folder.
2. **No owner or reviewer**
   - The source records no document owner, reviewer or approver; the only author entry is "Generated by Claude Code".
   - Ownership and approval therefore remain open; see the blank Review and approval table.
3. **Spelling**
   - Appendix D's column header spells "Analyzed" (US).
   - The rest of the document uses UK spelling ("analysed").

## Quality checks performed

| Check | Result |
|---|---|
| Every heading, paragraph, list item, table cell and code line of the source found in the DOCX text (punctuation- and whitespace-insensitive) | 4,010 of 4,010 |
| The same check against the PDF text | 4,010 of 4,010 |
| Structure: headings | 146 (144 from the source + 2 added) |
| Structure: tables | 93 (92 from the source + 1 added) |
| Structure: figures and code blocks | 16 figures; 4 code blocks |
| Source heading numbering | Sequential, no gaps |
| Source tables | No ragged rows |
| Contents and list page numbers against the printed page label of each target page | 255 of 255 match |
| Page numbering stays the same after the lists are filled in | Yes |
| Internal links | 256 |
| PDF outline bookmarks | 146 |
| Tagged PDF, language en-GB, document title set | Yes |
| All fonts embedded | Yes |
| DOCX OOXML schema validation | Passed |
| Visual inspection | All 107 PDF pages |

The visual inspection found three problems, all fixed before delivery:

- The cover title lines overlapped.
- The 23 rows of the last table were dropped by LibreOffice when its header row was stranded at the bottom of a page.
- Table headers were stranded at page ends.

## Rebuilding

The build needs Node 18 or later, Python 3 with `pypdf`, LibreOffice 24 or later, and Poppler. In `tooling/`:

```bash
npm install
```

To re-render the diagrams, which also needs Playwright with Chromium:

```bash
node render_diagrams.cjs ../../MASTER_DESIGN_DOCUMENT.md ../diagrams
```

Then build both documents:

```bash
./build.sh
```

If `soffice` is not on your `PATH`, set the `SOFFICE` environment variable to the LibreOffice command.

`build.sh` does the following:

1. Builds the DOCX.
2. Renders a measuring PDF.
3. Reads the page of every bookmark from the PDF's named destinations.
4. Writes those page numbers into the stored Contents and list fields.
5. Generates the final PDF from the final DOCX.
6. Re-checks the page numbers and the content against the source.
