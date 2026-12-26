/* Zoomable image viewer, every page (BRAND_SYSTEM.md).
   Clicking a viewer image opens it in PhotoSwipe (vendor/photoswipe, MIT): pinch, double-tap,
   scroll wheel or the zoom button to zoom, drag to pan, swipe or arrows between images, Esc to close.
   Videos and items with their own controls (M³ format/colour switches, tilt crops, award icons)
   keep the page's own viewer. Loaded as a module, so until it has loaded the old viewer still works. */
import PhotoSwipe from './vendor/photoswipe/photoswipe.esm.min.js';

const SKIP = '[data-formats], [data-colors], .tilt-crop, .award-icon, .award-icons, .award-card, a, header, .lightbox, .award-lightbox, .pswp, .no-zoom';
const phone = () => matchMedia('(max-width: 768px), (pointer: coarse)').matches;

/* An image is a viewer item when the page shows it as clickable media. */
function isItem(img) {
  if (!(img instanceof HTMLImageElement) || img.closest(SKIP)) return false;
  if (!img.closest('main, .archives')) return false;
  if (img.parentElement && img.parentElement.closest('[onclick]')) return false;   // inside something with its own action (award cards)
  if (!/^(pointer|zoom-in)$/.test(getComputedStyle(img).cursor)) return false;
  const r = img.getBoundingClientRect();
  return r.width > 40 && r.height > 40;
}

/* The biggest copy we have, and its size in pixels (PhotoSwipe needs it up front). */
function itemData(img) {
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
  const items = Array.from(document.querySelectorAll('main img, .archives img')).filter(isItem);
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
    tapAction: (pt, e) => { if (!(e.target instanceof HTMLImageElement)) pswp.close(); else pswp.element.classList.toggle('pswp--ui-visible'); },
    bgClickAction: 'close',                // a click in the dark area closes it (site rule)
    closeTitle: 'Close', zoomTitle: 'Zoom', arrowPrevTitle: 'Previous', arrowNextTitle: 'Next',
    padding: { top: 20, bottom: 20, left: 0, right: 0 },
  });
  pswp.addFilter('thumbEl', (el, data) => data.element || el);
  pswp.init();
}

/* Capture phase: runs before the page's own click handlers, so they never open the old viewer. */
document.addEventListener('click', (e) => {
  const img = e.target instanceof Element ? e.target.closest('img') : null;
  if (!img || !isItem(img)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  open(img);
}, true);
