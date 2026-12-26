/* Landing page only: Archives section reveal + viewer, and the top bar's Work / Archives links,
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

  /* ── Viewer ── */
  const images = Array.from(document.querySelectorAll('.archive-media img'));
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const counter = document.getElementById('lightbox-counter');
  let current = 0;
  const phone = () => matchMedia('(max-width: 768px), (pointer: coarse)').matches;
  const full = (img) => img.getAttribute('src');                       // largest copy
  function show(i) {
    current = (i + images.length) % images.length;
    const img = images[current];
    lbImg.src = full(img);                                             // ≤2400px, safe for phones too
    lbImg.alt = img.alt;
    counter.textContent = (current + 1) + ' / ' + images.length;
  }
  window.openLightbox = function (i) {
    show(i);
    lb.classList.add('active');
    document.body.style.overflow = 'hidden';
  };
  window.closeLightbox = function () {
    lb.classList.remove('active');
    document.body.style.overflow = '';
  };
  window.navigateLightbox = function (d) { show(current + d); };
  images.forEach((img, i) => img.addEventListener('click', () => window.openLightbox(i)));
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('active')) return;
    if (e.key === 'Escape') window.closeLightbox();
    if (e.key === 'ArrowLeft') window.navigateLightbox(-1);
    if (e.key === 'ArrowRight') window.navigateLightbox(1);
  });
  lb.addEventListener('click', (e) => { if (e.target === lb) window.closeLightbox(); });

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
  function done() {
    window.__navScrolling = false;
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
    if (url.hash === '#archives') return document.getElementById('archives');
    if (!url.hash || url.hash === '#work' || url.hash === '#top') return 'top';
    return null;
  }

  document.querySelectorAll('header nav a, .mobile-nav a, header .logo').forEach((a) => {
    a.addEventListener('click', (e) => {
      const t = targetFor(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      if (typeof window.closeMobileNav === 'function') window.closeMobileNav();
      if (history.replaceState) history.replaceState(null, '', t === 'top' ? location.pathname : '#archives');
      requestAnimationFrame(() => glide(t === 'top' ? 0 : t.getBoundingClientRect().top + window.scrollY - barHeight()));
    });
  });
})();
