#!/bin/bash
# Rebuilds the publication. Requires Node 18+, Python 3 with pypdf, LibreOffice 24+, and `npm install` in this folder.
# Diagrams: node render_diagrams.cjs ../../MASTER_DESIGN_DOCUMENT.md ../diagrams   (needs Playwright + Chromium)
set -e
cd "$(dirname "$0")"
MD=../../MASTER_DESIGN_DOCUMENT.md; DG=../diagrams; W=$(mktemp -d)
node build.js $MD $DG $W/pass1.docx $W/manifest.json
python3 post.py $W/pass1.docx $W/manifest.json - $W/measure.docx          # pass 1: placeholder page numbers
./topdf.sh $W/measure.docx $W >/dev/null
python3 pages.py $W/measure.pdf $W/manifest.json $W/pages.json            # page labels from PDF named destinations
python3 post.py $W/pass1.docx $W/manifest.json $W/pages.json ../Final_Professional_Document.docx
./topdf.sh ../Final_Professional_Document.docx ..                          # final PDF is generated from the final DOCX
python3 pages.py ../Final_Professional_Document.pdf $W/manifest.json $W/pages_check.json
cmp $W/pages.json $W/pages_check.json && echo "Page numbers verified against final PDF"
pdftotext -raw ../Final_Professional_Document.pdf $W/pdf.txt
node qa_rows.js $MD $W/pdf.txt PDF
