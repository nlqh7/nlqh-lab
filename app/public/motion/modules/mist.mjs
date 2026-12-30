// Motion Atlas · Drifting Mist · mist
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"speed":0.8,"scale":95,"force":65};

function create(api) {
  const { state, p } = api;
  const { ctx, canvas, pointer: q, resize } = surface(api, '#0a1020', 320);
  let phase = 0,
    pull = 0,
    image,
    prev = -1;
  function frame(dt) {
    if (dt && state.t - prev < 1 / 32) return true;
    dt = prev < 0 ? 0 : state.t - prev;
    prev = state.t;
    phase += dt * p.speed * 0.34;
    pull += ((state.reduce ? 0 : q.active) - pull) * (1 - Math.exp(-6 * dt));
    const w = canvas.width,
      h = canvas.height,
      t = phase;
    if (!image || w !== image.width || h !== image.height) image = ctx.createImageData(w, h);
    paintMist(image, t, q, pull, p);
    ctx.putImageData(image, 0, 0);
    return true;
  }
  return { resize, frame };
}

// Reuse the ImageData buffer. Limit the longer side to about 320 px and upscale with CSS.
// paintMist(image, seconds, {x:0.5, y:0.5}, 0.8)
const noise = new Float32Array(65536);
for (let i = 0; i < noise.length; i++) noise[i] = (Math.sin(i * 12.9898 + 2) * 43758.54) % 1;
function field(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y);
  let u = x - a,
    v = y - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const i = (a + b * 256) & 65535;
  const l = noise[i] * (1 - u) + noise[(i + 1) & 65535] * u;
  return l * (1 - v) + v * (noise[(i + 256) & 65535] * (1 - u) + noise[(i + 257) & 65535] * u);
}

function paintMist(
  image,
  t,
  q = { x: 0.5, y: 0.5 },
  pull = 0,
  { scale = 95, force = 65 } = {},
) {
  const { width: w, height: h } = image;
  const p = { scale, force };
  const data = image.data;
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k += 4) {
      const dx = ((i / w - q.x) * w) / h,
        dy = j / h - q.y;
      const force = pull * p.force * 0.038 * Math.exp(-10 * (dx * dx + dy * dy));
      const x = (((i - w / 2) / h + dy * force) * 100) / p.scale;
      const y = ((j / h - 0.5 - dx * force) * 100) / p.scale;
      const r = field(2 * x + t, 2 * y - t * 0.6);
      const s = field(3 * x + 0.7 * r - t, 3 * y + r * 0.63);
      const f = field(4 * x + s + t, 4 * y + 0.8 * r + s);
      const v =
        0.5 +
        0.28 * f +
        0.16 * s +
        0.1 * field(9 * x + f, 9 * y + s + t) +
        0.09 * field(18 * x + s + f, 18 * y + r + f) +
        0.035 * field(38 * x + s, 38 * y + f);
      const mask = Math.exp(
        -2 * (x + 0.18 * Math.sin(t)) ** 2 - 7 * (y + 0.12 * r + 0.13 * Math.sin(4 * x + t)) ** 2,
      );
      const a = Math.max(0, Math.min(1, (v * mask - 0.04) * 1.32));
      data[k] = 7 + a * a * 230;
      data[k + 1] = 12 + a * (115 - 72 * x) + a * a * 57;
      data[k + 2] = 28 + 246 * a;
      data[k + 3] = 255;
    }
  return image;
}

// Normalized pointer values and a bounded backing buffer.
function surface({ view, on, state, clamp }, color, pixels = 0) {
  const layer = view('<canvas aria-hidden="true"></canvas>', 'section{background:' + color + '}');
  const canvas = layer.firstChild;
  const ctx = canvas.getContext('2d');
  const pointer = { x: 0.5, y: 0.5, active: 0 };
  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = clamp((e.clientX - r.left) / r.width, 0, 1);
    pointer.y = clamp((e.clientY - r.top) / r.height, 0, 1);
    pointer.active = 1;
    state.wake();
  };
  on(canvas, 'pointermove', move);
  on(canvas, 'pointerdown', move);
  for (const key of ['pointerleave', 'pointercancel', 'pointerup'])
    on(canvas, key, () => {
      pointer.active = 0;
      state.wake();
    });
  function resize() {
    const scale = pixels
      ? Math.min(1, pixels / Math.max(state.w, state.h, 1))
      : Math.min(devicePixelRatio, 2);
    canvas.width = Math.max(1, Math.round(state.w * scale));
    canvas.height = Math.max(1, Math.round(state.h * scale));
  }
  return { canvas, ctx, pointer, resize };
}

// One mount per host. The returned disposer releases events, observers and animation frames.
function mount(host, options = {}, { still = false } = {}) {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  if (root.childNodes.length)
    throw Error('Use an empty host or destroy the previous effect first.');
  const p = { ...defaults, ...options };
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal: controller.signal });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const state = { w: 0, h: 0, reduce: still || media.matches, t: 0, paused: false };
  function view(html, css = '') {
    root.innerHTML = `<style>
      :host{display:block;position:relative;overflow:hidden;isolation:isolate}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      section{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;
        font:500 16px/1.4 system-ui,"Microsoft YaHei",sans-serif; container-type:inline-size;
        user-select:none;-webkit-user-select:none;color:#181821;background:#f0f1f6;color-scheme:light}
      button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;padding:0}
      :focus-visible{outline:3px solid #8274ff;outline-offset:3px}
      nav{display:flex;gap:6px;margin-top:24px}
      nav button{padding:0 15px;min-height:44px;border-radius:24px;font-size:14px;background:#82829722}
      nav [aria-pressed=true]{background:#292835;color:white}
      canvas{position:absolute;inset:0;width:100%;height:100%}
      ${css}
      /* NLQH Lab */
   section:after{content:"Nebula";color:#f7f5ffd9;position:absolute;inset:0;display:grid;place-items:center;font:italic clamp(42px,16cqw,130px)/1 Georgia,serif;letter-spacing:-.07em;mix-blend-mode:overlay;pointer-events:none}

      @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
    </style><section>${html}</section>`;
    return root.querySelector('section');
  }
  const $ = (selector) => root.querySelector(selector);
  const effect = create({ p, state, on, clamp, view, $ }) ?? {};
  let raf = 0,
    last = 0,
    visible = true,
    dead = false;
  function draw(now) {
    raf = 0;
    if (dead || !visible || document.hidden || state.paused) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!state.reduce) state.t += dt;
    const again = effect.frame?.(dt);
    if (again && !state.reduce) wake();
    else last = 0;
  }
  function wake() {
    if (!raf && !dead) raf = requestAnimationFrame(draw);
  }
  function size() {
    state.w = host.clientWidth;
    state.h = host.clientHeight;
    if (!state.paused) {
      effect.resize?.();
      wake();
    }
  }
  function sync() {
    state.reduce = still || media.matches;
    for (const a of root.querySelectorAll('*'))
      for (const anim of a.getAnimations()) {
        if (state.reduce) {
          if (Number.isFinite(anim.effect?.getComputedTiming().endTime)) anim.finish();
          else anim.cancel();
        } else if (state.paused || !visible || document.hidden) anim.pause();
        else if (anim.playState === 'paused') anim.play();
      }
    last = 0;
    effect.sync?.();
    wake();
  }
  state.wake = wake;
  const ro = new ResizeObserver(size);
  const io = new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    sync();
  });
  ro.observe(host);
  io.observe(host);
  on(media, 'change', sync);
  on(document, 'visibilitychange', sync);
  size();
  effect.start?.();
  wake();
  return {
    update(values) {
      Object.assign(p, values);
      effect.update?.();
      wake();
    },
    pause(value = true) {
      if (state.paused === value) return;
      state.paused = value;
      if (!value) size();
      sync();
    },
    destroy() {
      if (dead) return;
      dead = true;
      effect.destroy?.();
      controller.abort();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      root.replaceChildren();
    },
  };
}

export {mount, defaults};
