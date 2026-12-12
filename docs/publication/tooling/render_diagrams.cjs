// Renders every ```mermaid block of a Markdown file to figure-NN.mmd/.svg/.png (Mermaid 11, headless Chromium).
// SVG output uses plain-text labels (htmlLabels:false) and inlined computed styles so that Word and
// LibreOffice draw it correctly (they ignore <foreignObject> and <style> inside embedded SVG).
// Usage: node render_diagrams.cjs <markdown> <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const md = fs.readFileSync(process.argv[2], 'utf8');
const OUT = process.argv[3];
const blocks = [...md.matchAll(/```mermaid\n([\s\S]*?)```/g)].map(m => m[1]);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 3, viewport: { width: 1400, height: 1000 } });
  await p.setContent('<html><body style="margin:0;background:#fff"><div id="c" style="display:inline-block;padding:12px;background:#fff"></div></body></html>');
  await p.addScriptTag({ path: __dirname + '/node_modules/mermaid/dist/mermaid.min.js' });
  const meta = [];
  for (let i = 0; i < blocks.length; i++) {
    const n = String(i + 1).padStart(2, '0');
    fs.writeFileSync(`${OUT}/figure-${n}.mmd`, blocks[i]);
    const res = await p.evaluate(async ([code, i]) => {
      mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'strict',
        themeVariables: { fontFamily: 'Arial, Liberation Sans, sans-serif', fontSize: '15px',
          primaryColor: '#E9EFF7', primaryBorderColor: '#1F3864', primaryTextColor: '#1A1A1A',
          lineColor: '#44546A', secondaryColor: '#F3F5F8', tertiaryColor: '#FFFFFF',
          clusterBkg: '#F7F9FC', clusterBorder: '#8EA9DB', noteBkgColor: '#FFF7E0', noteBorderColor: '#C9A227',
          actorBkg: '#E9EFF7', actorBorder: '#1F3864', signalColor: '#333333', signalTextColor: '#1A1A1A', labelBoxBkgColor: '#E9EFF7' },
        htmlLabels: false, flowchart: { htmlLabels: false, useMaxWidth: false }, sequence: { useMaxWidth: false }, er: { useMaxWidth: false } });
      const { svg } = await mermaid.render('m' + i, code);
      document.getElementById('c').innerHTML = svg;
      const el = document.querySelector('#c svg');
      const props = ['fill-opacity','stroke-opacity','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','font-family','font-size','font-weight','font-style','text-anchor','dominant-baseline','alignment-baseline','visibility','display'];
      const all = [...el.querySelectorAll('*')];
      const computed = all.map(node => {
        const tag = node.tagName.toLowerCase();
        if (['style','defs','title','desc','marker'].includes(tag) || node.closest('marker')) return null;
        const cs = getComputedStyle(node); const o = {};
        for (const pr of props) o[pr] = cs.getPropertyValue(pr);
        return o;
      });
      const mk = [...el.querySelectorAll('marker *')].map(m => { const cs = getComputedStyle(m); return [m, cs.getPropertyValue('fill'), cs.getPropertyValue('stroke'), cs.getPropertyValue('stroke-width')]; });
      const toHex = (node, pr, v) => {
        const m = v.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
        if (!m) return v;
        const a = m[4] === undefined ? 1 : parseFloat(m[4]);
        if (a === 0) return 'none';
        if (a < 1) node.setAttribute(pr + '-opacity', String(a));
        return '#' + [m[1], m[2], m[3]].map(x => Math.round(+x).toString(16).padStart(2, '0')).join('');
      };
      all.forEach((node, i) => {
        const o = computed[i]; if (!o) return;
        for (const pr of props) {
          let v = o[pr]; if (!v) continue;
          if (pr === 'font-family') v = 'Arial, Liberation Sans, sans-serif';
          if (pr === 'fill' || pr === 'stroke') v = toHex(node, pr, v);
          if ((pr === 'fill-opacity' || pr === 'stroke-opacity') && node.hasAttribute(pr)) continue;
          node.setAttribute(pr, v);
        }
        const tg = node.tagName.toLowerCase();
        if (tg === 'text' || tg === 'tspan') { node.setAttribute('stroke', 'none'); node.removeAttribute('stroke-width'); }
        node.removeAttribute('style'); node.removeAttribute('class');
      });
      mk.forEach(([m, f, st, sw]) => { if (f) m.setAttribute('fill', toHex(m, 'fill', f)); if (st) m.setAttribute('stroke', toHex(m, 'stroke', st)); if (sw) m.setAttribute('stroke-width', sw); m.removeAttribute('class'); });
      el.querySelectorAll('style').forEach(x => x.remove());
      const r = el.getBoundingClientRect();
      el.setAttribute('width', Math.ceil(r.width)); el.setAttribute('height', Math.ceil(r.height));
      el.removeAttribute('style');
      return { svg: new XMLSerializer().serializeToString(el), w: r.width, h: r.height };
    }, [blocks[i], i]);
    fs.writeFileSync(`${OUT}/figure-${n}.svg`, res.svg);
    const box = await p.locator('#c').boundingBox();
    await p.setViewportSize({ width: Math.ceil(Math.max(1400, box.width + 40)), height: Math.ceil(Math.max(1000, box.height + 40)) });
    await p.locator('#c').screenshot({ path: `${OUT}/figure-${n}.png` });
    meta.push({ n, first: blocks[i].split('\n')[0], w: Math.round(box.width), h: Math.round(box.height) });
  }
  console.log(meta.map(m => `${m.n} ${m.first} ${m.w}x${m.h}`).join('\n'));
  await b.close();
})();
