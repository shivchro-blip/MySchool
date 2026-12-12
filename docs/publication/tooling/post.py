"""Post-process the docx-js output: SEQ caption fields and cached TOC / List of Figures / List of Tables fields.
Usage: python3 post.py in.docx manifest.json pages.json|- out.docx
pages.json maps bookmark id -> displayed page label (e.g. "iv", "12")."""
import json, re, sys, zipfile
from xml.sax.saxutils import escape

src, man_p, pages_p, out = sys.argv[1:5]
man = json.load(open(man_p))
pages = json.load(open(pages_p)) if pages_p != '-' else {}
TAB_POS = 9412

zin = zipfile.ZipFile(src)
xml = zin.read('word/document.xml').decode('utf8')

# 1) SEQ fields with cached numbers
def seq(m):
    rpr, kind, n = m.group(1) or '', m.group(2), m.group(3)
    r = lambda inner: f'<w:r>{rpr}{inner}</w:r>'
    return (r('<w:fldChar w:fldCharType="begin"/>') + r(f'<w:instrText xml:space="preserve"> SEQ {kind} \\* ARABIC </w:instrText>')
            + r('<w:fldChar w:fldCharType="separate"/>') + r(f'<w:t>{n}</w:t>') + r('<w:fldChar w:fldCharType="end"/>'))
xml, nseq = re.subn(r'<w:r>(<w:rPr>(?:(?!</w:rPr>).)*</w:rPr>)?<w:t xml:space="preserve">@@SEQ:(\w+):(\d+)@@</w:t></w:r>', seq, xml)
assert nseq == len(man['figures']) + len(man['tables']), nseq

# 2) cached index fields
def run(text, extra=''):
    return f'<w:r>{extra}<w:t xml:space="preserve">{escape(text)}</w:t></w:r>'
def field_paras(instr, entries, style_of):
    out = []
    for k, (anchor, text, style) in enumerate(entries):
        pg = pages.get(anchor, '00')
        begin = ''
        if k == 0:
            begin = ('<w:r><w:fldChar w:fldCharType="begin"/></w:r>'
                     f'<w:r><w:instrText xml:space="preserve"> {instr} </w:instrText></w:r>'
                     '<w:r><w:fldChar w:fldCharType="separate"/></w:r>')
        end = '<w:r><w:fldChar w:fldCharType="end"/></w:r>' if k == len(entries) - 1 else ''
        out.append(f'<w:p><w:pPr><w:pStyle w:val="{style}"/><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="{TAB_POS}"/></w:tabs></w:pPr>'
                   f'{begin}<w:hyperlink w:anchor="{anchor}" w:history="1">{run(text)}<w:r><w:tab/></w:r>{run(pg)}</w:hyperlink>{end}</w:p>')
    return ''.join(out)

toc = [(h['id'], h['text'], f"TOC{h['level']}") for h in man['headings']]
lof = [(f['id'], f"Figure {f['n']}. {f['text']}", 'TableofFigures') for f in man['figures']]
lot = [(t['id'], f"Table {t['n']}. {t['text']}", 'TableofFigures') for t in man['tables']]
for ph, instr, ents in [('@@TOC@@', 'TOC \\o "1-3" \\h \\z \\u', toc),
                        ('@@LOF@@', 'TOC \\h \\z \\c "Figure"', lof),
                        ('@@LOT@@', 'TOC \\h \\z \\c "Table"', lot)]:
    pat = re.compile(r'<w:p><w:r><w:t xml:space="preserve">' + re.escape(ph) + r'</w:t></w:r></w:p>')
    xml, n = pat.subn(lambda m: field_paras(instr, ents, None), xml)
    assert n == 1, ph
assert '@@' not in xml

zout = zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED)
for item in zin.infolist():
    if item.filename.endswith('/'):
        continue
    data = xml.encode('utf8') if item.filename == 'word/document.xml' else zin.read(item.filename)
    zout.writestr(item, data)
zout.close()
missing = [a for a, _, _ in toc + lof + lot if a not in pages]
print('seq', nseq, 'toc', len(toc), 'lof', len(lof), 'lot', len(lot), 'missing pages', len(missing))
