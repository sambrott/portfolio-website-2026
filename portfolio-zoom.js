/* Zoomable media viewer, every page (BRAND_SYSTEM.md). One viewer for every photo, video and GIF.
   Clicking a piece opens it in PhotoSwipe (vendor/photoswipe, MIT): pinch, click or tap,
   scroll wheel or the zoom button to zoom, drag to pan, swipe or arrows between pieces, Esc to close.
   - A click or tap zooms in on that spot, and again zooms out: photos, videos and crops alike. The zoom shows as a % by the counter.
   - Videos and GIFs play muted and looping (like on the page) and keep playing while zoomed; they pause when you swipe away.
   - Videos marked data-sound play with their sound here (and only here), stopping when you swipe away or close.
     Their volume is set in the files, since iPhones ignore volume set by a page.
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

/* Formats from file names: -11 (or no suffix), -45, -916 (with an optional -720 phone suffix). */
const FORMAT = { 11: ['1:1', 1], 45: ['4:5', 4 / 5], 916: ['9:16', 9 / 16] };
function formatOf(src) {
  const m = /-(11|45|916)(?:-\d+)?\.(?:mp4|webm|webp|jpe?g|png|gif)(?:$|\?)/.exec(src);
  return m ? FORMAT[m[1]] : FORMAT[11];                               // no suffix: the square original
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
  const W = 2400;
  return { type: 'multi', video, sets, colors, formats, format, color, alt: el.getAttribute('alt') || el.getAttribute('aria-label') || '',
           width: W, height: Math.round(W / formats[format][1]), element: el, thumbCropped: coverFit(el) };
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
  const k = Math.max(1, 2400 / Math.max(w, h));       // sized up so it fills the frame like the photos
  return { type: 'video', videoSrc: src, poster: v.getAttribute('poster') || v.dataset.poster || '', width: Math.round(w * k), height: Math.round(h * k),
           alt: v.getAttribute('aria-label') || '', element: v, thumbCropped: coverFit(v), sound: v.dataset.sound !== undefined };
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
  /* Small originals are sized up, so every photo opens at the same full frame (the viewer never enlarges past this size). */
  const k = Math.max(1, 2400 / Math.max(w, w * ratio));
  w = Math.round(w * k);
  return { src, width: w, height: Math.round(w * ratio), alt: img.alt, msrc: img.currentSrc || img.src, element: img, thumbCropped: coverFit(img) };
}

/* A thumbnail cropped by object-fit: cover, so the zoom starts from the part the page shows. */
function coverFit(el) {
  return getComputedStyle(el).objectFit === 'cover';
}

/* The frame a page video is showing, drawn once, so the viewer can zoom out of it before its own copy plays. */
function snapshot(v) {
  if (!(v instanceof HTMLVideoElement) || v.readyState < 2 || !v.videoWidth) return null;
  try {
    const k = Math.min(1, 1280 / v.videoWidth);
    const c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    c.className = 'pswp__snap';
    return c;
  } catch (e) { return null; }
}

/* What the opening zoom shows until the viewer's own copy is ready: the page's frame, poster or picture. */
function prepareOpening(d) {
  const el = d.element;
  if (!el) return;
  if (d.type === 'video' || (d.type === 'multi' && d.video)) {
    d.snap = snapshot(el);
    if (!d.snap && (el.getAttribute('poster') || el.dataset.poster)) d.msrc = el.getAttribute('poster') || el.dataset.poster;
    d.startAt = el.currentTime || 0;
  } else if (d.type === 'multi') {
    d.msrc = el.currentSrc || el.src;
  }
}

/* Wait (briefly) until a picture is decoded, so the zoom never starts on an empty frame. */
function decoded(src, ms) {
  if (!src) return Promise.resolve();
  const im = new Image();
  im.src = src;
  return Promise.race([im.decode ? im.decode().catch(() => {}) : Promise.resolve(), new Promise((r) => setTimeout(r, ms))]);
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
  /* on phones, swipe in the order the page shows (stacks there can be reordered with CSS order) */
  if (matchMedia('(max-width: 768px)').matches) {
    const pos = new Map(pool.map((x) => { const r = x.getBoundingClientRect(); return [x, [r.top, r.left]]; }));
    pool.sort((a, b) => (pos.get(a)[0] - pos.get(b)[0]) || (pos.get(a)[1] - pos.get(b)[1]));
  }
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

/* Put the page's frame in the slide's placeholder, and drop it once the viewer's own copy shows. */
function holdSnapshot(content, d, media) {
  const ph = content.placeholder && content.placeholder.element;
  if (ph && d.snap && ph.tagName === 'DIV') { ph.classList.add('pswp__img--snap'); ph.appendChild(d.snap); }
  const done = () => content.removePlaceholder();
  if (media instanceof HTMLVideoElement) media.addEventListener('playing', done, { once: true });
  else if (media instanceof HTMLImageElement && !media.complete) media.addEventListener('load', done, { once: true });
  else done();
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

/* iPhones only let a video play with sound if the page touched that very video during a tap. The viewer opens a moment
   after the tap (it waits for the zoom), so each clip with sound gets its player here, inside the tap, and keeps it. */
const soundPlayers = new Map();
function readySound(data) {
  data.forEach((d) => {
    if (!d.sound || soundPlayers.has(d.videoSrc)) return;
    const v = makeVideo(d.videoSrc, d.poster, d.alt);
    v.preload = 'none';
    v.load();                                                          // this call, during a tap, is what lifts the block
    soundPlayers.set(d.videoSrc, v);
  });
}

/* iPhones: count a clip's sound as playback (like a video app), so the silent switch doesn't mute it; back to normal after. */
function soundSession(on) {
  try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; } catch (e) { /* older phones */ }
}

/* Play a video slide, with sound if it has any. If the browser refuses sound, it plays silent and the next tap turns the sound on. */
function playSlide(v, sound) {
  if (sound) { soundSession(true); v.muted = false; }
  v.soundBlocked = false;
  return v.play().catch((err) => {
    if (!sound || !err || err.name !== 'NotAllowedError') return;
    v.muted = true;
    v.soundBlocked = true;
    v.play().catch(() => {});
  });
}

/* ---------- zoom ---------- */

/* First zoom. Laptops: full detail (1:1), or 2.5x for small images. Phones: 3x the opening size;
   a page can set its own amount with <body data-phone-zoom="4.9"> (Hot Sauce). */
function firstZoom(z) {
  if (phone()) return z.fit * (+document.body.dataset.phoneZoom || 3);
  return Math.min(4, Math.max(1, z.fit * 2.5));
}

/* Zoom in on a point, or back out. A second tap right after the first is ignored, so a double tap zooms once. */
function zoomAt(pswp, point) {
  const now = performance.now();
  if (now - (pswp.lastZoom || -1e4) < 350 || !pswp.currSlide || !pswp.currSlide.isZoomable()) return;
  pswp.lastZoom = now;
  pswp.currSlide.toggleZoom(point);
}

/* Phones: pictures already fill the width, so there is little to grow. The tapped one dips first, then springs open from there. */
function pressDip(el) {
  if (!el || !el.animate || !phone() || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  return el.animate([{ scale: '1' }, { scale: '0.86' }], { duration: 130, easing: 'ease-out', fill: 'forwards' });
}

/* ---------- open ---------- */

let opening = false;
async function open(clicked, shown) {
  if (opening || document.querySelector('.pswp')) return;
  const { data, index } = gallery(clicked);
  if (!data.length) return;
  const first = data[index];
  if (shown && shown !== clicked && bigEnough(shown)) first.element = shown;   // a marquee copy: zoom out of the one clicked
  readySound(data);                                                    // before anything that waits
  prepareOpening(first);
  opening = true;
  const dip = pressDip(first.element);
  try { await Promise.all([decoded(first.msrc, 400), dip && new Promise((r) => setTimeout(r, 130))]); } finally { opening = false; }
  const pswp = new PhotoSwipe({
    dataSource: data,
    index,
    bgOpacity: 0.95,
    showHideAnimationType: 'zoom',
    showAnimationDuration: phone() ? 420 : 333,
    maxZoomLevel: (z) => (phone() ? z.fit * 6 : 4),
    secondaryZoomLevel: firstZoom,
    wheelToZoom: true,                     // scroll wheel / trackpad pinch zooms, like a map
    imageClickAction: 'zoom',
    doubleTapAction: false,                // a single tap zooms, with no wait for a second one
    tapAction: (pt, e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t || t instanceof HTMLVideoElement || t.closest('.pswp-switch, .pswp-caption, .pswp__crop, .pswp__multi')) return;   // these zoom through the click handler below
      if (t.closest('.pswp__img')) zoomAt(pswp, pt);
      else pswp.close();
    },
    bgClickAction: 'close',                // a click in the dark area closes it (site rule)
    closeTitle: 'Close', zoomTitle: 'Zoom', arrowPrevTitle: 'Previous', arrowNextTitle: 'Next',
    paddingFn: (vp, item) => ({ top: 20, bottom: bottomRoom(item, vp.x), left: 0, right: 0 }),
  });
  pswp.addFilter('thumbEl', (el, d) => (d.element && d.element.isConnected && bigEnough(d.element) ? d.element : el));
  pswp.addFilter('useContentPlaceholder', () => true);                 // every kind of slide zooms out of the page
  pswp.addFilter('isContentZoomable', (z, content) => (['crop', 'video', 'multi'].includes(content.type) ? true : z));
  /* The library drops its zoom animations when a phone has Reduce Motion on; here they are kept (Sam's call, 2027-01-02). */
  pswp.options.showHideAnimationType = 'zoom';
  pswp.options.zoomAnimationDuration = 333;

  /* Switches and award text live in the viewer's own UI layer. */
  pswp.on('uiRegister', () => {
    pswp.ui.registerElement({                                          // "100%" beside the counter: 100 is the whole piece on screen
      name: 'zoom-level', order: 6, isButton: false, tagName: 'div', className: 'pswp__zoom-level',
      onInit: (el) => {
        const show = () => { const s = pswp.currSlide; if (s && s.zoomLevels.initial) el.textContent = Math.round(s.currZoomLevel / s.zoomLevels.initial * 100) + '%'; };
        pswp.on('zoomPanUpdate', show); pswp.on('change', show);
      },
    });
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
      const kept = d.sound && soundPlayers.get(d.videoSrc);
      const v = kept || makeVideo(d.videoSrc, d.poster, d.alt);
      if (kept) {                                                        // the same player every time this clip comes up
        v.preload = 'auto';
        if (v.readyState) v.currentTime = 0;
      }
      v.className = 'pswp__video';
      v.onclick = () => { if (v.paused || v.soundBlocked) playSlide(v, d.sound); };   // the same click zooms, below
      if (d.startAt && v.readyState) v.currentTime = d.startAt % (v.duration || Infinity);
      else if (d.startAt) v.addEventListener('loadedmetadata', () => { try { v.currentTime = d.startAt % (v.duration || Infinity); } catch (err) { /* ignore */ } }, { once: true });
      holdSnapshot(content, d, v);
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
        /* pick up where the page's copy was, so the opening frame carries straight on */
        const at = (x) => (d.startAt || 0) % (x.duration || Infinity);
        content.layers.forEach((v) => v.addEventListener('loadedmetadata', () => { if (d.startAt) v.currentTime = at(v); }, { once: true }));
        let ready = 0;
        content.layers.forEach((v) => v.addEventListener('canplay', function go() {
          v.removeEventListener('canplay', go);
          if (++ready === content.layers.length) {
            const lead = content.layers[activeLayer(d)];
            content.layers.forEach((x) => { if (x !== lead) x.currentTime = lead.currentTime; if (content.isActive) x.play().catch(() => {}); });
          }
        }));
      }
      holdSnapshot(content, d, content.layers[activeLayer(d)]);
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
      if (pic) {
        const page = d.crop.querySelector('img');
        const full = pic.getAttribute('src');
        pic.removeAttribute('srcset'); pic.removeAttribute('sizes'); pic.loading = 'eager'; pic.draggable = false;
        /* show the copy the page already decoded, then the full-size one once it has loaded */
        if (page && page.currentSrc && page.currentSrc !== pic.src) {
          pic.src = page.currentSrc;
          const pre = new Image();
          pre.onload = () => { pic.src = full; };
          pre.src = full;
        }
      }
      content.element = copy;
      content.state = 'loaded';
      /* the frame itself zooms out of the page (it is in place before the opening animation) */
      if (content.placeholder && content.placeholder.element) content.placeholder.element.style.display = 'none';
      if (content.slide && content.slide.container && !copy.parentNode) content.slide.container.appendChild(copy);
    }
  });

  pswp.on('contentActivate', ({ content }) => {
    if (content.type === 'video' && content.element) playSlide(content.element, content.data.sound);
    if (content.type === 'multi' && content.data.video && content.layers) {
      content.layers.forEach((x) => x.play().catch(() => {}));
      clearInterval(content.sync);
      content.sync = setInterval(() => keepInSync(content.data, content.layers), 250);
    }
  });
  pswp.on('contentDeactivate', ({ content }) => {
    if (content.type === 'video' && content.element) { content.element.pause(); content.element.muted = true; setTimeout(() => soundSession(!!(pswp.currSlide && pswp.currSlide.data.sound && !pswp.isDestroying)), 0); }
    if (content.type === 'multi' && content.layers) { clearInterval(content.sync); content.layers.forEach((x) => x.pause && x.pause()); }
  });
  pswp.on('close', () => { const c = pswp.currSlide && pswp.currSlide.content; if (c && c.type === 'video' && c.element) { c.element.muted = true; if (c.data.sound) soundSession(false); } });   // no sound while it zooms back
  pswp.on('contentDestroy', ({ content }) => {
    clearInterval(content.sync);
    const vids = content.type === 'video' && content.element ? [content.element]
      : content.type === 'multi' && content.layers ? content.layers.filter((x) => x.tagName === 'VIDEO') : [];
    vids.forEach((v) => {
      v.pause();
      if (content.data.sound && soundPlayers.get(content.data.videoSrc) === v) return;   // kept for the next time
      v.removeAttribute('src'); v.load();
    });
  });
  pswp.init();

  if (dip) pswp.on('openingAnimationEnd', () => dip.cancel());
  if (dip) pswp.on('destroy', () => dip.cancel());

  /* Videos, format pieces and crops zoom like photos. A drag that ends on one is a pan, not a click. */
  let down = null;
  pswp.element.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, true);
  pswp.element.addEventListener('click', (e) => {
    if (!(e.target instanceof Element) || !e.target.closest('.pswp__video, .pswp__multi, .pswp__crop')) return;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    zoomAt(pswp, { x: e.clientX, y: e.clientY });
  });
}

/* Capture phase: runs before the page's own click handlers, so they never open the old viewer. */
document.addEventListener('click', (e) => {
  const el = resolve(e.target);
  if (!el) return;
  if (!(el.matches(AWARD) || isItem(el, !!el.closest('[data-gallery]')))) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const shown = e.target instanceof Element ? e.target.closest('.tilt-crop, img, video') : null;
  open(el, shown);
}, true);
