/* Short-long rag for body copy (BRAND_SYSTEM.md §1).
   Left-aligned text, lines alternating shorter/longer, no stranded words on the last line.
   Breaks are measured in the visitor's own font and redone when the width changes.
   Opt out: data-rag="off", or data-rag-below="N" to run only when the text is narrower than N px. */
(function () {
  const MIN_CHARS = 70;      // shorter paragraphs are left alone
  const STRETCH = 1.11;      // a line may run this much past max-width to save a short last line
  const WEAK = /^(a|an|the|i|my|of|to|in|on|at|by|and|or|as)$/i;   // weak words to end a line on

  const own = new Map();     // max-widths set inline in the HTML

  function reset(p) {
    p.querySelectorAll('br.rag').forEach((b) => b.remove());
    p.normalize();
    p.style.maxWidth = own.get(p) || '';
    p.style.whiteSpace = '';
  }

  // Words with their measured left/right edges, grouped by the paragraph's own <br>s.
  function measure(p) {
    const groups = [[]];
    const range = document.createRange();
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let glued = false, node;
    while ((node = walk.nextNode())) {
      if (node.nodeType === 1) {
        if (node.tagName === 'BR' && getComputedStyle(node).display !== 'none') { groups.push([]); glued = false; }
        continue;
      }
      const re = /[^ \t\n\r\f]+/g;      // a non-breaking space joins words, so "could&nbsp;be" stays one unit
      let m;
      if (/^[ \t\n\r\f]/.test(node.data)) glued = false;
      while ((m = re.exec(node.data))) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        const g = groups[groups.length - 1];
        if (glued && g.length) { const w = g[g.length - 1]; w.right = r.right; w.text += m[0]; }
        else g.push({ node, at: m.index, left: r.left, right: r.right, text: m[0] });
        glued = re.lastIndex === node.data.length;
      }
    }
    return groups.filter((g) => g.length);
  }

  // Best set of breaks for one paragraph: every line count and both starting lengths are scored.
  function solve(words, base, limit) {
    const n = words.length;
    const width = (i, j) => words[j].right - words[i].left;
    if (width(0, n - 1) <= base) return [];
    const memo = new Map();
    // Cost of setting words i.. given the previous line's width; wantLong says which way this line goes.
    function from(i, prev, wantLong) {
      const key = i + '|' + Math.round(prev) + '|' + wantLong;
      if (memo.has(key)) return memo.get(key);
      let best = { cost: Infinity, breaks: null };
      for (let j = i; j < n; j++) {
        const w = width(i, j);
        if (w > limit) break;
        const last = j === n - 1;
        const tail = last ? 0 : width(j + 1, n - 1);
        if (!last && w < base * (tail <= base ? 0.5 : 0.72)) continue;
        let cost = 1.5;                                             // fewer lines is better
        if (last) {
          const r = w / base;
          if (r < 0.5) cost += 12 + (0.5 - r) * 60;                 // no little tail
          if (r > 1) cost += (r - 1) * 10;
        } else {
          const full = w / base - 0.97;
          cost += full * full * 22;
          if (WEAK.test(words[j].text)) cost += 0.35;
        }
        if (prev && !(last && w < prev * 0.94)) {
          const step = (wantLong ? w - prev : prev - w) / base;     // aim for about a 10% step
          cost += Math.pow((step - 0.1) / 0.1, 2) * 0.9 + (step < 0.03 ? 4 : 0);
        }
        if (last) { if (cost < best.cost) best = { cost, breaks: [] }; continue; }
        const rest = from(j + 1, w, !wantLong);
        if (rest.breaks && cost + rest.cost < best.cost) best = { cost: cost + rest.cost, breaks: [j + 1].concat(rest.breaks) };
      }
      memo.set(key, best);
      return best;
    }
    const shortFirst = from(0, 0, false), longFirst = from(0, 0, true);
    // from() flips wantLong for line 2, so "false" here means line 1 is short.
    const pick = shortFirst.cost <= longFirst.cost + 0.5 ? shortFirst : longFirst;
    return pick.breaks || [];
  }

  function rag(p) {
    reset(p);
    if (p.dataset.rag === 'off') return true;
    const base0 = parseFloat(getComputedStyle(p).maxWidth) || Infinity;
    if (base0 < Infinity) p.style.maxWidth = Math.round(base0 * STRETCH) + 'px';
    const limit = p.clientWidth;
    if (!limit) { reset(p); return false; }                         // hidden for now
    if (p.dataset.ragBelow && limit >= +p.dataset.ragBelow) { reset(p); return true; }
    const base = Math.min(base0, limit);
    p.style.width = limit + 'px';          // pinned, so the one-line measuring pass can't widen the page
    p.style.whiteSpace = 'nowrap';
    const groups = measure(p);
    p.style.whiteSpace = '';
    p.style.width = '';
    const at = [];
    groups.forEach((g) => solve(g, base, limit - 1).forEach((k) => at.push(g[k])));
    at.reverse().forEach((w) => {                                   // back to front keeps offsets valid
      const br = document.createElement('br');
      br.className = 'rag';
      const t = w.at ? w.node.splitText(w.at) : w.node;
      t.parentNode.insertBefore(br, t);
    });
    return true;
  }

  const all = Array.from(document.querySelectorAll('p'))
    .filter((p) => p.textContent.replace(/\s+/g, ' ').trim().length >= MIN_CHARS);
  all.forEach((p) => own.set(p, p.style.maxWidth));

  // Redo a paragraph whenever the column around it changes width: window resize,
  // photos loading beside it, or a hidden dialog/tab opening.
  const seen = new Map();
  const watch = new ResizeObserver((entries) => entries.forEach((e) => {
    const w = Math.round(e.contentRect.width);
    if (seen.get(e.target) === w) return;
    seen.set(e.target, w);
    all.forEach((p) => { if (p.parentElement === e.target) rag(p); });
  }));
  all.forEach(rag);
  new Set(all.map((p) => p.parentElement)).forEach((el) => watch.observe(el));
})();
