/* Linear Algebra for Data Science — exact fractions, small-matrix helpers and the row-operation workbench used by the labs */
(function () {
  'use strict';
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

  /* ---------- exact fractions ---------- */
  class Fr {
    constructor(n, d = 1) {
      if (d === 0) throw new Error('division by zero');
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d); this.n = n / g; this.d = d / g;
      if (Object.is(this.n, -0)) this.n = 0;
    }
    static of(x) { return x instanceof Fr ? x : Fr.parse(String(x)); }
    static parse(s) {
      s = String(s).trim().replace(/−/g, '-');
      if (s === '') return null;
      let m = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
      if (m) return +m[2] === 0 ? null : new Fr(+m[1], +m[2]);
      m = /^([+-]?)(\d*)\.?(\d*)$/.exec(s);
      if (m && (m[2] || m[3])) {
        const dec = m[3] || '', d = 10 ** dec.length;
        const n = +((m[2] || '0') + dec);
        return new Fr(m[1] === '-' ? -n : n, d);
      }
      return null;
    }
    add(o) { o = Fr.of(o); return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = Fr.of(o); return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = Fr.of(o); return new Fr(this.n * o.n, this.d * o.d); }
    div(o) { o = Fr.of(o); return new Fr(this.n * o.d, this.d * o.n); }
    neg() { return new Fr(-this.n, this.d); }
    inv() { return new Fr(this.d, this.n); }
    get zero() { return this.n === 0; }
    get one() { return this.n === 1 && this.d === 1; }
    eq(o) { o = Fr.of(o); return this.n === o.n && this.d === o.d; }
    sign() { return Math.sign(this.n); }
    num() { return this.n / this.d; }
    toString() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
  }
  const F = (n, d) => new Fr(n, d);

  /* ---------- matrices (arrays of rows of Fr) ---------- */
  const M = {
    of: rows => rows.map(r => r.map(Fr.of)),
    clone: A => A.map(r => r.slice()),
    eye: n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => F(i === j ? 1 : 0))),
    zeros: (m, n) => Array.from({ length: m }, () => Array.from({ length: n }, () => F(0))),
    T: A => A[0].map((_, j) => A.map(r => r[j])),
    add: (A, B) => A.map((r, i) => r.map((v, j) => v.add(B[i][j]))),
    sub: (A, B) => A.map((r, i) => r.map((v, j) => v.sub(B[i][j]))),
    scale: (c, A) => A.map(r => r.map(v => v.mul(c))),
    mul: (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s.add(v.mul(B[k][j])), F(0)))),
    eq: (A, B) => A.length === B.length && A.every((r, i) => r.length === B[i].length && r.every((v, j) => v.eq(B[i][j]))),
    trace: A => A.reduce((s, r, i) => s.add(r[i]), F(0)),
    str: A => A.map(r => r.map(v => v.toString())),
    hstack: (A, B) => A.map((r, i) => r.concat(B[i])),
    minor(A, i, j) { return A.filter((_, r) => r !== i).map(r => r.filter((_, c) => c !== j)); },
    det(A) {
      const n = A.length; if (n === 1) return A[0][0];
      if (n === 2) return A[0][0].mul(A[1][1]).sub(A[0][1].mul(A[1][0]));
      let B = M.clone(A), d = F(1);
      for (let c = 0; c < n; c++) {
        let p = c; while (p < n && B[p][c].zero) p++;
        if (p === n) return F(0);
        if (p !== c) { [B[p], B[c]] = [B[c], B[p]]; d = d.neg(); }
        d = d.mul(B[c][c]);
        for (let r = c + 1; r < n; r++) { const f = B[r][c].div(B[c][c]); if (!f.zero) B[r] = B[r].map((v, k) => v.sub(f.mul(B[c][k]))); }
      }
      return d;
    },
    cof(A, i, j) { const m = M.det(M.minor(A, i, j)); return (i + j) % 2 ? m.neg() : m; },
    inv(A) {
      const n = A.length; let B = M.hstack(A, M.eye(n));
      B = M.rref(B, n);
      for (let i = 0; i < n; i++) if (!B[i][i].one) return null;
      return B.map(r => r.slice(n));
    },
    /* Gauss–Jordan on the first k columns (all of them if k is omitted) */
    rref(A, k) {
      let B = M.clone(A), op;
      while ((op = M.nextOp(B, k))) B = M.apply(B, op);
      return B;
    },
    /* the next Gauss–Jordan step from the current state, or null when the first k columns are in reduced row-echelon form */
    nextOp(A, k) {
      const m = A.length, n = k || A[0].length; let r = 0;
      for (let c = 0; c < n && r < m; c++) {
        let p = r; while (p < m && A[p][c].zero) p++;
        if (p === m) continue;
        if (p !== r) return { t: 'swap', i: r, j: p };
        if (!A[r][c].one) return { t: 'scale', i: r, k: A[r][c].inv() };
        for (let q = 0; q < m; q++) if (q !== r && !A[q][c].zero) return { t: 'add', i: q, j: r, k: A[q][c].neg() };
        r++;
      }
      return null;
    },
    apply(A, op) {
      const B = M.clone(A);
      if (op.t === 'swap') [B[op.i], B[op.j]] = [B[op.j], B[op.i]];
      else if (op.t === 'scale') B[op.i] = B[op.i].map(v => v.mul(op.k));
      else B[op.i] = B[op.i].map((v, c) => v.add(op.k.mul(B[op.j][c])));
      return B;
    },
    /* echelon checks on the first k columns */
    leadCol(row, k) { for (let c = 0; c < k; c++) if (!row[c].zero) return c; return -1; },
    isREF(A, k) {
      k = k || A[0].length; let last = -1, seenZero = false;
      for (const row of A) {
        const c = M.leadCol(row, k);
        if (c < 0) { seenZero = true; continue; }
        if (seenZero || c <= last || !row[c].one) return false;
        last = c;
      }
      return true;
    },
    isRREF(A, k) {
      k = k || A[0].length; if (!M.isREF(A, k)) return false;
      return A.every((row, i) => { const c = M.leadCol(row, k); return c < 0 || A.every((r2, q) => q === i || r2[c].zero); });
    }
  };

  const sub = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const opText = op => {
    const R = i => 'R' + sub(i + 1);
    if (op.t === 'swap') return `${R(op.i)} ↔ ${R(op.j)}`;
    if (op.t === 'scale') return `${R(op.i)} → ${fmtK(op.k)}${R(op.i)}`;
    const neg = op.k.sign() < 0, a = neg ? op.k.neg() : op.k;
    return `${R(op.i)} → ${R(op.i)} ${neg ? '−' : '+'} ${a.one ? '' : fmtK(a)}${R(op.j)}`;
  };
  const fmtK = k => k.n === -1 && k.d === 1 ? '−' : (k.d === 1 ? String(k.n) : `(${k})`).replace(/-/g, '−');

  /* ---------- small UI helpers ---------- */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* an editable grid of number boxes */
  function matInput(host, m, n, vals, o = {}) {
    host.innerHTML = '';
    const g = document.createElement('span'); g.className = 'mx-in';
    g.style.gridTemplateColumns = `repeat(${n},auto)`;
    const ins = [];
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
      const t = document.createElement('input'); t.type = 'text'; t.inputMode = 'decimal'; t.spellcheck = false;
      t.value = vals && vals[i] && vals[i][j] !== undefined ? String(vals[i][j]) : '0';
      t.setAttribute('aria-label', `${o.name || 'entry'} row ${i + 1} column ${j + 1}`);
      if (o.aug !== undefined && j === o.aug) t.className = 'aug';
      g.appendChild(t); ins.push(t);
    }
    host.appendChild(g);
    const api = {
      el: g,
      get() { const out = []; for (let i = 0; i < m; i++) { const r = []; for (let j = 0; j < n; j++) { const v = Fr.parse(ins[i * n + j].value); ins[i * n + j].style.borderColor = v ? '' : 'var(--coral)'; if (!v) return null; r.push(v); } out.push(r); } return out; },
      set(v) { for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) ins[i * n + j].value = String(v[i][j]); },
      on(fn) { ins.forEach(t => t.addEventListener('input', fn)); }
    };
    return api;
  }
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const randMat = (m, n, a = -4, b = 5) => Array.from({ length: m }, () => Array.from({ length: n }, () => F(randInt(a, b))));
  /* random n×n integer matrix with determinant ±1 (so its inverse has whole numbers too) */
  function niceInvertible(n, spread = 2) {
    let A = M.eye(n);
    for (let s = 0; s < n * 3; s++) {
      const i = randInt(0, n - 1); let j = randInt(0, n - 1); if (i === j) j = (j + 1) % n;
      A = M.apply(A, { t: 'add', i, j, k: F(randInt(-spread, spread) || 1) });
    }
    if (Math.random() < .5) { const i = randInt(0, n - 2); A = M.apply(A, { t: 'swap', i, j: i + 1 }); }
    return A;
  }

  /* ---------- the row-operation workbench ----------
     LA.workbench(host, { A, aug, mode: 'inverse' | 'system', vars, presets: [{name, A}] })
     A: starting matrix (Fr), aug: index of the first column right of the bar */
  function workbench(host, o) {
    const DS_MX = window.DS_MX;
    let cur, hist = [], k = o.aug, start;
    const vars = o.vars || ['x₁', 'x₂', 'x₃', 'x₄', 'x₅'];
    host.innerHTML = `
      ${o.presets ? `<div class="row"><span class="small muted">start from:</span>${o.presets.map((p, i) => `<button class="btn" data-p="${i}" type="button">${p.name}</button>`).join('')}</div>` : ''}
      <div class="work wb-m"></div>
      <div class="row">
        <select class="txt wb-t" aria-label="row operation">
          <option value="add">add a multiple of a row to another row</option>
          <option value="scale">multiply a row by a nonzero number</option>
          <option value="swap">swap two rows</option>
        </select>
      </div>
      <div class="row wb-args"></div>
      <div class="row">
        <button class="btn primary wb-go" type="button">apply ▸</button>
        <button class="btn wb-undo" type="button">↶ undo</button>
        <button class="btn wb-hint" type="button">💡 hint</button>
        <button class="btn wb-auto" type="button">do the next step for me</button>
        <button class="btn wb-reset" type="button">↺ start over</button>
      </div>
      <div class="msg wb-msg"></div>
      <div class="log wb-log" aria-live="polite"></div>`;
    const q = s => host.querySelector(s);
    const m = () => cur.length;
    const rowOpts = sel => Array.from({ length: m() }, (_, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>R${sub(i + 1)}</option>`).join('');
    function args() {
      const t = q('.wb-t').value, a = q('.wb-args');
      if (t === 'swap') a.innerHTML = `swap <select class="txt wb-i">${rowOpts(0)}</select> and <select class="txt wb-j">${rowOpts(1)}</select>`;
      else if (t === 'scale') a.innerHTML = `multiply <select class="txt wb-i">${rowOpts(0)}</select> by <input class="txt wb-k" value="1/2" size="5" aria-label="factor">`;
      else a.innerHTML = `<select class="txt wb-i">${rowOpts(1)}</select> → itself + <input class="txt wb-k" value="-1" size="5" aria-label="multiple"> × <select class="txt wb-j">${rowOpts(0)}</select>`;
    }
    function read() {
      const t = q('.wb-t').value, i = +q('.wb-i').value, j = q('.wb-j') ? +q('.wb-j').value : null;
      const kk = q('.wb-k') ? Fr.parse(q('.wb-k').value) : null;
      if (t === 'swap') return i === j ? { err: 'Pick two different rows.' } : { t, i, j };
      if (!kk) return { err: 'Type a number such as 2, -3 or 1/2.' };
      if (t === 'scale') return kk.zero ? { err: 'Multiplying a row by 0 is not allowed: it would destroy information and cannot be undone.' } : { t, i, k: kk };
      if (i === j) return { err: 'Add a multiple of a <em>different</em> row.' };
      return kk.zero ? { err: 'Adding 0 × a row changes nothing.' } : { t, i, j, k: kk };
    }
    function status() {
      const left = cur.map(r => r.slice(0, k)), n = k;
      if (o.mode === 'inverse') {
        const zeroRow = left.findIndex(r => r.every(v => v.zero));
        if (zeroRow >= 0) return ['bad', `Row ${zeroRow + 1} of the left half is all zeros. The left side can never become I, so <b>A is singular</b>: it has no inverse.`];
        if (M.eq(left, M.eye(n))) return ['ok', `The left half is <b>I</b>, so the right half is <b>A⁻¹</b>:` + DS_MX(M.str(cur.map(r => r.slice(n))))];
        return ['info', 'Goal: turn the left half into the identity matrix I. Whatever you do to the left also happens to the right.'];
      }
      const bad = cur.findIndex(r => r.slice(0, k).every(v => v.zero) && !r[k].zero);
      if (bad >= 0) return ['bad', `Row ${bad + 1} reads <span class="mono">0 = ${String(cur[bad][k]).replace("-", "−")}</span>, which is false. The system is <b>inconsistent: no solution</b>.`];
      if (M.isRREF(cur, k)) return ['ok', 'Reduced row-echelon form. ' + solution()];
      if (M.isREF(cur, k)) return ['info', '<b>Row-echelon form</b> — you could stop here and back-substitute (Gaussian elimination), or keep going to reduced row-echelon form (Gauss–Jordan).'];
      return ['info', 'Goal: leading 1s in a staircase, zeros below them (row-echelon form), then zeros above them too (reduced).'];
    }
    function solution() {
      const piv = [];
      cur.forEach(r => { const c = M.leadCol(r, k); if (c >= 0) piv.push(c); });
      const free = []; for (let c = 0; c < k; c++) if (!piv.includes(c)) free.push(c);
      const par = ['t', 's', 'u', 'w'];
      const name = c => free.includes(c) ? par[free.indexOf(c)] : null;
      const out = [];
      for (let c = 0; c < k; c++) {
        if (free.includes(c)) { out.push(`${vars[c]} = ${name(c)}`); continue; }
        const r = cur.find(row => M.leadCol(row, k) === c);
        let s = r[k].zero && free.some(f => !r[f].zero) ? '' : r[k].toString();
        free.forEach(f => { if (r[f].zero) return; const a = r[f].neg(); const neg = a.sign() < 0, ab = neg ? a.neg() : a; const term = (ab.one ? '' : ab.toString()) + name(f); s += s === '' ? (neg ? '−' : '') + term : (neg ? ' − ' : ' + ') + term; });
        out.push(`${vars[c]} = ${s}`);
      }
      const txt = out.join(', ').replace(/-/g, '−');
      return free.length ? `<b>Infinitely many solutions</b> (${free.map(f => name(f)).join(', ')} can be any number): <span class="mono">${txt}</span>` : `<b>Exactly one solution:</b> <span class="mono">${txt}</span>`;
    }
    function draw(last) {
      const nxt = last ? null : null;
      q('.wb-m').innerHTML = DS_MX(M.str(cur), { aug: o.mode === 'inverse' || o.mode === 'system' ? k : undefined, cell: (i, j) => last && last.i === i ? 'hr' : (last && last.j === i && last.t !== 'swap' ? 'hc' : '') });
      const [c, t] = status();
      const mm = q('.wb-msg'); mm.className = 'msg wb-msg ' + c; mm.innerHTML = t;
      q('.wb-log').innerHTML = hist.length ? hist.map((h, n) => `${n + 1}. ${opText(h.op)}`).join('\n') : '<span class="muted">Your row operations will be listed here.</span>';
      q('.wb-undo').disabled = !hist.length;
      const done = o.mode === 'inverse' ? (M.eq(cur.map(r => r.slice(0, k)), M.eye(k)) || cur.some(r => r.slice(0, k).every(v => v.zero))) : (M.isRREF(cur, k) || cur.some(r => r.slice(0, k).every(v => v.zero) && !r[k].zero));
      q('.wb-auto').disabled = q('.wb-hint').disabled = done;
      args();
    }
    function load(A) { start = M.clone(A); cur = M.clone(A); hist = []; draw(); }
    function doOp(op) { hist.push({ op, before: cur }); cur = M.apply(cur, op); draw(op); }
    q('.wb-t').addEventListener('change', args);
    q('.wb-go').addEventListener('click', () => { const op = read(); if (op.err) { const mm = q('.wb-msg'); mm.className = 'msg wb-msg bad'; mm.innerHTML = op.err; return; } doOp(op); });
    q('.wb-undo').addEventListener('click', () => { const h = hist.pop(); if (h) { cur = h.before; draw(); } });
    q('.wb-reset').addEventListener('click', () => load(start));
    q('.wb-hint').addEventListener('click', () => {
      const op = M.nextOp(cur, k); if (!op) return;
      const why = op.t === 'swap' ? 'the pivot position holds a 0, so bring up a row that has a nonzero entry there' : op.t === 'scale' ? 'make the pivot a leading 1' : 'make the entry in the pivot column 0';
      const mm = q('.wb-msg'); mm.className = 'msg wb-msg info'; mm.innerHTML = `Try <b class="mono">${opText(op)}</b> — ${why}.`;
    });
    q('.wb-auto').addEventListener('click', () => { const op = M.nextOp(cur, k); if (op) doOp(op); });
    if (o.presets) host.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { const p = o.presets[+b.dataset.p]; load(typeof p.A === 'function' ? p.A() : p.A); }));
    load(o.A);
    return { load };
  }

  window.LA = { Fr, F, M, sub, opText, matInput, randInt, randMat, niceInvertible, workbench, esc };
})();
