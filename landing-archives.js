/* Landing page (and archives.html / photography.html): Archives / Photography reveal (the zoom viewer is portfolio-zoom.js), and the top bar's Work / Archives links,
   which glide the page to their section with the browser's own smooth scroll, the way the
   Banquet bottle-cap site's buttons move (scrollIntoView({ behavior: 'smooth' })). */
(function () {
  /* ── Scroll reveal (Archives only; the rest of the landing page has its own motion) ── */
  const fades = document.querySelectorAll('.archives .fade-in');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    }), { threshold: 0.1 });
    fades.forEach((el) => io.observe(el));
  } else {
    fades.forEach((el) => el.classList.add('visible'));
  }

  /* ── Work / Archives: smooth travel up and down the landing page ── */
  const header = document.getElementById('main-header');
  const nativeSmooth = 'scrollBehavior' in document.documentElement.style;

  function barHeight() { return header ? header.offsetHeight : 0; }

  /* Fallback for browsers without native smooth scrolling: cubic ease-out,
     the same curve as the Banquet site's quickScroll. */
  function easeTo(y) {
    const start = window.scrollY, delta = y - start;
    const duration = Math.min(1200, 400 + Math.abs(delta) * 0.06);
    const t0 = performance.now();
    (function step(now) {
      const p = Math.min((now - t0) / duration, 1);
      window.scrollTo(0, start + delta * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); else done();
    })(t0);
  }

  /* While the page glides, the bar stays on screen so the links remain in reach. */
  let doneTimer = 0, lastY = -1;
  /* After a jump the bar stays on screen until the visitor scrolls on their own
     (wheel, touch drag or keys); stray scroll events from the glide or late layout never hide it. */
  function hold() {
    window.__navHold = true;
    if (header) header.classList.remove('hidden');
    const release = () => { window.__navHold = false; ['wheel', 'touchmove', 'keydown'].forEach((t) => window.removeEventListener(t, release)); };
    setTimeout(() => ['wheel', 'touchmove', 'keydown'].forEach((t) => window.addEventListener(t, release, { passive: true })), 50);
  }
  if (location.hash === '#archives' || location.hash === '#photography') hold();   // arrived from another page's link

  function done() {
    window.__navScrolling = false;
    hold();
    window.removeEventListener('scroll', watch);
    if ('onscrollend' in window) window.removeEventListener('scrollend', done);
  }
  function watch() {                                  // no scrollend (older Safari): settle after 150ms still
    clearTimeout(doneTimer);
    doneTimer = setTimeout(() => { if (window.scrollY === lastY) done(); else { lastY = window.scrollY; watch(); } }, 150);
  }

  function glide(y) {
    y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
    if (Math.abs(y - window.scrollY) < 2) return;
    window.__navScrolling = true;
    window.__navHold = true;
    if (header) header.classList.remove('hidden');
    if (!nativeSmooth) { easeTo(y); return; }
    window.scrollTo({ top: y, behavior: 'smooth' });
    if ('onscrollend' in window) window.addEventListener('scrollend', done, { once: true });
    lastY = window.scrollY;
    window.addEventListener('scroll', watch, { passive: true });
    watch();
  }

  function targetFor(href) {
    let url;
    try { url = new URL(href, location.href); } catch (e) { return null; }
    const here = location.pathname.replace(/index\.html$/, '');
    if (url.pathname.replace(/index\.html$/, '') !== here) return null;   // another page: normal link
    if (url.hash === '#archives' || url.hash === '#photography') return document.getElementById(url.hash.slice(1));
    if (!url.hash || url.hash === '#work' || url.hash === '#top') return 'top';
    return null;
  }

  document.querySelectorAll('header nav a, .mobile-nav a, header .logo').forEach((a) => {
    a.addEventListener('click', (e) => {
      const t = targetFor(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      if (typeof window.closeMobileNav === 'function') window.closeMobileNav();
      if (history.replaceState) history.replaceState(null, '', t === 'top' ? location.pathname : '#' + t.id);
      requestAnimationFrame(() => glide(t === 'top' ? 0 : t.getBoundingClientRect().top + window.scrollY - barHeight()));
    });
  });
})();
