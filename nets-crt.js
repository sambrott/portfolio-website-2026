/* Brooklyn Nets homepage card: the "CRT screen" shader from the Figma banner (Figma's video export
   leaves shader effects out), ported from its WGSL to WebGL and drawn over the clean banner video.
   Settings are the ones on the banner's Title Slide layer; the effect works in that layer's space
   (2080 x 1169, sitting 176 / 134 px up and left of the 1728 x 900 banner), so the curve, mask and
   vignette land where they do in Figma at any card size. Without WebGL the plain video shows.
   SHIFT moves the banner down on wide cards (desktop) so the top of the BRK LYN mark isn't cut
   off: 18px below centre (was 8px); it is capped at what the crop leaves spare, so it never opens
   a gap. (That shift is now only for the plain video without WebGL.)
   With WebGL, on wide cards the logos are centred on the card's height, and on unusually wide,
   short cards (where cover would crop them) the video is drawn smaller inside the screen so the
   logos always keep a margin; the frame's background is the same white the effect fills with. */
(function () {
  const card = document.getElementById('nets-card');
  if (!card) return;
  const video = card.querySelector('video');
  const SHIFT = 18;   // CSS px, positive = down
  const BAN_ASPECT = 1728 / 900;
  let shiftCss = 0;
  function place() {
    const r = video.getBoundingClientRect();
    const spare = r.width / BAN_ASPECT - r.height;          // banner height cropped away by object-fit: cover
    shiftCss = spare > 0 ? Math.sign(SHIFT) * Math.min(Math.abs(SHIFT), spare / 2) : 0;
    video.style.objectPosition = shiftCss ? `50% calc(50% + ${shiftCss.toFixed(2)}px)` : '';
  }
  place();
  addEventListener('resize', place);
  const canvas = document.createElement('canvas');
  canvas.className = 'nets-crt';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
  if (!gl) return;

  const vs = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  const fs = `
precision highp float;
uniform sampler2D tex;
uniform vec2 res;
uniform float t;
uniform float shift;   // canvas px
uniform float zoom;    // ≤ 1: video drawn smaller so the logos fit on very wide cards
uniform float dy;      // banner units: moves the logos' centre to the card's centre
const vec2 V = vec2(2080.0, 1169.0);      // Title Slide (the layer carrying the effect)
const vec2 OFF = vec2(176.0, 134.0);      // banner's position inside it
const vec2 BAN = vec2(1728.0, 900.0);     // banner frame
// Figma settings: mask 30, aperture grille, size 9.59, curvature 100, clip to curve, scanlines 20 / 8,
// dispersion 47 radial, flicker 62, static 20 / 1, roll 5, jitter 3, vignette 27, brightness 0, speed 0.78
const float curvature = 1.0;
const float scanAmtRaw = 0.20;
const float maskAmt = 0.30;
const float aberr = 5.64;
const float scanSize = 8.0;
const float flickerAmt = 0.62;
const float noiseAmt = 0.20;
const float rollSpeed = 5.0;
const float jitterAmt = 0.03;
const float noiseSize = 1.0;
const float maskPitch = 9.585798;
const float vigAmt = 0.27;
const float TAU = 6.28318530718;
const float PHASE120 = 2.09439510239;

float hash21(vec2 p) {
  vec3 h = fract(vec3(p.x, p.y, p.x) * 0.1031);
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}
float hash31(vec3 p) {
  vec3 h = fract(p * vec3(0.1031, 0.1030, 0.0973));
  h += vec3(dot(h, h.yzx + 33.33));
  return fract((h.x + h.y) * h.z);
}
vec2 barrel(vec2 uv, vec2 aspect, vec2 scale) {
  vec2 c = (uv * 2.0 - 1.0) * aspect;
  float r2 = dot(c, c);
  c = c * (1.0 + curvature * 0.35 * r2) * scale;
  return (c / aspect) * 0.5 + 0.5;
}
float coverage(vec2 p, vec2 texel) {
  float fx = smoothstep(0.0, texel.x, p.x) * (1.0 - smoothstep(1.0 - texel.x, 1.0, p.x));
  float fy = smoothstep(0.0, texel.y, p.y) * (1.0 - smoothstep(1.0 - texel.y, 1.0, p.y));
  return fx * fy;
}
// The layer's own content: white, with the banner (the video) in its place
vec4 sampleRaw(vec2 p) {
  p = clamp(p, 0.0, 1.0);
  vec2 b = (p * V - OFF) / BAN;
  b = vec2(0.5 + (b.x - 0.5) / zoom, 0.5 - dy + (b.y - 0.5) / zoom);
  if (b.x < 0.0 || b.y < 0.0 || b.x > 1.0 || b.y > 1.0) return vec4(1.0);
  return texture2D(tex, b);
}
vec3 grilleProfile(vec3 th, float pitch) {
  float a1 = smoothstep(2.0, 3.0, pitch);
  float a2 = smoothstep(2.0, 3.0, pitch * 0.5);
  return vec3(0.375) + 0.5 * a1 * cos(th) + 0.125 * a2 * cos(th * 2.0);
}

void main() {
  // canvas pixel -> banner (object-fit: cover, like the other cards) -> Title Slide space
  vec2 c = vec2(gl_FragCoord.x / res.x, 1.0 - gl_FragCoord.y / res.y);
  float cardAspect = res.x / res.y, banAspect = BAN.x / BAN.y;
  vec2 b = c;
  if (cardAspect > banAspect) { float hi = res.x / banAspect; b.y = (c.y * res.y - ((res.y - hi) * 0.5 + shift)) / hi; }
  else b.x = 0.5 + (c.x - 0.5) * (cardAspect / banAspect);
  vec2 uv = (b * BAN + OFF) / V;

  vec2 inTexel = 1.0 / V;
  vec2 outDims = V;
  vec2 aspectRaw = vec2(outDims.x / outDims.y, 1.0);
  vec2 aspect = aspectRaw / (length(aspectRaw) / sqrt(2.0));
  vec2 edgeFit = vec2(1.0 / (1.0 + curvature * 0.35 * aspect.x * aspect.x),
                      1.0 / (1.0 + curvature * 0.35 * aspect.y * aspect.y));
  vec2 reserveUv = vec2(clamp(jitterAmt, 0.0, 1.0) * 3.9 * inTexel.x + 0.5 * inTexel.x, 0.5 * inTexel.y);
  vec2 clipFit = edgeFit / max(vec2(1.0) - 2.0 * reserveUv, vec2(0.05));

  float scanAmt = scanAmtRaw * mix(0.6, 1.0, smoothstep(1.0, 2.5, scanSize));
  float scanNorm = 1.0 / (1.0 - scanAmt * 0.5);

  vec2 warped = barrel(uv, aspect, clipFit);
  float lineId = floor(warped.y * outDims.y / scanSize);
  float lineNoise = hash21(vec2(lineId, floor(t * 24.0))) - 0.5;
  float drift = sin(t * 1.7 + warped.y * 9.0) * 0.5;
  warped.x += jitterAmt * (lineNoise * 0.9 + drift * 0.4) * inTexel.x * 6.0;

  float cov = coverage(warped, inTexel);

  // radial dispersion
  vec2 pp = uv * 2.0 - 1.0;
  vec2 cc0 = pp * aspect;
  float radius = length(cc0);
  vec2 radialDir = radius > 0.0001 ? cc0 / max(radius, 0.000001) : vec2(1.0, 0.0);
  float radialLevel = clamp(radius / sqrt(2.0), 0.0, 1.0);
  vec2 dir = radialDir * (aberr * (0.72 + 0.48 * radialLevel)) * inTexel;

  vec4 sr = sampleRaw(warped + dir);
  vec4 sg = sampleRaw(warped);
  vec4 sb = sampleRaw(warped - dir);
  float a = max(sr.a, max(sg.a, sb.a));
  vec4 cs = vec4(min(vec3(sr.r, sg.g, sb.b), vec3(a)), a) * cov;

  float py = warped.y * outDims.y + t * 6.0;
  float scan = (1.0 - scanAmt * 0.5 * (1.0 - cos(TAU * py / scanSize))) * scanNorm;
  cs.rgb *= scan;

  float rollPos = fract(warped.y + t * rollSpeed * 0.12);
  float band = smoothstep(0.0, 0.06, rollPos) * (1.0 - smoothstep(0.06, 0.22, rollPos));
  cs.rgb *= 1.0 + band * 0.35;

  vec3 col = cs.rgb;
  float alpha = cs.a;
  vec2 baseWarp = barrel(uv, aspect, clipFit);

  // aperture grille, locked to the glass
  float th = uv.x * outDims.x * (TAU / maskPitch);
  vec3 profile = grilleProfile(vec3(th, th - PHASE120, th + PHASE120), maskPitch);
  vec3 maskGain = (vec3(0.03) + 1.8 * profile) / (0.03 + 1.8 * 0.375);
  col *= mix(vec3(1.0), maskGain, maskAmt);

  col *= 1.0 + flickerAmt * (sin(t * 37.0) * 0.5 + sin(t * 11.3) * 0.3) * 0.06;

  float field = floor(t * 24.0);
  vec2 gp = floor(baseWarp * outDims / noiseSize);
  float white = hash31(vec3(gp, field));
  float hiss = hash21(vec2(floor(baseWarp.y * outDims.y / noiseSize), field * 1.7)) - 0.5;
  float staticLvl = clamp(white + hiss * 0.35, 0.0, 1.0);
  col = mix(col, vec3(staticLvl) * alpha, noiseAmt * 0.55 * alpha);
  col *= 1.0 + (white - 0.5) * noiseAmt * 0.25;

  vec2 vc = (baseWarp * 2.0 - 1.0) * aspect;
  float r2 = dot(vc, vc);
  float vigStrength = 3.0 * vigAmt * vigAmt * (0.35 + 0.65 * vigAmt);
  float vigSpread = clamp(vigAmt * vigAmt * (0.6 + 0.4 * curvature), 0.0, 1.0);
  float v = 1.0 - vigStrength * smoothstep(mix(1.4, 0.0, vigSpread), 2.0, r2);
  col *= max(v, 0.0);

  float knee = alpha * 0.8;
  float room = max(alpha - knee, 0.000001);
  vec3 comp = vec3(knee) + vec3(room) * (vec3(1.0) - exp(-max(col - vec3(knee), 0.0) / room));
  col = mix(col, comp, step(vec3(knee), col));

  // premultiplied, over the black frame behind the layer
  gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(alpha)), 1.0);
}`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('nets-crt:', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'res'), uT = gl.getUniformLocation(prog, 't'), uShift = gl.getUniformLocation(prog, 'shift'), uZoom = gl.getUniformLocation(prog, 'zoom'), uDy = gl.getUniformLocation(prog, 'dy');
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  function size() {
    const r = card.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(video.getBoundingClientRect().height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }

  let running = false, raf = 0, hasFrame = false;
  function draw(now) {
    raf = 0;
    if (!running) return;
    if (video.readyState >= 2) {
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); hasFrame = true; } catch (e) { stop(); canvas.remove(); return; }
    }
    if (hasFrame) {
      size();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uShift, 0);
      // Logos span 14.9%–80.5% of the banner's height (measured from banner.mp4, both logos).
      // Wide cards: centre that span on the card and keep it within 78% of the card's height.
      const vis = (canvas.height / canvas.width) * BAN_ASPECT;   // share of banner height shown (cover)
      const wide = vis < 1;
      gl.uniform1f(uZoom, wide ? Math.min(1, vis * 0.78 / 0.656) : 1);
      gl.uniform1f(uDy, wide ? 0.5 - 0.477 : 0);
      gl.uniform1f(uT, (now * 0.001 * 0.78) % 1024);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!canvas.isConnected) video.insertAdjacentElement('afterend', canvas);
    }
    raf = requestAnimationFrame(draw);
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(draw); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { rootMargin: '200px 0px' }).observe(card);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
