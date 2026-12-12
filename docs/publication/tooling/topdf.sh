#!/bin/bash
# Usage: topdf.sh in.docx outdir  -> outdir/<name>.pdf (outline bookmarks, named destinations, tagged PDF, embedded fonts)
# Set SOFFICE to the LibreOffice binary or wrapper command (default: soffice).
set -e
OPTS='pdf:writer_pdf_Export:{"ExportBookmarks":{"type":"boolean","value":"true"},"ExportBookmarksToPDFDestination":{"type":"boolean","value":"true"},"UseTaggedPDF":{"type":"boolean","value":"true"},"IsSkipEmptyPages":{"type":"boolean","value":"true"},"ExportNotes":{"type":"boolean","value":"false"},"ExportFormFields":{"type":"boolean","value":"false"},"SelectPdfVersion":{"type":"long","value":"0"}}'
${SOFFICE:-soffice} --headless --convert-to "$OPTS" --outdir "$2" "$1" >/dev/null 2>&1
ls -l "$2/$(basename "${1%.docx}").pdf"
