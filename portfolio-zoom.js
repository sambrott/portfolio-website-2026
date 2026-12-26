/* Zoomable image viewer, every page (BRAND_SYSTEM.md).
   Clicking a viewer image opens it in PhotoSwipe (vendor/photoswipe, MIT): pinch, double-tap,
   scroll wheel or the zoom button to zoom, drag to pan, swipe or arrows between images, Esc to close.
   Videos and GIFs open in the same viewer, in page order with the photos: they play muted and
   looping (like on the page), pause when you swipe away, and a tap pauses or plays them.
   Items with their own controls (M³ format/colour switches, tilt crops, award icons) keep the
   page's own viewer. Loaded as a module, so until it has loaded the old viewer still works. */
import PhotoSwipe from './vendor/photoswipe/photoswipe.esm.min.js';

const SKIP = '[data-formats], [data-colors], .tilt-crop, .award-icon, .award-icons, .award-card, a, header, .lightbox, .award-lightbox, .pswp, .no-zoom';
const phone = () => matchMedia('(max-width: 768px), (pointer: coarse)').matches;

const MEDIA = 'main img, main video, .archives img, .archives video';

/* An image or video is a viewer item when the page shows it as clickable media. */
function isItem(img) {
  if (img instanceof HTMLVideoElement) {
    if (img.closest(SKIP) || img.hasAttribute('data-formats') || !img.closest('main, .archives')) return false;
    if (img.parentElement && img.parentElement.closest('[onclick]')) return false;
    const r = img.getBoundingClientRect();
    return r.width > 40 && r.height > 40;
  }
  if (!(img instanceof HTMLImageElement) || img.closest(SKIP)) return false;
  if (!img.closest('main, .archives')) return false;
  if (img.parentElement && img.parentElement.closest('[onclick]')) return false;   // inside something with its own action (award cards)
  if (!/^(pointer|zoom-in)$/.test(getComputedStyle(img).cursor)) return false;
  const r = img.getBoundingClientRect();
  return r.width > 40 && r.height > 40;
}

/* A video: the full-size source on laptops, the phone copy the page already chose on phones.
   Its real size (not the cropped box it fills on the page), scaled up to fill a big screen. */
function videoData(v) {
  const full = Array.from(v.querySelectorAll('source')).find((s) => !s.media);
  const src = (!phone() && full) ? full.src : (v.currentSrc || (full && full.src) || v.src);
  let w = v.videoWidth || +v.getAttribute('width');
  let h = v.videoHeight || +v.getAttribute('height');
  if (!w || !h) { const r = v.getBoundingClientRect(); w = r.width; h = r.height; }
  const k = Math.max(1, 1600 / Math.max(w, h));
  return { type: 'video', videoSrc: src, poster: v.getAttribute('poster') || '', width: Math.round(w * k), height: Math.round(h * k),
           alt: v.getAttribute('aria-label') || '', element: v };
}

/* The biggest copy we have, and its size in pixels (PhotoSwipe needs it up front). */
function itemData(img) {
  if (img instanceof HTMLVideoElement) return videoData(img);
  const ratio = (img.naturalWidth && img.naturalHeight)
    ? img.naturalHeight / img.naturalWidth
    : (+img.getAttribute('height') || 1) / (+img.getAttribute('width') || 1);
  let src = img.getAttribute('src');
  let w = +img.getAttribute('width') || img.naturalWidth || 1600;

  const set = img.getAttribute('srcset');
  if (set) {                                                   // largest srcset candidate
    let best = 0;
    set.trim().split(/,\s+/).forEach((part) => {
      const [u, d] = part.trim().split(/\s+/);
      const n = parseInt(d, 10);
      if (/w$/.test(d || '') && n > best) { best = n; if (!/res\.cloudinary\.com/.test(u)) src = u; }
    });
    if (best && !/res\.cloudinary\.com/.test(src)) w = best;
  }

  if (/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(src) && !/\.gif($|\?)/i.test(src)) {
    /* Cloudinary originals can be print size (too big for phones): ask for a capped copy. */
    const cap = phone() ? 1600 : 2560;
    const W = +img.getAttribute('width') || img.naturalWidth || cap;
    const H = Math.round(W * ratio);
    const k = Math.min(1, cap / Math.max(W, H));
    src = src.replace('/image/upload/', `/image/upload/f_auto,q_auto:good,c_limit,w_${cap},h_${cap}/`);
    w = Math.round(W * k);
  }
  return { src, width: w, height: Math.round(w * ratio), alt: img.alt, msrc: img.currentSrc || img.src, element: img };
}

function open(clicked) {
  const items = Array.from(document.querySelectorAll(MEDIA)).filter(isItem);
  const index = Math.max(0, items.indexOf(clicked));
  const pswp = new PhotoSwipe({
    dataSource: items.map(itemData),
    index,
    bgOpacity: 0.95,
    showHideAnimationType: 'zoom',
    maxZoomLevel: 4,
    secondaryZoomLevel: (z) => Math.min(4, Math.max(1, z.fit * 2.5)),   // first zoom: full detail (1:1), or 2.5x for small images
    wheelToZoom: true,                     // scroll wheel / trackpad pinch zooms, like a map
    imageClickAction: 'zoom',
    tapAction: (pt, e) => {
      if (e.target instanceof HTMLVideoElement) return;   // the video's own click handler pauses / plays it
      if (!(e.target instanceof HTMLImageElement)) pswp.close(); else pswp.element.classList.toggle('pswp--ui-visible');
    },
    bgClickAction: 'close',                // a click in the dark area closes it (site rule)
    closeTitle: 'Close', zoomTitle: 'Zoom', arrowPrevTitle: 'Previous', arrowNextTitle: 'Next',
    padding: { top: 20, bottom: 20, left: 0, right: 0 },
  });
  pswp.addFilter('thumbEl', (el, data) => data.element || el);
  pswp.addFilter('useContentPlaceholder', (use, content) => content.type === 'video' ? false : use);

  /* Video slides: a muted, looping, inline <video> sized by PhotoSwipe like a photo. */
  pswp.on('contentLoad', (e) => {
    const { content } = e;
    if (content.type !== 'video') return;
    e.preventDefault();
    const v = document.createElement('video');
    v.className = 'pswp__video';
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' });
    v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('muted', '');
    if (content.data.poster) v.poster = content.data.poster;
    if (content.data.alt) v.setAttribute('aria-label', content.data.alt);
    v.src = content.data.videoSrc;
    /* Click or tap (mouse and touch both send a click; a swipe does not) pauses / plays. */
    v.addEventListener('click', () => { v.paused ? v.play().catch(() => {}) : v.pause(); });
    content.element = v;
    content.state = 'loaded';
    /* Correct the size if the page had not loaded the video's own dimensions yet. */
    v.addEventListener('loadedmetadata', () => {
      const r = v.videoHeight / v.videoWidth;
      if (r && Math.abs(r - content.data.height / content.data.width) > 0.01) {
        content.data.height = Math.round(content.data.width * r);
        if (content.slide) pswp.refreshSlideContent(content.slide.index);
      }
    }, { once: true });
  });
  pswp.on('contentActivate', ({ content }) => { if (content.type === 'video' && content.element) content.element.play().catch(() => {}); });
  pswp.on('contentDeactivate', ({ content }) => { if (content.type === 'video' && content.element) content.element.pause(); });
  pswp.on('contentDestroy', ({ content }) => { if (content.type === 'video' && content.element) { content.element.pause(); content.element.removeAttribute('src'); content.element.load(); } });
  pswp.init();
}

/* Capture phase: runs before the page's own click handlers, so they never open the old viewer. */
document.addEventListener('click', (e) => {
  const img = e.target instanceof Element ? e.target.closest('img, video') : null;
  if (!img || !isItem(img)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  open(img);
}, true);
