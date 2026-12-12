"""Map bookmark ids to displayed page labels using the PDF's named destinations.
Usage: python3 pages.py file.pdf manifest.json pages.json"""
import json, sys
from pypdf import PdfReader

pdf, man_p, out = sys.argv[1:4]
man = json.load(open(man_p))
r = PdfReader(pdf)
ref_idx = {p.indirect_reference.idnum: k for k, p in enumerate(r.pages)}
dests = r.named_destinations
phys = {}
def norm(n):
    n = n.lstrip('/')
    return '_' + n[2:] if n.startswith('5F') else n.replace('#5F', '_')
for name, dst in dests.items():
    name = norm(name)
    try:
        phys[name] = ref_idx[dst.page.idnum] if hasattr(dst.page, 'idnum') else r.get_destination_page_number(dst)
    except Exception:
        phys[name] = r.get_destination_page_number(dst)

def roman(n):
    vals = [(10, 'x'), (9, 'ix'), (5, 'v'), (4, 'iv'), (1, 'i')]
    s = ''
    for v, sym in vals:
        while n >= v:
            s += sym; n -= v
    return s

first_body = next(h['id'] for h in man['headings'] if not h['front'])
body0 = phys[first_body]
labels = {}
for k, v in phys.items():
    labels[k] = str(v - body0 + 1) if v >= body0 else roman(v)  # cover = physical 0, front matter starts at i
need = [h['id'] for h in man['headings']] + [f['id'] for f in man['figures']] + [t['id'] for t in man['tables']]
miss = [n for n in need if n not in labels]
json.dump(labels, open(out, 'w'), indent=0)
print('pages', len(r.pages), 'dests', len(phys), 'body starts at physical', body0 + 1, 'missing', miss[:10], len(miss))
# monotonic check for body headings
seq = [phys[h['id']] for h in man['headings'] if h['id'] in phys]
print('monotonic', all(a <= b for a, b in zip(seq, seq[1:])))
