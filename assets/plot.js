/* Shared helpers for the 2-D vector labs (chapters 6–10).
   Every plot uses a 360 × 300 viewBox; P maps maths coordinates to SVG pixels. */
(function () {
  const COLS = { b: 'var(--py-blue)', g: 'var(--green)', c: 'var(--coral)', k: 'var(--ink)', f: 'var(--faint)', y: '#c98300' };
  const m = v => String(v).replace(/(^|[^\w.])-/g, '$1−');
  const fmt = (x, d = 2) => m(+(+x).toFixed(d));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const defs = id => '<defs>' + Object.entries(COLS).map(([k, c]) => `<marker id="${id}-${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:${c}"/></marker>`).join('') + '</defs>';
  function plane(S, ox, oy) {
    let g = '<g class="grid">';
    for (let x = ((ox % S) + S) % S; x <= 360; x += S) g += `<line x1="${x}" y1="0" x2="${x}" y2="300"/>`;
    for (let y = ((oy % S) + S) % S; y <= 300; y += S) g += `<line x1="0" y1="${y}" x2="360" y2="${y}"/>`;
    return g + `</g><line class="axis" x1="0" y1="${oy}" x2="360" y2="${oy}"/><line class="axis" x1="${ox}" y1="0" x2="${ox}" y2="300"/>`;
  }
  function arrow(id, P, a, b, k, extra = '') {
    const [x1, y1] = P(a), [x2, y2] = P(b);
    if (Math.hypot(x2 - x1, y2 - y1) < 2) return '';
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${COLS[k]};stroke-width:2.6;fill:none;${extra}" marker-end="url(#${id}-${k})"/>`;
  }
  const seg = (P, a, b, style) => `<line x1="${P(a)[0]}" y1="${P(a)[1]}" x2="${P(b)[0]}" y2="${P(b)[1]}" style="${style}"/>`;
  const poly = (P, pts, cls, style = '') => `<polygon class="${cls}" points="${pts.map(p => P(p).join(',')).join(' ')}" style="${style}"/>`;
  const label = (P, p, txt, k, dx = 8, dy = -8) => `<text class="lab2" x="${P(p)[0] + dx}" y="${P(p)[1] + dy}" style="fill:${COLS[k]}">${txt}</text>`;
  // a see-through ring around an arrowhead: the head stays visible while it is the drag handle
  const dot = (P, p, i, cls) => `<circle class="pt ${cls}" data-i="${i}" cx="${P(p)[0]}" cy="${P(p)[1]}" r="10" style="fill-opacity:.22;stroke:${COLS[cls] || COLS.c};stroke-width:2"/>`;
  // a full line through the origin in direction d (drawn long enough to cross the plot)
  const line = (P, d, style) => { const t = 60, n = Math.hypot(d[0], d[1]) || 1; return seg(P, [-t * d[0] / n, -t * d[1] / n], [t * d[0] / n, t * d[1] / n], style); };
  function draggable(svg, pts, toU, onMove) {
    let drag = -1;
    const pos = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * 360 / r.width, (e.clientY - r.top) * 300 / r.height]; };
    svg.addEventListener('pointerdown', e => { const c = e.target.closest('[data-i]'); if (c) { drag = +c.dataset.i; svg.setPointerCapture(e.pointerId); e.preventDefault(); } });
    svg.addEventListener('pointermove', e => { if (drag < 0) return; const p = toU(...pos(e), drag); if (p && (p[0] !== pts[drag][0] || p[1] !== pts[drag][1])) { pts[drag] = p; onMove(drag); } });
    svg.addEventListener('pointerup', () => { drag = -1; });
    svg.addEventListener('pointercancel', () => { drag = -1; });
  }
  // grid snapping: pixels -> maths coordinates rounded to `step`, kept inside [lo, hi]
  const snap = (S, ox, oy, lo, hi, step = 1) => (px, py) => [clamp(Math.round((px - ox) / S / step) * step, lo[0], hi[0]), clamp(Math.round((oy - py) / S / step) * step, lo[1], hi[1])];
  const col = v => window.DS_MX(v.map(x => [m(x)]));
  window.LP = { COLS, m, fmt, clamp, defs, plane, arrow, seg, poly, label, dot, line, draggable, snap, col };
})();
