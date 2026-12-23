/* Every page with a viewer: a tap anywhere in the dark area closes it.
   Taps on the image or video itself (even where layers don't take taps), on buttons,
   and drags or pinches (panning, zooming, swiping) don't. */
(function () {
  const lb = document.getElementById('lightbox');
  if (!lb) return;
  let sx = 0, sy = 0, moved = false;
  lb.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; moved = false; }, true);
  lb.addEventListener('pointermove', (e) => {
    if (e.buttons && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) moved = true;
  }, true);
  lb.addEventListener('touchstart', (e) => { if (e.touches.length > 1) moved = true; }, { capture: true, passive: true });

  // A drag is never a tap: stop it before any page rule can treat it as one.
  lb.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); moved = false; } }, true);

  const onMedia = (x, y) => [...lb.querySelectorAll('img, video, canvas, picture, iframe')].some((m) => {
    const cs = getComputedStyle(m);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = m.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    let { left, top, width, height } = r;
    const nw = m.naturalWidth || m.videoWidth, nh = m.naturalHeight || m.videoHeight;
    if (cs.objectFit === 'contain' && nw && nh) {             // only the picture, not its letterbox bands
      const k = Math.min(width / nw, height / nh);
      left += (width - nw * k) / 2; top += (height - nh * k) / 2; width = nw * k; height = nh * k;
    }
    return x >= left && x <= left + width && y >= top && y <= top + height;
  });

  lb.addEventListener('click', (e) => {
    if (!lb.classList.contains('active')) return;              // the page already closed it
    if (e.target.closest('img, video, canvas, iframe, picture, button, a, input, select, label, .lb-formats, .lb-colors')) return;
    if (onMedia(e.clientX, e.clientY)) return;
    const close = lb.querySelector('.lightbox-close, #lb-close');
    if (close) close.click();
  });
})();
