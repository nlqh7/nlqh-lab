// Motion Atlas · Helix · helix
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"speed":0.8,"count":88,"width":185};

// A travelling twist in a ring of tilted elliptical hoops.
function create(api) {
  const { p } = api;
  const { ctx: c, pointer, resize } = surface(api, '#eff5ff');
  let phase = 0,
    tilt = 0;
  function frame(dt) {
    phase += dt * p.speed * 0.82;
    tilt += ((pointer.active ? (pointer.x - 0.5) * 1.7 : 0) - tilt) * (1 - Math.exp(-7 * dt));
    drawHelix(c, phase, p, tilt);
    return true;
  }
  return { frame, resize };
}

// Draw one frame in backing pixels. Supply elapsed seconds, freeze the clock for reduced motion.
// drawHelix(ctx, seconds)
function drawHelix(c, phase, { count = 88, width = 185 } = {}, tilt = 0) {
  const { width: w, height: h } = c.canvas;
  c.save();
  const s = Math.min(w * 0.51, h * 0.8);
  const grad = c.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f4f8ff');
  grad.addColorStop(1, '#dbeafe');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h * 0.51);
  c.scale(s, s);
  c.rotate(-0.46 + tilt * 0.22);
  const tau = Math.PI * 2;
  const rings = [];
  for (let i = 0; i < count; i++) {
    const u = (tau * i) / count,
      twist = 1.5 * u + phase + 0.22 + tilt;
    const center = 0.325 + 0.023 * Math.cos(3 * u + phase);
    const dx = center * Math.cos(u),
      dy = center * Math.sin(u) * 0.8;
    const rx = width / 1000;
    const ry = rx * (0.16 + 0.84 * Math.abs(Math.sin(twist)));
    rings.push({
      dx,
      dy,
      rx,
      ry,
      u,
      z: Math.sin(u + 0.4) + 0.34 * Math.sin(3 * u + phase),
      twist,
    });
  }
  rings.sort((a, b) => a.z - b.z);
  for (const r of rings) {
    const { dx, dy, u, rx, ry, twist } = r;
    c.save();
    c.translate(dx, dy);
    c.rotate(u + 0.48 * Math.sin(twist * 2));
    const g = c.createLinearGradient(-rx, -ry * 0.3, rx, ry * 0.3);
    const shine = 0.42 + 0.22 * Math.sin(u * 2 + phase);
    for (const [k, color] of [
      [0, '#9cd6ff'],
      [0.06, '#3272fa'],
      [shine - 0.08, '#113eda'],
      [shine, '#67acff'],
      [shine + 0.065, '#e3faff'],
      [shine + 0.13, '#4b8dff'],
      [0.88, '#164bea'],
      [1, '#a4dcff'],
    ])
      g.addColorStop(k, color);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, tau);
    c.fillStyle = 'rgba(50,115,255,.046)';
    c.fill();
    c.lineWidth = 0.0075;
    c.strokeStyle = g;
    c.stroke();
    c.restore();
  }
  c.restore();
  c.restore();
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
