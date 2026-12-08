/* Slide trail: drops slide images along the pointer path inside a container,
   keeping at most `max` on screen; the oldest vanishes as each new one lands. */
(function () {
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  window.SlideTrail = function (el, opts) {
    const o = Object.assign({
      count: 205,
      max: 14,
      spacing: 90,           // px of pointer travel between drops
      src: (n) => 'archive/sm/' + String(n).padStart(3, '0') + '.webp',
      className: 'trail-slide',
    }, opts || {});

    const order = shuffle(o.ids ? o.ids.slice() : Array.from({ length: o.count }, (_, i) => i + 1));
    let cursor = 0;
    let z = 1;
    let last = null;
    let active = true;
    const live = [];
    const cache = new Map();

    function preload(ahead) {
      for (let k = 0; k < ahead; k++) {
        const n = order[(cursor + k) % order.length];
        if (cache.has(n)) continue;
        const im = new Image();
        im.decoding = 'async';
        im.src = o.src(n);
        cache.set(n, im);
      }
    }

    function drop(x, y) {
      const n = order[cursor % order.length];
      cursor++;
      preload(16);
      const img = document.createElement('img');
      img.className = o.className;
      img.src = o.src(n);
      img.alt = '';
      img.draggable = false;
      img.style.left = x + 'px';
      img.style.top = y + 'px';
      img.style.zIndex = z++;
      img.style.setProperty('--rot', (Math.random() * 16 - 8).toFixed(1) + 'deg');
      el.appendChild(img);
      live.push(img);
      while (live.length > o.max) {
        const old = live.shift();
        old.classList.add('is-leaving');
        setTimeout(() => old.remove(), 1000);
      }
    }

    function onMove(e) {
      if (!active) return;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (!last) { last = { x, y }; drop(x, y); return; }
      const dx = x - last.x, dy = y - last.y;
      const d = Math.hypot(dx, dy);
      if (d < o.spacing) return;
      // Fill fast movements with evenly spaced drops so the trail stays continuous.
      const steps = Math.min(Math.floor(d / o.spacing), o.max);
      for (let s = 1; s <= steps; s++) {
        const t = (s * o.spacing) / d;
        drop(last.x + dx * t, last.y + dy * t);
      }
      const t = (steps * o.spacing) / d;
      last = { x: last.x + dx * t, y: last.y + dy * t };
    }

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', () => { last = null; });
    preload(16);

    return {
      clear() {
        live.splice(0).forEach((n) => n.remove());
        last = null;
      },
      // Lay down an initial trail along a list of [x, y] points (container px).
      seed(points) {
        points.forEach(([x, y]) => drop(x, y));
      },
      setActive(v) { active = v; last = null; },
      // Touch screens have no cursor: drop slides on a timer instead, scattered
      // around the centre so they stack over one another. Returns a stop function.
      autoplay(every) {
        every = every || 550;
        let timer = null;
        const tick = () => {
          const w = el.clientWidth, h = el.clientHeight;
          if (document.hidden || !w || !h) return; // skip while off screen or not laid out
          drop(w * (0.5 + (Math.random() - 0.5) * 0.6), h * (0.5 + (Math.random() - 0.5) * 0.5));
        };
        tick();
        timer = setInterval(tick, every);
        return () => { clearInterval(timer); };
      },
    };
  };
})();
