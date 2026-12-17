/* Linear Algebra for Data Science — page chrome, matrix notation, notebook cells, in-browser Python kernel, quizzes */
(function () {
  'use strict';

  const PAGES = [
    { id: 'home', href: 'index.html', short: 'Home', title: 'Home' },
    { id: 'l1', href: 'lecture1.html', short: 'Ch 1', title: 'Matrices & Matrix Algebra' },
    { id: 'l2', href: 'lecture2.html', short: 'Ch 2', title: 'The Inverse of a Matrix' },
    { id: 'l3', href: 'lecture3.html', short: 'Ch 3', title: 'Systems of Linear Equations' },
    { id: 'l4', href: 'lecture4.html', short: 'Ch 4', title: 'Determinants' },
    { id: 'l5', href: 'lecture5.html', short: 'Ch 5', title: 'Vectors' },
    { id: 'l6', href: 'lecture6.html', short: 'Ch 6', title: 'Norm, dot product & transformations' },
    { id: 'l7', href: 'lecture7.html', short: 'Ch 7', title: 'Vector spaces & subspaces' },
    { id: 'l8', href: 'lecture8.html', short: 'Ch 8', title: 'Span, independence & basis' },
    { id: 'l9', href: 'lecture9.html', short: 'Ch 9', title: 'Eigenvalues & PCA' },
    { id: 'l10', href: 'lecture10.html', short: 'Ch 10', title: 'Dot product applications' },
    { id: 'ref', href: 'reference.html', short: 'Formulas', title: 'Cheat sheet' }
  ];
  window.DS_PAGES = PAGES;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('linalg:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('linalg:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  window.DS_STORE = store;
  const saved = store.get('theme', null);
  if (saved) document.documentElement.setAttribute('data-theme', saved);
  const isDark = () => { const t = document.documentElement.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  window.DS_ESC = esc;

  /* ---------- chrome ---------- */
  function chrome() {
    const id = document.body.dataset.page || 'home';
    const bar = document.createElement('nav');
    bar.className = 'topbar';
    bar.innerHTML = `<a class="brand" href="index.html"><span class="prompt">Ax=b</span><span class="t">Linear Algebra for Data Science</span></a>
      <div class="links">${PAGES.map(p => `<a href="${p.href}" class="${p.id === id ? 'active' : ''}">${p.short}</a>`).join('')}</div>
      <button class="theme-btn" type="button" aria-label="Switch light or dark theme" title="Light / dark">◐</button>`;
    document.body.prepend(bar);
    { const L = $('.links', bar), a = $('a.active', L); if (a && L.scrollWidth > L.clientWidth) L.scrollLeft = a.offsetLeft - L.offsetLeft - (L.clientWidth - a.offsetWidth) / 2; }
    const prog = document.createElement('div'); prog.className = 'progress'; document.body.prepend(prog);
    $('.theme-btn', bar).addEventListener('click', () => { const n = isDark() ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', n); store.set('theme', n); });
    addEventListener('scroll', () => { const h = document.documentElement; prog.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%'; }, { passive: true });

    const i = PAGES.findIndex(p => p.id === id), nav = $('#lec-nav');
    if (nav && i > 0) {
      const prev = PAGES[i - 1], next = PAGES[i + 1];
      nav.className = 'lec-nav';
      nav.innerHTML = (prev ? `<a href="${prev.href}"><span>← previous</span>${prev.title}</a>` : '') + (next ? `<a class="next" href="${next.href}"><span>next →</span>${next.title}</a>` : '');
    }
    const f = document.createElement('footer'); f.className = 'site';
    f.innerHTML = 'Linear Algebra for Data Science — free interactive notes on the matrix maths behind data science.<br>Saved outputs come from running every cell with NumPy and SymPy in Python 3.12; every cell can also be re-run live in your browser.';
    document.body.appendChild(f);
    const v = store.get('visited', {}); v[id] = true; store.set('visited', v);
  }

  function toc() {
    const t = $('.toc'); if (!t) return;
    const secs = $$('.content > .section[id]');
    t.innerHTML = '<h4>on this page</h4>' + secs.map((s, k) => { const n = $('.sec-num', s); return `<a href="#${s.id}" data-id="${s.id}"><span class="n">${n ? n.textContent : k + 1}</span><span>${$('h2', s).textContent}</span></a>`; }).join('');
    const links = $$('a', t);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.dataset.id === e.target.id)); }), { rootMargin: '-20% 0px -70% 0px' });
    secs.forEach(s => io.observe(s));
  }

  /* ---------- matrix notation ----------
     <span class="mx" data-m="1 2; 3 4"></span>      rows split by ';', entries by spaces
     data-aug="2"   dashed bar before column 2 (0-based) for an augmented matrix
     data-hl="r0 c1 e1,2 d u l"   highlight row 0, column 1, entry (1,2), main diagonal; dim above / below it
     class="mx det"  vertical bars instead of brackets (a determinant) */
  function mxHTML(rows, o = {}) {
    const n = Math.max(...rows.map(r => r.length));
    const hl = (o.hl || '').split(/\s+/).filter(Boolean);
    const cls = (i, j) => {
      const c = [];
      if (o.aug !== undefined && o.aug !== null && o.aug !== '' && j === +o.aug) c.push('aug');
      hl.forEach(h => {
        if (h === 'r' + i) c.push('hr');
        else if (h === 'c' + j) c.push('hc');
        else if (h === 'e' + i + ',' + j) c.push('hx');
        else if (h === 'd' && i === j) c.push('hx');
        else if (h === 'u' && j > i) c.push('dim');
        else if (h === 'l' && j < i) c.push('dim');
      });
      if (o.cell) { const x = o.cell(i, j); if (x) c.push(x); }
      return c.join(' ');
    };
    const show = v => String(v).replace(/(^|[^\w])-/g, '$1−');
    return `<span class="mx${o.det ? ' det' : ''}${o.cls ? ' ' + o.cls : ''}" style="grid-template-columns:repeat(${n},auto)">` +
      rows.map((r, i) => r.map((v, j) => `<span class="${cls(i, j)}" data-i="${i}" data-j="${j}">${show(v)}</span>`).join('')).join('') + '</span>';
  }
  window.DS_MX = mxHTML;
  function staticMatrices() {
    $$('.mx[data-m]').forEach(el => {
      const rows = el.dataset.m.split(';').map(r => r.trim().split(/[\s,]+/).filter(x => x !== '').map(esc));
      const tmp = document.createElement('span');
      tmp.innerHTML = mxHTML(rows, { aug: el.dataset.aug, hl: el.dataset.hl, det: el.classList.contains('det') });
      const nu = tmp.firstChild;
      el.classList.forEach(c => nu.classList.add(c));
      if (el.title) nu.title = el.title;
      el.replaceWith(nu);
    });
  }

  /* ---------- Python highlighting ---------- */
  const KW = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
  const BI = new Set('print len range type isinstance hasattr getattr setattr super object int str float list dict set tuple sum min max sorted enumerate zip map filter next iter open repr id dir vars property staticmethod classmethod abs round any all bool input eval float breakpoint'.split(' '));
  function hl(src) {
    let o = '', i = 0; const n = src.length; let prevWord = '';
    while (i < n) {
      const c = src[i];
      if (c === '#') { let j = src.indexOf('\n', i); if (j < 0) j = n; o += `<span class="c">${esc(src.slice(i, j))}</span>`; i = j; continue; }
      const sm = /^([rRbBfF]{0,2})("""|'''|"|')/.exec(src.slice(i, i + 5));
      if (sm && (sm[1] === '' || /[A-Za-z]/.test(sm[1]))) {
        const q = sm[2], st = i; let j = i + sm[0].length;
        while (j < n && !src.startsWith(q, j)) { if (src[j] === '\\') j++; if (q.length === 1 && src[j] === '\n') break; j++; }
        j = Math.min(n, j + q.length);
        o += `<span class="s">${esc(src.slice(st, j))}</span>`; i = j; prevWord = ''; continue;
      }
      if (c === '@' && (i === 0 || src[i - 1] === '\n' || /\s/.test(src[i - 1]))) { const m = /^@[\w.]+/.exec(src.slice(i)); if (m) { o += `<span class="d">${esc(m[0])}</span>`; i += m[0].length; continue; } }
      if (/[0-9]/.test(c) && !/[\w]/.test(src[i - 1] || '')) { const m = /^[0-9][0-9_]*\.?[0-9_]*(e[+-]?\d+)?j?/i.exec(src.slice(i)); o += `<span class="n">${esc(m[0])}</span>`; i += m[0].length; continue; }
      if (/[A-Za-z_]/.test(c)) {
        const w = /^[A-Za-z_]\w*/.exec(src.slice(i))[0];
        let cls = '';
        if (KW.has(w)) cls = 'k';
        else if (prevWord === 'def' || prevWord === 'class') cls = 'f';
        else if (w === 'self' || w === 'cls') cls = 'sf';
        else if (BI.has(w) && src[i + w.length] === '(') cls = 'b';
        else if (/^__\w+__$/.test(w)) cls = 'b';
        o += cls ? `<span class="${cls}">${w}</span>` : w;
        prevWord = w; i += w.length; continue;
      }
      if (!/\s/.test(c)) prevWord = '';
      o += esc(c); i++;
    }
    return o;
  }
  window.DS_HL = hl;

  /* ---------- in-browser Python kernel (Pyodide) ---------- */
  const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const BOOT = `
import ast, io, sys, contextlib, traceback
_ns = {"__name__": "__main__"}
def _show(v):
    if isinstance(v, type):
        m = v.__module__
        return v.__qualname__ if m == "builtins" else f"{m}.{v.__qualname__}"
    return repr(v)
class OutputLimitError(Exception):
    pass
class _Cap(io.StringIO):
    LIMIT = 100_000
    def write(self, s):
        if self.tell() > self.LIMIT:
            raise OutputLimitError("the cell printed more than 100,000 characters (an endless loop of print?), so it was stopped")
        return super().write(s)
def _run_cell(src, inputs=None):
    import builtins
    feed = [str(v) for v in inputs] if inputs is not None else []
    def _input(prompt=""):
        if not feed:
            raise EOFError("this cell asks for input() - type a value in its input box")
        v = feed.pop(0)
        print(f"{prompt}{v}")
        return v
    real_input, builtins.input = builtins.input, _input
    out = _Cap()
    shown, err = None, None
    try:
        tree = ast.parse(src, "<cell>", "exec")
        last = None
        if tree.body and isinstance(tree.body[-1], ast.Expr):
            last = ast.Expression(tree.body.pop().value)
        with contextlib.redirect_stdout(out):
            exec(compile(tree, "<cell>", "exec"), _ns)
            if last is not None:
                val = eval(compile(last, "<cell>", "eval"), _ns)
                if val is not None:
                    shown = _show(val)
    except SyntaxError as e:
        err = f"{type(e).__name__}: {e.msg} (line {e.lineno})"
    except BaseException as e:
        err = f"{type(e).__name__}: {e}"
    finally:
        builtins.input = real_input
    txt = out.getvalue()
    if len(txt) > 20_000:
        txt = txt[:20_000] + chr(10) + "... (output cut)"
    return txt, shown, err
def _reset():
    _ns.clear(); _ns["__name__"] = "__main__"
`;
  const PKG_RE = /^\s*(import|from)\s+(numpy|pandas|matplotlib|scipy|sympy)/m;
  /* Python runs in a background worker, so a cell that never finishes (an
     infinite loop) can't freeze the page: it can be stopped, and is stopped
     automatically after LIMIT seconds. Stopping restarts Python. */
  const WORKER_SRC = 'const PYODIDE = ' + JSON.stringify(PYODIDE) + ', BOOT = ' + JSON.stringify(BOOT) + `;
let py = null;
const ready = (async () => {
  importScripts(PYODIDE + 'pyodide.js');
  py = await loadPyodide({ indexURL: PYODIDE });
  py.runPython(BOOT);
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ fatal: String((e && e.message) || e) }));
onmessage = async ev => {
  const { id, src, inputs, needPkgs, reset } = ev.data;
  try {
    await ready;
    if (reset) { py.runPython('_reset()'); postMessage({ id, result: { out: '', shown: null, err: null } }); return; }
    if (needPkgs) { postMessage({ id, phase: 'packages' }); await py.loadPackagesFromImports(src); }
    postMessage({ id, phase: 'running' });
    const pin = inputs ? py.toPy(inputs) : null;
    const r = py.globals.get('_run_cell')(src, pin); if (pin) pin.destroy();
    const [out, shown, err] = r.toJs(); r.destroy();
    postMessage({ id, result: { out, shown, err } });
  } catch (e) { postMessage({ id, error: String((e && e.message) || e) }); }
};`;
  const Kernel = {
    worker: null, loading: null, count: 0, seq: 0, epoch: 0, queue: Promise.resolve(), pill: null,
    pending: null, timer: null, tick: null, LIMIT: 30,
    status(s, msg) {
      if (!this.pill) return;
      $('.dot', this.pill).className = 'dot ' + s;
      $('.lbl', this.pill).textContent = msg;
      $('.stop', this.pill).hidden = !this.pending;
    },
    build() {
      const p = document.createElement('div'); p.className = 'kernel';
      p.innerHTML = '<span class="dot"></span><span class="lbl">Python: not started</span><button type="button" class="stop" hidden title="Stop the running cell (Python restarts)">■ stop</button><button type="button" class="rst" title="Clear all variables, like Jupyter\'s Restart kernel">restart</button>';
      document.body.appendChild(p); this.pill = p;
      $('.rst', p).addEventListener('click', () => this.restart());
      $('.stop', p).addEventListener('click', () => this.stop('stopped by you'));
    },
    onmsg(m) {
      const pd = this.pending;
      if (!pd || m.id !== pd.id) return;
      if (m.phase === 'packages') this.status('busy', 'Python: downloading packages…');
      else if (m.phase === 'running') this.startClock();
      else { this.clearClock(); this.pending = null; if (m.error) pd.reject(new Error(m.error)); else pd.resolve(m.result); }
    },
    startClock() {
      const t0 = Date.now();
      this.status('busy', 'Python: running…');
      this.tick = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        if (s >= 2) this.status('busy', `Python: running… ${s} s`);
      }, 1000);
      this.timer = setTimeout(() => this.stop(`stopped after ${this.LIMIT} s (an infinite loop?)`), this.LIMIT * 1000);
    },
    clearClock() { clearTimeout(this.timer); clearInterval(this.tick); this.timer = this.tick = null; },
    ensure() {
      if (this.loading) return this.loading;
      this.status('busy', 'Python: loading (first time ~10 MB)…');
      const w = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })));
      this.worker = w;
      this.loading = new Promise((res, rej) => {
        w.onmessage = e => { const m = e.data; if (m.ready) res(); else if (m.fatal) rej(new Error(m.fatal)); else this.onmsg(m); };
        w.onerror = e => { e.preventDefault(); rej(new Error('could not download Python (check your internet connection)')); };
      }).then(() => this.status('idle', 'Python 3.12: ready'),
        e => { w.terminate(); if (this.worker === w) { this.worker = null; this.loading = null; } this.status('err', 'Python: failed to load'); throw e; });
      return this.loading;
    },
    send(msg) {
      return new Promise((resolve, reject) => {
        const id = ++this.seq;
        this.pending = { id, resolve, reject };
        this.worker.postMessage(Object.assign({ id }, msg));
      });
    },
    run(src, inputs) {
      const epoch = this.epoch;
      const job = this.queue.then(async () => {
        if (epoch !== this.epoch) return { out: '', shown: null, err: null, n: 0, skipped: true };
        await this.ensure();
        const needPkgs = PKG_RE.test(src);
        const p = this.send({ src, inputs: inputs || null, needPkgs });
        this.status('busy', needPkgs ? 'Python: starting…' : 'Python: running…');
        const r = await p;
        if (!r.stopped) this.status('idle', 'Python 3.12: ready');
        return Object.assign(r, { n: ++this.count });
      });
      this.queue = job.catch(() => {});
      return job;
    },
    stop(reason) {
      const pd = this.pending;
      if (!pd) return;
      this.clearClock(); this.pending = null; this.epoch++;
      if (this.worker) this.worker.terminate();
      this.worker = null; this.loading = null; this.count = 0;
      $$('.cell').forEach(c => { const g = $('.gut', c); if (g && g.textContent !== 'In [*]:') g.textContent = 'In [ ]:'; });
      pd.resolve({ out: '', shown: null, stopped: true,
        err: `KeyboardInterrupt: ${reason}.\nPython was restarted, so variables from earlier cells are gone: use "⏫ run all above" to define them again.` });
      this.status('err', 'Python: stopped and restarted');
    },
    async restart() {
      if (this.pending) { this.stop('stopped by restart'); return; }
      if (!this.worker) return;
      await this.ensure();
      await this.send({ reset: true });
      this.count = 0;
      $$('.cell').forEach(c => { const g = $('.gut', c); if (g) g.textContent = 'In [ ]:'; });
      this.status('idle', 'Python 3.12: restarted');
    }
  };
  window.DS_KERNEL = Kernel;

  /* ---------- notebook cells ---------- */
  function cells() {
    const all = $$('.cell');
    all.forEach((cell, idx) => {
      const pre = $('pre.py', cell);
      const src = pre.textContent.replace(/^\n/, '').replace(/\s+$/, '');
      const o = $('pre.o', cell);
      const outTxt = o ? o.textContent.replace(/^\n/, '').replace(/\s+$/, '') : null;
      const outKind = o ? (o.classList.contains('err') ? 'err' : (o.dataset.out === 'expr' ? 'expr' : 'print')) : null;
      cell.dataset.src = src;
      const stdin = cell.dataset.input !== undefined ? `<div class="stdin"><span class="lbl" title="What you would type when input() asks. Change it and run again.">typed input ▸</span>${cell.dataset.input.split('|').map((v, k) => `<input class="txt" spellcheck="false" aria-label="typed input ${k + 1}" value="${esc(v)}" size="${Math.max(4, v.length + 1)}">`).join('')}</div>` : '';
      cell.innerHTML = `<div class="gut">In [ ]:</div><div class="box"><div class="bar"><span class="clab">${esc(cell.dataset.label || '')}</span>
        <button class="cbtn" data-a="edit" type="button" title="Edit the code">✎ edit</button>
        <button class="cbtn" data-a="above" type="button" title="Run every cell above this one, then this one">⏫ run all above</button>
        <button class="cbtn run" data-a="run" type="button" title="Run this cell (real Python)">▶ run</button></div>
        ${stdin}<pre>${hl(src)}</pre></div><div class="out"></div>`;
      const outEl = $('.out', cell);
      const show = (txt, kind, n, live) => {
        if (txt === null || txt === '') { outEl.innerHTML = ''; return; }
        const g = kind === 'expr' ? `Out[${n}]:` : '';
        outEl.innerHTML = `<div class="gut">${g}</div><pre class="${kind === 'err' ? 'err' : ''}">${esc(txt)}${live ? '<span class="live">● live</span>' : ''}</pre>`;
      };
      if (outTxt !== null) show(outTxt, outKind, idx + 1, false);
      const gut = $('.gut', cell);
      const runBtn = $('[data-a="run"]', cell);
      const runIt = async () => {
        const code = cell.classList.contains('editing') ? $('textarea', cell).value : cell.dataset.src;
        const ins = $$('.stdin input', cell).map(i => i.value);
        gut.textContent = 'In [*]:'; cell.classList.add('running'); runBtn.textContent = '■ stop'; runBtn.title = 'Stop this cell (Python restarts)';
        try {
          const r = await Kernel.run(code, ins.length ? ins : null);
          if (r.skipped) { gut.textContent = 'In [ ]:'; return r; }
          gut.textContent = r.stopped ? 'In [ ]:' : `In [${r.n}]:`;
          let txt = r.out.replace(/\s+$/, ''), kind = 'print';
          if (r.err) { txt = (txt ? txt + '\n' : '') + r.err; kind = 'err'; if (/NameError/.test(r.err)) txt += '\n\n(Tip: this cell uses something defined above — press "⏫ run all above".)'; }
          else if (r.shown !== undefined && r.shown !== null) { if (txt) { outEl.innerHTML = ''; txt += '\n' + r.shown; } else { kind = 'expr'; txt = r.shown; } }
          show(txt, kind, r.n, true);
          return r;
        } catch (e) { gut.textContent = 'In [ ]:'; show('Could not start Python in the browser: ' + e.message, 'err', 0, false); return { stopped: true }; }
        finally { cell.classList.remove('running'); runBtn.textContent = '▶ run'; runBtn.title = 'Run this cell (real Python)'; }
      };
      cell._run = runIt;
      runBtn.addEventListener('click', () => { if (cell.classList.contains('running')) Kernel.stop('stopped by you'); else runIt(); });
      $('[data-a="above"]', cell).addEventListener('click', async () => { for (const c of all.slice(0, idx + 1)) { const r = await c._run(); if (r && (r.stopped || r.skipped)) break; } });
      $('[data-a="edit"]', cell).addEventListener('click', e => {
        const box = $('.box', cell);
        if (cell.classList.toggle('editing')) {
          const ta = document.createElement('textarea'); ta.spellcheck = false; ta.value = cell.dataset.src;
          ta.rows = Math.min(30, ta.value.split('\n').length + 1);
          ta.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' && (ev.shiftKey || ev.ctrlKey)) { ev.preventDefault(); runIt(); }
            if (ev.key === 'Tab') { ev.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); }
          });
          $('pre', box).replaceWith(ta); ta.focus(); e.target.textContent = '✓ done';
        } else {
          const ta = $('textarea', box); cell.dataset.src = ta.value;
          const p = document.createElement('pre'); p.innerHTML = hl(ta.value); ta.replaceWith(p); e.target.textContent = '✎ edit';
        }
      });
    });
    if (all.length) Kernel.build();
  }

  /* ---------- quizzes ---------- */
  function quizzes() {
    $$('.quiz').forEach(qz => {
      const id = qz.dataset.id, qs = $$('.q', qz), sc = $('.quiz-score', qz);
      let done = 0, right = 0;
      const upd = () => { sc.textContent = done ? `${right} / ${qs.length}` : `${qs.length} questions`; if (done === qs.length) { const b = store.get('quiz', {}); b[id] = { right, total: qs.length }; store.set('quiz', b); } };
      qs.forEach(q => {
        const a = +q.dataset.a, opts = $$('.q-opt', q), fb = $('.q-fb', q), why = fb ? fb.innerHTML : '';
        opts.forEach((b, i) => b.addEventListener('click', () => {
          opts.forEach(x => (x.disabled = true)); opts[a].classList.add('right'); if (i !== a) b.classList.add('wrong');
          done++; if (i === a) right++;
          if (fb) { fb.innerHTML = (i === a ? '<b class="ok">Correct.</b> ' : '<b class="no">Not quite.</b> ') + why; fb.classList.add('show'); }
          upd();
        }));
      });
      const r = $('.quiz-reset', qz);
      if (r) r.addEventListener('click', () => { done = right = 0; qs.forEach(q => { $$('.q-opt', q).forEach(b => { b.disabled = false; b.classList.remove('right', 'wrong'); }); const f = $('.q-fb', q); if (f) f.classList.remove('show'); }); upd(); });
      upd();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    chrome(); staticMatrices(); toc(); cells(); quizzes();
    $$('pre.hl-py').forEach(p => { p.innerHTML = hl(p.textContent.replace(/^\n/, '').replace(/\s+$/, '')); });
    document.dispatchEvent(new Event('ds:ready'));
  });
})();
