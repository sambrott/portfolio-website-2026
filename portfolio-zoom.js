/* Zoomable media viewer, every page (BRAND_SYSTEM.md). One viewer for every photo, video and GIF.
   Clicking a piece opens it in PhotoSwipe (vendor/photoswipe, MIT): pinch, double-tap,
   scroll wheel or the zoom button to zoom, drag to pan, swipe or arrows between pieces, Esc to close.
   - Videos and GIFs play muted and looping (like on the page), pause when you swipe away; a tap pauses / plays.
   - Ads made in several formats (data-formats) get 1:1 / 4:5 / 9:16 buttons, and ads made in two
     colours (data-colors) colour buttons. Every version of a video plays on one clock, so switching is instant.
   - Angled detail crops (.tilt-crop) open at the same angle and crop, zoomable to full detail.
   - Award icons and cards open the award photos with their title and description (never as slides themselves).
   - The portrait in the About block is not a viewer item.
   - A [data-gallery] block (landing-page previews, the slide archive) is its own gallery.
   Captured before the pages' own click handlers, so the old per-page viewers never open. */
import PhotoSwipe from './vendor/photoswipe/photoswipe.esm.min.js';

const SKIP = 'header, nav, .pswp, .lightbox, .award-lightbox, .award-icons, .award-icon, .no-zoom, [data-no-lightbox], .trail-stage, #shake-layer, .closing-photo, .profile-photo';
const phone = () => matchMedia('(max-width: 768px), (pointer: coarse)').matches;

const MEDIA = 'main img, main video, main .tilt-crop, .archives img, .archives video';
const AWARD = '[onclick*="openAwardLightbox"]';

/* ---------- what counts as a viewer item ---------- */

function bigEnough(el) {
  const r = el.getBoundingClientRect();
  return r.width > 40 && r.height > 40;
}

/* An element is a viewer item when the page shows it as media (visible ones only, unless in a gallery block). */
function isItem(el, anySize) {
  if (!(el instanceof Element) || el.closest(SKIP)) return false;
  if (!el.closest('main, .archives')) return false;
  if (el.dataset.dup) return false;                                   // marquee copies: the original stands for them
  if (el.matches('.tilt-crop')) return anySize || bigEnough(el);
  if (el.closest('.tilt-crop')) return false;                         // the crop stands for its picture
  if (el.closest('a')) return false;                                  // links go where they link
  if (el.parentElement && el.parentElement.closest('[onclick]') && !el.closest(AWARD)) return false;
  if (el.closest('.award-card__overlay')) return false;               // the icon over an award photo
  if (el instanceof HTMLVideoElement) return anySize || bigEnough(el);
  if (!(el instanceof HTMLImageElement)) return false;
  return anySize || bigEnough(el);
}

/* The item a click lands on. */
function resolve(target) {
  if (!(target instanceof Element)) return null;
  const award = target.closest(AWARD);
  if (award && document.querySelector('.award-lightbox')) return award;
  const crop = target.closest('.tilt-crop');
  if (crop) return crop;
  let el = target.closest('img, video');
  if (el && el.dataset.dup) {                                         // a marquee copy: open its original
    const src = el.getAttribute('src');
    el = Array.from(document.querySelectorAll('img')).find((o) => !o.dataset.dup && o.getAttribute('src') === src) || el;
  }
  return el;
}

/* ---------- slide data ---------- */

/* Formats from file names: -11, -45, -916 (with an optional -720 phone suffix). */
const FORMAT = { 11: ['1:1', 1], 45: ['4:5', 4 / 5], 916: ['9:16', 9 / 16] };
function formatOf(src) {
  const m = /-(11|45|916)(?:-\d+)?\.(?:mp4|webm|webp|jpe?g|png|gif)(?:$|\?)/.exec(src);
  return m ? FORMAT[m[1]] : ['', 1];
}

function multiData(el) {
  const video = el instanceof HTMLVideoElement;
  const sm = el.dataset.formatsSm;
  const sets = [((phone() && sm) ? sm : el.dataset.formats).split('|').filter(Boolean)];
  if (el.dataset.formatsAlt) sets.push(el.dataset.formatsAlt.split('|'));
  const colors = el.dataset.colors && sets.length > 1 ? el.dataset.colors.split('|') : null;
  const formats = sets[0].map((s) => formatOf(s));
  /* open on the format shown on the page, and on the colour that matches the theme */
  let format = el.dataset.start !== undefined ? +el.dataset.start : formats.findIndex((f) => f[0] === '4:5');
  if (!(format >= 0 && format < formats.length)) format = 0;
  let color = 0;
  if (colors) color = Math.max(0, colors.indexOf(document.documentElement.getAttribute('data-theme') === 'light' ? 'Orange' : 'White'));
  const W = 1600;
  return { type: 'multi', video, sets, colors, formats, format, color, alt: el.getAttribute('alt') || el.getAttribute('aria-label') || '',
           width: W, height: Math.round(W / formats[format][1]), element: el };
}

/* A video: the full-size source on laptops, the phone copy on phones. Its real size, scaled up to fill a big screen. */
function videoData(v) {
  const full = Array.from(v.querySelectorAll('source')).find((s) => !s.media);
  const lazyFull = v.dataset.src, lazySm = v.dataset.srcSm;
  let src;
  if (phone()) src = v.currentSrc || lazySm || lazyFull || (full && full.src) || v.src;
  else src = (full && full.src) || lazyFull || v.currentSrc || v.src;
  let w = v.videoWidth || +v.getAttribute('width');
  let h = v.videoHeight || +v.getAttribute('height');
  if (!w || !h) { const r = v.getBoundingClientRect(); w = r.width; h = r.height; }
  const k = Math.max(1, 1600 / Math.max(w, h));
  return { type: 'video', videoSrc: src, poster: v.getAttribute('poster') || v.dataset.poster || '', width: Math.round(w * k), height: Math.round(h * k),
           alt: v.getAttribute('aria-label') || '', element: v };
}

/* An angled detail crop: the same frame, larger, with the full-size picture inside. */
function cropData(crop) {
  const r = crop.getBoundingClientRect();
  const shape = r.width && r.height ? r.width / r.height : 1.8;
  const W = 2400;
  return { type: 'crop', crop, width: W, height: Math.round(W / shape), alt: (crop.querySelector('img') || {}).alt || '', element: crop };
}

/* The biggest copy we have, and its size in pixels (PhotoSwipe needs it up front). */
function imageData(img) {
  const ratio = (img.naturalWidth && img.naturalHeight)
    ? img.naturalHeight / img.naturalWidth
    : (+img.getAttribute('height') || 1) / (+img.getAttribute('width') || 1);
  let src = img.dataset.full || img.getAttribute('src');
  let w = +img.dataset.fullWidth || +img.getAttribute('width') || img.naturalWidth || 1600;

  const set = img.getAttribute('srcset');
  if (set && !img.dataset.full) {                              // largest srcset candidate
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

function itemData(el) {
  if (el.matches('.tilt-crop')) return cropData(el);
  if (el.dataset.formats) return multiData(el);
  if (el instanceof HTMLVideoElement) return videoData(el);
  return imageData(el);
}

/* Award slides: each award's photo, with its title and description underneath. */
function awardItems() {
  return Array.from(document.querySelectorAll('.award-lightbox')).map((box) => {
    const d = imageData(box.querySelector('img'));
    const t = box.querySelector('.award-lightbox__title'), p = box.querySelector('.award-lightbox__desc');
    d.caption = { title: t ? t.textContent : '', text: p ? p.textContent : '' };
    d.id = box.id.replace('award-lightbox-', '');
    d.element = null;
    return d;
  });
}

/* ---------- the gallery a click opens ---------- */

function gallery(el) {
  if (el.matches(AWARD)) {
    const items = awardItems();
    const id = (/openAwardLightbox\('([^']+)'\)/.exec(el.getAttribute('onclick')) || [])[1];
    const index = Math.max(0, items.findIndex((d) => d.id === id));
    const opener = el.matches('img') ? el : el.querySelector('img');
    if (opener) items[index].element = opener;                        // zoom out of what was clicked
    return { data: items, index };
  }
  const block = el.closest('[data-gallery]');
  const pool = block
    ? Array.from(block.querySelectorAll('img, video, .tilt-crop')).filter((x) => isItem(x, true))
    : Array.from(document.querySelectorAll(MEDIA)).filter((x) => !x.closest('[data-gallery]') && !x.closest(AWARD) && isItem(x));
  return { data: pool.map(itemData), index: Math.max(0, pool.indexOf(el)) };
}

/* ---------- format / colour switches ---------- */

const activeLayer = (d) => d.color * d.formats.length + d.format;

/* Keep the hidden versions on the visible one's clock. */
function keepInSync(d, layers) {
  const lead = layers[activeLayer(d)];
  if (!lead || lead.tagName !== 'VIDEO' || lead.paused) return;
  const dur = lead.duration;
  layers.forEach((v) => {
    if (v === lead || !v.duration) return;
    let off = v.currentTime - lead.currentTime;
    if (off > dur / 2) off -= dur; else if (off < -dur / 2) off += dur;
    if (Math.abs(off) > 0.25) { v.currentTime = lead.currentTime; v.playbackRate = 1; }
    else if (Math.abs(off) > 0.012) v.playbackRate = off > 0 ? 0.92 : 1.08;
    else v.playbackRate = 1;
    if (v.paused) v.play().catch(() => {});
  });
}

/* Show the chosen version and give the slide its shape (images use their own: the 4:5 designs are 0.79). */
function showLayer(pswp, content) {
  const d = content.data, layers = content.layers || [];
  const on = activeLayer(d);
  layers.forEach((l, i) => l.classList.toggle('is-on', i === on));
  const lay = layers[on];
  const ar = lay && lay.tagName === 'IMG' && lay.naturalWidth ? lay.naturalWidth / lay.naturalHeight : d.formats[d.format][1];
  const H = Math.round(d.width / ar);
  if (H !== content.height) {
    d.height = H; content.height = H;
    const slide = content.slide;
    if (slide) {
      slide.height = H;
      slide.calculateSize();
      slide.currentResolution = 0;
      slide.zoomAndPanToInitial();
      slide.applyCurrentZoomPan();
      slide.updateContentSize(true);
    }
  }
  if (pswp.currSlide && pswp.currSlide.content === content) renderSwitches(pswp);
}

function renderSwitches(pswp) {
  const bar = pswp.switchBar;
  if (!bar) return;
  const content = pswp.currSlide && pswp.currSlide.content;
  const d = content && content.data;
  bar.innerHTML = '';
  if (!d || d.type !== 'multi' || d.formats.length < 2) { bar.hidden = true; return; }
  bar.hidden = false;
  const group = (label, names, current, set) => {
    const g = document.createElement('div');
    g.className = 'pswp-switch__group';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    names.forEach((n, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      b.setAttribute('aria-pressed', String(i === current));
      b.addEventListener('click', (e) => { e.stopPropagation(); set(i); showLayer(pswp, content); });
      g.appendChild(b);
    });
    bar.appendChild(g);
  };
  group('Format', d.formats.map((f) => f[0]), d.format, (i) => { d.format = i; });
  if (d.colors) group('Colour', d.colors, d.color, (i) => { d.color = i; });
}

function renderCaption(pswp) {
  const box = pswp.captionBox;
  if (!box) return;
  const d = pswp.currSlide && pswp.currSlide.data;
  const c = d && d.caption;
  box.hidden = !c;
  box.innerHTML = '';
  if (!c) return;
  const h = document.createElement('h2'); h.textContent = c.title;
  const p = document.createElement('p'); p.textContent = c.text;
  box.append(h, p);
}

/* Room under the picture for the switches or the award text. */
function bottomRoom(data, vw) {
  if (data.caption) return vw < 600 ? 190 : 150;
  if (data.type === 'multi' && data.formats.length > 1) return data.colors && vw < 520 ? 124 : 80;
  return 20;
}

function makeVideo(src, poster, alt) {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' });
  v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('muted', '');
  if (poster) v.poster = poster;
  if (alt) v.setAttribute('aria-label', alt);
  v.src = src;
  return v;
}

/* ---------- open ---------- */

function open(clicked) {
  const { data, index } = gallery(clicked);
  if (!data.length) return;
  const pswp = new PhotoSwipe({
    dataSource: data,
    index,
    bgOpacity: 0.95,
    showHideAnimationType: 'zoom',
    maxZoomLevel: 4,
    secondaryZoomLevel: (z) => Math.min(4, Math.max(1, z.fit * 2.5)),   // first zoom: full detail (1:1), or 2.5x for small images
    wheelToZoom: true,                     // scroll wheel / trackpad pinch zooms, like a map
    imageClickAction: 'zoom',
    tapAction: (pt, e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t || t instanceof HTMLVideoElement || t.closest('.pswp-switch, .pswp-caption')) return;   // videos pause / play themselves
      if (t.closest('.pswp__img, .pswp__crop, .pswp__multi')) pswp.element.classList.toggle('pswp--ui-visible');
      else pswp.close();
    },
    bgClickAction: 'close',                // a click in the dark area closes it (site rule)
    closeTitle: 'Close', zoomTitle: 'Zoom', arrowPrevTitle: 'Previous', arrowNextTitle: 'Next',
    paddingFn: (vp, item) => ({ top: 20, bottom: bottomRoom(item, vp.x), left: 0, right: 0 }),
  });
  pswp.addFilter('thumbEl', (el, d) => (d.element && d.element.isConnected && bigEnough(d.element) ? d.element : el));
  pswp.addFilter('useContentPlaceholder', (use, content) => (content.type === 'image' ? use : false));
  pswp.addFilter('isContentZoomable', (z, content) => (content.type === 'crop' ? true : z));

  /* Switches and award text live in the viewer's own UI layer. */
  pswp.on('uiRegister', () => {
    pswp.ui.registerElement({
      name: 'switches', appendTo: 'root', order: 9, isButton: false, tagName: 'div', className: 'pswp-switch',
      onInit: (el) => { pswp.switchBar = el; el.hidden = true; pswp.on('change', () => renderSwitches(pswp)); },
    });
    pswp.ui.registerElement({
      name: 'award-caption', appendTo: 'root', order: 9, isButton: false, tagName: 'div', className: 'pswp-caption',
      onInit: (el) => { pswp.captionBox = el; el.hidden = true; pswp.on('change', () => renderCaption(pswp)); },
    });
  });

  pswp.on('contentLoad', (e) => {
    const { content } = e;
    const d = content.data;

    /* Video slides: a muted, looping, inline <video> sized by PhotoSwipe like a photo. */
    if (content.type === 'video') {
      e.preventDefault();
      const v = makeVideo(d.videoSrc, d.poster, d.alt);
      v.className = 'pswp__video';
      v.addEventListener('click', () => { v.paused ? v.play().catch(() => {}) : v.pause(); });
      content.element = v;
      content.state = 'loaded';
      /* Correct the size if the page had not loaded the video's own dimensions yet. */
      v.addEventListener('loadedmetadata', () => {
        const r = v.videoHeight / v.videoWidth;
        if (r && Math.abs(r - d.height / d.width) > 0.01) {
          d.height = Math.round(d.width * r);
          if (content.slide) pswp.refreshSlideContent(content.slide.index);
        }
      }, { once: true });
      return;
    }

    /* Formats / colours: every version stacked, one shown. */
    if (content.type === 'multi') {
      e.preventDefault();
      const box = document.createElement('div');
      box.className = 'pswp__multi';
      content.layers = d.sets.flat().map((src) => {
        let m;
        if (d.video) {
          m = makeVideo(src, '', d.alt);
          m.addEventListener('click', () => {
            const all = content.layers;
            if (all[activeLayer(d)].paused) all.forEach((x) => x.play().catch(() => {})); else all.forEach((x) => x.pause());
          });
        } else {
          m = document.createElement('img');
          m.alt = d.alt; m.decoding = 'async'; m.src = src;
          m.addEventListener('load', () => { if (content.layers[activeLayer(d)] === m) showLayer(pswp, content); }, { once: true });
        }
        box.appendChild(m);
        return m;
      });
      if (d.video) {
        /* start every version together once all can play, then hold them together */
        let ready = 0;
        content.layers.forEach((v) => v.addEventListener('canplay', function go() {
          v.removeEventListener('canplay', go);
          if (++ready === content.layers.length) content.layers.forEach((x) => { x.currentTime = 0; if (content.isActive) x.play().catch(() => {}); });
        }));
      }
      content.element = box;
      content.state = 'loaded';
      showLayer(pswp, content);
      return;
    }

    /* Angled crop: a copy of the page's frame, the full-size picture inside. */
    if (content.type === 'crop') {
      e.preventDefault();
      const copy = d.crop.cloneNode(true);
      copy.removeAttribute('style');
      copy.classList.add('pswp__crop');
      const pic = copy.querySelector('img');
      if (pic) { pic.removeAttribute('srcset'); pic.removeAttribute('sizes'); pic.loading = 'eager'; pic.draggable = false; }
      content.element = copy;
      content.state = 'loaded';
    }
  });

  pswp.on('contentActivate', ({ content }) => {
    if (content.type === 'video' && content.element) content.element.play().catch(() => {});
    if (content.type === 'multi' && content.data.video && content.layers) {
      content.layers.forEach((x) => x.play().catch(() => {}));
      clearInterval(content.sync);
      content.sync = setInterval(() => keepInSync(content.data, content.layers), 250);
    }
  });
  pswp.on('contentDeactivate', ({ content }) => {
    if (content.type === 'video' && content.element) content.element.pause();
    if (content.type === 'multi' && content.layers) { clearInterval(content.sync); content.layers.forEach((x) => x.pause && x.pause()); }
  });
  pswp.on('contentDestroy', ({ content }) => {
    clearInterval(content.sync);
    const vids = content.type === 'video' && content.element ? [content.element]
      : content.type === 'multi' && content.layers ? content.layers.filter((x) => x.tagName === 'VIDEO') : [];
    vids.forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); });
  });
  pswp.init();
}

/* Capture phase: runs before the page's own click handlers, so they never open the old viewer. */
document.addEventListener('click', (e) => {
  const el = resolve(e.target);
  if (!el) return;
  if (!(el.matches(AWARD) || isItem(el, !!el.closest('[data-gallery]')))) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  open(el);
}, true);
