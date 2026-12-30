// Motion Atlas · Metaballs · fusion
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"speed":0.8,"radius":23,"soft":5};

function create(api) {
  const { p } = api;
  const { canvas, ctx, pointer: q, resize } = surface(api, '#101011', 640);
  let t = 0,
    x = 0,
    y = 0,
    image;
  function frame(dt) {
    t += dt * p.speed;
    const w = canvas.width,
      h = canvas.height,
      unit = Math.min(w, h);
    const follow = 1 - Math.exp(-7 * dt);
    x += ((q.active ? ((q.x - 0.5) * w) / unit : 0.38 * Math.cos(1.1 * t)) - x) * follow;
    y += ((q.active ? ((q.y - 0.5) * h) / unit : 0.24 * Math.sin(1.8 * t)) - y) * follow;
    if (!image || image.width !== w || image.height !== h) image = ctx.createImageData(w, h);
    paintMetaballs(image, t, x, y, p);
    ctx.putImageData(image, 0, 0);
    return true;
  }
  return { resize, frame };
}

// Paint into a reusable ImageData buffer. x,y are offsets from center in short-side units.
// paintMetaballs(image, seconds, 0, 0)
function paintMetaballs(image, t, x = 0, y = 0, { radius = 23, soft = 5 } = {}) {
  const { width: w, height: h } = image,
    unit = Math.min(w, h);
  const p = { radius, soft };
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const r = (p.radius / 100) ** 2,
    b = 0.35 * Math.cos(0.91 * t),
    d = 0.17 * Math.sin(1.45 * t + 0.6);

  const out = image.data;
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k += 4) {
      const u = (i - w * 0.5) / unit,
        v = (j - h * 0.5) / unit;
      const a =
        r / (0.001 + (u - b) ** 2 + (v - d) ** 2) +
        (0.52 * r) / (0.001 + (u + b) ** 2 + (v + d) ** 2) +
        (0.35 * r) / (0.001 + (u - x) ** 2 + (v - y) ** 2);
      const l = clamp(((a - 0.78) * 100) / p.soft, 0, 1);

        const rim = clamp(1.4 / (1+a*a), 0, 1);
        out[k] = 255*(1-l) + (40 + 68*rim)*l;
        out[k + 1] = 173*(1-l) + (23 + 90*rim + 52*v)*l;
        out[k + 2] = 204*(1-l) + (231 + 23*rim)*l;
        out[k + 3] = 255;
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
   section{background:#ffafcc}
   section:after{content:"";inset:0;position:absolute;background:radial-gradient(#65124b33 .85px,transparent 1px) 50%/6px 6px;pointer-events:none;mix-blend-mode:multiply}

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
