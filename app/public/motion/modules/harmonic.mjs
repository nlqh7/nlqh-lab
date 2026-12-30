// Motion Atlas · Harmonic Field · harmonic
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"speed":0.8,"amplitude":68,"density":62};

function create(api) {
  const { p, state } = api;
  const { ctx: c, pointer: q, resize } = surface(api, '#080911');
  let x = 0.5,
    y = 0.5,
    pull = 0,
    phase = 0;
  function frame(dt) {
    const follow = 1 - Math.exp(-dt * 8);
    x += (q.x - x) * follow;
    y += (q.y - y) * follow;
    pull += ((state.reduce ? 0 : q.active) - pull) * follow;
    phase += dt * p.speed;
    drawHarmonics(c, phase, p, x, y, pull);
    return true;
  }
  return { frame, resize };
}

// Draw one frame in backing pixels. Supply elapsed seconds, freeze the clock for reduced motion.
// drawHarmonics(ctx, seconds)
function drawHarmonics(
  c,
  phase,
  { amplitude = 68, density = 62 } = {},
  x = 0.5,
  y = 0.5,
  pull = 0,
) {
  const { width: w, height: h } = c.canvas;
  c.save();

  const t = phase * 0.68,
    a = amplitude * 0.01;
  c.clearRect(0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(0, 0, w, 0);
  for (const [pos, color] of [
    [0, '#4650ab'],
    [0.19, '#579bff'],
    [0.39, '#89ecff'],
    [0.56, '#a596ff'],
    [0.76, '#df81ff'],
    [0.93, '#ffadbd'],
    [1, '#ec815e'],
  ])
    g.addColorStop(pos, color);
  c.strokeStyle = g;
  c.lineWidth = Math.max(0.8, w / 1550);
  const n = Math.min(380, Math.max(140, Math.ceil(w / 5)));
  for (let i = 0; i < density; i++) {
    const f = i / (density - 1),
      z = f - 0.5;
    c.globalAlpha = 0.33 + 0.28 * Math.cos(z * 5) ** 2;
    c.beginPath();
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      const envelope = 0.23 + 0.77 * Math.sin(Math.PI * u) ** 0.75;
      const twist = Math.sin(u * 7.4 - 1.6 + t * 0.6) * 2.8;
      const main = Math.sin(9 * u - 1.8 - t + twist * z) * 0.305;
      const fold = Math.sin(14 * u + 0.8 + t * 0.85 + z * 4.6) * 0.146;
      const layer = z * 0.38 * Math.cos(10 * u + t + z);
      const local =
        pull * Math.exp(-45 * (u - x) ** 2) * ((y - 0.5) * 0.72 + 0.13 * Math.sin(z * 6 + t));
      c.lineTo(u * w, h * (0.49 + envelope * a * (main + fold + layer) + local));
    }
    c.stroke();
  }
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
      /* NLQH Lab */
   section{background:radial-gradient(ellipse at 68% 68%,#122747,transparent 58%),#090c17}
   section:before{content:"";position:absolute;inset:0;background:radial-gradient(#fff3 1px,transparent 1px) center/27px 27px;opacity:.48;mask-image:linear-gradient(165deg,transparent 20%,black)}
   canvas{mix-blend-mode:screen}
   section:after{content:"Waves";position:absolute;left:4.8%;bottom:6%;font:italic clamp(54px,11cqw,116px)/1 Georgia,serif;letter-spacing:-.082em;color:#fff9e9;pointer-events:none;text-shadow:0 3px 20px #060d2990}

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
