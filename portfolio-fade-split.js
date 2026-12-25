/* Phones: media fade in one by one.
   On desktop, a row of cards (two-col, three-col, photo pairs, ad grids…) fades in
   as one set. On phones most of those rows stack into a single column, so each
   piece should get its own fade as it reaches the screen. This runs before each
   page's fade-in observer: any .fade-in row whose media now sit on separate lines
   hands its .fade-in class to each piece, using the row's own fade timing.
   Rows whose pieces stay side by side (swipe carousels) and text blocks are left
   alone. Loaded on every project page; see BRAND_SYSTEM.md. */
(function () {
  if (!window.matchMedia || !matchMedia('(max-width: 768px)').matches) return;

  var MEDIA = 'img, video, picture, svg, canvas, iframe';

  function visibleChildren(el) {
    return Array.prototype.filter.call(el.children, function (c) {
      if (/^(SCRIPT|STYLE|TEMPLATE|SOURCE|TRACK)$/.test(c.tagName)) return false;
      return c.offsetWidth > 0 || c.offsetHeight > 0;
    });
  }

  function hasMedia(el) {
    return el.matches(MEDIA) || !!el.querySelector(MEDIA);
  }

  /* The pieces of a row: its children, or a lone wrapper's children (marquee tracks). */
  function piecesOf(row) {
    var kids = visibleChildren(row);
    while (kids.length === 1 && visibleChildren(kids[0]).length > 1) kids = visibleChildren(kids[0]);
    return kids;
  }

  function stacks(pieces) {
    var tops = pieces.map(function (p) { return Math.round(p.getBoundingClientRect().top); });
    return tops.some(function (t) { return Math.abs(t - tops[0]) > 4; });
  }

  document.querySelectorAll('.fade-in').forEach(function (row) {
    if (row.closest('header')) return;
    if (row.querySelector('.fade-in')) return;          // already split by hand
    var pieces = piecesOf(row);
    if (pieces.length < 2) return;
    if (!pieces.every(hasMedia)) return;                 // text blocks keep one fade
    if (!stacks(pieces)) return;                         // side by side: one set

    var transition = getComputedStyle(row).transition;

    /* Swap the class instantly (no animation): otherwise the row would fade
       in and the pieces fade out at load before their own reveal. */
    row.style.transition = 'none';
    pieces.forEach(function (piece) { piece.style.transition = 'none'; });
    row.classList.remove('fade-in');
    pieces.forEach(function (piece) { piece.classList.add('fade-in', 'fade-split'); });
    void row.offsetHeight;                               // apply the hidden start state now
    row.style.transition = '';

    pieces.forEach(function (piece) {
      /* The row's fade timing, without losing the piece's own hover transition
         afterwards (e.g. .content img hover scale). */
      piece.style.transition = transition;
      piece.addEventListener('transitionend', function done(e) {
        if (e.target !== piece || e.propertyName !== 'opacity') return;
        piece.style.transition = '';
        piece.removeEventListener('transitionend', done);
      });
    });
  });
})();
